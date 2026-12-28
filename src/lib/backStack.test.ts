import { describe, expect, it, vi } from 'vitest';
import { createBackStack } from './backStack';

// A tiny browser history: entries with a state, back/forward/go, popstate a moment later
const setup = () => {
  const entries: unknown[] = [{ from: 'the site before' }, null];
  let at = 1;
  const listeners: (() => void)[] = [];
  const timers: (() => void)[] = [];
  const travel = (n: number) => {
    timers.push(() => {
      at = Math.min(entries.length - 1, Math.max(0, at + n));
      listeners.forEach((listener) => listener());
    });
  };
  const stack = createBackStack({
    history: {
      get state() {
        return entries[at];
      },
      pushState: (state: unknown) => {
        entries.splice(at + 1);
        entries.push(state);
        at += 1;
      },
      go: travel,
    },
    onPop: (listener) => listeners.push(listener),
    later: (callback) => timers.push(callback),
  });
  const run = () => {
    for (let i = 0; i < 50 && timers.length > 0; i++) timers.shift()!();
  };
  return { stack, run, back: () => (travel(-1), run()), forward: () => (travel(1), run()), where: () => at };
};

describe('back stack', () => {
  it('back closes the newest layer first and only then leaves the site', () => {
    const { stack, run, back, where } = setup();
    const closed: string[] = [];
    stack.open(() => closed.push('exercise'));
    run();
    stack.open(() => closed.push('sheet'));
    run();
    back();
    expect(closed).toEqual(['sheet']);
    back();
    expect(closed).toEqual(['sheet', 'exercise']);
    expect(where()).toBe(1);
    back();
    expect(where()).toBe(0); // the site before
  });

  it('a layer closed with its button takes its entry along', () => {
    const { stack, run, where } = setup();
    const close = vi.fn();
    const remove = stack.open(close);
    run();
    expect(where()).toBe(2);
    remove();
    run();
    expect(where()).toBe(1);
    expect(close).not.toHaveBeenCalled();
  });

  it('two layers closed at once go back in one step', () => {
    const { stack, run, where, back } = setup();
    const a = stack.open(() => {});
    run();
    const b = stack.open(() => {});
    run();
    b();
    a();
    run();
    expect(where()).toBe(1);
    back();
    expect(where()).toBe(0);
  });

  it('one layer replacing another leaves the history alone, and back closes the new one', () => {
    const { stack, run, where, back } = setup();
    const closed: string[] = [];
    const remove = stack.open(() => closed.push('menu'));
    run();
    remove();
    stack.open(() => closed.push('report'));
    run();
    expect(where()).toBe(2);
    back();
    expect(closed).toEqual(['report']);
  });

  it('forward after closing does not leave a dead entry in front', () => {
    const { stack, run, back, forward, where } = setup();
    stack.open(() => {});
    run();
    back();
    expect(where()).toBe(1);
    forward();
    expect(where()).toBe(1);
  });

  it('Escape closes the newest layer and takes its entry along', () => {
    const { stack, run, where } = setup();
    const closed: string[] = [];
    stack.open(() => closed.push('exercise'));
    run();
    stack.open(() => closed.push('sheet'));
    run();
    expect(stack.closeTop()).toBe(true);
    run();
    expect(closed).toEqual(['sheet']);
    expect(where()).toBe(2);
    stack.closeTop();
    run();
    expect(where()).toBe(1);
    expect(stack.closeTop()).toBe(false);
  });

  it('removing twice, or after back already closed it, changes nothing', () => {
    const { stack, run, back, where } = setup();
    const remove = stack.open(() => remove());
    run();
    back();
    remove();
    remove();
    run();
    expect(where()).toBe(1);
  });
});
