// The exercise pictures and videos are tall (9 by 16) and shown in windows of other shapes. The window is
// always as wide as the picture; `focus` (0 top to 1 bottom) says where the lifter is, and that spot is kept
// as close to the middle of the window as the picture allows.
import { clamp } from '../motion/spring';

export const PICTURE_ASPECT = 9 / 16; // width / height

// Top edge of the picture inside a window of `windowHeight`, for a picture `pictureHeight` high
export const coverTop = (focus: number, pictureHeight: number, windowHeight: number): number =>
  pictureHeight <= windowHeight ? (windowHeight - pictureHeight) / 2 : clamp(windowHeight / 2 - focus * pictureHeight, windowHeight - pictureHeight, 0);

// The same as a CSS object-position for object-fit: cover
export const coverPosition = (focus: number, windowAspect: number): string => {
  const windowHeight = 1 / windowAspect;
  const pictureHeight = 1 / PICTURE_ASPECT;
  const spare = windowHeight - pictureHeight;
  return `50% ${spare >= 0 ? 50 : ((coverTop(focus, pictureHeight, windowHeight) / spare) * 100).toFixed(1)}%`;
};
