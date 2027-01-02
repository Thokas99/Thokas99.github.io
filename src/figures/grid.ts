/** What every figure is drawn on: a grid of characters. */
export const CHARACTERS = ".:'-_=+*ox#%@|/\\01";
export const COLOURS = {
  ink: "#e6edf3",
  axis: "#6d7c89",
  faint: "#33415a",
  blue: "#5468b8",
  sky: "#a9b8ff",
  mint: "#56c2a3",
  violet: "#a58bf0",
  copper: "#e87948",
  cream: "#e9dcc3",
} as const;
export type Colour = keyof typeof COLOURS;

export interface Grid {
  columns: number;
  rows: number;
  /** Puts a character in a cell, over what was there. A space empties it. */
  put: (column: number, row: number, character: string, colour: Colour) => void;
}

/** Where the pointer is on a figure, from 0 to 1 both ways. */
export type Pointer = readonly [x: number, y: number];

export interface Figure {
  /** Moves the figure on. */
  update: (seconds: number, pointer?: Pointer) => void;
  draw: (grid: Grid) => void;
}

/** A fixed random number from 0 to 1 for each place. */
export const noise = (x: number, y: number): number => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** A curve as characters: `heightAt` gives its row, with a fraction, for each column. */
export const plot = (grid: Grid, from: number, to: number, heightAt: (column: number) => number, colour: Colour): void => {
  for (let column = from; column < to; column++) {
    const [row, next] = [heightAt(column), heightAt(column + 1)];
    const climb = row - next;
    if (Math.abs(climb) < 0.55) {
      grid.put(column, Math.floor(row), "'-_".charAt(Math.floor((row - Math.floor(row)) * 3)), colour);
      continue;
    }
    const [top, bottom] = [Math.floor(Math.min(row, next)), Math.floor(Math.max(row, next))];
    for (let line = top; line <= Math.max(top, bottom - 1); line++) grid.put(column, line, Math.abs(climb) > 2.5 ? "|" : climb > 0 ? "/" : "\\", colour);
  }
};
