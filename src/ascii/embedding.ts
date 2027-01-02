/** A single-cell UMAP: clusters of cells, joined by thin trajectories that a few cells travel. Decoration, not data. */
import { phase, piece, random } from "ascii.rest/kit";

import { COLUMNS, FPS, ROWS } from "./grid.ts";

type Point = readonly [x: number, y: number];
/** Cells strewn along a curve: a thick, crowded one is part of a cluster, a thin one is a trajectory. */
interface Band {
  /** Characters from sparse to crowded. */
  ramp: string;
  cells: number;
  spread: number;
  path: readonly [from: Point, bend: Point, to: Point];
}

// Lengths are in rows; a cell of the grid is 0.6 of a row wide.
const CELL = 0.6;
const ROUND = ".:oO0@";
const CROSS = ".'+xX%";
const FLAT = ".-~=#&";

const CLUSTERS: readonly Band[] = [
  { ramp: ROUND, cells: 300, spread: 2.5, path: [[14, 13], [24, 6], [33, 17]] },
  { ramp: ROUND, cells: 90, spread: 1.5, path: [[13, 14], [7, 22], [12, 29]] },
  { ramp: CROSS, cells: 240, spread: 2.1, path: [[54, 8], [67, 12], [61, 27]] },
  { ramp: FLAT, cells: 260, spread: 2.4, path: [[31, 41], [42, 32], [52, 44]] },
  { ramp: FLAT, cells: 80, spread: 1.3, path: [[51, 44], [61, 47], [65, 39]] },
  { ramp: CROSS, cells: 210, spread: 2.1, path: [[11, 42], [7, 53], [17, 60]] },
  { ramp: ROUND, cells: 190, spread: 2.1, path: [[59, 59], [67, 65], [58, 73]] },
  { ramp: CROSS, cells: 60, spread: 1.1, path: [[34, 53], [37, 55], [40, 54]] },
  { ramp: FLAT, cells: 130, spread: 1.8, path: [[31, 68], [37, 74], [43, 71]] },
];
const TRAJECTORIES: readonly Band[] = [
  { ramp: ".:", cells: 34, spread: 0.5, path: [[33, 19], [42, 27], [39, 37]] },
  { ramp: ".:", cells: 30, spread: 0.5, path: [[35, 15], [44, 4], [55, 9]] },
  { ramp: ".:", cells: 30, spread: 0.5, path: [[18, 60], [28, 60], [33, 68]] },
  { ramp: ".:", cells: 34, spread: 0.5, path: [[52, 45], [50, 57], [59, 61]] },
];
/** The corner arrows every embedding is drawn with. */
const AXES = ["^", ...Array<string>(9).fill("|"), `+${"-".repeat(16)}>`];
/** Seconds between two groups of travellers on a trajectory, and how many go together. */
const REST = 24;
const TRAVELLERS = 6;

/** A point of a band's curve, `way` along it from 0 to 1. */
const onPath = ({ path: [from, bend, to] }: Band, way: number): Point => {
  const at = (axis: 0 | 1) => (1 - way) ** 2 * from[axis] + 2 * way * (1 - way) * bend[axis] + way ** 2 * to[axis];
  return [at(0), at(1)];
};

const rnd = random(11);
const taken = new Set<string>();
/** Every cell with its place and a character for how crowded it is there. No two share a spot, so a crowd is solid. */
const cells = [...CLUSTERS, ...TRAJECTORIES].flatMap((band) => {
  const places: Point[] = [];
  while (places.length < band.cells) {
    const [x, y] = onPath(band, rnd.range(0, 1));
    const column = Math.floor((x + rnd.normal(0, band.spread)) / CELL);
    const row = Math.floor(y + rnd.normal(0, band.spread));
    const spot = `${column} ${row}`;
    if (taken.has(spot)) continue;
    taken.add(spot);
    places.push([(column + 0.5) * CELL, row + 0.5]);
  }
  return places.map(([x, y]) => {
    const crowd = places.filter((other) => Math.hypot(other[0] - x, other[1] - y) < 2.5).length;
    return { x, y, character: band.ramp.charAt(Math.min(band.ramp.length - 1, Math.floor((crowd / 29) * band.ramp.length))) };
  });
});

export const embedding = piece({ name: "embedding", cols: COLUMNS, rows: ROWS, fps: FPS }, (time, surface) => {
  AXES.forEach((line, index) => surface.write(2, ROWS - 1 - AXES.length + index, line));
  for (const { x, y, character } of cells) {
    // neighbours sway together, so a slow swell runs through each cluster
    const swell = (time / 14) * 2 * Math.PI + x * 0.05 + y * 0.03;
    surface.set((x + 0.7 * Math.sin(swell)) / CELL, y + 0.7 * Math.cos(swell), character);
  }
  TRAJECTORIES.forEach((trajectory, index) => {
    for (let traveller = 0; traveller < TRAVELLERS; traveller++) {
      const way = phase(time + 4 + index * 7 - traveller * 0.5, REST) * 3;
      if (way >= 1) continue;
      const [x, y] = onPath(trajectory, way);
      surface.set(x / CELL, y + Math.sin(traveller * 2.4) * 0.8, "@");
    }
  });
});
