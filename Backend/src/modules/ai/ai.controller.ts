import type { RequestHandler } from 'express';
import { aiChatRequestSchema, aiRecipeRequestSchema, recipeDraftRequestSchema, type CookingPlan, type FallbackChoice } from './ai.types.js';
import { extractRecipeDraft, generateChatTurn, generateRecipeSuggestions, resolveIngredientsToEnglish, selectExternalRecipeHighlights, suggestStepTimes } from './ai.client.js';
import { findTheMealDbIngredientNames, getTheMealDbRecipeById, listTheMealDbAreaNames, listTheMealDbRecipes, searchTheMealDbRecipes } from '../recipes/themealdb.client.js';
import { findIngredientWordSets } from '../ingredient-words/ingredient-word.repository.js';
import type { ExternalRecipe } from '../recipes/interfaces/ExternalRecipe.js';
import { formatCuisineName, formatExternalRecipeExplanation, formatNoRecipeMatchReply, getFallbackOptions, hasNewPlanDetails, normalizeIngredient, parseStructuredRecipeDraft, toCommunitySourceRecipe, toExternalChatRecipe } from '../../back-end-helpers/ai-recipe.helpers.js';
import { countMatchedIngredients, getBroaderIngredients, getIngredientWords, isSameIngredient, rankByIngredients } from '../../back-end-helpers/ingredient-match.helpers.js';
import { getAiOfflineError, getInvalidReplyReason, isAiError, isAiOffline } from '../../back-end-helpers/ai-error.helpers.js';
import { normalizeIngredientWord, removeIngredientWords } from '../../back-end-helpers/ingredient-word.helpers.js';
import { keepStatedDetails } from '../../back-end-helpers/recipe-draft.helpers.js';
import { matchesCuisine } from '../../back-end-helpers/themealdb-recipe.helpers.js';
import { listPublishedCommunityRecipes } from '../recipes/recipe.repository.js';
import { listCuisineCountries } from '../recipes/cuisine-country.repository.js';
import { findIngredientTranslations, saveIngredientTranslation } from '../recipes/ingredient-translation.repository.js';
import type { IngredientTranslations } from '../recipes/recipe.types.js';
import { resolveTikTokUrl } from '../recipes/tiktok.client.js';
import { translateTagalogWord } from '../recipes/wiktionary.client.js';

const maxLookupsPerSearch = 10;
const maxCuisineRecipes = 100;

// File Helpers
// Looks up each new word of the published recipes once, so later searches only read the database.
const getIngredientTranslations = async (communityRecipes: ExternalRecipe[], requestedIngredients: string[]): Promise<IngredientTranslations> => {
  const recipeWords = [...new Set(communityRecipes.flatMap((recipe) => recipe.ingredients.flatMap(({ name }) => getIngredientWords(name))))];
  const translations = await findIngredientTranslations([...recipeWords, ...requestedIngredients.flatMap(getIngredientWords)]);

  try {
    // Only words from published recipes are sent to the dictionary, never what the user typed.
    for (const word of recipeWords.filter((recipeWord) => !translations.has(recipeWord)).slice(0, maxLookupsPerSearch)) {
      const englishNames = await translateTagalogWord(word);
      await saveIngredientTranslation(word, englishNames);
      translations.set(word, englishNames);
    }
  } catch (error) {
    // The dictionary is optional: search with the saved words now, and try the rest on the next search.
    console.warn('Ingredient translation stopped.', error instanceof Error ? error.message : error);
  }

  return translations;
};

// TheMealDB can use another name, such as "Aubergine" for eggplant. Its names count as the user's ingredient.
const addTheMealDbNames = async (translations: IngredientTranslations, ingredients: string[]): Promise<IngredientTranslations> => {
  const extendedTranslations = new Map(translations);

  for (const ingredient of ingredients) {
    for (const name of await findTheMealDbIngredientNames(ingredient)) {
      const [word, ...otherWords] = getIngredientWords(name);
      if (word && otherWords.length === 0 && !isSameIngredient(name, ingredient)) extendedTranslations.set(word, [...(extendedTranslations.get(word) ?? []), ingredient]);
    }
  }

  return extendedTranslations;
};

const searchRecipes = async (ingredients: string[], cuisine: CookingPlan['cuisine'], rankingIngredients = ingredients) => {
  const publishedRecipes = (await listPublishedCommunityRecipes()).map(toCommunitySourceRecipe);
  const translations = await addTheMealDbNames(await getIngredientTranslations(publishedRecipes, rankingIngredients), rankingIngredients);
  const areaNames = cuisine === 'any' ? [] : await listTheMealDbAreaNames(await listCuisineCountries(cuisine));
  const communityRecipes = publishedRecipes.filter((recipe) => ingredients.length === 0 || countMatchedIngredients(recipe, ingredients, translations) > 0);
  const mealDbRecipes = ingredients.length > 0 ? await searchTheMealDbRecipes(ingredients) : await listTheMealDbRecipes();
  const recipes = [...communityRecipes, ...mealDbRecipes].filter((recipe) => matchesCuisine(recipe, cuisine, areaNames));
  const rankedRecipes = rankByIngredients(recipes, rankingIngredients, translations);

  // A whole cuisine can have hundreds of recipes, which is too many for one chat reply.
  return { recipes: ingredients.length > 0 ? rankedRecipes : rankedRecipes.slice(0, maxCuisineRecipes), translations };
};

const describeRecipes = async (plan: CookingPlan, recipes: ExternalRecipe[], translations: IngredientTranslations) => {
  const highlights = await selectExternalRecipeHighlights(plan, recipes.slice(0, 5));

  return {
    reply: formatExternalRecipeExplanation(plan, recipes, highlights.recipeIds, translations),
    recipes: recipes.map((recipe) => toExternalChatRecipe(recipe, plan.ingredients, translations)),
  };
};

const getRecipesForPlan = async (plan: CookingPlan) => {
  const { recipes, translations } = await searchRecipes(plan.ingredients, plan.cuisine);

  if (recipes.length === 0) return { reply: formatNoRecipeMatchReply(plan.cuisine), recipes: [], fallbackOptions: getFallbackOptions(plan) };

  return { ...await describeRecipes(plan, recipes, translations), fallbackOptions: [] };
};

const getFallbackRecipes = async (plan: CookingPlan, choice: FallbackChoice) => {
  if (choice === 'broaden_ingredients') {
    const broaderPlan = { ...plan, ingredients: getBroaderIngredients(plan.ingredients) ?? plan.ingredients };
    const { recipes, translations } = await searchRecipes(broaderPlan.ingredients, plan.cuisine);
    if (recipes.length === 0) return { reply: `I couldn't find recipes with ${broaderPlan.ingredients.join(', ')} either.`, recipes: [] };

    const { reply } = await describeRecipes(broaderPlan, recipes, translations);
    return {
      reply: `These use ${broaderPlan.ingredients.join(', ')} instead of ${plan.ingredients.join(', ')}, so check the cut before you cook. ${reply}`,
      // Owned ingredients still come from what the user really has.
      recipes: recipes.map((recipe) => toExternalChatRecipe(recipe, plan.ingredients, translations)),
    };
  }

  if (choice === 'relax_ingredients') {
    const { recipes, translations } = await searchRecipes([], plan.cuisine, plan.ingredients);
    if (recipes.length === 0) return { reply: `I still couldn't find ${formatCuisineName(plan.cuisine)} recipes.`, recipes: [] };

    return describeRecipes(plan, recipes, translations);
  }

  if (choice === 'relax_cuisine') {
    const { recipes, translations } = await searchRecipes(plan.ingredients, 'any');
    if (recipes.length === 0) return { reply: 'I could not find recipes for those ingredients.', recipes: [] };

    return describeRecipes(plan, recipes, translations);
  }

  throw new Error(`Unsupported recipe fallback choice: ${choice}`);
};

const getShownRecipes = async (shownRecipeIds: string[]) => {
  const shownRecipes: ExternalRecipe[] = [];
  // Only published recipes are listed, so a recipe hidden since it was shown is not sent to the AI.
  const communityRecipes = shownRecipeIds.some((id) => id.startsWith('community:')) ? (await listPublishedCommunityRecipes()).map(toCommunitySourceRecipe) : [];

  for (const id of shownRecipeIds) {
    const recipe = communityRecipes.find((communityRecipe) => communityRecipe.id === id) ?? await getTheMealDbRecipeById(id);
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
    if (isAiOffline(error)) {
      response.status(503).json({ error: getAiOfflineError(error, 'The cooking assistant') });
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

  const { rawText, videoUrl, isSpokenText, spokenLines } = parsedRequest.data;

  let sourceUrl: string | null = null;
  let suggestedTimes: (number | null)[] = [];
  let confirmedFoods: string[] = [];

  try {
    if (videoUrl) sourceUrl = await resolveTikTokUrl(videoUrl);

    const locallyParsedDraft = parseStructuredRecipeDraft(rawText);
    const importedDraft = locallyParsedDraft ? null : await extractRecipeDraft(rawText, isSpokenText);
    let draft = locallyParsedDraft ?? keepStatedDetails(importedDraft!.draft, rawText);

    // Only AI can list a misheard word. Ingredients that the user typed are never removed.
    if (!locallyParsedDraft) {
      const { notFood, food } = await findIngredientWordSets(draft.ingredients.map(({ name }) => normalizeIngredientWord(name)), response.locals.authUser?.id ?? null);
      draft = removeIngredientWords(draft, notFood);
      confirmedFoods = draft.ingredients.map(({ name }) => name).filter((name) => food.includes(normalizeIngredientWord(name)));
    }

    suggestedTimes = await suggestStepTimes(draft.steps, spokenLines);

    response.status(200).json({
      data: {
        draft,
        suggestedTimes,
        confirmedFoods,
        sourceUrl,
        importWarning: importedDraft?.mayBeIncomplete
          ? 'Some details may be missing because the recipe importer reached its response limit. Review the ingredients and steps before saving.'
          : undefined,
      },
    });
  } catch (error) {
    if (isAiOffline(error)) {
      response.status(503).json({ error: getAiOfflineError(error, 'The recipe importer') });
      return;
    }

    if (isAiError(error, 'AI_INVALID_RESPONSE')) {
      console.warn(`Recipe draft rejected: ${getInvalidReplyReason(error.cause)}`);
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
        reply: recipeResult.reply,
        action: hasFallbackOptions ? 'choose_fallback' : 'generate_recipe',
        plan: searchPlan,
        followUpOptions: [],
        fallbackOptions: recipeResult.fallbackOptions,
        offerRecipeSearch: false,
        recipes: recipeResult.recipes,
      },
    });
  } catch (error) {
    if (isAiOffline(error)) {
      response.status(503).json({ error: getAiOfflineError(error, 'The cooking assistant') });
      return;
    }

    if (isAiError(error, 'AI_INVALID_RESPONSE')) {
      response.status(502).json({
        error: {
          code: 'AI_PROVIDER_INVALID_RESPONSE',
          message: 'The cooking assistant could not answer that. Please try again.',
        },
      });
      return;
    }

    next(error);
  }
};
