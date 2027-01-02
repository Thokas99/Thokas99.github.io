/** Draws the page's figure as a grid of characters, and plays it while it is in sight and motion is on. */
import { FIGURES } from "../figures/figures.ts";
import { CHARACTERS, type Colour, COLOURS, type Grid, type Pixels, type Pointer } from "../figures/grid.ts";

/** Milliseconds per frame; fewer frames on phones, to spare the battery. */
const FRAME = 1000 / (matchMedia("(max-width: 48rem)").matches ? 12 : 15);

const readPixels = async (source: string): Promise<Pixels> => {
  const image = new Image();
  image.src = source;
  await image.decode();
  const pen = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
  pen.drawImage(image, 0, 0);
  return pen.getImageData(0, 0, image.width, image.height);
};

export async function initFigure(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>("[data-figure]");
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return;
  const { dataset } = document.documentElement;
  await document.fonts.load('10px "JetBrains Mono"').catch(() => {});

  const figure = FIGURES[canvas.dataset.figure as keyof typeof FIGURES](await readPixels(canvas.dataset.source!));
  const names = Object.keys(COLOURS) as Colour[];
  const glyphs = document.createElement("canvas");
  let [wide, high] = [0, 0];
  /** What each cell shows and is to show next: 0 if empty, or 1 and up for a character in a colour. */
  let [shown, wanted] = [new Uint16Array(), new Uint16Array()];
  const grid: Grid = {
    columns: 0,
    rows: 0,
    put(column, row, character, colour) {
      const line = Math.floor(row);
      if (column < 0 || column >= grid.columns || line < 0 || line >= grid.rows) return;
      wanted[line * grid.columns + column] = character === " " ? 0 : 1 + names.indexOf(colour) * CHARACTERS.length + CHARACTERS.indexOf(character);
    },
  };
  let pointer: Pointer | undefined;
  let [last, request, isInSight] = [0, 0, true];

  /** Every character in every colour, drawn once: copying them is much faster than writing them. */
  const drawGlyphs = () => {
    glyphs.width = CHARACTERS.length * wide;
    glyphs.height = names.length * high;
    const pen = glyphs.getContext("2d")!;
    pen.font = `600 ${high}px "JetBrains Mono", ui-monospace, monospace`;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    names.forEach((name, row) => {
      pen.fillStyle = COLOURS[name];
      [...CHARACTERS].forEach((character, column) => pen.fillText(character, (column + 0.5) * wide, (row + 0.55) * high));
    });
  };
  const draw = () => {
    wanted.fill(0);
    figure.draw(grid);
    // only what changed is drawn again
    for (let cell = 0; cell < wanted.length; cell++) {
      const glyph = wanted[cell]!;
      if (glyph === shown[cell]) continue;
      const [x, y] = [(cell % grid.columns) * wide, Math.floor(cell / grid.columns) * high];
      context.clearRect(x, y, wide, high);
      const from = glyph - 1;
      if (glyph) context.drawImage(glyphs, (from % CHARACTERS.length) * wide, Math.floor(from / CHARACTERS.length) * high, wide, high, x, y, wide, high);
    }
    [shown, wanted] = [wanted, shown];
  };
  const resize = () => {
    if (!canvas.clientWidth || !canvas.clientHeight) return; // hidden, as in print
    const density = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    high = Math.round((innerWidth < 768 ? 5 : 7) * density);
    wide = Math.round(high * 0.6);
    grid.columns = Math.ceil(canvas.width / wide);
    grid.rows = Math.floor(canvas.height / high);
    [shown, wanted] = [new Uint16Array(grid.columns * grid.rows), new Uint16Array(grid.columns * grid.rows)];
    drawGlyphs();
    draw();
  };
  const play = (now: number) => {
    request = requestAnimationFrame(play);
    if (now - last < FRAME - 2) return;
    figure.update(Math.min(0.1, (now - last) / 1000), pointer);
    last = now;
    draw();
  };
  const toggle = () => {
    cancelAnimationFrame(request);
    if (dataset.motion === "playing" && isInSight) request = requestAnimationFrame(play);
  };
  const follow = ({ clientX, clientY }: PointerEvent) => {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    pointer = [(clientX - left) / width, (clientY - top) / height];
  };
  canvas.addEventListener("pointermove", follow);
  canvas.addEventListener("pointerdown", follow);

  new ResizeObserver(resize).observe(canvas);
  // moving to a sharper screen changes no sizes, so the observer misses it
  const watchDensity = () =>
    matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener("change", () => (resize(), watchDensity()), { once: true });
  watchDensity();
  new IntersectionObserver((entries) => {
    isInSight = entries.at(-1)!.isIntersecting;
    toggle();
  }).observe(canvas);
  new MutationObserver(toggle).observe(document.documentElement, { attributeFilter: ["data-motion"] });
}
