import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeftOutlined, CheckOutlined, DeleteOutlined, SendOutlined } from '@ant-design/icons';
import { Button, Card, Collapse, Grid, List, Popconfirm, Space, Tag, Tooltip, Typography } from 'antd';
import { RecipeDraftEditor } from '../components/RecipeDraftEditor';
import { RecipeImportForm } from '../components/RecipeImportForm';
import { RecipeImportProgress } from '../components/RecipeImportProgress';
import { SignInPrompt } from '../components/SignInPrompt';
import { StepTimeEditor } from '../components/StepTimeEditor';
import { TikTokPlayer } from '../components/TikTokPlayer';
import { toast } from '../components/Toast';
import { toBrowseUiRecipe } from '../front-end-helpers/recipe-browse.helpers';
import { addDraftDrawings } from '../front-end-helpers/ingredient-drawing.helpers';
import { clearMissingQuantities, emptyRecipeSource, getLinkImportBlock, getSavedQuantity } from '../front-end-helpers/recipe-import.helpers';
import { getTikTokVideoId } from '../front-end-helpers/tiktok.helpers';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { useDraftPhoto } from '../hooks/useDraftPhoto';
import { useRecipePhotoRequests } from '../hooks/useRecipePhotoRequests';
import { useStepTimeRequests } from '../hooks/useStepTimeRequests';
import type { CommunityRecipeStatus } from '../types/community';
import type { RecipeImportStage } from '../types/recipe';
import type { ApiResponse } from '../types/interfaces/ApiResponse';
import type { CommunityRecipe } from '../types/interfaces/CommunityRecipe';
import type { LinkImportResult } from '../types/interfaces/LinkImportResult';
import type { LinkImportUsage } from '../types/interfaces/LinkImportUsage';
import type { Recipe } from '../types/interfaces/Recipe';
import type { RecipeDraft } from '../types/interfaces/RecipeDraft';
import type { RecipeDraftApiResponse } from '../types/interfaces/RecipeDraftApiResponse';
import type { MyRecipesPageProps } from '../types/interfaces/MyRecipesPageProps';
import { culinaryPalette } from '../theme/themeConfig';

const styles: Record<string, CSSProperties> = {
  page: {
    padding: '32px 24px 80px',
    background: culinaryPalette.pageBackground,
    minHeight: 'calc(100vh - 72px)'
  },
  container: {
    maxWidth: 960,
    margin: '0 auto'
  },
  backButton: {
    marginBottom: 12,
    paddingInline: 0,
    fontWeight: 600
  },
  heading: {
    margin: '0 0 6px',
    fontSize: 32,
    lineHeight: 1.2,
    letterSpacing: '-0.02em',
    color: culinaryPalette.text
  },
  compactHeading: {
    fontSize: 28
  },
  intro: {
    margin: '0 0 24px',
    color: culinaryPalette.textSecondary,
    fontSize: 16
  },
  workspace: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: '20px 32px'
  },
  video: {
    position: 'sticky',
    top: 96,
    flex: '0 0 260px',
    minWidth: 0
  },
  compactVideo: {
    position: 'static',
    flex: '1 1 100%'
  },
  workspaceMain: {
    flex: '1 1 300px',
    minWidth: 0
  },
  sourceText: {
    margin: 0,
    fontSize: 14,
    lineHeight: 1.6,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    color: culinaryPalette.textSecondary
  },
  card: {
    borderColor: culinaryPalette.border,
    borderRadius: 16,
    marginBottom: 24
  },
  savedHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12
  },
  savedTitle: {
    margin: 0,
    fontSize: 22,
    fontWeight: 700
  },
  statusNote: {
    margin: '4px 0 0',
    fontSize: 13,
    color: culinaryPalette.textMuted
  }
};

const draftTimeoutMs = 190_000;

const recipeStatusDetails: Record<CommunityRecipeStatus, { label: string; color: string; note: string }> = {
  private: { label: 'Private', color: 'default', note: 'Only you can see this recipe.' },
  pending_review: { label: 'Waiting for review', color: 'blue', note: 'A moderator will review it before it is published.' },
  published: { label: 'Published', color: 'green', note: 'Everyone can find it in the Community recipes.' },
  needs_review: { label: 'Under review', color: 'orange', note: 'Hidden while a moderator checks community feedback.' },
  unpublished: { label: 'Unpublished', color: 'default', note: 'A moderator took it down. You can submit it again.' },
  rejected: { label: 'Not approved', color: 'red', note: 'You can edit your notes and submit it again.' },
};

const submittableStatuses: readonly CommunityRecipeStatus[] = ['private', 'rejected', 'unpublished'];

const MyRecipesPage = ({ recipeSource, onRecipeSourceChange, onSelectRecipe, onExploreRecipes }: MyRecipesPageProps) => {
  const { currentUser, isLoadingUser } = useCurrentUser();
  const screens = Grid.useBreakpoint();
  const isCompact = !screens.md;
  const { videoUrl, rawText, isSpokenText, spokenLines, isTextFromVideo, linkCover, linkImport } = recipeSource;
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [draft, setDraft] = useState<RecipeDraft | null>(null);
  const { draftPhoto, setDraftPhoto } = useDraftPhoto();
  const { savePhoto } = useRecipePhotoRequests();
  const { saveStepTimes } = useStepTimeRequests();
  const [isCheckingTimes, setIsCheckingTimes] = useState(false);
  const [isTextOpen, setIsTextOpen] = useState(false);
  // Undefined while loading, and null when the usage could not be loaded.
  const [linkImportUsage, setLinkImportUsage] = useState<LinkImportUsage | null | undefined>(undefined);
  const [draftStage, setDraftStage] = useState<RecipeImportStage | null>(null);
  const importStage = draftStage ?? (linkImport ? 'reading-link' : null);
  const isReadingLink = Boolean(linkImport);
  const draftController = useRef<AbortController | null>(null);
  const [myRecipes, setMyRecipes] = useState<CommunityRecipe[]>([]);
  const [isSavingRecipe, setIsSavingRecipe] = useState(false);
  const [busyRecipeId, setBusyRecipeId] = useState<string | null>(null);
  const userId = currentUser?.id;
  const importBlock = getLinkImportBlock(linkImportUsage, Boolean(currentUser?.emailVerified));
  const draftVideoId = sourceUrl && getTikTokVideoId(sourceUrl);
  const shownVideoUrl = sourceUrl ?? videoUrl.trim();
  const myUiRecipes: Recipe[] = myRecipes.map(toBrowseUiRecipe);

  useEffect(() => {
    if (!userId) {
      setMyRecipes([]);
      return;
    }

    const loadMyRecipes = async () => {
      try {
        const apiResponse = await fetch('/api/v1/community/my-recipes');
        const response = await apiResponse.json() as ApiResponse<{ recipes: CommunityRecipe[] }>;

        if (!apiResponse.ok || !response.data) {
          throw new Error(response.error?.message ?? 'Unable to load your recipes.');
        }

        setMyRecipes(response.data.recipes);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Unable to load your recipes.');
      }
    };

    void loadMyRecipes();
  }, [userId]);

  const refreshLinkImportUsage = useCallback(async () => {
    try {
      const apiResponse = await fetch('/api/v1/recipe-imports/usage');
      const response = await apiResponse.json() as ApiResponse<LinkImportUsage>;

      if (!apiResponse.ok || !response.data) {
        throw new Error(response.error?.message ?? 'Unable to load your link imports.');
      }

      setLinkImportUsage(response.data);
    } catch {
      // Pasting recipe text still works, so the page only explains that links cannot be read.
      setLinkImportUsage(null);
    }
  }, []);

  useEffect(() => {
    setLinkImportUsage(undefined);
    if (userId && !isReadingLink) void refreshLinkImportUsage();
  }, [userId, isReadingLink, refreshLinkImportUsage]);

  // A draft only shows on this page, so leaving stops it. A link import keeps going, because it is already used.
  useEffect(() => () => draftController.current?.abort(), []);

  const readRecipeFromLink = async () => {
    const newLinkImport = new AbortController();
    onRecipeSourceChange((previousSource) => ({ ...previousSource, linkImport: newLinkImport }));

    try {
      const apiResponse = await fetch('/api/v1/recipe-imports/tiktok', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoUrl: videoUrl.trim() }),
        signal: newLinkImport.signal,
      });
      const response = await apiResponse.json() as ApiResponse<LinkImportResult>;

      if (!apiResponse.ok || !response.data) {
        throw new Error(response.error?.message ?? 'Unable to read the recipe from this link.');
      }

      // The text is kept, so a failed draft can be tried again without another link import.
      const { importId, coverUrl, ...recipeText } = response.data;
      const cover = coverUrl ? { importId, previewUrl: coverUrl } : null;
      // Signing out clears the running import, so its text never reaches the next user.
      onRecipeSourceChange((previousSource) => previousSource.linkImport === newLinkImport
        ? { ...previousSource, ...recipeText, isTextFromVideo: true, linkCover: cover }
        : previousSource);
      return { recipeText, cover };
    } finally {
      onRecipeSourceChange((previousSource) => previousSource.linkImport === newLinkImport ? { ...previousSource, linkImport: null } : previousSource);
    }
  };

  const createDraft = async () => {
    const controller = new AbortController();
    draftController.current = controller;
    const hasText = Boolean(rawText.trim());
    setSourceUrl(null);
    setDraftStage(hasText ? 'writing-draft' : 'reading-link');
    window.scrollTo({ top: 0 });

    try {
      const { recipeText, cover } = hasText ? { recipeText: { rawText, isSpokenText, spokenLines }, cover: linkCover } : await readRecipeFromLink();
      setDraftStage('writing-draft');

      const apiResponse = await fetch('/api/v1/ai/recipe-drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...recipeText, videoUrl: videoUrl.trim() || undefined }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(draftTimeoutMs)]),
      });
      const response = await apiResponse.json() as RecipeDraftApiResponse;

      if (!apiResponse.ok || !response.data) {
        throw new Error(response.error?.message ?? 'Unable to create a recipe draft.');
      }

      const { draft: importedDraft, suggestedTimes, confirmedFoods } = response.data;
      const newDraft = clearMissingQuantities({ ...importedDraft, stepTimes: suggestedTimes, areTimesChecked: false });
      setDraft({ ...newDraft, ingredients: addDraftDrawings(newDraft.ingredients, confirmedFoods) });
      setSourceUrl(response.data.sourceUrl);
      setDraftPhoto(cover && { kind: 'tiktok', ...cover });
      if (response.data.importWarning) {
        toast.warning(response.data.importWarning, { duration: 6000 });
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;

      setIsTextOpen(true);
      toast.error(error instanceof DOMException && error.name === 'TimeoutError'
        ? 'Creating this recipe draft is taking longer than expected. Try a shorter recipe with only the title, ingredients, and steps.'
        : error instanceof Error ? error.message : 'Unable to create a recipe draft.', { duration: 8000 });
    } finally {
      // A canceled import must not hide the progress of a newer one.
      if (draftController.current === controller) setDraftStage(null);
    }
  };

  const cancelImport = () => {
    linkImport?.abort();
    draftController.current?.abort();
    setDraftStage(null);
  };

  const discardDraft = () => {
    setDraft(null);
    setDraftPhoto(null);
    setSourceUrl(null);
    window.scrollTo({ top: 0 });
  };

  const changeRawText = (value: string) => {
    onRecipeSourceChange((previousSource) => ({ ...previousSource, rawText: value, isTextFromVideo: false, spokenLines: [], isSpokenText: previousSource.isSpokenText && Boolean(value.trim()) }));
  };

  const changeVideoUrl = (value: string) => {
    onRecipeSourceChange((previousSource) => ({
      ...previousSource,
      // Text from one video must not be used for the next one.
      ...(previousSource.isTextFromVideo ? { rawText: '', isSpokenText: false, spokenLines: [], isTextFromVideo: false } : {}),
      videoUrl: value,
      linkCover: null,
    }));
  };

  // The recipe is already saved here, so a photo that fails only shows a warning.
  const addDraftPhoto = async (recipe: CommunityRecipe): Promise<CommunityRecipe> => {
    if (!draftPhoto) {
      toast.success(`${recipe.title} was saved privately to My recipes. Open it to add a photo.`);
      return recipe;
    }

    try {
      const { imageUrl, status } = await savePhoto(recipe.recipeId, draftPhoto);
      toast.success(`${recipe.title} was saved privately to My recipes.`);
      return { ...recipe, imageUrl, status, coverSourceUrl: draftPhoto.kind === 'tiktok' ? recipe.sourceUrl : null };
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'The photo could not be added.';
      toast.warning(`${recipe.title} was saved, but without its photo. ${reason} Open the recipe to add one.`, { duration: 8000 });
      return recipe;
    }
  };

  // The recipe is already saved here too. Only times that the user checked are sent.
  const addDraftTimes = async (recipe: CommunityRecipe, startTimes: (number | null)[]) => {
    if (!draftVideoId || startTimes.every((time) => time === null)) return;

    try {
      await saveStepTimes(`/api/v1/community/recipes/${recipe.recipeId}/step-times`, draftVideoId, recipe.steps, startTimes);
    } catch {
      toast.warning(`${recipe.title} was saved, but without its step times. Open the recipe to mark them.`, { duration: 8000 });
    }
  };

  // The recipe never waits for the admins, so a request that fails only shows a warning.
  const requestNotFoodWords = async (recipe: CommunityRecipe, words: string[]) => {
    if (words.length === 0) return;

    try {
      const apiResponse = await fetch('/api/v1/ingredient-words/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ words }),
      });
      const response = await apiResponse.json() as ApiResponse<{ words: string[] }>;

      if (!apiResponse.ok || !response.data) {
        throw new Error(response.error?.message ?? 'Please mark them again in your next import.');
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Please mark them again in your next import.';
      toast.warning(`${recipe.title} was saved, but the admins were not asked about ${words.map((word) => `“${word}”`).join(', ')}. ${reason}`, { duration: 8000 });
    }
  };

  const saveRecipe = async () => {
    if (!draft) return;

    const newRecipe = {
      title: draft.title.trim(),
      description: draft.description.trim(),
      cuisine: draft.cuisine === 'any' ? null : draft.cuisine,
      cookingTimeMinutes: draft.cookingTimeMinutes,
      difficulty: draft.difficulty,
      ingredients: draft.ingredients.filter((ingredient) => ingredient.name.trim() && !ingredient.isNotFood).map((ingredient) => ({
        name: ingredient.name.trim(),
        quantity: getSavedQuantity(ingredient.quantity),
        isOptional: ingredient.optional,
        drawing: ingredient.drawing,
      })),
      steps: draft.steps.map((step) => step.trim()).filter(Boolean),
      sourceUrl,
    };

    if (!newRecipe.title || newRecipe.ingredients.length === 0 || newRecipe.steps.length === 0) {
      toast.warning('Add a title, at least one ingredient, and one cooking step before saving.');
      return;
    }

    setIsSavingRecipe(true);

    try {
      const apiResponse = await fetch('/api/v1/community/recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRecipe),
      });

      const response = await apiResponse.json() as ApiResponse<{ recipe: CommunityRecipe }>;

      if (!apiResponse.ok || !response.data) {
        throw new Error(response.error?.message ?? 'Unable to save this recipe.');
      }

      // Blank steps are not saved, so their times are left out too.
      if (draft.areTimesChecked) await addDraftTimes(response.data.recipe, draft.stepTimes.filter((_, index) => draft.steps[index].trim()));

      await requestNotFoodWords(response.data.recipe, draft.ingredients.filter(({ isNotFood }) => isNotFood).map(({ name }) => name));

      const recipe = await addDraftPhoto(response.data.recipe);
      setMyRecipes((previousRecipes) => [recipe, ...previousRecipes]);
      setDraft(null);
      setDraftPhoto(null);
      setSourceUrl(null);
      setIsTextOpen(false);
      onRecipeSourceChange(emptyRecipeSource);
      window.scrollTo({ top: 0 });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to save this recipe.');
    } finally {
      setIsSavingRecipe(false);
    }
  };

  const submitForReview = async (recipe: CommunityRecipe) => {
    setBusyRecipeId(recipe.recipeId);

    try {
      const apiResponse = await fetch(`/api/v1/community/recipes/${recipe.recipeId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // A recipe with a source link is only submitted after the user confirms permission.
        body: JSON.stringify({ hasPermission: Boolean(recipe.sourceUrl) }),
      });
      const response = await apiResponse.json() as ApiResponse<{ status: CommunityRecipeStatus }>;

      if (!apiResponse.ok || !response.data) {
        throw new Error(response.error?.message ?? 'Unable to submit this recipe.');
      }

      const { status } = response.data;
      setMyRecipes((previousRecipes) => previousRecipes.map((myRecipe) => myRecipe.recipeId === recipe.recipeId ? { ...myRecipe, status } : myRecipe));
      toast.success(`${recipe.title} was sent to the moderators.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to submit this recipe.');
    } finally {
      setBusyRecipeId(null);
    }
  };

  const deleteMyRecipe = async (recipe: CommunityRecipe) => {
    setBusyRecipeId(recipe.recipeId);

    try {
      const apiResponse = await fetch(`/api/v1/community/recipes/${recipe.recipeId}`, { method: 'DELETE' });
      const response = await apiResponse.json() as ApiResponse<{ deleted: boolean }>;

      if (!apiResponse.ok || !response.data) {
        throw new Error(response.error?.message ?? 'Unable to delete this recipe.');
      }

      setMyRecipes((previousRecipes) => previousRecipes.filter((myRecipe) => myRecipe.recipeId !== recipe.recipeId));
      toast.success(`${recipe.title} was deleted.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to delete this recipe.');
    } finally {
      setBusyRecipeId(null);
    }
  };

  if (!isLoadingUser && !currentUser) {
    return (
      <SignInPrompt
        title="Sign in to see your recipes"
        description="Save your own recipes privately and submit them to the community."
      />
    );
  }

  if (importStage || draft) {
    return (
      <section style={styles.page}>
        <div style={styles.container}>
          {draft && (
            <>
              <Typography.Title level={1} style={{ ...styles.heading, ...(isCompact ? styles.compactHeading : {}) }}>Check your recipe</Typography.Title>
              <p style={styles.intro}>{shownVideoUrl ? 'Compare it with the video and fix anything we got wrong.' : 'Compare it with your text and fix anything we got wrong.'}</p>
            </>
          )}
          {/* The video keeps its place in both views, so it does not stop when the draft arrives. */}
          <div key="workspace" style={styles.workspace}>
            {shownVideoUrl && (draft || getTikTokVideoId(shownVideoUrl)) && (
              <aside style={{ ...styles.video, ...(isCompact ? styles.compactVideo : {}) }}>
                <TikTokPlayer
                  // Checking the times uses its own player, so this one goes back to its cover.
                  key={`${getTikTokVideoId(shownVideoUrl)}-${isCheckingTimes}`}
                  videoUrl={shownVideoUrl}
                  title={draft?.title ?? 'your recipe'}
                  coverUrl={linkCover?.previewUrl}
                  isCompact={isCompact}
                />
                {draft && isTextFromVideo && (
                  <Collapse
                    ghost
                    items={[{ key: 'text', label: 'Text from the video', children: <p style={styles.sourceText}>{rawText}</p> }]}
                  />
                )}
              </aside>
            )}
            <div style={styles.workspaceMain}>
              {draft ? (
                <RecipeDraftEditor
                  draft={draft}
                  photo={draftPhoto}
                  videoUrl={sourceUrl}
                  isSaving={isSavingRecipe}
                  isCompact={isCompact}
                  onChange={(changes) => setDraft((previousDraft) => previousDraft && { ...previousDraft, ...changes })}
                  onCheckTimes={() => setIsCheckingTimes(true)}
                  onPhotoChange={setDraftPhoto}
                  onSave={saveRecipe}
                  onDiscard={discardDraft}
                />
              ) : importStage && (
                <RecipeImportProgress
                  stage={importStage}
                  hasLinkImport={importStage === 'reading-link' || isTextFromVideo}
                  onCancel={cancelImport}
                />
              )}
            </div>
          </div>
          {draft && draftVideoId && isCheckingTimes && (
            <StepTimeEditor
              video={{ platform: 'tiktok', id: draftVideoId }}
              title={draft.title}
              steps={draft.steps}
              initialTimes={draft.stepTimes}
              areSuggested={!draft.areTimesChecked}
              onSave={(stepTimes) => setDraft((previousDraft) => previousDraft && { ...previousDraft, stepTimes, areTimesChecked: true })}
              onClose={() => setIsCheckingTimes(false)}
            />
          )}
        </div>
      </section>
    );
  }

  return (
    <section style={styles.page}>
      <div style={styles.container}>
        <Button
          type="link"
          icon={<ArrowLeftOutlined />}
          onClick={onExploreRecipes}
          style={styles.backButton}
        >
          Back to Explore recipes
        </Button>
        <RecipeImportForm
          videoUrl={videoUrl}
          rawText={rawText}
          isTextOpen={isTextOpen || Boolean(rawText)}
          usage={linkImportUsage}
          importBlock={importBlock}
          isCompact={isCompact}
          onVideoUrlChange={changeVideoUrl}
          onRawTextChange={changeRawText}
          onOpenText={() => setIsTextOpen(true)}
          onSubmit={createDraft}
        />

        <Card style={styles.card}>
          <div style={styles.savedHeader}>
            <Typography.Title level={2} style={styles.savedTitle}>My recipes</Typography.Title>
            <Tag icon={<CheckOutlined />}>{myRecipes.length}</Tag>
          </div>
          {myRecipes.length === 0 ? (
            <Typography.Text type="secondary">Recipes you save privately will appear here.</Typography.Text>
          ) : (
            <List
              itemLayout={isCompact ? 'vertical' : 'horizontal'}
              dataSource={myRecipes}
              renderItem={(recipe, index) => (
                <List.Item
                  actions={[
                    submittableStatuses.includes(recipe.status) && (
                      <Tooltip
                        key="submit"
                        title={currentUser?.emailVerified ? '' : 'Confirm your email first to submit recipes.'}
                      >
                        <Popconfirm
                          title="Can you share this recipe?"
                          description={recipe.coverSourceUrl
                            ? 'Submit it only if the TikTok recipe and its cover photo are yours, or you have the creator\'s permission.'
                            : 'Submit it only if the TikTok recipe is yours or you have the creator\'s permission.'}
                          okText="Yes, submit"
                          disabled={!recipe.sourceUrl || !currentUser?.emailVerified}
                          onConfirm={() => submitForReview(recipe)}
                        >
                          <Button
                            size={isCompact ? 'middle' : 'small'}
                            icon={<SendOutlined />}
                            disabled={!currentUser?.emailVerified}
                            loading={busyRecipeId === recipe.recipeId}
                            onClick={recipe.sourceUrl ? undefined : () => void submitForReview(recipe)}
                          >
                            Submit for review
                          </Button>
                        </Popconfirm>
                      </Tooltip>
                    ),
                    <Popconfirm
                      key="delete"
                      title="Delete this recipe?"
                      description="This cannot be undone."
                      okText="Delete"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => deleteMyRecipe(recipe)}
                    >
                      <Button
                        size={isCompact ? 'middle' : 'small'}
                        danger
                        type="text"
                        icon={<DeleteOutlined />}
                        aria-label={`Delete ${recipe.title}`}
                      />
                    </Popconfirm>,
                  ].filter(Boolean)}
                >
                  <List.Item.Meta
                    title={(
                      <Space wrap>
                        <Typography.Link onClick={() => onSelectRecipe(myUiRecipes[index])}>{recipe.title}</Typography.Link>
                        <Tag color={recipeStatusDetails[recipe.status].color}>{recipeStatusDetails[recipe.status].label}</Tag>
                      </Space>
                    )}
                    description={(
                      <>
                        {`${recipe.ingredients.length} ingredients · ${recipe.steps.length} steps`}
                        <p style={styles.statusNote}>{recipeStatusDetails[recipe.status].note}</p>
                      </>
                    )}
                  />
                </List.Item>
              )}
            />
          )}
        </Card>
      </div>
    </section>
  );
};

export default MyRecipesPage;
