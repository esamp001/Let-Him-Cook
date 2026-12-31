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

// Wiktionary groups definitions by language code; only Tagalog ("tl") is used.
export const wiktionaryResponseSchema = z.object({
  tl: z.array(z.object({
    partOfSpeech: z.string(),
    definitions: z.array(z.object({ definition: z.string() })),
  })).default([]),
});
