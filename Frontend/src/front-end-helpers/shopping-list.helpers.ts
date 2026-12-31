import type { SavedShoppingList } from '../types/interfaces/SavedShoppingList';
import type { ShoppingItem } from '../types/interfaces/ShoppingItem';
import type { ShoppingListChange } from '../types/shopping-list';

const itemsPath = '/api/v1/shopping-list/items';

/**
 * Name: getShoppingListStorageKey.
 * Returns: The name that the user's list is saved under on this device.
 * Parameters: userId, the signed-in user's ID.
 * Description: Gives each user their own saved list, so two people sharing a device never see or send each other's changes.
 */
export const getShoppingListStorageKey = (userId: string): string => `shopping-list:${userId}`;

/**
 * Name: readSavedShoppingList.
 * Returns: The list and waiting changes saved on this device, or null when nothing readable is saved.
 * Parameters: userId, the signed-in user's ID.
 * Description: Lets the shopping list open without data.
 */
export const readSavedShoppingList = (userId: string): SavedShoppingList | null => {
  try {
    return JSON.parse(localStorage.getItem(getShoppingListStorageKey(userId)) ?? 'null') as SavedShoppingList | null;
  } catch {
    return null;
  }
};

/**
 * Name: saveShoppingList.
 * Returns: Nothing.
 * Parameters: userId, the signed-in user's ID; savedList, the list and its waiting changes.
 * Description: Saves the list on this device.
 */
export const saveShoppingList = (userId: string, savedList: SavedShoppingList): void => {
  localStorage.setItem(getShoppingListStorageKey(userId), JSON.stringify(savedList));
};

/**
 * Name: removeSavedShoppingList.
 * Returns: Nothing.
 * Parameters: userId, the user who signed out.
 * Description: Deletes the user's list and waiting changes from this device.
 */
export const removeSavedShoppingList = (userId: string): void => localStorage.removeItem(getShoppingListStorageKey(userId));

/**
 * Name: getNewShoppingItems.
 * Returns: The items whose names are not already on the list, without repeats.
 * Parameters: listedItems, items already on the list; items, the items being added.
 * Description: Follows the same rule as the server, so an item added without data is not skipped later.
 */
export const getNewShoppingItems = (listedItems: ShoppingItem[], items: ShoppingItem[]): ShoppingItem[] => {
  const seenNames = new Set(listedItems.map(({ name }) => name.trim().toLowerCase()));

  return items.filter(({ name }) => {
    const normalizedName = name.trim().toLowerCase();

    if (!normalizedName || seenNames.has(normalizedName)) return false;

    seenNames.add(normalizedName);
    return true;
  });
};

/**
 * Name: applyShoppingListChange.
 * Returns: The items after the change.
 * Parameters: items, the current list; change, one change made on this device.
 * Description: Shows a change before the server has it. Applying the same change twice gives the same list.
 */
export const applyShoppingListChange = (items: ShoppingItem[], change: ShoppingListChange): ShoppingItem[] => {
  if (change.kind === 'add') return [...getNewShoppingItems(items, change.items), ...items];
  if (change.kind === 'delete') return items.filter(({ id }) => id !== change.itemId);

  return items.map((item) => item.id === change.itemId ? { ...item, checked: change.checked } : item);
};

/**
 * Name: getShoppingListRequest.
 * Returns: The address and fetch options that send the change to the server.
 * Parameters: change, one change made on this device.
 * Description: Turns a saved change into its API request.
 */
export const getShoppingListRequest = (change: ShoppingListChange): { path: string; options: RequestInit } => {
  const headers = { 'Content-Type': 'application/json' };

  if (change.kind === 'add') {
    return { path: itemsPath, options: { method: 'POST', headers, body: JSON.stringify({ items: change.items }) } };
  }

  const path = `${itemsPath}/${change.itemId}`;

  return change.kind === 'delete'
    ? { path, options: { method: 'DELETE' } }
    : { path, options: { method: 'PATCH', headers, body: JSON.stringify({ checked: change.checked }) } };
};
