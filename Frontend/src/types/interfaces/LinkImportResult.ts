import type { SpokenLine } from './SpokenLine';

export interface LinkImportResult {
  rawText: string;
  isSpokenText: boolean;
  spokenLines: SpokenLine[];
  importId: string;
  coverUrl: string | null;
}
