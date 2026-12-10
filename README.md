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
- `assets/css/schemes/thokas.css` – colour scheme
- `assets/img/profile.jpg` – profile picture
- `static/assets/files/` – downloadable files (CV)
- `themes/blowfish` – theme, pinned as a git submodule
