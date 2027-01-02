import assert from "node:assert/strict";
import { test } from "node:test";

import { FIGURES } from "./figures.ts";
import { CHARACTERS, type Figure } from "./grid.ts";
import { branch, STATES } from "./lineage.ts";
import { createStatistics, fit, predict } from "./statistics.ts";

const [columns, rows] = [160, 40];
const frame = (figure: Figure) => {
  const cells = Array<string>(columns * rows).fill(" ");
  const put = (column: number, row: number, character: string) => {
    assert.ok(character === " " || CHARACTERS.includes(character), `"${character}" can be drawn`);
    if (column >= 0 && column < columns && row >= 0 && row < rows) cells[Math.floor(row) * columns + column] = character;
  };
  figure.draw({ columns, rows, put });
  return cells.join("");
};

for (const [name, create] of Object.entries(FIGURES)) {
  test(`${name} fills its grid and moves`, () => {
    const figure = create();
    const before = frame(figure);
    assert.ok(before.replaceAll(" ", "").length > columns * rows * 0.08);
    for (let step = 0; step < 24; step++) figure.update(1 / 24);
    assert.notEqual(frame(figure), before);
  });
}

test("the fit finds the polynomial the observations lie on", () => {
  const truth = [0.2, -1, 3, -1.5];
  const found = fit(Array.from({ length: 30 }, (_, at) => [at / 29, predict(truth, at / 29)] as const));
  found.forEach((value, at) => assert.ok(Math.abs(value - truth[at]!) < 1e-6));
});

test("branches start together and end apart, inside the figure", () => {
  const ends = Array.from({ length: STATES }, (_, state) => branch(state, 1));
  assert.ok(Array.from({ length: STATES }, (_, state) => branch(state, 0)).every((y) => y === 0.5));
  assert.ok(ends.every((y) => y > 0.02 && y < 0.98));
  const sorted = ends.toSorted((a, b) => a - b);
  assert.ok(sorted.slice(1).every((y, at) => y - sorted[at]! > 0.04));
});

test("the trend survives a pointer that only moves up and down", () => {
  const figure = createStatistics();
  for (let step = 0; step < 200; step++) figure.update(1 / 24, [0.5, (step % 10) / 10]);
  assert.ok(frame(figure).includes("#"));
});

test("the trend still crosses the plot under a pointer held in one spot", () => {
  const figure = createStatistics();
  for (let step = 0; step < 100; step++) figure.update(1 / 24, [0.07 + (step % 5) / 1000, 0.3 + (step % 7) / 140]);
  const cells = frame(figure);
  const crossed = Array.from({ length: columns }, (_, column) => Array.from({ length: rows }, (_, row) => cells[row * columns + column]));
  assert.ok(crossed.filter((column) => column.includes("#")).length > columns / 2);
});
