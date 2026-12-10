# Implement Latent Geometry

Implement the supplied visual identity in the existing Thomas Sirchi personal website (thokas99.github.io), using its current Hugo/Blowfish structure if present. Inspect the repository and theme configuration first; preserve existing content, navigation, URLs, functionality and deployment. Work on a feature branch; do not commit, push or deploy without approval.

## Design system
Use the MrVI-derived palette: #394A55 (HSC slate), #7B8690 (MPP grey), #365A79 (B-cell blue), #579CB5 (T-cell teal), #A8C6D7 (CLP ice), #2D7D55 (monocyte green), #9B3339 (erythroid red), #B6867E (progenitor rose), #DDB77E (myeloid gold). Neutral website colors: #0B0E13, #141A21, #F2F4F7. Slate and blue dominate; other colors are occasional accents, not UI rainbow categories. Ensure accessible contrast for actual links and text in both themes.

## Assets
- artwork/nexus-hero.svg: homepage full-width hero; keep foreground copy readable and the graph unobtrusive.
- artwork/nexus-banner.webp: optional wide homepage or section banner, not an additional competing hero.
- artwork/manifold-banner.webp: Research header, if that page exists.
- artwork/topology-banner.webp: Software/Projects header, matching existing information architecture.
- identity/origin.svg: personal mark and SVG favicon; use a small mark alongside the existing site title if appropriate, not a second oversized hero logo.
- identity/favicon.ico, favicon-32.png, favicon-16.png, apple-touch-icon.png: fallback favicon/touch icon assets; origin-512.png is the square avatar asset.

Place assets under the appropriate Hugo static/ or assets/ directories according to the theme's asset pipeline. Use theme-native configuration and minimal custom CSS; do not modify vendored theme files. Respect baseURL and existing asset paths. Use theme-specific styles for light mode: preserve it if supported; keep dark artwork inside a contained header with high-contrast light text, not behind light-mode body content. Keep artwork decorative, with no text embedded. Do not stretch the wide raster banners to full-page proportions; use controlled sizing and crop intentionally on mobile. SVGs must remain vector. Use CSS variables for colors, avoid external libraries, heavy animation, parallax, glowing effects, gradients and unnecessary cards. Retain the existing font unless there is a specific accessibility or visual reason to change it.

## Verification
Build the site using its documented Hugo command, including extended Hugo if required. Check desktop and mobile layouts, both color schemes if available, header legibility, keyboard focus, favicon rendering, internal links and missing assets. Do not alter CI or deployment unless the implementation genuinely requires it. Summarize changed files, validation results, screenshots if available, and remaining limitations. Do not claim a visual or build check passed unless it was actually performed.
