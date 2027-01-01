import { useEffect, useState } from 'react';
import type { ApiResponse } from '../types/interfaces/ApiResponse';
import type { TutorialStepTimes } from '../types/interfaces/TutorialStepTimes';

export const useTutorialStepTimes = (mealId: string | null) => {
  const [tutorial, setTutorial] = useState<TutorialStepTimes | null>(null);

  useEffect(() => {
    if (!mealId) return;

    const loadStepTimes = async () => {
      try {
        const apiResponse = await fetch(`/api/v1/recipes/${mealId}/step-times`);
        const response = await apiResponse.json() as ApiResponse<TutorialStepTimes>;

        setTutorial(apiResponse.ok && response.data ? response.data : null);
      } catch {
        // Without the times, cooking mode shows its animations.
        setTutorial(null);
      }
    };

    void loadStepTimes();
  }, [mealId]);

  return { tutorial, setTutorial };
};
