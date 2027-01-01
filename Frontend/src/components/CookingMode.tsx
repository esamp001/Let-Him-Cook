import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ClockCircleOutlined, CloseOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { Button, Drawer, Grid, Modal } from 'antd';
import { getVideoPlatformName } from '../front-end-helpers/step-time.helpers';
import { useElementHeight } from '../hooks/useElementHeight';
import { useWakeLock } from '../hooks/useWakeLock';
import { culinaryPalette } from '../theme/themeConfig';
import type { CookingModeProps } from '../types/interfaces/CookingModeProps';
import { CookingSceneIllustration } from './CookingSceneIllustration';
import { CookingTimerList } from './CookingTimerList';
import { StepClipPlayer } from './StepClipPlayer';
import { TikTokPlayer } from './TikTokPlayer';
import { YouTubePlayer } from './YouTubePlayer';

// YouTube does not allow a smaller player. On a wide screen, the clip's buttons must fit too.
const minClipHeight = 200;
const clipControlsHeight = 56;
// A tall TikTok leaves room for the step's text on a phone.
const maxTallClipHeight = { narrow: 360, wide: 620 } as const;

const styles: Record<string, CSSProperties> = {
  drawerBody: {
    padding: 0,
    background: culinaryPalette.pageBackground
  },
  screen: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    height: '100%',
    boxSizing: 'border-box',
    padding: 'max(16px, env(safe-area-inset-top)) max(clamp(16px, 4vw, 56px), env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(clamp(16px, 4vw, 56px), env(safe-area-inset-left))'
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
    flex: 1,
    minWidth: 0
  },
  title: {
    margin: 0,
    fontSize: 16,
    fontWeight: 700,
    lineHeight: 1.3,
    color: culinaryPalette.text,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  position: {
    margin: 0,
    fontSize: 14,
    lineHeight: 1.4,
    color: culinaryPalette.textSecondary
  },
  progress: {
    display: 'flex',
    flex: 'none'
  },
  progressPart: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    background: culinaryPalette.warmBorder
  },
  progressDone: {
    background: culinaryPalette.primary
  },
  body: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0,
    gap: 12
  },
  wideBody: {
    flexDirection: 'row',
    gap: 'clamp(16px, 4vw, 56px)'
  },
  drawing: {
    flex: 'none',
    height: 'clamp(110px, 30dvh, 280px)'
  },
  smallDrawing: {
    height: 'clamp(72px, calc(38dvh - 140px), 200px)'
  },
  wideDrawing: {
    flex: '1 1 0',
    height: 'auto',
    minHeight: 0
  },
  column: {
    display: 'flex',
    flexDirection: 'column',
    flex: '1 1 0',
    minWidth: 0,
    minHeight: 0,
    gap: 12
  },
  // Holds the drawing and the text on a phone, and only the drawing on a wide screen.
  stage: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    flex: '1 1 0',
    minHeight: 0,
    gap: 12
  },
  wideStage: {
    gap: 0
  },
  clipStart: {
    flex: 'none',
    marginTop: 8,
    textAlign: 'center'
  },
  clipFailure: {
    margin: '8px 0 0',
    fontSize: 14,
    fontWeight: 600,
    textAlign: 'center',
    color: culinaryPalette.text
  },
  instructions: {
    flex: '1 1 0',
    minHeight: 0,
    overflowY: 'auto'
  },
  // Keeps the text in the middle when it is short, and its first line reachable when it is long.
  wideInstructions: {
    display: 'flex'
  },
  announcement: {
    display: 'flex',
    width: '100%'
  },
  announcementBelowClip: {
    marginTop: 12
  },
  step: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 10,
    width: '100%'
  },
  wideStep: {
    margin: 'auto 0'
  },
  label: {
    margin: 0,
    fontSize: 16,
    fontWeight: 700,
    color: culinaryPalette.success
  },
  ingredients: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
    margin: 0,
    padding: 0,
    listStyle: 'none'
  },
  ingredient: {
    padding: '6px 14px',
    borderRadius: 18,
    fontSize: 15,
    lineHeight: 1.4,
    overflowWrap: 'anywhere',
    color: culinaryPalette.primary,
    background: culinaryPalette.successBackground
  },
  stepText: {
    margin: 0,
    fontSize: 25,
    fontWeight: 700,
    lineHeight: 1.3,
    letterSpacing: '-0.01em',
    overflowWrap: 'anywhere',
    color: culinaryPalette.text
  },
  wideStepText: {
    fontSize: 'clamp(26px, 3.2vw, 42px)'
  },
  videoButton: {
    paddingInline: 0
  },
  startButtons: {
    display: 'flex',
    flex: 'none',
    gap: 8
  },
  startButton: {
    flex: '1 1 0',
    minWidth: 0,
    height: 48,
    padding: '0 8px'
  },
  // Three timers must not push the step off a small screen.
  timers: {
    flex: 'none',
    maxHeight: 'max(120px, 25dvh)',
    overflowY: 'auto'
  },
  timerNote: {
    margin: '4px 0 0',
    fontSize: 13,
    textAlign: 'center',
    color: culinaryPalette.textSecondary
  },
  navigation: {
    display: 'flex',
    flex: 'none',
    gap: 12
  },
  backButton: {
    flex: '1 1 0',
    height: 56,
    fontSize: 16
  },
  nextButton: {
    flex: '2 1 0',
    height: 56,
    fontSize: 16
  },
  finish: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    maxWidth: 420,
    margin: 'auto',
    textAlign: 'center'
  },
  finishScroll: {
    display: 'flex',
    flex: 1,
    minHeight: 0,
    overflowY: 'auto'
  },
  finishDrawing: {
    width: '100%',
    height: 'clamp(110px, 32dvh, 280px)'
  },
  finishTitle: {
    margin: 0,
    fontSize: 30,
    fontWeight: 800,
    lineHeight: 1.2,
    color: culinaryPalette.text
  },
  finishText: {
    margin: 0,
    fontSize: 16,
    overflowWrap: 'anywhere',
    color: culinaryPalette.textSecondary
  },
  finishButton: {
    width: '100%',
    height: 56,
    fontSize: 16
  },
  video: {
    display: 'flex',
    justifyContent: 'center',
    paddingTop: 16
  }
};

export const CookingMode = ({ isOpen, title, steps, stepIndex, cookingTimers, tikTokUrl, youTubeVideoId, clipVideo, stepClips, onStepChange, onClose }: CookingModeProps) => {
  const screens = Grid.useBreakpoint();
  // Also true for most phones on their side, where a drawing above the text would not fit.
  const isWide = Boolean(screens.sm);
  const isScreenOn = useWakeLock(isOpen);
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  // The video loads only after the cook presses play. Later steps then play by themselves.
  const [hasStartedClips, setHasStartedClips] = useState(false);
  const [hasClipFailed, setHasClipFailed] = useState(false);
  const { elementRef: stageRef, height: stageHeight } = useElementHeight();
  const instructionsRef = useRef<HTMLDivElement>(null);
  const { timers, startTimer, toggleTimer, removeTimer } = cookingTimers;
  const isFinished = stepIndex >= steps.length;
  const step = steps[stepIndex];
  const availableDurations = (step?.durations ?? []).filter(({ seconds }) => !timers.some(({ id }) => id === `${stepIndex}-${seconds}`));
  const timerName = step?.ingredients.length ? `Step ${stepIndex + 1}: ${step.ingredients[0].name}` : `Step ${stepIndex + 1}`;

  const isTallClip = clipVideo?.platform === 'tiktok';
  const tallClipHeight = isWide ? Math.min(stageHeight, maxTallClipHeight.wide) : Math.min(Math.max(stageHeight * 0.6, minClipHeight), maxTallClipHeight.narrow);
  const hasClipRoom = stageHeight >= (isWide && !isTallClip ? minClipHeight + clipControlsHeight : minClipHeight);
  const clip = hasClipRoom ? stepClips[stepIndex] ?? null : null;
  const isShowingClip = hasStartedClips && clip !== null;

  const handleClipFailure = useCallback(() => {
    setHasStartedClips(false);
    setHasClipFailed(true);
  }, []);

  const handleStartClips = () => {
    setHasClipFailed(false);
    setHasStartedClips(true);
  };

  // Every step starts at the top of its text.
  useEffect(() => {
    instructionsRef.current?.scrollTo(0, 0);
  }, [stepIndex]);

  const closeCookingMode = () => {
    // A second tap while it closes must not also leave the recipe page.
    if (!isOpen) return;

    setIsVideoOpen(false);
    onClose();
  };

  const stepAnimation = !isFinished && !isShowingClip && (
    <>
      <div style={{ ...styles.drawing, ...(timers.length > 0 ? styles.smallDrawing : {}), ...(isWide ? styles.wideDrawing : {}) }}>
        {/* A new key starts every step's animation from the beginning */}
        <CookingSceneIllustration
          key={stepIndex}
          scene={step.scene}
          isPaused={isVideoOpen}
        />
      </div>
      {clip && (
        <div style={styles.clipStart}>
          <Button
            type="primary"
            icon={<PlayCircleOutlined />}
            onClick={handleStartClips}
          >
            {hasClipFailed ? 'Try again' : 'Play this step'}
          </Button>
        </div>
      )}
    </>
  );

  const clipFailure = clip && clipVideo && hasClipFailed && (
    <p
      role="status"
      style={styles.clipFailure}
    >
      {getVideoPlatformName(clipVideo.platform)} isn't playing this video here right now.
    </p>
  );

  const stepClipPlayer = hasStartedClips && clipVideo && (
    <StepClipPlayer
      video={clipVideo}
      clip={clip}
      isActive={isOpen && !isVideoOpen}
      tallHeight={tallClipHeight}
      endCover={step && (
        <CookingSceneIllustration
          key={stepIndex}
          scene={step.scene}
          isPaused={isVideoOpen}
        />
      )}
      onFail={handleClipFailure}
    />
  );

  const timerList = timers.length > 0 && (
    <div style={styles.timers}>
      <CookingTimerList
        timers={timers}
        onToggle={toggleTimer}
        onRemove={removeTimer}
      />
      <p style={styles.timerNote}>May not ring while the phone is locked.</p>
    </div>
  );

  return (
    <Drawer
      open={isOpen}
      placement="bottom"
      size="100%"
      closable={false}
      aria-label={`Cooking ${title}`}
      onClose={closeCookingMode}
      styles={{ body: styles.drawerBody }}
    >
      <div style={styles.screen}>
        <div style={styles.header}>
          <Button
            type="text"
            shape="circle"
            icon={<CloseOutlined />}
            aria-label="Close cooking mode"
            onClick={closeCookingMode}
            style={styles.closeButton}
          />
          <div style={styles.heading}>
            <h1 style={styles.title}>{title}</h1>
            <p style={styles.position}>
              {isFinished ? 'All steps done' : `Step ${stepIndex + 1} of ${steps.length}`}
              {isScreenOn && ' · Screen stays on'}
            </p>
          </div>
        </div>
        <div
          aria-hidden="true"
          style={{ ...styles.progress, gap: steps.length > 15 ? 2 : 5 }}
        >
          {steps.map((_, index) => (
            <span
              key={index}
              style={{ ...styles.progressPart, ...(index <= stepIndex ? styles.progressDone : {}) }}
            />
          ))}
        </div>

        {isFinished ? (
          <>
            <div style={styles.finishScroll}>
              <div style={styles.finish}>
                <div style={{ ...styles.finishDrawing, ...(timers.length > 0 ? styles.smallDrawing : {}) }}>
                  <CookingSceneIllustration
                    scene={{ cookware: 'plate', action: 'serve', drawings: [] }}
                  />
                </div>
                <h2 style={styles.finishTitle}>Time to eat</h2>
                <p style={styles.finishText}>You finished {title}.</p>
                <Button
                  type="primary"
                  onClick={closeCookingMode}
                  style={styles.finishButton}
                >
                  Back to recipe
                </Button>
                <Button
                  onClick={() => onStepChange(0)}
                  style={styles.finishButton}
                >
                  Cook again
                </Button>
              </div>
            </div>
            {timerList}
          </>
        ) : (
          <div style={{ ...styles.body, ...(isWide ? styles.wideBody : {}) }}>
            {isWide && (
              <div style={styles.column}>
                <div
                  ref={stageRef}
                  style={{ ...styles.stage, ...styles.wideStage }}
                >
                  {stepAnimation}
                  {clipFailure}
                  {stepClipPlayer}
                </div>
                {timerList}
              </div>
            )}
            <div style={styles.column}>
              <div
                // A new key measures the right element after the phone is turned.
                key={isWide ? 'wide' : 'narrow'}
                ref={isWide ? undefined : stageRef}
                style={styles.stage}
              >
                {!isWide && stepAnimation && <div>{stepAnimation}{clipFailure}</div>}
                <div
                  ref={instructionsRef}
                  style={{ ...styles.instructions, ...(isWide ? styles.wideInstructions : {}) }}
                >
                  {!isWide && stepClipPlayer}
                  <div
                    aria-live="polite"
                    style={{ ...styles.announcement, ...(!isWide && isShowingClip ? styles.announcementBelowClip : {}) }}
                  >
                    <div style={{ ...styles.step, ...(isWide ? styles.wideStep : {}) }}>
                      <p style={styles.label}>{step.label}</p>
                      {step.ingredients.length > 0 && (
                        <ul style={styles.ingredients}>
                          {step.ingredients.map(({ name, amount }, index) => (
                            <li
                              key={index}
                              style={styles.ingredient}
                            >
                              <strong>{name}</strong> · {amount}
                            </li>
                          ))}
                        </ul>
                      )}
                      <h2 style={{ ...styles.stepText, ...(isWide ? styles.wideStepText : {}) }}>{step.text}</h2>
                      {(tikTokUrl || youTubeVideoId) && (
                        <Button
                          type="link"
                          icon={<PlayCircleOutlined />}
                          onClick={() => setIsVideoOpen(true)}
                          style={styles.videoButton}
                        >
                          {tikTokUrl ? 'Watch the TikTok' : 'Watch the video'}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              {availableDurations.length > 0 && (
                <div style={styles.startButtons}>
                  {availableDurations.map(({ seconds, label }) => (
                    <Button
                      key={seconds}
                      icon={<ClockCircleOutlined />}
                      onClick={() => startTimer(`${stepIndex}-${seconds}`, timerName, seconds)}
                      style={styles.startButton}
                    >
                      {availableDurations.length > 1 ? label : `Start ${label} timer`}
                    </Button>
                  ))}
                </div>
              )}
              {!isWide && timerList}
              <div style={styles.navigation}>
                <Button
                  disabled={stepIndex === 0}
                  onClick={() => onStepChange(stepIndex - 1)}
                  style={styles.backButton}
                >
                  Back
                </Button>
                <Button
                  type="primary"
                  onClick={() => onStepChange(stepIndex + 1)}
                  style={styles.nextButton}
                >
                  {stepIndex === steps.length - 1 ? 'Finish' : 'Next step'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={isVideoOpen}
        title={title}
        footer={null}
        centered
        destroyOnHidden
        onCancel={() => setIsVideoOpen(false)}
      >
        <div style={styles.video}>
          {tikTokUrl ? (
            <TikTokPlayer
              videoUrl={tikTokUrl}
              title={title}
            />
          ) : youTubeVideoId && (
            <YouTubePlayer
              videoId={youTubeVideoId}
              title={title}
            />
          )}
        </div>
      </Modal>
    </Drawer>
  );
};
