import { useCallback, useEffect, useRef, useState } from 'react';
import { message } from 'antd';
import { useCurrentUser } from './useCurrentUser';
import { readSavedUser } from '../front-end-helpers/saved-user.helpers';
import { applyShoppingListChange, getNewShoppingItems, getShoppingListRequest, getShoppingListStorageKey, readSavedShoppingList, saveShoppingList } from '../front-end-helpers/shopping-list.helpers';
import type { ApiResponse } from '../types/interfaces/ApiResponse';
import type { SavedShoppingList } from '../types/interfaces/SavedShoppingList';
import type { ShoppingItem } from '../types/interfaces/ShoppingItem';
import type { ShoppingListChange } from '../types/shopping-list';

const emptySavedList: SavedShoppingList = { items: [], changes: [] };
// A weak signal can leave a request waiting for minutes.
const requestTimeoutMs = 10_000;
const retryDelayMs = 30_000;
const maxNameLength = 200;
const maxQuantityLength = 120;

// The list lives on the device, so it works without data. Changes are sent when there is a connection (ADR 0032).
export const useShoppingList = () => {
  const { currentUser, refreshCurrentUser } = useCurrentUser();
  const userId = currentUser?.id;
  const [savedList, setSavedList] = useState<SavedShoppingList | null>(null);
  const [hasSyncFailed, setHasSyncFailed] = useState(false);
  const syncingUserId = useRef<string | null>(null);

  // Reads the saved copy first, because another tab may have changed it.
  const updateSavedList = useCallback((getNextList: (previousList: SavedShoppingList) => SavedShoppingList) => {
    // After signing out, a late reply must not save the list again.
    if (!userId || readSavedUser()?.id !== userId) return;

    const nextList = getNextList(readSavedShoppingList(userId) ?? emptySavedList);
    saveShoppingList(userId, nextList);
    setSavedList(nextList);
  }, [userId]);

  const syncShoppingList = useCallback(async () => {
    if (!userId || syncingUserId.current === userId) return;

    syncingUserId.current = userId;

    try {
      do {
        let nextChange = readSavedShoppingList(userId)?.changes[0];

        // Another tab may have signed in a different user, who must not receive these changes.
        while (nextChange && readSavedUser()?.id === userId) {
          const { id: changeId } = nextChange;
          const { path, options } = getShoppingListRequest(nextChange);
          const apiResponse = await fetch(path, { ...options, signal: AbortSignal.timeout(requestTimeoutMs) });

          if (apiResponse.status === 401) {
            await refreshCurrentUser();
            return;
          }

          // 404 means the item was removed on another device, and 400 would fail every time, so both changes are dropped.
          if (!apiResponse.ok && apiResponse.status !== 404 && apiResponse.status !== 400) {
            throw new Error('Unable to update your shopping list.');
          }

          if (apiResponse.status === 400) message.error('One change to your shopping list could not be saved.');

          updateSavedList((previousList) => ({ ...previousList, changes: previousList.changes.filter(({ id }) => id !== changeId) }));
          nextChange = readSavedShoppingList(userId)?.changes[0];
        }

        if (readSavedUser()?.id !== userId) return;

        const apiResponse = await fetch('/api/v1/shopping-list/items', { signal: AbortSignal.timeout(requestTimeoutMs) });

        if (apiResponse.status === 401) {
          await refreshCurrentUser();
          return;
        }

        const response = await apiResponse.json() as ApiResponse<{ items: ShoppingItem[] }>;

        if (!apiResponse.ok || !response.data) {
          throw new Error(response.error?.message ?? 'Unable to load your shopping list.');
        }

        const { items } = response.data;
        // Changes made while the list was loading stay on top of it.
        updateSavedList(({ changes }) => ({ items: changes.reduce(applyShoppingListChange, items), changes }));
      } while (readSavedShoppingList(userId)?.changes.length);

      setHasSyncFailed(false);
    } catch {
      // Nothing is lost: the changes stay on the device, and the page says they are waiting.
      setHasSyncFailed(true);
    } finally {
      if (syncingUserId.current === userId) syncingUserId.current = null;
    }
  }, [refreshCurrentUser, updateSavedList, userId]);

  // Each user has their own list; signing out clears it from the screen.
  useEffect(() => {
    setHasSyncFailed(false);
    setSavedList(userId ? readSavedShoppingList(userId) : null);

    if (!userId) return;

    const syncWhenVisible = () => {
      if (document.visibilityState === 'visible') void syncShoppingList();
    };
    const showChangeFromOtherTab = ({ key }: StorageEvent) => {
      if (key === getShoppingListStorageKey(userId)) setSavedList(readSavedShoppingList(userId));
    };

    void syncShoppingList();
    window.addEventListener('online', syncShoppingList);
    document.addEventListener('visibilitychange', syncWhenVisible);
    window.addEventListener('storage', showChangeFromOtherTab);

    return () => {
      window.removeEventListener('online', syncShoppingList);
      document.removeEventListener('visibilitychange', syncWhenVisible);
      window.removeEventListener('storage', showChangeFromOtherTab);
    };
  }, [syncShoppingList, userId]);

  // The browser does not always notice when a weak signal returns.
  useEffect(() => {
    if (!hasSyncFailed) return;

    const retryTimer = window.setInterval(() => void syncShoppingList(), retryDelayMs);

    return () => window.clearInterval(retryTimer);
  }, [hasSyncFailed, syncShoppingList]);

  const saveChanges = useCallback((newChanges: ShoppingListChange[]) => {
    updateSavedList(({ items, changes }) => ({
      items: newChanges.reduce(applyShoppingListChange, items),
      changes: [...changes, ...newChanges],
    }));
    void syncShoppingList();
  }, [syncShoppingList, updateSavedList]);

  const addShoppingItems = useCallback((items: Pick<ShoppingItem, 'name' | 'quantity'>[]) => {
    const newItems = getNewShoppingItems(savedList?.items ?? [], items.map(({ name, quantity }) => ({
      id: crypto.randomUUID(),
      name: name.trim().slice(0, maxNameLength),
      quantity: quantity.trim().slice(0, maxQuantityLength),
      checked: false,
    })));

    if (newItems.length === 0) {
      message.success('Those items are already on your shopping list.');
      return;
    }

    saveChanges([{ id: crypto.randomUUID(), kind: 'add', items: newItems }]);
    message.success(`Added ${newItems.length} item(s) to your shopping list.`);
  }, [saveChanges, savedList]);

  const toggleShoppingItem = useCallback((itemId: string) => {
    const item = savedList?.items.find(({ id }) => id === itemId);

    if (item) saveChanges([{ id: crypto.randomUUID(), kind: 'check', itemId, checked: !item.checked }]);
  }, [saveChanges, savedList]);

  const deleteShoppingItem = useCallback((itemId: string) => {
    saveChanges([{ id: crypto.randomUUID(), kind: 'delete', itemId }]);
  }, [saveChanges]);

  // Removes only the items shown here, so an item just added on another device stays.
  const clearShoppingList = useCallback(() => {
    saveChanges((savedList?.items ?? []).map(({ id: itemId }) => ({ id: crypto.randomUUID(), kind: 'delete', itemId })));
  }, [saveChanges, savedList]);

  return {
    shoppingList: savedList?.items ?? [],
    waitingChangeCount: hasSyncFailed ? savedList?.changes.length ?? 0 : 0,
    isListUnavailable: hasSyncFailed && !savedList,
    addShoppingItems,
    toggleShoppingItem,
    deleteShoppingItem,
    clearShoppingList,
  };
};
