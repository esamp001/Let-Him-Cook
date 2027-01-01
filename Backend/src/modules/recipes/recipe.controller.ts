import type { RequestHandler } from 'express';
import { canViewRecipe } from '../../back-end-helpers/community-moderation.helpers.js';
import { filterBrowseRecipes, toMealDbBrowseRecipe } from '../../back-end-helpers/recipe-browse.helpers.js';
import { getPopularRecipes, getSearchSuggestions, sortByMostSaved } from '../../back-end-helpers/recipe-popularity.helpers.js';
import { getTikTokVideoId } from '../../back-end-helpers/tiktok.helpers.js';
import { findRecipeRow, listRecipeStepTimes } from '../community/community.repository.js';
import { listRecipeSaveCounts } from '../favorites/favorites.repository.js';
import { listPublishedCommunityRecipes } from './recipe.repository.js';
import { browseRecipeQuerySchema, stepTimesParamsSchema } from './recipe.schemas.js';
import { listTheMealDbRecipes } from './themealdb.client.js';
import { findTutorialStepTimes } from './tutorial-step-time.repository.js';
import type { BrowseRecipe } from './interfaces/BrowseRecipe.js';
import type { TutorialStepTimes } from './interfaces/TutorialStepTimes.js';

const popularRecipeLimit = 4;
const suggestionLimit = 3;

export const browseRecipes: RequestHandler = async (request, response, next) => {
  const parsedRequest = browseRecipeQuerySchema.safeParse(request.query);

  if (!parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid recipe browse filters.',
        details: parsedRequest.error.flatten(),
      },
    });
    return;
  }

  const { page, pageSize, search, cuisine, ingredient, source, sort } = parsedRequest.data;

  let finalRecipes: BrowseRecipe[] = [];
  let cuisines: string[] = [];
  let total = 0;

  try {
    // Fetch recipes from both TheMealDB and the community database
    const publishedRecipes = await listPublishedCommunityRecipes();
    const externalRecipes = await listTheMealDbRecipes();

    // Convert TheMealDB recipes to the BrowseRecipe format
    const mealDbRecipes = externalRecipes.map(toMealDbBrowseRecipe); 

    // Combine both sets of recipes
    const allRecipes = [...mealDbRecipes, ...publishedRecipes];

    // Prepare the list of unique cuisines for filtering
    cuisines = [...new Set(allRecipes.map((recipe) => recipe.cuisine?.toLowerCase()).filter((value): value is string => Boolean(value)))].sort();

    // Filter and sort every recipe before pagination, so the order holds across pages
    const filteredRecipes = filterBrowseRecipes(allRecipes, search, cuisine, ingredient, source);
    finalRecipes = sort === 'saves'
      ? sortByMostSaved(filteredRecipes, await listRecipeSaveCounts())
      : filteredRecipes.sort((first, second) => first.title.localeCompare(second.title));

    // Calculate total before pagination
    total = finalRecipes.length;

    // Apply pagination
    const start = (page - 1) * pageSize;

    // Send the response with the filtered and paginated recipes
    response.status(200).json({
      data: {
        recipes: finalRecipes.slice(start, start + pageSize),
        cuisines,
        page,
        pageSize,
        total,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const listPopularRecipes: RequestHandler = async (_request, response, next) => {
  let popularRecipes: BrowseRecipe[] = [];
  let suggestions: string[] = [];

  try {
    const publishedRecipes = await listPublishedCommunityRecipes();
    const externalRecipes = await listTheMealDbRecipes();
    const saveCounts = await listRecipeSaveCounts();

    const allRecipes = [...externalRecipes.map(toMealDbBrowseRecipe), ...publishedRecipes];

    popularRecipes = getPopularRecipes(allRecipes, saveCounts, popularRecipeLimit);
    suggestions = getSearchSuggestions(popularRecipes, allRecipes, suggestionLimit);

    response.status(200).json({ data: { recipes: popularRecipes, suggestions } });
  } catch (error) {
    next(error);
  }
};

export const listSaveCounts: RequestHandler = async (_request, response, next) => {
  let saveCounts: Record<string, number> = {};

  try {
    saveCounts = await listRecipeSaveCounts();

    response.status(200).json({ data: { saveCounts } });
  } catch (error) {
    next(error);
  }
};

export const listStepTimes: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;
  const parsedParams = stepTimesParamsSchema.safeParse(request.params);

  if (!parsedParams.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The recipe ID is not valid.',
      },
    });
    return;
  }

  const { recipeId } = parsedParams.data;

  let tutorial: TutorialStepTimes = { videoId: null, stepTimes: [] };

  try {
    if (recipeId.source === 'themealdb') {
      tutorial = await findTutorialStepTimes(recipeId.id);
    } else {
      const recipe = await findRecipeRow(recipeId.id);

      // A recipe that the visitor may not see answers 404, so recipe IDs cannot be probed.
      if (!recipe || !canViewRecipe(recipe, authUser)) {
        response.status(404).json({
          error: {
            code: 'RECIPE_NOT_FOUND',
            message: 'This recipe was not found.',
          },
        });
        return;
      }

      const steps = await listRecipeStepTimes(recipeId.id);
      const stepTimes = steps.flatMap(({ instruction, position, video_start_seconds: startSeconds }) => (
        startSeconds === null ? [] : [{ position, text: instruction, startSeconds: Number(startSeconds) }]
      ));

      tutorial = { videoId: stepTimes.length > 0 ? getTikTokVideoId(recipe.source_url) : null, stepTimes };
    }

    response.status(200).json({ data: tutorial });
  } catch (error) {
    next(error);
  }
};
