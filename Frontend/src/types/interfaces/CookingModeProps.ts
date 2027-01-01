import type { CookingStep } from './CookingStep';
import type { CookingTimers } from './CookingTimers';
import type { StepClip } from './StepClip';

export interface CookingModeProps {
  isOpen: boolean;
  title: string;
  steps: CookingStep[];
  // Equal to the number of steps once the recipe is finished.
  stepIndex: number;
  cookingTimers: CookingTimers;
  tikTokUrl: string | null;
  youTubeVideoId: string | null;
  // The part of the YouTube video for each step, or null for a step without a marked time.
  stepClips: (StepClip | null)[];
  onStepChange: (stepIndex: number) => void;
  onClose: () => void;
}
