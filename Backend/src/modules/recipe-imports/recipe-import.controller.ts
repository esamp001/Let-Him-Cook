import type { RequestHandler } from 'express';
import { countCookingVerbs, getMonthStart, getSpeechCredits, hasRecipeText, removeHashtags } from '../../back-end-helpers/recipe-import.helpers.js';
import { isSupadataError, type SupadataErrorCode } from '../../back-end-helpers/supadata-error.helpers.js';
import { env } from '../../config/env.js';
import { resolveTikTokUrl } from '../recipes/tiktok.client.js';
import { countLinkImports, deleteLinkImport, saveLinkImportCover, saveLinkImportCredits, startLinkImport } from './recipe-import.repository.js';
import type { TikTokSpeech } from './interfaces/TikTokSpeech.js';
import { tikTokImportRequestSchema } from './recipe-import.schemas.js';
import { getTikTokCaption, getTikTokSpeech } from './supadata.client.js';

const monthlyImportLimit = 5;
const captionCredits = 1;
const maxSpeechSeconds = 180;
const maxRecipeTextLength = 4_000;
const minimumStepVerbs = 2;

const supadataResponses: Record<SupadataErrorCode, { status: number; message: string }> = {
  SUPADATA_LIMIT_REACHED: { status: 503, message: 'Link imports are used up or busy right now. Paste the recipe text instead.' },
  SUPADATA_VIDEO_NOT_FOUND: { status: 422, message: 'This TikTok could not be opened. It may be private or deleted. Check the link, or paste the recipe text instead.' },
  SUPADATA_UNAVAILABLE: { status: 503, message: 'The recipe could not be read from TikTok right now. Paste the recipe text instead.' },
};

export const getLinkImportUsage: RequestHandler = async (_request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('getLinkImportUsage must run after requireAuth.');
  }

  let remaining = 0;

  try {
    remaining = Math.max(monthlyImportLimit - await countLinkImports(authUser.id, getMonthStart(new Date())), 0);

    response.status(200).json({ data: { enabled: Boolean(env.supadataApiKey), limit: monthlyImportLimit, remaining } });
  } catch (error) {
    next(error);
  }
};

export const importTikTokRecipeText: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('importTikTokRecipeText must run after requireAuth.');
  }

  const parsedRequest = tikTokImportRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Paste a TikTok link that starts with https://.',
        details: parsedRequest.error.flatten(),
      },
    });
    return;
  }

  if (!env.supadataApiKey) {
    response.status(503).json({
      error: {
        code: 'LINK_IMPORT_DISABLED',
        message: 'Link imports are turned off. Paste the recipe text instead.',
      },
    });
    return;
  }

  const { videoUrl } = parsedRequest.data;
  const monthStart = getMonthStart(new Date());

  let importId: string | null = null;
  let creditsUsed = 0;
  let rawText = '';

  try {
    const sourceUrl = await resolveTikTokUrl(videoUrl);
    importId = await startLinkImport(authUser.id, sourceUrl, monthStart, monthlyImportLimit);

    if (!importId) {
      response.status(429).json({
        error: {
          code: 'LINK_IMPORT_LIMIT_REACHED',
          message: `You have used your ${monthlyImportLimit} free link imports this month. You can still paste the recipe text.`,
        },
      });
      return;
    }

    const { text, durationSeconds, coverUrl } = await getTikTokCaption(sourceUrl);
    creditsUsed = captionCredits;
    await saveLinkImportCredits(importId, authUser.id, creditsUsed);

    if (coverUrl) await saveLinkImportCover(importId, authUser.id, coverUrl);

    const caption = removeHashtags(text);
    const isTooLong = durationSeconds !== null && durationSeconds > maxSpeechSeconds;
    let speech: TikTokSpeech = { text: '', lines: [] };

    // Speech costs more than the caption, so it is only read when the caption does not explain the cooking.
    if (countCookingVerbs(caption) < minimumStepVerbs && durationSeconds && !isTooLong) {
      creditsUsed += getSpeechCredits(durationSeconds);
      await saveLinkImportCredits(importId, authUser.id, creditsUsed);
      speech = await getTikTokSpeech(sourceUrl);
    }

    if (!hasRecipeText(caption, speech.text)) {
      response.status(422).json({
        error: {
          code: 'NO_RECIPE_FOUND',
          message: isTooLong
            ? 'This video is longer than 3 minutes and its caption has no recipe. Paste or type the recipe text instead.'
            : 'No recipe was found in the caption or speech. Paste or type the recipe text instead.',
        },
      });
      return;
    }

    rawText = `${caption}\n\n${speech.text}`.trim().slice(0, maxRecipeTextLength);

    // The lines are only passed on to make the draft. They are never stored.
    response.status(200).json({ data: { rawText, isSpokenText: Boolean(speech.text), spokenLines: speech.lines, importId, coverUrl } });
  } catch (error) {
    if (!isSupadataError(error)) {
      next(error);
      return;
    }

    console.warn(`TikTok link import failed: ${error.message}`);
    const { status, message } = supadataResponses[error.code];

    // An import that cost nothing does not count toward the user's monthly limit.
    if (importId && creditsUsed === 0) await deleteLinkImport(importId, authUser.id);

    response.status(status).json({ error: { code: error.code, message } });
  }
};
