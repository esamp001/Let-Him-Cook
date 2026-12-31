import type { AuthUser } from '../types/interfaces/AuthUser';

const savedUserKey = 'signed-in-user';

/**
 * Name: readSavedUser.
 * Returns: The user who was last signed in on this device, or null.
 * Parameters: none.
 * Description: Lets the app know whose shopping list to open without data. The server still checks every request.
 */
export const readSavedUser = (): AuthUser | null => {
  try {
    return JSON.parse(localStorage.getItem(savedUserKey) ?? 'null') as AuthUser | null;
  } catch {
    return null;
  }
};

/**
 * Name: saveUser.
 * Returns: Nothing.
 * Parameters: user, the signed-in user, or null when nobody is signed in.
 * Description: Remembers or forgets the user on this device.
 */
export const saveUser = (user: AuthUser | null): void => {
  if (user) {
    localStorage.setItem(savedUserKey, JSON.stringify(user));
  } else {
    localStorage.removeItem(savedUserKey);
  }
};
