import type { LinkCover } from './interfaces/LinkCover';

export type RecipeCuisine = 'any' | 'filipino' | 'asian' | 'italian' | 'western' | 'other';

export type RecipeImportStage = 'reading-link' | 'writing-draft';

// previewUrl is the link itself for a photo link, and a temporary browser address for an uploaded file.
export type ChosenPhoto = { kind: 'link'; previewUrl: string } | { kind: 'file'; previewUrl: string; file: Blob };
export type DraftPhoto = ChosenPhoto | ({ kind: 'tiktok' } & LinkCover);
