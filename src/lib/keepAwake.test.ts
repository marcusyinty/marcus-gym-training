import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AWAKE_MS, createKeepAwake } from './keepAwake';

const settle = () => vi.advanceTimersByTimeAsync(0);

const setUp = () => {
  const phone = { held: 0, asked: 0, visible: true, refuses: false };
  const locks: { released: boolean; release: () => Promise<void> }[] = [];
  const awake = createKeepAwake({
    request: async () => {
      phone.asked++;
      if (phone.refuses) throw new Error('low battery');
      phone.held++;
      const lock = {
        released: false,
        release: async () => {
          if (!lock.released) phone.held--;
          lock.released = true;
        },
      };
      locks.push(lock);
      return lock;
    },
    isVisible: () => phone.visible,
  });
  const hide = () => {
    phone.visible = false;
    locks.forEach((lock) => lock.release());
    awake.visibilityChanged();
  };
  const show = () => {
    phone.visible = true;
    awake.visibilityChanged();
  };
  return { phone, awake, hide, show };
};

describe('createKeepAwake', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('holds the screen on while an exercise is open, with one lock however often it is touched', async () => {
    const { phone, awake } = setUp();
    awake.touched();
    await settle();
    expect(phone.held).toBe(0); // only looking at the days
    awake.setOpen(true);
    awake.touched();
    awake.touched();
    await settle();
    expect(phone).toMatchObject({ held: 1, asked: 1 });
    awake.setOpen(false);
    await settle();
    expect(phone.held).toBe(0);
  });

  it('stays on for ten minutes after a set, also with everything closed', async () => {
    const { phone, awake } = setUp();
    awake.setOpen(true);
    awake.setLogged();
    awake.setOpen(false);
    await vi.advanceTimersByTimeAsync(AWAKE_MS - 1);
    expect(phone.held).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(phone.held).toBe(0);
  });

  it('lets a forgotten phone sleep, and wakes with the next touch', async () => {
    const { phone, awake } = setUp();
    awake.setOpen(true);
    awake.touched();
    await vi.advanceTimersByTimeAsync(AWAKE_MS);
    expect(phone.held).toBe(0);
    awake.touched();
    await settle();
    expect(phone.held).toBe(1);
  });

  it('asks again when the page comes back, as the browser drops the lock of a hidden page', async () => {
    const { phone, awake, hide, show } = setUp();
    awake.setOpen(true);
    awake.touched();
    await settle();
    hide();
    await settle();
    expect(phone.held).toBe(0);
    show();
    await settle();
    expect(phone).toMatchObject({ held: 1, asked: 2 });
  });

  it('asks again with the next touch after a refusal', async () => {
    const { phone, awake } = setUp();
    phone.refuses = true;
    awake.setOpen(true);
    awake.touched();
    await settle();
    expect(phone).toMatchObject({ held: 0, asked: 1 });
    phone.refuses = false;
    awake.touched();
    await settle();
    expect(phone.held).toBe(1);
  });

  it('gives a lock back that arrives after everything was closed', async () => {
    const { phone, awake } = setUp();
    awake.setOpen(true);
    awake.touched();
    awake.setOpen(false);
    await settle();
    expect(phone).toMatchObject({ held: 0, asked: 1 });
    awake.setOpen(true);
    awake.stop();
    await settle();
    expect(phone.held).toBe(0);
  });
});
