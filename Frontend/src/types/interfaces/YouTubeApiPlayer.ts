import type { StepVideoPlayer } from './StepVideoPlayer';

// The parts of YouTube's own player that the app uses.
export interface YouTubeApiPlayer extends StepVideoPlayer {
  destroy: () => void;
}
