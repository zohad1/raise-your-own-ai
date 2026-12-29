import type { Word } from '@raise/mind';
import { openDB } from 'idb';

export interface Creature {
  name: string;
  born: number;
  words: Word[];
  /** Where it looks: through the camera, or at the table with toys. */
  place: 'camera' | 'table';
}

const open = () =>
  openDB('raise', 1, {
    upgrade(db) {
      db.createObjectStore('creature');
    },
  });

export const load = async (): Promise<Creature | null> =>
  (await (await open()).get('creature', 'mine')) ?? null;
export const save = async (creature: Creature) => (await open()).put('creature', creature, 'mine');
export const forget = async () => (await open()).delete('creature', 'mine');
