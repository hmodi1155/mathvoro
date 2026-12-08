# MathVoro

MathVoro combines the daily equation puzzle with five touch-friendly games and 500 sequential stages (100 per game). Progress is saved locally on the player's device. The site supports twelve languages: Arabic, English, Spanish, French, German, Brazilian Portuguese, Turkish, Hindi, Indonesian, Japanese, Korean and Simplified Chinese.

## Live site

https://mathvoro.com/

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Arabic home page (root language) |
| `en/`, `es/`, `fr/`, `de/`, `pt/`, `tr/`, `hi/`, `id/`, `ja/` | Localized home, legal and guide pages |
| `guides/` | Arabic guide hub and articles; English and other languages live at `/<lang>/guides/` |
| `app.js` | Game engine (gameplay logic is unchanged) |
| `spot-flaw.js` | Spot the Flaw mode |
| `i18n.js` | Runtime translations for dynamic game messages |
| `lang.js` | Lightweight language switcher for static pages |
| `style.css` | Shared site styles |
| `scripts/` | Build and quality tools (excluded in robots.txt) |
| `scripts/templates/` | Pristine HTML templates used by the build |
| `scripts/content/` | Per-language content and metadata |
| `sitemap.xml` | Generated sitemap with hreflang clusters |
| `404.html` | Branded not-found page (GitHub Pages custom 404) |

## Generated page set

The static build produces 160 indexable pages plus `404.html`:

- 10 home pages (Arabic at `/`, the other nine at `/<lang>/`)
- 10 guide hubs (`/guides/` for Arabic, `/<lang>/guides/` for the rest)
- 100 guide articles (ten topics × ten languages)
- 40 legal pages (About, Contact, Privacy, Terms × ten languages)

Guide topics: solving number puzzles, puzzle strategies, mental math practice, brain training, daily practice, math brain teasers, mental math tricks, number puzzles for kids, logic puzzles for adults and equation puzzles.

## Editing content

All user-facing text for the home page lives in `scripts/content/home_strings.json`. Guide articles and metadata live in `scripts/content/guides.<lang>.json`. Titles, descriptions, navigation labels, guide UI labels and legal-page metadata live in `scripts/content/site.json`.

Gaming magazine content is data-driven through `scripts/content/gaming_articles.json`. Keep it empty until an article has been researched, fact-checked, translated where needed and approved for publication. Each published record can provide its game, localized metadata, cover image, authored HTML, table of contents, sources and related-article links; the generator then creates a consistent article layout with SEO metadata and reserved ad placements. Empty game hubs remain `noindex` and are not added to the sitemap.

After editing content, rebuild the static pages:

```bash
python3 scripts/build.py
python3 scripts/patch_portal.py
python3 scripts/build_games.py
python3 scripts/update_sitemap_games.py
```

Then run the quality gates:

```bash
python3 scripts/check_site.py
python3 scripts/check_translations.py
python3 scripts/test_playwright.py
# With a local static server on port 3000:
python3 scripts/test_mobile_games.py
python3 scripts/test_stage_progression.py
```

`check_site.py` verifies titles, descriptions, canonicals, the thirteen-link hreflang cluster, Open Graph/Twitter tags, one H1 per page, JSON-LD parsing, language leakage, internal links and the sitemap. `check_translations.py` compares every guide against the English source shape and flags copied English sentences. `test_playwright.py` exercises the twelve home pages (tiles, keyboard input, overflow, console errors), guide pages, hubs, legal pages and language switching on port 8765. Mobile regression checks cover 120 page/viewport combinations; stage tests solve the first stage of every game through its actual UI and verify unlocks, replay, practice isolation and reload persistence.

## Caching and versioning

Bump the relevant constant in `scripts/build.py` whenever a shared asset changes:

| Constant | Asset |
| --- | --- |
| `CSS_VERSION` | `style.css` |
| `I18N_VERSION` | `i18n.js` |
| `APP_VERSION` | `app.js` |
| `SPOT_VERSION` | `spot-flaw.js` |
| `LANGJS_VERSION` | `lang.js` |

The build appends these values as `?v=` query strings so browsers fetch the new file after a deploy.

## SEO notes

- Every page has a self-referencing canonical URL, a complete hreflang cluster (ten languages plus `x-default` pointing to English) and unique title/description metadata.
- Each localized page contains fully translated static HTML. Search engines do not need to execute JavaScript to read the page body.
- Structured data is limited to facts that appear on the page: `VideoGame`, `WebSite`, `Article`, `CollectionPage`, `BreadcrumbList` and `FAQPage`. No ratings or reviews are invented.
- `sitemap.xml` lists every indexable page and its language alternates.
- `robots.txt` allows public pages, blocks `/scripts/` and points to the sitemap.
- The site does not include advertising code. `ads.txt` is a placeholder for a future Google AdSense publisher ID.

## Deployment

GitHub Pages publishes the `main` branch root. Pushing to `main` triggers the `pages-build-deployment` workflow automatically. No build step is required on the server because the generated HTML is committed.

A pre-redesign backup is preserved on the branch `backup/pre-seo-2026-12-04`.
