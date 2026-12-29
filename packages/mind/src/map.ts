import type { Mind } from './mind.ts';

export interface Place {
  x: number;
  y: number;
}

/**
 * Puts the words on a flat map, so that things that look alike for the creature are close together.
 * Every pair pulls or pushes until its distance fits its likeness. Places are from 0 to 1.
 */
export function mapOf(mind: Mind): Place[] {
  const count = mind.words.length;
  if (count === 0) return [];
  // A spiral as the beginning, so that the same mind always gives the same map.
  const places = Array.from({ length: count }, (_, i) => {
    const far = 0.5 * Math.sqrt((i + 0.5) / count);
    return { x: far * Math.cos(2.4 * i), y: far * Math.sin(2.4 * i) };
  });
  const room = 0.95 / Math.sqrt(count);
  for (let round = 0; round < 400; round++) {
    const speed = 0.12 * (1 - round / 400);
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const a = places[i] as Place;
        const b = places[j] as Place;
        const wanted = room * (0.9 + 1.6 * (1 - Math.max(0, mind.likeness(i, j))));
        const [x, y] = [b.x - a.x, b.y - a.y];
        const far = Math.hypot(x, y) || 1e-3;
        // Pairs that are too close always push. Others only pull if they are really alike.
        const pull = far < wanted ? 1 : 0.15 + 0.85 * Math.max(0, mind.likeness(i, j));
        const move = (speed * pull * (far - wanted)) / far;
        a.x += x * move;
        a.y += y * move;
        b.x -= x * move;
        b.y -= y * move;
      }
    }
  }
  const xs = places.map((place) => place.x);
  const ys = places.map((place) => place.y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [wide, high] = [Math.max(...xs) - left || 1, Math.max(...ys) - top || 1];
  return places.map(({ x, y }) =>
    count === 1 ? { x: 0.5, y: 0.5 } : { x: (x - left) / wide, y: (y - top) / high },
  );
}
