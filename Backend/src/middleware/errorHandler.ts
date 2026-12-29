import type { ErrorRequestHandler } from 'express';
import { env } from '../config/env.js';

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  // The body parsers reject an oversized request before any controller runs.
  if (error instanceof Error && 'type' in error && error.type === 'entity.too.large') {
    response.status(413).json({
      error: {
        code: 'REQUEST_TOO_LARGE',
        message: 'This file or text is too large. Try a smaller one.',
      },
    });
    return;
  }

  console.error(error);

  const details = error instanceof Error ? error.message : 'Unknown error';

  response.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
      ...(env.nodeEnv === 'development' ? { details } : {}),
    },
  });
};
