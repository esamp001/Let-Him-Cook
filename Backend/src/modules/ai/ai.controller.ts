import type { RequestHandler } from 'express';
import { aiChatRequestSchema, aiRecipeRequestSchema, recipeDraftRequestSchema, type CookingPlan, type FallbackChoice } from './ai.types.js';
import { extractRecipeDraft, generateChatTurn, generateRecipeSuggestions, resolveIngredientsToEnglish, selectExternalRecipeHighlights } from './ollama.client.js';
import { getTheMealDbRecipeById, searchTheMealDbRecipes, searchTheMealDbRecipesByCuisine } from '../recipes/themealdb.client.js';
import type { ExternalRecipe } from '../recipes/interfaces/ExternalRecipe.js';
import { formatCuisineName, formatExternalRecipeExplanation, formatNoRecipeMatchReply, getFallbackOptions, hasNewPlanDetails, normalizeIngredient, parseStructuredRecipeDraft, toExternalChatRecipe } from '../../back-end-helpers/ai-recipe.helpers.js';
import { isOllamaError } from '../../back-end-helpers/ollama-error.helpers.js';
import { keepStatedDetails } from '../../back-end-helpers/recipe-draft.helpers.js';
import { resolveTikTokUrl } from '../recipes/tiktok.client.js';

// File Helpers
const getRecipesForPlan = async (plan: CookingPlan) => {
  const externalRecipes = plan.ingredients.length > 0
    ? await searchTheMealDbRecipes(plan.ingredients, plan.cuisine)
    : await searchTheMealDbRecipesByCuisine(plan.cuisine);
  const availableIngredients = new Set(plan.ingredients.map(normalizeIngredient));

  if (externalRecipes.length > 0) {
    const highlights = await selectExternalRecipeHighlights(plan, externalRecipes.slice(0, 5));
    return { reply: formatExternalRecipeExplanation(plan, externalRecipes, highlights.recipeIds), recipes: externalRecipes.map((recipe) => toExternalChatRecipe(recipe, availableIngredients)), fallbackOptions: [] };
  }

  return { reply: '', recipes: [], fallbackOptions: getFallbackOptions(plan.cuisine) };
};

const getFallbackRecipes = async (plan: CookingPlan, choice: FallbackChoice) => {
  const availableIngredients = new Set(plan.ingredients.map(normalizeIngredient));

  if (choice === 'relax_ingredients') {
    const recipes = await searchTheMealDbRecipesByCuisine(plan.cuisine);
    const highlights = recipes.length > 0 ? await selectExternalRecipeHighlights(plan, recipes.slice(0, 5)) : null;
    return {
      reply: highlights
        ? formatExternalRecipeExplanation(plan, recipes, highlights.recipeIds)
        : `I still couldn't find ${formatCuisineName(plan.cuisine)} recipes from our recipe source.`,
      recipes: recipes.map((recipe) => toExternalChatRecipe(recipe, availableIngredients)),
    };
  }

  if (choice === 'relax_cuisine') {
    const recipes = await searchTheMealDbRecipes(plan.ingredients, 'any');
    const highlights = recipes.length > 0 ? await selectExternalRecipeHighlights(plan, recipes.slice(0, 5)) : null;
    return {
      reply: highlights
        ? formatExternalRecipeExplanation(plan, recipes, highlights.recipeIds)
        : 'I could not find source recipes for those ingredients.',
      recipes: recipes.map((recipe) => toExternalChatRecipe(recipe, availableIngredients)),
    };
  }

  throw new Error(`Unsupported recipe fallback choice: ${choice}`);
};

const getShownRecipes = async (shownRecipeIds: string[]) => {
  const shownRecipes: ExternalRecipe[] = [];

  for (const id of shownRecipeIds) {
    const recipe = await getTheMealDbRecipeById(id);
    if (recipe) shownRecipes.push(recipe);
  }

  return shownRecipes;
};

export const generateRecipes: RequestHandler = async (request, response, next) => {
  const parsedRequest = aiRecipeRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'A non-empty message is required.',
        details: parsedRequest.error.flatten(),
      },
    });
    return;
  }

  const { message, cuisinePreference } = parsedRequest.data;

  try {
    const generated = await generateRecipeSuggestions(message, cuisinePreference);
    const availableIngredients = new Set(generated.availableIngredients.map(normalizeIngredient));

    const recipes = generated.recipes.map((recipe) => ({
      ...recipe,
      source: 'ai-generated' as const,
      alreadyHave: recipe.ingredients.filter((ingredient) => availableIngredients.has(normalizeIngredient(ingredient.name))),
      missingIngredients: recipe.ingredients.filter((ingredient) => !ingredient.optional && !availableIngredients.has(normalizeIngredient(ingredient.name))),
    }));

    response.status(200).json({
      data: {
        availableIngredients: generated.availableIngredients,
        preferences: generated.preferences,
        recipes,
      },
    });
  } catch (error) {
    if (isOllamaError(error, 'OLLAMA_UNAVAILABLE')) {
      response.status(503).json({
        error: {
          code: 'AI_PROVIDER_UNAVAILABLE',
          message: 'The recipe provider is temporarily unavailable. Please try again shortly.',
        },
      });
      return;
    }

    next(error);
  }
};

export const createRecipeDraft: RequestHandler = async (request, response, next) => {
  const parsedRequest = recipeDraftRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: parsedRequest.error.flatten().fieldErrors.videoUrl?.[0] ?? 'Recipe text must be between 20 and 4,000 characters.',
        details: parsedRequest.error.flatten(),
      },
    });
    return;
  }

  const { rawText, videoUrl, isSpokenText } = parsedRequest.data;

  let sourceUrl: string | null = null;

  try {
    if (videoUrl) sourceUrl = await resolveTikTokUrl(videoUrl);

    const locallyParsedDraft = parseStructuredRecipeDraft(rawText);
    const importedDraft = locallyParsedDraft ? null : await extractRecipeDraft(rawText, isSpokenText);
    const draft = locallyParsedDraft ?? keepStatedDetails(importedDraft!.draft, rawText);

    response.status(200).json({
      data: {
        draft,
        sourceUrl,
        importWarning: importedDraft?.mayBeIncomplete
          ? 'Some details may be missing because the recipe importer reached its response limit. Review the ingredients and steps before saving.'
          : undefined,
      },
    });
  } catch (error) {
    if (isOllamaError(error, 'OLLAMA_UNAVAILABLE')) {
      response.status(503).json({
        error: {
          code: 'AI_PROVIDER_UNAVAILABLE',
          message: 'The recipe importer is temporarily unavailable. Please try again shortly.',
        },
      });
      return;
    }

    if (isOllamaError(error, 'OLLAMA_INVALID_RESPONSE')) {
      response.status(422).json({
        error: {
          code: 'AI_PROVIDER_INVALID_RESPONSE',
          message: 'The recipe importer could not turn that text into a complete draft. Please paste the ingredients and steps as separate lists, then try again.',
        },
      });
      return;
    }

    next(error);
  }
};

export const continueCookingConversation: RequestHandler = async (request, response, next) => {
  const parsedRequest = aiChatRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'A non-empty chat message is required.',
        details: parsedRequest.error.flatten(),
      },
    });
    return;
  }

  const { message, plan, history, fallbackChoice, findRecipes, shownRecipeIds } = parsedRequest.data;
  let searchPlan: CookingPlan = plan;

  try {
    if (fallbackChoice) {
      const fallbackResult = await getFallbackRecipes(plan, fallbackChoice);
      response.status(200).json({
        data: {
          reply: fallbackResult.reply,
          action: 'generate_recipe',
          plan,
          followUpOptions: [],
          fallbackOptions: [],
          offerRecipeSearch: false,
          recipes: fallbackResult.recipes,
        },
      });
      return;
    }

    // The Find recipes button already has a plan to search, so it does not need the AI to read the message.
    if (!findRecipes || plan.ingredients.length === 0) {
      const chatTurn = await generateChatTurn(message, plan, history, await getShownRecipes(shownRecipeIds));
      const { ingredients, cuisine } = chatTurn.plan;
      const asksForRecipes = chatTurn.intent === 'find_recipes';
      const shouldSearch = asksForRecipes ? ingredients.length > 0 || cuisine !== 'any' : findRecipes && ingredients.length > 0;

      if (!shouldSearch) {
        response.status(200).json({
          data: {
            reply: asksForRecipes ? 'Happy to help! What ingredients do you have, or which cuisine are you craving?' : chatTurn.reply,
            action: 'answer',
            plan: chatTurn.plan,
            followUpOptions: !asksForRecipes && chatTurn.followUpOptions.length >= 2 ? chatTurn.followUpOptions : [],
            fallbackOptions: [],
            offerRecipeSearch: ingredients.length > 0 && hasNewPlanDetails(plan, chatTurn.plan),
            recipes: [],
          },
        });
        return;
      }

      searchPlan = chatTurn.plan;
    }

    searchPlan = { ...searchPlan, ingredients: await resolveIngredientsToEnglish(searchPlan.ingredients) };
    const recipeResult = await getRecipesForPlan(searchPlan);
    const hasFallbackOptions = recipeResult.fallbackOptions.length > 0;

    response.status(200).json({
      data: {
        reply: hasFallbackOptions ? formatNoRecipeMatchReply(searchPlan.cuisine) : recipeResult.reply,
        action: hasFallbackOptions ? 'choose_fallback' : 'generate_recipe',
        plan: searchPlan,
        followUpOptions: [],
        fallbackOptions: recipeResult.fallbackOptions,
        offerRecipeSearch: false,
        recipes: recipeResult.recipes,
      },
    });
  } catch (error) {
    if (isOllamaError(error, 'OLLAMA_UNAVAILABLE')) {
      response.status(503).json({
        error: {
          code: 'AI_PROVIDER_UNAVAILABLE',
          message: 'The recipe provider is temporarily unavailable. Please try again shortly.',
        },
      });
      return;
    }

    if (isOllamaError(error, 'OLLAMA_INVALID_RESPONSE')) {
      response.status(502).json({
        error: {
          code: 'AI_PROVIDER_INVALID_RESPONSE',
          message: 'The recipe provider could not produce a valid response. Please try again.',
        },
      });
      return;
    }

    next(error);
  }
};
