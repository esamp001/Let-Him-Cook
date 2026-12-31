import type { CSSProperties } from 'react';
import { PlayCircleOutlined, TeamOutlined } from '@ant-design/icons';
import { Tag } from 'antd';
import { hasVideoTutorial } from '../front-end-helpers/recipe-video.helpers';
import { culinaryPalette } from '../theme/themeConfig';
import type { RecipeTagsProps } from '../types/interfaces/RecipeTagsProps';

const styles: Record<string, CSSProperties> = {
  row: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8
  },
  tag: {
    margin: 0,
    border: 0,
    borderRadius: 999,
    padding: '1px 10px',
    fontSize: 13,
    color: culinaryPalette.textSecondary,
    background: culinaryPalette.surfaceMuted
  },
  communityTag: {
    fontWeight: 600,
    color: culinaryPalette.primary,
    background: culinaryPalette.successBackground
  }
};

export const RecipeTags = ({ recipe }: RecipeTagsProps) => {
  const isCommunity = recipe.source === 'community';
  const isAiSuggestion = recipe.source === 'ai-generated';
  const hasVideo = hasVideoTutorial(recipe);

  if (!isCommunity && !isAiSuggestion && !hasVideo) return null;

  return (
    <div style={styles.row}>
      {isCommunity && (
        <Tag
          icon={<TeamOutlined />}
          style={{ ...styles.tag, ...styles.communityTag }}
        >
          Community
        </Tag>
      )}
      {isAiSuggestion && <Tag style={styles.tag}>AI suggestion</Tag>}
      {hasVideo && (
        <Tag
          icon={<PlayCircleOutlined />}
          style={styles.tag}
        >
          Video
        </Tag>
      )}
    </div>
  );
};
