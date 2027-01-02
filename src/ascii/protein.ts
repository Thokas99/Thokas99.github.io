/** A real fold, rocking about its long axis: the second zinc finger of Zif268, from PDB entry 1ZAA. Decoration, not data. */
import { clamp, lerp, piece, vec3, type Vec3 } from "ascii.rest/kit";

import { curve } from "./curve.ts";
import { CELL, COLUMNS, FPS, ROWS } from "./grid.ts";

/** Residues 33 to 60 of chain C, and the helix (H) and strands (E) the entry gives them. */
const SEQUENCE = "KPFQCRICMRNFSRSDHLTTHIRTHTGE";
const STRUCTURE = "--EEE----EEE--HHHHHHHHHHHH--";
/** The alpha carbon of each residue in tenths of an angstrom. x runs right, y up and z towards the viewer. */
const CARBONS: readonly Vec3[] = [
  [-15, 117, 17], [5, 116, -16], [6, 78, -20], [-23, 58, -32], [-27, 21, -28], [-32, 7, -63], [-54, -20, -50],
  [-77, -5, -25], [-72, 32, -35], [-64, 40, 1], [-41, 70, 6], [-10, 72, 26], [12, 99, 39], [44, 79, 33],
  [61, 57, 7], [74, 32, 31], [41, 29, 48], [24, 22, 15], [49, -6, 6], [42, -24, 38], [4, -19, 36],
  [3, -35, 1], [16, -66, 17], [-17, -70, 35], [-32, -74, 0], [-7, -97, -15], [1, -117, 16], [39, -113, 10],
];
/** The zinc ion that holds the helix against the strands, and its size. */
const ZINC: Vec3 = [-45, -11, -1];
const ZINC_RADIUS = 11;
/** Rows to a tenth of an angstrom. */
const SCALE = 0.31;
/** Half the width and half the thickness of the chain, in tenths of an angstrom. */
const SIZES = { H: [8, 3], E: [9, 3], "-": [3.5, 3.5] } as const;
const ARROWHEAD = 23;
/** Empty space round the chain, which cuts it out from whatever passes behind it. */
const HALO = 5;
/** The distance between points of the surface, in rows: as far as it can be with no cell left open. */
const SPACING = 0.5;
const SECONDS_PER_ROCK = 16;
/** How far it rocks to each side. */
const ROCK = (28 * Math.PI) / 180;

const LAST = CARBONS.length - 1;
const kind = (residue: number) => STRUCTURE[residue] as keyof typeof SIZES;
/** Half way between the neighbours of a residue. */
const between = (residue: number) => vec3.lerp(CARBONS[Math.max(0, residue - 1)]!, CARBONS[Math.min(LAST, residue + 1)]!, 0.5);
/** The chain's middle line: strands are smoothed, since their carbons zigzag through the sheet. */
const line = CARBONS.map((carbon, residue) => (kind(residue) === "E" ? vec3.lerp(carbon, between(residue), 0.5) : carbon));
/** The way the ribbon is wide at each residue: along the axis of a helix, across a strand within its sheet. */
const sides: Vec3[] = [];
for (let residue = 0; residue <= LAST; residue++) {
  const at = clamp(residue, 1, LAST - 1);
  const side = vec3.normalize(vec3.cross(vec3.sub(CARBONS[at]!, CARBONS[at - 1]!), vec3.sub(CARBONS[at + 1]!, CARBONS[at]!)));
  const last = sides.at(-1);
  sides.push(last && vec3.dot(last, side) < 0 ? vec3.scale(side, -1) : side);
}

/** A point of the surface. Near and far are its characters in the front and the back half; a halo has blanks. */
interface Dot {
  place: Vec3;
  near: string;
  far: string;
}
const dots: Dot[] = [];
const addDot = (place: Vec3, normal: Vec3, near: string, far: string) =>
  dots.push({ place, near, far }, { place: vec3.add(place, vec3.scale(normal, HALO)), near: " ", far: " " });
const circle = (length: number) => {
  const steps = Math.ceil(length / SPACING);
  return Array.from({ length: steps }, (_, step) => [Math.cos((step / steps) * 2 * Math.PI), Math.sin((step / steps) * 2 * Math.PI)] as const);
};

for (let residue = 0; residue < LAST; residue++) {
  const steps = Math.ceil((vec3.dist(line[residue]!, line[residue + 1]!) * SCALE) / SPACING);
  for (let step = 0; step < steps; step++) {
    const part = step / steps;
    const centre = curve(line, residue, part);
    const ahead = vec3.sub(curve(line, residue, part + 0.05), centre);
    const facing = vec3.normalize(vec3.cross(ahead, vec3.lerp(sides[residue]!, sides[residue + 1]!, part)));
    const side = vec3.normalize(vec3.cross(facing, ahead));
    const [from, to] = [SIZES[kind(residue)], SIZES[kind(residue + 1)]];
    // a strand ends in an arrowhead
    const wide = lerp(kind(residue) === "E" && kind(residue + 1) !== "E" ? ARROWHEAD : from[0], to[0], part);
    const thick = lerp(from[1], to[1], part);
    const nearest = part < 0.5 ? residue : residue + 1;
    const letter = SEQUENCE.charAt(nearest);
    const outward = vec3.sub(CARBONS[nearest]!, between(nearest));
    for (const [across, up] of circle(4 * (wide + thick) * SCALE)) {
      const normal = vec3.normalize(vec3.add(vec3.scale(side, across / wide), vec3.scale(facing, up / thick)));
      const place = vec3.add(centre, vec3.add(vec3.scale(side, across * wide), vec3.scale(facing, up * thick)));
      // the inside of a helix is dim, which shows its turns; a strand has a bright rim
      if (kind(nearest) === "H" && vec3.dot(normal, outward) < 0) addDot(place, normal, ":", ".");
      else if (kind(residue) === "E" && Math.abs(across) > 0.8) addDot(place, normal, "#", "#");
      else addDot(place, normal, letter, letter.toLowerCase());
    }
  }
}
for (const [out, up] of circle(2 * Math.PI * ZINC_RADIUS * SCALE).filter(([out]) => out >= 0)) {
  for (const [across, towards] of circle(2 * Math.PI * ZINC_RADIUS * SCALE)) {
    const normal: Vec3 = [across * out, up, towards * out];
    addDot(vec3.add(ZINC, vec3.scale(normal, ZINC_RADIUS)), normal, "@", "@");
  }
}

export const protein = piece({ name: "protein", cols: COLUMNS, rows: ROWS, fps: FPS }, (time, surface) => {
  const depth = new Float64Array(COLUMNS * ROWS).fill(-Infinity);
  const turn = ROCK * Math.sin((time / SECONDS_PER_ROCK) * 2 * Math.PI);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  for (const { place, near, far } of dots) {
    const column = Math.floor(COLUMNS / 2 + ((place[0] * cos + place[2] * sin) * SCALE) / CELL);
    const row = Math.floor(ROWS / 2 - place[1] * SCALE);
    if (column < 0 || column >= COLUMNS || row < 0 || row >= ROWS) continue;
    const z = place[2] * cos - place[0] * sin;
    const index = row * COLUMNS + column;
    // a halo lies behind the edge it runs round
    const height = near === " " ? z - 3 * HALO : z;
    if (height <= depth[index]!) continue;
    depth[index] = height;
    surface.set(column, row, z > -20 ? near : far);
  }
});
