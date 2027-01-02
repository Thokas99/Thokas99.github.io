import assert from "node:assert/strict";
import { test } from "node:test";

import { createScene, splitByInk } from "./cells.ts";

for (const [columns, rows] of [[320, 24], [100, 24], [24, 6]] as const) {
  test(`five minutes on ${columns}x${rows}: cells stay inside, tumour cells die and regrow`, () => {
    const scene = createScene({ columns, rows, hasTumour: true });
    let deaths = 0, regrown = 0;
    let before = scene.tumour.map((cell) => cell.growth);
    for (let i = 0; i < 300 * 30; i++) {
      scene.step(1 / 30);
      for (const { x, y } of scene.tcells) assert.ok(x >= 0 && x <= columns && y >= 0 && y <= rows * 2, `${x},${y}`);
      const now = scene.tumour.map((cell) => cell.growth);
      now.forEach((growth, k) => {
        if (growth === 0 && before[k]! > 0) deaths++;
        if (growth === 1 && before[k]! < 1) regrown++;
      });
      before = now;
    }
    assert.ok(deaths > 3 && regrown > 3, `${deaths} deaths, ${regrown} regrown`);
  });
}

test("splitting by ink keeps every character in place", () => {
  assert.deepEqual(splitByInk("ab\nc ", [0, 1, 0, 0]).slice(0, 2), ["a \nc ", " b\n  "]);
});
