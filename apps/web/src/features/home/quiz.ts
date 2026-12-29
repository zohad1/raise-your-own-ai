import type { Thought, Word } from '@raise/mind';

export const QUIZ_NEEDS = 3;
const ROUNDS = 5;

/** "Show me the cup!" The creature asks, and its owner brings the thing. */
export interface Quiz {
  asked: Word[];
  round: number;
  found: number;
  /** Something else that it recognised instead. */
  wrong: Word | null;
}

export function newQuiz(words: readonly Word[]): Quiz {
  const asked = words
    .map((word) => ({ word, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, ROUNDS)
    .map(({ word }) => word);
  return { asked, round: 0, found: 0, wrong: null };
}

export const targetOf = (quiz: Quiz) => quiz.asked[quiz.round] ?? null;

export const next = (quiz: Quiz, found: boolean): Quiz => ({
  ...quiz,
  round: quiz.round + 1,
  found: quiz.found + (found ? 1 : 0),
  wrong: null,
});

/**
 * What a thought means for the game. The same quiz comes back if nothing has changed. The creature
 * expects its target, so a likely one is enough. To say that something is wrong it has to be sure.
 */
export function judge(quiz: Quiz, thought: Thought): Quiz {
  const target = targetOf(quiz);
  const best = thought.words[0]?.word;
  if (!target || !best || thought.kind === 'new') return quiz;
  if (best.id === target.id) return next(quiz, true);
  const same = best.id === quiz.wrong?.id || best.id === quiz.asked[quiz.round - 1]?.id;
  return same || thought.kind !== 'sure' ? quiz : { ...quiz, wrong: best };
}
