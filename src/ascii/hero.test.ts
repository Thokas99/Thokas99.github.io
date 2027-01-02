import assert from "node:assert/strict";
import { test } from "node:test";

import { snapshot } from "ascii.rest/kit";

import { createHero, ROWS } from "./hero.ts";

test("the face stays still while the bases drift", () => {
  const [first, later] = [0, 7].map((time) => snapshot(createHero(false), time).text.split("\n"));
  const face = (lines: string[]) => lines.map((line) => line.padEnd(66).slice(0, 66));
  assert.equal(first!.length, ROWS);
  assert.deepEqual(face(first!), face(later!));
  assert.notDeepEqual(first, later);
});
