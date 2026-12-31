import type { PhotoStorageError } from './interfaces/PhotoStorageError.js';

export type PhotoStorageErrorCode = 'PHOTO_STORAGE_OFF' | 'PHOTO_STORAGE_UNAVAILABLE';

const photoStorageErrorCodes: readonly unknown[] = ['PHOTO_STORAGE_OFF', 'PHOTO_STORAGE_UNAVAILABLE'] satisfies PhotoStorageErrorCode[];

/**
 * Name: createPhotoStorageError.
 * Returns: A PhotoStorageError object.
 * Parameters: code and message.
 * Description: Creates a functional error value for expected photo storage failures.
 */
export const createPhotoStorageError = (code: PhotoStorageErrorCode, message: string): PhotoStorageError => ({ code, message });

/**
 * Name: isPhotoStorageError.
 * Returns: True when the value is a supported PhotoStorageError.
 * Parameters: error to inspect.
 * Description: Safely narrows unknown caught values for functional error handling.
 */
export const isPhotoStorageError = (error: unknown): error is PhotoStorageError => (
  typeof error === 'object' && error !== null && 'code' in error && 'message' in error && photoStorageErrorCodes.includes(error.code)
);
