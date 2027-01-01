import type { StepClip } from './StepClip';

export interface StepClipPlayerProps {
  videoId: string;
  clip: StepClip | null;
  // False while the clip is hidden. The video stays loaded, but is paused.
  isActive: boolean;
  onFail: () => void;
}
