import type { DraftPhoto } from '../recipe';

export interface DraftPhotoFieldProps {
  photo: DraftPhoto | null;
  videoUrl: string | null;
  title: string;
  isDisabled: boolean;
  onChange: (photo: DraftPhoto | null) => void;
}
