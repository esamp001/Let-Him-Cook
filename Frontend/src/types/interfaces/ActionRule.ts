import type { CookingAction, Cookware } from '../cooking';

export interface ActionRule {
  pattern: RegExp;
  // Null for words such as "cook", where the cookware decides.
  action: CookingAction | null;
  // Null when the food stays in the cookware that is already in use.
  cookware: Cookware | null;
  // True for words such as "put", which only count when food follows.
  needsFood?: boolean;
  // True when the cookware is heated before any food goes in.
  isPreheating?: boolean;
}
