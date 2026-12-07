# Portfolio

Source of **[nandoernidev.naerdev.ch](https://nandoernidev.naerdev.ch)** — a single static page with a particle hero, nine projects and a profile.

| Path | What it is |
| --- | --- |
| `index.html` | the page: hero, projects, profile |
| `privacy.html` | privacy and contact |
| `404.html` | error page (absolute asset paths, served from any depth) |
| `styles.css` | the whole design system, including the grid/list switch |
| `constellation.js` | the NE particle sculpture in the hero |
| `site.js` | scroll progress, header state, motion pause |
| `assets/` | font, monogram, hero posters, project covers |
| `_headers` | security and cache headers for Cloudflare Pages |
| `build.sh` | assembles `dist/` and fails on missing references |

## Deploying

Push to `main`. Cloudflare Pages runs `bash build.sh`, publishes `dist/` to the production deployment and serves it at `nandoernidev.naerdev.ch`.

The `?v=` cache-buster on `styles.css`, `site.js` and `constellation.js` is derived from the commit, so a push is enough — no manual version bump.

Locally:

```sh
./build.sh && python3 -m http.server 8080 --directory dist
```
