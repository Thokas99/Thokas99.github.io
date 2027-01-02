/** The figures, by the name Figure.astro and the player look them up with. */
import { createPicture } from "./picture.ts";

export const FIGURES = {
  /** Home: a tissue comes apart into cells, the cells settle in clusters, and the clusters become a network. */
  tissue: createPicture({
    focus: 0.45,
    sway: [0.6, 2.2],
    edge: 0.35,
    travellers: {
      count: 90,
      from: 0.36,
      isSpread: true,
      to: [[0.6, 0.2, "cyan"], [0.73, 0.26, "orchid"], [0.5, 0.68, "violet"], [0.65, 0.72, "cyan"], [0.77, 0.58, "lilac"]],
    },
  }),
  /** Research: a clustered heatmap comes apart, and its squares make a cell. */
  heatmap: createPicture({
    focus: 0.95,
    sway: [0, 1.5],
    edge: 0.45,
    turn: { x: 0.862, y: 0.507, radius: 0.119, speed: 0.05 },
    travellers: { count: 70, from: 0.4, isSpread: true, to: [[0.77, 0.3, "copper"], [0.77, 0.5, "cream"], [0.77, 0.7, "copper"]] },
  }),
  /** Software: a cell that is also Rust's gear turns, and sends blocks down the lanes. */
  rust: createPicture({
    focus: 0.12,
    sway: [0, 0],
    edge: 0.5,
    turn: { x: 0.292, y: 0.506, radius: 0.182, speed: 0.12, breaksAt: 0.37 },
    travellers: {
      count: 24,
      from: 0.45,
      isSpread: false,
      to: [[1, 0.345, "copper"], [1, 0.4, "cream"], [1, 0.452, "cream"], [1, 0.508, "copper"], [1, 0.58, "cream"], [1, 0.655, "copper"], [1, 0.712, "cream"]],
    },
  }),
};
