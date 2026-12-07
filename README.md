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

Push to `main`. Cloudflare Pages runs `bash build.sh`, publishes `dist/` and serves it at `nandoernidev.naerdev.ch`.

The `?v=` cache-buster on `styles.css`, `site.js` and `constellation.js` is derived from the commit, so a push is enough — no manual version bump. Check it on the live page to confirm the deployment you expect is the one being served.

Commits pushed through the GitHub API (rather than from a clone or the web editor) do not always fire the Cloudflare webhook. If the site does not change after such a commit, start the deployment by hand:

```sh
curl -X POST "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects/nandoernidev/deployments" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/json" \
  -d '{"branch":"main"}'
```

The token needs only the *Pages Write* permission.

Locally:

```sh
./build.sh && python3 -m http.server 8080 --directory dist
```
