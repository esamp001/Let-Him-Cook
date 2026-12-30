import type { LinkImportBlock } from './LinkImportBlock';
import type { LinkImportUsage } from './LinkImportUsage';

export interface RecipeImportFormProps {
  videoUrl: string;
  rawText: string;
  isTextOpen: boolean;
  usage: LinkImportUsage | null | undefined;
  importBlock: LinkImportBlock | null;
  isCompact: boolean;
  onVideoUrlChange: (videoUrl: string) => void;
  onRawTextChange: (rawText: string) => void;
  onOpenText: () => void;
  onSubmit: () => void;
}
