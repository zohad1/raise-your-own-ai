import { type FormEvent, useState } from 'react';
import type { Creature } from '../../lib/memory.ts';
import { chirp } from '../../lib/sound.ts';
import { hatch } from '../../store.ts';
import styles from './Hatch.module.css';

export default function Hatch() {
  const [cracking, setCracking] = useState(false);

  const start = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim() || 'Momo';
    setCracking(true);
    chirp(true);
    setTimeout(() => hatch(name, (button?.value ?? 'camera') as Creature['place']), 900);
  };

  return (
    <main className={styles.hatch}>
      <div className={styles.words}>
        <h1>It knows nothing. You teach it everything.</h1>
        <p>
          In this egg is a small AI. It has never seen a cup and knows no language. Show it a thing,
          say the word, and next time it says the word itself.
        </p>
        <form onSubmit={start}>
          <label htmlFor="name">What is its name?</label>
          <input id="name" name="name" maxLength={20} placeholder="Momo" autoComplete="off" />
          <div className="row">
            <button type="submit" className="button" value="camera" disabled={cracking}>
              Hatch it with my camera
            </button>
            <button
              type="submit"
              className="button"
              value="table"
              data-plain=""
              disabled={cracking}
            >
              Try it with toys
            </button>
          </div>
        </form>
        <p className="pale">
          It lives in this browser only. What it sees and hears is never sent anywhere, and it works
          without the internet.
        </p>
      </div>
      <svg
        className={styles.egg}
        data-cracking={cracking || undefined}
        viewBox="0 0 320 400"
        aria-hidden="true"
      >
        <ellipse cx="160" cy="384" rx="120" ry="14" fill="#073c37" />
        <g>
          <path
            d="M160 12c82 0 140 128 140 226 0 92-62 146-140 146S20 330 20 238C20 140 78 12 160 12z"
            fill="#fff6e3"
          />
          <g fill="#ffcb47">
            <circle cx="96" cy="150" r="20" />
            <circle cx="222" cy="120" r="13" />
            <circle cx="238" cy="292" r="24" />
            <circle cx="82" cy="302" r="14" />
            <circle cx="158" cy="342" r="10" />
          </g>
          <path
            className={styles.crack}
            d="M22 214l40-22 34 30 36-34 34 34 36-34 34 30 34-24 30 18"
            fill="none"
            stroke="#14211f"
            strokeWidth="7"
            strokeLinejoin="round"
            pathLength="1"
          />
        </g>
      </svg>
    </main>
  );
}
