#!/usr/bin/env python3
"""Add a 'math Wordle' FAQ entry to the guide hub in all ten languages.

It targets a high-intent search term and explains the format honestly without
claiming any affiliation with Wordle.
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
Q = "Is MathVoro a math Wordle?"
A = ("It follows the same six-attempt, color-coded feedback idea as Wordle, "
     "but you guess a complete equation instead of a five-letter word. "
     "Everyone gets the same daily puzzle, and Genius, Quick Challenge and "
     "Spot the Flaw add more ways to play.")
client = OpenAI()


def translate(lang):
    prompt = f"""Translate this FAQ question and answer into {LANGS[lang]}.
Context: the free daily math puzzle game MathVoro.
Question: {Q}
Answer: {A}
Rules: natural website tone, keep "MathVoro" unchanged, keep mode names
(Genius, Quick Challenge, Spot the Flaw) recognizable, no extra commentary.
Return only a JSON object with exactly the keys "q" and "a"."""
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
            if not data.get("q") or not data.get("a"):
                raise ValueError("missing q/a")
            return {"q": data["q"].strip(), "a": data["a"].strip()}
        except Exception as e:  # noqa: BLE001
            print(f"[{lang}] attempt {attempt + 1}: {e}", flush=True)
            time.sleep(2 + attempt)
    raise SystemExit(f"failed: {lang}")


def main():
    en_path = CONTENT / "guides.en.json"
    en = json.loads(en_path.read_text(encoding="utf-8"))
    if not any(f["q"] == Q for f in en["hub"]["faq"]):
        en["hub"]["faq"].append({"q": Q, "a": A})
        en_path.write_text(json.dumps(en, ensure_ascii=False, indent=1), encoding="utf-8")
        print("en: FAQ added", flush=True)
    for lang, name in LANGS.items():
        path = CONTENT / f"guides.{lang}.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        if any("Wordle" in f["q"] for f in data["hub"]["faq"]):
            print(f"{lang}: already present", flush=True)
            continue
        entry = translate(lang)
        data["hub"]["faq"].append(entry)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{lang}: {entry['q'][:70]}", flush=True)


if __name__ == "__main__":
    main()
