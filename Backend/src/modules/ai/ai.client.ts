import { env } from '../../config/env.js';
import { getRecipeCacheKey, trimExpiredCacheEntries } from '../../back-end-helpers/ollama-client.helpers.js';
import { createAiError, isAiOffline } from '../../back-end-helpers/ai-error.helpers.js';
import { buildChatTurnPrompt, buildExternalRecipeHighlightsPrompt, buildIngredientResolutionPrompt, buildRecipeDraftPrompt, buildRecipeSuggestionPrompt } from '../../back-end-helpers/ollama-prompt.helpers.js';
import { aiChatTurnSchema, aiExternalRecipeHighlightsSchema, aiIngredientResolutionSchema, chatTurnResponseFormat, ingredientResolutionResponseFormat } from './ai.schemas.js';
import { aiRecipeResponseSchema, recipeDraftSchema, type AiChatTurn, type AiExternalRecipeHighlights, type AiIngredientResolution, type AiRecipeResponse, type ChatHistoryMessage, type CookingPlan, type CuisinePreference } from './ai.types.js';
import { requestCloudflareAi } from './cloudflare-ai.client.js';
import { requestOllama } from './ollama.client.js';
import type { ExternalRecipe } from '../recipes/interfaces/ExternalRecipe.js';
import type { StructuredGenerationResult } from './interfaces/StructuredGenerationResult.js';
import type { AiGenerationOptions } from './interfaces/AiGenerationOptions.js';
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
        },
        required: ['name', 'quantity', 'optional'],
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

// Chat prompts include recent messages and shown recipes, so they need more context than a single request.
// Every call shares this size because Ollama reloads the model when num_ctx changes.
const defaultGenerationOptions: AiGenerationOptions = {
  temperature: 0.2,
  num_ctx: 4096,
  num_predict: 512,
};
const recipeImportGenerationOptions: AiGenerationOptions = {
  temperature: 0,
  num_ctx: 2048,
  num_predict: 768,
};
const speechImportGenerationOptions: AiGenerationOptions = {
  ...recipeImportGenerationOptions,
  num_ctx: 4096,
};

const generateStructuredResponse = async (
  prompt: string,
  format: object,
  operation: string,
  ollamaModel = env.ollamaModel,
  options = defaultGenerationOptions,
  timeoutMs = requestTimeoutMs,
): Promise<StructuredGenerationResult> => {
  const requestProvider = env.aiProvider === 'cloudflare' ? requestCloudflareAi : requestOllama;
  const { text, outputLimitReached } = await requestProvider({ prompt, format, operation, ollamaModel, options, timeoutMs });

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

// Speech is harder to follow than a written recipe, so Ollama uses its primary model and every provider gets more time.
export const extractRecipeDraft = async (rawText: string, isSpokenText = false): Promise<RecipeDraftImportResult> => {
  const prompt = buildRecipeDraftPrompt(rawText);
  const ollamaModel = isSpokenText ? env.ollamaModel : env.ollamaImportModel;

  try {
    const generated = await generateStructuredResponse(
      prompt,
      recipeDraftResponseSchema,
      'recipe draft import',
      ollamaModel,
      isSpokenText ? speechImportGenerationOptions : recipeImportGenerationOptions,
      isSpokenText ? speechImportTimeoutMs : requestTimeoutMs,
    );
    return {
      draft: recipeDraftSchema.parse(generated.result),
      mayBeIncomplete: generated.outputLimitReached,
    };
  } catch (error) {
    if (isAiOffline(error)) throw error;

    // Only Ollama has a second, larger model to try.
    if (env.aiProvider === 'cloudflare' || ollamaModel === env.ollamaModel) {
      throw createAiError('AI_INVALID_RESPONSE', 'The recipe importer could not create a complete draft.', error);
    }

    console.warn('Recipe import model returned an invalid draft. Retrying with the primary Ollama model.');

    try {
      const generated = await generateStructuredResponse(prompt, recipeDraftResponseSchema, 'recipe draft import retry');
      return {
        draft: recipeDraftSchema.parse(generated.result),
        mayBeIncomplete: true,
      };
    } catch (retryError) {
      if (isAiOffline(retryError)) throw retryError;
      throw createAiError('AI_INVALID_RESPONSE', 'The recipe importer could not create a complete draft.', retryError);
    }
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
