export interface StepClip {
  startSeconds: number;
  // Null when the clip plays to the end of the video.
  endSeconds: number | null;
}
