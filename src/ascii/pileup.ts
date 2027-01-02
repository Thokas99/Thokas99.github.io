/** Short reads aligned to a reference, as in a genome browser, gliding along the genome. Decoration, not data. */
import { hash, mod, piece, random } from "ascii.rest/kit";

import { COLUMNS, FPS, ROWS } from "./grid.ts";

/** The genome is a ring this long, so the glide never ends. */
const GENOME = COLUMNS * 2;
/** One variant to a window. */
const VARIANTS = [60, 180];
/** The chance that a read carries it. */
const ALLELE = 0.7;
const READ = 34;
const BASES_PER_SECOND = 2;
const REFERENCE_ROW = 2;
/** The rows the coverage profile stands on and the first read lies in. */
const COVERAGE_BASE = 25;
const COVERAGE_HEIGHT = 20;
const READS_TOP = 28;
const LANES = ROWS - READS_TOP;
const BASES = "ACGT";
const RAMP = ".:-=+*#";

/** The base of the reference at a place. */
const reference = (place: number) => (VARIANTS.includes(place) ? "C" : BASES.charAt(Math.floor(hash(place, 3) * 4)));
const rnd = random(5);
/** Every read, in the first lane with room for it. Deep places have more lanes, which makes the hills of coverage. */
const lanes: string[][] = Array.from({ length: LANES }, () => []);
for (let read = 0; read < 3000; read++) {
  const start = rnd.int(0, GENOME - 1);
  const angle = ((start + READ / 2 - VARIANTS[0]!) / GENOME) * 2 * Math.PI;
  const depth = 0.74 + 0.16 * Math.cos(angle * 2) + 0.12 * Math.cos(angle * 5);
  const places = Array.from({ length: READ + 1 }, (_, step) => (start + step) % GENOME);
  const lane = lanes.slice(0, Math.ceil(depth * LANES)).find((taken) => places.every((place) => !taken[place]));
  if (!lane) continue;
  const isForward = rnd.chance(0.5);
  const hasVariant = rnd.chance(ALLELE);
  // as in samtools, reads on the reverse strand are in lower case
  const letter = (base: string) => (isForward ? base : base.toLowerCase());
  places.forEach((place, step) => {
    if (step === READ) lane[place] = " ";
    else if (step === (isForward ? READ - 1 : 0)) lane[place] = isForward ? ">" : "<";
    else if (VARIANTS.includes(place) && hasVariant) lane[place] = letter("T");
    else if (rnd.chance(0.008)) lane[place] = letter(rnd.pick(BASES.replace(reference(place), "")));
    else lane[place] = isForward ? "." : ",";
  });
}
const coverage = Array.from({ length: GENOME }, (_, place) => lanes.filter((lane) => (lane[place] ?? " ") !== " ").length);
/** How many of the reads over each variant show a T. */
const alternates = new Map(
  VARIANTS.map((place) => [place, lanes.filter((lane) => lane[place]?.toUpperCase() === "T").length]),
);
const deepest = Math.max(...coverage);

export const pileup = piece({ name: "pileup", cols: COLUMNS, rows: ROWS, fps: FPS }, (time, surface) => {
  for (let column = 0; column < COLUMNS; column++) {
    const place = mod(column + Math.floor(time * BASES_PER_SECOND), GENOME);
    surface.set(column, 0, place % 10 ? "-" : "+");
    surface.set(column, REFERENCE_ROW, reference(place));
    const height = (coverage[place]! / deepest) * COVERAGE_HEIGHT;
    const alternate = alternates.get(place);
    for (let step = 0; step < height; step++) {
      // bright along the top, fading down; a variant shows its two alleles instead
      const tone = Math.min(1, height - step) * (0.3 + (0.7 * step) / height);
      const shade = RAMP.charAt(Math.ceil(tone * RAMP.length) - 1);
      const character = alternate === undefined ? shade : step < (alternate / deepest) * COVERAGE_HEIGHT ? "T" : "C";
      surface.set(column, COVERAGE_BASE - step, character);
    }
    lanes.forEach((lane, index) => surface.set(column, READS_TOP + index, lane[place] ?? " "));
  }
});
