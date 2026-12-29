import type { RecipeDraft } from './RecipeDraft';

export interface RecipeDraftApiResponse {
  data?: { draft: RecipeDraft; sourceUrl: string | null; importWarning?: string };
  error?: { message?: string };
}
