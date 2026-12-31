import { z } from 'zod';
import { tikTokUrlSchema } from '../recipes/recipe.schemas.js';

export const tikTokImportRequestSchema = z.object({
  videoUrl: tikTokUrlSchema,
});

export const supadataMetadataSchema = z.object({
  title: z.string().nullish(),
  description: z.string().nullish(),
  media: z.object({ duration: z.number().nonnegative().nullish(), thumbnailUrl: z.string().nullish() }).nullish(),
});

// Speech arrives directly, or as a job that is checked until it finishes. A video without speech has an empty list.
export const supadataTranscriptSchema = z.object({
  jobId: z.string().optional(),
  status: z.enum(['queued', 'active', 'completed', 'failed']).optional(),
  content: z.union([z.string(), z.array(z.unknown())]).optional(),
});
