/**
 * The ASCII scene: T cells patrol a tissue, dock on tumour cells and kill them,
 * and the tumour grows back. An illustration, not data.
 *
 * Units: one unit is a character's width. A row is two units tall.
 * The quarter-cell drawing follows the bixverse site's src/ascii/stage.ts (MIT).
 */
import { hash, mulberry32, piece, type KitPiece } from "ascii.rest/kit";

/** One text layer per ink, coloured in CSS as "a-" plus the name. */
export const INKS = ["matrix", "tumour", "nucleus", "tcell", "core", "debris"] as const;
const MATRIX = 0, TUMOUR = 1, NUCLEUS = 2, TCELL = 3, CORE = 4, DEBRIS = 5;

/** Characters by covered quarters: 1 top left, 2 top right, 4 and 8 below. */
const QUARTERS = " '`\",[/P.\\]Y_bd#";

const KILL_SECONDS = 5;
const DEAD_SECONDS = 4;
const REGROW_SECONDS = 6;
/** Longest simulation step; later frames are caught up in several. */
const MAX_STEP = 1 / 30;
const MAX_FRAME = 0.1;

interface TumourCell { x: number; y: number; r: number; growth: number; damage: number; deadFor: number; phase: number }
interface TCell { x: number; y: number; vx: number; vy: number; r: number; rest: number; goalX: number; goalY: number }
interface Debris { x: number; y: number; vx: number; vy: number; life: number }

export interface SceneOptions {
  columns: number;
  rows: number;
  /** Without a tumour the T cells only patrol. */
  hasTumour: boolean;
}

export interface Scene {
  piece: KitPiece;
  tumour: TumourCell[];
  tcells: TCell[];
  step(dt: number): void;
  /** T cells chase this point, in columns and rows; null lets them go. */
  point(at: { column: number; row: number } | null): void;
}

export function createScene({ columns, rows, hasTumour }: SceneOptions): Scene {
  const width = columns;
  const height = rows * 2;
  const random = mulberry32(7);
  const tumour = hasTumour ? plantTumour(width, height) : [];
  const debris: Debris[] = [];
  let pointer: { x: number; y: number } | null = null;

  const roam = (cell: TCell) => {
    cell.goalX = random() * width;
    cell.goalY = random() * height;
  };
  const tcells: TCell[] = Array.from({ length: Math.max(4, Math.round(width / (hasTumour ? 15 : 24))) }, () => {
    const cell = {
      x: random() * width, y: random() * height, vx: 0, vy: 0,
      r: 2.3 + random() * 0.9, rest: random() * 24, goalX: 0, goalY: 0,
    };
    roam(cell);
    return cell;
  });

  function step(dt: number): void {
    for (const cell of tumour) {
      if (cell.growth > 0) cell.growth = Math.min(1, cell.growth + dt / REGROW_SECONDS);
      else if ((cell.deadFor += dt) > DEAD_SECONDS) cell.growth = 0.01;
    }

    for (const cell of tcells) {
      cell.rest -= dt;
      let goalX = cell.goalX, goalY = cell.goalY, speed = 6;
      let prey: TumourCell | undefined;
      if (pointer) {
        goalX = pointer.x; goalY = pointer.y; speed = 20;
      } else if (cell.rest < 0) {
        prey = nearest(tumour, cell);
        if (prey) { goalX = prey.x; goalY = prey.y; speed = 9; }
      }
      const dx = goalX - cell.x, dy = goalY - cell.y;
      const distance = Math.hypot(dx, dy) || 1;
      if (prey && distance < prey.r + cell.r + 1) {
        speed = 0;
        prey.damage += dt;
        if (prey.damage > KILL_SECONDS) burst(prey);
      } else if (!pointer && !prey && distance < 3) roam(cell);
      // ease off near the pointer instead of circling it
      if (pointer) speed *= Math.min(1, distance / 12);
      const ease = Math.min(1, dt * 2.5);
      cell.vx += ((dx / distance) * speed - cell.vx) * ease;
      cell.vy += ((dy / distance) * speed - cell.vy) * ease;
      cell.x += cell.vx * dt;
      cell.y += cell.vy * dt;

      for (const other of tcells) if (other !== cell) keepApart(cell, other, cell.r + other.r + 2, dt * 8);
      for (const other of tumour) if (other.growth > 0) keepApart(cell, other, other.r * other.growth + cell.r + 0.3, 1);
      cell.x = clamp(cell.x, cell.r, width - cell.r);
      cell.y = clamp(cell.y, cell.r, height - cell.r);
    }

    for (const bit of debris) {
      bit.x += bit.vx * dt; bit.y += bit.vy * dt;
      bit.vx *= 1 - dt; bit.vy *= 1 - dt;
      bit.life -= dt;
    }
    for (let i = debris.length - 1; i >= 0; i--) if (debris[i]!.life <= 0) debris.splice(i, 1);
  }

  function burst(cell: TumourCell): void {
    cell.growth = cell.damage = cell.deadFor = 0;
    for (let i = 0; i < 26; i++) {
      const angle = random() * Math.PI * 2, reach = Math.sqrt(random()) * cell.r, speed = 1 + random() * 5;
      debris.push({
        x: cell.x + Math.cos(angle) * reach, y: cell.y + Math.sin(angle) * reach,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 2 + random() * 3,
      });
    }
    // its killers let go and patrol for a while
    for (const t of tcells) {
      if (Math.hypot(t.x - cell.x, t.y - cell.y) < cell.r + t.r + 2) { t.rest = 8 + random() * 16; roam(t); }
    }
  }

  // run in, so the first frame is already a scene
  for (let i = 0; i < 450; i++) step(MAX_STEP);

  let clock = 0;
  return {
    tumour, tcells, step,
    point(at) { pointer = at && { x: at.column, y: at.row * 2 }; },
    piece: piece({ name: "cells", cols: columns, rows, fps: 24, palette: INKS.map(() => "#a8c6d7") }, (time, surface) => {
      const dt = clamp(time - clock, 0, MAX_FRAME);
      clock = time;
      const steps = Math.ceil(dt / MAX_STEP);
      for (let i = 0; i < steps; i++) step(dt / steps);

      const set = (column: number, row: number, character: string, ink: number) => {
        if (column >= 0 && column < columns && row >= 0 && row < rows) surface.set(column, row, character, ink);
      };
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const speck = hash(column, row, 3);
          if (speck < 0.035) set(column, row, speck < 0.012 ? "," : ".", MATRIX);
        }
      }
      for (const cell of tumour) if (cell.growth > 0) drawTumourCell(set, cell, time);
      for (const bit of debris) set(Math.floor(bit.x), Math.floor(bit.y / 2), bit.life > 2 ? "o" : ".", DEBRIS);
      for (const cell of tcells) drawTCell(set, cell);
    }),
  };
}

/** Packs tumour cells into an ellipse in the middle, slightly out of order. */
function plantTumour(width: number, height: number): TumourCell[] {
  const r = height * 0.165;
  const reachX = Math.min(width * 0.3, r * 6.3), reachY = height / 2 - r;
  const cells: TumourCell[] = [];
  for (let row = -2; row <= 2; row++) {
    for (let i = -4; i <= 4; i++) {
      const x = (i + (row & 1) / 2) * r * 2.05, y = row * r * 1.8;
      if ((x / reachX) ** 2 + (y / reachY) ** 2 > 1) continue;
      const jitter = (k: number) => (hash(i, row, k) - 0.5) * r * 0.16;
      cells.push({
        x: width / 2 + x + jitter(1), y: height / 2 + y + jitter(2), r: r * (0.88 + hash(i, row, 4) * 0.12),
        growth: 1, damage: 0, deadFor: 0, phase: hash(i, row, 5) * 6.28,
      });
    }
  }
  return cells;
}

type Put = (column: number, row: number, character: string, ink: number) => void;

function drawTumourCell(set: Put, cell: TumourCell, time: number): void {
  const r = cell.r * cell.growth;
  // the closer to death, the harder the membrane shakes
  const shake = 0.035 + 0.05 * (cell.damage / KILL_SECONDS);
  const edge = (x: number, y: number) => {
    const angle = Math.atan2(y - cell.y, x - cell.x);
    return r * (1 + shake * Math.sin(3 * angle + cell.phase + time * 1.1) + shake * Math.sin(5 * angle - time * 1.7));
  };
  const from = (x: number, y: number) => Math.hypot(x - cell.x, y - cell.y);
  const nucleusX = cell.x + Math.cos(cell.phase) * r * 0.14, nucleusY = cell.y + Math.sin(cell.phase) * r * 0.14;
  const nucleus = (x: number, y: number) => Math.hypot((x - nucleusX) * 0.88, y - nucleusY) < r * 0.42;
  eachCharacter(cell.x, cell.y, r * 1.2, (column, row) => {
    const membrane = quarter(column, row, (x, y) => { const d = from(x, y), e = edge(x, y); return d < e && d > e - 1.5; });
    if (membrane) return set(column, row, membrane, TUMOUR);
    const core = quarter(column, row, nucleus);
    if (core) return set(column, row, core === "#" && hash(column, row, 9) < 0.14 ? "@" : core, NUCLEUS);
    const x = column + 0.5, y = row * 2 + 1;
    if (from(x, y) < edge(x, y)) set(column, row, hash(column, row, 8) < 0.3 ? ":" : " ", TUMOUR);
  });
}

function drawTCell(set: Put, cell: TCell): void {
  // stretched along its path when it crawls
  const speed = Math.hypot(cell.vx, cell.vy);
  const stretch = 1 + Math.min(speed, 10) * 0.045;
  const ux = speed ? cell.vx / speed : 1, uy = speed ? cell.vy / speed : 0;
  const within = (scale: number) => (x: number, y: number) => {
    const dx = x - cell.x, dy = y - cell.y;
    return Math.hypot((dx * ux + dy * uy) / stretch, (dy * ux - dx * uy) * stretch) < cell.r * scale;
  };
  eachCharacter(cell.x, cell.y, cell.r * stretch, (column, row) => {
    const body = quarter(column, row, within(1));
    if (body) set(column, row, body, quarter(column, row, within(0.5)) ? CORE : TCELL);
  });
}

function eachCharacter(x: number, y: number, r: number, draw: (column: number, row: number) => void): void {
  for (let row = Math.floor((y - r) / 2); row <= (y + r) / 2; row++) {
    for (let column = Math.floor(x - r); column <= x + r; column++) draw(column, row);
  }
}

/** The character that fills the same quarters as the shape, or "". */
function quarter(column: number, row: number, isInside: (x: number, y: number) => boolean): string {
  let mask = 0;
  for (let i = 0; i < 4; i++) {
    if (isInside(column + 0.25 + 0.5 * (i & 1), (row + 0.25 + 0.5 * (i >> 1)) * 2)) mask |= 1 << i;
  }
  return mask ? QUARTERS.charAt(mask) : "";
}

function nearest(cells: TumourCell[], to: TCell): TumourCell | undefined {
  let best: TumourCell | undefined, bestDistance = Infinity;
  for (const cell of cells) {
    const distance = Math.hypot(cell.x - to.x, cell.y - to.y);
    if (cell.growth === 1 && distance < bestDistance) { best = cell; bestDistance = distance; }
  }
  return best;
}

/** Moves `cell` away from `other` by `share` of their overlap. */
function keepApart(cell: TCell, other: { x: number; y: number }, gap: number, share: number): void {
  const dx = cell.x - other.x, dy = cell.y - other.y;
  const distance = Math.hypot(dx, dy) || 0.01;
  if (distance >= gap) return;
  const push = ((gap - distance) / distance) * Math.min(1, share);
  cell.x += dx * push;
  cell.y += dy * push;
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

/** Splits a coloured frame into one text per ink; stacked, they line up. */
export function splitByInk(text: string, colours: ArrayLike<number>): string[] {
  const layers = INKS.map(() => "");
  let cell = 0;
  for (const character of text) {
    const ink = character === "\n" ? -1 : (colours[cell++] ?? 0) % INKS.length;
    for (const i of layers.keys()) layers[i] += character === "\n" ? "\n" : i === ink ? character : " ";
  }
  return layers;
}
