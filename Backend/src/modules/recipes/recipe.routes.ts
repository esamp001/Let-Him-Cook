import { Router } from 'express';
import { browseRecipes, listPopularRecipes, listSaveCounts } from './recipe.controller.js';

export const recipeRouter = Router();

recipeRouter.get('/', browseRecipes);
recipeRouter.get('/popular', listPopularRecipes);
recipeRouter.get('/save-counts', listSaveCounts);
