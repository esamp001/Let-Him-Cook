export interface RecipeStepTimeRow {
  instruction: string;
  position: number;
  // The pg driver returns decimals as text.
  video_start_seconds: string | null;
}
