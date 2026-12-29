import type { Look, Voice, Word } from './mind.ts';
import type { Vector } from './vector.ts';

/** What a creature gives to another one: its name and everything that it knows. */
export interface Lunchbox {
  name: string;
  words: Word[];
}

/** The first line of a file, so that a wrong file is noticed. */
const MARK = 'raise-1\n';
/** Limits for files from strangers. */
const MOST_WORDS = 500;
const FEATURE = 256;

interface Header {
  name: string;
  words: {
    id: string;
    text: string;
    learned: number;
    from: string;
    voice: { rate: number; length: number } | null;
    looks: { picture: string; colour: [number, number, number] }[];
  }[];
}

/** One line of text, then a description as JSON, then all numbers and sounds without gaps. */
export function pack({ name, words }: Lunchbox): Uint8Array<ArrayBuffer> {
  const header: Header = {
    name,
    words: words.map(({ id, text, learned, from, voice, looks }) => ({
      id,
      text,
      learned,
      from,
      voice: voice && { rate: voice.rate, length: voice.samples.length },
      looks: looks.map(({ picture, colour }) => ({ picture, colour })),
    })),
  };
  const head = new TextEncoder().encode(`${MARK}${JSON.stringify(header)}\n`);
  const parts: Uint8Array[] = [head, new Uint8Array((4 - (head.length % 4)) % 4)];
  for (const { looks } of words) {
    for (const { feature } of looks) parts.push(new Uint8Array(feature.slice().buffer));
  }
  for (const { voice } of words)
    if (voice) parts.push(new Uint8Array(voice.samples.slice().buffer));
  const all = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let place = 0;
  for (const part of parts) {
    all.set(part, place);
    place += part.length;
  }
  return all;
}

const isText = (value: unknown, most: number): value is string =>
  typeof value === 'string' && value.length <= most;

/** Null if the file is damaged, or is something else. Nothing in it is trusted. */
export function unpack(bytes: Uint8Array<ArrayBuffer>): Lunchbox | null {
  try {
    const lines = [bytes.indexOf(10), 0] as [number, number];
    lines[1] = bytes.indexOf(10, lines[0] + 1);
    const text = new TextDecoder().decode(bytes.subarray(0, lines[1]));
    if (!text.startsWith(MARK)) return null;
    const header = JSON.parse(text.slice(MARK.length)) as Header;
    if (!isText(header.name, 40) || header.words.length > MOST_WORDS) return null;

    let place = Math.ceil((lines[1] + 1) / 4) * 4;
    const take = (size: number) => {
      if (!(size >= 0) || place + size > bytes.length) throw new Error('The file is too short.');
      const part = bytes.slice(place, place + size);
      place += size;
      return part.buffer;
    };
    const words = header.words.map((word): Word => {
      const looks = word.looks.map((look): Look => {
        const feature: Vector = new Float32Array(take(FEATURE * 4));
        const colour = look.colour.map(Number) as Look['colour'];
        if (
          !feature.every(Number.isFinite) ||
          !colour.every(Number.isFinite) ||
          colour.length !== 3
        ) {
          throw new Error('Not a number.');
        }
        // Only pictures inside of the file, never an address in the internet.
        const picture = /^data:image\/(webp|jpeg|png);base64,/.test(look.picture)
          ? look.picture
          : '';
        return { feature, colour, picture };
      });
      if (
        !isText(word.id, 60) ||
        !isText(word.text, 60) ||
        !isText(word.from, 40) ||
        !looks.length
      ) {
        throw new Error('Not a word.');
      }
      return {
        id: word.id,
        text: word.text,
        learned: Number(word.learned) || 0,
        from: word.from,
        voice: null,
        looks,
      };
    });
    header.words.forEach(({ voice }, i) => {
      if (!voice) return;
      const { rate, length } = voice;
      if (!(rate >= 8000 && rate <= 48_000)) throw new Error('Not a voice.');
      (words[i] as Word).voice = {
        rate,
        samples: new Int16Array(take(length * 2)),
      } satisfies Voice;
    });
    return { name: header.name, words };
  } catch {
    return null;
  }
}
