import type { YouTubeApi } from './YouTubeApi';

// What YouTube's script adds to the page.
export interface YouTubeWindow extends Window {
  YT?: Partial<YouTubeApi>;
  onYouTubeIframeAPIReady?: () => void;
}
