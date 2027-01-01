// What the app needs from a player to show one step. YouTube's and TikTok's players both offer it.
export interface StepVideoPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, canLoadAhead: boolean) => void;
  getCurrentTime: () => number;
  getPlayerState: () => number;
}
