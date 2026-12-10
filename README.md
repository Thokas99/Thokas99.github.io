# thokas99.github.io

Source for my personal website: **https://thokas99.github.io**

Built with [Hugo](https://gohugo.io) and the [Blowfish](https://blowfish.page) theme,
deployed to GitHub Pages by `.github/workflows/hugo.yml`.

## Local preview

Needs Hugo 0.169–0.172 (extended edition recommended).

```sh
git clone --recurse-submodules https://github.com/Thokas99/Thokas99.github.io
cd Thokas99.github.io
hugo server
```

## Layout

- `content/` – pages (Markdown)
- `config/_default/` – site, theme, author and menu settings
- `assets/css/schemes/latent-geometry.css` – Latent Geometry colours (`--lg-*` brand palette)
- `assets/css/custom.css` – homepage hero, banner cropping, logo size
- `layouts/partials/home/custom.html` – homepage with the Nexus header
- `content/research/`, `content/software/` – pages with their banner artwork
- `static/` – Origin favicons and web manifest
- `assets/latent-geometry/` – original identity assets and brief
- `assets/img/profile.jpg` – profile picture
- `static/assets/files/` – downloadable files (CV)
- `themes/blowfish` – theme, pinned as a git submodule
