// Following a finger. `drag` works along one axis with pointer events, so touch, mouse and pen behave the same;
// the element needs a matching CSS touch-action (pan-y for sideways drags, none for both), otherwise the
// browser scrolls instead. `pullDown` is for things that also scroll: it takes over when the content is
// already at its top and the finger moves down.

export interface DragHandlers {
  down?: (event: PointerEvent) => void; // finger on the glass, nothing decided yet
  start?: () => void; // it is a drag along our axis
  move: (distance: number) => void; // px since the finger went down
  end: (speed: number) => void; // px per second at the moment of letting go
  tap?: (event: PointerEvent) => void; // let go without moving
  cancel?: () => void; // went the other way, or the browser took the finger, before it became a drag
}

const START_PX = 10; // less than this is still a tap
const GIVE_UP_PX = 10;
const PULL_PX = 5; // an iPhone sends no click once a touch was taken over
const STOPPED_MS = 90; // the finger rested before it let go: no throw

const createSpeed = () => {
  let speed = 0;
  let lastPosition = 0;
  let lastTime = 0;
  return {
    reset(position: number, time: number) {
      speed = 0;
      lastPosition = position;
      lastTime = time;
    },
    add(position: number, time: number) {
      const ms = time - lastTime;
      if (ms <= 0) return;
      speed += (((position - lastPosition) / ms) * 1000 - speed) * 0.5;
      lastPosition = position;
      lastTime = time;
    },
    at: (time: number) => (time - lastTime > STOPPED_MS ? 0 : speed),
  };
};

// The click a browser sends after a mouse drag is not a tap on whatever lies there
const swallowNextClick = () => {
  const swallow = (event: Event) => {
    event.stopPropagation();
    event.preventDefault();
  };
  window.addEventListener('click', swallow, { capture: true, once: true });
  window.setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 50);
};

export const drag = (element: HTMLElement, axis: 'x' | 'y', handlers: DragHandlers): (() => void) => {
  let pointer: number | null = null;
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  const speed = createSpeed();

  const down = (event: PointerEvent) => {
    if (pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    isDragging = false;
    speed.reset(axis === 'x' ? startX : startY, event.timeStamp);
    handlers.down?.(event);
  };
  const move = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    const along = axis === 'x' ? dx : dy;
    const across = axis === 'x' ? dy : dx;
    if (!isDragging) {
      if (Math.abs(across) > GIVE_UP_PX && Math.abs(across) > Math.abs(along)) {
        pointer = null;
        handlers.cancel?.();
        return;
      }
      // Along must win, so a sideways and a downward drag on the same spot never both start
      if (Math.abs(along) < START_PX || Math.abs(along) < Math.abs(across)) return;
      isDragging = true;
      try {
        element.setPointerCapture(event.pointerId);
      } catch (e) {
        // the pointer is already gone
      }
      handlers.start?.();
    }
    speed.add(axis === 'x' ? event.clientX : event.clientY, event.timeStamp);
    handlers.move(along);
  };
  const up = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    if (isDragging) {
      isDragging = false;
      if (event.type === 'pointerup') swallowNextClick();
      handlers.end(speed.at(event.timeStamp));
    } else if (event.type === 'pointerup') handlers.tap?.(event);
    else handlers.cancel?.();
  };

  element.addEventListener('pointerdown', down);
  element.addEventListener('pointermove', move);
  element.addEventListener('pointerup', up);
  element.addEventListener('pointercancel', up);
  return () => {
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointermove', move);
    element.removeEventListener('pointerup', up);
    element.removeEventListener('pointercancel', up);
  };
};

export type PullHandlers = Pick<DragHandlers, 'start' | 'move' | 'end'>;

// `scroller` is what scrolls inside `element` (or `element` itself); `handle` can be pulled with a mouse too
export const pullDown = (element: HTMLElement, scroller: HTMLElement, handle: HTMLElement | null, handlers: PullHandlers): (() => void) => {
  let state: 'idle' | 'undecided' | 'pulling' = 'idle';
  let startX = 0;
  let startY = 0;
  const speed = createSpeed();

  const touchStart = (event: TouchEvent) => {
    if (event.touches.length !== 1) {
      if (state === 'pulling') handlers.end(0);
      state = 'idle';
      return;
    }
    const target = event.target as Element;
    // Text fields and things with their own sideways drag keep the finger
    state = target.closest('textarea, input, [data-own-drag]') ? 'idle' : 'undecided';
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
    speed.reset(startY, event.timeStamp);
  };
  const touchMove = (event: TouchEvent) => {
    if (state === 'idle') return;
    const { clientX, clientY } = event.touches[0];
    const dx = clientX - startX;
    const dy = clientY - startY;
    if (state === 'undecided') {
      if (Math.hypot(dx, dy) < PULL_PX) return;
      if (dy <= 0 || Math.abs(dx) > dy || scroller.scrollTop > 0 || !event.cancelable) {
        state = 'idle'; // the browser scrolls
        return;
      }
      state = 'pulling';
      handlers.start?.();
    }
    if (event.cancelable) event.preventDefault();
    speed.add(clientY, event.timeStamp);
    handlers.move(dy);
  };
  const touchEnd = (event: TouchEvent) => {
    if (state === 'pulling') handlers.end(speed.at(event.timeStamp));
    state = 'idle';
  };

  element.addEventListener('touchstart', touchStart, { passive: true });
  element.addEventListener('touchmove', touchMove, { passive: false });
  element.addEventListener('touchend', touchEnd);
  element.addEventListener('touchcancel', touchEnd);

  // With a mouse only the handle pulls: everywhere else a drag selects text or presses buttons
  let mouseStartY: number | null = null;
  const mouseDown = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || event.button !== 0 || !handle || (event.target as Element).closest('button, a')) return;
    mouseStartY = event.clientY;
    speed.reset(mouseStartY, event.timeStamp);
    try {
      handle.setPointerCapture(event.pointerId);
    } catch (e) {
      // the pointer is already gone
    }
    handlers.start?.();
  };
  const mouseMove = (event: PointerEvent) => {
    if (mouseStartY === null) return;
    speed.add(event.clientY, event.timeStamp);
    handlers.move(Math.max(0, event.clientY - mouseStartY));
  };
  const mouseUp = (event: PointerEvent) => {
    if (mouseStartY === null) return;
    mouseStartY = null;
    handlers.end(speed.at(event.timeStamp));
  };
  handle?.addEventListener('pointerdown', mouseDown);
  handle?.addEventListener('pointermove', mouseMove);
  handle?.addEventListener('pointerup', mouseUp);
  handle?.addEventListener('pointercancel', mouseUp);

  return () => {
    element.removeEventListener('touchstart', touchStart);
    element.removeEventListener('touchmove', touchMove);
    element.removeEventListener('touchend', touchEnd);
    element.removeEventListener('touchcancel', touchEnd);
    handle?.removeEventListener('pointerdown', mouseDown);
    handle?.removeEventListener('pointermove', mouseMove);
    handle?.removeEventListener('pointerup', mouseUp);
    handle?.removeEventListener('pointercancel', mouseUp);
  };
};
