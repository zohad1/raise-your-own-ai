import { MAYBE, type Mind, type Word } from './mind.ts';
import { average, unit, type Vector } from './vector.ts';

/** Pictures that are looked at together. One blurred picture then does not matter. */
const TOGETHER = 4;
/** It does not say the same word again and again while the thing stays there. */
const QUIET = 8000;

/** Watches all the time, and speaks up when it recognises something. */
export class Gaze {
  #recent: Vector[] = [];
  #said: { id: string; at: number } | null = null;
  #gone = 0;

  /** The last few pictures as one. */
  get feature(): Vector | null {
    return this.#recent.length ? unit(average(this.#recent)) : null;
  }

  /** Takes what the eye has seen. Gives a word when it is sure, and has not just said it. */
  see(feature: Vector, mind: Mind, now: number): Word | null {
    this.#recent.push(feature);
    if (this.#recent.length > TOGETHER) this.#recent.shift();
    if (this.#recent.length < TOGETHER) return null;

    const thought = mind.think(this.feature as Vector);
    const best = thought.words[0];
    if (!best || best.likeness < MAYBE) {
      this.#gone += 1;
      if (this.#gone >= TOGETHER) this.#said = null;
      return null;
    }
    this.#gone = 0;
    // The newest picture alone has to agree, so that it does not name what was there before.
    const latest = mind.think(feature).words[0];
    if (thought.kind !== 'sure' || latest?.word.id !== best.word.id) return null;
    if (this.#said?.id === best.word.id && now - this.#said.at < QUIET) {
      this.#said.at = now;
      return null;
    }
    this.#said = { id: best.word.id, at: now };
    return best.word;
  }

  /** After learning, the thing in front of it is no news. */
  heard(id: string, now: number) {
    this.#said = { id, at: now };
  }
}
