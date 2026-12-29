import type { Word } from './mind.ts';

/** The creature gets a new part of its body with these numbers of words. */
const STEPS = [0, 1, 3, 6, 10, 15, 25, 40] as const;

export interface Body {
  /** 0 for the hatchling, up to 7. */
  stage: number;
  /** Words until the next stage, or null when it is grown. */
  next: number | null;
  /** Colours of fur, belly and horns, as CSS. They come from the things that it was shown. */
  colours: [string, string, string];
}

/** Before it has seen anything, it has no colour of its own. */
const PALE: Body['colours'] = ['hsl(30 25% 86%)', 'hsl(30 30% 94%)', 'hsl(30 20% 70%)'];

function hsl([red, green, blue]: readonly [number, number, number]) {
  const [r, g, b] = [red / 255, green / 255, blue / 255];
  const [top, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  const spread = top - low;
  const light = (top + low) / 2;
  const strong = spread === 0 ? 0 : spread / (1 - Math.abs(2 * light - 1));
  let hue = 0;
  if (spread > 0) {
    if (top === r) hue = ((g - b) / spread + 6) % 6;
    else if (top === g) hue = (b - r) / spread + 2;
    else hue = (r - g) / spread + 4;
  }
  return { hue: hue * 60, strong, light };
}

/**
 * The fur has the colour that was seen most. Grey things have no colour, so they do not count. Fur
 * and horns are always far enough apart to look good, whatever the owner has at home.
 */
function coloursOf(words: readonly Word[]): Body['colours'] {
  const bins = new Array<number>(12).fill(0);
  for (const word of words) {
    for (const look of word.looks) {
      const { hue, strong } = hsl(look.colour);
      const bin = Math.floor(hue / 30) % 12;
      bins[bin] = (bins[bin] as number) + strong / word.looks.length;
    }
  }
  const order = bins.map((sum, bin) => ({ sum, hue: bin * 30 + 15 })).sort((a, b) => b.sum - a.sum);
  const [first, ...rest] = order;
  if (!first || first.sum < 0.12) return PALE;
  const apart = (hue: number) =>
    Math.min(Math.abs(hue - first.hue), 360 - Math.abs(hue - first.hue));
  const second =
    rest.find((one) => one.sum > 0.12 && apart(one.hue) >= 60)?.hue ?? (first.hue + 150) % 360;
  return [`hsl(${first.hue} 62% 62%)`, `hsl(${first.hue} 70% 86%)`, `hsl(${second} 75% 48%)`];
}

export function bodyOf(words: readonly Word[]): Body {
  const count = words.length;
  const stage = STEPS.findLastIndex((step) => count >= step);
  const next = STEPS[stage + 1];
  return { stage, next: next === undefined ? null : next - count, colours: coloursOf(words) };
}
