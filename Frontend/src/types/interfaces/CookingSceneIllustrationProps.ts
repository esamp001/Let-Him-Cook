import type { CookingScene } from './CookingScene';

export interface CookingSceneIllustrationProps {
  scene: CookingScene;
  // Stops the motion while a video covers the drawing.
  isPaused?: boolean;
}
