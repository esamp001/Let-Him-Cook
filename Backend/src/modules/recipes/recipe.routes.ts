import { Router } from 'express';
import { optionalAuth } from '../../middleware/optionalAuth.js';
import { browseRecipes, listPopularRecipes, listSaveCounts, listStepTimes } from './recipe.controller.js';

export const recipeRouter = Router();

recipeRouter.get('/', browseRecipes);
recipeRouter.get('/popular', listPopularRecipes);
recipeRouter.get('/save-counts', listSaveCounts);
recipeRouter.get('/:recipeId/step-times', optionalAuth, listStepTimes);
