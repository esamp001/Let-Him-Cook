import type { CSSProperties } from 'react';
import { Typography } from 'antd';
import { getTikTokHandle, isTikTokUrl } from '../front-end-helpers/tiktok.helpers';
import { culinaryPalette } from '../theme/themeConfig';
import type { TikTokPhotoCreditProps } from '../types/interfaces/TikTokPhotoCreditProps';

const creditStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: 13,
  color: culinaryPalette.textMuted
};

export const TikTokPhotoCredit = ({ videoUrl }: TikTokPhotoCreditProps) => {
  if (!isTikTokUrl(videoUrl)) return null;

  const handle = getTikTokHandle(videoUrl);

  return (
    <p style={creditStyle}>
      Photo:{' '}
      <Typography.Link
        href={videoUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        {handle ? `${handle} on TikTok` : 'TikTok video cover'}
      </Typography.Link>
    </p>
  );
};
