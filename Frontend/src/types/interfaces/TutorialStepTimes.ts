import type { TutorialStepTime } from './TutorialStepTime';

export interface TutorialStepTimes {
  // Null when nothing is marked.
  videoId: string | null;
  stepTimes: TutorialStepTime[];
}
