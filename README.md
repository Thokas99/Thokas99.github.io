# thokas99.github.io

Source for my personal website: **https://thokas99.github.io**

A static [Astro](https://astro.build) site, like the
[bixverse site](https://github.com/bixverse/bixverse.github.io), with figures drawn on a
canvas as characters by `src/figures/`, and deployed to GitHub
Pages by `.github/workflows/deploy.yml`.

## Local preview

Needs Node 22.18 or later.

```sh
npm install
npm run dev     # http://localhost:4321
npm run build   # tests, type check and build into dist/
```

## Layout

- `src/pages/` – the pages and their text
- `src/layouts/Base.astro` – head, navigation and footer of every page
- `src/figures/` – the figures, drawn live in characters: tissue to cells (home), heatmap to cell (Research) and the Rust cell (Software), from the pictures in `src/assets/`
- `assets/panorama.png` – an earlier artwork, a still banner for LinkedIn and GitHub
- `src/scripts/` – plays the animation; the motion button
- `src/styles/site.css` – Latent Geometry colours (dark only) and all styling
- `public/` – favicons, web manifest, `sitemap.xml` (add new pages by hand), CV files, the link preview `og.png`, and the font JetBrains Mono (SIL OFL 1.1)
- `assets/latent-geometry/` – original identity assets and brief
- `archive/artwork/` – retired banners, not published
