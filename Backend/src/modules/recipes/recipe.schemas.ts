import { z } from 'zod';
import { isTikTokUrl } from '../../back-end-helpers/tiktok.helpers.js';

export const mealDbResponseSchema = z.object({
  meals: z.array(z.record(z.unknown())).nullable(),
});

export const tikTokUrlSchema = z.string().trim().max(2_048).refine(isTikTokUrl, 'Paste a TikTok link that starts with https://.');

export const browseRecipeQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(24).default(12),
  search: z.string().trim().max(100).default(''),
  cuisine: z.string().trim().max(80).default('any'),
  ingredient: z.string().trim().max(80).default(''),
  source: z.enum(['all', 'themealdb', 'community']).default('all'),
  sort: z.enum(['saves', 'title']).default('saves'),
});

// Chat recipes have TheMealDB's plain number as their ID, and the catalog adds the source.
export const stepTimesParamsSchema = z.object({
  recipeId: z.union([
    z.string().regex(/^(themealdb:)?\d{1,10}$/).transform((recipeId) => ({ source: 'themealdb' as const, id: recipeId.replace('themealdb:', '') })),
    z.string().startsWith('community:').transform((recipeId) => recipeId.replace('community:', '')).pipe(z.string().uuid()).transform((id) => ({ source: 'community' as const, id })),
  ]),
});

const maxStepTimeSeconds = 3 * 60 * 60;

export const stepTimesSchema = z.array(z.object({
  position: z.number().int().min(0),
  text: z.string().min(1).max(5_000),
  // Kept in tenths of a second.
  startSeconds: z.number().min(0).max(maxStepTimeSeconds).transform((seconds) => Math.round(seconds * 10) / 10),
})).max(200).refine((stepTimes) => new Set(stepTimes.map(({ position }) => position)).size === stepTimes.length, 'Mark each step once.');

// Wiktionary groups definitions by language code; only Tagalog ("tl") is used.
export const wiktionaryResponseSchema = z.object({
  tl: z.array(z.object({
    partOfSpeech: z.string(),
    definitions: z.array(z.object({ definition: z.string() })),
  })).default([]),
});

// The drawings that cooking mode has. The frontend has the same list in types/cooking.ts.
export const ingredientDrawingSchema = z.enum([
  'garlic', 'onion', 'spring_onion', 'tomato', 'ginger', 'chilli', 'bell_pepper', 'potato', 'carrot', 'egg',
  'mushroom', 'citrus', 'calamansi', 'ampalaya', 'coconut_milk', 'banana_leaf', 'butter', 'cheese', 'salt', 'black_pepper',
  'sugar', 'leafy_greens', 'herbs', 'vegetable', 'root_vegetable', 'squash', 'fruit', 'beans_nuts', 'rice_grain', 'noodles',
  'bread', 'poultry', 'meat', 'fish', 'shellfish', 'sauce_bottle', 'oil_bottle', 'paste_jar', 'spice_jar', 'flour_bag',
  'milk_cream', 'water_stock', 'bowl',
]);
