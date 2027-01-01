import type { StepVideo } from '../types/interfaces/StepVideo';
import { useTikTokPlayer } from './useTikTokPlayer';
import { useYouTubePlayer } from './useYouTubePlayer';

// Loads only the player of the video's own platform.
export const useStepVideoPlayer = ({ platform, id }: StepVideo) => {
  const youTube = useYouTubePlayer(platform === 'youtube' ? id : null);
  const tikTok = useTikTokPlayer(platform === 'tiktok' ? id : null);

  return platform === 'tiktok' ? tikTok : { ...youTube, needsPress: false };
};
