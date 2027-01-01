import { z } from 'zod';
import { tikTokUrlSchema } from '../recipes/recipe.schemas.js';
import { aiChatTurnSchema, aiExternalRecipeHighlightsSchema, aiIngredientResolutionSchema, chatHistoryMessageSchema, cuisinePreferenceSchema } from './ai.schemas.js';

export const fallbackChoiceSchema = z.enum(['broaden_ingredients', 'relax_ingredients', 'relax_cuisine']);

export const aiRecipeRequestSchema = z.object({
  message: z.string().trim().min(1).max(1_000),
  cuisinePreference: cuisinePreferenceSchema.optional().default('any'),
});

export const recipeDraftRequestSchema = z.object({
  rawText: z.string().trim().min(20).max(4_000),
  videoUrl: tikTokUrlSchema.optional(),
  isSpokenText: z.boolean().default(false),
  // Only a link import that read the speech has these.
  spokenLines: z.array(z.object({
    text: z.string().trim().min(1).max(1_000),
    startSeconds: z.number().min(0).max(3 * 60 * 60),
  })).max(300).default([]),
});

export const cookingPlanSchema = z.object({
  ingredients: z.array(z.string().trim().min(1)).max(20),
  cuisine: cuisinePreferenceSchema,
  preferences: z.array(z.string().trim().min(1)).max(8),
});

export const aiChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(1_000),
  plan: cookingPlanSchema.optional().default({
    ingredients: [],
    cuisine: 'any',
    preferences: [],
  }),
  history: z.array(chatHistoryMessageSchema).max(6).optional().default([]),
  fallbackChoice: fallbackChoiceSchema.optional(),
  findRecipes: z.boolean().optional().default(false),
  shownRecipeIds: z.array(z.string().trim().min(1).max(64)).max(10).optional().default([]),
});

export const generatedIngredientSchema = z.object({
  name: z.string().trim().min(1),
  quantity: z.string().trim().min(1),
  optional: z.boolean(),
});

// Only drafts have an English name. The page chooses a drawing with it, so a missing one never rejects the draft.
export const draftIngredientSchema = generatedIngredientSchema.extend({
  englishName: z.string().trim().max(80).catch(''),
});

export const recipeDraftSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  cuisine: z.enum(['any', 'filipino', 'asian', 'italian', 'western', 'other']),
  cookingTimeMinutes: z.number().int().positive().nullable(),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).nullable(),
  ingredients: z.array(draftIngredientSchema).min(1).max(30),
  steps: z.array(z.string().trim().min(1)).min(1).max(20),
});

export const generatedRecipeSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  cookingTimeMinutes: z.number().int().positive(),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  ingredients: z.array(generatedIngredientSchema).min(1).max(12),
  steps: z.array(z.string().trim().min(1)).min(1).max(6),
  videoSearchQuery: z.string().trim().min(1),
  recommendationReason: z.string().trim().min(1),
});

export const aiRecipeResponseSchema = z.object({
  availableIngredients: z.array(z.string().trim().min(1)),
  preferences: z.array(z.string().trim().min(1)),
  recipes: z.array(generatedRecipeSchema).min(1).max(2),
});

export type AiRecipeRequest = z.infer<typeof aiRecipeRequestSchema>;
export type RecipeDraftRequest = z.infer<typeof recipeDraftRequestSchema>;
export type RecipeDraft = z.infer<typeof recipeDraftSchema>;
export type AiRecipeResponse = z.infer<typeof aiRecipeResponseSchema>;
export type CuisinePreference = z.infer<typeof cuisinePreferenceSchema>;
export type FallbackChoice = z.infer<typeof fallbackChoiceSchema>;
export type CookingPlan = z.infer<typeof cookingPlanSchema>;
export type ChatHistoryMessage = z.infer<typeof chatHistoryMessageSchema>;
export type AiChatTurn = z.infer<typeof aiChatTurnSchema>;
export type AiExternalRecipeHighlights = z.infer<typeof aiExternalRecipeHighlightsSchema>;
export type AiIngredientResolution = z.infer<typeof aiIngredientResolutionSchema>;
