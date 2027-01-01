import { useEffect, useState, type CSSProperties } from 'react';
import { CaretRightOutlined, CloseOutlined, DeleteOutlined, PauseOutlined, UndoOutlined } from '@ant-design/icons';
import { App, Button, Drawer, Grid, Popconfirm } from 'antd';
import { formatVideoTime, getVideoPlatformName } from '../front-end-helpers/step-time.helpers';
import { useStepVideoPlayer } from '../hooks/useStepVideoPlayer';
import { culinaryPalette } from '../theme/themeConfig';
import { videoPlayerStates } from '../types/step-video';
import type { StepTimeEditorProps } from '../types/interfaces/StepTimeEditorProps';

const styles: Record<string, CSSProperties> = {
  drawerBody: {
    padding: 0,
    background: culinaryPalette.pageBackground
  },
  screen: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    minHeight: '100%',
    boxSizing: 'border-box',
    padding: 'max(16px, env(safe-area-inset-top)) max(clamp(16px, 4vw, 56px), env(safe-area-inset-right)) 0 max(clamp(16px, 4vw, 56px), env(safe-area-inset-left))'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 12
  },
  closeButton: {
    flex: 'none',
    background: culinaryPalette.surfaceMuted
  },
  heading: {
    minWidth: 0
  },
  title: {
    margin: 0,
    fontSize: 16,
    fontWeight: 700,
    lineHeight: 1.3,
    color: culinaryPalette.text
  },
  subtitle: {
    margin: 0,
    fontSize: 14,
    lineHeight: 1.4,
    overflowWrap: 'anywhere',
    color: culinaryPalette.textSecondary
  },
  body: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    gap: 16
  },
  wideBody: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 'clamp(16px, 4vw, 56px)'
  },
  marker: {
    display: 'flex',
    flexDirection: 'column',
    flex: '1 1 0',
    minWidth: 0,
    gap: 12
  },
  // The video stays in view while the steps scroll beside it.
  wideMarker: {
    position: 'sticky',
    top: 16
  },
  video: {
    width: '100%',
    minHeight: 200,
    maxHeight: 'max(200px, calc(100dvh - 250px))',
    aspectRatio: '16 / 9',
    borderRadius: 16,
    overflow: 'hidden',
    background: culinaryPalette.primary
  },
  // A tall video leaves room for the buttons below it, and on a phone for the first steps too.
  tallVideo: {
    alignSelf: 'center',
    width: 'auto',
    maxWidth: '100%',
    height: 'clamp(240px, 42dvh, 620px)',
    maxHeight: 'none',
    aspectRatio: '9 / 16'
  },
  wideTallVideo: {
    height: 'clamp(240px, calc(100dvh - 250px), 620px)'
  },
  failure: {
    margin: 0,
    fontSize: 15,
    fontWeight: 600,
    color: culinaryPalette.text
  },
  controls: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8
  },
  time: {
    marginLeft: 'auto',
    fontSize: 20,
    fontWeight: 700,
    fontVariantNumeric: 'tabular-nums',
    color: culinaryPalette.text
  },
  markButton: {
    width: '100%',
    height: 56,
    fontSize: 16
  },
  steps: {
    display: 'flex',
    flexDirection: 'column',
    flex: '1 1 0',
    gap: 8,
    minWidth: 0,
    margin: 0,
    padding: 0,
    listStyle: 'none'
  },
  step: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    borderRadius: 12,
    border: `1px solid ${culinaryPalette.border}`,
    background: culinaryPalette.surface
  },
  selectedStep: {
    border: `1px solid ${culinaryPalette.primary}`,
    background: culinaryPalette.successBackground
  },
  stepButton: {
    flex: 1,
    justifyContent: 'flex-start',
    gap: 12,
    minWidth: 0,
    height: 'auto',
    minHeight: 48,
    padding: '10px 12px',
    textAlign: 'left',
    whiteSpace: 'normal'
  },
  stepText: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    fontWeight: 400,
    lineHeight: 1.5,
    overflowWrap: 'anywhere'
  },
  stepTime: {
    flex: 'none',
    fontSize: 14,
    fontWeight: 700,
    textAlign: 'right',
    fontVariantNumeric: 'tabular-nums'
  },
  suggestedLabel: {
    display: 'block',
    fontSize: 13,
    fontWeight: 400,
    color: culinaryPalette.textSecondary
  },
  noTime: {
    fontWeight: 400,
    color: culinaryPalette.textSecondary
  },
  clearButton: {
    flex: 'none',
    marginRight: 4
  },
  footer: {
    position: 'sticky',
    bottom: 0,
    zIndex: 1,
    padding: '12px 0 max(16px, env(safe-area-inset-bottom))',
    background: culinaryPalette.pageBackground
  }
};

export const StepTimeEditor = ({ video, title, steps, initialTimes, areSuggested = false, onSave, onClose }: StepTimeEditorProps) => {
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const isWide = Boolean(screens.md);
  const { containerRef, player, hasFailed, needsPress } = useStepVideoPlayer(video);
  const platformName = getVideoPlatformName(video.platform);
  const [startTimes, setStartTimes] = useState(initialTimes);
  // A suggestion loses its label when someone plays or changes it.
  const [uncheckedSteps, setUncheckedSteps] = useState(() => initialTimes.map((time) => areSuggested && time !== null));
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasChanges, setHasChanges] = useState(areSuggested);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!player) return;

    const interval = window.setInterval(() => {
      setCurrentTime(player.getCurrentTime());
      setIsPlaying(player.getPlayerState() === videoPlayerStates.playing);
    }, 200);

    return () => window.clearInterval(interval);
  }, [player]);

  const markAsChecked = (stepIndex: number) => {
    setUncheckedSteps((previousSteps) => previousSteps.map((isUnchecked, index) => isUnchecked && index !== stepIndex));
  };

  const changeStartTime = (stepIndex: number, startSeconds: number | null) => {
    setStartTimes((previousTimes) => previousTimes.map((time, index) => (index === stepIndex ? startSeconds : time)));
    markAsChecked(stepIndex);
    setHasChanges(true);
  };

  const handleMark = () => {
    if (!player) return;

    changeStartTime(selectedIndex, Math.round(player.getCurrentTime() * 10) / 10);
    setSelectedIndex(Math.min(selectedIndex + 1, steps.length - 1));
  };

  // A marked step plays from its time, so it can be checked.
  const handleSelect = (stepIndex: number) => {
    const startSeconds = startTimes[stepIndex];
    setSelectedIndex(stepIndex);
    if (!player || startSeconds === null) return;

    player.seekTo(startSeconds, true);
    player.playVideo();
    markAsChecked(stepIndex);
  };

  const handleSave = async () => {
    setIsSaving(true);

    try {
      await onSave(startTimes);
      onClose();
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Unable to save the step times.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Drawer
      open
      placement="bottom"
      size="100%"
      closable={false}
      keyboard={false}
      aria-label={`Mark video steps for ${title}`}
      styles={{ body: styles.drawerBody }}
    >
      <div style={styles.screen}>
        <div style={styles.header}>
          <Popconfirm
            title="Leave without saving?"
            okText="Leave"
            cancelText="Keep marking"
            placement="bottomLeft"
            disabled={!hasChanges}
            onConfirm={onClose}
          >
            <Button
              type="text"
              shape="circle"
              icon={<CloseOutlined />}
              aria-label="Close"
              onClick={hasChanges ? undefined : onClose}
              style={styles.closeButton}
            />
          </Popconfirm>
          <div style={styles.heading}>
            <h1 style={styles.title}>{areSuggested ? 'Check step times' : 'Mark video steps'}</h1>
            <p style={styles.subtitle}>{areSuggested ? 'Press each step to play its part. Fix any time that is off.' : title}</p>
          </div>
        </div>

        <div style={{ ...styles.body, ...(isWide ? styles.wideBody : {}) }}>
          <div style={{ ...styles.marker, ...(isWide ? styles.wideMarker : { flex: 'none' }) }}>
            <div
              ref={containerRef}
              style={{ ...styles.video, ...(video.platform === 'tiktok' ? { ...styles.tallVideo, ...(isWide ? styles.wideTallVideo : {}) } : {}) }}
            />
            {hasFailed && (
              <p
                role="status"
                style={styles.failure}
              >
                {platformName} isn't playing this video here right now.
              </p>
            )}
            {needsPress && (
              <p
                role="status"
                style={styles.failure}
              >
                Press the video to play it.
              </p>
            )}
            <div style={styles.controls}>
              <Button
                icon={isPlaying ? <PauseOutlined /> : <CaretRightOutlined />}
                disabled={!player}
                onClick={() => (isPlaying ? player?.pauseVideo() : player?.playVideo())}
              >
                {isPlaying ? 'Pause' : 'Play'}
              </Button>
              <Button
                icon={<UndoOutlined />}
                disabled={!player}
                onClick={() => player?.seekTo(Math.max(0, player.getCurrentTime() - 5), true)}
              >
                Back 5 seconds
              </Button>
              <span style={styles.time}>{formatVideoTime(currentTime)}</span>
            </div>
            <Button
              type="primary"
              disabled={!player}
              onClick={handleMark}
              style={styles.markButton}
            >
              Step {selectedIndex + 1} starts here
            </Button>
          </div>

          <ol style={styles.steps}>
            {steps.map((step, index) => {
              const startSeconds = startTimes[index];

              return (
                <li
                  key={index}
                  style={{ ...styles.step, ...(index === selectedIndex ? styles.selectedStep : {}) }}
                >
                  <Button
                    type="text"
                    aria-pressed={index === selectedIndex}
                    onClick={() => handleSelect(index)}
                    style={styles.stepButton}
                  >
                    <strong>{index + 1}.</strong>
                    <span style={styles.stepText}>{step}</span>
                    <span style={{ ...styles.stepTime, ...(startSeconds === null ? styles.noTime : {}) }}>
                      {startSeconds === null ? 'No time' : formatVideoTime(startSeconds)}
                      {uncheckedSteps[index] && <span style={styles.suggestedLabel}>Suggested</span>}
                    </span>
                  </Button>
                  {startSeconds !== null && (
                    <Button
                      type="text"
                      shape="circle"
                      icon={<DeleteOutlined />}
                      aria-label={`Clear the time of step ${index + 1}`}
                      onClick={() => changeStartTime(index, null)}
                      style={styles.clearButton}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        <div style={styles.footer}>
          <Button
            type="primary"
            disabled={!hasChanges}
            loading={isSaving}
            onClick={() => void handleSave()}
            style={styles.markButton}
          >
            Save
          </Button>
        </div>
      </div>
    </Drawer>
  );
};
