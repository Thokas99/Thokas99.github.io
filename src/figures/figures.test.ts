import assert from "node:assert/strict";
import { test } from "node:test";

import { FIGURES } from "./figures.ts";
import { CHARACTERS, type Figure } from "./grid.ts";

const [columns, rows] = [160, 40];
/** Stripes of light on black. */
const pixels = { width: 320, height: 80, data: new Uint8ClampedArray(320 * 80 * 4).map((_, at) => (at % 40 < 20 ? 200 : 0)) };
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
    const figure = create(pixels);
    const before = frame(figure);
    assert.ok(before.replaceAll(" ", "").length > columns * rows * 0.08);
    for (let step = 0; step < 24; step++) figure.update(1 / 24);
    assert.notEqual(frame(figure), before);
  });
}
