import { mapOf, type Word } from '@raise/mind';
import { type CSSProperties, type FormEvent, useMemo, useState } from 'react';
import type { Creature } from '../../lib/memory.ts';
import { say } from '../../lib/sound.ts';
import { count, nameOf } from '../../lib/words.ts';
import Top from '../../parts/Top.tsx';
import { rename, startOver, unlearn, useStore, write } from '../../store.ts';
import styles from './Head.module.css';

function Memory({ word, onForget }: { word: Word; onForget: () => void }) {
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    write(word.id, String(new FormData(event.currentTarget).get('text') ?? ''));
  };
  return (
    <section className={styles.memory} aria-labelledby="memory">
      <h2 id="memory" dir="auto">
        {nameOf(word)}
      </h2>
      <p className="pale">
        {word.from ? `Learned from ${word.from}. ` : ''}
        It remembers {count(word.looks.length, 'look')} of it. More looks in other places make it
        surer.
      </p>
      <ul className={styles.looks}>
        {word.looks.map((look, i) => (
          <li key={i}>
            {look.picture && <img src={look.picture} alt="" width="84" height="84" />}
          </li>
        ))}
      </ul>
      <form key={word.id} className="row" onSubmit={save}>
        <label className={styles.field}>
          How it is written
          <input
            name="text"
            defaultValue={word.text}
            maxLength={40}
            dir="auto"
            autoComplete="off"
          />
        </label>
        <button type="submit" className="button">
          Save
        </button>
      </form>
      <div className="row">
        <button type="button" className="button" data-plain="" onClick={() => say(word)}>
          Hear it
        </button>
        <button type="button" className="quiet" onClick={onForget}>
          Make it forget this
        </button>
      </div>
    </section>
  );
}

export default function Head({ creature }: { creature: Creature }) {
  const mind = useStore((state) => state.mind);
  const [chosen, setChosen] = useState('');
  const [sure, setSure] = useState(false);
  const places = useMemo(() => mapOf(mind), [mind]);
  const mixed = mind.confusion();
  const word = mind.words.find((one) => one.id === chosen);

  return (
    <main className="page">
      <Top name={creature.name} />
      <div className={styles.intro}>
        <h1>Inside {creature.name}’s head</h1>
        <p>
          {mind.words.length
            ? 'Things that look alike to it are close together. Tap one to open the memory.'
            : 'It is empty. Go back and show it something.'}
        </p>
      </div>

      {mind.words.length > 0 && (
        <ul className={styles.map}>
          {mind.words.map((one, i) => (
            <li
              key={one.id}
              style={
                {
                  '--x': places[i]?.x,
                  '--y': places[i]?.y,
                } as CSSProperties
              }
            >
              <button
                type="button"
                aria-pressed={one.id === chosen}
                onClick={() => setChosen(one.id)}
              >
                {one.looks[0]?.picture && (
                  <img src={one.looks[0].picture} alt="" width="76" height="76" />
                )}
                <span dir="auto">{nameOf(one)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {word && (
        <Memory
          word={word}
          onForget={() => {
            unlearn(word.id);
            setChosen('');
          }}
        />
      )}

      {mixed && (
        <p className={styles.mixed}>
          It could mix up <b dir="auto">{nameOf(mixed.a)}</b> and{' '}
          <b dir="auto">{nameOf(mixed.b)}</b>. Show it both once more, in another place.
        </p>
      )}

      <section className={styles.settings} aria-labelledby="settings">
        <h2 id="settings">Its life</h2>
        <form
          className="row"
          onSubmit={(event) => {
            event.preventDefault();
            rename(String(new FormData(event.currentTarget).get('name') ?? ''));
          }}
        >
          <label className={styles.field}>
            Name
            <input name="name" defaultValue={creature.name} maxLength={20} autoComplete="off" />
          </label>
          <button type="submit" className="button" data-plain="">
            Change the name
          </button>
        </form>
        {sure ? (
          <div className="row">
            <p>All its words will be gone. This cannot be undone.</p>
            <button type="button" className="button" onClick={() => void startOver()}>
              Yes, start with a new egg
            </button>
            <button type="button" className="quiet" onClick={() => setSure(false)}>
              Keep {creature.name}
            </button>
          </div>
        ) : (
          <button type="button" className="quiet" onClick={() => setSure(true)}>
            Start again with a new egg
          </button>
        )}
      </section>
    </main>
  );
}
