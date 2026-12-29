import type { SupadataError } from './interfaces/SupadataError.js';

export type SupadataErrorCode = 'SUPADATA_LIMIT_REACHED' | 'SUPADATA_VIDEO_NOT_FOUND' | 'SUPADATA_UNAVAILABLE';

const supadataErrorCodes: readonly unknown[] = ['SUPADATA_LIMIT_REACHED', 'SUPADATA_VIDEO_NOT_FOUND', 'SUPADATA_UNAVAILABLE'];

/**
 * Name: createSupadataError.
 * Returns: A SupadataError object.
 * Parameters: code and message.
 * Description: Creates a functional error value for expected Supadata failures.
 */
export const createSupadataError = (code: SupadataErrorCode, message: string): SupadataError => ({ code, message });

/**
 * Name: isSupadataError.
 * Returns: True when the value is a supported SupadataError.
 * Parameters: error to inspect.
 * Description: Safely narrows unknown caught values for functional error handling.
 */
export const isSupadataError = (error: unknown): error is SupadataError => (
  typeof error === 'object' && error !== null && 'code' in error && 'message' in error && supadataErrorCodes.includes(error.code)
);
