import type { TutorialStepTime } from './TutorialStepTime.js';

export interface TutorialStepTimes {
  // The YouTube or TikTok video that the times belong to. Null when nothing is marked.
  videoId: string | null;
  stepTimes: TutorialStepTime[];
}
