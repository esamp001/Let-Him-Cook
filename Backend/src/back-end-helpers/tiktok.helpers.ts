const tikTokHosts: readonly string[] = ['www.tiktok.com', 'tiktok.com', 'm.tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'];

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
