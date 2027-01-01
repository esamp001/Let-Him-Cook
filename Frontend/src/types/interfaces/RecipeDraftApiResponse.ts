import type { RecipeDraft } from './RecipeDraft';

export interface RecipeDraftApiResponse {
  data?: { draft: Omit<RecipeDraft, 'stepTimes' | 'areTimesChecked'>; suggestedTimes: (number | null)[]; sourceUrl: string | null; importWarning?: string };
  error?: { message?: string };
}
