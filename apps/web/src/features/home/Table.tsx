import { type RefObject, useEffect, useRef, useState } from 'react';
import type { Scene } from '../../lib/sight.ts';
import { addressOf, drawTable, newPose, TOYS, type Toy } from '../../lib/toys.ts';
import styles from './Home.module.css';

/** Drawn toys on drawn tables. Every time a toy is taken it lies there differently. */
export default function Table({ scene }: { scene: RefObject<Scene | null> }) {
  const [toy, setToy] = useState<Toy | null>(null);
  const pose = useRef(newPose());

  useEffect(() => {
    const draw = () =>
      drawTable(scene.current as HTMLCanvasElement, toy, pose.current, performance.now());
    draw();
    // The eye looks about four times a second, so more pictures would only empty the battery.
    const timer = setInterval(draw, 100);
    return () => clearInterval(timer);
  }, [scene, toy]);

  const take = (next: Toy | null) => {
    pose.current = newPose();
    setToy(next);
  };

  return (
    <>
      <canvas ref={scene as RefObject<HTMLCanvasElement>} className={styles.scene} />
      <fieldset className={styles.toys}>
        <legend>Hold a toy in front of its eye. Tap it again to turn it.</legend>
        {TOYS.map((one) => (
          <button
            key={one.name}
            type="button"
            aria-label={one.name}
            aria-pressed={one === toy}
            onClick={() => take(one)}
          >
            <img src={addressOf(one)} alt="" width="52" height="52" />
          </button>
        ))}
        <button type="button" aria-pressed={toy === null} onClick={() => take(null)}>
          None
        </button>
      </fieldset>
    </>
  );
}
