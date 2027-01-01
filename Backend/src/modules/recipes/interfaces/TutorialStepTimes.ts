import type { TutorialStepTime } from './TutorialStepTime.js';

export interface TutorialStepTimes {
  // The YouTube video that the times belong to. Null when nothing is marked.
  videoId: string | null;
  stepTimes: TutorialStepTime[];
}
