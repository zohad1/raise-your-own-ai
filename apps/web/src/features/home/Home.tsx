import { type Body, bodyOf, Gaze, type Look, type Thought, type Word } from '@raise/mind';
import { useRef, useState } from 'react';
import type { Creature as Mine } from '../../lib/memory.ts';
import { drawScene, type Glance, type Scene, toLook } from '../../lib/sight.ts';
import { chirp, say } from '../../lib/sound.ts';
import { count, nameOf } from '../../lib/words.ts';
import Creature, { type Mood } from '../../parts/Creature.tsx';
import { goTo, showAgain, useStore } from '../../store.ts';
import Camera from './Camera.tsx';
import styles from './Home.module.css';
import { judge, newQuiz, next, QUIZ_NEEDS, type Quiz, targetOf } from './quiz.ts';
import Table from './Table.tsx';
import Teach from './Teach.tsx';
import { useSight } from './useSight.ts';

type Mode =
  | { kind: 'watching'; learned?: Word }
  | { kind: 'looking' }
  | { kind: 'guessing'; word: Word; sure: boolean; look: Look }
  | { kind: 'learning'; look: Look }
  | { kind: 'playing'; quiz: Quiz };

/** A hand or a camera that never keeps still gets an answer after so many looks. */
const PATIENCE = 8;

function moodOf(mode: Mode, open: boolean): Mood {
  if (!open) return 'asleep';
  if (mode.kind === 'learning') return 'asking';
  if (mode.kind === 'guessing') return mode.sure ? 'happy' : 'asking';
  if (mode.kind === 'playing') return targetOf(mode.quiz) ? 'asking' : 'happy';
  return mode.kind === 'watching' && mode.learned ? 'happy' : 'calm';
}

function speechOf(mode: Mode, state: string, words: number): string {
  if (state === 'failed') return 'My eye did not load. Check the internet once, and open me again.';
  if (state === 'opening') return 'Waking up…';
  switch (mode.kind) {
    case 'looking':
      return 'Let me look…';
    case 'learning':
      return 'What is that?';
    case 'guessing':
      return mode.sure ? `${nameOf(mode.word)}!` : `Is that ${nameOf(mode.word)}?`;
    case 'playing': {
      const { quiz } = mode;
      const target = targetOf(quiz);
      if (!target) return `You brought me ${quiz.found} of ${quiz.asked.length}!`;
      if (quiz.wrong) return `That is ${nameOf(quiz.wrong)}. Show me ${nameOf(target)}!`;
      return `Show me ${nameOf(target)}!`;
    }
    default:
      if (mode.learned) return `${nameOf(mode.learned)}. I will remember.`;
      return words ? 'Show me something.' : 'Hello? I know nothing yet. Show me something.';
  }
}

const shade = document.createElement('canvas');

/** Dims what the creature does not pay attention to. */
function drawPupil(canvas: HTMLCanvasElement | null, scene: Scene | null, { weights }: Glance) {
  const pen = canvas?.getContext('2d');
  const shadePen = shade.getContext('2d');
  if (!canvas || !pen || !shadePen || !scene) return;
  const places = Math.sqrt(weights.length);
  shade.width = places;
  shade.height = places;
  const dark = shadePen.createImageData(places, places);
  const most = Math.max(...weights, 1e-6);
  weights.forEach((weight, i) => {
    dark.data.set([8, 28, 26, 150 * (1 - Math.min(1, (1.6 * weight) / most))], i * 4);
  });
  shadePen.putImageData(dark, 0, 0);
  drawScene(pen, scene, canvas.width);
  // Drawn large, the few places melt into a soft light.
  pen.drawImage(shade, 0, 0, canvas.width, canvas.height);
}

export default function Home({ creature }: { creature: Mine }) {
  const mind = useStore((state) => state.mind);
  const [mode, setMode] = useState<Mode>({ kind: 'watching' });
  const [thought, setThought] = useState<Thought | null>(null);
  const scene = useRef<Scene | null>(null);
  const pupil = useRef<HTMLCanvasElement>(null);
  const gaze = useRef(new Gaze<Glance>());
  const looks = useRef(0);
  const [awake, setAwake] = useState(false);
  const body: Body = bodyOf(creature.words);

  const state = useSight(scene, (seen) => {
    drawPupil(pupil.current, scene.current, seen);
    setAwake(true);
    gaze.current.look(seen);
    if (mode.kind === 'looking') {
      looks.current += 1;
      if (gaze.current.steady || looks.current >= PATIENCE) answer();
      return;
    }
    const now = gaze.current.think(mind);
    if (now) setThought(now);
    if (!now || mode.kind === 'learning') return;
    if (mode.kind === 'playing') {
      const quiz = judge(mode.quiz, now);
      if (quiz === mode.quiz) return;
      chirp(quiz.found > mode.quiz.found);
      const target = targetOf(quiz);
      if (quiz.round > mode.quiz.round && target) say(target);
      setMode({ kind: 'playing', quiz });
      return;
    }
    const guess = gaze.current.speak(mind, performance.now());
    if (!guess) return;
    say(guess.word);
    setMode({ kind: 'guessing', ...guess, look: toLook(gaze.current.moment) });
  });

  /** What was there before the question must not become part of the answer. */
  const ask = () => {
    gaze.current.blink();
    looks.current = 0;
    setMode({ kind: 'looking' });
  };

  const answer = () => {
    const look = toLook(gaze.current.moment);
    const { kind, words } = mind.think(look.feature);
    const word = words[0]?.word;
    if (kind === 'new' || !word) {
      chirp(false);
      setMode({ kind: 'learning', look });
      return;
    }
    say(word);
    gaze.current.heard(word.id, performance.now());
    setMode({ kind: 'guessing', word, sure: kind === 'sure', look });
  };

  const agree = (word: Word, look: Look) => {
    showAgain(word.id, look);
    gaze.current.heard(word.id, performance.now());
    chirp(true);
    setMode({ kind: 'watching', learned: word });
  };

  const learned = (word: Word | null) => {
    if (word) {
      gaze.current.heard(word.id, performance.now());
      say(word);
    }
    setMode(word ? { kind: 'watching', learned: word } : { kind: 'watching' });
  };

  const play = () => {
    const quiz = newQuiz(creature.words);
    const target = targetOf(quiz);
    if (target) say(target);
    setMode({ kind: 'playing', quiz });
  };

  const skip = (quiz: Quiz) => {
    const after = next(quiz, false);
    const target = targetOf(after);
    if (target) say(target);
    setMode({ kind: 'playing', quiz: after });
  };

  const open = state === 'open';
  const words = creature.words.length;
  return (
    <main className={styles.home}>
      <header className={styles.head}>
        <h1>{creature.name}</h1>
        <nav className="row">
          <a href="#/head">Look inside its head</a>
          <a href="#/friends">Friends</a>
        </nav>
      </header>

      <div className={styles.stage}>
        <Creature
          body={body}
          mood={moodOf(mode, open)}
          label={`${creature.name}, a creature with one big eye`}
          pupil={pupil}
        />
      </div>

      <section className={styles.talk} aria-label={`What ${creature.name} says`}>
        <p className={styles.bubble} aria-live="polite" dir="auto">
          {speechOf(mode, state, words)}
        </p>

        {mode.kind === 'learning' && <Teach look={mode.look} onDone={learned} />}

        {mode.kind === 'guessing' && (
          <div className="row">
            <button type="button" className="button" onClick={() => agree(mode.word, mode.look)}>
              Yes, right
            </button>
            <button
              type="button"
              className="button"
              data-plain=""
              onClick={() => setMode({ kind: 'learning', look: mode.look })}
            >
              No, it is something else
            </button>
          </div>
        )}

        {mode.kind === 'playing' && (
          <div className="row">
            {targetOf(mode.quiz) ? (
              <button type="button" className="button" onClick={() => skip(mode.quiz)}>
                I cannot find it
              </button>
            ) : (
              <button type="button" className="button" onClick={play}>
                Play again
              </button>
            )}
            <button
              type="button"
              className="button"
              data-plain=""
              onClick={() => setMode({ kind: 'watching' })}
            >
              Stop the game
            </button>
          </div>
        )}

        {(mode.kind === 'watching' || mode.kind === 'guessing') && (
          <div className="row">
            <button
              type="button"
              className="button"
              data-plain={mode.kind === 'guessing' ? '' : undefined}
              disabled={!awake}
              onClick={ask}
            >
              What is this?
            </button>
            {words >= QUIZ_NEEDS && (
              <button type="button" className="button" data-plain="" onClick={play}>
                Play “Show me”
              </button>
            )}
          </div>
        )}

        {words > 0 && thought && mode.kind !== 'learning' && (
          <div className={styles.thoughts}>
            <h2>What it thinks of</h2>
            <ul>
              {thought.words.slice(0, 3).map(({ word, likeness }) => (
                <li key={word.id}>
                  <span dir="auto">{nameOf(word)}</span>
                  <meter min={0} max={1} value={Math.max(0, likeness)} aria-label={nameOf(word)} />
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="pale">
          It knows {count(words, 'word')}.{' '}
          {body.next !== null && `${count(body.next, 'more word')} and it grows.`}
        </p>
      </section>

      <section className={styles.view} aria-label="What it looks at">
        {creature.place === 'camera' ? <Camera scene={scene} /> : <Table scene={scene} />}
        <button
          type="button"
          className="quiet"
          onClick={() => goTo(creature.place === 'camera' ? 'table' : 'camera')}
        >
          {creature.place === 'camera' ? 'Use toys instead of the camera' : 'Use my camera'}
        </button>
      </section>
    </main>
  );
}
