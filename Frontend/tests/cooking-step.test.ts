import assert from 'node:assert/strict';
import test from 'node:test';
import { findStepDurations, formatCountdown, findStepIngredients, getCookingSteps, getStepScene } from '../src/front-end-helpers/cooking-step.helpers.ts';

const findNames = (step: string, names: string[]) => findStepIngredients(step, names).map((index) => names[index]);

test('a step finds its own ingredients and no look-alikes', () => {
  const cases: [string, string[], string[]][] = [
    ['Add the garlic and stir.', ['Garlic', 'Onion'], ['Garlic']],
    ['Cook the penne.', ['Penne rigate', 'Salt'], ['Penne rigate']],
    ['Pour in the chicken stock.', ['Chicken', 'Chicken stock'], ['Chicken stock']],
    ['Pour in the chicken stock.', ['Chicken'], []],
    ['Brown the chicken.', ['Chicken thighs', 'Chicken stock'], ['Chicken thighs']],
    ['Brown the chicken.', ['Chicken thighs', 'Chicken wings'], []],
    ['Add the stock.', ['Chicken thighs', 'Chicken stock'], ['Chicken stock']],
    ['Melt the butter.', ['Peanut butter'], []],
    ['Stir in the peanut butter.', ['Butter', 'Peanut butter'], ['Peanut butter']],
    ['Add milk.', ['Coconut milk'], []],
    ['Add the coconut milk.', ['Milk', 'Coconut milk'], ['Coconut milk']],
    ['Mix the butter, flour and eggs.', ['Butter', 'Plain flour', 'Egg'], ['Butter', 'Plain flour', 'Egg']],
    ['Slice the eggplant.', ['Egg', 'Egg Plants'], ['Egg Plants']],
    ['Season with pepper.', ['Bell pepper'], []],
    ['Add the red bell pepper.', ['Pepper', 'Red bell pepper'], ['Red bell pepper']],
    ['Brown the beef.', ['Ground beef', 'Beef stock'], ['Ground beef']],
    ['Add the tomatoes.', ['Chopped tomatoes'], ['Chopped tomatoes']],
    ['Simmer the sauce.', ['Soy sauce'], []],
    ['Heat the oil.', ['Olive oil'], ['Olive oil']],
    ['Heat the oil.', ['Olive oil', 'Sesame oil'], []],
    ['Igisa ang bawang at sibuyas.', ['Bawang', 'Sibuyas', 'Toyo'], ['Bawang', 'Sibuyas']],
    ['Igisa ang bawang.', ['Garlic'], []],
    ['Ilagay lahat.', ['Bawang'], []],
    ['Ilagay ang paminta.', ['Pamintang buo'], ['Pamintang buo']],
    ['Ilagay ang manok.', ['Sabaw ng manok'], []],
    ['Ilagay ang atay.', ['Atay ng manok'], ['Atay ng manok']],
    ['Lutuin ng 40 minuto.', ['Dahon ng gabi'], []],
    ['Add the garlic.', ['Garlic, minced'], ['Garlic, minced']],
    ['Peel the tomatoes.', ['Mixed peel', 'Tomato puree'], []],
    ['Chop the onion.', ['Pork chops', 'Onion'], ['Onion']],
    ['Add the bay leaf.', ['Bay leaves'], ['Bay leaves']],
    ['Cook until golden.', ['Golden caster sugar'], []],
    ['Melt the butter.', ['Unsalted butter'], ['Unsalted butter']],
    ['Season with salt and pepper.', ['Black pepper', 'Salt'], ['Black pepper', 'Salt']],
    ['Add the sea salt.', ['Salt', 'Sea salt'], ['Sea salt']],
    ['Add the salt.', ['Salt', 'Sea salt'], ['Salt']],
  ];

  for (const [step, names, expectedNames] of cases) assert.deepEqual(findNames(step, names), expectedNames, `${step} ${names}`);
});

test('times become timers, and a range uses the shorter time', () => {
  const cases: [string, string[]][] = [
    ['Cook for 5 minutes.', ['5 min']],
    ['Stir for 1 to 2 minutes.', ['1 min']],
    ['Simmer 20–25 minutes.', ['20 min']],
    ['Bake 25-30 mins.', ['25 min']],
    ['Cook for 1 1/2 hours.', ['1 hr 30 min']],
    ['Cook for 1½ hours.', ['1 hr 30 min']],
    ['Roast for 1 hour 30 minutes.', ['1 hr 30 min']],
    ['Boil for half an hour.', ['30 min']],
    ['Pakuluan ng 10 minuto.', ['10 min']],
    ['Rest at least 20 minutes and up to 2 hours.', ['20 min']],
    ['Fry for a minute, then wait 30 seconds.', ['1 min', '30 sec']],
    ['Cook 3 minutes, 4 minutes, then 5 minutes.', ['3 min', '4 min']],
    ['Use a 10-minute timer.', ['10 min']],
    ['Heat to 180C and use a 9x13 pan.', []],
    ['Add 2 eggs.', []],
    ['Chill for 24 hours.', []],
  ];

  for (const [step, labels] of cases) assert.deepEqual(findStepDurations(step).map(({ label }) => label), labels, step);
});

test('a countdown shows hours only when needed', () => {
  assert.deepEqual([59, 245, 7198].map(formatCountdown), ['0:59', '4:05', '1:59:58']);
});

test('the first action and any named cookware choose the scene', () => {
  const cases: [string, string, string | null][] = [
    ['Fry the garlic.', 'pan', 'fry'],
    ['Igisa ang bawang.', 'pan', 'fry'],
    ['Pakuluan ang baboy.', 'pot', 'boil'],
    ['Bring a saucepan of water to a boil.', 'pot', 'boil'],
    ['Preheat the oven to 180C.', 'tray', 'bake'],
    ['Heat oven to 180C.', 'tray', 'bake'],
    ['Chop the onion, then fry it.', 'board', 'chop'],
    ['Whisk the eggs in a bowl.', 'mixing_bowl', 'mix'],
    ['Serve with rice.', 'plate', 'serve'],
    ['Cook until golden brown.', 'pot', 'fry'],
    ['Cook in the pan for 5 minutes.', 'pan', 'fry'],
    ['Cook for 30 minutes.', 'pot', 'boil'],
    ['Season to taste.', 'pot', 'season'],
    ['Timplahan ng asin.', 'pot', 'season'],
    ['Ilagay ang gabi, huwag haluin.', 'pot', null],
    ["Don't stir the rice.", 'pot', null],
    ['Ihawin ang baboy.', 'tray', 'bake'],
    ['Ilagay lahat.', 'pot', 'add'],
    ['Turn the beef over.', 'pot', 'boil'],
    ['Turn it over in the pan.', 'pan', 'fry'],
    ['Continue frying the other side.', 'pan', 'fry'],
    ['Place it in a large bowl.', 'mixing_bowl', 'add'],
    ['Put the lid on.', 'pot', null],
    ['Pour off the water.', 'pot', null],
    ['Turn to medium heat.', 'pot', null],
    ['Wait until it is ready.', 'pot', null],
  ];

  for (const [step, cookware, action] of cases) {
    const scene = getStepScene(step, []);
    assert.deepEqual([scene.cookware, scene.action], [cookware, action], step);
  }
});

test('an animation shows only the food that its action is done to', () => {
  const ingredients = ['Carrot', 'Onion', 'Garlic', 'Chicken', 'Salt', 'Parsley', 'Olive oil', 'Water', 'Gabi'].map((name) => ({ name }));
  const cases: [string, string | null, string[]][] = [
    ['Slice the carrot and add it to the onion in the pan.', 'chop', ['carrot']],
    ['Put the pan on the heat and fry the garlic.', 'fry', ['garlic']],
    ['Add the garlic to the onion.', 'add', ['garlic']],
    ['Add to the pot the garlic.', 'add', ['garlic']],
    ['Pour the sauce over the chicken.', 'add', []],
    ['Place the chicken on a paper towel.', null, ['poultry']],
    ['Season the chicken with salt.', 'season', ['salt']],
    ['Season the chicken.', 'season', []],
    ['Sprinkle with parsley.', 'add', ['herbs']],
    ['Fry the chicken in the olive oil.', 'fry', ['poultry']],
    ['Add the water and gabi.', 'add', ['water_stock']],
    ['Chop everything.', 'chop', []],
    ['Dip the chicken in crumbs, and place in hot oil.', 'add', []],
    ['Pour the sauce from the chicken stew.', 'add', []],
    ['Drop the rest into the water.', 'add', []],
    ['Add more time if you like the chicken well done.', null, ['poultry']],
    ['Ilagay ang chicken sa carrot.', 'add', ['poultry']],
  ];

  for (const [step, action, drawings] of cases) {
    const scene = getStepScene(step, ingredients);
    assert.deepEqual([scene.action, scene.drawings], [action, drawings], step);
  }
});

test('heating the pan or pot shows it without food', () => {
  const ingredients = [{ name: 'Olive oil' }, { name: 'Butter' }];

  assert.equal(getStepScene('Heat the oil in a pan.', ingredients).isEmpty, true);
  assert.equal(getStepScene('Melt the butter in a pan.', ingredients).isEmpty, undefined);
  assert.equal(getStepScene('Fry for 5 minutes.', ingredients).isEmpty, undefined);
});

test('food stays in the same cookware until a step names another', () => {
  const steps = getCookingSteps(['Heat the oil in a pan.', 'Chop the onion.', 'Add the garlic.', 'Mix well.', 'Pour it into a bowl.', 'Wait for 5 minutes.'], []);

  assert.deepEqual(steps.map(({ scene }) => scene.cookware), ['pan', 'board', 'pan', 'pan', 'mixing_bowl', 'mixing_bowl']);
});

test('labels and amounts come from the recipe and are never guessed', () => {
  const steps = getCookingSteps(
    ['Add the garlic.', 'Heat the oil.', 'Add the garlic and salt.', 'Wait for 5 minutes.', 'Ilagay ang suka.'],
    [{ name: 'Garlic', quantity: '3 cloves' }, { name: 'Olive oil', quantity: '1/4 cup' }, { name: 'Salt', quantity: 'Not listed' }, { name: 'Suka', quantity: 'Not specified', drawing: 'sauce_bottle' }],
  );

  assert.deepEqual(steps.map(({ label }) => label), ['Put in now', 'You will need', 'Put in now', 'Do this now', 'Put in now']);
  assert.deepEqual(steps[0].ingredients, [{ name: 'Garlic', amount: '3 cloves in total', drawing: 'garlic' }]);
  assert.equal(steps[1].ingredients[0].amount, '1/4 cup');
  assert.equal(steps[2].ingredients[1].amount, 'Amount not listed');
  assert.deepEqual(steps[4].ingredients, [{ name: 'Suka', amount: 'Amount not listed', drawing: 'sauce_bottle' }]);
});
