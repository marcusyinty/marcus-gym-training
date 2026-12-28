// The barbell of a week: one pair of plates for each training day, filled as far as the day is done. Drawn on the
// report, in the list of past weeks and on the saved image, so its measures live here.
export const BAR = {
  width: 346,
  height: 124,
  middle: 62, // where the bar runs
  collar: 86, // from the centre to where the plates start
  plate: 12.5,
  gap: 2.5,
  plateHeight: 104,
  bend: 9, // how far the ends hang down under a full week
};

export interface BarPlate {
  day: number; // index
  side: -1 | 1;
  x: number; // left edge
  centre: number;
}

export const barPlates = (days: number): BarPlate[] =>
  Array.from({ length: days }, (_, day) =>
    ([-1, 1] as const).map((side): BarPlate => {
      const centre = BAR.width / 2 + side * (BAR.collar + BAR.gap + BAR.plate / 2 + day * (BAR.plate + BAR.gap));
      return { day, side, x: centre - BAR.plate / 2, centre };
    })
  ).flat();

// How far the bar hangs at x, for `load` from 0 (empty) to 1 (every plate on)
export const barDrop = (x: number, load: number): number => BAR.bend * load * (((x - BAR.width / 2) / (BAR.width / 2)) ** 2 - 0.12);
export const barTilt = (x: number, load: number): number => Math.atan((2 * BAR.bend * load * (x - BAR.width / 2)) / (BAR.width / 2) ** 2);

export const barPath = (load: number): string => {
  const end = BAR.middle + barDrop(0, load);
  // The control point of a curve that follows barDrop
  const control = BAR.middle - BAR.bend * load * 1.12;
  return `M3 ${end.toFixed(2)}Q${BAR.width / 2} ${control.toFixed(2)} ${BAR.width - 3} ${end.toFixed(2)}`;
};
