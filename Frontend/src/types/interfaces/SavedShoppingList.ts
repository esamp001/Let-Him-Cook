import type { ShoppingListChange } from '../shopping-list';
import type { ShoppingItem } from './ShoppingItem';

export interface SavedShoppingList {
  items: ShoppingItem[];
  // Changes made on this device that the server does not have yet, oldest first.
  changes: ShoppingListChange[];
}
