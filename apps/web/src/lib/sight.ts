import { FEATURE, PLACES, SIDE, type Sight } from '@raise/eye';
import centreFile from '@raise/eye/files/centre.bin?url';
import { average, type Look, unit, type Vector } from '@raise/mind';

/** Something to look at: the camera, or the table with toys. */
export type Scene = HTMLVideoElement | HTMLCanvasElement;

let worker: Worker | null = null;
/** The eye answers in the order in which it was asked. */
const waiting: ((sight: Sight) => void)[] = [];
let ready: Promise<void> | null = null;

/** Loads the eye. It is about 6 MB, and only the first time. */
export function openEye(): Promise<void> {
  ready ??= new Promise((done, fail) => {
    worker = new Worker(new URL('./eye.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<Sight | 'ready' | 'failed'>) => {
      if (data === 'ready') done();
      else if (data === 'failed') {
        ready = null;
        worker?.terminate();
        fail(new Error('The eye did not load.'));
      } else waiting.shift()?.(data);
    };
  });
  return ready;
}

export async function loadCentre(): Promise<Vector> {
  const centre = new Float32Array(await (await fetch(centreFile)).arrayBuffer());
  if (centre.length !== FEATURE) throw new Error('The centre is damaged.');
  return centre;
}

const canvasOf = (side: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = side;
  return canvas;
};
const contextOf = (canvas: HTMLCanvasElement, often = false) => {
  const context = canvas.getContext('2d', { willReadFrequently: often });
  if (!context) throw new Error('This browser cannot read pictures.');
  return context;
};

export const isReady = (scene: Scene) =>
  scene instanceof HTMLCanvasElement || scene.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;

/** Draws the middle square of the scene. */
export function drawScene(context: CanvasRenderingContext2D, scene: Scene, side: number) {
  const video = scene instanceof HTMLVideoElement;
  const width = video ? scene.videoWidth : scene.width;
  const height = video ? scene.videoHeight : scene.height;
  const size = Math.min(width, height);
  if (size === 0) return;
  context.drawImage(scene, (width - size) / 2, (height - size) / 2, size, size, 0, 0, side, side);
}

export interface Glance extends Sight {
  pixels: Uint8ClampedArray;
}

const frame = canvasOf(SIDE);

/** Looks once. */
export async function glance(scene: Scene): Promise<Glance> {
  const context = contextOf(frame, true);
  drawScene(context, scene, SIDE);
  const { data: pixels } = context.getImageData(0, 0, SIDE, SIDE);
  const sight = await new Promise<Sight>((done) => {
    waiting.push(done);
    const copy = pixels.slice().buffer;
    worker?.postMessage(copy, [copy]);
  });
  return { ...sight, pixels };
}

/** The picture that stays in the memory: only what it paid attention to, with soft edges. */
function memory({ pixels, weights }: Glance): string {
  const attention = canvasOf(PLACES);
  const map = contextOf(attention).createImageData(PLACES, PLACES);
  const most = Math.max(...weights, 1e-6);
  let [left, top, right, bottom] = [PLACES, PLACES, 0, 0];
  weights.forEach((weight, i) => {
    const part = weight / most;
    map.data[i * 4 + 3] = Math.min(255, 420 * part);
    if (part < 0.3) return;
    const [x, y] = [i % PLACES, Math.floor(i / PLACES)];
    left = Math.min(left, x);
    right = Math.max(right, x + 1);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y + 1);
  });
  contextOf(attention).putImageData(map, 0, 0);

  const whole = canvasOf(SIDE);
  const context = contextOf(whole);
  context.putImageData(new ImageData(new Uint8ClampedArray(pixels), SIDE, SIDE), 0, 0);
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(attention, 0, 0, SIDE, SIDE);

  const cell = SIDE / PLACES;
  const size = Math.min(SIDE, (Math.max(right - left, bottom - top) + 2) * cell);
  const place = (from: number, to: number) =>
    Math.min(SIDE - size, Math.max(0, ((from + to) / 2) * cell - size / 2));
  const small = canvasOf(112);
  contextOf(small).drawImage(
    whole,
    place(left, right),
    place(top, bottom),
    size,
    size,
    0,
    0,
    112,
    112,
  );
  return small.toDataURL('image/webp', 0.8);
}

function colour({ pixels, weights }: Glance): Look['colour'] {
  const sum = [0, 0, 0];
  let all = 1e-6;
  const cell = SIDE / PLACES;
  for (let i = 0; i < SIDE * SIDE; i += 3) {
    const place = Math.floor(Math.floor(i / SIDE) / cell) * PLACES + Math.floor((i % SIDE) / cell);
    const weight = (weights[place] as number) ** 2;
    all += weight;
    for (let c = 0; c < 3; c++)
      sum[c] = (sum[c] as number) + weight * (pixels[i * 4 + c] as number);
  }
  return sum.map((one) => Math.round(one / all)) as Look['colour'];
}

/** Four pictures of one moment become one look. */
export function toLook(glances: readonly Glance[]): Look {
  const last = glances.at(-1) as Glance;
  return {
    feature: unit(average(glances.map((one) => one.feature))),
    picture: memory(last),
    colour: colour(last),
  };
}
