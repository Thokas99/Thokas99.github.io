/** Plays the ASCII portrait while it is on screen and motion is on. */
import { mount } from "ascii.rest";
import { snapshot } from "ascii.rest/kit";

import { createHero } from "../ascii/hero.ts";

export function initHero(): void {
  const element = document.querySelector<HTMLElement>("[data-hero]");
  if (!element) return;
  const { dataset } = document.documentElement;
  let stop: (() => void) | undefined;
  const update = () => {
    stop?.();
    stop = undefined;
    const hero = createHero(dataset.theme === "light");
    if (dataset.motion === "paused") element.textContent = snapshot(hero, 0).text;
    // motion: the reduced motion setting is already weighed in data-motion
    else stop = mount(element, hero, { motion: true });
  };
  update();
  new MutationObserver(update).observe(document.documentElement, { attributeFilter: ["data-theme", "data-motion"] });
}
