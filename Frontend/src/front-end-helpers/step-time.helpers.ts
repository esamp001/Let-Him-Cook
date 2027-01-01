import type { StepClip } from '../types/interfaces/StepClip';
import type { StepVideo } from '../types/interfaces/StepVideo';
import type { TutorialStepTimes } from '../types/interfaces/TutorialStepTimes';

/**
 * Name: getMealDbRecipeId.
 * Returns: TheMealDB's number for the recipe, or null when it comes from somewhere else.
 * Parameters: recipeId, the app-wide recipe ID such as 'themealdb:52772', or '52772' for a recipe from a chat.
 * Description: Finds the ID that the step times of a tutorial are saved under.
 */
export const getMealDbRecipeId = (recipeId: string): string | null => recipeId.match(/^(?:themealdb:)?(\d+)$/)?.[1] ?? null;

/**
 * Name: getStepStartTimes.
 * Returns: The start time of every step in seconds, or null for a step without a usable time.
 * Parameters: steps of the recipe on screen; videoId of its YouTube or TikTok video; tutorial, the saved times, or null while they load.
 * Description: Ignores a time when the video or the step's text has changed, because it could show the wrong moment.
 */
export const getStepStartTimes = (steps: string[], videoId: string | null, tutorial: TutorialStepTimes | null): (number | null)[] => (
  steps.map((step, index) => (
    videoId && tutorial?.videoId === videoId
      ? tutorial.stepTimes.find(({ position, text }) => position === index && text === step)?.startSeconds ?? null
      : null
  ))
);

/**
 * Name: getStepClips.
 * Returns: The part of the video to play for every step, or null for a step without a time.
 * Parameters: startTimes, from getStepStartTimes.
 * Description: A clip ends where the next marked moment in the video starts, even when that belongs to an earlier step.
 */
export const getStepClips = (startTimes: (number | null)[]): (StepClip | null)[] => {
  const moments = startTimes.filter((time) => time !== null).sort((first, second) => first - second);

  return startTimes.map((startSeconds) => (
    startSeconds === null ? null : { startSeconds, endSeconds: moments.find((moment) => moment > startSeconds) ?? null }
  ));
};

/**
 * Name: getVideoPlatformName.
 * Returns: The name to show for the video's site.
 * Parameters: platform of the video.
 * Description: Names the right site in messages about a video that does not play.
 */
export const getVideoPlatformName = (platform: StepVideo['platform']): string => (platform === 'tiktok' ? 'TikTok' : 'YouTube');

/**
 * Name: formatVideoTime.
 * Returns: The time as minutes and seconds, such as "1:04.5".
 * Parameters: seconds from the start of the video.
 * Description: Shows tenths of a second, because a clip that starts half a second late can miss the action.
 */
export const formatVideoTime = (seconds: number): string => {
  const tenths = Math.round(seconds * 10);

  return `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`;
};
