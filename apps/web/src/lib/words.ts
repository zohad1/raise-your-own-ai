import type { Word } from '@raise/mind';

/** A word that was only spoken has no letters. */
export const nameOf = (word: Word) => word.text || 'your spoken word';

export const count = (number: number, one: string, many = `${one}s`) =>
  `${number} ${number === 1 ? one : many}`;
