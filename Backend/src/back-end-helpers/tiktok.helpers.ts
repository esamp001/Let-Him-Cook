const tikTokHosts: readonly string[] = ['www.tiktok.com', 'tiktok.com', 'm.tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'];
const tikTokImageDomains: readonly string[] = ['.tiktokcdn.com', '.tiktokcdn-us.com', '.tiktokcdn-eu.com'];

/**
 * Name: isTikTokImageUrl.
 * Returns: True when the text is an https address on one of TikTok's image servers.
 * Parameters: value, the address to check.
 * Description: Stops the server from opening any other address when it copies a cover.
 */
export const isTikTokImageUrl = (value: string): boolean => {
  if (!URL.canParse(value)) return false;

  const { protocol, hostname, port, username, password } = new URL(value);

  return protocol === 'https:' && tikTokImageDomains.some((domain) => hostname.endsWith(domain)) && !port && !username && !password;
};

/**
 * Name: isTikTokUrl.
 * Returns: True when the text is an https link on one of TikTok's own domains.
 * Parameters: value, the link to check.
 * Description: Keeps other sites out of recipe sources and stops the server from requesting any other address.
 */
export const isTikTokUrl = (value: string): boolean => {
  if (!URL.canParse(value)) return false;

  const { protocol, hostname, port, username, password } = new URL(value);

  return protocol === 'https:' && tikTokHosts.includes(hostname) && !port && !username && !password;
};

/**
 * Name: getTikTokPostUrl.
 * Returns: The full link to the TikTok post without tracking details, or null when the link does not name a post.
 * Parameters: value, a TikTok link.
 * Description: Reads the post from full and mobile links. Short links name no post until their redirect is followed.
 */
export const getTikTokPostUrl = (value: string): string | null => {
  if (!isTikTokUrl(value)) return null;

  const { pathname } = new URL(value);
  const post = pathname.match(/^\/@([\w.-]*)\/(video|photo)\/(\d+)\/?$/);
  const mobileVideo = pathname.match(/^\/v\/(\d+)(?:\.html)?\/?$/);

  if (post) return `https://www.tiktok.com/@${post[1]}/${post[2]}/${post[3]}`;

  return mobileVideo ? `https://www.tiktok.com/@/video/${mobileVideo[1]}` : null;
};

/**
 * Name: getTikTokVideoId.
 * Returns: The video's number, or null when the link does not name a video.
 * Parameters: value, a TikTok link, or null for a recipe without one.
 * Description: Finds the video that a recipe's step times belong to. Photo posts and short links have none.
 */
export const getTikTokVideoId = (value: string | null): string | null => {
  const postUrl = value && getTikTokPostUrl(value);

  return postUrl ? postUrl.match(/\/video\/(\d+)$/)?.[1] ?? null : null;
};
