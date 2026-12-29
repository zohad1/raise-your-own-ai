import { useSyncExternalStore } from 'react';
import Friends from './features/friends/Friends.tsx';
import Hatch from './features/hatch/Hatch.tsx';
import Head from './features/head/Head.tsx';
import Home from './features/home/Home.tsx';
import { useStore } from './store.ts';

const listen = (change: () => void) => {
  addEventListener('hashchange', change);
  return () => removeEventListener('hashchange', change);
};

export default function App() {
  const route = useSyncExternalStore(listen, () => location.hash);
  const ready = useStore((state) => state.ready);
  const creature = useStore((state) => state.creature);
  if (!ready) return null;
  if (!creature) return <Hatch />;
  if (route === '#/head') return <Head creature={creature} />;
  if (route === '#/friends') return <Friends creature={creature} />;
  return <Home creature={creature} />;
}
