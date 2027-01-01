// The same list as ingredientDrawingSchema in the backend.
export type IngredientDrawingKey =
  | 'garlic' | 'onion' | 'spring_onion' | 'tomato' | 'ginger' | 'chilli' | 'bell_pepper' | 'potato' | 'carrot' | 'egg'
  | 'mushroom' | 'citrus' | 'calamansi' | 'ampalaya' | 'coconut_milk' | 'banana_leaf' | 'butter' | 'cheese' | 'salt' | 'black_pepper'
  | 'sugar' | 'leafy_greens' | 'herbs' | 'vegetable' | 'root_vegetable' | 'squash' | 'fruit' | 'beans_nuts' | 'rice_grain' | 'noodles'
  | 'bread' | 'poultry' | 'meat' | 'fish' | 'shellfish' | 'sauce_bottle' | 'oil_bottle' | 'paste_jar' | 'spice_jar' | 'flour_bag'
  | 'milk_cream' | 'water_stock' | 'bowl';

export type Cookware = 'pot' | 'pan' | 'tray' | 'board' | 'mixing_bowl' | 'plate';
export type CookingAction = 'add' | 'season' | 'boil' | 'fry' | 'bake' | 'chop' | 'mix' | 'serve';
