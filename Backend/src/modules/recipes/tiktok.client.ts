import { getTikTokPostUrl, isTikTokUrl } from '../../back-end-helpers/tiktok.helpers.js';

const maxRedirects = 3;
const requestTimeoutMs = 5_000;

// Short links from the TikTok app redirect to the full link. Only the redirect address is read, never the page or video.
export const resolveTikTokUrl = async (url: string): Promise<string> => {
  let currentUrl = url;

  try {
    for (let redirectCount = 0; redirectCount < maxRedirects; redirectCount += 1) {
      const postUrl = getTikTokPostUrl(currentUrl);
      if (postUrl) return postUrl;

      const response = await fetch(currentUrl, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(requestTimeoutMs) });
      const location = response.headers.get('location');
      if (!location) return url;

      currentUrl = new URL(location, currentUrl).toString();
      if (!isTikTokUrl(currentUrl)) return url;
    }

    return getTikTokPostUrl(currentUrl) ?? url;
  } catch {
    // The video is optional, so the recipe keeps the original link when TikTok cannot be reached.
    return url;
  }
};
