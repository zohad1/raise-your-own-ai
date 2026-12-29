import { describe, expect, it } from 'vitest';
import { fromVoice, small, toVoice, trim } from '../src/index.ts';

const RATE = 16_000;
const tone = (hertz: number, seconds: number, loud = 0.5) =>
  Float32Array.from(
    { length: seconds * RATE },
    (_, i) => loud * Math.sin((2 * Math.PI * hertz * i) / RATE),
  );

/** Counts how often the wave crosses zero upwards. */
function pitch(samples: Float32Array) {
  let count = 0;
  for (let i = 1; i < samples.length; i++) {
    if ((samples[i - 1] as number) < 0 && (samples[i] as number) >= 0) count += 1;
  }
  return count / (samples.length / RATE);
}

describe('voice', () => {
  it('cuts the silence around a word', () => {
    const quiet = new Float32Array(RATE);
    const all = Float32Array.from([...quiet, ...tone(200, 0.5), ...quiet]);
    const cut = trim(all, RATE);
    expect(cut.length / RATE).toBeGreaterThan(0.5);
    expect(cut.length / RATE).toBeLessThan(0.75);
    expect(trim(quiet, RATE)).toHaveLength(0);
  });

  it('makes a voice higher but not shorter', () => {
    const before = tone(180, 1);
    const after = small(before, RATE);
    expect(after).toHaveLength(before.length);
    const middle = after.slice(RATE * 0.1, RATE * 0.9);
    expect(pitch(middle) / 180).toBeGreaterThan(1.45);
    expect(pitch(middle) / 180).toBeLessThan(1.65);
    const loud = Math.max(...middle);
    expect(loud).toBeGreaterThan(0.35);
    expect(loud).toBeLessThan(0.65);
  });

  it('makes quiet words as loud as others', () => {
    const loud = (samples: Float32Array) => Math.max(...samples);
    expect(loud(fromVoice(toVoice(tone(200, 0.2, 0.05), RATE)))).toBeCloseTo(0.9, 1);
  });
});
