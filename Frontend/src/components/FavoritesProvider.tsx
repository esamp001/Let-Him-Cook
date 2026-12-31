import { useCallback, useEffect, useMemo, useState } from 'react';
import { message } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { FavoritesContext } from '../context/FavoritesContext';
import { buildLoginPath } from '../front-end-helpers/auth-redirect.helpers';
import { getCanonicalRecipeKey, isSameRecipeId } from '../front-end-helpers/favorites.helpers';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { useIsOnline } from '../hooks/useIsOnline';
import type { ApiResponse } from '../types/interfaces/ApiResponse';
import type { ProviderProps } from '../types/interfaces/ProviderProps';
import type { Recipe } from '../types/interfaces/Recipe';
import type { SavedRecipe } from '../types/interfaces/SavedRecipe';

export const FavoritesProvider = ({ children }: ProviderProps) => {
  const { currentUser } = useCurrentUser();
  const isOnline = useIsOnline();
  const navigate = useNavigate();
  const location = useLocation();
  const [favorites, setFavorites] = useState<SavedRecipe[]>([]);
  const [saveCounts, setSaveCounts] = useState<Record<string, number>>({});
  const userId = currentUser?.id;

  // Save counts are public, so guests see them too.
  useEffect(() => {
    const loadSaveCounts = async () => {
      try {
        const apiResponse = await fetch('/api/v1/recipes/save-counts');
        const response = await apiResponse.json() as ApiResponse<{ saveCounts: Record<string, number> }>;

        if (!apiResponse.ok || !response.data) {
          throw new Error(response.error?.message ?? 'Unable to load save counts.');
        }

        setSaveCounts(response.data.saveCounts);
      } catch {
        // Counts are extra detail; without them the hearts still work, so no error is shown.
        setSaveCounts({});
      }
    };

    void loadSaveCounts();
  }, []);

  // Reload favorites whenever a different user signs in, and clear them on sign-out.
  useEffect(() => {
    if (!userId) {
      setFavorites([]);
      return;
    }

    // They load once there is a connection.
    if (!isOnline) return;

    const loadFavorites = async () => {
      try {
        const apiResponse = await fetch('/api/v1/favorites');
        const response = await apiResponse.json() as ApiResponse<{ favorites: SavedRecipe[] }>;

        if (!apiResponse.ok || !response.data) {
          throw new Error(response.error?.message ?? 'Unable to load your saved recipes.');
        }

        setFavorites(response.data.favorites);
      } catch (error) {
        message.error(error instanceof Error ? error.message : 'Unable to load your saved recipes.');
      }
    };

    void loadFavorites();
  }, [isOnline, userId]);

  const isFavorite = useCallback((recipeId: string) => favorites.some((favorite) => isSameRecipeId(favorite.recipeKey, recipeId)), [favorites]);

  const getSaveCount = useCallback((recipeId: string) => saveCounts[getCanonicalRecipeKey(recipeId)] ?? 0, [saveCounts]);

  const toggleFavorite = useCallback(async (recipe: Recipe) => {
    if (!userId) {
      message.info('Sign in to save recipes you love.');
      navigate(buildLoginPath(`${location.pathname}${location.search}`));
      return;
    }

    const savedFavorite = favorites.find((favorite) => isSameRecipeId(favorite.recipeKey, recipe.id));

    try {
      const apiResponse = savedFavorite
        ? await fetch(`/api/v1/favorites/${encodeURIComponent(savedFavorite.recipeKey)}`, { method: 'DELETE' })
        : await fetch('/api/v1/favorites', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recipe }),
        });
      const response = await apiResponse.json() as ApiResponse<{ recipeKey: string; saved: boolean; saveCount: number }>;

      if (!apiResponse.ok || !response.data) {
        throw new Error(response.error?.message ?? 'Unable to update your saved recipes.');
      }

      const { saveCount } = response.data;

      setSaveCounts((previousSaveCounts) => ({ ...previousSaveCounts, [getCanonicalRecipeKey(recipe.id)]: saveCount }));
      setFavorites((previousFavorites) => savedFavorite
        ? previousFavorites.filter((favorite) => favorite.recipeKey !== savedFavorite.recipeKey)
        : [{ recipeKey: recipe.id, recipe, savedAt: new Date().toISOString() }, ...previousFavorites]);
      message.success(savedFavorite ? 'Removed from your saved recipes.' : 'Saved. Find it in the Saved tab on Recipes.');
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Unable to update your saved recipes.');
    }
  }, [favorites, location.pathname, location.search, navigate, userId]);

  const contextValue = useMemo(() => ({ favorites, getSaveCount, isFavorite, toggleFavorite }), [favorites, getSaveCount, isFavorite, toggleFavorite]);

  return (
    <FavoritesContext.Provider value={contextValue}>
      {children}
    </FavoritesContext.Provider>
  );
};
