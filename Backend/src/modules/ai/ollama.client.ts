import { env } from '../../config/env.js';
import { getRecipeCacheKey, logOllamaTiming, trimExpiredCacheEntries } from '../../back-end-helpers/ollama-client.helpers.js';
import { createOllamaError, isOllamaError } from '../../back-end-helpers/ollama-error.helpers.js';
import { buildChatTurnPrompt, buildExternalRecipeHighlightsPrompt, buildIngredientResolutionPrompt, buildRecipeDraftPrompt, buildRecipeSuggestionPrompt } from '../../back-end-helpers/ollama-prompt.helpers.js';
import { aiChatTurnSchema, aiExternalRecipeHighlightsSchema, aiIngredientResolutionSchema, chatTurnResponseFormat, ingredientResolutionResponseFormat } from './ai.schemas.js';
import { aiRecipeResponseSchema, recipeDraftSchema, type AiChatTurn, type AiExternalRecipeHighlights, type AiIngredientResolution, type AiRecipeResponse, type ChatHistoryMessage, type CookingPlan, type CuisinePreference } from './ai.types.js';
import type { ExternalRecipe } from '../recipes/interfaces/ExternalRecipe.js';
import type { OllamaGenerateResponse } from './interfaces/OllamaGenerateResponse.js';
import type { StructuredGenerationResult } from './interfaces/StructuredGenerationResult.js';
import type { OllamaGenerationOptions } from './interfaces/OllamaGenerationOptions.js';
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
const ollamaRequestTimeoutMs = 90_000;
const speechImportTimeoutMs = 170_000;
const ollamaKeepAlive = '30m';

// Chat prompts include recent messages and shown recipes, so they need more context than a single request.
// Every call shares this size because Ollama reloads the model when num_ctx changes.
const defaultGenerationOptions: OllamaGenerationOptions = {
  temperature: 0.2,
  num_ctx: 4096,
  num_predict: 512,
};
const recipeImportGenerationOptions: OllamaGenerationOptions = {
  temperature: 0,
  num_ctx: 2048,
  num_predict: 768,
};
const speechImportGenerationOptions: OllamaGenerationOptions = {
  ...recipeImportGenerationOptions,
  num_ctx: 4096,
};

export const generateRecipeSuggestions = async (message: string, cuisinePreference: CuisinePreference): Promise<AiRecipeResponse> => {
  const now = Date.now();
  const cacheKey = getRecipeCacheKey(message, cuisinePreference);
  trimExpiredCacheEntries(recipeCache, now);

  const cached = recipeCache.get(cacheKey);
  if (cached) {
    return cached.result;
  }

  let apiResponse: Response;

  try {
    apiResponse = await fetch(new URL('/api/generate', env.ollamaBaseUrl), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(ollamaRequestTimeoutMs),
      body: JSON.stringify({
        model: env.ollamaModel,
        prompt: buildRecipeSuggestionPrompt(message, cuisinePreference),
        format: recipeResponseSchema,
        stream: false,
        think: false,
        keep_alive: ollamaKeepAlive,
        options: defaultGenerationOptions,
      }),
    });
  } catch (error) {
    throw createOllamaError('OLLAMA_UNAVAILABLE', 'Unable to connect to Ollama.', error);
  }

  if (!apiResponse.ok) {
    throw createOllamaError('OLLAMA_UNAVAILABLE', `Ollama returned status ${apiResponse.status}.`);
  }

  const payload = await apiResponse.json() as OllamaGenerateResponse;
  logOllamaTiming('recipe suggestions', payload);

  if (!payload.response) {
    throw new Error('Ollama returned an empty response.');
  }

  const result = aiRecipeResponseSchema.parse(JSON.parse(payload.response));
  recipeCache.set(cacheKey, { expiresAt: now + cacheTtlMs, result });

  return result;
};

const generateStructuredResponse = async (
  prompt: string,
  format: object,
  operation: string,
  model = env.ollamaModel,
  options = defaultGenerationOptions,
  timeoutMs = ollamaRequestTimeoutMs,
) => {
  let apiResponse: Response;

  try {
    apiResponse = await fetch(new URL('/api/generate', env.ollamaBaseUrl), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model,
        prompt,
        format,
        stream: false,
        think: false,
        keep_alive: ollamaKeepAlive,
        options,
      }),
    });
  } catch (error) {
    throw createOllamaError('OLLAMA_UNAVAILABLE', 'Unable to connect to Ollama.', error);
  }

  if (!apiResponse.ok) {
    throw createOllamaError('OLLAMA_UNAVAILABLE', `Ollama returned status ${apiResponse.status}.`);
  }

  const payload = await apiResponse.json() as OllamaGenerateResponse;
  logOllamaTiming(operation, payload);

  if (!payload.response) {
    throw new Error('Ollama returned an empty response.');
  }

  try {
    return {
      result: JSON.parse(payload.response) as unknown,
      outputLimitReached: payload.eval_count !== undefined && payload.eval_count >= options.num_predict,
    } satisfies StructuredGenerationResult;
  } catch (error) {
    throw createOllamaError('OLLAMA_INVALID_RESPONSE', `${operation} returned incomplete or invalid JSON.`, error);
  }
};

export const resolveIngredientsToEnglish = async (ingredients: string[]): Promise<string[]> => {
  if (ingredients.length === 0) return [];

  const generated = await generateStructuredResponse(buildIngredientResolutionPrompt(ingredients), ingredientResolutionResponseFormat, 'ingredient language resolution');
  const parsedResolution = aiIngredientResolutionSchema.safeParse(generated.result);

  if (!parsedResolution.success || parsedResolution.data.ingredients.length !== ingredients.length) {
    throw createOllamaError('OLLAMA_INVALID_RESPONSE', 'The ingredient resolver did not return one English ingredient for every supplied ingredient.', parsedResolution.success ? undefined : parsedResolution.error);
  }

  const { ingredients: resolvedIngredients }: AiIngredientResolution = parsedResolution.data;
  return resolvedIngredients;
};

// Speech is harder to follow than a written recipe, so it uses the primary model and gets more time.
export const extractRecipeDraft = async (rawText: string, isSpokenText = false): Promise<RecipeDraftImportResult> => {
  const prompt = buildRecipeDraftPrompt(rawText);
  const model = isSpokenText ? env.ollamaModel : env.ollamaImportModel;

  try {
    const generated = await generateStructuredResponse(
      prompt,
      recipeDraftResponseSchema,
      'recipe draft import',
      model,
      isSpokenText ? speechImportGenerationOptions : recipeImportGenerationOptions,
      isSpokenText ? speechImportTimeoutMs : ollamaRequestTimeoutMs,
    );
    return {
      draft: recipeDraftSchema.parse(generated.result),
      mayBeIncomplete: generated.outputLimitReached,
    };
  } catch (error) {
    if (isOllamaError(error, 'OLLAMA_UNAVAILABLE') || model === env.ollamaModel) {
      throw error;
    }

    console.warn('Recipe import model returned an invalid draft. Retrying with the primary Ollama model.');

    try {
      const generated = await generateStructuredResponse(
        prompt,
        recipeDraftResponseSchema,
        'recipe draft import retry',
        env.ollamaModel,
        defaultGenerationOptions,
      );
      return {
        draft: recipeDraftSchema.parse(generated.result),
        mayBeIncomplete: true,
      };
    } catch (retryError) {
      if (isOllamaError(retryError, 'OLLAMA_UNAVAILABLE')) throw retryError;
      throw createOllamaError('OLLAMA_INVALID_RESPONSE', 'The recipe importer could not create a complete draft. Please paste the ingredients and steps as separate lists, then try again.', retryError);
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
    throw createOllamaError('OLLAMA_INVALID_RESPONSE', 'The assistant did not return a usable chat reply.', parsedChatTurn.error);
  }

  return parsedChatTurn.data;
};
