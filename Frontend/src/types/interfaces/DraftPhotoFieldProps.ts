import type { DraftPhoto } from '../recipe';

export interface DraftPhotoFieldProps {
  photo: DraftPhoto | null;
  videoUrl: string | null;
  title: string;
  onChange: (photo: DraftPhoto | null) => void;
}
