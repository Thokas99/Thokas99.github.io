# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Collaborators and peers deciding whether to work with or cite Thomas; hiring and PhD/postdoc committees judging fit from research focus and CV; general and press visitors. Secondary: people who arrive from a GitHub tool page.

## Product Purpose
Personal academic site of Thomas Sirchi, a computational biologist (cancer genomics, single-cell and multi-omics; now melanoma, earlier lung cancer and haematological malignancies). Success: a visitor reads the research and understands what he studies and how.

## Positioning
Research-first: the primary action is reading the research, then the software and the CV. Voice is plain, technical, reproducibility-minded.

## Operating Context
A static Astro site, deployed on GitHub Pages; the figures are drawn on a canvas as characters by `src/figures/`. Pages: home, Research, Software, CV (PDF at /assets/files/Thomas_Sirchi_CV.pdf). There is no theme; everything is in `src/`.

## Capabilities and Constraints
Software page lists six open-source tools (Rust, R, Python, JavaScript, Nextflow) with GitHub links. Keep every existing link, the CV PDF, and the copy as written unless a rule names it.

## Brand Commitments
Serious, computational, ASCII. Dark only, on #0d1117. One typeface, JetBrains Mono, for the page and its figures. The page itself is monochrome; colour belongs to the figures (blue #5468b8 and #a9b8ff, copper #e87948, mint #56c2a3, violet #a58bf0, cream #e9dcc3). Copper on a page marks his own work, cream what he contributes to. Each page has its own structure, and no two open alike: home opens with him (photo, name, role), then a tissue coming apart into cells, clusters and a network, and his path as stations; Research opens with projects against the data in them and closes with a heatmap turning into a cell; Software is set as lanes of tools and closes with a cell that is also Rust's gear; the three pictures come from his own example banners (`src/assets/*.webp`: brightness is the weight of the character, hue its colour); CV and 404 have no figure. No captions, disclaimers or explanations of a figure, and no figure is presented as his data. The Origin mark for favicons, `public/og.png` for link previews; `assets/panorama.png` is an earlier still for LinkedIn and GitHub. No mascots, DNA helices, glowing brains, circuit boards or language logos. The photo stays a photo: beside the name on the home page, never wider than 200 px because the file is 400 px, and small in the menu of the others.

## Evidence on Hand
Real: the existing text, the portrait, the Latent Geometry artwork, repo names/languages on the Software page. Absent, never to invent: figures from his data, publications, metrics, testimonials, logos. (Confirmed 2026-12-14: nothing new to show.)

## Product Principles
- Person first, then research. Few words, positive, concise: show, don't tell.
- Show only what exists; absence is better than invention.
- The first screen says who he is, where he works and how to reach him, before any of the art. ASCII is only for the figures: titles, labels and all other text are normal type. The look stays professional, and motion can always be paused.
