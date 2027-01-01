import { getRecipeCacheKey, trimExpiredCacheEntries } from '../../back-end-helpers/recipe-cache.helpers.js';
import { createAiError, isAiOffline } from '../../back-end-helpers/ai-error.helpers.js';
import { buildChatTurnPrompt, buildExternalRecipeHighlightsPrompt, buildIngredientResolutionPrompt, buildRecipeDraftPrompt, buildRecipeSuggestionPrompt, buildStepLinesPrompt } from '../../back-end-helpers/ai-prompt.helpers.js';
import { getSuggestedTimes } from '../../back-end-helpers/step-time.helpers.js';
import { aiChatTurnSchema, aiExternalRecipeHighlightsSchema, aiIngredientResolutionSchema, aiStepLinesSchema, chatTurnResponseFormat, ingredientResolutionResponseFormat } from './ai.schemas.js';
import { aiRecipeResponseSchema, recipeDraftSchema, type AiChatTurn, type AiExternalRecipeHighlights, type AiIngredientResolution, type AiRecipeResponse, type ChatHistoryMessage, type CookingPlan, type CuisinePreference } from './ai.types.js';
import { requestCloudflareAi } from './cloudflare-ai.client.js';
import type { ExternalRecipe } from '../recipes/interfaces/ExternalRecipe.js';
import type { SpokenLine } from '../recipe-imports/interfaces/SpokenLine.js';
import type { StructuredGenerationResult } from './interfaces/StructuredGenerationResult.js';
import type { RecipeDraftImportResult } from './interfaces/RecipeDraftImportResult.js';

const recipeResponseSchema = {
  type: 'object',
  properties: {
    availableIngredients: { type: 'array', items: { type: 'string' } },
    preferences: { type: 'array', items: { type: 'string' } },
    recipes: {
      type: 'array',
      minItems: 1,
      maxItems: 2,
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          cookingTimeMinutes: { type: 'integer' },
          difficulty: { type: 'string', enum: ['Easy', 'Medium', 'Hard'] },
          ingredients: {
            type: 'array',
            maxItems: 12,
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                quantity: { type: 'string' },
                optional: { type: 'boolean' },
              },
              required: ['name', 'quantity', 'optional'],
            },
          },
          steps: { type: 'array', maxItems: 6, items: { type: 'string' } },
          videoSearchQuery: { type: 'string' },
          recommendationReason: { type: 'string' },
        },
        required: ['title', 'description', 'cookingTimeMinutes', 'difficulty', 'ingredients', 'steps', 'videoSearchQuery', 'recommendationReason'],
      },
    },
  },
  required: ['availableIngredients', 'preferences', 'recipes'],
} as const;

const recipeDraftResponseSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    description: { type: 'string' },
    cuisine: { type: 'string', enum: ['any', 'filipino', 'asian', 'italian', 'western', 'other'] },
    cookingTimeMinutes: { anyOf: [{ type: 'integer' }, { type: 'null' }] },
    difficulty: { anyOf: [{ type: 'string', enum: ['Easy', 'Medium', 'Hard'] }, { type: 'null' }] },
    ingredients: {
      type: 'array',
      minItems: 1,
      maxItems: 20,
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          quantity: { type: 'string' },
          optional: { type: 'boolean' },
          englishName: { type: 'string' },
        },
        required: ['name', 'quantity', 'optional', 'englishName'],
      },
    },
    steps: { type: 'array', minItems: 1, maxItems: 12, items: { type: 'string' } },
  },
  required: ['title', 'description', 'cuisine', 'cookingTimeMinutes', 'difficulty', 'ingredients', 'steps'],
} as const;

const externalRecipeHighlightsResponseSchema = {
  type: 'object',
  properties: {
    recipeIds: { type: 'array', minItems: 1, maxItems: 2, items: { type: 'string' } },
  },
  required: ['recipeIds'],
} as const;

const recipeCache = new Map<string, { expiresAt: number; result: AiRecipeResponse }>();
const cacheTtlMs = 5 * 60 * 1_000;
const requestTimeoutMs = 90_000;
const speechImportTimeoutMs = 170_000;
const stepLinesTimeoutMs = 15_000;
const defaultTemperature = 0.2;
// Imports copy stated facts, so they need the least variation.
const importTemperature = 0;

const generateStructuredResponse = async (
  prompt: string,
  format: object,
  operation: string,
  temperature = defaultTemperature,
  timeoutMs = requestTimeoutMs,
): Promise<StructuredGenerationResult> => {
  const { text, outputLimitReached } = await requestCloudflareAi({ prompt, format, operation, temperature, timeoutMs });

  try {
    return { result: JSON.parse(text) as unknown, outputLimitReached };
  } catch (error) {
    throw createAiError('AI_INVALID_RESPONSE', `${operation} returned incomplete or invalid JSON.`, error);
  }
};

export const generateRecipeSuggestions = async (message: string, cuisinePreference: CuisinePreference): Promise<AiRecipeResponse> => {
  const now = Date.now();
  const cacheKey = getRecipeCacheKey(message, cuisinePreference);
  trimExpiredCacheEntries(recipeCache, now);

  const cached = recipeCache.get(cacheKey);
  if (cached) {
    return cached.result;
  }

  const generated = await generateStructuredResponse(buildRecipeSuggestionPrompt(message, cuisinePreference), recipeResponseSchema, 'recipe suggestions');
  const result = aiRecipeResponseSchema.parse(generated.result);
  recipeCache.set(cacheKey, { expiresAt: now + cacheTtlMs, result });

  return result;
};

export const resolveIngredientsToEnglish = async (ingredients: string[]): Promise<string[]> => {
  if (ingredients.length === 0) return [];

  const generated = await generateStructuredResponse(buildIngredientResolutionPrompt(ingredients), ingredientResolutionResponseFormat, 'ingredient language resolution');
  const parsedResolution = aiIngredientResolutionSchema.safeParse(generated.result);

  if (!parsedResolution.success || parsedResolution.data.ingredients.length !== ingredients.length) {
    throw createAiError('AI_INVALID_RESPONSE', 'The ingredient resolver did not return one English ingredient for every supplied ingredient.', parsedResolution.success ? undefined : parsedResolution.error);
  }

  const { ingredients: resolvedIngredients }: AiIngredientResolution = parsedResolution.data;
  return resolvedIngredients;
};

// Speech is harder to follow than a written recipe, so it gets more time.
export const extractRecipeDraft = async (rawText: string, isSpokenText = false): Promise<RecipeDraftImportResult> => {
  try {
    const generated = await generateStructuredResponse(
      buildRecipeDraftPrompt(rawText),
      recipeDraftResponseSchema,
      'recipe draft import',
      importTemperature,
      isSpokenText ? speechImportTimeoutMs : requestTimeoutMs,
    );

    return {
      draft: recipeDraftSchema.parse(generated.result),
      mayBeIncomplete: generated.outputLimitReached,
    };
  } catch (error) {
    if (isAiOffline(error)) throw error;

    throw createAiError('AI_INVALID_RESPONSE', 'The recipe importer could not create a complete draft.', error);
  }
};

// AI only picks the spoken line of each step. Without an answer, the creator marks the steps by hand.
export const suggestStepTimes = async (steps: string[], spokenLines: SpokenLine[]): Promise<(number | null)[]> => {
  if (steps.length === 0 || spokenLines.length === 0) return steps.map(() => null);

  const format = {
    type: 'object',
    properties: { lines: { type: 'array', minItems: steps.length, maxItems: steps.length, items: { type: 'integer' } } },
    required: ['lines'],
  };

  try {
    const generated = await generateStructuredResponse(buildStepLinesPrompt(steps, spokenLines), format, 'step time suggestions', importTemperature, stepLinesTimeoutMs);

    return getSuggestedTimes(steps.length, aiStepLinesSchema.parse(generated.result).lines, spokenLines);
  } catch (error) {
    console.warn('Step times could not be suggested.', error instanceof Error ? error.message : error);
    return steps.map(() => null);
  }
};

export const selectExternalRecipeHighlights = async (plan: CookingPlan, recipes: ExternalRecipe[]): Promise<AiExternalRecipeHighlights> => {
  const generated = await generateStructuredResponse(buildExternalRecipeHighlightsPrompt(plan, recipes), externalRecipeHighlightsResponseSchema, 'external recipe highlights');
  return aiExternalRecipeHighlightsSchema.parse(generated.result);
};

export const generateChatTurn = async (message: string, plan: CookingPlan, history: ChatHistoryMessage[], shownRecipes: ExternalRecipe[]): Promise<AiChatTurn> => {
  const generated = await generateStructuredResponse(buildChatTurnPrompt(message, plan, history, shownRecipes), chatTurnResponseFormat, 'chat turn');
  const parsedChatTurn = aiChatTurnSchema.safeParse(generated.result);

  if (!parsedChatTurn.success) {
    throw createAiError('AI_INVALID_RESPONSE', 'The assistant did not return a usable chat reply.', parsedChatTurn.error);
  }

  return parsedChatTurn.data;
};
