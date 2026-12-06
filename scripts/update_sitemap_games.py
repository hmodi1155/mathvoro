#!/usr/bin/env python3
import html, os
from build_games import ROOT, BASE, LANGS, SLUGS, page_file, url

path=os.path.join(ROOT,'sitemap.xml')
raw=open(path,encoding='utf-8').read()
raw=raw[:raw.rfind('</urlset>')]
for slug in SLUGS:
    for lang in LANGS:
        loc=url(page_file(lang,slug))
        if f'<loc>{loc}</loc>' in raw: continue
        raw+='  <url>\n'
        raw+=f'    <loc>{html.escape(loc)}</loc>\n    <lastmod>2026-12-06</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n'
        for code in LANGS:
            alt=url(page_file(code,slug))
            raw+=f'    <xhtml:link rel="alternate" hreflang="{code}" href="{html.escape(alt)}" />\n'
        raw+=f'    <xhtml:link rel="alternate" hreflang="x-default" href="{html.escape(url(page_file("en",slug)))}" />\n  </url>\n'
raw+='</urlset>\n'
open(path,'w',encoding='utf-8').write(raw)
print('sitemap updated with localized game URLs')
