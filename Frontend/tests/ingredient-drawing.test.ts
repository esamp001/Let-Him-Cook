import assert from 'node:assert/strict';
import test from 'node:test';
import { addDraftDrawings, findDrawing, getDrawing, renameDraftIngredient } from '../src/front-end-helpers/ingredient-drawing.helpers.ts';

test('names that look alike get different drawings', () => {
  const expectedDrawings = {
    'Chicken thighs': 'poultry', 'Chicken stock': 'water_stock', 'Chicken stock cube': null, 'Eggs': 'egg', 'Egg Plants': 'vegetable', 'Eggplant': 'vegetable', 'Egg noodles': 'noodles',
    'Butter': 'butter', 'Peanut butter': 'paste_jar', 'Butter beans': 'beans_nuts', 'Butternut squash': 'squash', 'Milk': 'milk_cream', 'Coconut milk': 'coconut_milk', 'Low-fat milk': 'milk_cream', 'Cream cheese': 'cheese',
    'Pepper': 'black_pepper', 'Red Pepper': 'bell_pepper', 'Beef': 'meat', 'Ground beef': 'meat', 'Ground meat': 'meat', 'Coconut meat': null, 'Ground cumin': 'spice_jar', 'Garlic clove': 'garlic', 'Garlic powder': 'spice_jar', 'Cloves': 'spice_jar',
    'Fish sauce': 'sauce_bottle', 'Salmon steak': 'fish', 'Oyster sauce': 'sauce_bottle', 'Shrimp paste': 'paste_jar', 'Sweet potatoes': 'root_vegetable', 'Spring onions': 'spring_onion', 'Banana leaves': 'banana_leaf',
    'Bananas': 'fruit', 'Lime leaves': 'herbs', 'Lime': 'citrus', 'Lemongrass': 'herbs', 'Green beans': 'vegetable', 'Rice vinegar': 'sauce_bottle', 'Rice flour': 'flour_bag', 'Flour tortillas': 'bread', 'Gruyère': 'cheese', 'Goose fat': null,
    'Jalapeño': 'chilli', 'Water': 'water_stock', 'Watermelon': 'fruit', 'Sausages': 'meat', 'Orange blossom water': null, 'Banana pepper': null, 'Egg rolls': null, 'Dill pickles': null, 'Lamb kidney': null, 'Kidney beans': 'beans_nuts', 'Powdered sugar': 'sugar', 'Sugar snap peas': 'vegetable', 'Salt cod': 'fish', 'Cocoa powder': null, 'Taro leaves': 'leafy_greens', 'Chili leaves': 'leafy_greens', 'Banana blossom': null, 'Chayote': 'vegetable', 'String beans': 'vegetable', 'Bitter melon': 'ampalaya',
  };

  for (const [name, drawing] of Object.entries(expectedDrawings)) assert.equal(findDrawing(name), drawing, name);
});

test('a saved drawing wins, and unknown names get the bowl', () => {
  assert.equal(getDrawing('Kangkong', 'leafy_greens'), 'leafy_greens');
  assert.equal(getDrawing('Garlic', 'bowl'), 'bowl');
  assert.equal(getDrawing('Garlic', 'spaceship' as never), 'garlic');
  assert.equal(getDrawing('Kangkong', null), 'bowl');
});

test('a draft uses the name first, then the AI, and keeps the choice of the owner', () => {
  const ingredient = { name: 'Suka', quantity: '', optional: false, englishName: 'Vinegar' };
  const drafted = addDraftDrawings([ingredient, { ...ingredient, name: 'Garlic' }, { ...ingredient, name: 'Gulay', englishName: '' }]);

  assert.deepEqual(drafted.map(({ drawing }) => drawing), ['sauce_bottle', 'garlic', null]);
  assert.deepEqual(renameDraftIngredient(ingredient, 'Kangkong'), { name: 'Kangkong', needsCheck: false, drawing: null });
  assert.deepEqual(renameDraftIngredient(ingredient, 'Onion'), { name: 'Onion', needsCheck: false, drawing: 'onion' });
  assert.deepEqual(renameDraftIngredient({ ...ingredient, isDrawingChosen: true }, 'Onion'), { name: 'Onion', needsCheck: false });
});

test('only unknown names that AI wrote are marked to check', () => {
  const toIngredient = (name: string, englishName: string) => ({ name, quantity: '', optional: false, englishName });
  const getMarks = (ingredients: ReturnType<typeof toIngredient>[]) => addDraftDrawings(ingredients).map(({ needsCheck }) => needsCheck);

  assert.deepEqual(getMarks([toIngredient('Bawang', 'garlic'), toIngredient('safe', ''), toIngredient('Puso ng saging', 'banana blossom')]), [false, true, true]);
  assert.deepEqual(getMarks([toIngredient('Bawang', ''), toIngredient('Kangkong', '')]), [false, false]);
  assert.equal(addDraftDrawings([toIngredient('pork cubes', 'bouillon cubes')], ['pork cubes'])[0].needsCheck, false);
});
