/** The home page's animation: an ASCII portrait whose back dissolves into drifting bases. Decoration, not data. */
import { hash, piece } from "ascii.rest/kit";

import { PORTRAIT } from "./portrait.ts";

const RAMP = " .:-=+*#%@";
export const COLUMNS = 290;
export const ROWS = PORTRAIT.length;
/** Where the head starts to dissolve, and over how many columns. */
const DISSOLVE_FROM = 66;
const DISSOLVE_OVER = 58;

/** @param isLight - On a light page dense characters are dark, so the tones are reversed. */
export const createHero = (isLight: boolean) =>
  piece({ name: "portrait", cols: COLUMNS, rows: ROWS, fps: 12 }, (time, surface) => {
    for (const [row, line] of PORTRAIT.entries()) {
      const edge = line.trimEnd().length;
      for (let column = 0; column < COLUMNS; column++) {
        const gone = (column - DISSOLVE_FROM) / DISSOLVE_OVER;
        const tone = line[column] ?? " ";
        if (tone !== " " && hash(column, row, 1) > gone * 0.9) {
          surface.set(column, row, RAMP.charAt(isLight ? 9 - Number(tone) : Number(tone)));
          continue;
        }
        if (gone <= 0) continue;
        // each row drifts at its own pace, as strands that thin out with distance
        const travelled = column - Math.floor(time * (3 + hash(row, 2) * 7));
        const strand = hash(Math.floor(travelled / 9), row, 3);
        const distance = Math.max(0, column - edge) / (COLUMNS - edge);
        if (strand < 0.5 * (1 - distance) ** 2 && hash(travelled, row, 4) > distance * 0.8) {
          surface.set(column, row, "ACGT".charAt(Math.floor(hash(travelled, row, 5) * 4)));
        }
      }
    }
  });
