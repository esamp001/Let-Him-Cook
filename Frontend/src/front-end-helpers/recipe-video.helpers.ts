import type { Recipe } from '../types/interfaces/Recipe';
import { getTikTokVideoId, isTikTokUrl } from './tiktok.helpers';

/**
 * Name: getYouTubeVideoId.
 * Returns: The video's ID, or null when the link is not a YouTube video.
 * Parameters: videoUrl, the link that the API sends in the form https://www.youtube.com/watch?v=ID.
 * Description: Finds the ID that YouTube's player needs, so a saved recipe can never load another site.
 */
export const getYouTubeVideoId = (videoUrl: string): string | null => videoUrl.match(/^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/)?.[1] ?? null;

/**
 * Name: getYouTubeThumbnailUrls.
 * Returns: The addresses of the video's thumbnail, sharpest first.
 * Parameters: videoId, from getYouTubeVideoId.
 * Description: YouTube makes the large thumbnail only for some videos, so the smaller one is the second choice.
 */
export const getYouTubeThumbnailUrls = (videoId: string): string[] => (
  ['maxresdefault', 'hqdefault'].map((size) => `https://i.ytimg.com/vi/${videoId}/${size}.jpg`)
);

/**
 * Name: hasVideoTutorial.
 * Returns: True when the recipe page can play a video of the recipe.
 * Parameters: recipe, from any source.
 * Description: Counts YouTube tutorials from TheMealDB and TikTok videos that a community recipe came from.
 */
export const hasVideoTutorial = ({ videoUrl, sourceUrl }: Recipe): boolean => (
  Boolean(videoUrl && getYouTubeVideoId(videoUrl)) || Boolean(sourceUrl && isTikTokUrl(sourceUrl) && getTikTokVideoId(sourceUrl))
);
