/** Plays the ASCII scene across its band, while it is on screen and motion is on. */
import { mount, type Frame } from "ascii.rest";
import { MAX } from "ascii.rest/kit";

import { createScene, splitByInk, type Scene } from "../ascii/cells.ts";

const isPaused = () => document.documentElement.dataset.motion === "paused";

export function initCells(): void {
  const band = document.querySelector<HTMLElement>("[data-cells]");
  if (!band) return;
  const layers = [...band.querySelectorAll("pre")];
  const first = layers[0];
  if (!first) return;

  let scene: Scene | undefined;
  let columns = 0, rows = 0, cellWidth = 0, cellHeight = 0;
  let stop: (() => void) | undefined;

  const halt = () => { stop?.(); stop = undefined; };
  const play = () => {
    if (!scene || stop) return;
    const color = new Uint8Array(columns * rows);
    const draw = scene.piece.default();
    // mount() writes the returned text into the first layer; the others are written here
    const frame: Frame = (time) => {
      const texts = splitByInk(draw(time, { color }), color);
      for (let i = 1; i < layers.length; i++) layers[i]!.textContent = texts[i]!;
      return texts[0]!;
    };
    if (isPaused()) { first.textContent = frame(0); return; }
    const { palette: _palette, ...meta } = scene.piece.meta;
    // motion: the reduced motion setting is already weighed in data-motion
    stop = mount(first, { meta, default: () => frame }, { motion: true });
  };
  const rebuild = () => {
    const probe = document.createElement("span");
    probe.textContent = "0".repeat(20);
    first.append(probe);
    cellWidth = probe.getBoundingClientRect().width / 20;
    probe.remove();
    cellHeight = parseFloat(getComputedStyle(first).lineHeight);
    const nextColumns = Math.min(MAX.cols, Math.ceil(band.clientWidth / cellWidth));
    const nextRows = Math.min(MAX.rows, Math.floor(band.clientHeight / cellHeight));
    // also false for NaN, while the band is hidden
    if (!(nextColumns >= 20 && nextRows >= 6) || (nextColumns === columns && nextRows === rows)) return;
    halt();
    columns = nextColumns;
    rows = nextRows;
    scene = createScene({ columns, rows, hasTumour: band.dataset.cells === "tumour" });
    play();
  };

  // characters can be measured once the font is in
  void document.fonts.ready.then(() => {
    rebuild();
    new ResizeObserver(rebuild).observe(band);
  });
  document.addEventListener("motionchange", () => { halt(); play(); });

  if (matchMedia("(hover: hover)").matches) {
    band.addEventListener("pointermove", (event) => {
      const box = first.getBoundingClientRect();
      scene?.point({ column: (event.clientX - box.left) / cellWidth, row: (event.clientY - box.top) / cellHeight });
    });
    band.addEventListener("pointerleave", () => scene?.point(null));
  }
}
