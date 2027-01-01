import type { LinkCover } from './LinkCover';
import type { SpokenLine } from './SpokenLine';

// What the user has entered on Add recipe before a draft is saved.
export interface RecipeSource {
  videoUrl: string;
  rawText: string;
  isSpokenText: boolean;
  // What was said in the video and when, used only to suggest the step times.
  spokenLines: SpokenLine[];
  isTextFromVideo: boolean;
  // The cover stays with its video, so a draft made again from the same text gets it back.
  linkCover: LinkCover | null;
  // The link import that is still running, so it can finish while the user is on another page.
  linkImport: AbortController | null;
}
