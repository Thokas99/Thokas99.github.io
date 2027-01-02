import assert from "node:assert/strict";
import { test } from "node:test";

import { snapshot } from "ascii.rest/kit";

import { COLUMNS, ROWS } from "./grid.ts";
import { PIECES } from "./pieces.ts";

const CELLS = COLUMNS * ROWS;

for (const [name, piece] of Object.entries(PIECES)) {
  const draw = (time: number) => snapshot(piece, time).text;
  /** The frame as one string with every cell in it, to compare two frames cell by cell. */
  const cells = (time: number) => draw(time).split("\n").map((line) => line.padEnd(COLUMNS)).join("");

  test(`${name} fills the grid, moves, and stays calm`, () => {
    for (const time of [0, 3.1, 9.7]) {
      const frame = draw(time);
      assert.equal(frame, draw(time), `same frame at ${time}`);
      const lines = frame.split("\n");
      assert.equal(lines.length, ROWS);
      assert.ok(lines.every((line) => line.length <= COLUMNS), `width at ${time}`);
      const inked = frame.replace(/\s/g, "").length;
      assert.ok(inked >= CELLS * 0.08, `${inked} inked cells at ${time}`);
    }
    assert.notEqual(draw(0), draw(3.1));
    const [before, after] = [cells(3), cells(3 + 1 / 12)];
    const changed = [...before].filter((cell, index) => cell !== after[index]).length;
    assert.ok(changed < CELLS * 0.35, `${changed} cells change in one frame`);
  });
}
