/** Draws the panorama behind the whole page. Scrolling travels along it, from tissue to code; it plays while motion is on. */
import { macrophage, type Part } from "../ascii/macrophage.ts";
import { createPanorama, WIDTH } from "../art/panorama.ts";

/** Milliseconds per frame; fewer frames on phones, to spare the battery. */
const isPhone = matchMedia("(max-width: 48rem)").matches;
const FRAME = 1000 / (isPhone ? 15 : 24);

/** The macrophage: a row of it against the height of the window, its radius in rows, and where it stands in the window. */
const [UNIT, RADIUS] = isPhone ? [0.0101, 9] : [0.0076, 12];
const [STANDS_X, STANDS_Y] = [0.79, isPhone ? 0.87 : 0.78];
const COLOURS: Record<Part, string> = { skin: "#c49bfa", inside: "#7d67a6", nucleus: "#a583d6", eye: "#e6edf3", pupil: "#0d1117" };
/** Seconds it waves when the page opens. */
const HELLO = 3.5;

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
  /** Where the pointer is, in heights of the window. */
  let pointer: [number, number] | undefined;
  let [arms, look]: [number, [number, number]] = [0, [-0.8, -0.2]];
  let [time, last, request, scale, offset] = [0, 0, 0, 1, 0];

  /** Where the page's scroll puts the left edge of the window in the landscape. */
  const target = () => {
    const inSight = canvas.width / scale;
    const start = canvas.clientWidth > 1024 ? -0.3 * inSight : 0; // wide windows keep their left for the text
    const way = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
    return start + Math.min(1, way) * (WIDTH - inSight - start);
  };

  const drawMacrophage = () => {
    const unit = UNIT * scale;
    const [middleX, middleY] = [STANDS_X * canvas.width, STANDS_Y * canvas.height];
    context.setTransform(1, 0, 0, 1, middleX, middleY);
    context.font = `${unit * 1.05}px "JetBrains Mono", ui-monospace, monospace`;
    const marks: [x: number, y: number, character: string, part: Part][] = [];
    macrophage({ radius: RADIUS, time, look, walked: offset * 5, arms }, (...mark) => marks.push(mark));
    context.fillStyle = COLOURS.pupil; // nothing shines through it
    for (const [x, y] of marks) context.fillRect((x - 0.35) * unit, (y - 0.55) * unit, 0.7 * unit, 1.1 * unit);
    for (const part of Object.keys(COLOURS)) {
      context.fillStyle = COLOURS[part as Part];
      for (const mark of marks) if (mark[3] === part && mark[2] !== " ") context.fillText(mark[2], mark[0] * unit, mark[1] * unit);
    }
  };
  /** It looks at the pointer, and waves when that is near and when the page opens. */
  const react = (seconds: number) => {
    const [dx, dy] = pointer ? [pointer[0] - (STANDS_X * canvas.width) / scale, pointer[1] - STANDS_Y] : [-0.8, -0.2];
    const distance = Math.hypot(dx, dy);
    const reach = Math.max(0.15, distance);
    const ease = 1 - Math.exp(-8 * seconds);
    look = [look[0] + (dx / reach - look[0]) * ease, look[1] + (dy / reach - look[1]) * ease];
    arms += ((time < HELLO || (pointer && distance < 0.26) ? 1 : 0) - arms) * ease;
  };

  const draw = () => {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    const left = Math.round(offset * scale);
    context.drawImage(background, left, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    context.translate(-offset * scale, 0);
    panorama.drawMoving(context, scale, scale, time, Math.max(0, offset), offset + canvas.width / scale);
    drawMacrophage();
  };
  const resize = () => {
    if (!canvas.clientWidth || !canvas.clientHeight) return; // hidden, as in print
    // the whole landscape is kept drawn, four times as wide as the window is high: cap it at 1600 pixels high
    const density = Math.min(isPhone ? 1.5 : 2, devicePixelRatio, 1600 / canvas.clientHeight);
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    scale = canvas.height;
    offset = target();
    background.width = WIDTH * scale;
    background.height = scale;
    panorama.drawStill(background.getContext("2d")!, scale, scale);
    draw();
  };
  const play = (now: number) => {
    request = requestAnimationFrame(play);
    const way = target() - offset;
    const isTravelling = Math.abs(way) > 0.001;
    if (!isTravelling && now - last < FRAME - 2) return;
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    time += seconds;
    offset += way * (1 - Math.exp(-7 * seconds)); // glides after the scroll
    panorama.update(time, seconds, pointer && [offset + pointer[0], pointer[1]]);
    react(seconds);
    draw();
  };
  const toggle = () => {
    cancelAnimationFrame(request);
    if (dataset.motion === "playing") request = requestAnimationFrame(play);
  };

  // the canvas lies behind the page, so the pointer is followed over all of it
  const follow = ({ clientX, clientY }: PointerEvent) => {
    pointer = [clientX / canvas.clientHeight, clientY / canvas.clientHeight];
  };
  addEventListener("pointermove", follow);
  addEventListener("pointerdown", follow);
  document.documentElement.addEventListener("pointerleave", () => (pointer = undefined));
  new ResizeObserver(resize).observe(canvas);
  // moving to a sharper screen changes no sizes, so the observer misses it
  const watchDensity = () =>
    matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener("change", () => (resize(), watchDensity()), { once: true });
  watchDensity();
  toggle();
  new MutationObserver(toggle).observe(document.documentElement, { attributeFilter: ["data-motion"] });
}
