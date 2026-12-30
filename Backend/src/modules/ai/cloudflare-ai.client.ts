import { env } from '../../config/env.js';
import { createAiError } from '../../back-end-helpers/ai-error.helpers.js';
import { getJsonText, isCloudflareDailyLimit } from '../../back-end-helpers/cloudflare-ai.helpers.js';
import type { AiGenerationReply } from './interfaces/AiGenerationReply.js';
import type { AiGenerationRequest } from './interfaces/AiGenerationRequest.js';
import type { CloudflareAiResponse } from './interfaces/CloudflareAiResponse.js';

// Hosted models have room for long recipes, so they do not use the short limits of the local models.
const maxOutputTokens = 2_048;

export const requestCloudflareAi = async ({ prompt, format, operation, options, timeoutMs }: AiGenerationRequest): Promise<AiGenerationReply> => {
  if (!env.cloudflareAccountId || !env.cloudflareAiToken) {
    console.error('Cloudflare AI needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_TOKEN in Backend/.env.');
    throw createAiError('AI_UNAVAILABLE', 'Cloudflare AI is not set up.');
  }

  let apiResponse: Response;

  try {
    apiResponse = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(env.cloudflareAccountId)}/ai/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.cloudflareAiToken}` },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model: env.cloudflareAiModel,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_schema', json_schema: { name: 'reply', schema: format } },
        // Thinking out loud first would make replies slower and use more of the daily limit.
        chat_template_kwargs: { enable_thinking: false },
        temperature: options.temperature,
        max_tokens: maxOutputTokens,
      }),
    });
  } catch (error) {
    throw createAiError('AI_UNAVAILABLE', 'Unable to connect to Cloudflare AI.', error);
  }

  if (!apiResponse.ok) {
    const errorText = (await apiResponse.text()).slice(0, 500);
    console.error(`Cloudflare AI returned status ${apiResponse.status}.`, errorText);
    throw createAiError(isCloudflareDailyLimit(apiResponse.status, errorText) ? 'AI_LIMIT_REACHED' : 'AI_UNAVAILABLE', `Cloudflare AI returned status ${apiResponse.status}.`);
  }

  const { choices, usage } = await apiResponse.json() as CloudflareAiResponse;
  console.info('Cloudflare AI generation completed.', { operation, promptTokens: usage?.prompt_tokens, generatedTokens: usage?.completion_tokens });

  return {
    text: getJsonText(choices?.[0]?.message?.content),
    outputLimitReached: choices?.[0]?.finish_reason === 'length',
  };
};
