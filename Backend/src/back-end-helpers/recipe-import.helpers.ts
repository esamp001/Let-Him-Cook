const englishVerbs: readonly string[] = ['add', 'bake', 'blend', 'boil', 'chop', 'combine', 'cook', 'drain', 'fry', 'garnish', 'grill', 'heat', 'knead', 'marinate', 'melt', 'mix', 'pour', 'preheat', 'roast', 'saute', 'sauté', 'season', 'simmer', 'slice', 'steam', 'stir', 'toss', 'whisk'];

// Tagalog verbs change with prefixes and suffixes, so these are matched inside a word.
const tagalogVerbStems: readonly string[] = ['babad', 'buhos', 'dagdag', 'gisa', 'haluin', 'hiwa', 'hugas', 'ihalo', 'lagay', 'lagyan', 'linis', 'lutuin', 'painit', 'pakulu', 'prito', 'timpla'];

const minimumIngredientCaptionLength = 150;
const speechCreditsPerMinute = 2;

/**
 * Name: removeHashtags.
 * Returns: The text without hashtags and extra spaces.
 * Parameters: text, a social media caption.
 * Description: Keeps tags such as #cooking from being read as part of the recipe.
 */
export const removeHashtags = (text: string): string => text.replace(/#[\p{L}\p{N}_]+/gu, '').replace(/[ \t]{2,}/g, ' ').trim();

/**
 * Name: countCookingVerbs.
 * Returns: The number of different cooking verbs in the text.
 * Parameters: text, recipe text in English, Tagalog, or both.
 * Description: Shows whether a text describes how to cook, or only names a dish or its ingredients.
 */
export const countCookingVerbs = (text: string): number => {
  const words = new Set(removeHashtags(text).toLowerCase().normalize('NFC').match(/\p{L}+/gu) ?? []);

  return englishVerbs.filter((verb) => words.has(verb)).length
    + tagalogVerbStems.filter((stem) => [...words].some((word) => word.includes(stem))).length;
};

/**
 * Name: hasRecipeText.
 * Returns: True when the text describes cooking or is long enough to be an ingredient list.
 * Parameters: caption, without hashtags; speech, the text spoken in the video.
 * Description: Stops videos with only music, or with garbled speech, from becoming an invented recipe.
 */
export const hasRecipeText = (caption: string, speech: string): boolean => (
  countCookingVerbs(`${caption} ${speech}`) > 0 || caption.length >= minimumIngredientCaptionLength
);

/**
 * Name: getSpeechCredits.
 * Returns: The Supadata credits used to turn a video's speech into text.
 * Parameters: durationSeconds, the length of the video.
 * Description: Supadata charges for every minute that has started.
 */
export const getSpeechCredits = (durationSeconds: number): number => Math.ceil(durationSeconds / 60) * speechCreditsPerMinute;

/**
 * Name: getMonthStart.
 * Returns: The first moment of the month, in UTC.
 * Parameters: date, any time in the month.
 * Description: Marks when each user's monthly link imports start again.
 */
export const getMonthStart = (date: Date): Date => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
