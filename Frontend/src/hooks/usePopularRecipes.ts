import { useEffect, useState } from 'react';
import { toBrowseUiRecipe } from '../front-end-helpers/recipe-browse.helpers';
import type { ApiResponse } from '../types/interfaces/ApiResponse';
import type { BrowseRecipe } from '../types/interfaces/BrowseRecipe';
import type { Recipe } from '../types/interfaces/Recipe';

export const usePopularRecipes = () => {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const abortController = new AbortController();

    const loadPopularRecipes = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const apiResponse = await fetch('/api/v1/recipes/popular', { signal: abortController.signal });
        const response = await apiResponse.json() as ApiResponse<{ recipes: BrowseRecipe[]; suggestions: string[] }>;

        if (!apiResponse.ok || !response.data) {
          throw new Error(response.error?.message ?? 'Unable to load popular recipes.');
        }

        setRecipes(response.data.recipes.map(toBrowseUiRecipe));
        setSuggestions(response.data.suggestions);
      } catch (requestError) {
        if (abortController.signal.aborted) return;
        setError(requestError instanceof Error ? requestError.message : 'Unable to load popular recipes.');
      } finally {
        if (!abortController.signal.aborted) setIsLoading(false);
      }
    };

    void loadPopularRecipes();
    return () => abortController.abort();
  }, [retryKey]);

  const retry = () => setRetryKey((previousKey) => previousKey + 1);

  return { recipes, suggestions, isLoading, error, retry };
};
