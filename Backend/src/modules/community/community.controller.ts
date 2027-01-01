import type { RequestHandler } from 'express';
import { canSubmitForReview, canViewRecipe, shouldFlagForReview } from '../../back-end-helpers/community-moderation.helpers.js';
import { isPhotoStorageError, type PhotoStorageErrorCode } from '../../back-end-helpers/photo-storage-error.helpers.js';
import { getPhotoType, isJpegPhoto } from '../../back-end-helpers/recipe-photo.helpers.js';
import { getTikTokVideoId } from '../../back-end-helpers/tiktok.helpers.js';
import { countOpenReports, createOwnedRecipe, createReport, deleteRecipe, deleteRecipePhoto, findRecipeRow, findUploadedPhoto, flagRecipeForReview, getRecipeFeedback, listOwnedRecipes, listRecipeStepTimes, replaceRecipeStepTimes, saveReaction, saveRecipePhoto, submitRecipeForReview } from './community.repository.js';
import { createCommunityRecipeSchema, recipeCoverRequestSchema, recipeIdParamsSchema, recipePhotoLinkRequestSchema, recipeReactionRequestSchema, recipeReportRequestSchema, recipeStepTimesRequestSchema, submitRecipeRequestSchema } from './community.schemas.js';
import type { CommunityRecipe } from './interfaces/CommunityRecipe.js';
import type { RecipeFeedback } from './interfaces/RecipeFeedback.js';
import type { RecipePhotoResult } from './interfaces/RecipePhotoResult.js';
import type { SavedRecipePhoto } from './interfaces/SavedRecipePhoto.js';
import { findLinkImportCover } from '../recipe-imports/recipe-import.repository.js';
import { deletePhotoFile, readPhotoFile } from './photo-storage.client.js';
import { storeRecipePhoto } from './store-photo.workflow.js';
import { readTikTokCover } from './tiktok-cover.client.js';

const photoStorageMessages: Record<PhotoStorageErrorCode, string> = {
  PHOTO_STORAGE_OFF: 'Photo uploads are turned off. Use a photo link instead.',
  PHOTO_STORAGE_UNAVAILABLE: 'The photo storage is not available right now. Try again in a moment.',
};

const recipeNotFoundError = {
  error: {
    code: 'RECIPE_NOT_FOUND',
    message: 'This recipe was not found.',
  },
} as const;

const invalidRecipeIdError = {
  error: {
    code: 'VALIDATION_ERROR',
    message: 'The recipe ID is not valid.',
  },
} as const;

const ownRecipeFeedbackError = {
  error: {
    code: 'OWN_RECIPE',
    message: 'You cannot rate or report your own recipe.',
  },
} as const;

export const listMyRecipes: RequestHandler = async (_request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('listMyRecipes must run after requireAuth.');
  }

  let recipes: CommunityRecipe[] = [];

  try {
    recipes = await listOwnedRecipes(authUser.id);

    response.status(200).json({ data: { recipes } });
  } catch (error) {
    next(error);
  }
};

export const createMyRecipe: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('createMyRecipe must run after requireAuth.');
  }

  const parsedRequest = createCommunityRecipeSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: parsedRequest.error.flatten().fieldErrors.sourceUrl?.[0] ?? 'Add a title, at least one ingredient, and one cooking step.',
        details: parsedRequest.error.flatten(),
      },
    });
    return;
  }

  const newRecipe = parsedRequest.data;

  let recipe: CommunityRecipe;

  try {
    recipe = await createOwnedRecipe(authUser.id, newRecipe);

    response.status(201).json({ data: { recipe } });
  } catch (error) {
    next(error);
  }
};

export const deleteMyRecipe: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('deleteMyRecipe must run after requireAuth.');
  }

  const parsedParams = recipeIdParamsSchema.safeParse(request.params);

  if (!parsedParams.success) {
    response.status(400).json(invalidRecipeIdError);
    return;
  }

  const { recipeId } = parsedParams.data;

  try {
    const recipe = await findRecipeRow(recipeId);

    // Another user's recipe answers 404, so recipe IDs cannot be probed.
    if (!recipe || recipe.author_user_id !== authUser.id) {
      response.status(404).json(recipeNotFoundError);
      return;
    }

    const oldFileKey = await deleteRecipe(recipeId);
    if (oldFileKey) await deletePhotoFile(oldFileKey);

    response.status(200).json({ data: { deleted: true } });
  } catch (error) {
    next(error);
  }
};

export const submitMyRecipe: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('submitMyRecipe must run after requireAuth.');
  }

  const parsedParams = recipeIdParamsSchema.safeParse(request.params);

  if (!parsedParams.success) {
    response.status(400).json(invalidRecipeIdError);
    return;
  }

  const parsedRequest = submitRecipeRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The submission is not valid.',
        details: parsedRequest.error.flatten(),
      },
    });
    return;
  }

  const { recipeId } = parsedParams.data;
  const { hasPermission } = parsedRequest.data;

  try {
    const recipe = await findRecipeRow(recipeId);

    if (!recipe || recipe.author_user_id !== authUser.id) {
      response.status(404).json(recipeNotFoundError);
      return;
    }

    if (!canSubmitForReview(recipe.status)) {
      response.status(409).json({
        error: {
          code: 'INVALID_RECIPE_STATUS',
          message: 'This recipe is already published or waiting for review.',
        },
      });
      return;
    }

    if (recipe.source_url && !hasPermission) {
      response.status(400).json({
        error: {
          code: 'PERMISSION_REQUIRED',
          message: 'Confirm that this recipe is yours or that you have permission to share it.',
        },
      });
      return;
    }

    await submitRecipeForReview(recipeId, recipe.source_url ? 'Submitted by the author, who confirmed permission to share the linked recipe.' : 'Submitted by the author.');

    response.status(200).json({ data: { status: 'pending_review' } });
  } catch (error) {
    next(error);
  }
};

export const savePhotoLink: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('savePhotoLink must run after requireAuth.');
  }

  const parsedParams = recipeIdParamsSchema.safeParse(request.params);

  if (!parsedParams.success) {
    response.status(400).json(invalidRecipeIdError);
    return;
  }

  const parsedRequest = recipePhotoLinkRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Paste a photo link that starts with https://.',
      },
    });
    return;
  }

  const { recipeId } = parsedParams.data;
  const { photoUrl } = parsedRequest.data;

  let savedPhoto: SavedRecipePhoto;

  try {
    const recipe = await findRecipeRow(recipeId);

    if (!recipe || recipe.author_user_id !== authUser.id) {
      response.status(404).json(recipeNotFoundError);
      return;
    }

    savedPhoto = await saveRecipePhoto(recipeId, photoUrl, null, false);
    if (savedPhoto.oldFileKey) await deletePhotoFile(savedPhoto.oldFileKey);

    response.status(200).json({ data: savedPhoto.photoResult });
  } catch (error) {
    next(error);
  }
};

export const uploadPhoto: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('uploadPhoto must run after requireAuth.');
  }

  const parsedParams = recipeIdParamsSchema.safeParse(request.params);

  if (!parsedParams.success) {
    response.status(400).json(invalidRecipeIdError);
    return;
  }

  const uploadedPhoto: unknown = request.body;

  if (!isJpegPhoto(uploadedPhoto)) {
    response.status(400).json({
      error: {
        code: 'INVALID_PHOTO',
        message: 'Choose a JPG, PNG, or WebP photo.',
      },
    });
    return;
  }

  const { recipeId } = parsedParams.data;

  let photoResult: RecipePhotoResult;

  try {
    const recipe = await findRecipeRow(recipeId);

    if (!recipe || recipe.author_user_id !== authUser.id) {
      response.status(404).json(recipeNotFoundError);
      return;
    }

    photoResult = await storeRecipePhoto(recipeId, uploadedPhoto, false);

    response.status(200).json({ data: photoResult });
  } catch (error) {
    if (isPhotoStorageError(error)) {
      console.error(`Photo upload failed: ${error.message}`);
      response.status(503).json({ error: { code: error.code, message: photoStorageMessages[error.code] } });
      return;
    }

    next(error);
  }
};

export const saveTikTokCover: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('saveTikTokCover must run after requireAuth.');
  }

  const parsedParams = recipeIdParamsSchema.safeParse(request.params);

  if (!parsedParams.success) {
    response.status(400).json(invalidRecipeIdError);
    return;
  }

  const parsedRequest = recipeCoverRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The TikTok import is not valid.',
      },
    });
    return;
  }

  const { recipeId } = parsedParams.data;
  const { importId } = parsedRequest.data;

  let photoResult: RecipePhotoResult;

  try {
    const recipe = await findRecipeRow(recipeId);

    if (!recipe || recipe.author_user_id !== authUser.id) {
      response.status(404).json(recipeNotFoundError);
      return;
    }

    // The address comes from the user's own import of the same video, never from the request.
    const coverUrl = recipe.source_url && await findLinkImportCover(importId, authUser.id, recipe.source_url);
    const cover = coverUrl ? await readTikTokCover(coverUrl) : undefined;

    if (!cover) {
      response.status(422).json({
        error: {
          code: 'COVER_NOT_AVAILABLE',
          message: 'The TikTok cover could not be copied.',
        },
      });
      return;
    }

    photoResult = await storeRecipePhoto(recipeId, cover, true);

    response.status(200).json({ data: photoResult });
  } catch (error) {
    if (isPhotoStorageError(error)) {
      console.error(`TikTok cover was not saved: ${error.message}`);
      response.status(503).json({ error: { code: error.code, message: photoStorageMessages[error.code] } });
      return;
    }

    next(error);
  }
};

export const removePhoto: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('removePhoto must run after requireAuth.');
  }

  const parsedParams = recipeIdParamsSchema.safeParse(request.params);

  if (!parsedParams.success) {
    response.status(400).json(invalidRecipeIdError);
    return;
  }

  const { recipeId } = parsedParams.data;

  try {
    const recipe = await findRecipeRow(recipeId);

    if (!recipe || recipe.author_user_id !== authUser.id) {
      response.status(404).json(recipeNotFoundError);
      return;
    }

    const oldFileKey = await deleteRecipePhoto(recipeId);
    if (oldFileKey) await deletePhotoFile(oldFileKey);

    response.status(200).json({ data: { imageUrl: null, status: recipe.status } });
  } catch (error) {
    next(error);
  }
};

export const getPhoto: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;
  const parsedParams = recipeIdParamsSchema.safeParse(request.params);

  if (!parsedParams.success) {
    response.status(400).json(invalidRecipeIdError);
    return;
  }

  const { recipeId } = parsedParams.data;

  try {
    const recipe = await findRecipeRow(recipeId);
    const uploadedPhoto = recipe && canViewRecipe(recipe, authUser) ? await findUploadedPhoto(recipeId) : undefined;
    // Photos that are not in R2 yet are still read from the database.
    const photo = uploadedPhoto?.file_key ? await readPhotoFile(uploadedPhoto.file_key) : uploadedPhoto?.photo;

    if (!photo) {
      response.status(404).json(recipeNotFoundError);
      return;
    }

    // Shared caches must not keep a photo that may belong to a private recipe.
    response.set('Cache-Control', 'private, max-age=86400').type(getPhotoType(photo) ?? 'application/octet-stream').send(photo);
  } catch (error) {
    if (isPhotoStorageError(error)) {
      console.error(`Photo could not be loaded: ${error.message}`);
      response.status(503).json({ error: { code: error.code, message: photoStorageMessages[error.code] } });
      return;
    }

    next(error);
  }
};

export const saveStepTimes: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('saveStepTimes must run after requireAuth.');
  }

  const parsedParams = recipeIdParamsSchema.safeParse(request.params);

  if (!parsedParams.success) {
    response.status(400).json(invalidRecipeIdError);
    return;
  }

  const parsedRequest = recipeStepTimesRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Mark each step once, with a time in the video.',
      },
    });
    return;
  }

  const { recipeId } = parsedParams.data;
  const { videoId, stepTimes } = parsedRequest.data;

  try {
    const recipe = await findRecipeRow(recipeId);

    if (!recipe || recipe.author_user_id !== authUser.id) {
      response.status(404).json(recipeNotFoundError);
      return;
    }

    const steps = await listRecipeStepTimes(recipeId);

    // The page may show another copy of the recipe. Its times could then belong to another video or step.
    const isSameRecipe = getTikTokVideoId(recipe.source_url) === videoId && stepTimes.every(({ position, text }) => steps.some((step) => step.position === position && step.instruction === text));

    if (!isSameRecipe) {
      response.status(409).json({
        error: {
          code: 'RECIPE_CHANGED',
          message: 'This is not the current recipe. Open it again from My recipes, then mark the steps.',
        },
      });
      return;
    }

    // Only numbers change, so a published recipe does not go back to moderators.
    await replaceRecipeStepTimes(recipeId, stepTimes);

    response.status(200).json({ data: { videoId: stepTimes.length > 0 ? videoId : null, stepTimes } });
  } catch (error) {
    next(error);
  }
};

export const getFeedback: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;
  const parsedParams = recipeIdParamsSchema.safeParse(request.params);

  if (!parsedParams.success) {
    response.status(400).json(invalidRecipeIdError);
    return;
  }

  const { recipeId } = parsedParams.data;

  let feedback: RecipeFeedback;

  try {
    const recipe = await findRecipeRow(recipeId);

    if (!recipe || !canViewRecipe(recipe, authUser)) {
      response.status(404).json(recipeNotFoundError);
      return;
    }

    feedback = await getRecipeFeedback(recipe, authUser?.id);

    response.status(200).json({ data: { feedback } });
  } catch (error) {
    next(error);
  }
};

export const setReaction: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('setReaction must run after requireAuth.');
  }

  const parsedParams = recipeIdParamsSchema.safeParse(request.params);
  const parsedRequest = recipeReactionRequestSchema.safeParse(request.body);

  if (!parsedParams.success || !parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Choose helpful or not helpful.',
      },
    });
    return;
  }

  const { recipeId } = parsedParams.data;
  const { reaction } = parsedRequest.data;

  let flagged = false;

  try {
    const recipe = await findRecipeRow(recipeId);

    if (!recipe || recipe.status !== 'published') {
      response.status(404).json(recipeNotFoundError);
      return;
    }

    if (recipe.author_user_id === authUser.id) {
      response.status(403).json(ownRecipeFeedbackError);
      return;
    }

    const { helpfulCount, notHelpfulCount } = await saveReaction(recipeId, authUser.id, reaction);

    if (shouldFlagForReview(await countOpenReports(recipeId), helpfulCount, notHelpfulCount)) {
      flagged = await flagRecipeForReview(recipeId, 'Automatically flagged because most reactions were "not helpful".');
    }

    response.status(200).json({ data: { helpfulCount, notHelpfulCount, myReaction: reaction, flagged } });
  } catch (error) {
    next(error);
  }
};

export const removeReaction: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('removeReaction must run after requireAuth.');
  }

  const parsedParams = recipeIdParamsSchema.safeParse(request.params);

  if (!parsedParams.success) {
    response.status(400).json(invalidRecipeIdError);
    return;
  }

  const { recipeId } = parsedParams.data;

  try {
    const recipe = await findRecipeRow(recipeId);

    if (!recipe || recipe.status !== 'published') {
      response.status(404).json(recipeNotFoundError);
      return;
    }

    const { helpfulCount, notHelpfulCount } = await saveReaction(recipeId, authUser.id, null);

    response.status(200).json({ data: { helpfulCount, notHelpfulCount, myReaction: null } });
  } catch (error) {
    next(error);
  }
};

export const reportRecipe: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('reportRecipe must run after requireAuth.');
  }

  const parsedParams = recipeIdParamsSchema.safeParse(request.params);
  const parsedRequest = recipeReportRequestSchema.safeParse(request.body);

  if (!parsedParams.success || !parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Choose a reason for the report.',
      },
    });
    return;
  }

  const { recipeId } = parsedParams.data;
  const { reason, details } = parsedRequest.data;

  let flagged = false;

  try {
    const recipe = await findRecipeRow(recipeId);

    if (!recipe || recipe.status !== 'published') {
      response.status(404).json(recipeNotFoundError);
      return;
    }

    if (recipe.author_user_id === authUser.id) {
      response.status(403).json(ownRecipeFeedbackError);
      return;
    }

    const { hasOpenReport } = await getRecipeFeedback(recipe, authUser.id);

    if (hasOpenReport) {
      response.status(409).json({
        error: {
          code: 'ALREADY_REPORTED',
          message: 'You already reported this recipe. A moderator will review it.',
        },
      });
      return;
    }

    await createReport(recipeId, authUser.id, reason, details);

    if (shouldFlagForReview(await countOpenReports(recipeId), recipe.helpful_count, recipe.not_helpful_count)) {
      flagged = await flagRecipeForReview(recipeId, 'Automatically flagged after several reports.');
    }

    response.status(201).json({ data: { reported: true, flagged } });
  } catch (error) {
    next(error);
  }
};
