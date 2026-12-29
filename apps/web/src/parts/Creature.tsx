import type { Body } from '@raise/mind';
import type { Ref } from 'react';
import styles from './Creature.module.css';

export type Mood = 'calm' | 'happy' | 'asking' | 'asleep';

const MOUTHS: Record<Mood, string> = {
  calm: 'M172 322q28 20 56 0',
  happy: 'M158 314q42 58 84 0z',
  asking: 'M188 326a12 13 0 1 0 24 0a12 13 0 1 0-24 0z',
  asleep: 'M184 326q16 8 32 0',
};

/** One big eye on two legs. The pupil is a canvas, and shows what the creature looks at. */
export default function Creature({
  body: { stage, colours },
  mood,
  label,
  pupil,
}: {
  body: Body;
  mood: Mood;
  label: string;
  pupil?: Ref<HTMLCanvasElement>;
}) {
  const [fur, belly, horn] = colours;
  return (
    <div className={styles.creature} data-mood={mood} role="img" aria-label={label}>
      <svg viewBox="0 0 400 430" aria-hidden="true">
        <ellipse cx="200" cy="418" rx="172" ry="17" fill="#073c37" />
        {stage >= 7 && (
          <g fill={horn}>
            <path d="M84 230C20 150 6 190 2 250c22-8 30 4 34 22 16-12 32-4 48 14z" />
            <path d="M316 230c64-80 78-40 82 20-22-8-30 4-34 22-16-12-32-4-48 14z" />
          </g>
        )}
        {stage >= 5 && <path d="M322 372c52 10 66-34 44-62-4 26-22 34-50 30z" fill={fur} />}
        {stage >= 1 && (
          <g fill={horn}>
            <ellipse cx="142" cy="408" rx="44" ry="18" />
            <ellipse cx="258" cy="408" rx="44" ry="18" />
          </g>
        )}
        {stage >= 2 && (
          <g fill={horn} transform={stage >= 6 ? undefined : 'translate(60 36) scale(.7)'}>
            <path d="M118 104C92 78 88 42 100 14c14 30 34 44 62 58z" />
            <path d="M282 104c26-26 30-62 18-90-14 30-34 44-62 58z" />
          </g>
        )}
        <path
          d="M200 58c92 0 140 74 146 178 4 70 4 164-34 172H88c-38-8-38-102-34-172C60 132 108 58 200 58z"
          fill={fur}
        />
        <ellipse cx="200" cy="352" rx="92" ry="54" fill={belly} />
        {stage >= 4 && (
          <g fill={horn} opacity=".55">
            <circle cx="84" cy="280" r="11" />
            <circle cx="98" cy="314" r="7" />
            <circle cx="318" cy="272" r="9" />
            <circle cx="304" cy="306" r="12" />
            <circle cx="200" cy="78" r="8" />
          </g>
        )}
        {stage >= 3 && (
          <g className={styles.arms} fill={fur} stroke={belly} strokeWidth="5">
            <path d="M62 262c-34 10-46 44-34 66 20 2 42-14 50-38z" />
            <path d="M338 262c34 10 46 44 34 66-20 2-42-14-50-38z" />
          </g>
        )}
        <circle cx="200" cy="192" r="98" fill="#fff" />
        <circle cx="200" cy="192" r="80" fill="#14211f" />
      </svg>
      {pupil && <canvas ref={pupil} className={styles.pupil} width="240" height="240" />}
      <svg viewBox="0 0 400 430" aria-hidden="true">
        <circle cx="232" cy="158" r="13" fill="#fff" opacity=".9" />
        <circle cx="200" cy="192" r="100" className={styles.lid} fill={fur} />
        <path
          d={MOUTHS[mood]}
          fill={mood === 'calm' || mood === 'asleep' ? 'none' : '#14211f'}
          stroke="#14211f"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {stage === 0 && (
          <path
            d="M88 122C104 60 146 30 200 30s96 30 112 92l-30-20-24 24-30-26-28 26-28-26-30 26-24-24z"
            fill="#fff6e3"
          />
        )}
      </svg>
    </div>
  );
}
