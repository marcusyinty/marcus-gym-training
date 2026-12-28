// Two quick taps at one spot are meant for one thing. When the first one changed what lies there (a sheet came up,
// a layer went away), the second one does nothing: it could clear the week or turn to another day by accident.
const AGAIN_MS = 400;
const CAREFUL_MS = 1000; // before a button with data-careful, which does something that can't be undone
const SPOT_PX = 40;

export const ignoreDoubleTaps = () => {
  let last = { time: -Infinity, x: 0, y: 0, target: null as Element | null };
  const onClick = (event: MouseEvent) => {
    if (event.detail === 0) return; // from a key
    const { timeStamp: time, clientX: x, clientY: y } = event;
    const target = (event.target as Element).closest('button, a, input, [role=slider]') ?? (event.target as Element);
    const gap = time - last.time;
    const isSecond = Math.hypot(x - last.x, y - last.y) < SPOT_PX && (target.matches('[data-careful]') ? gap < CAREFUL_MS : gap < AGAIN_MS && target !== last.target);
    if (isSecond) {
      event.preventDefault();
      event.stopPropagation();
    }
    last = { time, x, y, target: isSecond ? last.target : target };
  };
  window.addEventListener('click', onClick, { capture: true });
};
