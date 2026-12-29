import { getEnglishNames, getMainSpelling } from '../../back-end-helpers/dictionary.helpers.js';
import { wiktionaryResponseSchema } from './recipe.schemas.js';

const lookupTimeoutMs = 4_000;
const definitionUrl = 'https://en.wiktionary.org/api/rest_v1/page/definition/';

const getTagalogNounDefinitions = async (word: string): Promise<string[]> => {
  const response = await fetch(`${definitionUrl}${encodeURIComponent(word)}`, {
    headers: { 'User-Agent': 'recipe-ingredient-lookup/1.0' },
    signal: AbortSignal.timeout(lookupTimeoutMs),
  });

  // The word is not in the dictionary, which is an answer and not a failure.
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`Wiktionary returned status ${response.status}.`);

  const { tl: tagalogEntries } = wiktionaryResponseSchema.parse(await response.json());

  return tagalogEntries
    .filter((entry) => entry.partOfSpeech === 'Noun')
    .flatMap((entry) => entry.definitions.map(({ definition }) => definition));
};

export const translateTagalogWord = async (word: string): Promise<string[]> => {
  const definitions = await getTagalogNounDefinitions(word);
  const mainSpelling = getMainSpelling(definitions);

  return getEnglishNames(mainSpelling ? await getTagalogNounDefinitions(mainSpelling) : definitions);
};
