import type { Mind, Thought, Word } from './mind.ts';
import { average, dot, unit, type Vector } from './vector.ts';

/** Pictures that are looked at together. One blurred picture then does not matter. */
const TOGETHER = 4;
/**
 * Pictures at least this alike show the same thing. In the test pictures, 98% of those from one
 * moment are above it, and 99% of those of two things are below.
 */
const SAME = 0.9;
/** So many looks at a thing that it is not sure about, until it asks. */
const PONDER = 8;
/** It does not say the same word again and again while the thing stays there. */
const QUIET = 8000;

export interface Guess {
  word: Word;
  /** False if it asks, instead of saying it. */
  sure: boolean;
}

/** Watches all the time, and speaks up when it recognises something. */
export class Gaze<Seen extends { feature: Vector }> {
  #moment: Seen[] = [];
  #said: { id: string; at: number } | null = null;
  #gone = 0;
  #doubt = { id: '', times: 0 };

  /** The last pictures of the thing that is there now. Never one of what was there before. */
  get moment(): readonly Seen[] {
    return this.#moment;
  }

  /** Looks at everything afresh. */
  blink() {
    this.#moment = [];
  }

  /** True when it has looked long enough to know what is there. */
  get steady(): boolean {
    return this.#moment.length === TOGETHER;
  }

  /** What it makes of this moment, or null if it has not looked long enough. */
  think(mind: Mind): Thought | null {
    if (!this.steady) return null;
    return mind.think(unit(average(this.#moment.map((seen) => seen.feature))));
  }

  /** Takes a picture that the eye has seen. */
  look(seen: Seen) {
    const last = this.#moment.at(-1);
    if (last && dot(last.feature, seen.feature) < SAME) this.#moment = [];
    this.#moment = [...this.#moment, seen].slice(-TOGETHER);
  }

  /** Gives a word when there is something to say that it has not just said. */
  speak(mind: Mind, now: number): Guess | null {
    const thought = this.think(mind);
    const word = thought?.words[0]?.word;
    if (!thought) return null;
    if (!word || thought.kind === 'new') {
      this.#gone += 1;
      if (this.#gone >= TOGETHER) this.#said = null;
      return null;
    }
    this.#gone = 0;
    const sure = thought.kind === 'sure';
    this.#doubt = { id: word.id, times: this.#doubt.id === word.id ? this.#doubt.times + 1 : 1 };
    if (this.#said?.id === word.id && now - this.#said.at < QUIET) {
      this.#said.at = now;
      return null;
    }
    if (!sure && this.#doubt.times < PONDER) return null;
    this.heard(word.id, now);
    return { word, sure };
  }

  /** After learning, the thing in front of it is no news. */
  heard(id: string, now: number) {
    this.#said = { id, at: now };
    this.#doubt = { id, times: 0 };
  }
}
