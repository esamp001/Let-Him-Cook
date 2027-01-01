import type { ReactNode } from 'react';
import type { StepClip } from './StepClip';
import type { StepVideo } from './StepVideo';

export interface StepClipPlayerProps {
  video: StepVideo;
  clip: StepClip | null;
  // False while the clip is hidden. The video stays loaded, but is paused.
  isActive: boolean;
  // The height that a tall TikTok may use. A wide YouTube video fills the width instead.
  tallHeight: number;
  // Covers a TikTok when its clip ends, because TikTok then shows other videos on top of it.
  endCover: ReactNode;
  onFail: () => void;
}
