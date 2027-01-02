/** Cells that differentiate: one origin, branches, and a state at the end of each. Simulated, not data. */
import { type Colour, type Figure, noise } from "./grid.ts";

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
export const STATES = 8;
const COLOUR: readonly Colour[] = ["copper", "copper", "mint", "violet", "mint", "sky", "copper", "violet"];
const CELLS = 110;
const DOTS = 3200;

/** How high the branch to a state runs, from 0 to 1, part of the `way` from the origin to the end. */
export const branch = (state: number, way: number): number => {
  const side = (bit: number) => ((state >> bit) & 1 ? 1 : -1);
  const bend = 0.025 * Math.sin(way * 9 + state);
  return 0.5 + side(2) * 0.24 * smooth(0.2, 0.5, way) + side(1) * 0.12 * smooth(0.42, 0.72, way) + side(0) * 0.06 * smooth(0.68, 0.95, way) + bend * smooth(0.2, 0.5, way);
};
/** How far cells stray from the branch: most where it divides. */
const stray = (way: number) => 0.022 + 0.09 * Math.exp(-(((way - 0.3) / 0.13) ** 2)) + 0.03 * Math.exp(-(((way - 0.58) / 0.1) ** 2));

export const createLineage = (random: () => number = Math.random): Figure => {
  const normal = () => random() + random() + random() + random() - 2;
  const create = (way: number) => ({ state: Math.floor(random() * STATES), way, off: normal(), speed: 0.025 + random() * 0.03 });
  const dots = Array.from({ length: DOTS }, () => create(random()));
  const cells = Array.from({ length: CELLS }, () => create(random()));
  let time = 0;
  return {
    update(seconds) {
      time += seconds;
      for (const cell of cells) {
        cell.way += cell.speed * seconds * 1.5;
        if (cell.way > 1) Object.assign(cell, create(0));
      }
    },
    draw({ columns, rows, put }) {
      const start = rows * 0.62;
      const place = (state: number, way: number, off: number) =>
        [Math.floor(start + way * (columns - start - 2)), Math.floor((branch(state, way) + off * stray(way)) * rows)] as const;
      for (const { state, way, off } of dots) {
        const [column, row] = place(state, way, off);
        put(column, row, Math.abs(off) < 0.3 ? ":" : ".", way < 0.16 ? "violet" : COLOUR[state]!);
      }
      for (const { state, way, off } of cells) {
        const [column, row] = place(state, way, off * 0.5);
        put(column, row, "@", way < 0.16 ? "ink" : COLOUR[state]!);
      }
      // the stem cell: a membrane, and a nucleus that shimmers
      const radius = rows * 0.24;
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < start + radius; column++) {
          const distance = Math.hypot((column - start * 0.8) * 0.6, row - rows / 2) / radius;
          if (distance > 1) continue;
          const grain = noise(column, row + Math.floor(time * 1.5 + noise(row, column) * 9));
          if (distance > 0.87) put(column, row, "o", "violet");
          else if (distance < 0.58) put(column, row, grain > 0.66 ? "%" : grain > 0.3 ? "#" : "*", "violet");
          else put(column, row, grain > 0.7 ? "." : " ", "violet");
        }
      }
    },
  };
};
