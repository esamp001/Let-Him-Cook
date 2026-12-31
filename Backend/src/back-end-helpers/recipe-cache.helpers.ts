/**
 * Name: getRecipeCacheKey.
 * Returns: A normalized string cache key.
 * Parameters: user message and cuisine preference.
 * Description: Creates a stable key for caching equivalent recipe requests.
 */
export const getRecipeCacheKey = (message: string, cuisinePreference: string) => `${cuisinePreference}:${message.trim().replace(/\s+/g, ' ').toLowerCase()}`;

/**
 * Name: trimExpiredCacheEntries.
 * Returns: Nothing.
 * Parameters: cache entries with expiry times and the current timestamp.
 * Description: Removes expired values from a cache map in place.
 */
export const trimExpiredCacheEntries = <T extends { expiresAt: number }>(cache: Map<string, T>, now: number) => {
  for (const [key, entry] of cache) {
    if (entry.expiresAt <= now) {
      cache.delete(key);
    }
  }
};
