import type { ShoppingItem } from './interfaces/ShoppingItem';

export type ShoppingListChange = { id: string } & (
  | { kind: 'add'; items: ShoppingItem[] }
  | { kind: 'check'; itemId: string; checked: boolean }
  | { kind: 'delete'; itemId: string }
);
