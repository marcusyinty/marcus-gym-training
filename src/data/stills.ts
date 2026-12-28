// The still picture of every exercise video, served by the site itself so it shows at once and without signal:
// /stills/<id>.webp (540px wide) and /stills/<id>-s.webp (216px, for the lists). Both are the whole frame, so
// a picture and its video line up exactly. A video without a still uses its Cloudinary poster instead.
import type { ExerciseMedia } from '../types/workout';

interface Still {
  at: number; // the second of the video the picture was taken: the video starts there, so the picture seems to come alive
  focus: number; // where the lifter is, from the top (0) to the bottom (1) of the frame
  zoom?: number; // a video with black bars left and right is enlarged by this much to hide them
}

const stills: Record<string, Still> = {
  '45-degree-back-extension': { at: 2.12, focus: 0.58 },
  'bicycle-crunches': { at: 1.07, focus: 0.66 },
  'btb-lateral-raise': { at: 3.08, focus: 0.44 },
  'bulgarian-split-squat': { at: 7.2, focus: 0.56 },
  'cable-facepull': { at: 5.6, focus: 0.42 },
  'cable-overhead-tricep-extension': { at: 7.2, focus: 0.44 },
  'db-hammer-curl': { at: 1.06, focus: 0.52 },
  'decline-ab-crunch': { at: 5.6, focus: 0.6 },
  'flat-db-press': { at: 5.6, focus: 0.54 },
  'incline-db-press': { at: 2.4, focus: 0.5 },
  'incline-db-supinated-wrist-curl': { at: 7.2, focus: 0.48 },
  'lat-pulldown': { at: 7.2, focus: 0.46 },
  'leg-press': { at: 2.4, focus: 0.5 },
  'machine-shoulder-press': { at: 5.6, focus: 0.44 },
  'one-arm-dumbbell-row': { at: 5.6, focus: 0.46 },
  rdl: { at: 2.2, focus: 0.58, zoom: 1.53 },
  'reverse-crunch': { at: 0.79, focus: 0.55 },
  'rope-cable-tricep-pushdown': { at: 5.6, focus: 0.44 },
  'seated-cable-row': { at: 2.4, focus: 0.5 },
  'seated-db-pronated-wrist-curls': { at: 2.29, focus: 0.46 },
  'seated-db-supinated-wrist-curls': { at: 2.44, focus: 0.46 },
  'seated-leg-curl': { at: 7.2, focus: 0.5 },
  'seated-leg-extension': { at: 7.2, focus: 0.52 },
  'standing-cable-fly': { at: 7.2, focus: 0.4 },
  'standing-calf-raises': { at: 2.4, focus: 0.62 },
  'straight-arm-cable-pulldown': { at: 5.6, focus: 0.42 },
};

export interface ExercisePicture {
  small: string;
  large: string;
  video: string; // starts at the moment of the picture
  focus: number;
  zoom: number;
}

export const pictureOf = (media: ExerciseMedia | undefined): ExercisePicture | null => {
  if (!media) return null;
  const id = media.id.toLowerCase();
  const still = Object.prototype.hasOwnProperty.call(stills, id) ? stills[id] : undefined;
  if (!still) return { small: media.posterUrl, large: media.posterUrl, video: media.videoUrl, focus: 0.5, zoom: 1 };
  return { small: `/stills/${id}-s.webp`, large: `/stills/${id}.webp`, video: `${media.videoUrl}#t=${still.at}`, focus: still.focus, zoom: still.zoom ?? 1 };
};
