// The app's motion engine. Everything that moves is a damped spring on one shared animation loop. A spring can
// be grabbed, stopped or sent somewhere else at any moment and keeps its speed, so a tap never waits for an
// animation to finish. Springs draw straight to the page (no React render per frame), and the loop sleeps
// when nothing moves.

export interface SpringOptions {
  k?: number; // stiffness: higher is quicker
  c?: number; // damping: lower swings longer
  eps?: number; // how close to the target counts as arrived
}

export interface GoOptions {
  v?: number; // starting speed (units per second), e.g. of the finger that let go
  end?: () => void; // called once on arrival; forgotten when the spring is sent somewhere else first
}

export interface Spring {
  readonly x: number;
  readonly to: number;
  readonly v: number;
  go: (to: number, options?: GoOptions) => void;
  // Jumps there and rests
  set: (x: number) => void;
  // Follows a finger: no motion of its own until the next go()
  hold: (x: number) => void;
  // Draws again where it is (after a resize, for example)
  redraw: () => void;
}

export interface LoopEnvironment {
  requestFrame: (callback: (time: number) => void) => unknown;
  now: () => number;
  reducedMotion: () => boolean;
}

export interface MotionLoop {
  spring: (x: number, draw: (x: number, v: number) => void, options?: SpringOptions) => Spring;
  // Runs every frame (dt in seconds) until the returned function is called
  onFrame: (callback: (dt: number, time: number) => void) => () => void;
}

const MAX_FRAME_S = 0.032; // a phone that was asleep must not make everything leap
const SUBSTEPS = 4; // keeps stiff springs stable on slow phones

export const createLoop = ({ requestFrame, now, reducedMotion }: LoopEnvironment): MotionLoop => {
  const moving = new Set<() => boolean>(); // each returns false once it has arrived
  const frames = new Set<(dt: number, time: number) => void>();
  let awake = false;
  let last = 0;

  const tick = (time: number, dt: number) => {
    // Copies: a draw or an end may start or stop springs
    for (const advance of [...moving]) if (moving.has(advance) && !advance()) moving.delete(advance);
    for (const frame of [...frames]) if (frames.has(frame)) frame(dt, time);
  };
  let step = 0;
  const loop = (time: number) => {
    const dt = Math.min(MAX_FRAME_S, Math.max(0, (time - last) / 1000));
    last = time;
    step = dt / SUBSTEPS;
    tick(time, dt);
    if (moving.size > 0 || frames.size > 0) requestFrame(loop);
    else awake = false;
  };
  const wake = () => {
    if (awake) return;
    awake = true;
    last = now();
    requestFrame(loop);
  };

  const spring: MotionLoop['spring'] = (start, draw, { k = 260, c = 26, eps = 0.001 } = {}) => {
    let x = start;
    let to = start;
    let v = 0;
    let end: (() => void) | undefined;
    const arrive = () => {
      const callback = end;
      end = undefined;
      callback?.();
    };
    const advance = () => {
      for (let i = 0; i < SUBSTEPS; i++) {
        v += (-k * (x - to) - c * v) * step;
        x += v * step;
      }
      if (Math.abs(v) < eps * 8 && Math.abs(x - to) < eps) {
        x = to;
        v = 0;
        moving.delete(advance);
        draw(x, v);
        arrive(); // may send this spring off again
        return moving.has(advance);
      }
      draw(x, v);
      return moving.has(advance);
    };
    const rest = (value: number) => {
      moving.delete(advance);
      end = undefined;
      v = 0;
      x = value;
      draw(x, v);
    };
    return {
      get x() {
        return x;
      },
      get to() {
        return to;
      },
      get v() {
        return v;
      },
      go(target, options = {}) {
        to = target;
        end = options.end;
        if (options.v !== undefined) v = options.v;
        if (reducedMotion()) {
          moving.delete(advance);
          x = to;
          v = 0;
          draw(x, v);
          arrive();
          return;
        }
        moving.add(advance);
        wake();
      },
      set(value) {
        to = value;
        rest(value);
      },
      hold(value) {
        rest(value);
      },
      redraw() {
        draw(x, v);
      },
    };
  };

  return {
    spring,
    onFrame(callback) {
      const frame = (dt: number, time: number) => callback(dt, time);
      frames.add(frame);
      wake();
      return () => {
        frames.delete(frame);
      };
    },
  };
};

const reducedMotionQuery = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
// The phone's "reduce motion" setting: springs jump and nothing loops
export const isMotionReduced = (): boolean => reducedMotionQuery?.matches ?? false;

const loop = createLoop({
  requestFrame: (callback) => requestAnimationFrame(callback),
  now: () => performance.now(),
  reducedMotion: isMotionReduced,
});
export const spring = loop.spring;
export const onFrame = loop.onFrame;

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (x: number, low = 0, high = 1): number => Math.min(high, Math.max(low, x));
// 0 below a, 1 above b, eased in between
export const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
