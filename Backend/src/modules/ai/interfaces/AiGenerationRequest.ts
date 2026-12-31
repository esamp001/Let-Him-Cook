export interface AiGenerationRequest {
  prompt: string;
  // JSON schema that the reply must follow.
  format: object;
  operation: string;
  temperature: number;
  timeoutMs: number;
}
