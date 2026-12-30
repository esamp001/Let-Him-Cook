import type { AiErrorCode } from '../ai-error.helpers.js';

export interface AiError {
  code: AiErrorCode;
  message: string;
  cause?: unknown;
}
