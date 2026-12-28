import { describe, expect, it, vi } from 'vitest';
import { createLoop } from './spring';

// A clock we step by hand: every call to `step` runs one screen frame
const setup = (reduced = false) => {
  let time = 0;
  let queued: ((t: number) => void) | null = null;
  const loop = createLoop({ requestFrame: (cb) => (queued = cb), now: () => time, reducedMotion: () => reduced });
  const step = (ms = 16) => {
    const frame = queued;
    queued = null;
    time += ms;
    frame?.(time);
  };
  return { loop, step, isIdle: () => queued === null };
};

describe('spring', () => {
  it('moves to its target, lands on it exactly, calls end once and lets the loop sleep', () => {
    const { loop, step, isIdle } = setup();
    const drawn: number[] = [];
    const end = vi.fn();
    const s = loop.spring(0, (x) => drawn.push(x), { k: 200, c: 24 });
    s.go(1, { end });
    for (let i = 0; i < 200; i++) step();
    expect(drawn[0]).toBeGreaterThan(0);
    expect(drawn[0]).toBeLessThan(0.2);
    expect(s.x).toBe(1);
    expect(drawn[drawn.length - 1]).toBe(1);
    expect(end).toHaveBeenCalledTimes(1);
    expect(isIdle()).toBe(true);
  });

  it('keeps its speed when it is sent somewhere else half-way (nothing stops first), and drops the old end', () => {
    const { loop, step } = setup();
    const first = vi.fn();
    const s = loop.spring(0, () => {}, { k: 200, c: 20 });
    s.go(1, { end: first });
    for (let i = 0; i < 6; i++) step();
    const speed = s.v;
    expect(speed).toBeGreaterThan(1);
    s.go(0);
    expect(s.v).toBe(speed);
    step();
    // Still travelling up for a moment before it turns round
    expect(s.v).toBeGreaterThan(0);
    for (let i = 0; i < 300; i++) step();
    expect(s.x).toBe(0);
    expect(first).not.toHaveBeenCalled();
  });

  it('starts with the speed of the finger that let go', () => {
    const { loop, step } = setup();
    const s = loop.spring(0, () => {}, { k: 150, c: 19 });
    s.go(0, { v: 5 });
    step();
    expect(s.x).toBeGreaterThan(0.04);
  });

  it('hold follows a finger with no motion of its own; set jumps', () => {
    const { loop, step, isIdle } = setup();
    const drawn: number[] = [];
    const s = loop.spring(0, (x) => drawn.push(x), {});
    s.go(1);
    step();
    s.hold(0.4);
    expect(s.x).toBe(0.4);
    step();
    step();
    expect(s.x).toBe(0.4);
    s.set(2);
    expect([s.x, s.to, s.v]).toEqual([2, 2, 0]);
    expect(drawn[drawn.length - 1]).toBe(2);
    step();
    expect(isIdle()).toBe(true);
  });

  it('with reduced motion it jumps straight to the target and still calls end', () => {
    const { loop, isIdle } = setup(true);
    const drawn: number[] = [];
    const end = vi.fn();
    const s = loop.spring(0, (x) => drawn.push(x), {});
    s.go(1, { v: 9, end });
    expect(drawn).toEqual([1]);
    expect(end).toHaveBeenCalledTimes(1);
    expect(isIdle()).toBe(true);
  });

  it('stays calm after a long pause (the phone was asleep): one frame never counts as more than 32ms', () => {
    const { loop, step } = setup();
    const s = loop.spring(0, () => {}, { k: 600, c: 20 });
    s.go(1);
    step(60_000);
    expect(Math.abs(s.x)).toBeLessThan(2);
    for (let i = 0; i < 300; i++) step();
    expect(s.x).toBe(1);
  });

  it('a spring removed by its own draw or end does not break the others', () => {
    const { loop, step } = setup();
    const a = loop.spring(0, () => {}, { k: 400, c: 40 });
    const b = loop.spring(0, () => {}, { k: 100, c: 20 });
    a.go(1, { end: () => a.go(0) });
    b.go(1);
    for (let i = 0; i < 400; i++) step();
    expect([a.x, b.x]).toEqual([0, 1]);
  });
});

describe('onFrame', () => {
  it('runs every frame until removed', () => {
    const { loop, step, isIdle } = setup();
    const seen: number[] = [];
    const stop = loop.onFrame((dt) => seen.push(dt));
    step(10);
    step(10);
    stop();
    step(10);
    expect(seen).toEqual([0.01, 0.01]);
    expect(isIdle()).toBe(true);
  });
});
