import type { RecipeDraft } from './RecipeDraft';

export interface RecipeDraftEditorProps {
  draft: RecipeDraft;
  isSaving: boolean;
  isCompact: boolean;
  onChange: (changes: Partial<RecipeDraft>) => void;
  onSave: () => void;
  onDiscard: () => void;
}
