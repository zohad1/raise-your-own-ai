/** Things for people without a camera at hand. Drawn here, and seen by the same eye. */
export interface Toy {
  name: string;
  drawing: string;
}

export const TOYS: readonly Toy[] = [
  {
    name: 'Cup',
    drawing:
      '<path d="M142 78h22a26 26 0 0 1 0 60h-26" fill="none" stroke="#d9442e" stroke-width="14"/><path d="M40 56h108l-9 104a16 16 0 0 1-16 14H65a16 16 0 0 1-16-14z" fill="#ef5b41"/><ellipse cx="94" cy="56" rx="54" ry="14" fill="#5a2a1c"/><path d="M58 84l6 70" stroke="#ff9d86" stroke-width="8" stroke-linecap="round"/>',
  },
  {
    name: 'Key',
    drawing:
      '<circle cx="62" cy="62" r="34" fill="none" stroke="#c9a13b" stroke-width="18"/><path d="M86 86l76 76M140 140l22-20M118 118l16-16" stroke="#c9a13b" stroke-width="16" stroke-linecap="round"/><path d="M44 44a26 26 0 0 1 24-8" stroke="#f3dc93" stroke-width="6" fill="none" stroke-linecap="round"/>',
  },
  {
    name: 'Apple',
    drawing:
      '<path d="M100 62c-22-20-66-8-66 38 0 40 30 76 50 76 8 0 10-4 16-4s8 4 16 4c20 0 50-36 50-76 0-46-44-58-66-38z" fill="#6fae2e"/><path d="M100 64c0-20 6-32 16-42" stroke="#5b3a1d" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M108 44c14-20 34-18 44-14-8 16-26 24-44 14z" fill="#2f7d32"/><path d="M52 92c2-14 10-20 20-22" stroke="#c8ea94" stroke-width="8" fill="none" stroke-linecap="round"/>',
  },
  {
    name: 'Duck',
    drawing:
      '<path d="M28 118c26 10 40-2 48-16 20 8 50 10 62-2 14-12 26-6 32-18 12 60-28 88-72 88-42 0-70-20-70-52z" fill="#ffc928"/><circle cx="78" cy="70" r="38" fill="#ffd84f"/><path d="M42 66c-22-2-30 6-32 16 14 6 26 6 36 2z" fill="#f07c1b"/><circle cx="68" cy="60" r="6" fill="#1b1b1b"/><path d="M92 128c20 12 42 6 54-10" stroke="#dd9f12" stroke-width="8" fill="none" stroke-linecap="round"/>',
  },
  {
    name: 'Book',
    drawing:
      '<path d="M36 40l104-14 24 122-104 18z" fill="#2c5aa8"/><path d="M60 166l104-18 4 12-102 18c-8 0-10-8-6-12z" fill="#f1ead7"/><path d="M36 40c-8 2-10 10-8 18l24 116c2 8 8 6 12 4L60 166z" fill="#1d3f7c"/><path d="M66 62l62-9M70 82l44-6" stroke="#f3d27a" stroke-width="8" stroke-linecap="round"/>',
  },
  {
    name: 'Ball',
    drawing:
      '<circle cx="100" cy="100" r="74" fill="#f5f5f2"/><path d="M100 72l27 20-10 32H83L73 92z" fill="#222"/><path d="M100 72V28M127 92l42-14M117 124l26 36M83 124l-26 36M73 92L31 78" stroke="#222" stroke-width="6"/><path d="M80 28h40l-20 14zM170 76l4 34-14-12zM146 158l-28 16 6-18zM30 76l-4 34 14-12zM54 158l28 16-6-18z" fill="#222"/>',
  },
  {
    name: 'Sock',
    drawing:
      '<path d="M66 22h58v82c0 10 6 16 14 22l22 18c22 18 4 42-22 34-34-10-72-34-72-62z" fill="#b04aa0"/><path d="M62 22h66v22H62z" fill="#f2d5ec"/><path d="M66 62h58M66 82h58" stroke="#f2d5ec" stroke-width="8"/><path d="M150 138c18 14 8 40-20 38" fill="#f2d5ec"/>',
  },
  {
    name: 'Spoon',
    drawing:
      '<ellipse cx="62" cy="62" rx="32" ry="44" transform="rotate(-45 62 62)" fill="#a9b4bd"/><ellipse cx="58" cy="58" rx="20" ry="30" transform="rotate(-45 58 58)" fill="#d7dee3"/><path d="M88 88l78 78" stroke="#a9b4bd" stroke-width="14" stroke-linecap="round"/>',
  },
];

const ROOMS = [
  { base: '#b98352', mark: '#9c6a3d', kind: 'boards' },
  { base: '#d8dde2', mark: '#b4bdc6', kind: 'tiles' },
  { base: '#7a8b4f', mark: '#65753f', kind: 'dots' },
  { base: '#5f6f86', mark: '#4b5a70', kind: 'checks' },
] as const;

const SIDE = 480;

/** How a toy lies there. Every time a little different, as in a real hand. */
export interface Pose {
  room: number;
  turn: number;
  size: number;
  x: number;
  y: number;
  light: number;
}

export const newPose = (): Pose => ({
  room: Math.floor(Math.random() * ROOMS.length),
  turn: (Math.random() - 0.5) * 0.9,
  size: 0.72 + Math.random() * 0.22,
  x: (Math.random() - 0.5) * 0.1,
  y: (Math.random() - 0.5) * 0.1,
  light: 0.82 + Math.random() * 0.3,
});

function drawRoom(pen: CanvasRenderingContext2D, index: number) {
  const room = ROOMS[index % ROOMS.length] ?? ROOMS[0];
  pen.fillStyle = room.base;
  pen.fillRect(0, 0, SIDE, SIDE);
  pen.fillStyle = room.mark;
  if (room.kind === 'boards') {
    for (let y = 0; y < SIDE; y += 96) pen.fillRect(0, y, SIDE, 5);
    for (let i = 0; i < 5; i++) pen.fillRect((i * 211) % SIDE, i * 96, 5, 96);
  } else if (room.kind === 'tiles') {
    for (let i = 0; i < SIDE; i += 120) {
      pen.fillRect(i, 0, 6, SIDE);
      pen.fillRect(0, i, SIDE, 6);
    }
  } else {
    const step = room.kind === 'dots' ? 40 : 60;
    for (let y = 0; y < SIDE; y += step) {
      for (let x = (y / step) % 2 ? step : 0; x < SIDE; x += step * 2) {
        if (room.kind === 'dots') {
          pen.beginPath();
          pen.arc(x + 10, y + 10, 7, 0, 7);
          pen.fill();
        } else pen.fillRect(x, y, step, step);
      }
    }
  }
}

const pictures = new Map<string, HTMLImageElement>();

export function pictureOf(toy: Toy): HTMLImageElement {
  const known = pictures.get(toy.name);
  if (known) return known;
  const picture = new Image(200, 200);
  picture.src = addressOf(toy);
  pictures.set(toy.name, picture);
  return picture;
}

export const addressOf = (toy: Toy) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">${toy.drawing}</svg>`)}`;

/** Draws the table with a toy, or without one. `now` lets the toy tremble a little. */
export function drawTable(canvas: HTMLCanvasElement, toy: Toy | null, pose: Pose, now: number) {
  const pen = canvas.getContext('2d');
  if (!pen) return;
  if (canvas.width !== SIDE) {
    canvas.width = SIDE;
    canvas.height = SIDE;
  }
  drawRoom(pen, pose.room);
  if (toy) {
    const size = SIDE * pose.size;
    pen.save();
    pen.translate(SIDE * (0.5 + pose.x), SIDE * (0.5 + pose.y));
    pen.rotate(pose.turn + 0.05 * Math.sin(now / 700));
    pen.shadowColor = 'rgb(0 0 0 / 45%)';
    pen.shadowBlur = 24;
    pen.shadowOffsetY = 12;
    pen.drawImage(pictureOf(toy), -size / 2, -size / 2, size, size);
    pen.restore();
  }
  pen.fillStyle =
    pose.light < 1 ? `rgb(10 10 30 / ${1 - pose.light})` : `rgb(255 240 200 / ${pose.light - 1})`;
  pen.fillRect(0, 0, SIDE, SIDE);
}
