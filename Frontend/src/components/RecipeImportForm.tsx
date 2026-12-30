import type { CSSProperties } from 'react';
import { Alert, Button, Input, Typography } from 'antd';
import { getTikTokHandle, isTikTokUrl } from '../front-end-helpers/tiktok.helpers';
import { culinaryPalette } from '../theme/themeConfig';
import type { RecipeImportFormProps } from '../types/interfaces/RecipeImportFormProps';
import { toast } from './Toast';
import { VideoPotIllustration } from './VideoPotIllustration';

const minRecipeTextLength = 20;
const maxRecipeTextLength = 4_000;

const styles: Record<string, CSSProperties> = {
  panel: {
    display: 'flex',
    flexWrap: 'wrap-reverse',
    alignItems: 'center',
    gap: '28px 56px',
    marginBottom: 24,
    padding: 40,
    borderRadius: 16,
    border: `1px solid ${culinaryPalette.border}`,
    background: culinaryPalette.surface,
    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.03)'
  },
  compactPanel: {
    padding: 20
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    flex: '1 1 300px',
    minWidth: 0
  },
  heading: {
    margin: 0,
    fontSize: 32,
    lineHeight: 1.2,
    letterSpacing: '-0.02em',
    color: culinaryPalette.text
  },
  compactHeading: {
    fontSize: 28
  },
  intro: {
    margin: '8px 0 0',
    maxWidth: 480,
    fontSize: 16,
    color: culinaryPalette.textSecondary
  },
  label: {
    display: 'block',
    marginBottom: 8,
    fontWeight: 600,
    color: culinaryPalette.text
  },
  linkInput: {
    borderWidth: 2
  },
  validLinkInput: {
    borderColor: culinaryPalette.primary
  },
  textArea: {
    borderRadius: 16
  },
  note: {
    margin: 0,
    fontSize: 14,
    color: culinaryPalette.textSecondary
  },
  fieldError: {
    margin: '8px 0 0',
    fontSize: 14,
    color: '#B91C1C'
  },
  block: {
    borderRadius: 16
  },
  textLink: {
    alignSelf: 'flex-start',
    padding: 0
  },
  video: {
    position: 'relative',
    flex: '0 0 auto',
    width: 280,
    aspectRatio: '9 / 16',
    overflow: 'hidden',
    borderRadius: 24,
    background: culinaryPalette.primary
  },
  compactVideo: {
    width: '100%',
    aspectRatio: '2 / 1'
  },
  videoCaption: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    left: 18,
    fontSize: 14,
    overflowWrap: 'anywhere',
    color: culinaryPalette.successBackground
  },
  videoTitle: {
    display: 'block',
    fontSize: 15,
    color: culinaryPalette.surface
  }
};

export const RecipeImportForm = ({ videoUrl, rawText, isTextOpen, usage, importBlock, isCompact, onVideoUrlChange, onRawTextChange, onOpenText, onSubmit }: RecipeImportFormProps) => {
  const link = videoUrl.trim();
  const hasValidLink = isTikTokUrl(link);
  const hasLinkError = Boolean(link) && !hasValidLink;
  const textLength = rawText.trim().length;
  const isTextTooLong = rawText.length > maxRecipeTextLength;
  const showText = isTextOpen || Boolean(importBlock);
  const canReadLink = hasValidLink && Boolean(usage) && !importBlock;
  const canSubmit = !hasLinkError && !isTextTooLong && (textLength > 0 ? textLength >= minRecipeTextLength : canReadLink);

  const pasteLink = async () => {
    try {
      onVideoUrlChange((await navigator.clipboard.readText()).trim());
    } catch {
      toast.warning('Your browser did not allow pasting here. Press and hold the field, or use Ctrl+V.');
    }
  };

  return (
    <section style={{ ...styles.panel, ...(isCompact ? styles.compactPanel : {}) }}>
      <div style={styles.form}>
        <div>
          <Typography.Title level={1} style={{ ...styles.heading, ...(isCompact ? styles.compactHeading : {}) }}>Turn a TikTok into a recipe</Typography.Title>
          <p style={styles.intro}>Paste the link. We get the ingredients and steps from the caption or from what the creator says, and you check them before saving.</p>
        </div>

        {importBlock && (
          <Alert
            type="warning"
            showIcon
            message={importBlock.title}
            description={importBlock.description}
            style={styles.block}
          />
        )}

        <div>
          <label htmlFor="tiktok-link" style={styles.label}>{importBlock ? 'TikTok link (optional)' : 'TikTok link'}</label>
          <Input
            id="tiktok-link"
            type="url"
            value={videoUrl}
            maxLength={2048}
            status={hasLinkError ? 'error' : undefined}
            aria-describedby={hasLinkError ? 'tiktok-link-error' : undefined}
            onChange={(event) => onVideoUrlChange(event.target.value)}
            onPressEnter={() => canSubmit && onSubmit()}
            placeholder="https://www.tiktok.com/..."
            allowClear
            suffix={!videoUrl && <Button onClick={pasteLink}>Paste</Button>}
            style={{ ...styles.linkInput, ...(hasLinkError ? {} : styles.validLinkInput) }}
          />
          {hasLinkError && (
            <p
              id="tiktok-link-error"
              role="alert"
              style={styles.fieldError}
            >
              This isn’t a TikTok link. In TikTok, tap Share, then Copy link.
            </p>
          )}
        </div>

        {showText && (
          <div>
            <label htmlFor="recipe-text" style={styles.label}>Recipe text</label>
            <Input.TextArea
              id="recipe-text"
              value={rawText}
              autoSize={{ minRows: 5, maxRows: 14 }}
              status={isTextTooLong ? 'error' : undefined}
              onChange={(event) => onRawTextChange(event.target.value)}
              placeholder="The caption, your notes, or a list of ingredients and steps"
              style={styles.textArea}
            />
            {isTextTooLong && (
              <p role="alert" style={styles.fieldError}>
                {`This is ${rawText.length.toLocaleString()} characters. Shorten it to ${maxRecipeTextLength.toLocaleString()} by keeping only the title, ingredients, and steps.`}
              </p>
            )}
          </div>
        )}

        <Button
          type="primary"
          block
          disabled={!canSubmit}
          onClick={onSubmit}
        >
          {textLength > 0 || importBlock ? 'Create recipe draft' : 'Get the recipe'}
        </Button>

        {usage && !importBlock && (
          <p style={styles.note}>
            {textLength > 0
              ? 'We use the text above, so this does not use a link import.'
              : `${usage.remaining} of ${usage.limit} link imports left this month. Works best with videos up to 3 minutes.`}
          </p>
        )}

        {!showText && (
          <Button
            type="link"
            onClick={onOpenText}
            style={styles.textLink}
          >
            Paste recipe text instead
          </Button>
        )}
      </div>

      <div style={{ ...styles.video, ...(isCompact ? styles.compactVideo : {}) }}>
        <VideoPotIllustration isWide={isCompact} />
        {!isCompact && (
          <div style={styles.videoCaption}>
            <strong style={styles.videoTitle}>{hasValidLink ? getTikTokHandle(link) ?? 'TikTok video' : 'Your video shows here'}</strong>
            {hasValidLink ? 'Ready to import' : 'Cook along while you read the steps'}
          </div>
        )}
      </div>
    </section>
  );
};
