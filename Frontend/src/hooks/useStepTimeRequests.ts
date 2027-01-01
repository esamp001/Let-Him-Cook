import { useCallback } from 'react';
import type { ApiResponse } from '../types/interfaces/ApiResponse';
import type { TutorialStepTimes } from '../types/interfaces/TutorialStepTimes';

// Used by the recipe page and by Add recipe, which adds the times right after the recipe is saved.
export const useStepTimeRequests = () => {
  const saveStepTimes = useCallback(async (saveUrl: string, videoId: string, steps: string[], startTimes: (number | null)[]): Promise<TutorialStepTimes> => {
    const apiResponse = await fetch(saveUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        videoId,
        stepTimes: steps.flatMap((text, position) => {
          const startSeconds = startTimes[position];
          return startSeconds === null ? [] : [{ position, text, startSeconds }];
        }),
      }),
    });
    const response = await apiResponse.json() as ApiResponse<TutorialStepTimes>;

    if (!apiResponse.ok || !response.data) {
      throw new Error(response.error?.message ?? 'Unable to save the step times.');
    }

    return response.data;
  }, []);

  return { saveStepTimes };
};
