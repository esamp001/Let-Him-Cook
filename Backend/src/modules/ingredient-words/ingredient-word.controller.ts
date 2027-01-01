import type { RequestHandler } from 'express';
import { decideIngredientWord, listIngredientWords, requestIngredientWords } from './ingredient-word.repository.js';
import { ingredientWordDecisionSchema, ingredientWordListQuerySchema, ingredientWordParamsSchema, ingredientWordRequestSchema } from './ingredient-word.schemas.js';
import type { IngredientWordItem } from './interfaces/IngredientWordItem.js';

export const createIngredientWordRequests: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('createIngredientWordRequests must run after requireAuth.');
  }

  const parsedRequest = ingredientWordRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Send between 1 and 30 ingredient names.',
        details: parsedRequest.error.flatten(),
      },
    });
    return;
  }

  const { words } = parsedRequest.data;

  try {
    await requestIngredientWords(authUser.id, words);

    response.status(201).json({ data: { words } });
  } catch (error) {
    next(error);
  }
};

export const listRequestedIngredientWords: RequestHandler = async (request, response, next) => {
  const parsedQuery = ingredientWordListQuerySchema.safeParse(request.query);

  if (!parsedQuery.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Choose a valid word status.',
        details: parsedQuery.error.flatten(),
      },
    });
    return;
  }

  const { status } = parsedQuery.data;

  let words: IngredientWordItem[] = [];

  try {
    words = await listIngredientWords(status);

    response.status(200).json({ data: { words } });
  } catch (error) {
    next(error);
  }
};

export const updateIngredientWord: RequestHandler = async (request, response, next) => {
  const { authUser } = response.locals;

  if (!authUser) {
    throw new Error('updateIngredientWord must run after requireAuth.');
  }

  const parsedParams = ingredientWordParamsSchema.safeParse(request.params);
  const parsedRequest = ingredientWordDecisionSchema.safeParse(request.body);

  if (!parsedParams.success || !parsedRequest.success) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Choose whether the word is food or not an ingredient.',
      },
    });
    return;
  }

  const { word } = parsedParams.data;
  const { status } = parsedRequest.data;

  try {
    const wasUpdated = await decideIngredientWord(word, authUser.id, status);

    if (!wasUpdated) {
      response.status(404).json({
        error: {
          code: 'WORD_NOT_FOUND',
          message: 'This word was not found.',
        },
      });
      return;
    }

    response.status(200).json({ data: { word, status } });
  } catch (error) {
    next(error);
  }
};
