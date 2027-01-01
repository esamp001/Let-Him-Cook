export interface TutorialStepTimeRow {
  video_id: string;
  step_position: number;
  step_text: string;
  // The pg driver returns decimals as text.
  start_seconds: string;
}
