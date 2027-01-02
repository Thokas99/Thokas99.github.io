/** Loose blocks of work that become long parallel lanes. */
import { type Colour, type Figure, noise } from "./grid.ts";

const SPEED = 7;

export const createLanes = (): Figure => {
  let time = 0;
  return {
    update(seconds) {
      time += seconds;
    },
    draw({ columns, rows, put }) {
      for (let lane = 0; lane * 3 + 1 < rows; lane++) {
        const start = (0.3 + 0.28 * noise(lane, 1)) * columns;
        const colour: Colour = noise(lane, 2) > 0.68 ? "cream" : "copper";
        const moved = time * SPEED * (0.5 + noise(lane, 3));
        for (let column = 0; column < columns; column++) {
          const block = Math.floor((column - moved) / 4);
          // blocks are rare on the left and close up until the lane is solid
          const isInked = column > start || noise(block, lane) < 0.75 * (column / start) ** 2.2;
          if (!isInked) continue;
          const isPulse = column > start && noise(Math.floor((column - moved * 4) / 10), lane + 50) > 0.9;
          for (const row of [lane * 3, lane * 3 + 1]) put(column, row, isPulse ? "@" : column > start ? "=" : "#", colour);
        }
      }
    },
  };
};
