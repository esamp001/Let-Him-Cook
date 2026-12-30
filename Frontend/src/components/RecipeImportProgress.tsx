import { useEffect, useState, type CSSProperties } from 'react';
import { Button, Steps, Typography } from 'antd';
import { LoadingOutlined } from '@ant-design/icons';
import { formatElapsedTime } from '../front-end-helpers/recipe-import.helpers';
import { culinaryPalette } from '../theme/themeConfig';
import type { RecipeImportProgressProps } from '../types/interfaces/RecipeImportProgressProps';

const styles: Record<string, CSSProperties> = {
  panel: {
    display: 'flex',
    flexDirection: 'column',
    gap: 24,
    padding: 24,
    borderRadius: 16,
    border: `1px solid ${culinaryPalette.border}`,
    background: culinaryPalette.surface
  },
  heading: {
    margin: 0,
    fontSize: 28,
    lineHeight: 1.2,
    letterSpacing: '-0.02em'
  },
  text: {
    margin: '8px 0 0',
    color: culinaryPalette.textSecondary
  },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '8px 16px'
  },
  note: {
    fontSize: 14,
    fontVariantNumeric: 'tabular-nums',
    color: culinaryPalette.textSecondary
  }
};

export const RecipeImportProgress = ({ stage, hasLinkImport, onCancel }: RecipeImportProgressProps) => {
  const [seconds, setSeconds] = useState(0);
  const isReadingLink = stage === 'reading-link';

  useEffect(() => {
    const intervalId = window.setInterval(() => setSeconds((previousSeconds) => previousSeconds + 1), 1_000);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <section style={styles.panel}>
      <div role="status">
        <Typography.Title level={1} style={styles.heading}>{isReadingLink ? 'Getting your recipe' : 'Writing your draft'}</Typography.Title>
        <p style={styles.text}>This can take a minute or two.</p>
      </div>

      <Steps
        orientation="vertical"
        current={hasLinkImport && !isReadingLink ? 1 : 0}
        items={[
          ...(hasLinkImport ? [{ title: 'Get the recipe from TikTok', content: 'Reading the caption, then listening if we need to', icon: isReadingLink ? <LoadingOutlined /> : undefined }] : []),
          { title: 'Write your draft', content: 'Sorting it into ingredients and steps', icon: isReadingLink ? undefined : <LoadingOutlined /> },
        ]}
      />

      <div style={styles.actions}>
        <Button onClick={onCancel}>Cancel</Button>
        <span style={styles.note}>{formatElapsedTime(seconds)}</span>
        {isReadingLink && <span style={styles.note}>Canceling still uses this link import.</span>}
      </div>
    </section>
  );
};
