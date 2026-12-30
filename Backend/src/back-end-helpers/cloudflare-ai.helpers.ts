/**
 * Name: isCloudflareDailyLimit.
 * Returns: True when the free daily allowance of Cloudflare AI is used up.
 * Parameters: HTTP status and error text of the failed response.
 * Description: Separates the daily limit (error 3036) from a short lack of capacity, which also uses status 429.
 */
export const isCloudflareDailyLimit = (status: number, errorText: string): boolean => status === 429 && /\b3036\b|daily free allocation/i.test(errorText);

/**
 * Name: getJsonText.
 * Returns: The JSON object in the reply as text, or an empty string when there is none.
 * Parameters: message content from a hosted model, as text or an already parsed object.
 * Description: Drops text around the JSON object, such as a Markdown code fence.
 */
export const getJsonText = (content: unknown): string => {
  if (content && typeof content === 'object') return JSON.stringify(content);
  if (typeof content !== 'string') return '';

  return content.slice(Math.max(content.indexOf('{'), 0), content.lastIndexOf('}') + 1);
};
