import type { TutorialStepTimes } from './TutorialStepTimes';

export interface StepTimeEditorProps {
  mealId: string;
  videoId: string;
  title: string;
  steps: string[];
  tutorial: TutorialStepTimes | null;
  onSave: (tutorial: TutorialStepTimes) => void;
  onClose: () => void;
}
