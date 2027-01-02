/** Draws the panorama across the window, and plays it while it is on screen and motion is on. */
import { createPanorama, WIDTH } from "../art/panorama.ts";

/** Milliseconds per frame; fewer frames on phones, to spare the battery. */
const FRAME = 1000 / (matchMedia("(max-width: 48rem)").matches ? 15 : 24);

export async function initPanorama(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>("[data-panorama]");
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return;
  const { dataset } = document.documentElement;
  await document.fonts.load('10px "JetBrains Mono"').catch(() => {});
  // building takes a moment on slow phones: let waiting taps through first
  await new Promise((done) => setTimeout(done));
  const panorama = createPanorama();
  const background = document.createElement("canvas");
  let pointer: [number, number] | undefined;
  let [time, last, request, isVisible] = [0, 0, 0, false];
  let [scaleX, scaleY, offset] = [1, 1, 0];

  const draw = () => {
    const inSight = canvas.width / scaleX;
    // a narrow window shows part of the landscape, and slowly travels along it
    offset = (WIDTH - inSight) * (0.5 - 0.5 * Math.cos(time / 14 + 0.84));
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.translate(-offset * scaleX, 0);
    context.drawImage(background, 0, 0);
    panorama.drawMoving(context, scaleX, scaleY, time, offset, offset + inSight);
  };
  const resize = () => {
    if (!canvas.clientWidth || !canvas.clientHeight) return; // hidden, as in print
    const density = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    scaleY = canvas.height;
    scaleX = Math.max(scaleY, canvas.width / WIDTH);
    background.width = Math.ceil(WIDTH * scaleX);
    background.height = canvas.height;
    panorama.drawStill(background.getContext("2d")!, scaleX, scaleY);
    draw();
  };
  const play = (now: number) => {
    request = requestAnimationFrame(play);
    if (now - last < FRAME - 2) return;
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    time += seconds;
    panorama.update(time, seconds, pointer);
    draw();
  };
  const toggle = () => {
    cancelAnimationFrame(request);
    if (isVisible && dataset.motion === "playing") request = requestAnimationFrame(play);
  };

  canvas.addEventListener("pointermove", ({ offsetX, offsetY }) => {
    pointer = [offset + (offsetX / canvas.clientWidth) * (canvas.width / scaleX), offsetY / canvas.clientHeight];
  });
  canvas.addEventListener("pointerleave", () => (pointer = undefined));
  new ResizeObserver(resize).observe(canvas);
  // moving to a sharper screen changes no sizes, so the observer misses it
  const watchDensity = () =>
    matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener("change", () => (resize(), watchDensity()), { once: true });
  watchDensity();
  new IntersectionObserver(([entry]) => {
    isVisible = entry!.isIntersecting;
    toggle();
  }).observe(canvas);
  new MutationObserver(toggle).observe(document.documentElement, { attributeFilter: ["data-motion"] });
}
