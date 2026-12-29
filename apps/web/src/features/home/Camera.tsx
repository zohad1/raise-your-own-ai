import { type RefObject, useEffect, useState } from 'react';
import { close, openCamera } from '../../lib/camera.ts';
import type { Scene } from '../../lib/sight.ts';
import { goTo } from '../../store.ts';
import styles from './Home.module.css';

export default function Camera({ scene }: { scene: RefObject<Scene | null> }) {
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let on = true;
    let stream: MediaStream | null = null;
    setProblem('');
    openCamera(scene.current as HTMLVideoElement).then(
      (opened) => {
        stream = opened;
        if (!on) close(opened);
      },
      (error: Error) => on && setProblem(error.message),
    );
    return () => {
      on = false;
      if (stream) close(stream);
    };
  }, [scene, attempt]);

  return (
    <>
      <video
        ref={scene as RefObject<HTMLVideoElement>}
        className={styles.scene}
        muted
        playsInline
      />
      {problem && (
        <div className={styles.problem} role="alert">
          <p>{problem}</p>
          <div className="row">
            <button type="button" className="button" onClick={() => setAttempt(attempt + 1)}>
              Try again
            </button>
            <button type="button" className="button" data-plain="" onClick={() => goTo('table')}>
              Use the toys
            </button>
          </div>
        </div>
      )}
    </>
  );
}
