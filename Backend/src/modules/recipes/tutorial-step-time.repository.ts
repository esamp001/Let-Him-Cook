import { db } from '../../database/knex.js';
import type { TutorialStepTime } from './interfaces/TutorialStepTime.js';
import type { TutorialStepTimeRow } from './interfaces/TutorialStepTimeRow.js';
import type { TutorialStepTimes } from './interfaces/TutorialStepTimes.js';

export const findTutorialStepTimes = async (mealId: string): Promise<TutorialStepTimes> => {
  const rows = await db('tutorial_step_times')
    .select<TutorialStepTimeRow[]>('video_id', 'step_position', 'step_text', 'start_seconds')
    .where({ meal_id: mealId })
    .orderBy('step_position');

  return {
    videoId: rows[0]?.video_id ?? null,
    stepTimes: rows.map((row) => ({ position: row.step_position, text: row.step_text, startSeconds: Number(row.start_seconds) })),
  };
};

// Replaces every time of the recipe, so a cleared step loses its old time.
export const replaceTutorialStepTimes = async (mealId: string, videoId: string, stepTimes: TutorialStepTime[]): Promise<void> => {
  await db.transaction(async (transaction) => {
    await transaction('tutorial_step_times').where({ meal_id: mealId }).delete();

    if (stepTimes.length === 0) return;

    await transaction('tutorial_step_times').insert(stepTimes.map(({ position, text, startSeconds }) => ({
      meal_id: mealId,
      step_position: position,
      video_id: videoId,
      step_text: text,
      start_seconds: startSeconds,
    })));
  });
};
