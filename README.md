# thokas99.github.io

Source for my personal website: **https://thokas99.github.io**

Built with [Astro](https://astro.build) and [ascii.rest](https://ascii.rest), like the
[bixverse site](https://github.com/bixverse/bixverse.github.io), and deployed to GitHub
Pages by `.github/workflows/deploy.yml`.

## Local preview

Needs Node 22.12 or later.

```sh
npm install
npm run dev     # http://localhost:4321
npm run build   # tests, type check and build into dist/
```

## Layout

- `src/pages/` – the pages and their text
- `src/layouts/Base.astro` – head, navigation and footer of every page
- `src/ascii/` – the bioinformatics ASCII animation on the home page: a turning DNA double helix
- `src/scripts/` – plays the animation; the motion button
- `src/styles/site.css` – Latent Geometry colours (dark only) and all styling
- `public/` – favicons, web manifest, `sitemap.xml` (add new pages by hand), CV files, and JetBrains Mono (SIL OFL 1.1)
- `assets/latent-geometry/` – original identity assets and brief; the banners are the link previews
- `archive/artwork/` – retired banners, not published
