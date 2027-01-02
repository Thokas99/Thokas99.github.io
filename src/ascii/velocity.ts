/** RNA velocity: streamlines over an embedding of cells that differentiate from one root into three fates. Decoration, not data. */
import { clamp, lerp, mod, piece, random } from "ascii.rest/kit";

import { CELL, COLUMNS, FPS, ROWS } from "./grid.ts";

type Point = readonly [x: number, y: number];

const STEM: readonly Point[] = [[12, 67], [14, 53], [24, 43], [36, 40]];
/** The path from the root to each fate. */
const PATHS: readonly (readonly Point[])[] = [
  [...STEM, [41, 29], [33, 17], [15, 11]],
  [...STEM, [50, 36], [60, 25], [60, 9]],
  [...STEM, [50, 46], [59, 57], [52, 71]],
];
/** Half the width of the embedding: at the root and the fates, and half way between them. */
const ENDS = 9;
const MIDDLE = 7;
/** The distance streamlines keep from each other, and the least they may come to as they converge. */
const GAP = 2.6;
const CLOSEST = 1.5;
const SHORTEST = 9;
const STEP = 0.5;
/** Short steps each path is cut into. */
const CUTS = 40;
const ARROW_GAP = 9;
const CELLS = 1500;
/** The bright head of a streamline and its tail. */
const COMET = "@@@@OOoo";
const SPEED = 7;

/** A point `way` along a smooth curve through the points, from 0 to 1. */
const along = (points: readonly Point[], way: number): Point => {
  const at = Math.min(way * (points.length - 1), points.length - 1.0001);
  const index = Math.floor(at);
  const part = at - index;
  const [a, b, c, d] = [-1, 0, 1, 2].map((step) => points[clamp(index + step, 0, points.length - 1)]!) as [Point, Point, Point, Point];
  const axis = (k: 0 | 1) =>
    b[k] + 0.5 * part * (c[k] - a[k] + part * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + part * (3 * (b[k] - c[k]) + d[k] - a[k])));
  return [axis(0), axis(1)];
};
/** Every path as short steps, each with its heading. */
const steps = PATHS.flatMap((path) =>
  Array.from({ length: CUTS }, (_, step) => {
    const [x, y] = along(path, step / CUTS);
    const [nextX, nextY] = along(path, (step + 1) / CUTS);
    const length = Math.hypot(nextX - x, nextY - y);
    const half = lerp(ENDS, MIDDLE, Math.sin((step / CUTS) * Math.PI));
    return { x, y, half, across: (nextX - x) / length, down: (nextY - y) / length };
  }),
);
/** The heading of the flow at a place: that of the paths near it. Nothing outside the embedding. */
const heading = (x: number, y: number): Point | undefined => {
  let [across, down, isInside] = [0, 0, false];
  for (const step of steps) {
    const distance = Math.hypot(step.x - x, step.y - y);
    const weight = Math.exp(-(distance ** 2) / 18);
    across += step.across * weight;
    down += step.down * weight;
    isInside ||= distance < step.half;
  }
  const length = Math.hypot(across, down);
  return isInside ? [across / length, down / length] : undefined;
};

const rnd = random(3);
/** Places spread over the embedding. */
const places = Array.from({ length: CELLS }, (): Point => {
  const { x, y, half } = rnd.pick(steps);
  const [across, down] = rnd.inCircle(half);
  return [x + across, y + down];
});
const streams: Point[][] = [];
/** Whether a place is at least this far from every streamline so far. */
const isClear = ([x, y]: Point, gap: number) =>
  streams.every((stream) => stream.every((other) => (other[0] - x) ** 2 + (other[1] - y) ** 2 >= gap ** 2));
for (const seed of places) {
  if (!isClear(seed, GAP)) continue;
  const follow = (way: 1 | -1) => {
    const trace: Point[] = [];
    let [x, y] = seed;
    for (let flow = heading(x, y); flow && isClear([x, y], CLOSEST); flow = heading(x, y)) {
      trace.push([x, y]);
      x += flow[0] * STEP * way;
      y += flow[1] * STEP * way;
    }
    return trace;
  };
  const stream = [...follow(-1).reverse(), ...follow(1).slice(1)];
  if (stream.length * STEP >= SHORTEST) streams.push(stream);
}
/** The cells the flow runs over, clear of its lines. */
const cells = places.filter((place) => isClear(place, 1));

export const velocity = piece({ name: "velocity", cols: COLUMNS, rows: ROWS, fps: FPS }, (time, surface) => {
  for (const [x, y] of cells) surface.set(x / CELL, y, ".");
  streams.forEach((stream, index) => {
    const put = (at: number, character: string) => surface.set(stream[at]![0] / CELL, stream[at]![1], character);
    const turn = (at: number) => {
      const before = stream[Math.max(0, at - 1)]!;
      const after = stream[Math.min(stream.length - 1, at + 1)]!;
      return [after[0] - before[0], after[1] - before[1]] as const;
    };
    stream.forEach(([, y], at) => {
      const [across, down] = turn(at);
      const slope = Math.abs(down / across);
      // one character to a row keeps a steep line thin
      if (slope > 1.7 && at && Math.floor(y) === Math.floor(stream[at - 1]![1])) return;
      const isFalling = across * down > 0;
      // a shallow line climbs within its row
      const shallow = isFalling ? "`-_" : "'-_";
      put(at, slope < 1 ? shallow.charAt(Math.floor((y % 1) * 3)) : slope > 3.5 ? "|" : isFalling ? "\\" : "/");
    });
    for (let at = ((index * 7) % 10) + 6; at < stream.length; at += ARROW_GAP / STEP) {
      const [across, down] = turn(at);
      put(at, Math.abs(across) > Math.abs(down) ? (across > 0 ? ">" : "<") : down > 0 ? "v" : "^");
    }
    const head = Math.floor(mod(time * SPEED + index * 17, stream.length * STEP + 14) / STEP);
    for (const [step, character] of [...COMET].entries()) {
      const at = head - step;
      if (at >= 0 && at < stream.length) put(at, character);
    }
  });
});
