import type { TikTokPlayerUpdate } from '../types/interfaces/TikTokPlayerUpdate';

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
 * Returns: "blocked" when the player reports an error, "needs_press" when it only waits for a press, "ready" for any other message from it, or null for other messages.
 * Parameters: data, what a message event from TikTok's player carries.
 * Description: TikTok may refuse to play a video on other sites. The player then also says that it is ready, so its error decides.
 * AUTOPLAY_ERROR is not a block: the browser, such as an iPhone in Low Power Mode, wants a press on the video first.
 * The older onError message is ignored, because it does not say which error it is.
 */
export const getTikTokPlayerStatus = (data: unknown): 'ready' | 'needs_press' | 'blocked' | null => {
  if (typeof data !== 'object' || data === null || !('x-tiktok-player' in data) || !('type' in data)) return null;

  if (data.type !== 'onPlayerError') return 'ready';

  const error = 'value' in data ? data.value : null;
  const needsPress = typeof error === 'object' && error !== null && 'errorType' in error && error.errorType === 'AUTOPLAY_ERROR';

  return needsPress ? 'needs_press' : 'blocked';
};

/**
 * Name: getTikTokPlayerUpdate.
 * Returns: Whether the player became ready, its new state, and its new time in seconds. Parts that the message does not carry are null.
 * Parameters: data, a message that getTikTokPlayerStatus recognized.
 * Description: Reads the messages that the app needs to play one part of a TikTok.
 */
export const getTikTokPlayerUpdate = (data: unknown): TikTokPlayerUpdate => {
  const { type, value } = data as { type?: unknown; value?: unknown };
  const currentTime = type === 'onCurrentTime' && typeof value === 'object' && value !== null && 'currentTime' in value ? value.currentTime : null;

  return {
    isReady: type === 'onPlayerReady',
    state: type === 'onStateChange' && typeof value === 'number' ? value : null,
    currentTime: typeof currentTime === 'number' ? currentTime : null,
  };
};
