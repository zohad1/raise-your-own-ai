import type { Voice } from './mind.ts';

/** How much higher the creature speaks than its owner. */
const HIGHER = 1.55;
/** Length of the pieces that the voice is cut into, and how far each may move, in seconds. */
const PIECE = 0.03;
const SEARCH = 0.008;

/** Cuts the silence at both ends, and leaves a little room around the word. */
export function trim(samples: Float32Array<ArrayBuffer>, rate: number): Float32Array<ArrayBuffer> {
  const size = Math.round(rate * 0.02);
  const loud: number[] = [];
  for (let i = 0; i + size <= samples.length; i += size) {
    let sum = 0;
    for (let j = i; j < i + size; j++) sum += (samples[j] as number) ** 2;
    loud.push(Math.sqrt(sum / size));
  }
  const limit = Math.max(0.008, 0.12 * Math.max(0, ...loud));
  const first = loud.findIndex((one) => one > limit);
  if (first < 0) return new Float32Array(0);
  const last = loud.findLastIndex((one) => one > limit);
  return samples.slice(Math.max(0, first - 3) * size, Math.min(loud.length, last + 6) * size);
}

/**
 * Makes a voice smaller: higher, but not faster. First the sound is made longer by repeating short
 * pieces where they fit best, and then it is squeezed back to its old length.
 */
export function small(samples: Float32Array<ArrayBuffer>, rate: number): Float32Array<ArrayBuffer> {
  const piece = Math.round(rate * PIECE) & ~1;
  const half = piece / 2;
  const reach = Math.round(rate * SEARCH);
  if (samples.length < piece * 2) return samples;
  const long = new Float32Array(Math.ceil(samples.length * HIGHER) + piece);
  const window = Float32Array.from(
    { length: piece },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / piece),
  );
  const at = (i: number) => samples[i] ?? 0;

  let before = 0;
  for (let out = 0; out + piece < long.length; out += half) {
    const wanted = Math.round(out / HIGHER);
    let from = wanted;
    if (out > 0) {
      // The piece should continue where the last one stopped, so that the waves meet.
      let best = Number.NEGATIVE_INFINITY;
      for (let move = -reach; move <= reach; move += 2) {
        let fit = 0;
        for (let i = 0; i < half; i += 4) fit += at(wanted + move + i) * at(before + half + i);
        if (fit > best) {
          best = fit;
          from = wanted + move;
        }
      }
    }
    for (let i = 0; i < piece; i++) {
      long[out + i] = (long[out + i] as number) + at(from + i) * (window[i] as number);
    }
    before = from;
  }

  return Float32Array.from({ length: samples.length }, (_, i) => {
    const place = i * HIGHER;
    const low = Math.floor(place);
    const part = place - low;
    return (long[low] ?? 0) * (1 - part) + (long[low + 1] ?? 0) * part;
  });
}

/** Makes every word about equally loud, and stores it in half the space. */
export function toVoice(samples: Float32Array<ArrayBuffer>, rate: number): Voice {
  const top = samples.reduce((most, one) => Math.max(most, Math.abs(one)), 1e-4);
  return { rate, samples: Int16Array.from(samples, (one) => (one / top) * 0.9 * 32767) };
}

export const fromVoice = ({ samples }: Voice) => Float32Array.from(samples, (one) => one / 32768);
