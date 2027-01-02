/** A picture redrawn in characters, and set in motion: it sways, parts of it turn, and cells travel across it. */
import { type Colour, COLOURS, type Figure, noise, type Pixels } from "./grid.ts";

/** All places are fractions of the picture: x and radii of its width, y of its height. */
interface Options {
  /** Which part stays in view when the figure is narrower than the picture: 0 for the left, 1 for the right. */
  focus: number;
  /** How far things sway, in pixels of the picture, left and right of `edge`. */
  sway: readonly [number, number];
  edge: number;
  turn?: { x: number; y: number; radius: number; speed: number; /** From here on it falls apart in blocks. */ breaksAt?: number };
  travellers: {
    count: number;
    /** They set out at this x, at any height or already at the height they go to. */
    from: number;
    isSpread: boolean;
    to: readonly (readonly [x: number, y: number, colour: Colour])[];
  };
}

/** Lightest to heaviest. */
const SHADES = " .:-=+*#%@";
const NAMES = Object.keys(COLOURS) as Colour[];
const PALETTE = NAMES.map((name) => [1, 3, 5].map((at) => parseInt(COLOURS[name].slice(at, at + 2), 16)) as [number, number, number]);

/** The nearest colour, once for each of 4096 shades. */
const nearest = new Uint8Array(4096).map((_, shade) => {
  const [r, g, b] = [(shade >> 8) * 17, ((shade >> 4) & 15) * 17, (shade & 15) * 17];
  const away = PALETTE.map((rgb) => Math.hypot(rgb[0] - r, rgb[1] - g, rgb[2] - b));
  return away.indexOf(Math.min(...away));
});

export const createPicture = ({ focus, sway, edge, turn, travellers }: Options) => ({ width, height, data }: Pixels): Figure => {
  // in the files, brightness is the weight of the character and hue is its colour
  const weights = new Float32Array(width * height);
  const colours = new Uint8Array(width * height);
  for (let at = 0; at < weights.length; at++) {
    const [r, g, b] = [data[at * 4]!, data[at * 4 + 1]!, data[at * 4 + 2]!];
    const light = Math.max(r, g, b);
    weights[at] = light / 235;
    if (light > 12) colours[at] = nearest[(((r / light) * 14.5) << 8) | (((g / light) * 14.5) << 4) | ((b / light) * 14.5)]!;
  }
  /** Where each square of 7 pixels is in its glimmer. */
  const phases = new Float32Array(width * height).map((_, at) => noise(Math.floor((at % width) / 7), Math.floor(at / width / 7)) * 6.3);
  const beams = new Float32Array(width);
  let time = 0;
  let pointer: readonly [number, number] | undefined;

  return {
    update(seconds, at) {
      time += seconds;
      pointer = at;
    },
    draw({ columns, rows, put }) {
      // the picture covers the figure; a cell is 0.6 as wide as it is high
      const scale = Math.max((columns * 0.6) / width, rows / height);
      const [step, rise] = [0.6 / scale, 1 / scale];
      const [left, top] = [(width - columns * step) * focus, (height - rows * rise) / 2];
      const angle = turn ? time * turn.speed : 0;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];

      beams.forEach((_, x) => (beams[x] = 0.3 * Math.max(0, Math.sin(x * 0.012 - time * 0.9)) ** 6));

      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          let [x, y] = [left + column * step, top + row * rise];
          const reach = sway[x < edge * width ? 0 : 1];
          x += Math.sin(y * 0.06 + time * 0.5) * reach;
          y += Math.sin(x * 0.035 + time * 0.7) * reach;
          if (pointer) {
            const [dx, dy] = [(column - pointer[0] * columns) * step, (row - pointer[1] * rows) * rise];
            const push = (9 * Math.exp(-(dx * dx + dy * dy) / 500)) / (Math.hypot(dx, dy) || 1);
            x -= dx * push;
            y -= dy * push;
          }
          if (turn) {
            const [dx, dy] = [x - turn.x * width, y - turn.y * height];
            if (Math.hypot(dx, dy) < turn.radius * width) {
              const broken = turn.breaksAt ? x / width - turn.breaksAt : 0;
              if (broken > 0 && noise(Math.floor(x / 7), Math.floor(y / 7)) < broken * 9) continue;
              x = turn.x * width + dx * cos + dy * sin;
              y = turn.y * height + dy * cos - dx * sin;
            }
          }
          const [px, py] = [Math.floor(x), Math.floor(y)];
          if (px < 0 || py < 0 || px >= width - 1 || py >= height - 1) continue;
          let [most, sum, heaviest] = [0, 0, 0];
          for (const at of [py * width + px, py * width + px + 1, (py + 1) * width + px, (py + 1) * width + px + 1]) {
            sum += weights[at]!;
            if (weights[at]! > most) [most, heaviest] = [weights[at]!, at];
          }
          const weight = most / 2 + sum / 8;
          if (weight < 0.09) continue;
          // a slow beam of light crosses the picture, and each cell or square glimmers in its own time
          const beam = beams[px]!;
          const glimmer = 0.2 * Math.sin(time * 1.6 + phases[py * width + px]!) - 0.1;
          put(column, row, SHADES.charAt(Math.min(9, Math.max(1, 1 + Math.floor((weight + beam + glimmer) * 9)))), NAMES[colours[heaviest]!]!);
        }
      }

      const { count, from, isSpread, to } = travellers;
      for (let cell = 0; cell < count; cell++) {
        const [a, b, c] = [noise(cell, 1), noise(cell, 2), noise(cell, 3)];
        const [endX, endY, colour] = to[cell % to.length]!;
        const way = (a + time * (0.03 + c * 0.03)) % 1;
        const eased = way * way * (3 - 2 * way);
        const x = from + (endX - from) * eased;
        const y = isSpread ? b + (endY + (a - 0.5) * 0.2 - b) * eased + Math.sin(way * 9 + cell) * 0.02 : endY;
        const column = Math.round((x * width - left) / step);
        for (const side of [0, 1]) put(column + side, (y * height - top) / rise, "@", colour);
      }
    },
  };
};
