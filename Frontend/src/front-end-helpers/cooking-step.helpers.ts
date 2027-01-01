import { getDrawing } from './ingredient-drawing.helpers.ts';
import type { CookingAction, Cookware, IngredientDrawingKey } from '../types/cooking';
import type { ActionRule } from '../types/interfaces/ActionRule';
import type { CookingScene } from '../types/interfaces/CookingScene';
import type { CookingStep } from '../types/interfaces/CookingStep';
import type { RecipeIngredient } from '../types/interfaces/RecipeIngredient';
import type { StepAction } from '../types/interfaces/StepAction';
import type { StepDuration } from '../types/interfaces/StepDuration';

const maxDurationsPerStep = 2;
const maxDurationSeconds = 12 * 60 * 60;
const missingAmounts: readonly string[] = ['', 'not specified', 'not listed'];

// These words only describe an ingredient, so "chopped tomatoes" is still tomato.
const descriptionWords: readonly string[] = ['all', 'and', 'baby', 'black', 'boneless', 'canned', 'caster', 'chopped', 'coarse', 'cold', 'cooked', 'crushed', 'cubed', 'dark', 'diced', 'dried', 'extra', 'fine', 'finely', 'free', 'fresh', 'freshly', 'frozen', 'golden', 'granulated', 'grated', 'ground', 'halved', 'hot', 'kosher', 'large', 'light', 'lean', 'medium', 'melted', 'minced', 'new', 'of', 'or', 'peeled', 'plain', 'purpose', 'raising', 'range', 'raw', 'ripe', 'salted', 'sea', 'self', 'skinless', 'sliced', 'small', 'soft', 'the', 'tinned', 'unsalted', 'virgin', 'warm', 'whole'];

// A word after the name can make it another ingredient: "chicken stock" is not chicken.
const changingNextWords: readonly string[] = ['bean', 'bread', 'broth', 'cream', 'cube', 'flake', 'flour', 'juice', 'ketchup', 'milk', 'noodle', 'oil', 'paper', 'paste', 'plant', 'powder', 'puree', 'salt', 'sauce', 'seasoning', 'stock', 'vinegar'];
// So can a word before it: "peanut butter" is not butter.
const changingPreviousWords: Readonly<Record<string, readonly string[]>> = {
  butter: ['almond', 'cashew', 'peanut'],
  cream: ['coconut', 'ice', 'sour'],
  milk: ['almond', 'coconut', 'condensed', 'evaporated', 'soy'],
  onion: ['green', 'spring'],
  pepper: ['banana', 'bell', 'cayenne', 'chili', 'chilli', 'green', 'red', 'romano', 'sweet', 'white', 'yellow'],
  potato: ['sweet'],
  sugar: ['brown', 'palm'],
};

// Product names may only be shortened to these words. "The sauce" in a step is usually the dish itself.
const shortProductWords: readonly string[] = ['broth', 'flour', 'ketchup', 'noodle', 'oil', 'puree', 'stock', 'vinegar'];
// These words alone can mean something else, such as the verbs "chop" and "peel", so they never stand for a longer name.
const unclearWords: readonly string[] = ['back', 'ball', 'banana', 'bean', 'bell', 'brown', 'burger', 'butter', 'chinese', 'chop', 'chunk', 'clove', 'coconut', 'cooking', 'corn', 'cream', 'crumb', 'cut', 'dahon', 'dressing', 'dry', 'fat', 'fruit', 'grape', 'greek', 'green', 'icing', 'juice', 'leaf', 'milk', 'mix', 'mixed', 'na', 'onion', 'paste', 'peel', 'pepper', 'pink', 'potato', 'powder', 'red', 'sauce', 'seasoning', 'seed', 'sheet', 'shredded', 'skin', 'slice', 'spice', 'spring', 'stick', 'stir', 'sugar', 'summer', 'sweet', 'vine', 'water', 'white', 'with', 'wrapper', 'yellow'];

const addPattern = /\b(add(ing)?|pour|put|place|tip|sift|mix|combine|sprinkle|drizzle|drop|crack|scatter|garnish|(stir|whisk|beat|fold|throw|crumble) in|(stir|whisk|beat) together|(season|top) with)\b|lagay|lagyan|buhos|dagdag|ihuli|\bihalo|haluin|budbod|timplahan/;

const cookwarePatterns: readonly (readonly [RegExp, Cookware])[] = [
  [/\b(frying pan|pan|skillet|wok|kawali)\b/, 'pan'],
  [/\b(pot|saucepan|dutch oven|stockpot|kaldero|kaserola)\b/, 'pot'],
  [/\b(oven|baking (tray|sheet|dish|pan)|roasting tin)\b/, 'tray'],
  [/\b(bowl|blender|food processor|mangkok)\b/, 'mixing_bowl'],
];

// The Tagalog entries are verbs, as in the import's own check, and match with their prefixes and suffixes.
// Mixing has no cookware of its own, because it often happens in the pot that is already in use.
// When two rules match the same word, the earlier one wins: "stir in the milk" is adding, not mixing.
const actionRules: readonly ActionRule[] = [
  { pattern: /\b(add(?! (more |some |extra )?time)|(stir|whisk|beat|fold|mix|throw|crumble) in)\b|dagdag|ihuli/g, action: 'add', cookware: null },
  { pattern: /\b(put|place|pour(?! off)|tip|sift|drop|crack|scatter|drizzle|top with)\b|lagay|lagyan|buhos/g, action: 'add', cookware: null, needsFood: true },
  { pattern: /\bgarnish\b/g, action: 'add', cookware: 'plate', needsFood: true },
  { pattern: /\bseason\b|timplahan/g, action: 'season', cookware: null },
  { pattern: /\bsprinkle\b|budb[ou]/g, action: 'season', cookware: null, needsFood: true },
  { pattern: /\bpreheat\b|(?<=^|[.,;:] |\b(?:and|then|first|meanwhile),? )heat(?:[ -]up)? (?:the |your |an? )?(?:oven|grill)\b/g, action: 'bake', cookware: 'tray', isPreheating: true },
  { pattern: /(?<=^|[.,;:] |\b(?:and|then|first|meanwhile),? )(?:heat|melt|warm)\b|painitin/g, action: null, cookware: null, isPreheating: true },
  { pattern: /\b(bake|roast|broil|grill|(continue|start|keep) (baking|roasting|grilling))\b|ihurno|ihaw/g, action: 'bake', cookware: 'tray' },
  { pattern: /\b(fry|saute|sear|(continue|start|keep) (frying|sauteing|searing)|brown (the|all|both|it|them|on))\b|gisa|prito/g, action: 'fry', cookware: 'pan' },
  { pattern: /\b(cook|cooking (until|for)|toast|caramelize|turn ([a-z]+ ){0,3}over(?! medium| low| high| a))\b|lutuin/g, action: null, cookware: null },
  { pattern: /\b(boil|boiling|simmer|simmering|blanch|poach|steam|stew|braise|bubble|cover the (pot|pan|pressure cooker))\b|pakulu|kumulo|laga\b/g, action: 'boil', cookware: 'pot' },
  { pattern: /\b(chop|slice|dice|cut|peel|trim|shred|mince (the|it|them)|grate)\b|hiwa|tadta|balatan/g, action: 'chop', cookware: 'board' },
  { pattern: /\b(mix|whisk|beat|blend|whizz|knead|mash|marinate|combine|combining|toss|stir(?![ -]fry))\b|haluin|\bihalo|ibabad/g, action: 'mix', cookware: null },
  { pattern: /\b(serve|garnish|enjoy(?=[.!]|$)|serving (plate|dish|platter|bowl))\b|ihain/g, action: 'serve', cookware: 'plate' },
];

const negationPattern = /(\b(not|never|without|huwag)|n't)\s+\p{L}*$/u;
// Food without the name of an ingredient, which still counts after words such as "put".
const unnamedFoodPattern = /\b(all(?! over)|everything|rest|remaining|lahat|ingredients|batter|dough|dressing|filling|marinade|mixture|sauce)\b|\b(it|them|place|put|pour|tip) (in|into|to) (a|the|your) [a-z ]{0,25}\b(bowl|pan|pot|skillet|wok|saucepan|stockpot)\b/;
// Food that is put here is being set down, not added to the dish.
const restingPlacePattern = /\b(towel|paper|surface|rack|aside)\b/;
// "Pour it over the chicken" does not add the chicken. After "to" or "in", the added food may also come last.
const targetPattern = /\b(over|onto|on|from)\b/;
// Food dropped into hot oil does not add the oil.
const liquidTargetPattern = /\b(into|in|to) (the |hot |boiling |simmering )*(water|oil|stock|broth)\b/g;
const placePattern = /\b(to|into|in|sa)\b/;
const browningPattern = /\b(golden|browned|brown|crisp|crispy)\b/;

// What "cook" means in each cookware.
const cookwareActions: Readonly<Partial<Record<Cookware, CookingAction>>> = { pan: 'fry', tray: 'bake' };

const maxSceneDrawings = 3;
const seasoningDrawings: readonly IngredientDrawingKey[] = ['salt', 'black_pepper', 'sugar', 'spice_jar', 'sauce_bottle'];
// Nobody fries or chops a bottle, so these are only drawn while they are being added.
const packagedDrawings: readonly IngredientDrawingKey[] = [...seasoningDrawings, 'oil_bottle', 'paste_jar', 'flour_bag', 'milk_cream', 'water_stock', 'coconut_milk'];

const numberWords: Readonly<Record<string, number>> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30, half: 0.5, isang: 1, dalawang: 2, tatlong: 3, limang: 5, sampung: 10 };
const numberPattern = `(?:\\d+\\s+\\d/\\d|\\d+/\\d+|\\d+(?:\\.\\d+)?|${Object.keys(numberWords).join('|')})`;
const durationPattern = new RegExp(`(?<before>\\b(?:up to|every|hanggang)\\s+)?(?<![\\w/.])(?<amount>${numberPattern})(?:\\s*(?:-|to|or|hanggang)\\s*${numberPattern})?(?:\\s*-\\s*|\\s+|(?<=\\d))(?:an?\\s+)?(?<unit>hours?|hrs?|oras|minutes?|mins?|minuto|seconds?|secs?|segundo)\\b`, 'g');

/**
 * Name: toPlainText.
 * Returns: The text in lowercase, without accents, and with simple fractions and dashes.
 * Parameters: text, a step or an ingredient name.
 * Description: Lets "sauté" match "saute" and "1½" be read as "1 1/2".
 */
const toPlainText = (text: string): string => text
  .toLowerCase()
  .replace(/[¼½¾⅓⅔]/g, (fraction) => ` ${fraction.normalize('NFKD').replace('\u2044', '/')}`)
  .replace(/[‐‑–—]/g, '-')
  .normalize('NFD')
  .replace(/\p{M}/gu, '');

/**
 * Name: getWords.
 * Returns: The singular words of the text, with "|" where punctuation separates them.
 * Parameters: text, a step or an ingredient name.
 * Description: The separator keeps "butter, flour" from being read as one ingredient. The Tagalog ending "-ng" is dropped, so "pamintang" matches "paminta".
 */
const getWords = (text: string): string[] => (toPlainText(text).match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}'-]/gu) ?? [])
  .map((word) => (/[\p{L}\p{N}]/u.test(word) ? word.replace(/ies$/, 'y').replace(/oes$/, 'o').replace(/([^s])s$/, '$1').replace(/^leave$/, 'leaf').replace(/([aou])ng$/, '$1') : '|'));

/**
 * Name: getMainWords.
 * Returns: The words of a name that say what the ingredient is.
 * Parameters: name, an ingredient from a recipe.
 * Description: Leaves out notes such as "finely chopped" and everything after a comma or parenthesis.
 */
const getMainWords = (name: string): string[] => {
  const words = getWords(name);
  const noteIndex = words.indexOf('|');

  return (noteIndex > 0 ? words.slice(0, noteIndex) : words).filter((word) => word !== '|' && !descriptionWords.includes(word));
};

/**
 * Name: getShortWords.
 * Returns: The single words that may stand for a longer ingredient name.
 * Parameters: mainWords of the ingredient.
 * Description: "Penne rigate" may be called "penne", but "chicken stock" may only be called "stock".
 */
const getShortWords = (mainWords: string[]): string[] => {
  if (mainWords.length < 2) return [];

  // In Tagalog, the food comes before "ng": "sabaw ng manok" is a broth, not chicken.
  const linkIndex = mainWords.indexOf('ng');
  const isProduct = mainWords.slice(1).some((word) => changingNextWords.includes(word));
  return (linkIndex > 0 ? mainWords.slice(0, linkIndex) : mainWords).filter((word) => isProduct ? shortProductWords.includes(word) : !unclearWords.includes(word));
};

/**
 * Name: isPartOfAnotherName.
 * Returns: True when the words around a match make it a different ingredient.
 * Parameters: words of the step; start and end, the matched range, where end is not included.
 * Description: Finds "stock" after "chicken" and "peanut" before "butter".
 */
const isPartOfAnotherName = (words: string[], start: number, end: number): boolean => (
  changingNextWords.includes(words[end] ?? '') || (changingPreviousWords[words[start]] ?? []).includes(words[start - 1] ?? '')
);

/**
 * Name: findStepIngredients.
 * Returns: The positions in the recipe's ingredient list of the ingredients that the step names, in recipe order.
 * Parameters: step, one cooking step; ingredientNames, every ingredient of the recipe.
 * Description: Longer names are found first and each word is used once. When a short name could mean two ingredients, neither is chosen.
 * When only the notes differ, such as "salt" and "sea salt", the whole names are compared.
 */
export const findStepIngredients = (step: string, ingredientNames: string[]): number[] => {
  const words = getWords(step);
  const usedWords = new Set<number>();
  const foundIngredients = new Set<number>();
  const mainNames = ingredientNames.map((name) => getMainWords(name).join(' '));
  const ingredients = ingredientNames
    .map((name, index) => ({ index, mainWords: mainNames.filter((mainName) => mainName === mainNames[index]).length > 1 ? getWords(name).filter((word) => word !== '|') : getMainWords(name) }))
    .filter(({ mainWords }) => mainWords.length > 0);

  for (const { index, mainWords } of [...ingredients].sort((first, second) => second.mainWords.length - first.mainWords.length)) {
    const spelling = mainWords.join('');

    for (let start = 0; start < words.length; start += 1) {
      // "Egg plants" and "eggplant" have a different number of words but the same spelling.
      const length = [mainWords.length, mainWords.length - 1, mainWords.length + 1].find((size) => size > 0 && words.slice(start, start + size).join('') === spelling);
      if (!length) continue;

      const positions = Array.from({ length }, (_, offset) => start + offset);
      if (positions.some((position) => usedWords.has(position)) || isPartOfAnotherName(words, start, start + length)) continue;

      positions.forEach((position) => usedWords.add(position));
      foundIngredients.add(index);
    }
  }

  words.forEach((word, position) => {
    if (usedWords.has(position) || isPartOfAnotherName(words, position, position + 1)) return;

    const candidates = ingredients.filter(({ mainWords }) => getShortWords(mainWords).includes(word));
    if (candidates.length === 1) foundIngredients.add(candidates[0].index);
  });

  return [...foundIngredients].sort((first, second) => first - second);
};

/**
 * Name: findAddedIngredients.
 * Returns: The positions of the ingredients that are being added.
 * Parameters: actionText, the part of a step that starts with a word such as "add"; ingredientNames, every ingredient of the recipe.
 * Description: Leaves out the food that they are added to, as in "add the garlic to the onion".
 */
const findAddedIngredients = (actionText: string, ingredientNames: string[]): number[] => {
  const addedText = actionText.replace(liquidTargetPattern, '').split(targetPattern)[0];
  const ingredientsBeforePlace = findStepIngredients(addedText.split(placePattern)[0], ingredientNames);

  return ingredientsBeforePlace.length > 0 ? ingredientsBeforePlace : findStepIngredients(addedText, ingredientNames);
};

/**
 * Name: findStepAction.
 * Returns: The rule of the first action that the step asks for and the positions of the ingredients it is done to, or null.
 * Parameters: text, one step from toPlainText; ingredientNames, every ingredient of the recipe.
 * Description: An action's ingredients are named between its own word and the next action word, so "slice the carrot and add it to the onion" slices only the carrot.
 * Skips actions that the step forbids, and words such as "put" when no food follows.
 */
const findStepAction = (text: string, ingredientNames: string[]): StepAction | null => {
  const matches = actionRules
    .flatMap((rule) => [...text.matchAll(rule.pattern)].map(({ index }) => ({ rule, start: index })))
    .filter(({ start }) => !negationPattern.test(text.slice(0, start)))
    .sort((first, second) => first.start - second.start);

  for (const { rule, start } of matches) {
    const actionText = text.slice(start, matches.find((match) => match.start > start)?.start);
    const ingredientIndexes = findStepIngredients(actionText, ingredientNames);

    if (rule.needsFood && (restingPlacePattern.test(actionText) || (ingredientIndexes.length === 0 && !unnamedFoodPattern.test(actionText)))) continue;

    return { rule, ingredientIndexes: rule.action === 'add' || rule.action === 'season' ? findAddedIngredients(actionText, ingredientNames) : ingredientIndexes };
  }

  return null;
};

/**
 * Name: getStepScene.
 * Returns: The cookware, the action, and the food to draw.
 * Parameters: step, one cooking step; ingredients of the recipe; previousCookware, what the food is in when the step begins.
 * Description: Cookware that the step names wins over the action's usual one. Without either, the food stays where it was.
 * Without an action, every ingredient in the step is drawn.
 */
export const getStepScene = (step: string, ingredients: RecipeIngredient[], previousCookware?: Cookware): CookingScene => {
  const text = toPlainText(step);
  const ingredientNames = ingredients.map(({ name }) => name);
  const stepAction = findStepAction(text, ingredientNames);
  const namedCookware = cookwarePatterns.find(([pattern]) => pattern.test(text))?.[1];
  const cookware = namedCookware ?? stepAction?.rule.cookware ?? previousCookware ?? (stepAction?.rule.action === 'mix' ? 'mixing_bowl' : 'pot');
  const drawings = (stepAction?.ingredientIndexes ?? findStepIngredients(step, ingredientNames)).map((index) => getDrawing(ingredients[index].name, ingredients[index].drawing));

  if (!stepAction) return { cookware, action: null, drawings: drawings.slice(0, maxSceneDrawings) };

  // The bowl stands for food without a drawing. Plain shapes say the same without putting a bowl in the pan.
  const knownDrawings = drawings.filter((drawing) => drawing !== 'bowl');
  const shownDrawings = knownDrawings.slice(0, maxSceneDrawings);
  const { needsFood, isPreheating } = stepAction.rule;
  const action = stepAction.rule.action ?? cookwareActions[cookware] ?? (!isPreheating && browningPattern.test(text) ? 'fry' : 'boil');

  if (action === 'add') return { cookware, action, drawings: shownDrawings };

  if (action === 'season') {
    const seasonings = knownDrawings.filter((drawing) => seasoningDrawings.includes(drawing));
    // Cheese or herbs are sprinkled by hand, not from a shaker.
    if (needsFood && seasonings.length === 0) return { cookware, action: 'add', drawings: shownDrawings };

    return { cookware, action, drawings: seasonings.slice(0, 1) };
  }

  const foodDrawings = knownDrawings.filter((drawing) => !packagedDrawings.includes(drawing)).slice(0, maxSceneDrawings);
  return { cookware, action, drawings: foodDrawings, ...(isPreheating && foodDrawings.length === 0 ? { isEmpty: true } : {}) };
};

/**
 * Name: readNumber.
 * Returns: The number that the text stands for.
 * Parameters: text, such as "5", "1 1/2", or "ten".
 * Description: Reads the amounts that durationPattern finds.
 */
const readNumber = (text: string): number => text.split(/\s+/).reduce((total, part) => {
  const [top, bottom] = part.split('/').map(Number);
  return total + (numberWords[part] ?? (bottom ? top / bottom : top));
}, 0);

/**
 * Name: formatDuration.
 * Returns: The time in words, such as "1 hr 30 min".
 * Parameters: seconds, the whole seconds.
 * Description: Names a timer button.
 */
export const formatDuration = (seconds: number): string => [
  [Math.floor(seconds / 3_600), 'hr'],
  [Math.floor((seconds % 3_600) / 60), 'min'],
  [seconds % 60, 'sec'],
].filter(([amount]) => amount !== 0).map(([amount, unit]) => `${amount} ${unit}`).join(' ');

/**
 * Name: formatCountdown.
 * Returns: The time left, such as 4:05 or 1:59:58.
 * Parameters: seconds, the whole seconds left.
 * Description: Shows hours only when there are any.
 */
export const formatCountdown = (seconds: number): string => {
  const hours = Math.floor(seconds / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  const lastPart = String(seconds % 60).padStart(2, '0');

  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${lastPart}` : `${minutes}:${lastPart}`;
};

/**
 * Name: findStepDurations.
 * Returns: Up to two different times from the step.
 * Parameters: step, one cooking step.
 * Description: A range uses its shorter time, so the cook checks early. "1 hour 30 minutes" is one time. Limits such as "up to 2 hours" are ignored.
 */
export const findStepDurations = (step: string): StepDuration[] => {
  const text = toPlainText(step);
  const times: { seconds: number; unit: string; end: number }[] = [];

  for (const match of text.matchAll(durationPattern)) {
    const { before, amount, unit } = match.groups as { before?: string; amount: string; unit: string };
    if (before) continue;

    const unitSeconds = /^(h|oras)/.test(unit) ? 3_600 : unit.startsWith('m') ? 60 : 1;
    const seconds = Math.round(readNumber(amount) * unitSeconds);
    const previousTime = times.at(-1);
    const end = match.index + match[0].length;

    if (previousTime && unitSeconds < 3_600 && /^(h|oras)/.test(previousTime.unit) && /^\s*(and|at)?\s*$/.test(text.slice(previousTime.end, match.index))) {
      previousTime.seconds += seconds;
      previousTime.unit = unit;
      previousTime.end = end;
    } else {
      times.push({ seconds, unit, end });
    }
  }

  return [...new Set(times.map(({ seconds }) => seconds))]
    .filter((seconds) => seconds > 0 && seconds <= maxDurationSeconds)
    .slice(0, maxDurationsPerStep)
    .map((seconds) => ({ seconds, label: formatDuration(seconds) }));
};

/**
 * Name: getCookingSteps.
 * Returns: Every step with the ingredients, amounts, drawing, and times to show.
 * Parameters: steps and ingredients of the recipe.
 * Description: Amounts belong to the whole recipe, so they say "in total" when several steps use the ingredient.
 */
export const getCookingSteps = (steps: string[], ingredients: RecipeIngredient[]): CookingStep[] => {
  const ingredientNames = ingredients.map(({ name }) => name);
  const stepIngredients = steps.map((step) => findStepIngredients(step, ingredientNames));
  let currentCookware: Cookware | undefined;

  return steps.map((text, stepIndex) => {
    const isAdding = addPattern.test(toPlainText(text));
    const scene = getStepScene(text, ingredients, currentCookware);
    // Chopping or serving does not move the food that is already cooking.
    if (scene.cookware !== 'board' && scene.cookware !== 'plate') currentCookware = scene.cookware;

    return {
      text,
      label: stepIngredients[stepIndex].length === 0 ? 'Do this now' : isAdding ? 'Put in now' : 'You will need',
      ingredients: stepIngredients[stepIndex].map((ingredientIndex) => {
        const { name, quantity = '', drawing } = ingredients[ingredientIndex];
        const isUsedAgain = stepIngredients.filter((indexes) => indexes.includes(ingredientIndex)).length > 1;
        const amount = missingAmounts.includes(quantity.trim().toLowerCase()) ? 'Amount not listed' : `${quantity.trim()}${isUsedAgain ? ' in total' : ''}`;

        return { name, amount, drawing: getDrawing(name, drawing) };
      }),
      scene,
      durations: findStepDurations(text),
    };
  });
};
