import type { SpokenLine } from '../modules/recipe-imports/interfaces/SpokenLine.js';

/**
 * Name: getSuggestedTimes.
 * Returns: The time in seconds for every step, or null for a step without a usable line.
 * Parameters: stepCount, the number of steps in the draft; lineNumbers, the line that AI picked for each step; spokenLines, the video's speech.
 * Description: Takes each time from the speech itself, so AI never chooses a time. An answer that does not fit the steps gives no times.
 */
export const getSuggestedTimes = (stepCount: number, lineNumbers: number[], spokenLines: SpokenLine[]): (number | null)[] => (
  Array.from({ length: stepCount }, (_, index) => (
    lineNumbers.length === stepCount ? spokenLines[lineNumbers[index]]?.startSeconds ?? null : null
  ))
);
