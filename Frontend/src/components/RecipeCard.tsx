import type { CSSProperties, MouseEvent } from 'react';
import { Card, Tag } from 'antd';
import { ClockCircleOutlined, HeartOutlined, HeartFilled, FireOutlined } from '@ant-design/icons';
import { formatSaveCount } from '../front-end-helpers/favorites.helpers';
import { useFavorites } from '../hooks/useFavorites';
import type { RecipeCardProps } from '../types/interfaces/RecipeCardProps';
import { culinaryPalette } from '../theme/themeConfig';
import './RecipeCard.css';

const saveCountButtonStyle: CSSProperties = {
  width: 'auto',
  padding: '0 12px 0 10px',
  gap: 6,
  borderRadius: 999
};

const saveCountStyle: CSSProperties = {
  color: culinaryPalette.surface,
  fontSize: 13,
  fontWeight: 600
};

export const RecipeCard = ({ recipe, onSelect }: RecipeCardProps) => {
  const { getSaveCount, isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(recipe.id);
  const saveCount = getSaveCount(recipe.id);
  const saveLabel = favorite ? 'Remove from saved recipes' : 'Save recipe';

  const handleToggleFavorite = (event: MouseEvent) => {
    event.stopPropagation();
    void toggleFavorite(recipe);
  };

  return (
    <Card
      hoverable
      className="recipe-card"
      onClick={() => onSelect?.(recipe)}
      cover={
        <div className="recipe-card-cover">
          {recipe.imageUrl ? (
            <img alt={recipe.title} src={recipe.imageUrl} className="recipe-card-image" loading="lazy" />
          ) : (
            <div className="recipe-card-image" style={{ display: 'grid', placeItems: 'center', background: '#E8EEE9', color: '#52675C' }}>No photo available</div>
          )}
          <button
            type="button"
            className="favorite-button"
            onClick={handleToggleFavorite}
            aria-label={saveCount > 0 ? `${saveLabel}, ${saveCount} ${saveCount === 1 ? 'save' : 'saves'}` : saveLabel}
            aria-pressed={favorite}
            style={saveCount > 0 ? saveCountButtonStyle : undefined}
          >
            {favorite ? (
              <HeartFilled style={{ color: culinaryPalette.accentOnPhoto }} />
            ) : (
              <HeartOutlined style={{ color: culinaryPalette.surface }} />
            )}
            {saveCount > 0 && <span style={saveCountStyle}>{formatSaveCount(saveCount)}</span>}
          </button>
        </div>
      }
    >
      <div className="recipe-card-content">
        {recipe.source && <Tag style={{ marginBottom: 8 }}>{recipe.source === 'themealdb' ? 'TheMealDB' : recipe.source === 'community' ? 'Community recipe' : 'AI suggestion'}</Tag>}
        <h3 className="recipe-card-title">{recipe.title}</h3>
        <div className="recipe-card-meta">
          <span className="meta-item">
            <ClockCircleOutlined className="meta-icon" />
            {recipe.cookingTimeMinutes ? `${recipe.cookingTimeMinutes} min` : 'Time not listed'}
          </span>
          <span className="meta-item">
            <FireOutlined className="meta-icon" />
            {recipe.difficulty ?? 'Difficulty not listed'}
          </span>
        </div>
      </div>
    </Card>
  );
};
