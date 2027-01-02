/** The motion button. Its state is set before first paint in Base.astro. */
export function initControls(): void {
  const { dataset } = document.documentElement;
  const button = document.querySelector<HTMLButtonElement>("[data-motion-toggle]");
  const show = () => button?.setAttribute("aria-pressed", String(dataset.motion === "paused"));
  show();
  button?.addEventListener("click", () => {
    dataset.motion = dataset.motion === "paused" ? "playing" : "paused";
    try {
      localStorage.setItem("motion", dataset.motion);
    } catch {
      // storage can be blocked; the choice then lasts for this page only
    }
    show();
  });
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", ({ matches }) => {
    try {
      if (localStorage.getItem("motion")) return;
    } catch {
      // blocked storage holds no choice
    }
    dataset.motion = matches ? "paused" : "playing";
    show();
  });
}
