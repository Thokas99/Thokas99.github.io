/** Every ASCII animation, by the name Art.astro and the player look it up with. */
import { embedding } from "./embedding.ts";
import { heatmap } from "./heatmap.ts";
import { helix } from "./helix.ts";
import { network } from "./network.ts";
import { pileup } from "./pileup.ts";
import { protein } from "./protein.ts";
import { sashimi } from "./sashimi.ts";
import { velocity } from "./velocity.ts";

export const PIECES = { helix, embedding, pileup, network, heatmap, velocity, protein, sashimi } as const;
