import { fromVoice, small, toVoice, trim, type Voice, type Word } from '@raise/mind';

const RATE = 16_000;
/** A word is short. Nobody should wait for a button that was forgotten. */
const LONGEST = 3000;

let speaker: AudioContext | null = null;
const out = () => {
  speaker ??= new AudioContext();
  void speaker.resume();
  return speaker;
};

export interface Recording {
  /** Ends the recording by itself after three seconds. */
  done: Promise<Voice | null>;
  stop: () => void;
}

/** Records one word, and makes it small. Null if nothing could be heard. */
export async function record(): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  const parts: Blob[] = [];
  recorder.ondataavailable = ({ data }) => parts.push(data);
  const done = new Promise<Voice | null>((finish) => {
    recorder.onstop = async () => {
      for (const track of stream.getTracks()) track.stop();
      try {
        const bytes = await new Blob(parts).arrayBuffer();
        const sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes);
        const word = trim(sound.getChannelData(0).slice(), RATE);
        finish(word.length > RATE * 0.08 ? toVoice(small(word, RATE), RATE) : null);
      } catch {
        finish(null);
      }
    };
  });
  recorder.start();
  const timer = setTimeout(() => recorder.state !== 'inactive' && recorder.stop(), LONGEST);
  const stop = () => {
    clearTimeout(timer);
    if (recorder.state !== 'inactive') recorder.stop();
  };
  return { done, stop };
}

export function play(voice: Voice) {
  const context = out();
  const samples = fromVoice(voice);
  const buffer = context.createBuffer(1, samples.length, voice.rate);
  buffer.copyToChannel(samples, 0);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start();
}

/** Says a word with the voice of its owner, or with the one of the device if it was only typed. */
export function say(word: Word) {
  if (word.voice) {
    play(word.voice);
    return;
  }
  if (!('speechSynthesis' in window) || !word.text) return;
  const speech = new SpeechSynthesisUtterance(word.text);
  speech.pitch = 1.8;
  speechSynthesis.cancel();
  speechSynthesis.speak(speech);
}

/** Two small tones: up for joy, down for a question that was answered with no. */
export function chirp(happy: boolean) {
  const context = out();
  const tone = context.createOscillator();
  const volume = context.createGain();
  const now = context.currentTime;
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(happy ? 520 : 420, now);
  tone.frequency.exponentialRampToValueAtTime(happy ? 980 : 260, now + 0.18);
  volume.gain.setValueAtTime(0.12, now);
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  tone.connect(volume).connect(context.destination);
  tone.start(now);
  tone.stop(now + 0.3);
}
