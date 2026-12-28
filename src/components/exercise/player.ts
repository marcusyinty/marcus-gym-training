// The full picture is moved by hand: a finger that slides sideways goes through the movement at its own pace, and
// the line at the bottom shows where the video is.
import { drag } from '../../motion/drag';
import { clamp, onFrame } from '../../motion/spring';

export interface Player {
  show: (isShown: boolean) => void;
  destroy: () => void;
}

const LAST_S = 0.05; // the very end would start the loop again
const KEY_S = 0.1;

export const createPlayer = (root: HTMLElement, video: HTMLVideoElement): Player => {
  const line = root.querySelector<HTMLElement>('.ex-line')!;
  const fill = line.firstElementChild as HTMLElement;
  let from = 0;
  let wanted: number | null = null; // seconds, while a finger decides
  let wasPlaying = false;

  const draw = () => {
    const share = clamp((wanted ?? video.currentTime) / (video.duration || 1));
    fill.style.transform = `scaleX(${share.toFixed(4)})`;
    line.setAttribute('aria-valuenow', String(Math.round(share * 100)));
  };
  // One picture after the other: the next jump waits until the last one has arrived
  const follow = () => {
    if (wanted !== null && !video.seeking && Math.abs(video.currentTime - wanted) > 0.01) video.currentTime = wanted;
  };
  const goTo = (seconds: number) => {
    wanted = clamp(seconds, 0, Math.max(0, video.duration - LAST_S));
    follow();
    draw();
  };
  const letGo = () => {
    if (wanted === null) return;
    video.currentTime = wanted;
    wanted = null;
    if (wasPlaying) video.play().catch(() => {});
  };
  const grab = () => {
    wasPlaying = !video.paused;
    video.pause();
    from = video.currentTime;
  };

  const stopDrag = drag(root, 'x', {
    start: grab,
    move: (distance) => goTo(from + (distance / root.clientWidth) * video.duration),
    end: letGo,
    tap: (event) => {
      if (!(event.target as Element).closest('.ex-line')) return;
      const { left, width } = line.getBoundingClientRect();
      grab();
      goTo(((event.clientX - left) / width) * video.duration);
      letGo();
    },
  });
  const onKey = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    grab();
    goTo(from + step * KEY_S);
    letGo();
  };
  line.addEventListener('keydown', onKey);

  let isShown = false;
  let stopFrames: (() => void) | null = null;
  const update = () => {
    if (isShown && !video.paused) stopFrames ??= onFrame(draw);
    else {
      stopFrames?.();
      stopFrames = null;
    }
    follow();
    draw();
  };
  const changes = ['playing', 'pause', 'seeked'];
  for (const change of changes) video.addEventListener(change, update);
  return {
    show(next) {
      isShown = next;
      update();
    },
    destroy() {
      stopDrag();
      stopFrames?.();
      line.removeEventListener('keydown', onKey);
      for (const change of changes) video.removeEventListener(change, update);
    },
  };
};
