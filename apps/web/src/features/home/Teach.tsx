import type { Look, Voice, Word } from '@raise/mind';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { play, type Recording, record } from '../../lib/sound.ts';
import { teach, useStore } from '../../store.ts';
import styles from './Home.module.css';

export default function Teach({
  look,
  onDone,
}: {
  look: Look;
  onDone: (learned: Word | null) => void;
}) {
  const words = useStore((state) => state.mind.words);
  const [text, setText] = useState('');
  const [voice, setVoice] = useState<Voice | null>(null);
  const [recording, setRecording] = useState<Recording | null>(null);
  const [problem, setProblem] = useState('');
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => field.current?.focus(), []);
  useEffect(() => () => recording?.stop(), [recording]);

  const listen = async () => {
    if (recording) {
      recording.stop();
      return;
    }
    setProblem('');
    try {
      const started = await record();
      setRecording(started);
      const heard = await started.done;
      setRecording(null);
      setVoice(heard);
      if (heard) play(heard);
      else setProblem('I heard nothing. Say it a little louder.');
    } catch {
      setProblem('The microphone is blocked. You can write the word instead.');
    }
  };

  const learn = (event: FormEvent) => {
    event.preventDefault();
    onDone(teach(text, voice, look));
  };

  return (
    <form className={styles.teach} onSubmit={learn}>
      <img src={look.picture} alt="What it is looking at" width="112" height="112" />
      <div>
        <label htmlFor="word">Its name</label>
        <input
          id="word"
          ref={field}
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={40}
          dir="auto"
          autoComplete="off"
          list="known"
          placeholder="Write it, in any language"
        />
        <datalist id="known">
          {words.map((word) => word.text && <option key={word.id} value={word.text} />)}
        </datalist>
      </div>
      <div className="row">
        <button
          type="button"
          className="button"
          data-plain=""
          data-recording={recording ? '' : undefined}
          onClick={listen}
        >
          {recording ? 'Listening. Tap to stop' : voice ? 'Say it again' : 'Say it'}
        </button>
        <button type="submit" className="button" disabled={!text.trim() && !voice}>
          Learn it
        </button>
        <button type="button" className="quiet" onClick={() => onDone(null)}>
          Not now
        </button>
      </div>
      {problem && <p role="alert">{problem}</p>}
    </form>
  );
}
