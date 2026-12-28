// The rest timer as a tank of liquid that drains. It fills the whole window or, put away, a small pill at the top.
// The time always comes from the clock, never from counting frames, so it stays right after the phone was asleep.
import { formatCountdown, RestCountdown, restRemainingMs } from '../../lib/restTime';
import { createChalk } from '../../motion/chalk';
import { drag } from '../../motion/drag';
import { buzz } from '../../motion/haptics';
import { clamp, isMotionReduced, lerp, onFrame, smooth, spring } from '../../motion/spring';
import { createWater } from '../../motion/water';

export interface RestStage {
  start: (countdown: RestCountdown) => void; // the liquid rises over whatever is on the screen
  setCountdown: (countdown: RestCountdown) => void;
  setAway: (isAway: boolean) => void;
  finish: () => void; // time is up: the pill fills to the brim
  leave: () => void;
  burst: () => void; // chalk for a new best
  isHeld: () => boolean; // a finger is changing the time
  destroy: () => void;
}

interface Events {
  onDragTime: (countdown: RestCountdown) => void;
  onCovered: (isCovered: boolean) => void; // nothing of the screen behind can be seen
}

const QUIET_MS = 250; // in the pill, once the water is calm, it is drawn only this often
const RISE_MS = 330; // the buttons come once the liquid has passed them, so the tap that logged the set can't hit one
const LEAST_MS = 1000; // dragging never ends the rest by itself

export const createRestStage = (root: HTMLElement, events: Events): RestStage => {
  const one = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
  const dry = one('.rest-dry');
  const wet = one('.rest-wet');
  const top = one('.rest-top');
  const bottom = one('.rest-bottom');
  const pill = one('.rest-pill');
  const words = all('.rest-words');
  const small = all('.rest-small');
  const times = all('.rest-time');
  const water = createWater();
  const splash = (at: number, force: number) => {
    if (!isMotionReduced()) water.hit(at, force);
  };
  const chalk = createChalk(one<HTMLCanvasElement>('.rest-chalk'), () => getComputedStyle(root).getPropertyValue('--acci'));

  let countdown: RestCountdown = { endsAt: 0, durationMs: 1 };
  let phase: 'hidden' | 'running' | 'over' | 'leaving' = 'hidden';
  let heldMs: number | null = null;
  let isAway = false;
  let isCovered = false;
  let written = '';
  let width = 1;
  let height = 1;
  let pillBox = { x: 0, y: 0, width: 1, height: 1 };
  let wordsY = 0;

  const measure = () => {
    width = root.clientWidth;
    height = root.clientHeight;
    pillBox = { x: pill.offsetLeft, y: pill.offsetTop, width: pill.offsetWidth, height: pill.offsetHeight };
    wordsY = words[0].offsetTop + words[0].offsetHeight / 2;
  };
  const leftMs = () => heldMs ?? restRemainingMs(countdown, Date.now());
  const share = () => clamp(leftMs() / countdown.durationMs);
  const cover = (next: boolean) => {
    if (next === isCovered) return;
    isCovered = next;
    events.onCovered(next);
  };

  const level = spring(0, () => {}, { k: 70, c: 12, eps: 0.0005 });
  const tank = spring(0, () => {}, { k: 170, c: 21 }); // 0 the whole window, 1 the pill
  // The dry floor behind the liquid, and the buttons
  const settle = spring(
    0,
    (x) => {
      dry.style.opacity = String(clamp(x));
      top.style.transform = `translate3d(0,${(1 - x) * -120}px,0)`;
      bottom.style.transform = `translate3d(0,${(1 - x) * 280}px,0)`;
      root.classList.toggle('is-ready', x > 0.85 && phase === 'running');
    },
    { k: 200, c: 24 }
  );

  const draw = (dt: number, time: number, isStill: boolean) => {
    water.step(dt);
    const t = clamp(tank.x, 0, 1.06);
    const box = {
      x: lerp(0, pillBox.x, t),
      y: lerp(0, pillBox.y, t),
      width: lerp(width, pillBox.width, t),
      height: lerp(height, pillBox.height, t),
    };
    const px = (value: number) => `${value.toFixed(1)}px`;
    root.style.clipPath =
      t < 0.001 ? '' : `inset(${px(box.y)} ${px(width - box.x - box.width)} ${px(height - box.y - box.height)} ${px(box.x)} round ${px((pillBox.height / 2) * clamp(t * 1.5))})`;
    wet.style.clipPath = `path("${water.path({ ...box, level: level.x, ripple: lerp(1, 0.12, clamp(t)) }, time, isStill)}")`;

    // The big words shrink into the pill, where the small time takes over
    const big = 1 - smooth(0.1, 0.6, t);
    for (const element of words) {
      element.style.opacity = String(big);
      element.style.transform = `translate3d(0,${(pillBox.y + pillBox.height / 2 - wordsY) * t}px,0) scale(${lerp(1, 0.14, clamp(t))})`;
    }
    for (const element of small) element.style.opacity = String(smooth(0.6, 1, t));
    pill.style.opacity = String(smooth(0.6, 1, t) * clamp(settle.x));
    top.style.opacity = bottom.style.opacity = String(1 - smooth(0, 0.35, t));

    const text = formatCountdown(Math.ceil(leftMs() / 1000)); // rounded up: 0:00 only when it is really over
    if (text !== written) {
      written = text;
      for (const element of times) element.textContent = text;
    }
    cover(phase === 'running' && t < 0.01 && settle.x > 0.95);
  };

  // ---- every frame while something moves, now and then in the calm pill
  let stopFrames: (() => void) | null = null;
  let quiet = 0;
  const stopDrawing = () => {
    stopFrames?.();
    stopFrames = null;
    window.clearInterval(quiet);
    quiet = 0;
  };
  const isCalm = () => isAway && phase !== 'leaving' && tank.x === 1 && settle.v === 0 && Math.abs(level.v) < 0.02 && water.isCalm();
  const drawQuietly = () => {
    if (phase === 'running') level.set(share());
    draw(0, 0, true);
  };
  const startDrawing = () => {
    if (stopFrames) return;
    stopDrawing();
    stopFrames = onFrame((dt, time) => {
      if (phase === 'running') level.go(share());
      draw(dt, time, isMotionReduced());
      if (!isCalm()) return;
      stopDrawing();
      quiet = window.setInterval(drawQuietly, QUIET_MS);
    });
  };

  const hide = () => {
    phase = 'hidden';
    cover(false);
    root.style.visibility = 'hidden';
    root.classList.remove('is-away', 'is-over');
    stopDrawing();
    chalk.stop();
  };

  // ---- dragging up and down changes the time
  const canDrag = () => phase === 'running' && !isAway;
  let startMs = 0;
  let notch = 0;
  const stopDrag = drag(root, 'y', {
    down: (event) => {
      if (canDrag() && !(event.target as Element).closest('button')) splash(event.clientX / width, 320);
    },
    start: () => {
      if (canDrag()) startMs = heldMs = leftMs();
    },
    move: (distance) => {
      if (heldMs === null) return;
      heldMs = clamp(startMs - (distance / height) * countdown.durationMs, LEAST_MS, countdown.durationMs);
      const next = Math.round(heldMs / 5000);
      if (next === notch) return;
      notch = next;
      buzz(4);
      splash(Math.random(), 70);
    },
    end: (speed) => {
      if (heldMs === null) return;
      countdown = { ...countdown, endsAt: Date.now() + heldMs };
      heldMs = null;
      splash(0.5, clamp(speed * 0.4, -600, 600));
      events.onDragTime(countdown);
    },
  });

  const resize = () => {
    if (phase === 'hidden') return;
    measure();
    if (quiet) drawQuietly();
  };
  window.addEventListener('resize', resize);

  let rising = 0;
  return {
    start(next) {
      window.clearTimeout(rising);
      countdown = next;
      heldMs = null;
      phase = 'running';
      isAway = false;
      root.classList.remove('is-away', 'is-over');
      root.style.visibility = 'visible';
      tank.set(0);
      settle.set(0);
      level.set(0);
      measure();
      splash(0.5, -900);
      startDrawing();
      rising = window.setTimeout(() => settle.go(1), isMotionReduced() ? 0 : RISE_MS);
    },
    setCountdown(next) {
      if (next.durationMs > countdown.durationMs) {
        splash(0.25, -520);
        splash(0.8, -300);
      }
      countdown = next;
      if (phase !== 'hidden') startDrawing();
    },
    setAway(next) {
      if (next === isAway || phase !== 'running') return;
      window.clearTimeout(rising);
      heldMs = null;
      isAway = next;
      root.classList.toggle('is-away', next);
      settle.go(1);
      tank.go(next ? 1 : 0);
      startDrawing();
    },
    finish() {
      if (phase !== 'running') return;
      window.clearTimeout(rising);
      heldMs = null;
      phase = 'over';
      isAway = true;
      root.classList.add('is-away', 'is-over');
      root.classList.remove('is-ready');
      settle.go(1);
      tank.go(1);
      level.go(1);
      splash(0.3, 500);
      startDrawing();
    },
    leave() {
      if (phase === 'hidden' || phase === 'leaving') return;
      window.clearTimeout(rising);
      heldMs = null;
      phase = 'leaving';
      root.classList.remove('is-ready');
      settle.go(0);
      if (!isAway) splash(0.3, 500);
      startDrawing();
      level.go(-0.08, { end: hide });
    },
    burst: () => chalk.burst(width / 2, wordsY, 420, 620),
    isHeld: () => heldMs !== null,
    destroy() {
      window.clearTimeout(rising);
      window.removeEventListener('resize', resize);
      stopDrag();
      hide();
      for (const moving of [level, settle, tank]) moving.hold(moving.x);
    },
  };
};
