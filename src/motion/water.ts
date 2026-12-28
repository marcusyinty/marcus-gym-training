// The liquid of the rest timer: a row of springs along the surface that pull on each other, so a push at one
// spot travels as a wave. The result is one SVG path, used to cut the "wet" copy of the screen.

const POINTS = 22;
const STEPS = 3;
const PULL = 230; // towards the neighbours
const LEVEL = 22; // back to flat
const DAMPING = 2.1;
const CALM = 0.15; // px

export interface Tank {
  x: number;
  y: number;
  width: number;
  height: number;
  level: number; // 0 empty to 1 full
  ripple: number; // size of the waves: 1 on a full screen, less in a small tank
}

export interface Water {
  hit: (at: number, force: number) => void; // at: 0 left to 1 right; force > 0 pushes down
  step: (dt: number) => void;
  path: (tank: Tank, time: number, still: boolean) => string;
  isCalm: () => boolean;
}

export const createWater = (): Water => {
  const heights = new Float32Array(POINTS + 1);
  const speeds = new Float32Array(POINTS + 1);

  return {
    hit(at, force) {
      const centre = at * POINTS;
      for (let i = 0; i <= POINTS; i++) speeds[i] += force * Math.exp(-((i - centre) ** 2) / 7);
    },
    step(dt) {
      for (let s = 0; s < STEPS; s++) {
        for (let i = 0; i <= POINTS; i++) {
          const left = heights[Math.max(0, i - 1)];
          const right = heights[Math.min(POINTS, i + 1)];
          speeds[i] += (((left + right - 2 * heights[i]) * PULL - heights[i] * LEVEL - speeds[i] * DAMPING) * dt) / STEPS;
        }
        for (let i = 0; i <= POINTS; i++) heights[i] += (speeds[i] * dt) / STEPS;
      }
    },
    path({ x, y, width, height, level, ripple }, time, still) {
      // A little above the top when full and below the bottom when empty, so no edge of the surface shows
      const margin = 27 * ripple;
      const top = y + height + margin - level * (height + 2 * margin);
      const bottom = y + height + 60;
      const swell = (i: number) => (still ? 0 : Math.sin(i * 0.55 + time * 0.0021) * 5 + Math.sin(i * 0.27 - time * 0.0013) * 6);
      const px = (i: number) => x + (i / POINTS) * width;
      const py = (i: number) => top + (heights[i] + swell(i)) * ripple;
      let d = `M${x.toFixed(1)} ${bottom.toFixed(1)}L${x.toFixed(1)} ${py(0).toFixed(1)}`;
      for (let i = 0; i < POINTS; i++) {
        d += `Q${px(i).toFixed(1)} ${py(i).toFixed(1)} ${((px(i) + px(i + 1)) / 2).toFixed(1)} ${((py(i) + py(i + 1)) / 2).toFixed(1)}`;
      }
      return `${d}L${(x + width).toFixed(1)} ${py(POINTS).toFixed(1)}L${(x + width).toFixed(1)} ${bottom.toFixed(1)}Z`;
    },
    isCalm: () => heights.every((h) => Math.abs(h) < CALM) && speeds.every((v) => Math.abs(v) < CALM * 10),
  };
};
