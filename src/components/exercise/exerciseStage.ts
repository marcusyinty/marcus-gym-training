// The exercise screen grows out of the tapped row and shrinks back into it. The row's picture becomes the video:
// one frame of the picture's shape moves and grows, and only the window it is seen through changes shape, so the
// lifter never jumps. Tapping the video opens the window over the whole screen.
import { coverTop, PICTURE_ASPECT } from '../../lib/cover';
import { drag } from '../../motion/drag';
import { clamp, lerp, smooth, spring } from '../../motion/spring';

export interface PictureFrame {
  focus: number;
  zoom: number;
}

export interface ExerciseStage {
  open: (row: HTMLElement, picture: PictureFrame) => void;
  close: () => void;
  setFull: (isFull: boolean) => void;
  layoutChanged: () => void;
  destroy: () => void;
}

interface Events {
  onMove: (amount: number) => void; // 0 closed to 1 open
  onPull: () => void; // pulled down far enough: close it
  onTapPicture: () => void;
  onClosed: () => void;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const mix = (a: Box, b: Box, t: number): Box => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
const PULL_SPEED = 500; // px per second
const PULL_FAR = 0.3;

export const createExerciseStage = (root: HTMLElement, events: Events): ExerciseStage => {
  const one = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const media = one('.ex-media');
  const grey = one('.ex-grey');
  const black = one('.ex-black');
  const hero = one('.ex-hero');
  const words = one('.ex-words');
  const buttons = one('.ex-buttons');
  const shade = one('.ex-shade');
  const panel = one('.ex-panel');
  const player = one('.ex-player');

  let row: HTMLElement | null = null;
  let picture: PictureFrame = { focus: 0.5, zoom: 1 };
  let width = 0;
  let height = 0;
  let panelTop = 0;
  let heroBox: Box = { x: 0, y: 0, w: 1, h: 1 };
  let fromRow: Box = heroBox;
  let fromPicture: Box = heroBox;
  let isOpen = false;
  let thrown = 0;

  const measureLayout = () => {
    width = root.offsetWidth;
    height = root.offsetHeight;
    panelTop = panel.offsetTop;
    heroBox = { x: hero.offsetLeft, y: hero.offsetTop, w: hero.offsetWidth, h: hero.offsetHeight };
  };
  // Where the row rests, in our own coordinates. The page behind may be scaled right now: that is taken out.
  const measureRow = () => {
    if (!row) return;
    const page = row.closest<HTMLElement>('.home')!;
    const pageBox = page.getBoundingClientRect();
    const scale = pageBox.width / page.offsetWidth || 1;
    const left = root.offsetLeft;
    const at = (element: Element): Box => {
      const box = element.getBoundingClientRect();
      return { x: (box.left - pageBox.left) / scale - left, y: (box.top - pageBox.top) / scale, w: box.width / scale, h: box.height / scale };
    };
    const rowBox = at(row);
    fromRow = { x: rowBox.x - 6, y: rowBox.y, w: rowBox.w + 12, h: rowBox.h };
    fromPicture = at(row.querySelector('.row-picture')!);
  };

  const draw = () => {
    const t = open.x;
    const f = full.x;
    const isShown = isOpen || t > 0.002;
    root.style.visibility = isShown ? 'visible' : 'hidden';
    if (!isShown) return;

    // The card: from the row's box to the whole screen
    const card = mix(fromRow, { x: 0, y: 0, w: width, h: height }, clamp(t, 0, 1.05));
    const cut = (px: number) => `${Math.max(0, px).toFixed(1)}px`;
    const corner = lerp(20, 0, clamp(t)) + 8 * Math.sin(Math.PI * clamp(t));
    root.style.clipPath = `inset(${cut(card.y)} ${cut(width - card.x - card.w)} ${cut(height - card.y - card.h)} ${cut(card.x)} round ${corner.toFixed(1)}px)`;

    // The window onto the picture, and the picture in it
    const whole: Box = { x: 0, y: 0, w: width, h: height };
    const seen = mix(fromPicture, mix(heroBox, whole, f), clamp(t, 0, 1.03));
    const wholeWidth = Math.min(width, height * PICTURE_ASPECT) * lerp(1, picture.zoom, 0.5);
    const pictureWidth = lerp(fromPicture.w * picture.zoom, lerp(heroBox.w * picture.zoom, wholeWidth, f), clamp(t, 0, 1.03));
    const pictureHeight = pictureWidth / PICTURE_ASPECT;
    const x = seen.x + (seen.w - pictureWidth) / 2;
    const y = seen.y + coverTop(lerp(picture.focus, 0.5, f), pictureHeight, seen.h);
    const scale = pictureWidth / width;
    const inside = (px: number) => cut(px / scale);
    media.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
    media.style.clipPath = `inset(${inside(seen.y - y)} ${inside(x + pictureWidth - seen.x - seen.w)} ${inside(y + pictureHeight - seen.y - seen.h)} ${inside(seen.x - x)} round ${inside(lerp(18, 0, clamp(t)))})`;
    grey.style.opacity = String(1 - smooth(0.3, 0.95, t));

    const arrived = smooth(0.35, 0.95, t);
    const away = clamp(f);
    shade.style.opacity = String(arrived * (1 - away));
    buttons.style.opacity = String(arrived);
    words.style.opacity = String(arrived * (1 - away));
    words.style.transform = `translate3d(0,${away * 60}px,0)`;
    black.style.opacity = player.style.opacity = String(away);
    panel.style.opacity = String(arrived);
    panel.style.transform = `translate3d(0,${(1 - t) * 110 + f * (height - panelTop + 30)}px,0)`;
    events.onMove(t);
  };

  const open = spring(0, draw, { k: 190, c: 24 });
  const full = spring(0, draw, { k: 210, c: 25 });

  const close = () => {
    if (!row) return;
    isOpen = false;
    measureRow();
    full.go(0);
    open.go(0, {
      v: thrown || undefined,
      end: () => {
        if (row) row.style.opacity = '';
        row = null;
        events.onMove(0);
        events.onClosed();
      },
    });
    thrown = 0;
  };

  let from = 0;
  const stopDrag = drag(root, 'y', {
    start: () => {
      from = open.x;
      measureRow();
    },
    move: (distance) => {
      // Up only gives a little, down follows the finger
      open.hold(clamp(from - Math.max(distance * 0.2, distance) / (height * 0.75), 0.02, 1.03));
    },
    end: (speed) => {
      if (speed > PULL_SPEED || open.x < 1 - PULL_FAR) {
        thrown = -Math.max(0, speed) / height;
        events.onPull();
      } else open.go(1, { v: -speed / height });
    },
    tap: (event) => {
      const target = event.target as Element;
      if (target.closest('.ex-hero, .ex-player') && !target.closest('button, .ex-line')) events.onTapPicture();
    },
  });

  const resize = () => {
    if (!row) return;
    measureLayout();
    measureRow();
    draw();
  };
  window.addEventListener('resize', resize);

  return {
    open(nextRow, nextPicture) {
      if (row && row !== nextRow) row.style.opacity = '';
      row = nextRow;
      picture = nextPicture;
      isOpen = true;
      thrown = 0;
      full.set(0);
      measureLayout();
      measureRow();
      row.style.opacity = '0';
      draw(); // visible at once: the focus moves in now
      open.go(1);
    },
    close,
    setFull: (isFull) => full.go(isFull ? 1 : 0),
    layoutChanged() {
      if (!isOpen) return;
      measureLayout();
      draw();
    },
    destroy() {
      stopDrag();
      window.removeEventListener('resize', resize);
      open.hold(open.x);
      full.hold(full.x);
      if (row) row.style.opacity = '';
      row = null;
    },
  };
};
