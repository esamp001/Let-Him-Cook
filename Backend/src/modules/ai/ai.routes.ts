import { Router } from 'express';
import { aiRateLimit } from '../../middleware/rateLimits.js';
import { continueCookingConversation, createRecipeDraft, generateRecipes } from './ai.controller.js';

export const aiRouter = Router();

// All AI routes share one count, because each request uses the shared daily AI limit.
aiRouter.use(aiRateLimit);

aiRouter.post('/recipes', generateRecipes);
aiRouter.post('/recipe-drafts', createRecipeDraft);
aiRouter.post('/chat', continueCookingConversation);
