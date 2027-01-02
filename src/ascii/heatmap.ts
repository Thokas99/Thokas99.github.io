/** A clustered gene expression heatmap: genes down, samples across, each with its dendrogram. Decoration, not data. */
import { clamp, lerp, piece, random } from "ascii.rest/kit";

import { COLUMNS, FPS, ROWS } from "./grid.ts";

const RAMP = ".:-=+*#%@";
/** A heatmap cell, which is square on screen. */
const WIDE = 5;
const HIGH = 3;
/** Empty space between the main clusters. */
const SPLIT_COLUMNS = 2;
const SPLIT_ROWS = 1;
/** Genes in each module, and samples in each group. */
const MODULES = [5, 4, 6, 5];
const GROUPS = [7, 5, 6];
/** Mean expression, 0 to 1, of each module in each group. */
const MEANS = [
  [0.9, 0.16, 0.28],
  [0.66, 0.34, 0.06],
  [0.1, 0.88, 0.56],
  [0.24, 0.1, 0.86],
];
/** A wave that passes over the expression and averages out, so the trees hold for the whole animation. */
const SECONDS_PER_WAVE = 15;
const WAVE = 0.13;

/** A leaf, or two branches joined at a height. `order` is the leaves below it, left to right. */
interface Branch {
  order: number[];
  height: number;
  parts?: readonly [Branch, Branch];
}

const rnd = random(4);
const sampleGroups = GROUPS.flatMap((size, group) => Array<number>(size).fill(group));
const expression = MODULES.flatMap((size, module) =>
  Array.from({ length: size }, () => {
    const level = rnd.normal(0, 0.05);
    return sampleGroups.map((group) => MEANS[module]![group]! + level + rnd.normal(0, 0.08));
  }),
);

/** Average linkage clustering on the Euclidean distance between rows. */
const cluster = (rows: readonly number[][]): Branch => {
  const apart = (a: Branch, b: Branch) => {
    const all = a.order.flatMap((i) => b.order.map((j) => Math.hypot(...rows[i]!.map((value, at) => value - rows[j]![at]!))));
    return all.reduce((sum, distance) => sum + distance, 0) / all.length;
  };
  const branches: Branch[] = rows.map((_, row) => ({ order: [row], height: 0 }));
  while (branches.length > 1) {
    let best = { height: Infinity, a: 0, b: 0 };
    branches.forEach((one, a) =>
      branches.forEach((other, b) => {
        const height = a < b ? apart(one, other) : Infinity;
        if (height < best.height) best = { height, a, b };
      }),
    );
    const [other] = branches.splice(best.b, 1);
    const one = branches[best.a]!;
    branches[best.a] = { order: [...one.order, ...other!.order], height: best.height, parts: [one, other!] };
  }
  return branches[0]!;
};

/** The leaves in tree order, each with its first cell on screen: a gap opens wherever one of the main clusters ends. */
const layOut = (tree: Branch, clusters: number, size: number, split: number) => {
  const main = [tree];
  while (main.length < clusters) {
    const tallest = main.reduce((most, branch, at) => (branch.height > main[most]!.height ? at : most), 0);
    main.splice(tallest, 1, ...main[tallest]!.parts!);
  }
  return main
    .flatMap(({ order }, gap) => order.map((leaf) => ({ leaf, gap })))
    .map(({ leaf, gap }, at) => ({ leaf, start: at * size + gap * split }));
};

const geneTree = cluster(expression);
const sampleTree = cluster(sampleGroups.map((_, sample) => expression.map((gene) => gene[sample]!)));
const genes = layOut(geneTree, MODULES.length, HIGH, SPLIT_ROWS);
const samples = layOut(sampleTree, GROUPS.length, WIDE, SPLIT_COLUMNS);
const LEFT = COLUMNS - samples.at(-1)!.start - WIDE;
const TOP = ROWS - genes.at(-1)!.start - HIGH;

type Mark = "stem" | "bar" | "corner";
/**
 * Draws a tree with its root at level 0 and its leaves ending at `reach`, just short of the heatmap. A join is as high
 * as its branches are far apart, but at least two levels from the next. `put` takes a level and a place along the
 * heatmap, so the same code draws both trees.
 */
const drawTree = (tree: Branch, reach: number, middle: (leaf: number) => number, put: (level: number, along: number, mark: Mark) => void) => {
  const draw = (branch: Branch, depth: number): { level: number; along: number } => {
    if (!branch.parts) return { level: reach, along: middle(branch.order[0]!) };
    const [a, b] = [draw(branch.parts[0], depth + 1), draw(branch.parts[1], depth + 1)];
    const level = Math.max(depth * 2, Math.min(Math.round(lerp(reach, 0, branch.height / tree.height)), a.level - 2, b.level - 2));
    for (let along = a.along + 1; along < b.along; along++) put(level, along, "bar");
    for (const end of [a, b]) {
      put(level, end.along, "corner");
      for (let stem = level + 1; stem < end.level; stem++) put(stem, end.along, "stem");
    }
    return { level, along: Math.round((a.along + b.along) / 2) };
  };
  draw(tree, 0);
};

export const heatmap = piece({ name: "heatmap", cols: COLUMNS, rows: ROWS, fps: FPS }, (time, surface) => {
  const column = (leaf: number) => LEFT + samples.find((sample) => sample.leaf === leaf)!.start + (WIDE - 1) / 2;
  const row = (leaf: number) => TOP + genes.find((gene) => gene.leaf === leaf)!.start + (HIGH - 1) / 2;
  drawTree(sampleTree, TOP - 1, column, (level, along, mark) => surface.set(along, level, { stem: "|", bar: "-", corner: "+" }[mark]));
  drawTree(geneTree, LEFT - 2, row, (level, along, mark) => surface.set(level, along, { stem: "-", bar: "|", corner: "+" }[mark]));
  genes.forEach((gene, down) => {
    samples.forEach((sample, across) => {
      const wave = WAVE * Math.sin((time / SECONDS_PER_WAVE - across / 24 - down / 40) * 2 * Math.PI);
      const level = expression[gene.leaf]![sample.leaf]! + wave;
      const shade = RAMP.charAt(clamp(Math.floor(level * RAMP.length), 0, RAMP.length - 1));
      for (let line = 0; line < HIGH; line++) surface.write(LEFT + sample.start, TOP + gene.start + line, shade.repeat(WIDE));
    });
  });
});
