/** A sashimi plot: read coverage over the exons of a gene, and arcs for the reads that span its introns. Decoration, not data. */
import { lerp, oscillate, piece } from "ascii.rest/kit";

import { COLUMNS, FPS, ROWS } from "./grid.ts";

/** The first column of each exon and the one after its last. One of them is skipped in some of the transcripts. */
const EXONS = [
  [2, 17],
  [30, 42],
  [57, 68],
  [83, 94],
  [106, 118],
] as const;
const SKIPPED = 2;
/** Every splice junction: the exons it joins, and whether all transcripts use it or only those with or without the skipped exon. */
const JUNCTIONS = [
  { from: 0, to: 1, use: "all" },
  { from: 1, to: 2, use: "with" },
  { from: 2, to: 3, use: "with" },
  { from: 1, to: 3, use: "without" },
  { from: 3, to: 4, use: "all" },
] as const;
/** Reads over each junction that every transcript uses. */
const READS = 96;
/** The row the coverage stands on, and its height where all transcripts are read. */
const BASE = 54;
const HEIGHT = 28;
const SECONDS_PER_SHIFT = 26;
/** The middle row of each transcript of the gene model: with the exon, and without it. */
const MODELS = [63, 74];
const RAMP = ".:-=+*#";

export const sashimi = piece({ name: "sashimi", cols: COLUMNS, rows: ROWS, fps: FPS }, (time, surface) => {
  /** The share of the transcripts that include the skipped exon. */
  const included = oscillate(time, SECONDS_PER_SHIFT, 0.3, 0.8);
  /** The height of the coverage in rows at a column of an exon. */
  const coverage = (exon: number, column: number) => {
    const ripple = Math.sin(column * 0.37 - time * 0.9 + exon * 2.1) + 0.6 * Math.sin(column * 0.71 + time * 0.6 + exon);
    return HEIGHT * (exon === SKIPPED ? included : 1) * (0.93 + 0.045 * ripple);
  };
  const top = (exon: number, column: number) => BASE - Math.ceil(coverage(exon, column)) + 1;

  surface.write(0, BASE + 1, "-".repeat(COLUMNS));
  EXONS.forEach(([start, end], exon) => {
    for (let column = start; column < end; column++) {
      const height = coverage(exon, column);
      for (let step = 0; step < height; step++) {
        const tone = Math.min(1, height - step) * (0.45 + (0.55 * step) / height);
        surface.set(column, BASE - step, RAMP.charAt(Math.ceil(tone * RAMP.length) - 1));
      }
    }
  });

  for (const { from, to, use } of JUNCTIONS) {
    const share = use === "all" ? 1 : use === "with" ? included : 1 - included;
    const character = share > 0.7 ? "@" : share > 0.45 ? "O" : "o";
    // it starts and ends right above the coverage, on the last and the first column of the exons it joins
    const [left, right] = [EXONS[from]![1] - 1, EXONS[to]![0]];
    const [start, end] = [top(from, left) - 1, top(to, right) - 1];
    const rise = use === "without" ? 21 : use === "with" ? 7 : 13;
    const rowAt = (column: number) => {
      const way = (column - left) / (right - left);
      return Math.round(lerp(start, end, way) - rise * (1 - (2 * way - 1) ** 2) ** 0.6);
    };
    for (let column = left; column <= right; column++) {
      // as many rows as it climbs from the column before, so it has no gaps
      const [row, before] = [rowAt(column), rowAt(Math.max(left, column - 1))];
      for (let line = Math.min(row, before); line <= Math.max(row, before); line++) surface.set(column, line, character);
    }
    const middle = Math.floor((left + right) / 2);
    surface.write(middle - 2, rowAt(middle), ` ${Math.round(READS * share)} `);
  }

  MODELS.forEach((row, model) => {
    const exons = EXONS.filter((_, exon) => model === 0 || exon !== SKIPPED);
    const first = exons[0]![0];
    const last = exons.at(-1)![1];
    for (let column = first; column < last; column++) surface.set(column, row, (column - first) % 4 === 2 ? ">" : "-");
    for (const [start, end] of exons) {
      const edge = `+${"-".repeat(end - start - 2)}+`;
      const inside = `|${"#".repeat(end - start - 2)}|`;
      surface.write(start, row - 2, [edge, inside, inside, inside, edge].join("\n"));
    }
  });
});
