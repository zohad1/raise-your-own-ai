import { Eye } from '@raise/eye';
import file from '@raise/eye/files/eye.bin?url';
import code from '@raise/eye/files/eye.wasm?url';

const load = async (address: string) => new Uint8Array(await (await fetch(address)).arrayBuffer());

/** The eye works beside the page, so that the creature keeps moving while it looks. */
const eye = Promise.all([load(code), load(file)]).then(([a, b]) => Eye.open(a, b));
eye.then(
  () => postMessage('ready'),
  () => postMessage('failed'),
);

addEventListener('message', async ({ data }: MessageEvent<ArrayBuffer>) => {
  const { feature, weights } = (await eye).look(new Uint8Array(data));
  postMessage({ feature, weights });
});
