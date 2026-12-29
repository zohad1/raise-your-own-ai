/** Looks at all test pictures, with several eyes at once. */
import { readFileSync } from 'node:fs';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { Eye, FEATURE, SIDE } from '../packages/eye/src/eye.ts';

const FILES = `${import.meta.dirname}/../packages/eye/files`;
const SIZE = SIDE * SIDE * 4;
const EYES = 6;

export const openEye = () =>
  Eye.open(readFileSync(`${FILES}/eye.wasm`), readFileSync(`${FILES}/eye.bin`));

export async function lookAt(path: string): Promise<Float32Array<ArrayBuffer>[]> {
  const all: Float32Array<ArrayBuffer>[] = [];
  const work = Array.from(
    { length: EYES },
    (_, eye) =>
      new Promise<void>((done, fail) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { path, eye } });
        worker.on('error', fail);
        worker.on('message', (seen: Float32Array<ArrayBuffer>) => {
          for (let i = 0; i < seen.length / FEATURE; i++) {
            all[eye + i * EYES] = seen.slice(i * FEATURE, (i + 1) * FEATURE);
          }
          done();
        });
      }),
  );
  await Promise.all(work);
  return all;
}

if (!isMainThread) {
  const { path, eye: first } = workerData as { path: string; eye: number };
  const pictures = readFileSync(path);
  const eye = await openEye();
  const seen: number[] = [];
  for (let i = first; i < pictures.length / SIZE; i += EYES) {
    seen.push(...eye.look(pictures.subarray(i * SIZE, (i + 1) * SIZE)).feature);
  }
  parentPort?.postMessage(Float32Array.from(seen));
}
