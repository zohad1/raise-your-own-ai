import { describe, expect, it } from 'vitest';
import {
  addLook,
  bodyOf,
  findWord,
  Gaze,
  type Look,
  learnFrom,
  Mind,
  mapOf,
  pack,
  unit,
  unpack,
  type Vector,
  type Word,
} from '../src/index.ts';

const centre: Vector = new Float32Array(256).fill(0.01);

/** Things are directions. `near` moves one a little towards another. */
function feature(thing: number, near = 0, other = 0): Vector {
  const one = new Float32Array(256).fill(0.01);
  one[thing] = 1;
  one[other] = (one[other] as number) + near;
  return unit(one);
}
const look = (seen: Vector, colour: Look['colour'] = [200, 40, 40]): Look => ({
  feature: seen,
  colour,
  picture: 'data:image/webp;base64,AAAA',
});
const word = (text: string, ...looks: Look[]): Word => ({
  id: text,
  text,
  voice: null,
  looks,
  learned: 1,
  from: '',
});
const cup = word('cup', look(feature(1)));
const key = word('key', look(feature(2)));

describe('Mind', () => {
  it('knows a thing that it was shown, and asks when it is not sure', () => {
    const mind = new Mind([cup, key], centre);
    expect(mind.think(feature(1, 0.3, 9))).toMatchObject({
      kind: 'sure',
      words: [{ word: cup }, { word: key }],
    });
    expect(mind.think(feature(9, 0.5, 1)).kind).toBe('maybe');
    expect(mind.think(feature(9)).kind).toBe('new');
    expect(new Mind([], centre).think(feature(1)).kind).toBe('new');
  });

  it('gets surer with every look', () => {
    const seen = feature(1, 0.9, 5);
    const before = new Mind([cup], centre).think(seen).words[0]?.likeness ?? 0;
    const taught = addLook(cup, look(feature(1, 0.8, 5)));
    expect(new Mind([taught], centre).think(seen).words[0]?.likeness).toBeGreaterThan(before);
  });

  it('forgets the look that says the least, when there are too many', () => {
    let many = cup;
    for (let i = 0; i < 11; i++) many = addLook(many, look(feature(1, 0.5, 20 + i)));
    const twin = look(feature(1, 0.5, 20));
    const after = addLook(many, twin);
    expect(after.looks).toHaveLength(12);
    expect(after.looks.filter((one) => one.feature[20] === twin.feature[20])).toHaveLength(1);
  });

  it('knows what it could mix up', () => {
    const mug = word('mug', look(feature(1, 0.4, 7)));
    expect(new Mind([key, cup, mug], centre).confusion()).toMatchObject({ a: cup, b: mug });
    expect(new Mind([key, cup], centre).confusion()).toBeNull();
  });
});

describe('Gaze', () => {
  /** Shows one thing for some pictures, and gives everything that the creature said. */
  function watch(mind: Mind) {
    const gaze = new Gaze<{ feature: Vector }>();
    const said: string[] = [];
    let now = 0;
    const show = (seen: Vector, times: number) => {
      for (let i = 0; i < times; i++) {
        now += 300;
        gaze.look({ feature: seen });
        const guess = gaze.speak(mind, now);
        if (guess) said.push(`${guess.word.text}${guess.sure ? '!' : '?'}`);
      }
    };
    return { gaze, said, show };
  }

  it('says a word once, and again when the thing comes back', () => {
    const { said, show } = watch(new Mind([cup, key], centre));
    show(feature(1), 20);
    expect(said).toEqual(['cup!']);
    show(feature(2), 10);
    expect(said).toEqual(['cup!', 'key!']);
    show(feature(9), 10);
    show(feature(2), 10);
    expect(said).toEqual(['cup!', 'key!', 'key!']);
  });

  it('asks once when it is not sure, and only after a while', () => {
    const { said, show } = watch(new Mind([cup], centre));
    show(feature(9, 0.5, 1), 6);
    expect(said).toEqual([]);
    show(feature(9, 0.5, 1), 20);
    expect(said).toEqual(['cup?']);
  });

  it('says nothing about something new', () => {
    const { said, show } = watch(new Mind([cup], centre));
    show(feature(9), 20);
    expect(said).toEqual([]);
  });

  it('never mixes what is there with what was there before', () => {
    const { gaze, show } = watch(new Mind([cup], centre));
    show(feature(9), 10);
    show(feature(1), 1);
    expect(gaze.moment).toEqual([{ feature: feature(1) }]);
    expect(gaze.steady).toBe(false);
    show(feature(1), 5);
    expect(gaze.steady).toBe(true);
    gaze.blink();
    expect(gaze.moment).toEqual([]);
  });
});

describe('friends', () => {
  it('learns new words, and gets better at the ones that it knew', () => {
    const other = [word('Cup', look(feature(1, 0.4, 8))), word('ball', look(feature(3)))];
    const { words, fresh, better } = learnFrom([cup, key], other, 'Momo');
    expect([fresh, better]).toEqual([1, 1]);
    expect(findWord(words, 'CUP')?.looks).toHaveLength(2);
    expect(findWord(words, 'ball')?.from).toBe('Momo');
    expect(learnFrom(words, other, 'Momo')).toMatchObject({ fresh: 0, better: 0 });
  });

  it('keeps words apart that were only spoken', () => {
    const silent = { ...word('', look(feature(4))), id: 'x' };
    const { words } = learnFrom([{ ...silent, id: 'y' }], [silent], 'Momo');
    expect(words).toHaveLength(2);
  });

  it('puts everything into a lunchbox and gets it back', () => {
    const voice = { rate: 16_000, samples: Int16Array.of(1, -2, 300) };
    const box = pack({ name: 'مومو', words: [{ ...cup, voice }, key] });
    const back = unpack(box);
    expect(back?.name).toBe('مومو');
    expect(back?.words[0]?.voice).toEqual(voice);
    expect(back?.words[1]?.looks[0]?.feature).toEqual(key.looks[0]?.feature);
  });

  it('refuses damaged and foreign files', () => {
    const box = pack({ name: 'Momo', words: [cup] });
    expect(unpack(box.slice(0, -5))).toBeNull();
    expect(unpack(new TextEncoder().encode('hello\nworld\n'))).toBeNull();
    expect(unpack(new Uint8Array(0))).toBeNull();
    const spy = pack({
      name: 'Momo',
      words: [word('cup', { ...look(feature(1)), picture: 'https://spy.example/x' })],
    });
    expect(unpack(spy)?.words[0]?.looks[0]?.picture).toBe('');
  });
});

describe('mapOf', () => {
  it('puts things together that look alike', () => {
    const all = [
      cup,
      key,
      word('mug', look(feature(1, 0.4, 7))),
      word('ball', look(feature(3))),
      word('book', look(feature(4))),
    ];
    const places = mapOf(new Mind(all, centre));
    const far = (a: number, b: number) =>
      Math.hypot(
        (places[a]?.x ?? 0) - (places[b]?.x ?? 0),
        (places[a]?.y ?? 0) - (places[b]?.y ?? 0),
      );
    for (const other of [1, 3, 4]) expect(far(0, 2)).toBeLessThan(far(0, other));
    expect(mapOf(new Mind([cup], centre))).toEqual([{ x: 0.5, y: 0.5 }]);
  });
});

describe('bodyOf', () => {
  it('grows with its words, and takes the colour of what it saw', () => {
    expect(bodyOf([])).toMatchObject({ stage: 0, next: 1 });
    const red = bodyOf([cup, key, word('apple', look(feature(5)))]);
    expect(red).toMatchObject({ stage: 2, next: 3 });
    expect(red.colours[0]).toBe('hsl(15 62% 62%)');
    expect(bodyOf([word('spoon', look(feature(6), [128, 128, 130]))]).colours).toEqual(
      bodyOf([]).colours,
    );
  });
});
