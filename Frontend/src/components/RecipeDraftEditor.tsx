import type { CSSProperties } from 'react';
import { CloseOutlined, FieldTimeOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import { Button, Divider, Input, Popconfirm, Select, Typography } from 'antd';
import { drawingLabels, renameDraftIngredient } from '../front-end-helpers/ingredient-drawing.helpers';
import { culinaryPalette } from '../theme/themeConfig';
import type { RecipeCuisine } from '../types/recipe';
import type { DraftIngredient } from '../types/interfaces/DraftIngredient';
import type { RecipeDraftEditorProps } from '../types/interfaces/RecipeDraftEditorProps';
import type { IngredientDrawingKey } from '../types/cooking';
import { DraftPhotoField } from './DraftPhotoField';
import { IngredientDrawing } from './IngredientDrawing';

const drawingOptions = (Object.keys(drawingLabels) as IngredientDrawingKey[]).map((drawing) => ({ value: drawing, label: drawingLabels[drawing] }));

const styles: Record<string, CSSProperties> = {
  panel: {
    padding: 32,
    borderRadius: 16,
    border: `1px solid ${culinaryPalette.border}`,
    background: culinaryPalette.surface
  },
  compactPanel: {
    padding: '20px 16px'
  },
  field: {
    marginBottom: 16
  },
  label: {
    display: 'block',
    marginBottom: 8,
    fontWeight: 600,
    color: culinaryPalette.text
  },
  title: {
    fontWeight: 600
  },
  textArea: {
    borderRadius: 16
  },
  select: {
    width: '100%',
    height: 48,
    borderRadius: 9999,
    background: culinaryPalette.surface
  },
  sectionTitle: {
    margin: '0 0 12px',
    fontSize: 22,
    fontWeight: 700
  },
  missingNote: {
    margin: '0 0 12px',
    padding: '12px 16px',
    borderRadius: 16,
    fontSize: 14,
    color: culinaryPalette.textSecondary,
    background: culinaryPalette.warmSurface
  },
  timesNote: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    margin: '0 0 12px',
    padding: '12px 16px',
    borderRadius: 16,
    fontSize: 14,
    color: culinaryPalette.textSecondary,
    background: culinaryPalette.warmSurface
  },
  timesText: {
    flex: '1 1 220px',
    margin: 0
  },
  drawingNote: {
    margin: '0 0 12px',
    fontSize: 14,
    color: culinaryPalette.textSecondary
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10
  },
  drawingSelect: {
    flex: 'none',
    width: 48,
    height: 44,
    padding: '0 6px',
    borderRadius: 12,
    background: culinaryPalette.photoPlaceholder
  },
  // The field's text area is narrower than the drawing and would cut its right side.
  drawingContent: {
    overflow: 'visible'
  },
  drawingOption: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    minHeight: 40
  },
  // The amount moves below the name when a phone has no room for both.
  ingredientFields: {
    display: 'flex',
    flex: '1 1 0',
    flexWrap: 'wrap',
    gap: 8,
    minWidth: 0
  },
  ingredientName: {
    flex: '3 1 120px',
    minWidth: 0,
    height: 44
  },
  ingredientAmount: {
    flex: '2 1 88px',
    minWidth: 0,
    height: 44
  },
  missingAmount: {
    borderStyle: 'dashed',
    borderColor: culinaryPalette.textSubtle
  },
  checkNote: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    margin: '0 0 16px 68px',
    fontSize: 14,
    color: culinaryPalette.textSecondary
  },
  compactCheckNote: {
    margin: '0 0 20px'
  },
  // A full line, so the two buttons stay side by side below it.
  compactQuestion: {
    flex: '1 1 100%'
  },
  removedWord: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
    padding: '8px 8px 8px 16px',
    borderRadius: 12,
    background: culinaryPalette.warmSurface
  },
  removedText: {
    flex: '1 1 0',
    minWidth: 0,
    overflowWrap: 'anywhere',
    fontSize: 14,
    color: culinaryPalette.textSecondary
  },
  stepNumber: {
    flex: 'none',
    width: 20,
    fontWeight: 700,
    color: culinaryPalette.primary
  },
  stepText: {
    flex: '1 1 0',
    minWidth: 0,
    borderRadius: 16
  },
  removeButton: {
    flex: 'none',
    color: culinaryPalette.textMuted
  },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 12
  },
  privacyNote: {
    margin: '12px 0 0',
    fontSize: 14,
    color: culinaryPalette.textSecondary
  }
};

export const RecipeDraftEditor = ({ draft, photo, videoUrl, isSaving, isCompact, onChange, onCheckTimes, onPhotoChange, onSave, onDiscard }: RecipeDraftEditorProps) => {
  const missingAmounts = draft.ingredients.filter(({ name, quantity, isNotFood }) => name.trim() && !quantity.trim() && !isNotFood).length;

  const timedSteps = draft.stepTimes.filter((time) => time !== null).length;

  const updateIngredient = (index: number, changes: Partial<DraftIngredient>) => {
    onChange({ ingredients: draft.ingredients.map((ingredient, ingredientIndex) => ingredientIndex === index ? { ...ingredient, ...changes } : ingredient) });
  };

  const updateStep = (index: number, value: string) => {
    onChange({ steps: draft.steps.map((step, stepIndex) => stepIndex === index ? value : step) });
  };

  return (
    <section style={{ ...styles.panel, ...(isCompact ? styles.compactPanel : {}) }}>
      <DraftPhotoField
        photo={photo}
        videoUrl={videoUrl}
        title={draft.title}
        isDisabled={isSaving}
        onChange={onPhotoChange}
      />
      <div style={styles.field}>
        <label htmlFor="recipe-title" style={styles.label}>Title</label>
        <Input
          id="recipe-title"
          value={draft.title}
          onChange={(event) => onChange({ title: event.target.value })}
          style={styles.title}
        />
      </div>
      <div style={styles.field}>
        <label htmlFor="recipe-description" style={styles.label}>Description</label>
        <Input.TextArea
          id="recipe-description"
          value={draft.description}
          autoSize={{ minRows: 1, maxRows: 4 }}
          onChange={(event) => onChange({ description: event.target.value })}
          style={styles.textArea}
        />
      </div>
      <div style={styles.field}>
        <label htmlFor="recipe-cuisine" style={styles.label}>Cuisine</label>
        <Select
          id="recipe-cuisine"
          value={draft.cuisine}
          onChange={(cuisine: RecipeCuisine) => onChange({ cuisine })}
          options={[
            { value: 'any', label: 'Any' },
            { value: 'filipino', label: 'Filipino' },
            { value: 'asian', label: 'Asian' },
            { value: 'italian', label: 'Italian' },
            { value: 'western', label: 'Western' },
            { value: 'other', label: 'Other' },
          ]}
          style={styles.select}
        />
      </div>

      <Divider />
      <Typography.Title level={2} style={styles.sectionTitle}>Ingredients</Typography.Title>
      {missingAmounts > 0 && (
        <p style={styles.missingNote}>{`${missingAmounts} ${missingAmounts === 1 ? 'amount was' : 'amounts were'} not mentioned. Add them now, or leave them blank.`}</p>
      )}
      <p style={styles.drawingNote}>Cooking mode shows these drawings. Select one to change it.</p>
      {draft.ingredients.map((ingredient, index) => ingredient.isNotFood ? (
        <div key={index} style={styles.removedWord}>
          <span style={styles.removedText}>{`“${ingredient.name}” will not be saved. We’ll ask the admins to leave it out of imports.`}</span>
          <Button
            aria-label={`Keep ${ingredient.name}`}
            onClick={() => updateIngredient(index, { isNotFood: false })}
          >
            Undo
          </Button>
        </div>
      ) : (
        <div key={index}>
          <div style={styles.row}>
            <Select
              aria-label={`Drawing for ${ingredient.name.trim() || `ingredient ${index + 1}`}`}
              value={ingredient.drawing ?? 'bowl'}
              options={drawingOptions}
              suffixIcon={null}
              popupMatchSelectWidth={240}
              labelRender={({ value }) => (
                <IngredientDrawing
                  drawing={value as IngredientDrawingKey}
                  size={34}
                />
              )}
              optionRender={({ value, label }) => (
                <span style={styles.drawingOption}>
                  <IngredientDrawing
                    drawing={value as IngredientDrawingKey}
                    size={32}
                  />
                  {label}
                </span>
              )}
              onChange={(drawing: IngredientDrawingKey) => updateIngredient(index, { drawing, isDrawingChosen: true, needsCheck: false })}
              style={styles.drawingSelect}
              styles={{ content: styles.drawingContent }}
            />
            <div style={styles.ingredientFields}>
              <Input
                aria-label={`Ingredient ${index + 1}`}
                value={ingredient.name}
                onChange={(event) => updateIngredient(index, renameDraftIngredient(ingredient, event.target.value))}
                style={styles.ingredientName}
              />
              <Input
                aria-label={`Amount for ingredient ${index + 1}`}
                value={ingredient.quantity}
                placeholder="Amount"
                onChange={(event) => updateIngredient(index, { quantity: event.target.value })}
                style={{ ...styles.ingredientAmount, ...(ingredient.quantity.trim() ? {} : styles.missingAmount) }}
              />
            </div>
            <Button
              type="text"
              shape="circle"
              icon={<CloseOutlined />}
              aria-label={`Remove ${ingredient.name.trim() || `ingredient ${index + 1}`}`}
              onClick={() => onChange({ ingredients: draft.ingredients.filter((_, ingredientIndex) => ingredientIndex !== index) })}
              style={styles.removeButton}
            />
          </div>
          {ingredient.needsCheck && (
            <div style={{ ...styles.checkNote, ...(isCompact ? styles.compactCheckNote : {}) }}>
              <span style={isCompact ? styles.compactQuestion : undefined}>Is this an ingredient?</span>
              <Button
                aria-label={`Yes, ${ingredient.name} is an ingredient`}
                onClick={() => updateIngredient(index, { needsCheck: false })}
              >
                Yes
              </Button>
              <Button
                aria-label={`${ingredient.name} is not an ingredient`}
                onClick={() => updateIngredient(index, { isNotFood: true })}
              >
                Not an ingredient
              </Button>
            </div>
          )}
        </div>
      ))}
      <Button
        icon={<PlusOutlined />}
        onClick={() => onChange({ ingredients: [...draft.ingredients, { name: '', quantity: '', optional: false, drawing: null }] })}
      >
        Add ingredient
      </Button>

      <Divider />
      <Typography.Title level={2} style={styles.sectionTitle}>Steps</Typography.Title>
      {draft.steps.length === 0 && <p style={styles.missingNote}>No cooking steps were found. Watch the video or check your text, then add them here.</p>}
      {(timedSteps > 0 || draft.areTimesChecked) && (
        <div style={styles.timesNote}>
          <p style={styles.timesText}>
            {draft.areTimesChecked
              ? `${timedSteps} of ${draft.steps.length} steps will play their part of the video in cooking mode.`
              : `We found a video time for ${timedSteps} of ${draft.steps.length} steps. Check them before you save. Times you don’t check are not saved.`}
          </p>
          <Button
            icon={<FieldTimeOutlined />}
            disabled={isSaving}
            onClick={onCheckTimes}
          >
            {draft.areTimesChecked ? 'Change step times' : 'Check step times'}
          </Button>
        </div>
      )}
      {draft.steps.map((step, index) => (
        <div key={index} style={styles.row}>
          <span style={styles.stepNumber}>{index + 1}</span>
          <Input.TextArea
            aria-label={`Step ${index + 1}`}
            value={step}
            autoSize={{ minRows: 1, maxRows: 6 }}
            onChange={(event) => updateStep(index, event.target.value)}
            style={styles.stepText}
          />
          <Button
            type="text"
            shape="circle"
            icon={<CloseOutlined />}
            aria-label={`Remove step ${index + 1}`}
            onClick={() => onChange({ steps: draft.steps.filter((_, stepIndex) => stepIndex !== index), stepTimes: draft.stepTimes.filter((_, stepIndex) => stepIndex !== index) })}
            style={styles.removeButton}
          />
        </div>
      ))}
      <Button
        icon={<PlusOutlined />}
        onClick={() => onChange({ steps: [...draft.steps, ''], stepTimes: [...draft.stepTimes, null] })}
      >
        Add step
      </Button>

      <Divider />
      <div style={styles.actions}>
        <Button
          type="primary"
          icon={<SaveOutlined />}
          loading={isSaving}
          onClick={onSave}
        >
          Save privately
        </Button>
        <Popconfirm
          title="Discard this draft?"
          description="Your changes to it will be lost."
          okText="Discard"
          okButtonProps={{ danger: true }}
          onConfirm={onDiscard}
        >
          <Button
            type="text"
            danger
            disabled={isSaving}
          >
            Discard draft
          </Button>
        </Popconfirm>
      </div>
      <p style={styles.privacyNote}>Only you can see it until you submit it. A moderator reviews it before it appears in the Community recipes.</p>
    </section>
  );
};
