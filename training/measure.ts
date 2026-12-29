/**
 * How well does the creature learn? Needs the pictures of training/things.py.
 *
 *     npm run measure             prints the table
 *     npm run measure -- centre   also writes what an average thing looks like
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { average, Mind, unit, type Vector, type Word } from '../packages/mind/src/index.ts';
import { lookAt, openEye } from './look.ts';

const PICTURES = '.cache/things.rgba';
const CENTRE = 'packages/eye/files/centre.bin';
const [MOMENTS, EACH, ROUNDS] = [6, 4, 60];

if (!existsSync(PICTURES)) {
  console.error('First run: python training/things.py');
  process.exit(1);
}

/** Random order that is the same every time. */
let state = 7;
function shuffled(count: number) {
  const all = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    state = (state * 48271) % 2147483647;
    const j = state % (i + 1);
    [all[i], all[j]] = [all[j] as number, all[i] as number];
  }
  return all;
}

const seen = await lookAt(PICTURES);
const things = Array.from({ length: seen.length / (MOMENTS * EACH) }, (_, thing) =>
  Array.from({ length: MOMENTS }, (_, moment) => {
    const from = (thing * MOMENTS + moment) * EACH;
    return unit(average(seen.slice(from, from + EACH)));
  }),
);

if (process.argv.includes('centre')) {
  writeFileSync(CENTRE, new Uint8Array(average(things.flat()).buffer));
  console.log(`Wrote ${CENTRE}`);
}

const word = (id: number, looks: Vector[]): Word => ({
  id: String(id),
  text: String(id),
  voice: null,
  learned: 0,
  from: '',
  looks: looks.map((feature) => ({ feature, picture: '', colour: [0, 0, 0] })),
});

console.log(
  'A thing that it knows, in a new place and light. Then a thing that it has never seen.\n',
);
console.log(
  '| Knows | Looks | Best guess right | Says it | wrong when it says it | Asks | New: says a wrong word | asks | says it is new |',
);
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const [known, looks] of [
  [5, 1],
  [20, 1],
  [20, 2],
  [30, 1],
  [30, 2],
  [30, 3],
] as const) {
  const count = {
    old: 0,
    right: 0,
    sure: 0,
    wrong: 0,
    maybe: 0,
    fresh: 0,
    freshSure: 0,
    freshMaybe: 0,
  };
  for (let round = 0; round < ROUNDS; round++) {
    const order = shuffled(things.length);
    const apart = order.slice(0, 30);
    const old = order.slice(30, 30 + known);
    const fresh = order.slice(30 + known);
    // The centre comes from other things than the ones in the test.
    const centre = average(apart.flatMap((thing) => things[thing] as Vector[]));
    const teach = shuffled(3).slice(0, looks);
    const mind = new Mind(
      old.map((thing) =>
        word(
          thing,
          teach.map((moment) => things[thing]?.[moment] as Vector),
        ),
      ),
      centre,
    );
    for (const thing of [...old, ...fresh]) {
      for (const moment of [3, 4, 5]) {
        const { kind, words } = mind.think(things[thing]?.[moment] as Vector);
        const right = words[0]?.word.id === String(thing);
        if (old.includes(thing)) {
          count.old += 1;
          if (right) count.right += 1;
          if (kind === 'sure') count.sure += 1;
          if (kind === 'sure' && !right) count.wrong += 1;
          if (kind === 'maybe') count.maybe += 1;
        } else {
          count.fresh += 1;
          if (kind === 'sure') count.freshSure += 1;
          if (kind === 'maybe') count.freshMaybe += 1;
        }
      }
    }
  }
  const part = (a: number, b: number) => `${((100 * a) / b).toFixed(1)}%`;
  const { old, fresh } = count;
  console.log(
    `| ${[known, looks, part(count.right, old), part(count.sure, old), part(count.wrong, count.sure), part(count.maybe, old), part(count.freshSure, fresh), part(count.freshMaybe, fresh), part(fresh - count.freshSure - count.freshMaybe, fresh)].join(' | ')} |`,
  );
}

const eye = await openEye();
const picture = readFileSync(PICTURES).subarray(0, 160 * 160 * 4);
const times = Array.from({ length: 12 }, () => {
  const start = performance.now();
  eye.look(picture);
  return performance.now() - start;
}).sort((a, b) => a - b);
console.log(`\nOne look takes ${times[6]?.toFixed(0)} ms on this computer.`);
