import { Router } from 'express';
import { ingredientWordRateLimit } from '../../middleware/rateLimits.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { requireVerifiedEmail } from '../../middleware/requireVerifiedEmail.js';
import { createIngredientWordRequests } from './ingredient-word.controller.js';

export const ingredientWordRouter = Router();

ingredientWordRouter.post('/requests', ingredientWordRateLimit, requireAuth, requireVerifiedEmail, createIngredientWordRequests);
