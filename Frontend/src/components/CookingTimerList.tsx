import type { CSSProperties } from 'react';
import { CloseOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { formatCountdown } from '../front-end-helpers/cooking-step.helpers';
import { culinaryPalette } from '../theme/themeConfig';
import type { CookingTimerListProps } from '../types/interfaces/CookingTimerListProps';

const styles: Record<string, CSSProperties> = {
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8
  },
  timer: {
    display: 'flex',
    flex: 'none',
    alignItems: 'center',
    gap: 8,
    minHeight: 52,
    padding: '4px 4px 4px 16px',
    borderRadius: 26,
    color: culinaryPalette.surface,
    background: culinaryPalette.primary
  },
  finishedTimer: {
    color: culinaryPalette.alertText,
    background: culinaryPalette.alertBackground
  },
  name: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    fontWeight: 600,
    lineHeight: 1.3,
    overflowWrap: 'anywhere'
  },
  time: {
    fontSize: 20,
    fontWeight: 700,
    fontVariantNumeric: 'tabular-nums'
  },
  button: {
    flex: 'none',
    color: 'inherit'
  },
  toggleButton: {
    flex: 'none',
    padding: '0 8px',
    color: 'inherit'
  }
};

export const CookingTimerList = ({ timers, onToggle, onRemove }: CookingTimerListProps) => {
  return (
    <div style={styles.list}>
      {timers.map(({ id, name, endsAt, secondsLeft }) => (
        <div
          key={id}
          style={{ ...styles.timer, ...(secondsLeft === 0 ? styles.finishedTimer : {}) }}
        >
          {secondsLeft === 0 ? (
            <span
              role="alert"
              style={styles.name}
            >
              {name}: time is up
            </span>
          ) : (
            <>
              <span style={styles.name}>{name}</span>
              <span style={styles.time}>{formatCountdown(secondsLeft)}</span>
              <Button
                type="text"
                aria-label={`${endsAt === null ? 'Resume' : 'Pause'} the timer for ${name}`}
                onClick={() => onToggle(id)}
                style={styles.toggleButton}
              >
                {endsAt === null ? 'Resume' : 'Pause'}
              </Button>
            </>
          )}
          <Button
            type="text"
            shape="circle"
            icon={<CloseOutlined />}
            aria-label={`Remove the timer for ${name}`}
            onClick={() => onRemove(id)}
            style={styles.button}
          />
        </div>
      ))}
    </div>
  );
};
