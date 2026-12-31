import { useCallback, useEffect, useMemo, useState } from 'react';
import { CurrentUserContext } from '../context/CurrentUserContext';
import { readSavedUser, saveUser } from '../front-end-helpers/saved-user.helpers';
import { readSavedShoppingList, removeSavedShoppingList } from '../front-end-helpers/shopping-list.helpers';
import type { ApiResponse } from '../types/interfaces/ApiResponse';
import type { AuthUser } from '../types/interfaces/AuthUser';
import type { ProviderProps } from '../types/interfaces/ProviderProps';

// With a weak signal, the saved user opens instead of a long wait.
const requestTimeoutMs = 8_000;

export const CurrentUserProvider = ({ children }: ProviderProps) => {
  const [currentUser, setShownUser] = useState<AuthUser | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);

  const setCurrentUser = useCallback((user: AuthUser | null) => {
    const savedUser = readSavedUser();

    // Changes that were never sent stay until the same user signs in again.
    if (savedUser && savedUser.id !== user?.id && !readSavedShoppingList(savedUser.id)?.changes.length) {
      removeSavedShoppingList(savedUser.id);
    }

    saveUser(user);
    setShownUser(user);
  }, []);

  const refreshCurrentUser = useCallback(async () => {
    try {
      const apiResponse = await fetch('/api/v1/auth/me', { signal: AbortSignal.timeout(requestTimeoutMs) });

      // A 401 simply means nobody is signed in, so it is not treated as an error.
      if (apiResponse.status === 401) {
        setCurrentUser(null);
        return;
      }

      const response = await apiResponse.json() as ApiResponse<{ user: AuthUser }>;

      if (!apiResponse.ok || !response.data) {
        throw new Error(response.error?.message ?? 'Unable to check who is signed in.');
      }

      setCurrentUser(response.data.user);
    } catch {
      // Without a connection, the last user stays signed in on this device. The server still checks every request.
      setShownUser(readSavedUser());
    } finally {
      setIsLoadingUser(false);
    }
  }, [setCurrentUser]);

  useEffect(() => {
    void refreshCurrentUser();
  }, [refreshCurrentUser]);

  const forgetCurrentUser = useCallback(() => {
    const savedUser = readSavedUser();

    setCurrentUser(null);
    if (savedUser) removeSavedShoppingList(savedUser.id);
  }, [setCurrentUser]);

  const signOut = useCallback(async () => {
    const apiResponse = await fetch('/api/v1/auth/sign-out', { method: 'POST' });

    if (!apiResponse.ok) {
      throw new Error('Unable to sign out.');
    }

    forgetCurrentUser();
  }, [forgetCurrentUser]);

  const signOutAllDevices = useCallback(async () => {
    const apiResponse = await fetch('/api/v1/auth/sign-out-all', { method: 'POST' });

    if (!apiResponse.ok) {
      throw new Error('Unable to sign out of all devices.');
    }

    forgetCurrentUser();
  }, [forgetCurrentUser]);

  const contextValue = useMemo(
    () => ({ currentUser, isLoadingUser, setCurrentUser, refreshCurrentUser, signOut, signOutAllDevices }),
    [currentUser, isLoadingUser, setCurrentUser, refreshCurrentUser, signOut, signOutAllDevices],
  );

  return (
    <CurrentUserContext.Provider value={contextValue}>
      {children}
    </CurrentUserContext.Provider>
  );
};
