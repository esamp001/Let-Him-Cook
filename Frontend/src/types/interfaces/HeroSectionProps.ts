import type { CuisinePreference } from '../ai';

export interface HeroSectionProps {
  suggestions: string[];
  onSearch: (ingredients: string, cuisinePreference: CuisinePreference) => void;
}
