# MathVoro

MathVoro is a free browser-game portal with **27 games** across math, logic, puzzles, arcade, action and strategy. Games run in the browser with no download or account required. Player progress is stored locally in the browser.

## Live site

- English: https://mathvoro.com/
- Spanish: https://mathvoro.com/es/
- Sitemap: https://mathvoro.com/sitemap.xml
- Robots: https://mathvoro.com/robots.txt

## Languages and URLs

The active site has two languages only:

- English uses the root domain: `/`
- Spanish uses `/es/`

The canonical host is `https://mathvoro.com`. Active pages use canonical URLs and the `en`, `es`, and `x-default` alternate language values where a translated equivalent exists. Older locale URLs are redirected at the Cloudflare edge to the matching English path or the English homepage.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html`, `es/index.html` | English and Spanish game portals |
| `games/`, `es/games/` | Browser games |
| `guides/`, `es/guides/` | English and Spanish game guides |
| `assets/` | Shared icons, covers and images |
| `app.js`, `game-engine.js` | Shared game and portal behavior |
| `style.css`, `home-portal.css`, `theme.css` | Shared styles |
| `scripts/content/site.json` | Site metadata and the active language list |
| `scripts/content/guides.en.json`, `guides.es.json` | Guide content |
| `sitemap.xml` | Active English and Spanish URLs |
| `robots.txt` | Crawler rules and sitemap location |
| `cloudflare/redirect-worker.js` | Legacy locale redirects and Gaming Magazine noindex handling |
| `cloudflare/wrangler.toml` | Cloudflare Worker route configuration |

## SEO and redirects

- The sitemap includes active English and Spanish pages only; Gaming Magazine URLs are excluded.
- Retained `/gaming/` pages are served with `noindex, follow` by the Cloudflare Worker and their navigation/footer links are removed at the edge.
- The legacy Gaming Magazine generator and its automatic GitHub Actions workflow are disabled.
- `robots.txt` points to the canonical sitemap.

Cloudflare Worker changes are stored in `cloudflare/redirect-worker.js`. Deploy them from the repository root with:

```bash
npx wrangler deploy --config cloudflare/wrangler.toml
```

## Build and checks

The core static build uses the English and Spanish configuration in `scripts/content/site.json`:

```bash
python3 scripts/build.py
python3 scripts/patch_portal.py
python3 scripts/update_sitemap_games.py
python3 cloudflare/test_redirects.py
```

Do not run the legacy Gaming Magazine generator; it is intentionally disabled.
