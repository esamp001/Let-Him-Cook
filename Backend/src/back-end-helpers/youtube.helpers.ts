const youTubeHosts: readonly string[] = ['www.youtube.com', 'youtube.com', 'm.youtube.com'];

/**
 * Name: getYouTubeVideoUrl.
 * Returns: The standard link to the YouTube video, or null when the text does not name one.
 * Parameters: value, the link to check, or null.
 * Description: Keeps other sites and broken links from a recipe provider out of the video player. Reads normal, short, and Shorts links.
 */
export const getYouTubeVideoUrl = (value: string | null): string | null => {
  if (!value || !URL.canParse(value)) return null;

  const { protocol, hostname, pathname, searchParams } = new URL(value);
  if (protocol !== 'https:' && protocol !== 'http:') return null;

  let videoId: string | null = null;
  if (hostname === 'youtu.be') videoId = pathname.slice(1);
  if (youTubeHosts.includes(hostname)) videoId = pathname === '/watch' ? searchParams.get('v') : pathname.match(/^\/shorts\/([^/]+)\/?$/)?.[1] ?? null;

  return videoId && /^[\w-]{11}$/.test(videoId) ? `https://www.youtube.com/watch?v=${videoId}` : null;
};
