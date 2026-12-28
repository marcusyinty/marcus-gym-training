// The weekly report as an image to keep or share: always 1080 px wide, whatever the phone. It is painted on a canvas
// in the colours of the page, so it comes out the same in every browser.
import floorDark from '../assets/floor-dark.webp';
import floorLight from '../assets/floor-light.webp';
import type { UiTranslations } from '../data/translations';
import { BAR, barDrop, barPath, barPlates, barTilt } from './barbell';
import type { Cycle } from './model';
import type { ReportDayView, ReportView } from './reportView';
import { localDateStamp } from './weeks';

const WIDTH = 1080;
const PAD = 72;
const INNER = WIDTH - 2 * PAD;
const COLUMN = 436;
const FLOOR_TILE = 650;
const SITE = 'marcus-gym-training.vercel.app';

// A past week is named after its own start day, the current week after today
export const reportFileName = (cycle: Cycle, now: Date): string =>
  `marcus-weekly-summary-${(cycle.endedAt && localDateStamp(cycle.startedAt)) || localDateStamp(now.toISOString())}.jpg`;

const heading = (size: number, weight = 850) => `${weight} condensed ${size}px Archivo, "Noto Sans SC Heavy", system-ui, sans-serif`;
const body = (size: number, weight = 600) => `${weight} ${size}px Archivo, system-ui, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif`;

const loadPicture = async (url: string): Promise<HTMLImageElement> => {
  const picture = new Image();
  picture.src = url;
  await picture.decode();
  return picture;
};

type Colours = Record<'bg' | 'ink' | 'mute' | 'line', string>;

// Paints from top to bottom and returns the height it took. Run once to measure and once for real.
const paint = (ctx: CanvasRenderingContext2D, view: ReportView, t: UiTranslations, { ink, mute, line }: Colours): number => {
  let y = PAD;
  const write = (text: string, x: number, baseline: number, font: string, colour = ink, align: CanvasTextAlign = 'left') => {
    ctx.font = font;
    ctx.fillStyle = colour;
    ctx.textAlign = align;
    ctx.fillText(text, x, baseline);
  };
  // The largest size up to `size` at which the text is no wider than `room`
  const fit = (text: string, font: (size: number) => string, size: number, room: number): number => {
    ctx.font = font(size);
    return Math.min(size, Math.floor((size * room) / ctx.measureText(text).width));
  };
  // A text across the whole page with its top at `y`, which moves on to its baseline
  const writeBig = (text: string, size: number) => {
    const font = heading(fit(text, heading, size, INNER), 880);
    ctx.font = font;
    ctx.textAlign = 'left';
    const { actualBoundingBoxAscent, actualBoundingBoxLeft } = ctx.measureText(text);
    y += actualBoundingBoxAscent;
    write(text, PAD + actualBoundingBoxLeft, y, font);
  };

  // The week
  write(t.reportBrand, PAD, y + 28, heading(36, 800));
  write(view.dates, WIDTH - PAD, y + 28, body(32), mute, 'right');
  y += 78;
  writeBig(view.title, 330);

  // Its bar
  y += 64;
  const scale = INNER / BAR.width;
  const load = view.shares.reduce((sum, share) => sum + share, 0) / view.shares.length;
  ctx.save();
  ctx.translate(PAD, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D(barPath(load)));
  const along = (x: number, draw: () => void) => {
    ctx.save();
    ctx.translate(x, BAR.middle + barDrop(x, load));
    ctx.rotate(barTilt(x, load));
    draw();
    ctx.restore();
  };
  const block = (width: number, top: number, height: number, radius: number) => {
    ctx.beginPath();
    ctx.roundRect(-width / 2, top, width, height, radius);
  };
  for (const side of [-1, 1]) {
    along(BAR.width / 2 + side * (BAR.collar - 3), () => {
      block(8, -13, 26, 3);
      ctx.fill();
    });
  }
  ctx.lineWidth = 1.5;
  for (const { day, centre } of barPlates(view.shares.length)) {
    const share = Math.min(1, view.shares[day]);
    along(centre, () => {
      block(BAR.plate - 1.5, -BAR.plateHeight / 2 + 0.75, BAR.plateHeight - 1.5, 3.5);
      ctx.stroke();
      if (share === 0) return;
      block(BAR.plate, BAR.plateHeight * (0.5 - share), BAR.plateHeight * share, 4);
      ctx.fill();
    });
  }
  ctx.restore();
  y += BAR.height * scale + 34;

  // What it moved
  writeBig(view.headline.text(view.headline.value), 230);
  write(view.headline.label, PAD, y + 66, body(38), mute);
  y += 184;
  view.totals.forEach(({ label, done, total }, index) => {
    const x = PAD + (index * INNER) / view.totals.length;
    write(String(done), x, y, heading(96));
    const { width } = ctx.measureText(String(done));
    write(`/${total}`, x + width + 4, y, heading(52, 700), mute);
    write(label, x, y + 48, body(34), mute);
  });
  y += 100;

  // Every day, two side by side; each cell returns its height
  const dayCell = (day: ReportDayView, x: number): number => {
    let at = y + 74;
    write(day.title, x, at, heading(56));
    write(`${day.done}/${day.total}`, x + COLUMN, at, heading(40, 750), mute, 'right');
    at += 14;
    for (const { name, top, isTicked, max } of day.rows) {
      const colour = isTicked ? ink : mute;
      at += 48;
      write(name, x, at, body(fit(name, body, 30, COLUMN)), isTicked ? ink : mute);
      at += 41;
      write(top, x, at, heading(40, 800), colour);
      if (max) write(max, x + COLUMN, at, body(27), mute, 'right');
    }
    return at + 44 - y;
  };
  const lastCell = (x: number): number => {
    let at = y + 28;
    if (view.isComplete) {
      const font = heading(46, 720);
      ctx.font = font;
      let row = '';
      const rows: string[] = [];
      // Between words in English, between any two characters in 中文
      for (const part of t.weeklyQuote.match(/[ -~]+?(?: |$)|[^ -~]/g) ?? []) {
        if (row && ctx.measureText(row + part).width > COLUMN) {
          rows.push(row);
          row = '';
        }
        row += part;
      }
      for (const text of [...rows, row]) write(text.trim(), x, (at += 54), font);
      at += 30;
    }
    for (const text of [t.verifiedBadge, SITE]) write(text, x, (at += 42), body(fit(text, body, 29, COLUMN)), mute);
    return at + 44 - y;
  };
  const cells = [...view.days.map((day) => (x: number) => dayCell(day, x)), lastCell];
  for (let index = 0; index < cells.length; index += 2) {
    ctx.fillStyle = line;
    ctx.fillRect(PAD, y, INNER, 3);
    y += Math.max(cells[index](PAD), cells[index + 1]?.(WIDTH - PAD - COLUMN) ?? 0);
  }
  return y + PAD - 44;
};

export const reportImage = async (view: ReportView, t: UiTranslations): Promise<Blob> => {
  const root = document.documentElement;
  const colour = (name: string) => getComputedStyle(root).getPropertyValue(name).trim();
  const colours: Colours = { bg: colour('--bg'), ink: colour('--ink'), mute: colour('--mute'), line: colour('--line') };
  const [floor] = await Promise.all([
    loadPicture(root.dataset.mode === 'light' ? floorLight : floorDark),
    document.fonts.load(heading(48), `${view.title}${t.weeklyQuote}`),
    document.fonts.load(body(48), view.title),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  const ctx = canvas.getContext('2d')!;
  canvas.height = Math.ceil(paint(ctx, view, t, colours)); // this clears it again
  ctx.fillStyle = colours.bg;
  ctx.fillRect(0, 0, WIDTH, canvas.height);
  const tile = ctx.createPattern(floor, 'repeat');
  if (tile) {
    tile.setTransform(new DOMMatrix().scale(FLOOR_TILE / floor.width));
    ctx.fillStyle = tile;
    ctx.fillRect(0, 0, WIDTH, canvas.height);
  }
  paint(ctx, view, t, colours);
  // Not toBlob: that waits for a quiet moment, which can take Chrome seconds
  const image = canvas.toDataURL('image/jpeg', 0.92);
  if (!image.startsWith('data:image/jpeg')) throw new Error('The browser gave no image');
  return (await fetch(image)).blob();
};
