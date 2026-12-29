import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Eye, PLACES, SIDE } from '../src/eye.ts';

const file = (name: string) => readFileSync(`${import.meta.dirname}/../files/${name}`);

/** A round thing in one colour, on a striped table. */
function picture(colour: [number, number, number], x0: number) {
  const pixels = new Uint8ClampedArray(SIDE * SIDE * 4);
  for (let i = 0; i < SIDE * SIDE; i++) {
    const [x, y] = [i % SIDE, Math.floor(i / SIDE)];
    const inside = Math.hypot(x - x0, y - 80) < 34;
    pixels.set(inside ? [...colour, 255] : [120 + (x % 16), 110, 90, 255], i * 4);
  }
  return pixels;
}

describe('Eye', async () => {
  const eye = await Eye.open(file('eye.wasm'), file('eye.bin'));

  it('looks at the thing and not at the table', () => {
    const { feature, weights } = eye.look(picture([210, 40, 40], 80));
    expect(Math.hypot(...feature)).toBeCloseTo(1);
    const inside = weights.reduce((sum, weight, i) => {
      const far = Math.hypot((i % PLACES) - 4.5, Math.floor(i / PLACES) - 4.5);
      return far < 3.2 ? sum + weight : sum;
    }, 0);
    expect(inside / weights.reduce((sum, weight) => sum + weight, 0)).toBeGreaterThan(0.9);
  });

  it('sees the same thing when it has moved a little', () => {
    const alike = (a: Float32Array, b: Float32Array) =>
      a.reduce((sum, value, i) => sum + value * (b[i] ?? 0), 0);
    const here = eye.look(picture([210, 40, 40], 80)).feature;
    const moved = eye.look(picture([210, 40, 40], 90)).feature;
    const other = eye.look(picture([40, 60, 210], 80)).feature;
    expect(alike(here, moved)).toBeGreaterThan(alike(here, other));
  });

  it('refuses a damaged file and a wrong picture', async () => {
    await expect(Eye.open(file('eye.wasm'), file('eye.bin').subarray(0, 1000))).rejects.toThrow();
    expect(() => eye.look(new Uint8Array(10))).toThrow();
  });
});
