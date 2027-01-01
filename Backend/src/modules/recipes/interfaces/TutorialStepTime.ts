export interface TutorialStepTime {
  // Counts from 0, in the order of the recipe's steps.
  position: number;
  text: string;
  startSeconds: number;
}
