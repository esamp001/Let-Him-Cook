import type { SupadataErrorCode } from '../supadata-error.helpers.js';

export interface SupadataError {
  code: SupadataErrorCode;
  message: string;
}
