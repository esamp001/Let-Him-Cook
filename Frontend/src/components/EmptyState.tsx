import type { CSSProperties } from 'react';
import { culinaryPalette } from '../theme/themeConfig';
import type { EmptyStateProps } from '../types/interfaces/EmptyStateProps';

const styles: Record<string, CSSProperties> = {
  panel: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    padding: '40px 20px 48px',
    backgroundColor: culinaryPalette.surface,
    borderRadius: 16,
    border: `1px solid ${culinaryPalette.border}`
  },
  title: {
    margin: '20px 0 8px',
    fontSize: 18,
    fontWeight: 700,
    color: culinaryPalette.text
  },
  description: {
    maxWidth: 420,
    margin: '0 0 24px',
    fontSize: 16,
    lineHeight: 1.5,
    color: culinaryPalette.textSecondary
  }
};

export const EmptyState = ({
  illustration,
  title,
  description,
  children,
}: EmptyStateProps) => {
  return (
    <div style={styles.panel}>
      {illustration}
      <h2 style={styles.title}>{title}</h2>
      <p style={styles.description}>{description}</p>
      {children}
    </div>
  );
};
