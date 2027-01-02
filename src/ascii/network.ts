/** A gene regulatory network: hubs, the genes they regulate, and signals along the edges. Decoration, not data. */
import { line, phase, piece } from "ascii.rest/kit";

import { COLUMNS, FPS, ROWS } from "./grid.ts";

// Lengths are in rows; a cell is 0.6 of a row wide.
const CELL = 0.6;
const RAMP = ".:-=+*#%@";
/** Every gene: where it sits, its size, and the genes it regulates, by their place in this list. */
const GENES: readonly (readonly [x: number, y: number, radius: number, ...targets: number[]])[] = [
  [25, 23, 7, 1, 2, 5, 6, 7, 8, 9, 10],
  [51, 37, 6.2, 2, 3, 4, 11, 12, 13, 14, 15],
  [24, 54, 5.8, 3, 16, 17, 18, 19, 20, 21],
  [50, 63, 4.8, 22, 23, 24, 25, 26],
  [50, 13, 4.4, 27, 28, 29, 30, 11],
  [7, 10, 2.4],
  [22, 5, 2.8],
  [6, 27, 3],
  [11, 39, 2.2, 7],
  [37, 7, 1.8, 6],
  [38, 29, 1.7],
  [66, 24, 2.6],
  [68, 38, 3],
  [68, 50, 2.1],
  [40, 49, 2.2],
  [58, 50, 1.7],
  [7, 50, 2.6],
  [6, 64, 2],
  [15, 73, 3],
  [30, 74, 2.2, 18],
  [36, 63, 1.7],
  [34, 43, 1.8],
  [42, 75, 2.4],
  [56, 75, 2.8],
  [67, 71, 2.2],
  [67, 60, 2.8],
  [41, 56, 1.5],
  [63, 4, 2.3],
  [66, 13, 1.8],
  [47, 3.5, 1.6],
  [38, 17, 1.6],
];
const EDGES = GENES.flatMap(([, , , ...targets], from) => targets.map((to) => ({ from, to })));

export const network = piece({ name: "network", cols: COLUMNS, rows: ROWS, fps: FPS }, (time, surface) => {
  const genes = GENES.map(([x, y, radius], index) => {
    const turn = (time / (11 + (index % 5))) * 2 * Math.PI + index * 2.4;
    return { x: x + 0.7 * Math.sin(turn), y: y + 0.5 * Math.cos(turn), radius };
  });
  const between = (from: number, to: number) => {
    const [a, b] = [genes[from]!, genes[to]!];
    return { a, b, length: Math.hypot(b.x - a.x, b.y - a.y) };
  };

  for (const { from, to } of EDGES) {
    const { a, b } = between(from, to);
    line(surface, a.x / CELL, a.y, b.x / CELL, b.y);
  }
  for (const { x, y, radius } of genes) {
    const size = radius + 0.9;
    for (let row = Math.floor(y - size); row <= y + size; row++) {
      for (let column = Math.floor((x - size) / CELL); column <= (x + size) / CELL; column++) {
        const across = (column + 0.5) * CELL - x;
        const down = row + 0.5 - y;
        const distance = Math.hypot(across, down);
        if (distance > size) continue;
        // lit from the upper left, in front, inside an empty ring that cuts it out from its edges
        const bulge = Math.sqrt(Math.max(0, radius ** 2 - distance ** 2));
        const light = 0.25 + 0.75 * Math.max(0, (-0.4 * across - 0.4 * down + 0.82 * bulge) / radius);
        surface.set(column, row, distance > radius ? " " : RAMP.charAt(Math.min(RAMP.length - 1, Math.floor(light * RAMP.length))));
      }
    }
  }
  EDGES.forEach(({ from, to }, index) => {
    const { a, b, length } = between(from, to);
    const put = (along: number, character: string) =>
      surface.set((a.x + ((b.x - a.x) * along) / length) / CELL, a.y + ((b.y - a.y) * along) / length, character);
    const end = length - b.radius - 1;
    const head = phase(time + index * 2.9, 9) * 90;
    for (const [step, character] of ["@", "@", "O", "o"].entries()) {
      const along = a.radius + 1 + head - step * 0.6;
      if (along > a.radius + 1 && along < end) put(along, character);
    }
    const isFlat = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
    put(end, isFlat ? (b.x > a.x ? ">" : "<") : b.y > a.y ? "v" : "^");
  });
});
