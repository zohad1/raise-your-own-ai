import { type RefObject, useEffect, useRef, useState } from 'react';
import { type Glance, glance, isReady, openEye, type Scene } from '../../lib/sight.ts';

const PAUSE = 160;
const wait = (time: number) => new Promise((done) => setTimeout(done, time));

/** Looks at the scene again and again, as long as the page is open. */
export function useSight(scene: RefObject<Scene | null>, onGlance: (seen: Glance) => void) {
  const [state, setState] = useState<'opening' | 'open' | 'failed'>('opening');
  const handler = useRef(onGlance);
  useEffect(() => {
    handler.current = onGlance;
  });

  useEffect(() => {
    let on = true;
    const watch = async () => {
      await openEye();
      if (on) setState('open');
      while (on) {
        const now = scene.current;
        if (now && isReady(now) && !document.hidden) {
          const seen = await glance(now);
          if (on) handler.current(seen);
        }
        await wait(PAUSE);
      }
    };
    watch().catch(() => on && setState('failed'));
    return () => {
      on = false;
    };
  }, [scene]);

  return state;
}
