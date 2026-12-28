import React, { PointerEvent, useLayoutEffect, useRef } from 'react';
import { useWidth } from '../../hooks/useWidth';
import { niceScale } from '../../lib/bodyChart';
import { formatWeight } from '../../lib/units';
import { buzz } from '../../motion/haptics';
import { clamp, lerp, Spring, spring } from '../../motion/spring';

export interface ChartPoint {
  at: number; // its place in time
  value: number;
}

interface ChartProps {
  dots: ChartPoint[]; // oldest first
  start?: number; // the first dot in view (at least two are); changing it zooms there
  average?: ChartPoint[]; // a line of its own; without it the line runs through the dots
  picked: number; // the dot under the bead
  onPick: (index: number) => void;
  ends: [string, string]; // written under the first and the last dot
  label: string;
  readout: string; // the picked dot in words, for screen readers
}

// The part of the plane that is in view, and how much room the numbers on the left take
interface View {
  from: number;
  to: number;
  low: number;
  high: number;
  left: number;
}

const HEIGHT = 176;
const TOP = 16;
const BOTTOM = 28;
const FIRST = 8; // the dots keep a little away from the edges
const LAST = 12;
const MANY = 60;

const mix = (a: View, b: View, x: number): View => ({
  from: lerp(a.from, b.from, x),
  to: lerp(a.to, b.to, x),
  low: lerp(a.low, b.low, x),
  high: lerp(a.high, b.high, x),
  left: lerp(a.left, b.left, x),
});

// A line through time that is read with the finger: a bead slides from dot to dot. Choosing another range zooms in
// or out. React only says what there is; the two springs below put it in place.
export const Chart: React.FC<ChartProps> = ({ dots, start = 0, average, picked, onPick, ends, label, readout }) => {
  const [boxRef, width] = useWidth();
  const svgRef = useRef<SVGSVGElement>(null);

  const shown = dots.slice(start);
  const values = [...shown, ...(average ?? []).filter((point) => point.at >= shown[0].at)].map((point) => point.value);
  const scale = niceScale(Math.min(...values), Math.max(...values));
  const tickTexts = scale.ticks.map(formatWeight);
  const view: View = {
    from: shown[0].at,
    to: Math.max(shown[shown.length - 1].at, shown[0].at + 1),
    low: scale.min,
    high: scale.max,
    left: 12 + 7 * Math.max(...tickTexts.map((text) => text.length)),
  };

  const latest = useRef({ dots, average, width, view, ticks: scale.ticks });
  latest.current = { dots, average, width, view, ticks: scale.ticks };
  const goal = useRef(view);
  const moving = useRef<{ zoomTo: (view: View) => void; zoom: Spring; glide: Spring }>(null);

  useLayoutEffect(() => {
    let from = goal.current;
    const viewNow = () => mix(from, goal.current, zoom.x);
    const draw = () => {
      const svg = svgRef.current;
      if (!svg) return;
      const { dots: all, average: line, width: wide, ticks } = latest.current;
      const now = viewNow();
      const floor = HEIGHT - BOTTOM;
      const x = (at: number) => now.left + FIRST + ((at - now.from) / (now.to - now.from)) * (wide - now.left - FIRST - LAST);
      const y = (value: number) => TOP + (1 - (value - now.low) / (now.high - now.low)) * (floor - TOP);
      const put = (element: Element, attributes: Record<string, number | string>) => {
        for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, typeof value === 'number' ? value.toFixed(1) : value);
      };
      const path = (points: ChartPoint[]) => points.map((point, index) => `${index ? 'L' : 'M'}${x(point.at).toFixed(1)} ${y(point.value).toFixed(1)}`).join('');

      svg.querySelectorAll('.chart-tick').forEach((tick, index) => {
        const at = y(ticks[index]);
        tick.setAttribute('opacity', at < TOP - 6 || at > floor + 6 ? '0' : '1');
        put(tick.children[0], { x1: now.left, x2: wide, y1: at, y2: at });
        put(tick.children[1], { x: now.left - 8, y: at });
      });
      put(svg.querySelector('.chart-window')!, { x: now.left, width: Math.max(0, wide - now.left) });
      // The window has its own zero point
      const shift = `translate(${(-now.left).toFixed(1)} 0)`;
      svg.querySelector('.chart-window > g')!.setAttribute('transform', shift);
      svg.querySelectorAll('.chart-dot').forEach((dot, index) => put(dot, { cx: x(all[index].at), cy: y(all[index].value) }));
      const drawn = line ?? all;
      const d = drawn.length === 1 ? `M${(x(drawn[0].at) - 6).toFixed(1)} ${y(drawn[0].value).toFixed(1)}h12` : path(drawn);
      svg.querySelector('.chart-line')?.setAttribute('d', d);
      if (!line) svg.querySelector('.chart-wash')?.setAttribute('d', `${d}L${x(all[all.length - 1].at).toFixed(1)} ${floor}L${x(all[0].at).toFixed(1)} ${floor}Z`);

      const position = clamp(glide.x, 0, all.length - 1);
      const index = Math.min(Math.floor(position), all.length - 2);
      const beadX = lerp(x(all[index].at), x(all[index + 1].at), position - index);
      put(svg.querySelector('.chart-cross')!, { x1: beadX, x2: beadX });
      put(svg.querySelector('.chart-bead')!, { cx: beadX, cy: lerp(y(all[index].value), y(all[index + 1].value), position - index) });
    };
    const zoom = spring(1, draw, { k: 130, c: 21, eps: 0.0008 });
    const glide = spring(picked, draw, { k: 300, c: 24, eps: 0.004 });
    const zoomTo = (next: View) => {
      from = viewNow();
      goal.current = next;
      zoom.set(0);
      zoom.go(1);
    };
    moving.current = { zoomTo, zoom, glide };
    return () => {
      zoom.hold(zoom.x);
      glide.hold(glide.x);
    };
  }, []);
  useLayoutEffect(() => {
    const isElsewhere = (Object.keys(view) as (keyof View)[]).some((key) => view[key] !== goal.current[key]);
    if (isElsewhere) moving.current!.zoomTo(view);
    else moving.current!.zoom.redraw();
  });
  useLayoutEffect(() => moving.current!.glide.go(picked), [picked]);

  const pick = (index: number) => {
    const next = clamp(index, start, dots.length - 1);
    if (next === picked) return;
    buzz(4);
    onPick(next);
  };
  const pickAt = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' && event.buttons === 0) return;
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const at = view.from + ((x - view.left - FIRST) / (width - view.left - FIRST - LAST)) * (view.to - view.from);
    let nearest = start;
    for (let index = start; index < dots.length; index++) if (Math.abs(dots[index].at - at) < Math.abs(dots[nearest].at - at)) nearest = index;
    pick(nearest);
  };
  const steps: Record<string, number> = { ArrowLeft: picked - 1, ArrowDown: picked - 1, ArrowRight: picked + 1, ArrowUp: picked + 1, Home: start, End: dots.length - 1 };

  return (
    <div
      ref={boxRef}
      className={`chart${average ? ' has-average' : ''}`}
      style={{ height: HEIGHT }}
      data-own-drag
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={shown.length}
      aria-valuenow={picked - start + 1}
      aria-valuetext={readout}
      onPointerDown={pickAt}
      onPointerMove={pickAt}
      onKeyDown={(event) => {
        if (!(event.key in steps)) return;
        event.preventDefault();
        pick(steps[event.key]);
      }}
    >
      {width > 0 && (
        <svg ref={svgRef} width={width} height={HEIGHT} aria-hidden="true">
          {scale.ticks.map((tick, index) => (
            <g key={tick} className="chart-tick">
              <line className="chart-grid" />
              <text dy="0.35em" textAnchor="end">
                {tickTexts[index]}
              </text>
            </g>
          ))}
          <text x={view.left} y={HEIGHT - 6}>
            {ends[0]}
          </text>
          <text x={width} y={HEIGHT - 6} textAnchor="end">
            {ends[1]}
          </text>
          <svg className="chart-window" height={HEIGHT - 20}>
            <g>
              {!average && <path className="chart-wash" />}
              <line className="chart-cross" y1={TOP - 8} y2={HEIGHT - BOTTOM} />
              {average && dots.map((dot) => <circle key={dot.at} className="chart-dot" r={shown.length > MANY ? 3 : 4} />)}
              <path className="chart-line" pathLength={1} />
              {!average && dots.map((dot) => <circle key={dot.at} className="chart-dot" r={4.5} />)}
              <circle className="chart-bead" r={9} />
            </g>
          </svg>
        </svg>
      )}
    </div>
  );
};
