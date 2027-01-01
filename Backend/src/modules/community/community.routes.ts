import express, { Router } from 'express';
import { optionalAuth } from '../../middleware/optionalAuth.js';
import { photoRateLimit } from '../../middleware/rateLimits.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { requireVerifiedEmail } from '../../middleware/requireVerifiedEmail.js';
import { createMyRecipe, deleteMyRecipe, getFeedback, getPhoto, listMyRecipes, removePhoto, removeReaction, reportRecipe, savePhotoLink, saveStepTimes, saveTikTokCover, setReaction, submitMyRecipe, uploadPhoto } from './community.controller.js';

export const communityRouter = Router();

communityRouter.get('/my-recipes', requireAuth, listMyRecipes);
communityRouter.post('/recipes', requireAuth, createMyRecipe);
communityRouter.delete('/recipes/:recipeId', requireAuth, deleteMyRecipe);
communityRouter.post('/recipes/:recipeId/submit', requireAuth, requireVerifiedEmail, submitMyRecipe);
communityRouter.get('/recipes/:recipeId/photo', optionalAuth, getPhoto);
communityRouter.put('/recipes/:recipeId/photo', requireAuth, savePhotoLink);
communityRouter.put('/recipes/:recipeId/photo/upload', photoRateLimit, requireAuth, express.raw({ type: 'image/jpeg', limit: '2mb' }), uploadPhoto);
communityRouter.put('/recipes/:recipeId/photo/tiktok-cover', photoRateLimit, requireAuth, saveTikTokCover);
communityRouter.delete('/recipes/:recipeId/photo', requireAuth, removePhoto);
communityRouter.put('/recipes/:recipeId/step-times', requireAuth, saveStepTimes);
communityRouter.get('/recipes/:recipeId/feedback', optionalAuth, getFeedback);
communityRouter.put('/recipes/:recipeId/reaction', requireAuth, requireVerifiedEmail, setReaction);
communityRouter.delete('/recipes/:recipeId/reaction', requireAuth, requireVerifiedEmail, removeReaction);
communityRouter.post('/recipes/:recipeId/reports', requireAuth, requireVerifiedEmail, reportRecipe);
