import { setTimeout as wait } from 'node:timers/promises';
import { env } from '../../config/env.js';
import { createSupadataError } from '../../back-end-helpers/supadata-error.helpers.js';
import { isTikTokImageUrl } from '../../back-end-helpers/tiktok.helpers.js';
import { supadataMetadataSchema, supadataSpokenLineSchema, supadataTranscriptSchema } from './recipe-import.schemas.js';
import type { TikTokCaption } from './interfaces/TikTokCaption.js';
import type { TikTokSpeech } from './interfaces/TikTokSpeech.js';

const supadataBaseUrl = 'https://api.supadata.ai/v1/';
const requestTimeoutMs = 60_000;
const speechTimeoutMs = 120_000;
const jobCheckDelayMs = 2_000;
const maxCoverUrlLength = 2_048;

const requestSupadata = async (path: string, params: Record<string, string> = {}): Promise<unknown> => {
  const url = new URL(path, supadataBaseUrl);
  url.search = new URLSearchParams(params).toString();

  let response: Response;

  try {
    response = await fetch(url, { headers: { 'x-api-key': env.supadataApiKey }, signal: AbortSignal.timeout(requestTimeoutMs) });
  } catch {
    throw createSupadataError('SUPADATA_UNAVAILABLE', 'Supadata could not be reached.');
  }

  if (response.status === 429 || response.status === 402) throw createSupadataError('SUPADATA_LIMIT_REACHED', 'Supadata has no credits left or is receiving too many requests.');
  if (response.status === 400 || response.status === 403 || response.status === 404) throw createSupadataError('SUPADATA_VIDEO_NOT_FOUND', `Supadata could not open the video (status ${response.status}).`);
  // 206 means the video has no speech to return.
  if (response.status === 206) return { status: 'failed' };
  if (!response.ok) throw createSupadataError('SUPADATA_UNAVAILABLE', `Supadata returned status ${response.status}.`);

  return response.json();
};

export const getTikTokCaption = async (videoUrl: string): Promise<TikTokCaption> => {
  const { title, description, media } = supadataMetadataSchema.parse(await requestSupadata('metadata', { url: videoUrl }));

  const coverUrl = media?.thumbnailUrl;

  return { text: description || title || '', durationSeconds: media?.duration ?? null, coverUrl: coverUrl && coverUrl.length <= maxCoverUrlLength && isTikTokImageUrl(coverUrl) ? coverUrl : null };
};

// AI speech-to-text set to Filipino keeps Taglish readable; the default returns English subtitles that lose the meaning.
// Asking for lines with their times costs the same as asking for plain text.
export const getTikTokSpeech = async (videoUrl: string): Promise<TikTokSpeech> => {
  const deadline = Date.now() + speechTimeoutMs;
  let transcript = supadataTranscriptSchema.parse(await requestSupadata('transcript', { url: videoUrl, text: 'false', mode: 'generate', lang: 'fil' }));
  const { jobId } = transcript;

  while (jobId && transcript.status !== 'completed' && transcript.status !== 'failed') {
    if (Date.now() > deadline) throw createSupadataError('SUPADATA_UNAVAILABLE', 'Supadata took too long to read the speech.');

    await wait(jobCheckDelayMs);
    transcript = supadataTranscriptSchema.parse(await requestSupadata(`transcript/${encodeURIComponent(jobId)}`));
  }

  const { content = [] } = transcript;
  if (typeof content === 'string') return { text: content.trim(), lines: [] };

  const lines = content.flatMap((line) => supadataSpokenLineSchema.safeParse(line).data ?? []);

  return { text: lines.map(({ text }) => text).join(' '), lines };
};
