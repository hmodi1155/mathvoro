#!/usr/bin/env python3
"""Refresh localized home portals after build.py without replacing the legacy game.

The source of truth is the templates plus home_strings.json. This step replaces
its own portal and schema on every run, including portals from earlier versions.
It never edits the actual daily game, profile, or live leaderboard components.
"""
import json
import os

from bs4 import BeautifulSoup
from build_games import (
    ROOT, LANGS, SLUGS, GAME_TEXT, PORTAL_TEXT, pfx, page_file, url, esc, rel,
)


def portal(lang, out_file):
    t=PORTAL_TEXT[lang]
    symbols={'number-puzzle':'▦','math-rush':'+','number-merge':'2²','logic-master':'?','math-memory':'◈'}
    accents={'number-puzzle':'#22d3ee','math-rush':'#f472d0','number-merge':'#b89aff','logic-master':'#f4bd62','math-memory':'#67e8f9'}
    cards=[]
    for position, slug in enumerate(SLUGS, 1):
        name, desc, _=GAME_TEXT[lang][slug]
        href=rel(out_file,page_file(lang,slug))
        cards.append(
            f'<li><a class="mv-game-card" style="--card-accent:{accents[slug]}" href="{esc(href)}" aria-labelledby="card-{slug}" aria-describedby="meta-{slug}">'
            f'<div class="mv-card-top"><span class="mv-card-number" aria-hidden="true">{position:02d}</span><span class="mv-card-stages">{esc(t["stages100"])}</span></div>'
            f'<div class="mv-game-art" data-symbol="{symbols[slug]}" aria-hidden="true"></div>'
            f'<div class="mv-card-copy"><p class="mv-card-genre" id="meta-{slug}">{esc(t["genre."+slug])}</p>'
            f'<h3 id="card-{slug}">{esc(name)}</h3><p class="mv-card-description">{esc(desc)}</p></div>'
            f'<span class="mv-card-cta">{esc(t["start"])} <span aria-hidden="true">↗</span></span></a></li>'
        )
    first=esc(rel(out_file,page_file(lang,'math-rush')))
    return f'''<section class="mv-portal" id="mvPortal" aria-labelledby="portalTitle">
<nav class="mv-command" aria-label="{esc(t['navLabel'])}"><span class="mv-command-brand"><i aria-hidden="true">∑</i><span>MATHVORO</span></span><div class="mv-command-links"><a href="#games">{esc(t['navGames'])}</a><a href="#gameShell">{esc(t['navDaily'])}</a><a href="#guide">{esc(t['navHow'])}</a></div></nav>
<section class="mv-hero"><div><p class="mv-kicker">{esc(t['kicker'])}</p><h1 class="mv-hero-title" id="portalTitle">{esc(t['title'])}</h1><p class="mv-hero-copy">{esc(t['sub'])}</p><div class="mv-hero-actions"><a class="mv-btn primary" href="{first}">{esc(t['play'])}<span aria-hidden="true">↗</span></a><a class="mv-btn secondary" href="#games">{esc(t['browse'])}</a></div><ul class="mv-meta-row" aria-label="{esc(t['navGames'])}"><li><strong>5</strong><span>{esc(t['games'])}</span></li><li><strong>500</strong><span>{esc(t['stages'])}</span></li><li><strong aria-hidden="true">↗</strong><span>{esc(t['touch'])}</span></li></ul></div><div class="mv-mascot-stage" aria-hidden="true"><div class="mv-mascot-orbit"></div><div class="mv-mascot"><i class="mv-mascot-antenna"></i><i class="mv-mascot-arm left"></i><i class="mv-mascot-arm right"></i><i class="mv-mascot-core"></i><i class="mv-mascot-foot left"></i><i class="mv-mascot-foot right"></i></div></div></section>
<section class="mv-library" id="games" aria-labelledby="libraryTitle"><div class="mv-section-head"><div><p>{esc(t['libraryKicker'])}</p><h2 id="libraryTitle">{esc(t['libraryTitle'])}</h2></div><span class="mv-library-count">5 / {esc(t['games'])}</span></div><p class="mv-library-intro">{esc(t['libraryCopy'])}</p><ol class="mv-game-grid">{''.join(cards)}</ol><p class="mv-catalog-foot">{esc(t['saved'])} · {esc(t['touch'])}</p></section>
<section class="mv-daily-zone" id="dailyPortal" aria-labelledby="dailyPortalTitle"><div><p class="mv-kicker">{esc(t['dailyKicker'])}</p><h2 id="dailyPortalTitle">{esc(t['dailyTitle'])}</h2><p>{esc(t['dailyCopy'])}</p></div><a class="mv-btn secondary" href="#gameShell">{esc(t['dailyPlay'])}<span aria-hidden="true">↘</span></a></section>
</section>'''


def portal_schema(lang, out_file):
    t=PORTAL_TEXT[lang]
    canonical=url(pfx(lang))
    return {
        '@context':'https://schema.org',
        '@type':'CollectionPage',
        '@id':canonical+'#collection',
        'name':t['seoTitle'],
        'url':canonical,
        'inLanguage':lang,
        'description':t['seoDescription'],
        'mainEntity':{
            '@type':'ItemList',
            'numberOfItems':len(SLUGS),
            'itemListOrder':'https://schema.org/ItemListOrderAscending',
            'itemListElement':[
                {'@type':'ListItem','position':position,'name':GAME_TEXT[lang][slug][0],
                 'url':url(page_file(lang,slug))}
                for position,slug in enumerate(SLUGS,1)
            ]
        }
    }


def patch_home(raw, lang, out_file):
    """Pure renderer, making repeated CLI runs and parent verification predictable."""
    soup=BeautifulSoup(raw,'html.parser')
    if not soup.main or not soup.head:
        raise RuntimeError(f'missing main/head in {out_file}')
    for old in soup.select('#mvPortal'):
        old.decompose()
    for old in soup.select('#compete, .mv-compete-grid, script[data-portal-schema]'):
        old.decompose()
    for old in soup.select('a[href="#compete"]'):
        old.decompose()
    legacy_hero=soup.main.find('section',class_='hero')
    if legacy_hero is None:
        raise RuntimeError(f'missing legacy hero marker in {out_file}')
    # The portal is the page H1. Keep the real daily game's introduction and IDs.
    for heading in legacy_hero.find_all('h1'):
        heading.name='h2'
    legacy_hero['class']=' '.join(dict.fromkeys([*legacy_hero.get_attribute_list('class'),'mv-legacy-intro']))
    legacy_hero.insert_before(BeautifulSoup(portal(lang,out_file),'html.parser'))
    # Existing header/footer home links should navigate to content, not reload home.
    for anchor in soup.select('.site-header a, .footer-links a'):
        if anchor.get('href') in ('./','index.html','./index.html'):
            anchor['href']='#games'
    t=PORTAL_TEXT[lang]
    if soup.title:
        soup.title.string=t['seoTitle']
    for selector, value in (
        ('meta[name="description"]',t['seoDescription']),
        ('meta[property="og:title"]',t['seoTitle']),
        ('meta[property="og:description"]',t['seoDescription']),
        ('meta[name="twitter:title"]',t['seoTitle']),
        ('meta[name="twitter:description"]',t['seoDescription']),
    ):
        meta=soup.select_one(selector)
        if meta:
            meta['content']=value
    for script in soup.select('script[type="application/ld+json"]'):
        try:
            data=json.loads(script.string or '')
        except json.JSONDecodeError:
            continue
        for entry in data.get('@graph',[]):
            if entry.get('@type')=='WebSite':
                entry['description']=t['seoDescription']
        script.string=json.dumps(data,ensure_ascii=False)
    schema=soup.new_tag('script',type='application/ld+json')
    schema['data-portal-schema']='catalog'
    schema.string=json.dumps(portal_schema(lang,out_file),ensure_ascii=False)
    soup.head.append(schema)
    return str(soup).rstrip()+'\n'


def main():
    for lang in LANGS:
        out_file=f'{pfx(lang)}index.html'
        path=os.path.join(ROOT,out_file)
        with open(path,encoding='utf-8') as source:
            raw=source.read()
        patched=patch_home(raw,lang,out_file)
        with open(path,'w',encoding='utf-8') as target:
            target.write(patched)
    print('refreshed localized home portals:',len(LANGS))


if __name__=='__main__':
    main()
