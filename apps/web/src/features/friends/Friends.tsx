import { bodyOf, pack } from '@raise/mind';
import { type ChangeEvent, useState } from 'react';
import type { Creature as Mine } from '../../lib/memory.ts';
import { chirp } from '../../lib/sound.ts';
import { count } from '../../lib/words.ts';
import Creature, { type Mood } from '../../parts/Creature.tsx';
import Top from '../../parts/Top.tsx';
import { meet } from '../../store.ts';
import styles from './Friends.module.css';

/** Letters that every system allows in the name of a file. */
const fileName = (name: string) =>
  `${name.replace(/[\\/:*?"<>|.]/g, '').trim() || 'creature'}.raise`;

async function send({ name, words }: Mine) {
  const file = new File([pack({ name, words })], fileName(name), {
    type: 'application/octet-stream',
  });
  if (navigator.canShare?.({ files: [file] })) {
    // Closing the share menu is an error too, and no reason to complain.
    await navigator.share({ files: [file] }).catch(() => undefined);
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

export default function Friends({ creature }: { creature: Mine }) {
  const [news, setNews] = useState('');
  const [mood, setMood] = useState<Mood>('calm');
  const { name, words } = creature;

  const visit = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const met = meet(new Uint8Array(await file.arrayBuffer()));
    input.value = '';
    setMood(met ? 'happy' : 'asking');
    chirp(met !== null);
    if (!met) setNews('This file is not from a creature, or it is damaged.');
    else if (met.fresh + met.better === 0) setNews(`${met.name} knew nothing new.`);
    else {
      setNews(
        `${met.name} taught ${name} ${count(met.fresh, 'new word')}` +
          `${met.better ? `, and showed it ${count(met.better, 'known thing')} from another side` : ''}.`,
      );
    }
  };

  return (
    <main className="page">
      <Top name={name} />
      <div className={styles.friends}>
        <div className={styles.words}>
          <h1>Two creatures teach each other</h1>
          <p>
            A friend’s creature has seen other things. Give each other a file, and each one learns
            what the other one knows, with the voice that taught it.
          </p>
          <div className={styles.step}>
            <h2>Give</h2>
            <p>
              {words.length
                ? `The file holds ${count(words.length, 'word')} with their pictures and your voice. Only give it to people you know.`
                : `${name} knows nothing yet, so there is nothing to give.`}
            </p>
            <button
              type="button"
              className="button"
              disabled={!words.length}
              onClick={() => void send(creature)}
            >
              Send what {name} knows
            </button>
          </div>
          <div className={styles.step}>
            <h2>Take</h2>
            <label className={styles.file}>
              Open a friend’s file
              <input type="file" accept=".raise" onChange={visit} />
            </label>
            <p role="status">{news}</p>
          </div>
        </div>
        <Creature body={bodyOf(words)} mood={mood} label={`${name}, a creature with one big eye`} />
      </div>
    </main>
  );
}
