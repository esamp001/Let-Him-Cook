import { useEffect, useState } from 'react';
import type { ApiResponse } from '../types/interfaces/ApiResponse';
import type { RecipeFeedback } from '../types/interfaces/RecipeFeedback';
import { useCurrentUser } from './useCurrentUser';

export const useRecipeFeedback = (recipeId: string | null) => {
  const { currentUser } = useCurrentUser();
  const [feedback, setFeedback] = useState<RecipeFeedback | null>(null);
  const userId = currentUser?.id;

  useEffect(() => {
    if (!recipeId) {
      setFeedback(null);
      return;
    }

    const loadFeedback = async () => {
      try {
        const apiResponse = await fetch(`/api/v1/community/recipes/${recipeId}/feedback`);
        const response = await apiResponse.json() as ApiResponse<{ feedback: RecipeFeedback }>;

        // A recipe that is not published (or not yours) has no public feedback, so nothing is shown for it.
        setFeedback(apiResponse.ok && response.data ? response.data.feedback : null);
      } catch {
        setFeedback(null);
      }
    };

    void loadFeedback();
  }, [recipeId, userId]);

  return { feedback, setFeedback };
};
