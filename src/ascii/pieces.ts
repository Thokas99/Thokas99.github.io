/** Every ASCII animation, by the name Art.astro and the player look it up with. */
import { embedding } from "./embedding.ts";
import { helix } from "./helix.ts";
import { network } from "./network.ts";
import { pileup } from "./pileup.ts";

export const PIECES = { helix, embedding, pileup, network } as const;
