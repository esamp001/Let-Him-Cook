import type { CookingStep } from './CookingStep';
import type { CookingTimers } from './CookingTimers';
import type { StepClip } from './StepClip';
import type { StepVideo } from './StepVideo';

export interface CookingModeProps {
  isOpen: boolean;
  title: string;
  steps: CookingStep[];
  // Equal to the number of steps once the recipe is finished.
  stepIndex: number;
  cookingTimers: CookingTimers;
  tikTokUrl: string | null;
  youTubeVideoId: string | null;
  // The YouTube or TikTok video that the clips are parts of.
  clipVideo: StepVideo | null;
  // The part of that video for each step, or null for a step without a marked time.
  stepClips: (StepClip | null)[];
  onStepChange: (stepIndex: number) => void;
  onClose: () => void;
}
