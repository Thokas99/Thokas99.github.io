/** The macrophage that lives on this site: it crawls through the panorama of the home page, and is lost on the 404 page. */
import { clamp, lerp, piece } from "ascii.rest/kit";

import { CELL, COLUMNS, FPS, ROWS } from "./grid.ts";

export type Part = "skin" | "inside" | "nucleus" | "eye" | "pupil";

interface Pose {
  /** Its size: the radius of the body, in rows. */
  radius: number;
  time: number;
  /** Where it looks, each from -1 to 1. */
  look: readonly [x: number, y: number];
  /** How far it has walked, in steps. */
  walked: number;
  /** How far its arms are up, from 0 to 1; raised arms wave. */
  arms: number;
}

const FEET = [-0.62, -0.22, 0.2, 0.6];
/** Seconds between two blinks. */
const BLINK = 4.3;

/** Calls `put` for every character of it, in rows from the middle of its body. */
export function macrophage({ radius, time, look, walked, arms }: Pose, put: (x: number, y: number, character: string, part: Part) => void): void {
  const hands = [-1, 1].map((side) => {
    const wave = side * 0.16 * Math.sin(time * 7 + side) * arms;
    return { side, x: side * lerp(1.3, 1.24, arms) + wave, y: lerp(0.42, -0.95, arms) + 0.04 * Math.sin(time * 2 + side) };
  });
  const feet = FEET.map((x, index) => {
    const phase = walked * 2 * Math.PI + index * 2.4;
    return { x: x + 0.1 * Math.cos(phase), y: 0.94 - 0.12 * Math.max(0, Math.sin(phase)) };
  });
  /** How far a place is inside the cell: 0 on its membrane, more inside. */
  const depth = (x: number, y: number) => {
    const angle = Math.atan2(y, x);
    const ruffle = 1 + 0.035 * Math.sin(angle * 5 + time * 1.4) + 0.025 * Math.sin(angle * 9 - time * 1.9);
    let inside = ruffle - Math.hypot(x, y * 1.12);
    for (const foot of feet) inside = Math.max(inside, 0.2 - Math.hypot(x - foot.x, y - foot.y));
    for (const hand of hands) {
      // an arm runs from the side of the body to the hand, which is a little thicker
      const from = [hand.side * 0.8, 0.1] as const;
      const [dx, dy] = [hand.x - from[0], hand.y - from[1]];
      const way = clamp(((x - from[0]) * dx + (y - from[1]) * dy) / (dx * dx + dy * dy), 0, 1);
      inside = Math.max(inside, 0.11 + 0.07 * way ** 3 - Math.hypot(x - from[0] - dx * way, y - from[1] - dy * way));
    }
    return inside;
  };
  const isBlinking = time % BLINK > BLINK - 0.16;
  const character = (x: number, y: number): [string, Part] | undefined => {
    const inside = depth(x, y);
    if (inside < 0) return undefined;
    for (const side of [-1, 1]) {
      const [eyeX, eyeY] = [x - side * 0.34, y + 0.3];
      if (Math.hypot(eyeX, eyeY) > 0.27) continue;
      if (isBlinking) return Math.abs(eyeY) < 0.06 ? ["-", "eye"] : [" ", "pupil"];
      return Math.hypot(eyeX - look[0] * 0.12, eyeY - look[1] * 0.12) < 0.125 ? [" ", "pupil"] : ["@", "eye"];
    }
    if (inside < 1.1 / radius) return ["@", "skin"];
    // a smile, and under it the kidney-shaped nucleus that macrophages have
    if (Math.abs(x) < 0.2 && Math.abs(y - 0.17 + x * x * 2.2) < 0.55 / radius) return ["~", "eye"];
    if (Math.hypot(x / 0.56, (y - 0.56) / 0.25) < 1 && Math.hypot(x / 0.24, (y - 0.3) / 0.2) > 1) return ["%", "nucleus"];
    return [Math.round(x * 31 + y * 17) % 3 ? "." : ":", "inside"];
  };
  const reach = Math.ceil(radius * 1.65);
  for (let row = -reach; row <= reach; row++) {
    for (let column = Math.ceil(-reach / CELL); column * CELL <= reach; column++) {
      const [x, y] = [column * CELL, row];
      const found = character(x / radius, y / radius);
      if (found) put(x, y, ...found);
    }
  }
}

/** Lost: it looks one way and the other, and throws up its arms. */
export const lost = piece({ name: "lost", cols: COLUMNS, rows: ROWS, fps: FPS }, (time, surface) => {
  const turn = Math.sin(time * 0.9);
  const look = [clamp(turn * 2.2, -1, 1), 0.2 * Math.cos(time * 0.7)] as const;
  const arms = clamp(Math.sin(time * 0.45 + 1.2) * 5 - 2.6, 0, 1);
  macrophage({ radius: 21, time, look, walked: 0, arms }, (x, y, character) => surface.set(Math.round((36 + x) / CELL), 42 + y, character));
});
