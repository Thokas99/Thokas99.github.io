import assert from "node:assert/strict";
import { test } from "node:test";

import { createPanorama, position } from "./panorama.ts";

test("the pointer sends only the cells near it to their other place, and they come back", () => {
  const { cells, update } = createPanorama();
  const places = () => cells.map((cell) => position(cell, 0));
  const before = places();
  const pointer = [0.4, 0.5] as const;
  const isNear = before.map(([x, y]) => Math.hypot(x - pointer[0], y - pointer[1]) < 0.13);
  assert.ok(isNear.filter(Boolean).length > 20);
  update(0, 0.04, pointer);
  for (let i = 0; i < 50; i++) update(0, 0.04);
  for (const [i, [x, y]] of places().entries()) {
    assert.equal(Math.hypot(x - before[i]![0], y - before[i]![1]) > 0.01, isNear[i]);
  }
  for (let i = 0; i < 100; i++) update(0, 0.04);
  assert.deepEqual(places(), before);
});

test("the landscape is the same every time, and no cell leaves it", () => {
  const [a, b] = [createPanorama().cells, createPanorama().cells];
  assert.deepEqual(a, b);
  for (const time of [0, 9, 31]) {
    for (const [x, y] of a.map((cell) => position(cell, time))) assert.ok(x > -0.05 && x < 2.6 && y > 0 && y < 1);
  }
});
