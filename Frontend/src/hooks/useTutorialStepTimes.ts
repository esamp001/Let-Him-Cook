import { useEffect, useState } from 'react';
import type { ApiResponse } from '../types/interfaces/ApiResponse';
import type { TutorialStepTimes } from '../types/interfaces/TutorialStepTimes';

export const useTutorialStepTimes = (recipeId: string | null) => {
  const [tutorial, setTutorial] = useState<TutorialStepTimes | null>(null);

  useEffect(() => {
    if (!recipeId) return;

    const loadStepTimes = async () => {
      try {
        const apiResponse = await fetch(`/api/v1/recipes/${recipeId}/step-times`);
        const response = await apiResponse.json() as ApiResponse<TutorialStepTimes>;

        setTutorial(apiResponse.ok && response.data ? response.data : null);
      } catch {
        // Without the times, cooking mode shows its animations.
        setTutorial(null);
      }
    };

    void loadStepTimes();
  }, [recipeId]);

  return { tutorial, setTutorial };
};
