/** Density curves one behind the other, and a trend fitted to noisy observations. Simulated, not data. */
import { type Figure, type Grid, noise, plot, type Pointer } from "./grid.ts";

/** One density: where it peaks and how wide and high it is, as shares of the plot, and how far back it stands. */
const DENSITIES: readonly (readonly [middle: number, width: number, height: number, depth: number])[] = [
  [0.86, 0.05, 0.1, 1],
  [0.74, 0.05, 0.18, 0.86],
  [0.62, 0.045, 0.27, 0.72],
  [0.5, 0.05, 0.42, 0.6],
  [0.4, 0.048, 0.52, 0.48],
  [0.235, 0.042, 0.72, 0.36],
  [0.3, 0.055, 0.5, 0.24],
  [0.17, 0.06, 0.36, 0.14],
  [0.41, 0.075, 0.38, 0],
];
const OBSERVATIONS = 90;
const DEGREE = 3;
/** Seconds between two new observations. */
const PAUSE = 0.18;
const SPREAD = 0.05;

/** What the observations scatter around: a rise that levels off. */
const truth = (x: number) => 0.05 + 0.86 / (1 + Math.exp(-7.5 * (x - 0.46))) - 0.1 * Math.max(0, x - 0.8);

type Observation = readonly [x: number, y: number];

/** The least-squares polynomial through the observations, as its coefficients from the constant up. */
export const fit = (observations: readonly Observation[], degree = DEGREE): number[] => {
  const size = degree + 1;
  const sum = (term: (x: number, y: number) => number) => observations.reduce((total, [x, y]) => total + term(x, y), 0);
  const matrix = Array.from({ length: size }, (_, row) => [
    ...Array.from({ length: size }, (_, column) => sum((x) => x ** (row + column))),
    sum((x, y) => y * x ** row),
  ]);
  for (let pivot = 0; pivot < size; pivot++) {
    const best = matrix.slice(pivot).reduce((top, row, at) => (Math.abs(row[pivot]!) > Math.abs(matrix[top]![pivot]!) ? pivot + at : top), pivot);
    [matrix[pivot], matrix[best]] = [matrix[best]!, matrix[pivot]!];
    for (let row = 0; row < size; row++) {
      if (row === pivot) continue;
      const factor = matrix[row]![pivot]! / matrix[pivot]![pivot]!;
      for (let column = pivot; column <= size; column++) matrix[row]![column]! -= factor * matrix[pivot]![column]!;
    }
  }
  return matrix.map((row, at) => row[size]! / row[at]!);
};
export const predict = (coefficients: readonly number[], x: number): number => coefficients.reduceRight((total, value) => total * x + value, 0);

export const createStatistics = (random: () => number = Math.random): Figure => {
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const observe = (x: number): Observation => [x, truth(x) + normal() * SPREAD];
  // spread evenly, in a shuffled order, so the newest never come from one side only
  const places = Array.from({ length: OBSERVATIONS }, (_, index) => ((index * 37) % OBSERVATIONS) / OBSERVATIONS);
  const observations = places.map(observe);
  let trend = fit(observations);
  let [time, since, next] = [0, 0, 0];
  let before: Pointer | undefined;

  const add = (observation: Observation) => {
    observations[next] = observation;
    next = (next + 1) % OBSERVATIONS;
  };
  return {
    update(seconds, pointer) {
      time += seconds;
      since += seconds;
      if (pointer && pointer !== before) add([pointer[0], 1 - pointer[1]]);
      else if (since > PAUSE) {
        add(observe(places[next]!));
        since = 0;
      }
      before = pointer;
      const target = fit(observations);
      trend = trend.map((value, at) => value + (target[at]! - value) * (1 - Math.exp(-6 * seconds)));
    },
    draw(grid: Grid) {
      const { columns, rows, put } = grid;
      const floor = rows - 2;
      // the plot's floor goes back to the upper right
      const [back, aside] = [Math.round(rows * 0.3), Math.round(Math.min(columns * 0.06, rows * 0.5))];
      for (let line = 0; line <= 5; line++) {
        const row = floor - Math.round((back * line) / 5);
        for (let column = Math.round((aside * line) / 5); column < columns; column += 3) put(column, row, ".", "faint");
      }
      for (const [index, [middle, width, height, depth]] of DENSITIES.entries()) {
        const base = Math.round(floor - back * depth);
        const shift = 0.012 * Math.sin(time * 0.35 + index * 1.9);
        const tall = height * (1 + 0.07 * Math.sin(time * 0.5 + index * 2.7)) * rows;
        const left = Math.round(aside * depth);
        const at = (column: number) => {
          const x = column / columns - middle - shift;
          // a steeper rise than fall, as counts often have
          const spread = x < 0 ? width : width * 1.45;
          return base - tall * Math.exp(-(x ** 2) / (2 * spread ** 2));
        };
        for (let column = left; column < columns; column++) {
          const top = at(column);
          if (base - top < 0.7) {
            put(column, base, "_", "faint");
            continue;
          }
          for (let row = Math.floor(top); row <= base; row++) {
            const way = (row - top) / (base - top + 1);
            const isInked = noise(column, row + index * 31) > 0.3 + 0.5 * way;
            put(column, row, isInked ? (way < 0.35 ? ":" : ".") : " ", "blue");
          }
        }
        // the outline stops where the curve has come down to its base
        const inked = Array.from({ length: columns - left }, (_, step) => left + step).filter((column) => base - at(column) >= 0.7);
        plot(grid, inked[0] ?? 0, (inked.at(-1) ?? -1) + 1, at, depth > 0.65 ? "blue" : "sky");
      }
      for (let row = 0; row <= floor; row++) put(0, row, (floor - row) % 8 === 0 ? "+" : "|", "axis");
      for (let column = 0; column < columns; column++) put(column, floor + 1, column % 16 === 0 ? "+" : "-", "axis");

      const rowOf = (y: number) => (1 - y) * floor;
      for (const [x, y] of observations) {
        const row = Math.round(rowOf(y));
        if (row >= 0 && row < floor) put(Math.round(2 + x * (columns - 3)), row, "o", "copper");
      }
      const line = (column: number) => rowOf(predict(trend, (column - 2) / (columns - 3)));
      for (let column = 2; column < columns; column++) {
        const [row, after] = [Math.floor(line(column)), Math.floor(line(column + 1))];
        for (let y = Math.min(row, after); y <= Math.max(row, after); y++) if (y >= 0 && y < floor) put(column, y, "#", "copper");
      }
    },
  };
};
