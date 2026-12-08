import json, os, re, time
from concurrent.futures import ThreadPoolExecutor, as_completed
from openai import OpenAI

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'scripts', 'content', 'gaming_articles.json')
LANG_NAMES = {
    'ar': 'Arabic', 'es': 'Spanish', 'fr': 'French', 'de': 'German',
    'pt-BR': 'Brazilian Portuguese', 'tr': 'Turkish', 'hi': 'Hindi',
    'id': 'Indonesian', 'ja': 'Japanese', 'ko': 'Korean', 'zh-CN': 'Simplified Chinese'
}
REMAINING_ONLY = {'hi', 'id', 'ja', 'ko', 'zh-CN'}
# Translate text nodes only; tags, attributes, IDs, classes, URLs and paths never enter the model.
TAG_OR_TEXT = re.compile(r'(<[^>]+>|[^<]+)', re.DOTALL)
SKIP_WORDS = {'minecraft', 'mathvoro', 'gta', 'pubg', 'roblox', 'fortnite'}
ENGLISH_MARKERS = re.compile(r'\b(?:the|and|with|from|for|use|build|add|choose|house|home|stone|wood|glass|logs?|planks?|blocks?|roof|roofline|windows?|walls?|materials?|survival|creative|mode|place|keep|small|large|modern|medieval|garden|path|water|oak|spruce|birch|dark|concrete|quartz|cobblestone|leaves|lanterns?|stairs?|slabs?|fences?|ladders?|bed|storage|crafting|chests?|farm|village|mountain|beach|desert|snow|island|castle|mushroom|lake|mansion|tower|greenhouse|beginner|questions?|answers?)\b', re.I)

client = OpenAI()

def likely_visible_text(s):
    if not s.strip():
        return False
    words = re.findall(r'[A-Za-z][A-Za-z0-9-]{2,}', s)
    if not words:
        return False
    # Only send fragments with recognizable English prose or material terms.
    return bool(ENGLISH_MARKERS.search(s)) and not (len(words) == 1 and words[0].lower() in SKIP_WORDS)

def translate_one(text, target):
    if not likely_visible_text(text):
        return text
    prompt = f'''Translate this visible article text into {target}. It may already contain some translated words and some English fragments. Return only the translation, with no explanation.
Keep the meaning and length appropriate. Preserve official names such as Minecraft, Roblox, Fortnite, GTA, PUBG, and official in-game item/block names when English is the clearest official name. Translate normal prose, labels, and material-list descriptions. Do not add quotation marks or HTML.
TEXT:\n{text}'''
    for attempt in range(12):
        try:
            r = client.chat.completions.create(
                model='gpt-6.1-sol',
                messages=[{'role':'user','content':prompt}],
                max_completion_tokens=300
            )
            if not r.choices:
                raise ValueError(getattr(r, 'details', None) or getattr(r, 'code', None) or 'empty choices')
            out = r.choices[0].message.content
            if out and out.strip():
                return out.strip()
            raise ValueError('empty model response')
        except Exception:
            if attempt == 2:
                raise
            time.sleep(min(20, 4 + attempt * 2))

def translate_body(body, target):
    parts = TAG_OR_TEXT.findall(body)
    indexes = [i for i, p in enumerate(parts) if not p.startswith('<') and likely_visible_text(p)]
    # Small bounded concurrency avoids proxy rate limits while keeping the batch practical.
    with ThreadPoolExecutor(max_workers=1) as pool:
        futures = {pool.submit(translate_one, parts[i], target): i for i in indexes}
        for future in as_completed(futures):
            parts[futures[future]] = future.result()
    return ''.join(parts)

if __name__ == '__main__':
    items = json.load(open(DATA, encoding='utf-8'))
    for item in items:
        lang = item.get('lang')
        if lang not in REMAINING_ONLY:
            continue
        old = item['body_html']
        item['body_html'] = translate_body(old, LANG_NAMES[lang])
        print(f'{lang}: {len(old)} -> {len(item["body_html"])} characters', flush=True)
        with open(DATA, 'w', encoding='utf-8') as handle:
            json.dump(items, handle, ensure_ascii=False, indent=2)
            handle.write('\n')
        print(f'Saved {lang}', flush=True)
    print('Saved', DATA)
