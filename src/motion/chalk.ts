// Chalk dust: a burst of small grains on a canvas that fly apart, slow down in the air and sink.
import { clamp, isMotionReduced, onFrame } from './spring';

interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number; // 1 fresh to 0 gone
  fade: number; // life lost per second
}

export interface Chalk {
  // x, y in px from the canvas's top left corner
  burst: (x: number, y: number, grains: number, power: number) => void;
  stop: () => void;
}

const AIR = 2.6;
const GRAVITY = 210;

export const createChalk = (canvas: HTMLCanvasElement, colour: () => string): Chalk => {
  const context = canvas.getContext('2d');
  let grains: Grain[] = [];
  let stopFrames: (() => void) | null = null;
  let width = 0;
  let height = 0;

  const fit = () => {
    const scale = Math.min(2, window.devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context?.setTransform(scale, 0, 0, scale, 0, 0);
  };
  const clear = () => context?.clearRect(0, 0, width, height);
  const stop = () => {
    stopFrames?.();
    stopFrames = null;
    grains = [];
    clear();
  };
  const draw = (dt: number) => {
    if (!context) return stop();
    clear();
    context.fillStyle = colour();
    grains = grains.filter((grain) => grain.life > 0);
    for (const grain of grains) {
      grain.vx *= 1 - AIR * dt;
      grain.vy = grain.vy * (1 - AIR * dt) + GRAVITY * dt;
      grain.x += grain.vx * dt;
      grain.y += grain.vy * dt;
      grain.life -= grain.fade * dt;
      context.globalAlpha = clamp(grain.life) * 0.85;
      context.beginPath();
      context.arc(grain.x, grain.y, grain.size, 0, 7);
      context.fill();
    }
    context.globalAlpha = 1;
    if (grains.length === 0) stop();
  };

  return {
    burst(x, y, count, power) {
      if (isMotionReduced()) return;
      if (grains.length === 0) fit();
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = power * (0.15 + Math.random() ** 2);
        grains.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - power * 0.18,
          size: 1 + Math.random() * 3.4,
          life: 1,
          fade: 0.35 + Math.random() * 0.7,
        });
      }
      stopFrames ??= onFrame(draw);
    },
    stop,
  };
};
