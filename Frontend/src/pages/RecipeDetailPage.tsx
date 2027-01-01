import { useMemo, useState, type CSSProperties } from 'react';
import { Button, Checkbox } from 'antd';
import { ArrowLeftOutlined, CaretRightOutlined, ClockCircleOutlined, FieldTimeOutlined, FireOutlined, HeartOutlined, HeartFilled, PlusOutlined } from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { CommunityFeedback } from '../components/CommunityFeedback';
import { CookingMode } from '../components/CookingMode';
import { CookingTimerList } from '../components/CookingTimerList';
import { RecipePhoto } from '../components/RecipePhoto';
import { RecipePhotoEditor } from '../components/RecipePhotoEditor';
import { StepTimeEditor } from '../components/StepTimeEditor';
import { TikTokPhotoCredit } from '../components/TikTokPhotoCredit';
import { TikTokPlayer } from '../components/TikTokPlayer';
import { YouTubePlayer } from '../components/YouTubePlayer';
import { toast } from '../components/Toast';
import { getCommunityRecipeId } from '../front-end-helpers/community.helpers';
import { getCookingSteps } from '../front-end-helpers/cooking-step.helpers';
import { getYouTubeVideoId } from '../front-end-helpers/recipe-video.helpers';
import { getMealDbRecipeId, getStepClips, getStepStartTimes } from '../front-end-helpers/step-time.helpers';
import { getTikTokVideoId, isTikTokUrl } from '../front-end-helpers/tiktok.helpers';
import { useStepTimeRequests } from '../hooks/useStepTimeRequests';
import { useCookingTimers } from '../hooks/useCookingTimers';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { useFavorites } from '../hooks/useFavorites';
import { useRecipeFeedback } from '../hooks/useRecipeFeedback';
import { useTutorialStepTimes } from '../hooks/useTutorialStepTimes';
import type { StepVideo } from '../types/interfaces/StepVideo';
import type { ShoppingItem } from '../types/interfaces/ShoppingItem';
import type { RecipeDetailPageProps } from '../types/interfaces/RecipeDetailPageProps';
import type { RecipePhotoResult } from '../types/interfaces/RecipePhotoResult';
import { culinaryPalette } from '../theme/themeConfig';

const styles: Record<string, CSSProperties> = {
  container: {
    maxWidth: 900,
    margin: '0 auto',
    padding: '24px 24px 60px'
  },
  backBar: {
    marginBottom: 16
  },
  backButton: {
    background: 'none',
    border: 'none',
    fontSize: 14,
    fontWeight: 600,
    color: culinaryPalette.primary,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    padding: '6px 0'
  },
  hero: {
    position: 'relative',
    width: '100%',
    height: 'clamp(220px, 56vw, 380px)',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 24,
    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.08)'
  },
  photoActions: {
    position: 'absolute',
    right: 16,
    bottom: 16
  },
  header: {
    marginBottom: 32
  },
  titleRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 10
  },
  title: {
    fontSize: 'clamp(24px, 6vw, 32px)',
    lineHeight: 1.25,
    fontWeight: 800,
    color: culinaryPalette.text,
    margin: 0,
    minWidth: 0,
    overflowWrap: 'anywhere'
  },
  favoriteButton: {
    background: culinaryPalette.surface,
    border: `1px solid ${culinaryPalette.border}`,
    borderRadius: '50%',
    width: 44,
    height: 44,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 20,
    cursor: 'pointer'
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16
  },
  meta: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8
  },
  metaBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 14,
    fontWeight: 600,
    color: culinaryPalette.textSecondary,
    backgroundColor: culinaryPalette.surfaceMuted,
    padding: '6px 10px',
    borderRadius: 9999
  },
  cookButton: {
    height: 48,
    // Tighter on a phone, so the button fits beside the time and difficulty.
    paddingInline: 'clamp(14px, 3vw, 20px)',
    fontSize: 15
  },
  description: {
    fontSize: 16,
    lineHeight: 1.6,
    color: culinaryPalette.textSecondary,
    margin: 0
  },
  guide: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: 24,
    marginBottom: 40
  },
  wideVideo: {
    marginBottom: 24
  },
  markStepsButton: {
    marginTop: 12
  },
  guideVideo: {
    flex: '0 1 260px'
  },
  grid: {
    flex: '1 1 300px',
    minWidth: 0,
    display: 'grid',
    // Two columns when they fit, one on a phone.
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
    gap: 24
  },
  gridBesideVideo: {
    gridTemplateColumns: 'minmax(0, 1fr)'
  },
  card: {
    backgroundColor: culinaryPalette.surface,
    borderRadius: 16,
    border: `1px solid ${culinaryPalette.border}`,
    padding: 'clamp(16px, 4vw, 24px)',
    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.03)'
  },
  titleRowColumn: {
    display: 'flex',
    flexDirection: 'column',
    marginBottom: 16
  },
  columnTitle: {
    fontSize: 20,
    fontWeight: 700,
    color: culinaryPalette.text,
    margin: '0 0 4px'
  },
  columnSubtitle: {
    fontSize: 12,
    color: culinaryPalette.textMuted
  },
  ingredients: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10
  },
  ingredientRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '10px 12px',
    borderRadius: 8,
    border: `1px solid ${culinaryPalette.borderSubtle}`,
    backgroundColor: culinaryPalette.pageBackground,
    cursor: 'pointer'
  },
  ownedIngredientRow: {
    backgroundColor: culinaryPalette.successSurface,
    borderColor: culinaryPalette.successBackground
  },
  ingredientInfo: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minWidth: 0
  },
  ingredientName: {
    fontSize: 14,
    fontWeight: 500,
    color: culinaryPalette.textSecondary
  },
  optionalTag: {
    color: culinaryPalette.textSubtle,
    fontSize: 12,
    fontWeight: 400
  },
  ingredientQuantity: {
    fontSize: 13,
    textAlign: 'right',
    color: culinaryPalette.textMuted
  },
  pantryBadge: {
    fontSize: 11,
    fontWeight: 600,
    color: culinaryPalette.success,
    backgroundColor: culinaryPalette.successBackground,
    padding: '2px 8px',
    borderRadius: 9999
  },
  steps: {
    margin: 0,
    padding: 0,
    listStyle: 'none',
    display: 'flex',
    flexDirection: 'column',
    gap: 14
  },
  step: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12
  },
  stepNumber: {
    fontWeight: 700,
    color: culinaryPalette.primary,
    fontSize: 15,
    minWidth: 20
  },
  stepText: {
    minWidth: 0,
    fontSize: 14,
    lineHeight: 1.5,
    overflowWrap: 'anywhere',
    color: culinaryPalette.textSecondary
  },
  ctaBar: {
    textAlign: 'center'
  },
  ctaButton: {
    width: '100%',
    maxWidth: 420,
    height: 52,
    fontSize: 16,
    fontWeight: 700
  },
  timerBar: {
    position: 'sticky',
    bottom: 'calc(var(--mobile-nav-height) + 12px)',
    zIndex: 40,
    maxWidth: 420,
    margin: '16px auto 0'
  }
};

const RecipeDetailPage = ({
  recipe,
  onBack,
  onAddToShoppingList,
  onPhotoChange,
}: RecipeDetailPageProps) => {

  const missingIngredientsCount = recipe.ingredients.filter((ing) => !ing.isOwned).map((ing) => ing.name)

  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(recipe.id);
  const tikTokUrl = recipe.sourceUrl && isTikTokUrl(recipe.sourceUrl) ? recipe.sourceUrl : null;
  const youTubeVideoId = recipe.videoUrl ? getYouTubeVideoId(recipe.videoUrl) : null;
  const communityRecipeId = getCommunityRecipeId(recipe.id);
  const { currentUser } = useCurrentUser();
  // TheMealDB's YouTube tutorials and the TikToks of community recipes can have step times.
  const tutorialMealId = youTubeVideoId ? getMealDbRecipeId(recipe.id) : null;
  const tikTokVideoId = tikTokUrl && communityRecipeId ? getTikTokVideoId(tikTokUrl) : null;
  const clipVideo: StepVideo | null = youTubeVideoId ? { platform: 'youtube', id: youTubeVideoId } : tikTokVideoId ? { platform: 'tiktok', id: tikTokVideoId } : null;
  const clipVideoId = clipVideo?.id ?? null;
  const { tutorial, setTutorial } = useTutorialStepTimes(tutorialMealId ?? (tikTokVideoId && recipe.id));
  const { saveStepTimes } = useStepTimeRequests();
  const startTimes = useMemo(() => getStepStartTimes(recipe.steps, clipVideoId, tutorial), [recipe, clipVideoId, tutorial]);
  const stepClips = useMemo(() => getStepClips(startTimes), [startTimes]);

  const handleSaveStepTimes = async (newTimes: (number | null)[]) => {
    if (!clipVideoId) return;

    const saveUrl = tutorialMealId ? `/api/v1/moderation/tutorials/${tutorialMealId}/step-times` : `/api/v1/community/recipes/${communityRecipeId}/step-times`;
    setTutorial(await saveStepTimes(saveUrl, clipVideoId, recipe.steps, newTimes));
    toast.success('Step times saved.');
  };
  const [isMarkingSteps, setIsMarkingSteps] = useState(false);
  const { feedback, setFeedback } = useRecipeFeedback(communityRecipeId);
  // The feedback is newer than a saved copy of the recipe, but the credit must also show when it cannot load.
  const coverSourceUrl = feedback ? feedback.coverSourceUrl : recipe.coverSourceUrl;
  const [imageUrl, setImageUrl] = useState<string | null>(recipe.imageUrl);
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>( missingIngredientsCount);
  const navigate = useNavigate();
  const location = useLocation();
  // Cooking mode is open while the current history entry has this ID. After a refresh the ID is new, so an old entry is ignored.
  const [cookingId] = useState(() => crypto.randomUUID());
  const isCooking = location.state?.cookingId === cookingId;
  // Null until the cook starts.
  const [cookingStepIndex, setCookingStepIndex] = useState<number | null>(null);
  const cookingTimers = useCookingTimers();
  const cookingSteps = useMemo(() => getCookingSteps(recipe.steps, recipe.ingredients), [recipe]);
  const canContinueCooking = cookingStepIndex !== null && cookingStepIndex < cookingSteps.length;


  const handlePhotoChange = (photo: RecipePhotoResult) => {
    setImageUrl(photo.imageUrl);
    if (feedback) setFeedback({ ...feedback, status: photo.status, coverSourceUrl: null });
    onPhotoChange();
  };

  // A new history entry lets the phone's Back button close cooking mode. Its state still says where the recipe was opened.
  const handleStartCooking = () => {
    if (!canContinueCooking) setCookingStepIndex(0);
    navigate(`${location.pathname}${location.search}`, { state: { ...location.state, cookingId } });
  };

  const toggleIngredient = (name: string) => {
    setSelectedIngredients((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleAddShoppingList = () => {
    const itemsToAdd: ShoppingItem[] = recipe.ingredients
      .filter((ing) => selectedIngredients.includes(ing.name))
      .map((ing) => ({
        id: crypto.randomUUID(),
        name: ing.name + (ing.isOptional ? ' (optional)' : ''),
        quantity: ing.quantity || '1',
        checked: false,
      }));

    if (itemsToAdd.length === 0) {
      toast.warning('No ingredients selected to add.');
      return;
    }

    // The shopping list shows the result once it is saved, or asks a guest to sign in.
    onAddToShoppingList(itemsToAdd);
  };

  return (
    <div style={styles.container}>
      {/* Back button bar */}
      <div style={styles.backBar}>
        <button type="button" style={styles.backButton} onClick={onBack}>
          <ArrowLeftOutlined /> Back to Recipes
        </button>
      </div>

      {/* Hero Banner Image */}
      <div style={styles.hero}>
        <RecipePhoto
          imageUrl={imageUrl}
          title={recipe.title}
        />
        {communityRecipeId && feedback?.isOwner && (
          <div style={styles.photoActions}>
            <RecipePhotoEditor
              recipeId={communityRecipeId}
              hasPhoto={Boolean(imageUrl)}
              status={feedback.status}
              onPhotoChange={handlePhotoChange}
            />
          </div>
        )}
      </div>

      {/* Header Info */}
      <div style={styles.header}>
        {coverSourceUrl && <TikTokPhotoCredit videoUrl={coverSourceUrl} />}
        {recipe.source && <p style={{ margin: '0 0 8px', color: culinaryPalette.textMuted, fontSize: 13 }}>{recipe.source === 'themealdb' ? 'Source: TheMealDB' : recipe.source === 'community' ? 'Community recipe' : 'AI-generated suggestion'}</p>}
        <div style={styles.titleRow}>
          <h1 style={styles.title}>{recipe.title}</h1>
          <button
            type="button"
            style={styles.favoriteButton}
            onClick={() => void toggleFavorite(recipe)}
            aria-label={favorite ? 'Remove from saved recipes' : 'Save recipe'}
            aria-pressed={favorite}
          >
            {favorite ? (
              <HeartFilled style={{ color: culinaryPalette.accent }} />
            ) : (
              <HeartOutlined style={{ color: culinaryPalette.textSecondary }} />
            )}
          </button>
        </div>

        <div style={styles.metaRow}>
          <div style={styles.meta}>
            <span style={styles.metaBadge}>
              <ClockCircleOutlined /> {recipe.cookingTimeMinutes ? `${recipe.cookingTimeMinutes} min` : 'Time not listed'}
            </span>
            <span style={styles.metaBadge}>
              <FireOutlined /> {recipe.difficulty ?? 'Difficulty not listed'}
            </span>
          </div>
          {cookingSteps.length > 0 && (
            <Button
              type="primary"
              icon={<CaretRightOutlined />}
              onClick={handleStartCooking}
              style={styles.cookButton}
            >
              {canContinueCooking ? 'Continue cooking' : 'Start cooking'}
            </Button>
          )}
        </div>

        {recipe.description && (
          <p style={styles.description}>{recipe.description}</p>
        )}

        {communityRecipeId && feedback && (
          <CommunityFeedback
            recipeId={communityRecipeId}
            feedback={feedback}
            onFeedbackChange={setFeedback}
          />
        )}
      </div>

      {/* A wide YouTube tutorial sits above the ingredients and steps */}
      {youTubeVideoId && (
        <div style={styles.wideVideo}>
          <YouTubePlayer
            key={youTubeVideoId}
            videoId={youTubeVideoId}
            title={recipe.title}
          />
          {tutorialMealId && currentUser?.role === 'admin' && (
            <Button
              icon={<FieldTimeOutlined />}
              onClick={() => setIsMarkingSteps(true)}
              style={styles.markStepsButton}
            >
              Mark video steps
            </Button>
          )}
        </div>
      )}

      {/* Ingredients and steps, stacked beside the TikTok video when there is one */}
      <div style={styles.guide}>
        {tikTokUrl && (
          <div style={styles.guideVideo}>
            <TikTokPlayer
              videoUrl={tikTokUrl}
              title={recipe.title}
              coverUrl={imageUrl}
            />
            {tikTokVideoId && feedback?.isOwner && (
              <Button
                icon={<FieldTimeOutlined />}
                onClick={() => setIsMarkingSteps(true)}
                style={styles.markStepsButton}
              >
                Mark video steps
              </Button>
            )}
          </div>
        )}
        <div style={{ ...styles.grid, ...(tikTokUrl ? styles.gridBesideVideo : {}) }}>
          {/* Left Column: Ingredients */}
          <div style={styles.card}>
            <div style={styles.titleRowColumn}>
              <h2 style={styles.columnTitle}>Ingredients</h2>
              <span style={styles.columnSubtitle}>Select to add to shopping list</span>
            </div>

            <div style={styles.ingredients}>
              {recipe.ingredients.map((ing) => {
                const isSelected = selectedIngredients.includes(ing.name);
                return (
                  <div
                    key={ing.name}
                    style={{ ...styles.ingredientRow, ...(ing.isOwned ? styles.ownedIngredientRow : {}) }}
                    onClick={() => toggleIngredient(ing.name)}
                  >
                    <Checkbox
                      checked={isSelected || ing.isOwned}
                      disabled={ing.isOwned}
                    />
                    <div style={styles.ingredientInfo}>
                      <span style={styles.ingredientName}>
                        {ing.name}
                        {ing.isOptional && (
                          <span style={styles.optionalTag}> (optional)</span>
                        )}
                      </span>
                      {ing.quantity && (
                        <span style={styles.ingredientQuantity}>({ing.quantity})</span>
                      )}
                    </div>
                    {ing.isOwned && <span style={styles.pantryBadge}>In Pantry</span>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Cooking Steps */}
          <div style={styles.card}>
            <h2 style={styles.columnTitle}>Steps</h2>
            <ol style={styles.steps}>
              {recipe.steps.map((step, idx) => (
                <li key={idx} style={styles.step}>
                  <span style={styles.stepNumber}>{idx + 1}.</span>
                  <span style={styles.stepText}>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Sticky Bottom CTA */}
      <div style={styles.ctaBar}>
        <Button
          type="primary"
          size="large"
          icon={<PlusOutlined />}
          style={styles.ctaButton}
          onClick={handleAddShoppingList}
        >
          Add to Shopping List
        </Button>
      </div>

      {/* A timer that rings after cooking mode was closed can be stopped here */}
      {!isCooking && cookingTimers.timers.length > 0 && (
        <div style={styles.timerBar}>
          <CookingTimerList
            timers={cookingTimers.timers}
            onToggle={cookingTimers.toggleTimer}
            onRemove={cookingTimers.removeTimer}
          />
        </div>
      )}

      {isMarkingSteps && clipVideo && (
        <StepTimeEditor
          video={clipVideo}
          title={recipe.title}
          steps={recipe.steps}
          initialTimes={startTimes}
          onSave={handleSaveStepTimes}
          onClose={() => setIsMarkingSteps(false)}
        />
      )}

      {cookingSteps.length > 0 && (
        <CookingMode
          isOpen={isCooking}
          title={recipe.title}
          steps={cookingSteps}
          stepIndex={cookingStepIndex ?? 0}
          cookingTimers={cookingTimers}
          tikTokUrl={tikTokUrl}
          youTubeVideoId={youTubeVideoId}
          clipVideo={clipVideo}
          stepClips={stepClips}
          onStepChange={setCookingStepIndex}
          onClose={() => navigate(-1)}
        />
      )}
    </div>
  );
};

export default RecipeDetailPage;

