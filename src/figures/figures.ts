/** The figures, by the name Figure.astro and the player look them up with. */
import type { Figure } from "./grid.ts";
import { createLineage } from "./lineage.ts";
import { createStatistics } from "./statistics.ts";

export const FIGURES = { statistics: createStatistics, lineage: createLineage } satisfies Record<string, () => Figure>;
