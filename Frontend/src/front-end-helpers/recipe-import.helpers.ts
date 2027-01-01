import type { LinkImportBlock } from '../types/interfaces/LinkImportBlock';
import type { LinkImportUsage } from '../types/interfaces/LinkImportUsage';
import type { RecipeDraft } from '../types/interfaces/RecipeDraft';
import type { RecipeSource } from '../types/interfaces/RecipeSource';

const missingQuantity = 'Not specified';

export const emptyRecipeSource: RecipeSource = {
  videoUrl: '',
  rawText: '',
  isSpokenText: false,
  spokenLines: [],
  isTextFromVideo: false,
  linkCover: null,
  linkImport: null,
};

/**
 * Name: getLinkImportBlock.
 * Returns: The reason a TikTok link cannot be read, or null when it can be or the answer is still loading.
 * Parameters: usage, the user's link imports, undefined while loading and null when they could not be loaded; isEmailVerified.
 * Description: Tells the user what to do instead of asking for recipe text without an explanation.
 */
export const getLinkImportBlock = (usage: LinkImportUsage | null | undefined, isEmailVerified: boolean): LinkImportBlock | null => {
  if (usage === undefined) return null;
  if (!usage?.enabled) return { title: 'We can’t read TikTok links right now', description: 'Paste the caption or type the recipe below. You can still add the link to show the video.' };
  if (!isEmailVerified) return { title: 'Confirm your email to import from a link', description: 'Open the link we emailed you. Until then, you can paste the recipe text.' };
  if (usage.remaining === 0) return { title: `You have used all ${usage.limit} link imports this month`, description: 'You can import from links again next month. Pasting recipe text still works.' };

  return null;
};

/**
 * Name: clearMissingQuantities.
 * Returns: The draft with "Not specified" amounts left empty.
 * Parameters: draft, the recipe draft from the API.
 * Description: Lets the user type a missing amount without deleting text first.
 */
export const clearMissingQuantities = (draft: RecipeDraft): RecipeDraft => ({
  ...draft,
  ingredients: draft.ingredients.map((ingredient) => ({ ...ingredient, quantity: ingredient.quantity.trim().toLowerCase() === missingQuantity.toLowerCase() ? '' : ingredient.quantity })),
});

/**
 * Name: getSavedQuantity.
 * Returns: The amount without extra spaces, or "Not specified" when it is empty.
 * Parameters: quantity, the amount typed in the draft.
 * Description: Keeps saved recipes honest about amounts that the source did not give.
 */
export const getSavedQuantity = (quantity: string): string => quantity.trim() || missingQuantity;

/**
 * Name: formatElapsedTime.
 * Returns: The time as minutes and seconds, such as 1:05.
 * Parameters: seconds, the whole seconds that have passed.
 * Description: Shows that a long import is still running.
 */
export const formatElapsedTime = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
