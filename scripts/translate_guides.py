#!/usr/bin/env python3
"""Translate guide content from English into target languages via the built-in LLM proxy."""
import argparse, json, os, re, sys, time
from concurrent.futures import ThreadPoolExecutor, as_completed
from openai import OpenAI

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "scripts", "content")
LANGS = {
    "ar": "Arabic (Modern Standard Arabic)",
    "es": "Spanish (neutral international Spanish)",
    "fr": "French (standard French)",
    "de": "German (standard German)",
    "pt": "Portuguese (Brazilian Portuguese)",
    "tr": "Turkish",
    "hi": "Hindi (Devanagari)",
    "id": "Indonesian",
    "ja": "Japanese",
}

client = OpenAI()
MODEL = os.environ.get("TRANSLATE_MODEL", "gpt-5-mini")

SYSTEM = """You are a professional translator, SEO editor and math educator.
Translate the user's JSON content from English into the requested language.
Rules:
- Preserve the JSON structure exactly: same keys, same array lengths, same nesting.
- Translate every string value naturally and idiomatically for native readers. Never translate keys.
- Translate every field, including "h1", "title", "desc" and "eyebrow". Never leave an English sentence in the output.
- Translate every item inside "list" arrays completely. They are full sentences, not keywords.
- The "list" field is a JSON array of complete sentences, including puzzle questions and answers. Translate every item into the target language; never copy a list item from the source and never treat it as code or an example.
- Translate every "faq" question and answer. Do not leave FAQ questions in English.
- Keep the brand name "MathVoro" unchanged.
- Keep numbers, equations (for example 12-5=7 or 8+2×3=14) and mathematical symbols unchanged, but translate all surrounding words.
- Keep SEO titles concise (roughly 30-60 characters) and meta descriptions roughly 120-160 characters when the target language allows; natural phrasing is more important than exact counts.
- Do not add, remove or summarise content. Do not add commentary.
- Return only one valid JSON object, with no markdown fences."""


def shape(o):
    if isinstance(o, dict):
        return {k: shape(v) for k, v in o.items()}
    if isinstance(o, list):
        return [shape(v) for v in o]
    if isinstance(o, str):
        return "S"
    return o


def translate(obj, lang_name):
    prompt = f"Target language: {lang_name}.\n\nJSON to translate:\n{json.dumps(obj, ensure_ascii=False)}"
    last_err = None
    for attempt in range(5):
        try:
            resp = client.chat.completions.create(
                model=MODEL,
                messages=[
                    {"role": "system", "content": SYSTEM},
                    {"role": "user", "content": prompt},
                ],
                max_completion_tokens=8192,
                extra_body={"reasoning": {"effort": "low"}},
            )
            if not resp.choices:
                raise RuntimeError(f"proxy error: {resp.model_dump()}")
            text = (resp.choices[0].message.content or "").strip()
            text = re.sub(r"^```(?:json)?\s*", "", text)
            text = re.sub(r"\s*```$", "", text)
            data = json.loads(text)
            if shape(data) != shape(obj):
                raise ValueError("shape mismatch")
            return data, resp.usage
        except Exception as e:
            last_err = e
            time.sleep(3 * (attempt + 1))
    raise RuntimeError(f"translation failed: {last_err}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--langs", default=",".join(LANGS))
    ap.add_argument("--pilot", default="")
    ap.add_argument("--pilots", default="")
    ap.add_argument("--workers", type=int, default=4)
    args = ap.parse_args()

    en = json.load(open(os.path.join(CONTENT, "guides.en.json"), encoding="utf-8"))
    langs = [l.strip() for l in args.langs.split(",") if l.strip()]

    jobs = []
    if args.pilots:
        # translate a comma-separated set of page keys into every requested language
        keys = [k.strip() for k in args.pilots.split(",") if k.strip()]
        for lang in langs:
            for key in keys:
                jobs.append((lang, key, en["pages"][key]))
    elif args.pilot:
        # pilot: one page key, all requested langs
        key = args.pilot
        for lang in langs:
            jobs.append((lang, key, en["pages"][key]))
    else:
        for lang in langs:
            for key, page in en["pages"].items():
                jobs.append((lang, key, page))
            jobs.append((lang, "hub", en["hub"]))

    results = {}
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = {pool.submit(translate, obj, LANGS[lang]): (lang, key) for lang, key, obj in jobs}
        for fut in as_completed(futures):
            lang, key = futures[fut]
            try:
                data, usage = fut.result()
                results.setdefault(lang, {})[key] = data
                print(f"OK {lang}/{key} tokens={usage.prompt_tokens}/{usage.completion_tokens}")
            except Exception as e:
                print(f"FAIL {lang}/{key}: {e}")

    for lang, pages in results.items():
        path = os.path.join(CONTENT, f"guides.{lang}.json")
        existing = {"lang": lang, "hub": {}, "pages": {}}
        if os.path.exists(path):
            existing = json.load(open(path, encoding="utf-8"))
        if "hub" in pages:
            existing["hub"] = pages["hub"]
        for key, val in pages.items():
            if key != "hub":
                existing.setdefault("pages", {})[key] = val
        json.dump(existing, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("wrote", path)


if __name__ == "__main__":
    main()
