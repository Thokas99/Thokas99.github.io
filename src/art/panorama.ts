/**
 * From tissue to computation: one landscape of characters and dots. Left to right: a tissue section, its cells
 * moving into an embedding, the density and trend of the data, a nearest-neighbour graph, and counts and Rust code.
 * Decoration, not data. The world is 4 wide and 1 high, with y pointing down.
 */
import { clamp, lerp, noise2, random, smoothstep } from "ascii.rest/kit";

export const WIDTH = 4;
/** Height of a text row, and of a character. */
const ROW = 1 / 46;
const LETTER = ROW * 0.6;

type Rgb = readonly [number, number, number];
const SPATIAL: Rgb = [139, 156, 247];
const SINGLE_CELL: Rgb = [86, 194, 163];
const STATISTICS: Rgb = [230, 237, 243];
const LEARNING: Rgb = [196, 155, 250];
const RUST: Rgb = [232, 121, 72];
const STOPS: [number, Rgb][] = [[0.7, SPATIAL], [1.35, SINGLE_CELL], [2.25, STATISTICS], [2.95, LEARNING], [3.5, RUST]];

/** The colour of the landscape at x: every field blends into the next. */
function hue(x: number): Rgb {
  const next = STOPS.findIndex(([at]) => at > x);
  if (next === 0) return STOPS[0]![1];
  if (next < 0) return STOPS.at(-1)![1];
  const [from, a] = STOPS[next - 1]!;
  const [to, b] = STOPS[next]!;
  const t = (x - from) / (to - from);
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
const css = ([r, g, b]: Rgb, alpha: number) => `rgba(${r | 0},${g | 0},${b | 0},${alpha.toFixed(2)})`;

/** Cell types: their character, and where their cluster lies in the embedding (centre, spread, tilt). */
const TYPES = [
  { glyph: "@", x: 1.36, y: 0.3, along: 0.125, across: 0.05, tilt: -0.5, colour: SPATIAL },
  { glyph: "o", x: 1.72, y: 0.66, along: 0.13, across: 0.055, tilt: 0.5, colour: SINGLE_CELL },
  { glyph: "%", x: 1.3, y: 0.76, along: 0.1, across: 0.05, tilt: 0.25, colour: SINGLE_CELL },
  { glyph: "+", x: 1.84, y: 0.27, along: 0.085, across: 0.045, tilt: 0.9, colour: SINGLE_CELL },
  { glyph: ":", x: 1.53, y: 0.5, along: 0.09, across: 0.035, tilt: -0.2, colour: SPATIAL },
] as const;

const GLANDS = [
  { x: 0.2, y: 0.3, width: 0.1, height: 0.14, tilt: 0.4 },
  { x: 0.55, y: 0.5, width: 0.15, height: 0.09, tilt: -0.6 },
  { x: 0.5, y: 0.1, width: 0.085, height: 0.065, tilt: 0.2 },
  { x: 0.47, y: 0.85, width: 0.09, height: 0.08, tilt: 0.3 },
];
/** How far out of a gland's centre a place is, its edge at 1. */
function inGland({ x: cx, y: cy, width, height, tilt }: (typeof GLANDS)[number], x: number, y: number): number {
  const [dx, dy] = [x - cx, y - cy];
  return Math.hypot((dx * Math.cos(tilt) + dy * Math.sin(tilt)) / width, (dy * Math.cos(tilt) - dx * Math.sin(tilt)) / height);
}

export interface Cell {
  glyph: string;
  colour: string;
  /** Where it lives, and where it goes when it changes space: one is in the tissue, the other in the embedding. */
  home: readonly [number, number];
  away: readonly [number, number];
  /** How far its path bends, and when it sets off by itself (never if undefined). */
  bend: number;
  leaves?: number;
  /** How far the pointer has sent it, 0 to 1, and for how many more seconds it stays away. */
  sent: number;
  stays: number;
}

function createCells(): Cell[] {
  const pick = random(11);
  const inCluster = (type: number): [number, number] => {
    const { x, y, along, across, tilt } = TYPES[type]!;
    const [u, v] = [pick.normal() * along, pick.normal() * across];
    return [x + u * Math.cos(tilt) - v * Math.sin(tilt), clamp(y + u * Math.sin(tilt) + v * Math.cos(tilt), 0.03, 0.97)];
  };
  // neighbourhoods: the nearest of a few centres, with wavy borders
  const centres = [[0.1, 0.1, 2], [0.42, 0.3, 3], [0.72, 0.1, 1], [0.62, 0.84, 3], [0.84, 0.52, 2], [0.4, 0.62, 1], [0.95, 0.88, 1]] as const;
  const tissue: { at: [number, number]; type: number }[] = [];
  // glands: rings of tumour cells round an empty middle
  for (const { x: cx, y: cy, width, height, tilt } of GLANDS) {
    for (const layer of [0.68, 0.98]) {
      const count = Math.round((Math.PI * (width + height) * layer) / 0.0195);
      for (let i = 0; i < count; i++) {
        const angle = ((i + layer) / count) * 2 * Math.PI;
        const [u, v] = [Math.cos(angle) * width * layer, Math.sin(angle) * height * layer];
        tissue.push({ at: [cx + u * Math.cos(tilt) - v * Math.sin(tilt), cy + u * Math.sin(tilt) + v * Math.cos(tilt)], type: 0 });
      }
    }
  }
  for (let row = 0; row < 46; row++) {
    for (let column = 0; column < 56; column++) {
      const x = (column + (row % 2) / 2) * 0.0212 + pick.range(-0.003, 0.003);
      const y = 0.012 + row * 0.0217 + pick.range(-0.003, 0.003);
      const wave = noise2(x * 3, y * 3, 5) - 0.5;
      const [wx, wy] = [x + 0.2 * (noise2(x * 4, y * 4, 3) - 0.5), y + 0.2 * (noise2(x * 4, y * 4, 4) - 0.5)];
      const near = centres.map(([cx, cy, type]) => ({ type, distance: Math.hypot(wx - cx, wy - cy) })).sort((a, b) => a.distance - b.distance);
      const isBorder = near[1]!.distance - near[0]!.distance < 0.03;
      // the section ends in a curve at the lower left, and falls apart into single cells on the right
      const isOutside = Math.hypot(x + 0.06, y - 1.06) < 0.42 + 0.12 * wave;
      if (isOutside || pick() < smoothstep(0.66, 1.12, x + 0.5 * wave) || GLANDS.some((gland) => inGland(gland, x, y) < 1.22)) continue;
      tissue.push({ at: [x, y], type: isBorder ? 4 : near[0]!.type });
    }
  }
  const create = (type: number, home: readonly [number, number], away: readonly [number, number], wanders: number): Cell => {
    const { glyph, colour } = TYPES[type]!;
    return {
      glyph,
      colour: css(colour, pick.pick([0.55, 0.7, 0.85, 1]) * (glyph === ":" ? 0.75 : 1)),
      home,
      away,
      bend: pick.range(-0.22, 0.22),
      leaves: pick.chance(wanders) ? pick() : undefined,
      sent: 0,
      stays: 0,
    };
  };
  const cells = tissue.map(({ at, type }) => create(type, at, inCluster(type), at[0] > 0.5 ? 0.3 : 0.1));
  const sizes = [190, 210, 150, 120, 110];
  for (const [type, size] of sizes.entries()) {
    const places = tissue.filter((cell) => cell.type === type);
    for (let i = 0; i < size; i++) cells.push(create(type, inCluster(type), pick.pick(places).at, 0.12));
  }
  // cells of one colour together: switching colours is what costs when drawing
  return cells.sort((a, b) => (a.colour < b.colour ? -1 : Number(a.colour > b.colour)));
}

const TRIP = 36;
/** How far along its way a cell is at a time, 0 at home and 1 away: by itself, and as the pointer sends it. */
function progress(cell: Cell, time: number): number {
  const phase = cell.leaves === undefined ? 0 : (time / TRIP + cell.leaves) % 1;
  const alone = smoothstep(0, 0.22, phase) - smoothstep(0.5, 0.72, phase);
  return Math.abs(alone - smoothstep(0, 1, cell.sent));
}

export function position(cell: Cell, time: number): [number, number] {
  const t = progress(cell, time);
  const bend = Math.sin(t * Math.PI) * cell.bend;
  const sway = 0.0025 * Math.sin(time * 0.9 + cell.bend * 90);
  return [lerp(cell.home[0], cell.away[0], t) + sway, clamp(lerp(cell.home[1], cell.away[1], t) + bend, 0.02, 0.98)];
}

interface Mark {
  x: number;
  y: number;
  /** A character, or a dot of this size. */
  mark: string | number;
  colour: string;
}

/** How crowded the embedding is at a place: the sum of its clusters. */
function density(x: number, y: number): number {
  return TYPES.reduce((sum, { x: cx, y: cy, along, across, tilt }) => {
    const [dx, dy] = [x - cx, y - cy];
    const u = (dx * Math.cos(tilt) + dy * Math.sin(tilt)) / along;
    const v = (dy * Math.cos(tilt) - dx * Math.sin(tilt)) / across;
    return sum + Math.exp(-0.5 * (u * u + v * v));
  }, 0);
}

/** Contour lines of that density, drawn where it crosses a level. */
function createContours(): Mark[] {
  const marks: Mark[] = [];
  const step = 0.0075;
  for (let x = 1.1; x < 2.3; x += step) {
    const strength = 0.1 + 0.5 * smoothstep(1.45, 1.95, x);
    for (let y = 0.02; y < 0.98; y += step) {
      const here = density(x, y);
      for (const [dx, dy] of [[step, 0], [0, step]] as const) {
        const there = density(x + dx, y + dy);
        for (const level of [0.012, 0.05, 0.15, 0.36, 0.66]) {
          if (here < level === there < level) continue;
          const t = (level - here) / (there - here);
          marks.push({ x: x + dx * t, y: y + dy * t, mark: 0.0028, colour: css(STATISTICS, strength) });
        }
      }
    }
  }
  return marks;
}

/** A trend with its confidence band through scattered points, above a row of densities. */
function createStatistics(): Mark[] {
  const pick = random(5);
  const marks: Mark[] = [];
  const trend = (x: number) => 0.6 - 0.46 * ((x - 2) / 0.9) ** 1.5;
  const band = (x: number) => 0.022 + 0.11 * ((x - 2.42) / 0.45) ** 2;
  for (let x = 2.02; x < 2.9; x += 0.0042) {
    const fade = smoothstep(2.02, 2.14, x) * (1 - smoothstep(2.74, 2.9, x));
    marks.push({ x, y: trend(x), mark: 0.0052, colour: css(hue(x), fade) });
    for (const side of [-1, 1]) marks.push({ x, y: trend(x) + side * band(x), mark: 0.0026, colour: css(hue(x), 0.7 * fade) });
    for (let i = 0; i < 5; i++) marks.push({ x, y: trend(x) + pick.range(-1, 1) * band(x), mark: 0.002, colour: css(hue(x), 0.4 * fade) });
  }
  for (let i = 0; i < 130; i++) {
    const x = pick.range(2.04, 2.84);
    const y = trend(x) + pick.normal(0, 0.05 + 0.03 * (x - 2));
    if (y > 0.03) marks.push({ x, y, mark: pick.pick("+×·+·"), colour: css(hue(x), pick.range(0.35, 0.85)) });
  }
  // densities one behind the other, the nearer hiding the farther
  const ridges = [[2.17, 0.06, 0.13], [2.3, 0.055, 0.3], [2.45, 0.06, 0.2], [2.54, 0.05, 0.29], [2.66, 0.05, 0.18], [2.76, 0.045, 0.11]] as const;
  const ridge = (index: number, x: number) => {
    const [centre, spread, height] = ridges[index]!;
    const skewed = (x - centre) / (spread * (x > centre ? 1.6 : 1));
    return 0.955 - index * 0.03 - height * Math.exp(-0.5 * skewed * skewed);
  };
  for (const index of ridges.keys()) {
    const isHidden = (x: number, y: number) => Array.from({ length: index }, (_, nearer) => ridge(nearer, x)).some((top) => y > top);
    const [from, to] = [1.98 + index * 0.05, 2.86];
    for (let x = from; x < to; x += 0.0045) {
      const top = ridge(index, x);
      const fade = smoothstep(from, from + 0.12, x) * (1 - smoothstep(to - 0.15, to, x));
      if (!isHidden(x, top)) marks.push({ x, y: top, mark: 0.0034, colour: css(hue(x), 0.9 * fade) });
      const bottom = 0.955 - index * 0.03;
      for (let i = 0; i < (bottom - top) * 42; i++) {
        const y = pick.range(top, bottom);
        if (!isHidden(x, y)) marks.push({ x, y, mark: 0.0021, colour: css(hue(x), (0.55 - 0.3 * ((y - top) / (bottom - top))) * fade) });
      }
    }
  }
  return marks;
}

/** A nearest-neighbour graph that settles onto the rows and columns of the matrix next to it. */
function createGraph() {
  const pick = random(23);
  const nodes: { x: number; y: number; isHub: boolean }[] = [];
  for (let tries = 0; tries < 6000 && nodes.length < 92; tries++) {
    const [x, y] = [pick.range(2.56, 3.34), pick.range(0.05, 0.95)];
    const isInside = noise2(x * 2.2, y * 2.2, 8) > 0.3 && !(x < 2.86 && y > 0.1);
    if (isInside && nodes.every((node) => Math.hypot(node.x - x, node.y - y) > 0.062)) nodes.push({ x, y, isHub: pick.chance(0.14) });
  }
  const edges = new Set<string>();
  for (const [index, node] of nodes.entries()) {
    const near = nodes.map((other, i) => ({ i, distance: Math.hypot(other.x - node.x, other.y - node.y) })).sort((a, b) => a.distance - b.distance);
    for (const { i } of near.slice(1, node.isHub ? 7 : 4)) edges.add([index, i].sort((a, b) => a - b).join());
  }
  for (const node of nodes) {
    const order = smoothstep(3, 3.35, node.x);
    node.x = lerp(node.x, Math.round(node.x / (LETTER * 7)) * LETTER * 7, order);
    node.y = lerp(node.y, (Math.round(node.y / (ROW * 3)) + 0.5) * ROW * 3, order);
  }
  return { nodes, edges: [...edges].map((edge) => edge.split(",").map((i) => nodes[Number(i)]!) as [typeof nodes[0], typeof nodes[0]]) };
}

const CODE = `pub fn fit(counts: &Csr<u32>) -> Vec<Fit> {
    (0..counts.genes())
        .into_par_iter()
        .map(|gene| {
            let y = counts.row(gene);
            let mu = y.mean();
            let phi = dispersion(&y, mu);
            Fit { mu, phi }
        })
        .collect()
}`.split("\n");
const CODE_ROW = 18;
const CODE_X = 3.42;
/** The code, with a clear row and two clear columns round it. */
const isCode = (x: number, y: number) => x > CODE_X - LETTER * 2 && y > (CODE_ROW - 1) * ROW && y < (CODE_ROW + CODE.length + 1) * ROW;
/** Where the lanes run, below the code. */
const isLane = (x: number, y: number) => x > 3.3 && y > 32 * ROW && y < 45 * ROW;

/** Sparse counts, zeros as dots, that fade in from the graph, with the code that reads them. */
function createMatrix(nodes: { x: number; y: number }[]): Mark[] {
  const pick = random(31);
  const marks: Mark[] = [];
  for (let row = 0; row < 46; row++) {
    const y = (row + 0.5) * ROW;
    const code = CODE[row - CODE_ROW];
    for (let column = 0; column < 74; column++) {
      const x = 3.06 + column * LETTER;
      const shown = smoothstep(3.08, 3.55, x + 0.35 * (noise2(x * 3, y * 4, 12) - 0.5));
      if (column % 2 || pick() > shown || isCode(x, y) || isLane(x, y)) continue;
      if (nodes.some((node) => Math.hypot(node.x - x, node.y - y) < 0.024)) continue;
      const isBlock = noise2(x * 5, y * 7, 14) > 0.56;
      const count = pick.chance(isBlock ? 0.75 : 0.1) ? String(pick.int(1, isBlock ? 9 : 3)) : "·";
      marks.push({ x, y, mark: count, colour: css(hue(x), count === "·" ? 0.3 : 0.4 + 0.05 * Number(count)) });
    }
    for (const [column, letter] of [...(code ?? "")].entries()) {
      if (letter !== " ") marks.push({ x: CODE_X + column * LETTER, y, mark: letter, colour: css(RUST, 0.95) });
    }
  }
  return marks;
}

/** Data that breaks up into squares and runs on as parallel streams. */
const LANES = [33, 35, 36, 38, 40, 41, 43];
function createLanes(): Mark[] {
  const pick = random(7);
  return LANES.flatMap((row, index) => {
    const colour = index % 3 === 1 ? STATISTICS : RUST;
    const start = 3.5 + 0.3 * noise2(index * 1.7, 3, 4);
    const marks: Mark[] = [];
    for (let x = 3.24; x < WIDTH; x += SQUARE) {
      const shown = smoothstep(3.24, start, x);
      const y = (row + 0.5) * ROW + (x < start ? pick.int(-1, 1) * ROW * 0.5 * (1 - shown) : 0);
      if (x >= start || pick() < shown * 0.6) marks.push({ x, y, mark: SQUARE * 0.8, colour: css(colour, index % 3 === 1 ? 0.75 : 0.9) });
    }
    return marks;
  });
}
const SQUARE = ROW * 0.62;

/** Streams that run through everything: loose on the left, straight rows on the right. */
function stream(index: number, x: number, time: number): number {
  const order = smoothstep(2.3, 3.4, x);
  const row = (Math.round(((index + 0.5) / STREAMS) * 46) + 0.5) * ROW;
  return row + (1 - order) * 0.3 * (noise2(x * 1.1 - time * 0.012, index * 0.23, 2) - 0.5);
}
const STREAMS = 15;

const REACH = 0.13;
const AWAY_SECONDS = 2.5;

export function createPanorama() {
  const cells = createCells();
  const graph = createGraph();
  const still = [...createContours(), ...createStatistics(), ...createMatrix(graph.nodes), ...createLanes()];

  /** Sends the cells under the pointer to their other place, and brings the earlier ones back. */
  const update = (time: number, seconds: number, pointer?: readonly [number, number]) => {
    for (const cell of cells) {
      if (pointer) {
        const [x, y] = position(cell, time);
        if (Math.hypot(x - pointer[0], y - pointer[1]) < REACH && cell.sent === 0) cell.stays = AWAY_SECONDS;
      }
      cell.stays = Math.max(0, cell.stays - seconds);
      cell.sent = clamp(cell.sent + (cell.stays > 0 ? seconds : -seconds) / 1.6, 0, 1);
    }
  };

  const place = (context: CanvasRenderingContext2D, scaleX: number, scaleY: number, { x, y, mark, colour }: Mark) => {
    context.fillStyle = colour;
    if (typeof mark === "string") context.fillText(mark, x * scaleX, y * scaleY);
    else {
      const size = Math.max(0.7, mark * scaleY);
      context.fillRect(x * scaleX - size / 2, y * scaleY - size / 2, size, size);
    }
  };
  const prepare = (context: CanvasRenderingContext2D, scaleY: number) => {
    context.font = `${ROW * 1.02 * scaleY}px "JetBrains Mono", ui-monospace, monospace`;
    context.textAlign = "center";
    context.textBaseline = "middle";
  };

  /** What never moves; drawn once per size. */
  const drawStill = (context: CanvasRenderingContext2D, scaleX: number, scaleY: number) => {
    prepare(context, scaleY);
    for (const [a, b] of graph.edges) {
      const steps = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 0.0068);
      for (let i = 2; i < steps - 1; i++) {
        const x = lerp(a.x, b.x, i / steps);
        place(context, scaleX, scaleY, { x, y: lerp(a.y, b.y, i / steps), mark: 0.0026, colour: css(hue(x), 0.6) });
      }
    }
    for (const mark of still) place(context, scaleX, scaleY, mark);
    for (const { x, y, isHub } of graph.nodes) place(context, scaleX, scaleY, { x, y, mark: isHub ? "@" : "o", colour: css(hue(x), 1) });
  };

  /** What moves, between `from` and `to`, the part of the world in sight. */
  const drawMoving = (context: CanvasRenderingContext2D, scaleX: number, scaleY: number, time: number, from = 0, to = WIDTH) => {
    prepare(context, scaleY);
    const gap = 0.021;
    for (let x = from - (from % gap) + ((time * 0.02) % gap); x < to; x += gap) {
      const colour = hue(x);
      for (const [alpha, isBright] of [[0.26, false], [0.95, true]] as const) {
        context.fillStyle = css(colour, alpha);
        const size = Math.max(0.7, (isBright ? 0.0052 : 0.003) * scaleY);
        for (let index = 0; index < STREAMS; index++) {
          // a few brighter packets travel along each stream
          const isPacket = (x * 0.9 - time * 0.1 + index * 0.377) % 1;
          if (((isPacket + 1) % 1 < 0.05) !== isBright) continue;
          const y = stream(index, x, time);
          if (!isCode(x, y) && !isLane(x, y)) context.fillRect(x * scaleX, y * scaleY, size, size);
        }
      }
    }
    let colour = "";
    for (const cell of cells) {
      const [x, y] = position(cell, time);
      if (x < from || x > to) continue;
      if (cell.colour !== colour) context.fillStyle = colour = cell.colour;
      context.fillText(cell.glyph, x * scaleX, y * scaleY);
    }
  };

  return { cells, update, drawStill, drawMoving };
}
