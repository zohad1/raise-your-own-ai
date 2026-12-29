import {
  addLook,
  findWord,
  type Look,
  learnFrom,
  Mind,
  unpack,
  type Vector,
  type Voice,
  type Word,
} from '@raise/mind';
import { create } from 'zustand';
import type { Creature } from './lib/memory.ts';
import * as memory from './lib/memory.ts';
import { loadCentre } from './lib/sight.ts';

interface State {
  ready: boolean;
  creature: Creature | null;
  centre: Vector;
  mind: Mind;
}

const nothing: Vector = new Float32Array(256);

export const useStore = create<State>(() => ({
  ready: false,
  creature: null,
  centre: nothing,
  mind: new Mind([], nothing),
}));

const { getState: get, setState: set } = useStore;

export async function wake() {
  const [centre, creature] = await Promise.all([loadCentre(), memory.load().catch(() => null)]);
  set({ centre, creature, mind: new Mind(creature?.words ?? [], centre), ready: true });
}

function keep(creature: Creature) {
  set({ creature, mind: new Mind(creature.words, get().centre) });
  // In a private window nothing can be saved. The creature then lives until the page is closed.
  void memory.save(creature).catch(() => undefined);
}

export const hatch = (name: string, place: Creature['place']) =>
  keep({ name, born: Date.now(), words: [], place });

export function goTo(place: Creature['place']) {
  const { creature } = get();
  if (creature) keep({ ...creature, place });
}

export async function startOver() {
  await memory.forget().catch(() => undefined);
  set({ creature: null, mind: new Mind([], get().centre) });
}

export function rename(name: string) {
  const { creature } = get();
  if (creature && name.trim()) keep({ ...creature, name: name.trim() });
}

const change = (id: string, edit: (word: Word) => Word) => {
  const { creature } = get();
  if (!creature) return;
  keep({ ...creature, words: creature.words.map((word) => (word.id === id ? edit(word) : word)) });
};

export const showAgain = (id: string, look: Look) => change(id, (word) => addLook(word, look));

/** Teaches a word. If it is known already, the look is added to it. */
export function teach(text: string, voice: Voice | null, look: Look): Word | null {
  const { creature } = get();
  if (!creature) return null;
  const known = findWord(creature.words, text);
  if (known) {
    change(known.id, (word) => ({ ...addLook(word, look), voice: voice ?? word.voice }));
    return known;
  }
  const word: Word = {
    id: crypto.randomUUID(),
    text: text.trim(),
    voice,
    looks: [look],
    learned: Date.now(),
    from: '',
  };
  keep({ ...creature, words: [...creature.words, word] });
  return word;
}

export const write = (id: string, text: string) =>
  change(id, (word) => ({ ...word, text: text.trim() }));

export function unlearn(id: string) {
  const { creature } = get();
  if (creature) keep({ ...creature, words: creature.words.filter((word) => word.id !== id) });
}

/** Null if the file is not from a creature. */
export function meet(file: Uint8Array<ArrayBuffer>) {
  const { creature } = get();
  const friend = unpack(file);
  if (!creature || !friend) return null;
  const { words, fresh, better } = learnFrom(creature.words, friend.words, friend.name);
  keep({ ...creature, words });
  return { name: friend.name, fresh, better };
}
