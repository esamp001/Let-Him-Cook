import { z } from 'zod';

export const cuisinePreferenceSchema = z.enum(['any', 'filipino', 'asian', 'italian', 'western']);

export const aiExternalRecipeHighlightsSchema = z.object({
  recipeIds: z.array(z.string().trim().min(1)).min(1).max(2),
});

export const aiIngredientResolutionSchema = z.object({
  ingredients: z.array(z.string().trim().min(1)).min(1).max(20),
});

export const chatHistoryMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(8_000).transform((content) => content.slice(0, 500)),
});

// messageInEnglish comes first so the model understands the message, in any language, before it chooses an intent.
export const aiChatTurnSchema = z.object({
  messageInEnglish: z.string(),
  intent: z.enum(['chat', 'find_recipes']),
  plan: z.object({
    ingredients: z.array(z.string().trim().min(1)).max(20),
    cuisine: cuisinePreferenceSchema,
    preferences: z.array(z.string().trim().min(1)).max(8),
  }),
  reply: z.string().trim().min(1).max(2_000),
  followUpOptions: z.array(z.string().trim().min(1)).max(6),
});

export const chatTurnResponseFormat = {
  type: 'object',
  properties: {
    messageInEnglish: { type: 'string' },
    intent: { type: 'string', enum: ['chat', 'find_recipes'] },
    plan: {
      type: 'object',
      properties: {
        ingredients: { type: 'array', items: { type: 'string' }, maxItems: 20 },
        cuisine: { type: 'string', enum: ['any', 'filipino', 'asian', 'italian', 'western'] },
        preferences: { type: 'array', items: { type: 'string' }, maxItems: 8 },
      },
      required: ['ingredients', 'cuisine', 'preferences'],
    },
    reply: { type: 'string' },
    followUpOptions: { type: 'array', minItems: 0, maxItems: 6, items: { type: 'string' } },
  },
  required: ['messageInEnglish', 'intent', 'plan', 'reply', 'followUpOptions'],
} as const;

export const ingredientResolutionResponseFormat = {
  type: 'object',
  properties: {
    ingredients: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'string' } },
  },
  required: ['ingredients'],
} as const;

// The number of the spoken line for each step, or -1 when no line describes it.
export const aiStepLinesSchema = z.object({ lines: z.array(z.number().int()) });
