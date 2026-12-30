import { env } from '../../config/env.js';
import { createAiError } from '../../back-end-helpers/ai-error.helpers.js';
import { logOllamaTiming } from '../../back-end-helpers/ollama-client.helpers.js';
import type { AiGenerationReply } from './interfaces/AiGenerationReply.js';
import type { AiGenerationRequest } from './interfaces/AiGenerationRequest.js';
import type { OllamaGenerateResponse } from './interfaces/OllamaGenerateResponse.js';

const ollamaKeepAlive = '30m';

export const requestOllama = async ({ prompt, format, operation, ollamaModel, options, timeoutMs }: AiGenerationRequest): Promise<AiGenerationReply> => {
  let apiResponse: Response;

  try {
    apiResponse = await fetch(new URL('/api/generate', env.ollamaBaseUrl), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model: ollamaModel,
        prompt,
        format,
        stream: false,
        think: false,
        keep_alive: ollamaKeepAlive,
        options,
      }),
    });
  } catch (error) {
    throw createAiError('AI_UNAVAILABLE', 'Unable to connect to Ollama.', error);
  }

  if (!apiResponse.ok) {
    throw createAiError('AI_UNAVAILABLE', `Ollama returned status ${apiResponse.status}.`);
  }

  const payload = await apiResponse.json() as OllamaGenerateResponse;
  logOllamaTiming(operation, payload);

  return {
    text: payload.response ?? '',
    outputLimitReached: payload.eval_count !== undefined && payload.eval_count >= options.num_predict,
  };
};
