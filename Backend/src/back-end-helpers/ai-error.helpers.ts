import { ZodError } from 'zod';
import type { AiError } from './interfaces/AiError.js';

export type AiErrorCode = 'AI_UNAVAILABLE' | 'AI_LIMIT_REACHED' | 'AI_INVALID_RESPONSE';

const aiErrorCodes: readonly unknown[] = ['AI_UNAVAILABLE', 'AI_LIMIT_REACHED', 'AI_INVALID_RESPONSE'] satisfies AiErrorCode[];

/**
 * Name: createAiError.
 * Returns: An AiError object.
 * Parameters: code, message, and an optional cause.
 * Description: Creates a functional error value for expected AI provider failures.
 */
export const createAiError = (code: AiErrorCode, message: string, cause?: unknown): AiError => ({
  code,
  message,
  ...(cause === undefined ? {} : { cause }),
});

/**
 * Name: isAiError.
 * Returns: True when the value is a supported AiError, optionally with the given code.
 * Parameters: error to inspect and an optional expected code.
 * Description: Safely narrows unknown caught values for functional error handling.
 */
export const isAiError = (error: unknown, code?: AiErrorCode): error is AiError => {
  if (!error || typeof error !== 'object' || !('code' in error) || !('message' in error)) return false;

  const candidate = error as { code?: unknown; message?: unknown };

  return aiErrorCodes.includes(candidate.code) && typeof candidate.message === 'string' && (code === undefined || candidate.code === code);
};

/**
 * Name: isAiOffline.
 * Returns: True when the AI cannot answer now, because it is unreachable or its daily limit is used up.
 * Parameters: error to inspect.
 * Description: Separates failures that need waiting from unusable AI replies, which can be tried again.
 */
export const isAiOffline = (error: unknown): error is AiError => isAiError(error, 'AI_UNAVAILABLE') || isAiError(error, 'AI_LIMIT_REACHED');

/**
 * Name: getInvalidReplyReason.
 * Returns: The fields that failed validation, or the message of the AI error.
 * Parameters: cause, the reason stored in an AI_INVALID_RESPONSE error.
 * Description: Explains a rejected reply in the server log without including any of its text, which can hold the user's recipe.
 */
export const getInvalidReplyReason = (cause: unknown): string => {
  if (cause instanceof ZodError) return cause.issues.map(({ path, code }) => `${path.join('.')} (${code})`).join(', ');

  return isAiError(cause) ? cause.message : 'Unknown reason.';
};

/**
 * Name: getAiOfflineError.
 * Returns: The API error code and the message to show the user.
 * Parameters: error from isAiOffline, and the feature name that starts the message.
 * Description: Tells the user whether to try again shortly or tomorrow.
 */
export const getAiOfflineError = (error: AiError, featureName: string) => error.code === 'AI_LIMIT_REACHED'
  ? { code: 'AI_DAILY_LIMIT_REACHED', message: `${featureName} has reached its limit for today. Please try again tomorrow.` }
  : { code: 'AI_PROVIDER_UNAVAILABLE', message: `${featureName} is not available right now. Please try again shortly.` };
