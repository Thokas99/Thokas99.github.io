/** What every figure is drawn on: a grid of characters. */
export const CHARACTERS = ".:-=+*#%@";
export const COLOURS = {
  violet: "#9272e0",
  lilac: "#ae8ce2",
  indigo: "#6f5ddf",
  azure: "#3293df",
  sky: "#61ace1",
  cyan: "#35cce5",
  royal: "#4945dc",
  orchid: "#cea5eb",
  cobalt: "#1d6ad5",
  ultramarine: "#1c35ce",
  ice: "#7fd6ed",
  pearl: "#ead3ee",
  coral: "#d87d70",
  plum: "#855069",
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

/** A picture a figure is made from, four bytes to a pixel. */
export type Pixels = Pick<ImageData, "width" | "height" | "data">;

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
