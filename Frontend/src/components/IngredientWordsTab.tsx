import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Button, List, Select, Spin, message } from 'antd';
import { culinaryPalette } from '../theme/themeConfig';
import type { IngredientWordStatus } from '../types/community';
import type { ApiResponse } from '../types/interfaces/ApiResponse';
import type { IngredientWordItem } from '../types/interfaces/IngredientWordItem';
import type { IngredientWordsTabProps } from '../types/interfaces/IngredientWordsTabProps';

const wordFilterOptions = [
  { value: 'requested', label: 'Needs a decision' },
  { value: 'not_food', label: 'Not an ingredient' },
  { value: 'food', label: 'Food' },
] as const;

const styles: Record<string, CSSProperties> = {
  intro: {
    margin: '0 0 16px',
    color: culinaryPalette.textSecondary
  },
  filter: {
    minWidth: 240,
    marginBottom: 16
  },
  word: {
    overflowWrap: 'anywhere'
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    padding: 48
  }
};

export const IngredientWordsTab = ({ isCompact }: IngredientWordsTabProps) => {
  const [wordFilter, setWordFilter] = useState<IngredientWordStatus>('requested');
  const [words, setWords] = useState<IngredientWordItem[]>([]);
  const [isLoadingWords, setIsLoadingWords] = useState(false);
  const [busyWord, setBusyWord] = useState<string | null>(null);

  const loadWords = useCallback(async () => {
    setIsLoadingWords(true);

    try {
      const apiResponse = await fetch(`/api/v1/moderation/ingredient-words?status=${wordFilter}`);
      const response = await apiResponse.json() as ApiResponse<{ words: IngredientWordItem[] }>;

      if (!apiResponse.ok || !response.data) {
        throw new Error(response.error?.message ?? 'Unable to load the requested words.');
      }

      setWords(response.data.words);
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Unable to load the requested words.');
    } finally {
      setIsLoadingWords(false);
    }
  }, [wordFilter]);

  useEffect(() => {
    void loadWords();
  }, [loadWords]);

  const handleDecide = async (word: string, status: Exclude<IngredientWordStatus, 'requested'>) => {
    setBusyWord(word);

    try {
      const apiResponse = await fetch(`/api/v1/moderation/ingredient-words/${encodeURIComponent(word)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const response = await apiResponse.json() as ApiResponse<{ status: IngredientWordStatus }>;

      if (!apiResponse.ok || !response.data) {
        throw new Error(response.error?.message ?? 'Unable to save this decision.');
      }

      setWords((previousWords) => previousWords.filter((previousWord) => previousWord.word !== word));
      message.success(status === 'food' ? `“${word}” stays in imports.` : `“${word}” is now left out of imports.`);
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Unable to save this decision.');
    } finally {
      setBusyWord(null);
    }
  };

  return (
    <>
      <p style={styles.intro}>Creators marked these names as not an ingredient. Your decision applies to every user’s next import.</p>
      <Select
        value={wordFilter}
        options={[...wordFilterOptions]}
        onChange={(value: IngredientWordStatus) => setWordFilter(value)}
        aria-label="Filter words by decision"
        style={styles.filter}
      />
      {isLoadingWords ? (
        <div style={styles.loading}>
          <Spin />
        </div>
      ) : (
        <List
          itemLayout={isCompact ? 'vertical' : 'horizontal'}
          dataSource={words}
          locale={{ emptyText: 'No words here.' }}
          renderItem={({ word, status, requestCount }) => (
            <List.Item
              actions={[
                ...(status !== 'not_food' ? [
                  <Button
                    key="not-food"
                    size={isCompact ? 'middle' : 'small'}
                    disabled={busyWord === word}
                    onClick={() => void handleDecide(word, 'not_food')}
                  >
                    Not an ingredient
                  </Button>,
                ] : []),
                ...(status !== 'food' ? [
                  <Button
                    key="food"
                    size={isCompact ? 'middle' : 'small'}
                    disabled={busyWord === word}
                    onClick={() => void handleDecide(word, 'food')}
                  >
                    It is food
                  </Button>,
                ] : []),
              ]}
            >
              <List.Item.Meta
                title={<span style={styles.word}>{word}</span>}
                description={`Requested by ${requestCount} ${requestCount === 1 ? 'user' : 'users'}`}
              />
            </List.Item>
          )}
        />
      )}
    </>
  );
};
