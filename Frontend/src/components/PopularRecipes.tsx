import type { CSSProperties } from 'react';
import { ArrowRightOutlined } from '@ant-design/icons';
import { Button, Col, Row, Skeleton } from 'antd';
import { RecipeCard } from './RecipeCard';
import type { PopularRecipesProps } from '../types/interfaces/PopularRecipesProps';
import { culinaryPalette } from '../theme/themeConfig';

const popularRecipeCount = 4;
// Four, two, or one per row, so the fourth card is never left alone.
const cardColumns = { xs: 24, sm: 12, xl: 6 } as const;

const styles: Record<string, CSSProperties> = {
  section: {
    padding: '40px 0 64px'
  },
  container: {
    maxWidth: 1200,
    margin: '0 auto',
    padding: '0 24px'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24
  },
  title: {
    fontSize: 22,
    fontWeight: 700,
    color: culinaryPalette.text,
    margin: 0
  },
  viewAllButton: {
    paddingInline: 0,
    fontWeight: 600
  },
  skeletonCard: {
    padding: 16,
    backgroundColor: culinaryPalette.surface,
    border: `1px solid ${culinaryPalette.borderSubtle}`,
    borderRadius: 16
  },
  skeletonImageRoot: {
    display: 'block',
    width: '100%'
  },
  skeletonImage: {
    width: '100%',
    height: 180,
    marginBottom: 16
  },
  messagePanel: {
    textAlign: 'center',
    padding: '60px 20px',
    backgroundColor: culinaryPalette.surface,
    borderRadius: 16,
    border: `1px solid ${culinaryPalette.border}`
  },
  messageText: {
    fontSize: 16,
    color: culinaryPalette.textSecondary,
    marginBottom: 16
  }
};

export const PopularRecipes = ({
  recipes,
  isLoading,
  error,
  onRetry,
  onSelectRecipe,
  onViewAll,
}: PopularRecipesProps) => {
  return (
    <section style={styles.section}>
      <div style={styles.container}>
        <div style={styles.header}>
          <h2 style={styles.title}>Popular recipes</h2>
          <Button
            type="link"
            onClick={onViewAll}
            style={styles.viewAllButton}
          >
            View all <ArrowRightOutlined />
          </Button>
        </div>

        {error ? (
          <div style={styles.messagePanel}>
            <p style={styles.messageText}>{error}</p>
            <Button onClick={onRetry}>Try again</Button>
          </div>
        ) : isLoading ? (
          <Row
            gutter={[24, 24]}
            aria-label="Loading popular recipes"
            aria-busy="true"
          >
            {Array.from({ length: popularRecipeCount }, (_, index) => (
              <Col
                key={index}
                {...cardColumns}
              >
                <div style={styles.skeletonCard}>
                  <Skeleton.Image
                    active
                    styles={{ root: styles.skeletonImageRoot }}
                    style={styles.skeletonImage}
                  />
                  <Skeleton
                    active
                    title={{ width: '70%' }}
                    paragraph={{ rows: 1 }}
                  />
                </div>
              </Col>
            ))}
          </Row>
        ) : recipes.length > 0 ? (
          <Row gutter={[24, 24]}>
            {recipes.map((recipe) => (
              <Col
                key={recipe.id}
                {...cardColumns}
              >
                <RecipeCard
                  recipe={recipe}
                  onSelect={onSelectRecipe}
                />
              </Col>
            ))}
          </Row>
        ) : (
          <div style={styles.messagePanel}>
            <p style={styles.messageText}>No recipes are available yet. Search with your ingredients to get started.</p>
          </div>
        )}
      </div>
    </section>
  );
};
