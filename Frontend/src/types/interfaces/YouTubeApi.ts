import type { YouTubeApiPlayer } from './YouTubeApiPlayer';
import type { YouTubeApiPlayerOptions } from './YouTubeApiPlayerOptions';

export interface YouTubeApi {
  Player: new (element: HTMLElement, options: YouTubeApiPlayerOptions) => YouTubeApiPlayer;
}
