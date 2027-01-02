import { clamp } from "ascii.rest/kit";

/** A point on a smooth curve through all the points (Catmull-Rom), `part` of the way from one to the next. */
export const curve = <Point extends readonly number[]>(points: readonly Point[], index: number, part: number): Point => {
  const at = (step: number) => points[clamp(index + step, 0, points.length - 1)]!;
  const [before, from, to, after] = [at(-1), at(0), at(1), at(2)];
  return from.map((b, axis) => {
    const [a, c, d] = [before[axis]!, to[axis]!, after[axis]!];
    return b + 0.5 * part * (c - a + part * (2 * a - 5 * b + 4 * c - d + part * (3 * (b - c) + d - a)));
  }) as unknown as Point;
};
