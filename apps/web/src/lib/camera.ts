export class NoCamera extends Error {}

function explain(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError')
    return 'The camera is blocked. Allow it for this page in the settings of your browser, then try again.';
  if (name === 'NotFoundError')
    return 'This device has no camera. The toy table works without one.';
  if (name === 'NotReadableError')
    return 'Another app is using the camera. Close it and try again.';
  return 'The camera did not start.';
}

export async function openCamera(video: HTMLVideoElement): Promise<MediaStream> {
  if (!navigator.mediaDevices) throw new NoCamera('This page needs https to use the camera.');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
    });
    video.srcObject = stream;
    await video.play();
    return stream;
  } catch (error) {
    throw new NoCamera(explain(error));
  }
}

export const close = (stream: MediaStream) => {
  for (const track of stream.getTracks()) track.stop();
};
