/** A right-handed DNA double helix turning about its tilted axis. Decoration, not data. */
import { hash, piece } from "ascii.rest/kit";

import { COLUMNS, FPS, ROWS } from "./grid.ts";

// Lengths are in rows; a cell is 0.6 of a row wide. x runs right, y down and z towards the viewer.
const CELL = 0.6;
const TILT = (-17 * Math.PI) / 180;
const RADIUS = 17;
const PITCH = 58;
/** Half the molecule, along its axis. */
const REACH = 42;
/** B-DNA: the strands are not opposite each other, which makes a major and a minor groove. */
const GROOVE = 0.8 * Math.PI;
const RUNG_GAP = PITCH / 10;
const TUBE = 3.1;
/** Empty space round a strand, which cuts it out from whatever passes behind it. */
const HALO = 1;
/** Both ends fade out over this length, so the molecule does not look cut off. */
const FADE = 14;
const SECONDS_PER_TURN = 20;
const RAMP = ".:-=+*#%@";
const PAIRS = ["AT", "TA", "CG", "GC"];

export const helix = piece({ name: "helix", cols: COLUMNS, rows: ROWS, fps: FPS }, (time, surface) => {
  const depth = new Float64Array(COLUMNS * ROWS).fill(-Infinity);
  const plot = (column: number, row: number, z: number, character: string) => {
    if (column < 0 || column >= COLUMNS || row < 0 || row >= ROWS) return;
    const index = row * COLUMNS + column;
    if (z <= depth[index]!) return;
    depth[index] = z;
    surface.set(column, row, character);
  };
  /** A point of a strand, `along` the axis from its middle, tilted into the frame. */
  const point = (along: number, strand: number) => {
    const angle = (along / PITCH + time / SECONDS_PER_TURN) * 2 * Math.PI + strand * GROOVE;
    const side = RADIUS * Math.sin(angle);
    return {
      x: (COLUMNS * CELL) / 2 + side * Math.cos(TILT) + along * Math.sin(TILT),
      y: ROWS / 2 + side * Math.sin(TILT) - along * Math.cos(TILT),
      z: RADIUS * Math.cos(angle),
    };
  };

  for (const strand of [0, 1]) {
    for (let along = -REACH; along <= REACH; along += 0.3) {
      const { x, y, z } = point(along, strand);
      const nearness = (z / RADIUS + 1) / 2;
      const presence = Math.min(1, (REACH - Math.abs(along)) / FADE);
      const size = TUBE + HALO;
      for (let row = Math.floor(y - size); row <= y + size; row++) {
        for (let column = Math.floor((x - size) / CELL); column <= (x + size) / CELL; column++) {
          const across = (column + 0.5) * CELL - x;
          const down = row + 0.5 - y;
          const distance = Math.hypot(across, down);
          if (distance > size) continue;
          if (distance > TUBE) {
            plot(column, row, z - TUBE, " ");
            continue;
          }
          const bulge = Math.sqrt(TUBE ** 2 - distance ** 2);
          // lit from the upper left, in front
          const light = Math.max(0, (-0.4 * across - 0.35 * down + 0.85 * bulge) / TUBE);
          const tone = (0.25 + 0.75 * light) * (0.2 + 0.8 * nearness) * presence;
          plot(column, row, z + bulge, RAMP.charAt(Math.min(RAMP.length - 1, Math.floor(tone * RAMP.length))));
        }
      }
    }
  }

  for (let rung = Math.ceil((FADE / 2 - REACH) / RUNG_GAP); rung * RUNG_GAP <= REACH - FADE / 2; rung++) {
    const from = point(rung * RUNG_GAP, 0);
    const to = point(rung * RUNG_GAP, 1);
    const pair = PAIRS[Math.floor(hash(rung, 7) * 4)]!;
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / CELL) * 2;
    for (let step = 0; step <= steps; step++) {
      const way = step / steps;
      const z = from.z + (to.z - from.z) * way;
      const base = pair.charAt(way < 0.5 ? 0 : 1);
      const column = Math.floor((from.x + (to.x - from.x) * way) / CELL);
      const row = Math.round(from.y + (to.y - from.y) * way);
      for (const line of [row - 1, row]) plot(column, line, z, z < 0 ? base.toLowerCase() : base);
    }
  }
});
