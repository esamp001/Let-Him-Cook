import type { IngredientDrawingKey } from '../types/cooking';
import type { DraftIngredient } from '../types/interfaces/DraftIngredient';

export const drawingLabels: Readonly<Record<IngredientDrawingKey, string>> = {
  garlic: 'Garlic',
  onion: 'Onion',
  spring_onion: 'Spring onion',
  tomato: 'Tomato',
  ginger: 'Ginger',
  chilli: 'Chilli',
  bell_pepper: 'Bell pepper',
  potato: 'Potato',
  carrot: 'Carrot',
  egg: 'Egg',
  mushroom: 'Mushroom',
  citrus: 'Lemon or lime',
  calamansi: 'Calamansi',
  ampalaya: 'Ampalaya',
  coconut_milk: 'Coconut milk',
  banana_leaf: 'Banana leaf',
  butter: 'Butter',
  cheese: 'Cheese',
  salt: 'Salt',
  black_pepper: 'Black pepper',
  sugar: 'Sugar',
  leafy_greens: 'Leafy greens',
  herbs: 'Herbs',
  vegetable: 'Other vegetable',
  root_vegetable: 'Root vegetable',
  squash: 'Squash',
  fruit: 'Fruit',
  beans_nuts: 'Beans or nuts',
  rice_grain: 'Rice or grains',
  noodles: 'Noodles or pasta',
  bread: 'Bread',
  poultry: 'Chicken or poultry',
  meat: 'Meat',
  fish: 'Fish',
  shellfish: 'Shellfish',
  sauce_bottle: 'Sauce or vinegar',
  oil_bottle: 'Oil',
  paste_jar: 'Paste or bagoong',
  spice_jar: 'Spice',
  flour_bag: 'Flour',
  milk_cream: 'Milk or cream',
  water_stock: 'Water or stock',
  bowl: 'Something else'
};

// The first rule that matches wins, so names such as "chicken stock" come before "chicken". Null means no drawing fits.
// English only: a Tagalog name gets its drawing from the AI's English name during import, or from the owner (ADR 0033).
const drawingRules: readonly (readonly [RegExp, IngredientDrawingKey | null])[] = [
  [/\b(cubes?|fat|lard|suet|shortening|dripping|liver|livers|gizzards?|ice cream|chocolate|crisps|chips|crackers?|biscuits?|cookies?|cake|soup|rice paper|wrappers?|tofu|cream of tartar|pickles?|brine|gravy|brittle|cereal|krispies|pancakes|cordial|dip|egg rolls?|flax eggs?|coconut flakes|juniper berries|banana peppers?|wild garlic leaves|(grape|vine) leaves|banana (blossoms?|hearts?|flowers?)|annatto|(rose|blossom|coconut) water|(cocoa|custard|milk|vanilla) powder|powdered milk)\b|\bkidneys?\b(?! beans?)/, null],
  [/\b(peanut|almond|cashew|nut) butter\b/, 'paste_jar'],
  [/\b(cocoa|apple) butter\b/, null],
  [/\b(stock|broth|bouillon|consomme)\b/, 'water_stock'],
  [/^(\w+ )?water$/, 'water_stock'],
  [/\bcoconut (milk|cream)\b/, 'coconut_milk'],
  [/\bbanana lea(f|ves)\b/, 'banana_leaf'],
  [/\bbitter (melon|gourd)s?\b|\bampalaya\b/, 'ampalaya'],
  [/\bcalamansi\b/, 'calamansi'],
  [/\bpowdered sugar\b/, 'sugar'],
  [/\b(baking (powder|soda)|bicarbonate|cornstarch|starch|flour)\b(?! tortilla)/, 'flour_bag'],
  [/\b(powder|paprika|cumin|turmeric|cinnamon|nutmeg|cayenne|cardamom|saffron|allspice|star anise|five spice|masala|sumac|spices?|seasoning|flakes|granules)\b|^(whole |ground )?cloves?$|\b(mustard|coriander|fennel|caraway|nigella|celery) seeds?\b|\b(garlic|onion|celery) salt\b|\bdried (oregano|thyme|basil|rosemary|sage|parsley|dill|marjoram|mixed herbs|herbs)\b/, 'spice_jar'],
  [/\bmustard\b(?! (greens|leaves))|\b(paste|mayonnaise|mayo|jam|jelly|marmalade|miso|pesto|tahini|chutney|relish|puree|harissa|gochujang|hummus|salsa)\b/, 'paste_jar'],
  [/\b(sauce|hotsauce|sriracha|vinegar|ketchup|syrup|honey|wine|sake|mirin|rum|brandy|beer|ale|stout|sherry|vermouth|whisky|vodka|liqueur|molasses|treacle|passata|extract|essence|dressing)\b/, 'sauce_bottle'],
  [/\boil\b/, 'oil_bottle'],
  [/\b(black|white) pepper(corns?)?\b|\bpeppercorns?\b|^(ground |cracked )?pepper$/, 'black_pepper'],
  [/\bsalt\b(?! (cod|pork|beef))/, 'salt'],
  [/\bsugar\b(?! snap)/, 'sugar'],
  [/\b(cheese|cheddar|parmesan|parmigiano\w*|mozzarella|feta|ricotta|mascarpone|gruyere|pecorino|brie|gouda|paneer|manchego|stilton)\b/, 'cheese'],
  [/\b(egg ?plants?|aubergines?)\b/, 'vegetable'],
  [/\b(noodles?|pasta|spaghetti|penne|macaroni|lasagne|lasagna|linguine|fettuccine|tagliatelle|vermicelli|farfalle|rigatoni|fusilli|ramen|udon|soba|pappardelle)\b/, 'noodles'],
  [/\b(bread|buns?|tortillas?|pitt?as?|baguettes?|naan|toast|brioche|ciabatta|bagels?)\b/, 'bread'],
  [/\beggs?\b/, 'egg'],
  [/\b(butter|margarine|ghee)\b(?! (beans?|lettuce))/, 'butter'],
  [/\b(milk|buttermilk|cream|yogh?urt|creme fraiche)\b/, 'milk_cream'],
  [/\bmushrooms?\b|\b(shiitake|porcini)\b/, 'mushroom'],
  [/\b(spring|green) onions?\b|\bscallions?\b/, 'spring_onion'],
  [/\bgarlic\b/, 'garlic'],
  [/\b(onions?|shallots?)\b/, 'onion'],
  [/\bginger\b/, 'ginger'],
  [/\btomato(e?s)?\b/, 'tomato'],
  [/\b(chill?i(es|s)?(?! leaves)|chiles?|jalapenos?|scotch bonnets?|habaneros?)\b/, 'chilli'],
  [/\b(bell|red|green|yellow|orange|sweet) peppers?\b|\bcapsicums?\b/, 'bell_pepper'],
  [/\bsweet potato(es)?\b|\b(cassava|taro(?! leaves)|yams?|yuca|turnips?|parsnips?|radish(es)?|daikon|beets?|beetroots?|swede|celeriac)\b/, 'root_vegetable'],
  [/\bpotato(es)?\b/, 'potato'],
  [/\bcarrots?\b/, 'carrot'],
  [/\b(parsley|coriander|cilantro|basil|thyme|mint|rosemary|dill|sage|tarragon|marjoram|oregano|chives|herbs?|lemongrass|bouquet garni)\b|\b(bay|curry|lime) lea(f|ves)\b/, 'herbs'],
  [/\b(lemons?|limes?)\b/, 'citrus'],
  [/\b(spinach|kale|lettuce|cabbage|(pak|bok) choi|(pak|bok) choy|chard|(mustard|taro|chill?i|pepper|moringa|malunggay) leaves|rocket|arugula|watercress|greens|moringa|morning glory)\b/, 'leafy_greens'],
  [/\b(squash|butternut|pumpkins?|kabocha)\b/, 'squash'],
  [/\b(broccoli|cauliflower|cucumbers?|courgettes?|zucchinis?|celery|asparagus|okra|sweetcorn|corn|leeks?|fennel|sprouts|artichokes?|chayotes?|vegetables?)\b|\b(green|string|baguio|runner|french|long|yard ?long) beans?\b|\b(snap|snow) peas\b/, 'vegetable'],
  [/\b(shrimps?|prawns?|mussels?|squids?|clams?|crabs?|scallops?|oysters?|lobsters?|crayfish|octopus|shellfish|cuttlefish)\b/, 'shellfish'],
  [/\b(\w*fish|salmon|cod|tuna|haddock|mackerel|anchov(y|ies)|sardines?|sea bass|tilapia|trout|halibut|snapper|herring|hake|barramundi|pilchards?)\b(?! balls?)/, 'fish'],
  [/\b(chicken|turkey|duck|goose|hen)\b/, 'poultry'],
  [/\b(ground|minced) meat\b|\b(beef|pork|hot ?dogs?|lamb|bacon|ham|sausages?|chorizo|mince|steaks?|veal|goat|venison|kielbasa|prosciutto|pancetta|oxtails?|salami)\b/, 'meat'],
  [/\b(rice|oats|couscous|quinoa|bulgur|barley)\b/, 'rice_grain'],
  [/\b(vanilla beans?|coconut)\b/, null],
  [/\b(beans?|lentils?|peas|chickpeas?|nuts?|almonds?|cashews?|pistachios?|walnuts?|pecans?|peanuts?|hazelnuts?|sesame seeds?)\b/, 'beans_nuts'],
  [/\b(apples?|\w*berry|\w*berries|cherry|cherries|grapes?|oranges?|bananas?|mango(es)?|pineapples?|peach(es)?|plums?|apricots?|pears?|figs?|raisins?|sultanas?|currants|prunes?|dates?|avocados?|papayas?|melons?|watermelons?|dried fruit|\w+fruit)\b/, 'fruit'],
];

// "Low-fat milk" is milk, although "fat" alone has no drawing.
const fatNotePattern = /\b(low|full|reduced|half|non)[ -]fat\b|\bfat[ -]free\b/g;

/**
 * Name: findDrawing.
 * Returns: The drawing for an English ingredient name, or null when none surely fits.
 * Parameters: name, an ingredient from a recipe.
 * Description: Uses fixed word rules, so a name is never guessed.
 */
export const findDrawing = (name: string): IngredientDrawingKey | null => {
  const plainName = name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(fatNotePattern, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

  return drawingRules.find(([pattern]) => pattern.test(plainName))?.[1] ?? null;
};

/**
 * Name: getDrawing.
 * Returns: The drawing to show, which is a bowl when nothing else fits.
 * Parameters: name, an ingredient from a recipe; savedDrawing, the choice saved with it.
 * Description: The saved choice comes first. One this version of the app does not know is ignored.
 */
export const getDrawing = (name: string, savedDrawing?: IngredientDrawingKey | null): IngredientDrawingKey => {
  return savedDrawing && Object.hasOwn(drawingLabels, savedDrawing) ? savedDrawing : findDrawing(name) ?? 'bowl';
};

/**
 * Name: addDraftDrawings.
 * Returns: The draft's ingredients with the drawing to start from, and a mark on those that the user should check.
 * Parameters: ingredients, as the API returned them; confirmedFoods, names that an admin said are food.
 * Description: Uses the AI's English name only where the real name finds nothing, such as for Tagalog names. A list without any English name was typed by the user, so nothing in it is marked.
 */
export const addDraftDrawings = (ingredients: DraftIngredient[], confirmedFoods: string[] = []): DraftIngredient[] => {
  const isWrittenByAi = ingredients.some(({ englishName }) => englishName);

  return ingredients.map((ingredient) => {
    const drawing = findDrawing(ingredient.name) ?? findDrawing(ingredient.englishName ?? '');

    return { ...ingredient, drawing, needsCheck: isWrittenByAi && drawing === null && !confirmedFoods.includes(ingredient.name) };
  });
};

/**
 * Name: renameDraftIngredient.
 * Returns: The name, drawing, and mark to change.
 * Parameters: ingredient being edited; name, what the owner typed.
 * Description: A new name needs a new drawing, unless the owner picked one. A name that the owner typed needs no check.
 */
export const renameDraftIngredient = (ingredient: DraftIngredient, name: string): Partial<DraftIngredient> => (
  ingredient.isDrawingChosen ? { name, needsCheck: false } : { name, needsCheck: false, drawing: findDrawing(name) }
);
