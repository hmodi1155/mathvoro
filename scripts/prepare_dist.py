#!/usr/bin/env python3
"""Stage the already generated static website for a managed preview release."""
import json
import shutil
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / 'dist'
EXCLUDED = {'.git', 'dist', 'scripts', 'node_modules', '__pycache__', '.manus'}
ALLOWED = {'.html', '.css', '.js', '.json', '.xml', '.txt', '.svg', '.png', '.jpg', '.webp', '.ico', '.woff2'}


def manifest():
    routes = []
    for page in sorted(ROOT.rglob('*.html')):
        rel = page.relative_to(ROOT)
        if any(part in EXCLUDED for part in rel.parts) or rel.name == '404.html':
            continue
        soup = BeautifulSoup(page.read_text(encoding='utf-8'), 'html.parser')
        path = '/' + rel.as_posix()
        if path.endswith('index.html'):
            path = path[:-len('index.html')]
        routes.append({'path': path, 'title': soup.title.get_text(strip=True) if soup.title else 'MathVoro'})
    (ROOT / 'manus-routes.json').write_text(json.dumps({'routes': routes}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return len(routes)


def main():
    count = manifest()
    if OUTPUT.exists():
        shutil.rmtree(OUTPUT)
    OUTPUT.mkdir()
    for source in ROOT.rglob('*'):
        rel = source.relative_to(ROOT)
        if any(part in EXCLUDED for part in rel.parts) or not source.is_file():
            continue
        if source.suffix.lower() not in ALLOWED and source.name not in {'.nojekyll', 'CNAME'}:
            continue
        destination = OUTPUT / rel
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, destination)
    print(f'Static output ready: {count} routes in dist/')


if __name__ == '__main__':
    main()
