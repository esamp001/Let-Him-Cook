import type { DraftPhoto } from '../recipe';
import type { RecipeDraft } from './RecipeDraft';

export interface RecipeDraftEditorProps {
  draft: RecipeDraft;
  photo: DraftPhoto | null;
  videoUrl: string | null;
  isSaving: boolean;
  isCompact: boolean;
  onChange: (changes: Partial<RecipeDraft>) => void;
  onCheckTimes: () => void;
  onPhotoChange: (photo: DraftPhoto | null) => void;
  onSave: () => void;
  onDiscard: () => void;
}
