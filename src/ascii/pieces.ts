/** The ASCII animation of each inner page, by the name Art.astro and the player look it up with. */
import { lost } from "./macrophage.ts";
import { network } from "./network.ts";
import { sashimi } from "./sashimi.ts";
import { velocity } from "./velocity.ts";

export const PIECES = { velocity, sashimi, network, lost } as const;
