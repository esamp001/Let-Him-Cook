import type { RequestHandler } from 'express';
import { getCanonicalRecipeKey } from '../../back-end-helpers/recipe-popularity.helpers.js';
import { deleteSavedRecipe, listRecipeSaveCounts, listSavedRecipes, saveRecipe } from './favorites.repository.js';
import { recipeKeyParamsSchema, saveFavoriteRequestSchema } from './favorites.schemas.js';
import type { SavedRecipe } from './interfaces/SavedRecipe.js';

export const listFavorites: RequestHandler = async (_request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('listFavorites must run after requireAuth.');
  }

  let favorites: SavedRecipe[] = [];

  try {
    favorites = await listSavedRecipes(authUser.id);

    response.status(200).json({ data: { favorites } });
  } catch (error) {
    next(error);
  }
};

export const addFavorite: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('addFavorite must run after requireAuth.');
  }

  const parsedRequest = saveFavoriteRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'This recipe could not be saved.',
        details: parsedRequest.error.flatten(),
      },
    });
    return;
  }

  const { recipe } = parsedRequest.data;

  let saveCounts: Record<string, number> = {};

  try {
    await saveRecipe(authUser.id, recipe);
    saveCounts = await listRecipeSaveCounts();

    response.status(200).json({ data: { recipeKey: recipe.id, saved: true, saveCount: saveCounts[getCanonicalRecipeKey(recipe.id)] ?? 0 } });
  } catch (error) {
    next(error);
  }
};

export const removeFavorite: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('removeFavorite must run after requireAuth.');
  }

  const parsedParams = recipeKeyParamsSchema.safeParse(request.params);

  if (!parsedParams.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The recipe key is not valid.',
      },
    });
    return;
  }

  const { recipeKey } = parsedParams.data;

  let saveCounts: Record<string, number> = {};

  try {
    await deleteSavedRecipe(authUser.id, recipeKey);
    saveCounts = await listRecipeSaveCounts();

    response.status(200).json({ data: { recipeKey, saved: false, saveCount: saveCounts[getCanonicalRecipeKey(recipeKey)] ?? 0 } });
  } catch (error) {
    next(error);
  }
};
