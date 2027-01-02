/** Plays each ASCII animation while it is on screen and motion is on. */
import { mount } from "ascii.rest";
import { snapshot } from "ascii.rest/kit";

import { PIECES } from "../ascii/pieces.ts";

export function initArt(): void {
  const { dataset } = document.documentElement;
  for (const element of document.querySelectorAll<HTMLElement>("[data-art]")) {
    const piece = PIECES[element.dataset.art as keyof typeof PIECES];
    let stop: (() => void) | undefined;
    const update = () => {
      stop?.();
      stop = undefined;
      if (dataset.motion === "paused") element.textContent = snapshot(piece, 0).text;
      // motion: the reduced motion setting is already weighed in data-motion
      else stop = mount(element, piece, { motion: true });
    };
    update();
    // the characters light up around the pointer, see .art in site.css
    addEventListener("pointermove", ({ clientX, clientY }) => {
      const { left, top } = element.getBoundingClientRect();
      element.style.setProperty("--x", `${clientX - left}px`);
      element.style.setProperty("--y", `${clientY - top}px`);
    });
    new MutationObserver(update).observe(document.documentElement, { attributeFilter: ["data-motion"] });
  }
}
