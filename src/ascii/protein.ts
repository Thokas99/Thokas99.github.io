/** A real fold turning about its long axis: the C-terminal domain of ribosomal protein L7/L12, from PDB entry 1CTF. Decoration, not data. */
import { clamp, lerp, piece, vec3 } from "ascii.rest/kit";

import { CELL, COLUMNS, FPS, ROWS } from "./grid.ts";

/** Its residues, and the helices (H) and strands (E) the entry gives them. */
const SEQUENCE = "EFDVILKAAGANKVAVIKAVRGATGLGLKEAKDLVESAPAALKEGVSKDDAEALKKALEEAGAEVEVK";
const STRUCTURE = "-EEEEEEE---HHHHHHHHHHHHHH-HHHHHHHHHH---EEEEEEEHHHHHHHHHHHHHHH--EEEEE";
/** The alpha carbon of each residue in tenths of an angstrom. x runs right, y up and z towards the viewer. */
const CARBONS: readonly (readonly [x: number, y: number, z: number])[] = [
  [35, 139, 34], [12, 108, 36], [13, 72, 48], [-3, 43, 29], [-16, 16, 52], [-27, -19, 41], [-56, -25, 64], [-66, -60, 51],
  [-62, -82, 20], [-86, -110, 29], [-92, -134, 0], [-71, -113, -25], [-37, -120, -9], [-21, -134, -40], [-29, -104, -61], [-21, -79, -33],
  [13, -95, -27], [21, -91, -64], [11, -54, -63], [31, -48, -31], [62, -62, -48], [57, -41, -79], [53, -10, -58], [81, -16, -33],
  [107, -42, -47], [103, -64, -17], [112, -102, -21], [84, -128, -20], [88, -139, 16], [89, -103, 28], [59, -91, 9], [39, -123, 19],
  [48, -117, 56], [37, -80, 53], [3, -88, 37], [-3, -116, 62], [5, -91, 90], [-21, -64, 82], [-27, -38, 93], [6, -25, 82],
  [21, 9, 71], [35, 0, 37], [48, 34, 27], [53, 65, 49], [63, 100, 39], [51, 99, 2], [36, 128, -16], [-1, 131, -22],
  [0, 119, -58], [22, 89, -49], [-1, 79, -21], [-33, 82, -42], [-16, 61, -70], [-4, 33, -46], [-39, 34, -29], [-55, 28, -63],
  [-31, 1, -73], [-38, -18, -40], [-75, -13, -43], [-75, -28, -78], [-55, -58, -65], [-82, -62, -39], [-69, -47, -7], [-86, -25, 19],
  [-63, 5, 22], [-61, 38, 41], [-42, 70, 33], [-34, 92, 63],
];
/** Rows to a tenth of an angstrom. */
const SCALE = 0.25;
/** Half the width and half the thickness of the chain, in tenths of an angstrom. */
const HELIX = [15, 4] as const;
const STRAND = [14, 4] as const;
const ARROWHEAD = 28;
const LOOP = [4.5, 4.5] as const;
/** Points round the chain and from one residue to the next: enough to leave no cell open. */
const AROUND = 44;
const BETWEEN = 16;
/** Empty space round the chain, which cuts it out from whatever passes behind it. */
const HALO = 6;
const SECONDS_PER_TURN = 24;

type Vector = readonly [number, number, number];

const residue = (index: number) => clamp(index, 0, CARBONS.length - 1);
/** The chain's middle line: strands are smoothed, since their carbons zigzag through the sheet. */
const line = CARBONS.map((carbon, index): Vector => {
  if (STRUCTURE[index] !== "E") return carbon;
  return vec3.lerp(carbon, vec3.lerp(CARBONS[residue(index - 1)]!, CARBONS[residue(index + 1)]!, 0.5), 0.5);
});
/** The way the ribbon is wide at each residue: along the axis of a helix, across a strand within its sheet. */
const sides: Vector[] = [];
CARBONS.forEach((_, index) => {
  const at = clamp(index, 1, CARBONS.length - 2);
  const [before, here, after] = [CARBONS[at - 1]!, CARBONS[at]!, CARBONS[at + 1]!];
  const side = vec3.normalize(vec3.cross(vec3.sub(here, before), vec3.sub(after, here)));
  const last = sides.at(-1);
  sides.push(last && vec3.dot(last, side) < 0 ? vec3.scale(side, -1) : side);
});
const size = (index: number) => ({ H: HELIX, E: STRAND })[STRUCTURE[residue(index)]!] ?? LOOP;

/** A point of the middle line between two residues, on a smooth curve through them all. */
const onLine = (index: number, part: number) => {
  const [a, b, c, d] = [-1, 0, 1, 2].map((step) => line[residue(index + step)]!) as [Vector, Vector, Vector, Vector];
  return [0, 1, 2].map(
    (k) => b[k]! + 0.5 * part * (c[k]! - a[k]! + part * (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]! + part * (3 * (b[k]! - c[k]!) + d[k]! - a[k]!))),
  ) as unknown as Vector;
};
/** The surface of the chain: where each point is, which way it faces, and its amino acid. A halo has no letter. */
const surfacePoints = line.slice(1).flatMap((_, index) =>
  Array.from({ length: BETWEEN }, (_, step) => step / BETWEEN).flatMap((part) => {
    const centre = onLine(index, part);
    const ahead = vec3.normalize(vec3.sub(onLine(index, part + 0.05), centre));
    const facing = vec3.normalize(vec3.cross(ahead, vec3.lerp(sides[index]!, sides[index + 1]!, part)));
    const side = vec3.cross(facing, ahead);
    const isHead = STRUCTURE[index] === "E" && STRUCTURE[index + 1] !== "E";
    const wide = isHead ? lerp(ARROWHEAD, LOOP[0], part) : lerp(size(index)[0], size(index + 1)[0], part);
    const thick = lerp(size(index)[1], size(index + 1)[1], part);
    const letter = SEQUENCE.charAt(part < 0.5 ? index : index + 1);
    return Array.from({ length: AROUND }, (_, turn) => (turn / AROUND) * 2 * Math.PI).flatMap((angle) => {
      const [out, up] = [Math.cos(angle), Math.sin(angle)];
      const normal = vec3.normalize(vec3.add(vec3.scale(side, out / wide), vec3.scale(facing, up / thick)));
      const place = vec3.add(centre, vec3.add(vec3.scale(side, out * wide), vec3.scale(facing, up * thick)));
      return [
        { place, normal, letter },
        { place: vec3.add(place, vec3.scale(normal, HALO)), normal, letter: " " },
      ];
    });
  }),
);
const reach = Math.max(...CARBONS.map(([x, , z]) => Math.hypot(x, z)));

export const protein = piece({ name: "protein", cols: COLUMNS, rows: ROWS, fps: FPS }, (time, surface) => {
  const depth = new Float64Array(COLUMNS * ROWS).fill(-Infinity);
  const turn = (time / SECONDS_PER_TURN) * 2 * Math.PI;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  for (const { place, normal, letter } of surfacePoints) {
    const column = Math.floor(COLUMNS / 2 + ((place[0] * cos + place[2] * sin) * SCALE) / CELL);
    const row = Math.floor(ROWS / 2 - place[1] * SCALE);
    if (column < 0 || column >= COLUMNS || row < 0 || row >= ROWS) continue;
    const z = place[2] * cos - place[0] * sin - (letter === " " ? HALO * 3 : 0);
    const index = row * COLUMNS + column;
    if (z <= depth[index]!) continue;
    depth[index] = z;
    // lit from the upper left, in front
    const light = Math.abs(-0.35 * (normal[0] * cos + normal[2] * sin) + 0.35 * normal[1] + 0.87 * (normal[2] * cos - normal[0] * sin));
    const tone = (0.35 + 0.65 * light) * (0.15 + 0.85 * ((z / reach + 1) / 2));
    surface.set(column, row, letter === " " ? " " : tone > 0.55 ? letter : tone > 0.34 ? letter.toLowerCase() : tone > 0.2 ? ":" : ".");
  }
});
