const tikTokHosts: readonly string[] = ['www.tiktok.com', 'tiktok.com', 'm.tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'];

/**
 * Name: isTikTokUrl.
 * Returns: True when the text is an https link on one of TikTok's own domains.
 * Parameters: value, the link to check.
 * Description: Gives quick feedback in the form and keeps unsafe links from being shown. The API checks the link again.
 */
export const isTikTokUrl = (value: string): boolean => {
  if (!URL.canParse(value)) return false;

  const { protocol, hostname } = new URL(value);

  return protocol === 'https:' && tikTokHosts.includes(hostname);
};

/**
 * Name: getTikTokVideoId.
 * Returns: The video's number, or null when the link does not name a video.
 * Parameters: videoUrl, a saved TikTok link.
 * Description: Finds the ID that TikTok's official player needs.
 */
export const getTikTokVideoId = (videoUrl: string): string | null => videoUrl.match(/\/video\/(\d+)/)?.[1] ?? null;

/**
 * Name: getTikTokHandle.
 * Returns: The creator's name with its @ sign, or null when the link does not contain it.
 * Parameters: videoUrl, a TikTok link.
 * Description: Shows whose video it is without asking TikTok. Short links, such as vm.tiktok.com, have no name.
 */
export const getTikTokHandle = (videoUrl: string): string | null => videoUrl.match(/tiktok\.com\/(@[\w.-]+)/)?.[1] ?? null;

/**
 * Name: getTikTokPlayerStatus.
 * Returns: "blocked" when the player reports an error, "ready" for any other message from it, or null for other messages.
 * Parameters: data, what a message event from TikTok's player carries.
 * Description: TikTok may refuse to play a video on other sites. The player then also says that it is ready, so an error always counts.
 */
export const getTikTokPlayerStatus = (data: unknown): 'ready' | 'blocked' | null => {
  if (typeof data !== 'object' || data === null || !('x-tiktok-player' in data) || !('type' in data)) return null;

  return data.type === 'onPlayerError' || data.type === 'onError' ? 'blocked' : 'ready';
};
