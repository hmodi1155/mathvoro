#!/usr/bin/env python3
"""Rebuild the guide descriptions that were damaged by over-trimming.

The English description is translated as complete, natural sentences rather
than generated from a fragment. The result may be slightly longer than a
snippet; Google will truncate it at a sentence boundary, which is preferable
to a grammatically incomplete clause.
"""
import json
import re
import time
from pathlib import Path

from openai import OpenAI

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "scripts" / "content"
LANG_NAMES = {
    "es": "Spanish", "fr": "French", "de": "German", "pt": "Portuguese",
    "tr": "Turkish", "hi": "Hindi (Devanagari)", "id": "Indonesian",
}
TARGETS = {
    "es": ["hub", "brain-training"],
    "fr": ["hub", "brain-training"],
    "de": ["brain-training"],
    "pt": ["hub"],
    "tr": ["hub", "brain-training"],
    "hi": ["brain-training"],
    "id": ["brain-training"],
}
LATIN = {"es", "fr", "de", "pt", "tr", "id"}
client = OpenAI()
EN = json.loads((CONTENT / "guides.en.json").read_text(encoding="utf-8"))


def translate(lang, title, desc):
    prompt = f"""Translate this English meta description for a math puzzle guide page into {LANG_NAMES[lang]}.
English title: {title}
English description: {desc}

Rules:
- Return 1-2 complete, natural sentences. Do not omit the main idea.
- Length may be 130-190 characters; completeness matters more than an exact count.
- Do not include the title or any title prefix.
- No quotes, clickbait or emojis. Return only the description text."""
    for attempt in range(6):
        try:
            resp = client.chat.completions.create(
                model="gpt-5-mini",
                messages=[{"role": "system", "content": "You are a professional SEO translator. Return only the requested text."},
                          {"role": "user", "content": prompt}],
                max_completion_tokens=2048,
                extra_body={"reasoning": {"effort": "low"}},
            )
            if not resp.choices:
                raise RuntimeError("empty choices")
            text = (resp.choices[0].message.content or "").strip().strip('"').strip()
            if lang in LATIN and text and text[0].islower():
                text = text[0].upper() + text[1:]
            if 110 <= len(text) <= 230 and text[-1] in ".!?।。":
                return text
            raise ValueError(f"bad length/ending: {len(text)} {text[-1:]!r}")
        except Exception as e:  # noqa: BLE001
            print(f"[{lang}] attempt {attempt + 1}: {e}", flush=True)
            time.sleep(2 + attempt)
    raise SystemExit(f"failed: {lang} {title}")


def main():
    for lang, keys in TARGETS.items():
        path = CONTENT / f"guides.{lang}.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        for key in keys:
            target = data["hub"] if key == "hub" else data["pages"][key]
            source = EN["hub"] if key == "hub" else EN["pages"][key]
            target["desc"] = translate(lang, source["title"], source["desc"])
            print(f"{lang}/{key}: {len(target['desc'])} chars | {target['desc'][:90]}", flush=True)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
