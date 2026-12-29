import { HeroSection } from '../components/HeroSection';
import { PopularRecipes } from '../components/PopularRecipes';
import { usePopularRecipes } from '../hooks/usePopularRecipes';
import type { DashboardPageProps } from '../types/interfaces/DashboardPageProps';

const DashboardPage = ({
  onSearch,
  onSelectRecipe,
  onViewAllRecipes,
}: DashboardPageProps) => {
  const { recipes, suggestions, isLoading, error, retry } = usePopularRecipes();

  return (
    <div className="dashboard-content">
      <HeroSection
        suggestions={suggestions}
        onSearch={onSearch}
      />
      <PopularRecipes
        recipes={recipes}
        isLoading={isLoading}
        error={error}
        onRetry={retry}
        onSelectRecipe={onSelectRecipe}
        onViewAll={onViewAllRecipes}
      />
    </div>
  );
};

export default DashboardPage;
