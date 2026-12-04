#!/usr/bin/env python3
"""Build a static translation dictionary for the game page (index.html).

Keys are the exact trimmed Arabic strings found in index.html. Values are the
translation for every supported language. Existing translations from i18n.js are
reused; missing strings are translated in batches through the built-in LLM.
"""
import argparse, json, os, re, subprocess, sys, time
from bs4 import BeautifulSoup, NavigableString
from openai import OpenAI

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "scripts", "content")
LANGS = ["ar", "en", "es", "fr", "de", "pt", "tr", "hi", "id", "ja"]
DICT_LANGS = ["en", "es", "fr", "de", "pt", "tr", "hi", "id", "ja"]
LANG_NAMES = {
    "en": "English", "es": "Spanish (neutral international)", "fr": "French",
    "de": "German", "pt": "Portuguese (Brazilian)", "tr": "Turkish",
    "hi": "Hindi (Devanagari)", "id": "Indonesian", "ja": "Japanese",
}
ARABIC_RE = re.compile(r"[\u0600-\u06FF]")
SKIP_TAGS = {"script", "style", "title", "noscript"}

client = OpenAI()
MODEL = os.environ.get("TRANSLATE_MODEL", "gpt-5-mini")


def load_i18n_dict():
    js = open(os.path.join(ROOT, "i18n.js"), encoding="utf-8").read()
    start = js.index("const dict=") + len("const dict=")
    depth = 0
    for i in range(start, len(js)):
        if js[i] == "{":
            depth += 1
        elif js[i] == "}":
            depth -= 1
            if depth == 0:
                end = i + 1
                break
    src = "module.exports=" + js[start:end]
    tmp = "/tmp/_mv_dict.js"
    open(tmp, "w", encoding="utf-8").write(src)
    out = subprocess.check_output(["node", "-e", f"console.log(JSON.stringify(require('{tmp}')))"])
    return json.loads(out)


def collect():
    """Return ordered list of {'kind','key','where'} entries."""
    raw = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    soup = BeautifulSoup(raw, "html.parser")
    entries = []
    seen = set()

    def add(kind, key, where):
        key = key.strip()
        if not key or not ARABIC_RE.search(key):
            return
        if (kind, key) in seen:
            return
        seen.add((kind, key))
        entries.append({"kind": kind, "key": key, "where": where})

    for el in soup.body.find_all(string=True):
        parent = el.parent
        if parent.name in SKIP_TAGS:
            continue
        add("text", str(el), parent.name)

    for el in soup.body.find_all(True):
        for attr in ("aria-label", "title", "placeholder", "alt"):
            v = el.get(attr)
            if v:
                add("attr", v, f"{el.name}[{attr}]")
    return entries


def translate_batch(items, lang_name):
    numbered = {f"s{i}": s for i, s in enumerate(items)}
    prompt = (
        f"Translate these Arabic website strings into {lang_name}. "
        "The context is MathVoro, a free daily math equation puzzle game. "
        "Keep the brand name MathVoro unchanged. Keep numbers and mathematical symbols unchanged. "
        "Use natural, idiomatic UI language. For long guide paragraphs, translate the full meaning "
        "in fluent prose; do not summarise. Return a JSON object with exactly the same keys "
        "(s0, s1, ...) and the translated string as each value.\n\n"
        + json.dumps(numbered, ensure_ascii=False)
    )
    resp = client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "system", "content": "You are a professional website translator. Output JSON only."},
                  {"role": "user", "content": prompt}],
        max_completion_tokens=4096,
        extra_body={"reasoning": {"effort": "low"}},
    )
    if not resp.choices:
        raise RuntimeError(f"proxy error: {resp.model_dump()}")
    text = (resp.choices[0].message.content or "").strip()
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    data = json.loads(text)
    return [data[f"s{i}"] for i in range(len(items))]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--translate", action="store_true")
    ap.add_argument("--langs", default=",".join(LANGS))
    args = ap.parse_args()

    entries = collect()
    print(f"collected {len(entries)} unique strings/attrs")
    i18n = load_i18n_dict()
    langs = [l.strip() for l in args.langs.split(",") if l.strip()]
    table = {lang: {} for lang in langs}

    for e in entries:
        key = e["key"]
        table["ar"][key] = key
        for lang in langs:
            if lang == "ar":
                continue
            val = i18n.get(key)
            if val and len(val) == 9:
                table[lang][key] = val[DICT_LANGS.index(lang)]
            else:
                table[lang][key] = ""

    missing = {lang: [e["key"] for e in entries if not table[lang].get(e["key"])]
               for lang in langs if lang != "ar"}
    for lang, items in missing.items():
        print(f"{lang}: missing {len(items)}")

    if args.translate:
        for lang, items in missing.items():
            if not items:
                continue
            # batches of 8 short strings or 2 long paragraphs
            batch, batches = [], []
            for s in items:
                if len(s) > 400:
                    if batch:
                        batches.append(batch); batch = []
                    batches.append([s])
                else:
                    batch.append(s)
                    if len(batch) >= 8:
                        batches.append(batch); batch = []
            if batch:
                batches.append(batch)
            for bi, b in enumerate(batches):
                for attempt in range(5):
                    try:
                        vals = translate_batch(b, LANG_NAMES[lang])
                        for s, v in zip(b, vals):
                            table[lang][s] = v
                        print(f"  {lang} batch {bi+1}/{len(batches)} ok")
                        break
                    except Exception as ex:
                        print(f"  {lang} batch {bi+1} attempt {attempt+1} failed: {ex}")
                        time.sleep(3 * (attempt + 1))
                else:
                    print(f"  {lang} batch {bi+1} FAILED permanently")

    json.dump(table, open(os.path.join(CONTENT, "home_strings.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print("saved home_strings.json")


if __name__ == "__main__":
    main()
