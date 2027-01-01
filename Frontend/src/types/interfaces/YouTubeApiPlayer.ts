// The parts of YouTube's own player that the app uses.
export interface YouTubeApiPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, canLoadAhead: boolean) => void;
  getCurrentTime: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}
