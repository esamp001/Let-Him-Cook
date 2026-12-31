import type { PhotoStorageErrorCode } from '../photo-storage-error.helpers.js';

export interface PhotoStorageError {
  code: PhotoStorageErrorCode;
  message: string;
}
