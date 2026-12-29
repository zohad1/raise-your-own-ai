import { average, dot, unit, type Vector } from './vector.ts';

/** One time that the creature was shown a thing. */
export interface Look {
  /** What the eye made of it: 256 numbers. */
  feature: Vector;
  /** A small picture of what it paid attention to, as a data address. */
  picture: string;
  /** Average colour of the thing: red, green and blue from 0 to 255. */
  colour: [number, number, number];
}

/** The sound of a word, spoken by the owner. */
export interface Voice {
  rate: number;
  samples: Int16Array<ArrayBuffer>;
}

export interface Word {
  id: string;
  /** Written form. Empty if the owner has only said it. */
  text: string;
  voice: Voice | null;
  looks: Look[];
  learned: number;
  /** Name of the creature that taught it, or empty if it was the owner. */
  from: string;
}

/**
 * From these likenesses on, the creature says a word, or asks whether it is right. They were chosen
 * with `npm run measure`. A likeness of 1 is the same picture, and 0 is as unlike as two things
 * usually are.
 */
export const SURE = 0.55;
export const MAYBE = 0.4;

export interface Thought {
  kind: 'sure' | 'maybe' | 'new';
  /** All words, the likeliest first. */
  words: { word: Word; likeness: number }[];
}

/** More looks than this do not help, and the memory of a phone is not endless. */
const MOST_LOOKS = 12;

export class Mind {
  readonly words: readonly Word[];
  readonly #centre: Vector;
  readonly #ideas: Vector[];

  /** `centre` is what an average thing looks like. Only the difference from it says something. */
  constructor(words: readonly Word[], centre: Vector) {
    this.words = words;
    this.#centre = centre;
    this.#ideas = words.map((word) => this.#idea(average(word.looks.map((look) => look.feature))));
  }

  #idea(feature: Vector): Vector {
    return unit(feature.map((value, i) => value - (this.#centre[i] as number)));
  }

  think(feature: Vector): Thought {
    const seen = this.#idea(feature);
    const words = this.words
      .map((word, i) => ({ word, likeness: dot(seen, this.#ideas[i] as Vector) }))
      .sort((a, b) => b.likeness - a.likeness);
    const best = words[0]?.likeness ?? 0;
    return { kind: best >= SURE ? 'sure' : best >= MAYBE ? 'maybe' : 'new', words };
  }

  /** How alike two words are for the creature. */
  likeness(a: number, b: number): number {
    return dot(this.#ideas[a] as Vector, this.#ideas[b] as Vector);
  }

  /** The two words that it could mix up most easily, or null if all are far apart. */
  confusion(): { a: Word; b: Word; likeness: number } | null {
    let worst: { a: Word; b: Word; likeness: number } | null = null;
    for (let i = 0; i < this.words.length; i++) {
      for (let j = i + 1; j < this.words.length; j++) {
        const likeness = this.likeness(i, j);
        if (likeness > (worst?.likeness ?? MAYBE)) {
          worst = { a: this.words[i] as Word, b: this.words[j] as Word, likeness };
        }
      }
    }
    return worst;
  }
}

/** Adds a look to a word. When there are too many, the one goes that says the least new. */
export function addLook(word: Word, look: Look): Word {
  const looks = [...word.looks, look];
  if (looks.length > MOST_LOOKS) {
    let dullest = 0;
    let most = -1;
    looks.forEach((one, i) => {
      const nearest = Math.max(
        ...looks.map((other, j) => (i === j ? -1 : dot(one.feature, other.feature))),
      );
      if (nearest > most) {
        most = nearest;
        dullest = i;
      }
    });
    looks.splice(dullest, 1);
  }
  return { ...word, looks };
}

const same = (a: string, b: string) =>
  a.trim() !== '' && a.trim().localeCompare(b.trim(), undefined, { sensitivity: 'base' }) === 0;

export const findWord = (words: readonly Word[], text: string) =>
  words.find((word) => same(word.text, text)) ?? null;

/** What one creature learns from another. Words that both know get the looks of both. */
export function learnFrom(mine: readonly Word[], theirs: readonly Word[], friend: string) {
  let words = [...mine];
  let fresh = 0;
  let better = 0;
  for (const word of theirs) {
    const known = findWord(words, word.text) ?? words.find((one) => one.id === word.id);
    if (!known) {
      words.push({ ...word, from: word.from || friend });
      fresh += 1;
      continue;
    }
    const looks = new Set(known.looks.map((look) => look.feature.join()));
    const extra = word.looks.filter((look) => !looks.has(look.feature.join()));
    if (extra.length === 0) continue;
    better += 1;
    const grown = extra.reduce(addLook, known);
    words = words.map((one) => (one.id === known.id ? grown : one));
  }
  return { words, fresh, better };
}
