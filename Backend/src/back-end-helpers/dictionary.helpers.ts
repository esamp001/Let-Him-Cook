const maxNameWords = 4;

/**
 * Name: readDictionaryText.
 * Returns: The definition as plain text on one line.
 * Parameters: definition, HTML from Wiktionary.
 * Description: Removes markup and notes in parentheses, such as a plant's Latin name.
 */
const readDictionaryText = (definition: string): string => definition
  .replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<[^>]+>/g, '')
  .replace(/\([^)]*\)/g, '')
  .replace(/\s+/g, ' ')
  .trim();

/**
 * Name: getEnglishNames.
 * Returns: Short English names, without duplicates.
 * Parameters: definitions, HTML noun definitions from Wiktionary.
 * Description: Keeps the name from "fish sauce, a byproduct of..." and drops definitions that are sentences.
 */
export const getEnglishNames = (definitions: string[]): string[] => {
  const names = definitions
    .flatMap((definition) => readDictionaryText(definition).split(';'))
    .map((name) => name.split(/[,:.]/)[0].trim().toLowerCase())
    .filter((name) => name.length > 0 && name.split(' ').length <= maxNameWords);

  return [...new Set(names)];
};

/**
 * Name: getMainSpelling.
 * Returns: The main spelling of the word, or null when the definitions already explain it.
 * Parameters: definitions, HTML noun definitions from Wiktionary.
 * Description: Follows entries such as "alternative spelling of liyempo", which hold no translation themselves.
 */
export const getMainSpelling = (definitions: string[]): string | null => {
  return definitions.map((definition) => readDictionaryText(definition).match(/^alternative (?:spelling|form) of ([\p{L}-]+)/iu)?.[1]).find(Boolean) ?? null;
};
