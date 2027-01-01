import type { StepVideo } from './StepVideo';

export interface StepTimeEditorProps {
  video: StepVideo;
  title: string;
  steps: string[];
  // The time of every step in seconds, or null for a step without one.
  initialTimes: (number | null)[];
  // True when the app suggested these times and nobody has checked them yet.
  areSuggested?: boolean;
  onSave: (startTimes: (number | null)[]) => Promise<void> | void;
  onClose: () => void;
}
