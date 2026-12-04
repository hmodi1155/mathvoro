#!/usr/bin/env python3
"""Repair guide strings that the bulk translator left in English.

The bulk pass preserved structure but occasionally kept short list items,
H1s, FAQ questions or example lines in English. This script translates those
specific fields with context, reusing already-translated titles where possible.
"""
import json
import re
import time
from pathlib import Path

from openai import OpenAI

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "scripts" / "content"
LANGS = {
    "ar": "Arabic", "es": "Spanish", "fr": "French", "de": "German",
    "pt": "Portuguese", "tr": "Turkish", "hi": "Hindi (Devanagari)",
    "id": "Indonesian", "ja": "Japanese",
}
client = OpenAI()

JOBS = {
    "ar": [
        ("math-puzzle-strategies", "h1", "title"),
        ("mental-math-practice", "sections[8].list", "list"),
    ],
    "es": [("hub", "sections[1].list", "list")],
    "fr": [("math-puzzle-strategies", "h1", "title")],
    "de": [
        ("math-puzzle-strategies", "h1", "title"),
        ("daily-math-practice", "sections[2].p[1]", "str"),
    ],
    "pt": [("math-puzzle-strategies", "h1", "title")],
    "tr": [("hub", "sections[1].list", "list")],
    "hi": [
        ("hub", "sections[1].list", "list"),
        ("hub", "faq", "questions"),
        ("how-to-solve-number-puzzles", "sections[4].example.lines", "list"),
        ("mental-math-practice", "sections[8].list", "list"),
    ],
    "id": [("how-to-solve-number-puzzles", "sections[4].example.lines", "list")],
    "ja": [
        ("hub", "sections[1].list", "list"),
        ("hub", "faq", "questions"),
    ],
}

CHUNK = re.compile(r"(\w+)((?:\[\d+\])*)$")


def resolve(root, path):
    cur = root
    for chunk in path.split("."):
        m = CHUNK.match(chunk)
        if not m:
            raise ValueError(f"bad path chunk {chunk!r}")
        cur = cur[m.group(1)]
        for i in re.findall(r"\[(\d+)\]", m.group(2)):
            cur = cur[int(i)]
    return cur


def set_value(root, path, value):
    chunks = path.split(".")
    parent = resolve(root, ".".join(chunks[:-1])) if len(chunks) > 1 else root
    m = CHUNK.match(chunks[-1])
    idx = re.findall(r"\[(\d+)\]", m.group(2))
    if idx:
        parent[m.group(1)][int(idx[-1])] = value
    else:
        parent[m.group(1)] = value


def translate_block(lang, items, field_hint):
    prompt = f"""Translate these English strings from a math puzzle website into {LANGS[lang]}.
Context: {field_hint}.
Rules:
- Return a JSON array with exactly {len(items)} strings, in the same order.
- Translate naturally for native readers; keep numbers, equations and symbols (→, +, -, ×, =) unchanged.
- Localize weekday names.
- Do not add explanations or commentary. Output JSON only.

{json.dumps(items, ensure_ascii=False)}"""
    for attempt in range(5):
        try:
            resp = client.chat.completions.create(
                model="gpt-5-mini",
                messages=[{"role": "system", "content": "You are a professional website translator. Output JSON only."},
                          {"role": "user", "content": prompt}],
                max_completion_tokens=2048,
                extra_body={"reasoning": {"effort": "low"}},
            )
            if not resp.choices:
                raise RuntimeError("empty choices")
            text = (resp.choices[0].message.content or "").strip()
            text = re.sub(r"^```(?:json)?\s*", "", text)
            text = re.sub(r"\s*```$", "", text)
            data = json.loads(text)
            if not isinstance(data, list) or len(data) != len(items):
                raise ValueError("array shape mismatch")
            if any(not isinstance(x, str) or not x.strip() for x in data):
                raise ValueError("empty translation")
            return data
        except Exception as e:  # noqa: BLE001
            print(f"[{lang}] attempt {attempt + 1}: {e}", flush=True)
            time.sleep(3 + attempt * 2)
    raise SystemExit(f"failed: {lang}")


def main():
    for lang, jobs in JOBS.items():
        path = CONTENT / f"guides.{lang}.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        for target, dotted, mode in jobs:
            root = data["hub"] if target == "hub" else data["pages"][target]
            if mode == "title":
                root["h1"] = root["title"]
                print(f"{lang}: copied title to {target}.h1", flush=True)
            elif mode == "questions":
                faq = resolve(root, dotted)
                src = [f["q"] for f in faq]
                out = translate_block(lang, src, "FAQ questions about the MathVoro math puzzle game")
                for f, q in zip(faq, out):
                    f["q"] = q
                print(f"{lang}: translated {len(out)} FAQ questions", flush=True)
            elif mode == "list":
                src = resolve(root, dotted)
                out = translate_block(lang, src, "a short explanatory list on a math puzzle guide page")
                set_value(root, dotted, out)
                print(f"{lang}: translated {len(out)} list items at {target}.{dotted}", flush=True)
            elif mode == "str":
                src = resolve(root, dotted)
                out = translate_block(lang, [src], "one paragraph of a math practice guide")
                set_value(root, dotted, out[0])
                print(f"{lang}: translated paragraph at {target}.{dotted}", flush=True)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")

    ar_path = CONTENT / "guides.ar.json"
    ar = json.loads(ar_path.read_text(encoding="utf-8"))
    raw = json.dumps(ar, ensure_ascii=False)
    if "الحساب الشعوري" in raw:
        ar_path.write_text(raw.replace("الحساب الشعوري", "الحساب الذهني"), encoding="utf-8")
        print("ar: fixed mental arithmetic terminology", flush=True)


if __name__ == "__main__":
    main()
