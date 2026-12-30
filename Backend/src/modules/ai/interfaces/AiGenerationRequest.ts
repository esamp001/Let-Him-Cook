import type { AiGenerationOptions } from './AiGenerationOptions.js';

export interface AiGenerationRequest {
  prompt: string;
  // JSON schema that the reply must follow.
  format: object;
  operation: string;
  ollamaModel: string;
  options: AiGenerationOptions;
  timeoutMs: number;
}
