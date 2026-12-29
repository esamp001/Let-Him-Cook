import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import { requireVerifiedEmail } from '../../middleware/requireVerifiedEmail.js';
import { getLinkImportUsage, importTikTokRecipeText } from './recipe-import.controller.js';

export const recipeImportRouter = Router();

recipeImportRouter.get('/usage', requireAuth, getLinkImportUsage);
recipeImportRouter.post('/tiktok', requireAuth, requireVerifiedEmail, importTikTokRecipeText);
