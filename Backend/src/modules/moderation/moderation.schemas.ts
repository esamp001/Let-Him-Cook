import { z } from 'zod';
import { communityRecipeStatusSchema } from '../community/community.schemas.js';

export const moderationActionSchema = z.enum(['approve', 'reject', 'unpublish', 'restore']);
export const reportStatusSchema = z.enum(['open', 'resolved', 'dismissed']);

export const moderationQueueQuerySchema = z.object({
  status: communityRecipeStatusSchema.optional(),
});

export const moderationActionRequestSchema = z.object({
  action: moderationActionSchema,
  note: z.string().trim().max(1_000).optional(),
});

export const reportListQuerySchema = z.object({
  status: reportStatusSchema.default('open'),
});

export const reportIdParamsSchema = z.object({
  reportId: z.string().uuid(),
});

export const mealIdParamsSchema = z.object({
  mealId: z.string().regex(/^\d{1,10}$/),
});

const maxStepTimeSeconds = 3 * 60 * 60;

export const tutorialStepTimesRequestSchema = z.object({
  videoId: z.string().regex(/^[\w-]{11}$/),
  stepTimes: z.array(z.object({
    position: z.number().int().min(0),
    text: z.string().min(1).max(5_000),
    // Kept in tenths of a second.
    startSeconds: z.number().min(0).max(maxStepTimeSeconds).transform((seconds) => Math.round(seconds * 10) / 10),
  })).max(200).refine((stepTimes) => new Set(stepTimes.map(({ position }) => position)).size === stepTimes.length, 'Mark each step once.'),
});

export const resolveReportRequestSchema = z.object({
  status: z.enum(['resolved', 'dismissed']),
});
