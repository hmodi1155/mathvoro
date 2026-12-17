/**
 * MathVoro Edge Redirect Worker (Cloudflare Workers)
 *
 * Handles:
 *  - 410 Gone for permanently removed pages with no equivalent:
 *      * All 12 locales of /guides/how-to-play-kakuro.html
 *      * All 60 empty removed gaming category hubs in removed languages
 *  - 301 Moved Permanently (preserving subpaths & query strings, zero loops):
 *      * /en/games/ -> https://mathvoro.com/#games
 *      * /en/, /ar/, /de/, /fr/, /pt/, /tr/, /hi/, /id/, /ja/, /ko/, /zh-CN/ -> matching English path or root
 *  - noindex, follow for retained /gaming/ magazine pages
 *  - Pass-through (fetch) for live English (/) and Spanish (/es/) URLs.
 */

const ORIGIN = 'https://mathvoro.com';

// 0. Root crawler & monetization files must NEVER be redirected, blocked, or modified
const CRAWLER_FILES_RE = /^\/(?:robots\.txt|ads\.txt|sitemap\.xml)$/i;

// 1. Permanently removed Kakuro guide across root and all legacy locales (12 URLs)
const GONE_KAKURO_RE = /^\/(?:(?:en|es|fr|de|pt|tr|hi|id|ja|ko|zh-CN|ar)\/)?guides\/how-to-play-kakuro(?:\.html)?\/?$/i;

// 2. Permanently removed empty/noindex gaming category hubs across the 10 removed locales (60 URLs)
const GONE_EMPTY_GAMING_RE = /^\/(?:en|fr|de|pt|tr|hi|id|ja|ko|zh-CN|ar)\/gaming\/(?:fortnite|gta|pubg|reviews|roblox|valorant)(?:\/index\.html|\/)?$/i;

// 3. Removed /en/games/ catalog hub -> unified All Games grid on /#games
const EN_GAMES_HUB_RE = /^\/en\/games(?:\/index\.html|\/)?$/i;

// 4. All removed language prefixes (+ legacy /en/*) -> exact English root equivalent (/*)
const REMOVED_TO_EN_RE = /^\/(?:en|fr|de|pt|tr|hi|id|ja|ko|zh-CN|ar|it)(\/.*)?$/;

function cleanPath(path) {
  let p = (path || '/').replace(/\/{2,}/g, '/');
  if (!p.startsWith('/')) p = '/' + p;
  if (p.endsWith('/index.html')) {
    p = p.slice(0, -'index.html'.length);
  }
  return p;
}

function goneResponse(pathname) {
  const html = `<!doctype html>
<html lang="en" dir="ltr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>410 Gone — MathVoro</title>
</head>
<body style="font-family:system-ui,sans-serif;max-width:640px;margin:64px auto;padding:0 20px;line-height:1.6">
  <h1>410 — Page Permanently Removed</h1>
  <p>The requested page (<code>${pathname.replace(/[<>&"]/g, '')}</code>) has been permanently removed and has no replacement.</p>
  <p><a href="${ORIGIN}/">Visit MathVoro (English)</a> · <a href="${ORIGIN}/es/">Visitar MathVoro (Español)</a></p>
</body>
</html>`;
  return new Response(html, {
    status: 410,
    statusText: 'Gone',
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=86400',
      'x-robots-tag': 'noindex, nofollow',
    },
  });
}

function redirect301(targetUrl) {
  return new Response(null, {
    status: 301,
    headers: {
      location: targetUrl,
      'cache-control': 'public, max-age=86400',
    },
  });
}

export function resolveRedirect(urlInput) {
  const url = typeof urlInput === 'string' ? new URL(urlInput) : new URL(urlInput.href);
  const pathname = url.pathname;
  const search = url.search || '';

  // Step 0: Never redirect, block, or modify /robots.txt, /ads.txt, or /sitemap.xml
  if (CRAWLER_FILES_RE.test(pathname)) {
    return { status: 200, location: null };
  }

  // Step 1: 410 Gone checks (must run BEFORE language 301s so removed pages never redirect to 404)
  if (GONE_KAKURO_RE.test(pathname) || GONE_EMPTY_GAMING_RE.test(pathname)) {
    return { status: 410, location: null };
  }

  // Step 2: /en/games/ -> /#games
  if (EN_GAMES_HUB_RE.test(pathname)) {
    return { status: 301, location: `${ORIGIN}/#games` };
  }

  // Step 3: legacy language prefixes (including /en/) -> English root equivalent, preserving subpath
  const enMatch = pathname.match(REMOVED_TO_EN_RE);
  if (enMatch) {
    const sub = enMatch[1] || '/';
    const targetPath = cleanPath(sub);
    return { status: 301, location: `${ORIGIN}${targetPath}${search}` };
  }

  // Step 4: Canonicalize www to the main domain.
  if (url.hostname.toLowerCase() === 'www.mathvoro.com') {
    return { status: 301, location: `${ORIGIN}${pathname}${search}` };
  }

  // Step 5: Live English (/) or Spanish (/es/) URL -> pass through to GitHub Pages origin
  return { status: 200, location: null };
}

export default {
  async fetch(request) {
    const pathname = new URL(request.url).pathname;
    if (CRAWLER_FILES_RE.test(pathname)) {
      return fetch(request);
    }
    const result = resolveRedirect(request.url);
    if (result.status === 410) {
      return goneResponse(pathname);
    }
    if (result.status === 301 && result.location) {
      return redirect301(result.location);
    }
    const isGaming = /^\/(?:es\/)?gaming(?:\/|$)/i.test(pathname);
    let response = await fetch(request);
    const headers = new Headers(response.headers);
    if (isGaming) headers.set('X-Robots-Tag', 'noindex, follow');
    response = new Response(response.body, { status: response.status, statusText: response.statusText, headers });

    // Remove the old Gaming Magazine link from every site's navigation and footer.
    // Keep /gaming/ pages reachable for existing visitors, but mark them noindex.
    if (!(headers.get('content-type') || '').includes('text/html')) return response;
    const rewriter = new HTMLRewriter()
      .on('nav a[href*="gaming/"], footer a[href*="gaming/"]', {
        element(element) { element.remove(); }
      });
    if (isGaming) {
      rewriter.on('head meta[name="robots"]', {
        element(element) { element.remove(); }
      });
      rewriter.on('head', {
        element(element) {
          element.append('<meta name="robots" content="noindex, follow">', { html: true });
        }
      });
    }
    return rewriter.transform(response);
  },
};
