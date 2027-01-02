/** The motion and theme buttons. Their state is set before first paint in Base.astro. */
const root = document.documentElement;

function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage can be blocked; the choice then lasts for this page only
  }
}

export function initControls(): void {
  const motion = document.querySelector<HTMLButtonElement>("[data-motion-toggle]")!;
  const theme = document.querySelector<HTMLButtonElement>("[data-theme-toggle]")!;
  const showMotion = () => motion.setAttribute("aria-pressed", String(root.dataset.motion === "paused"));
  showMotion();
  motion.addEventListener("click", () => {
    root.dataset.motion = root.dataset.motion === "paused" ? "playing" : "paused";
    store("motion", root.dataset.motion);
    showMotion();
    document.dispatchEvent(new Event("motionchange"));
  });
  theme.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    store("appearance", root.dataset.theme);
  });
}
