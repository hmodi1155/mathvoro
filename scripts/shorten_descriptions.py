#!/usr/bin/env python3
"""Trim guide meta descriptions that exceed the useful SERP length.

The cut is made at a sentence or clause boundary, never mid-word, so the
visible snippet remains grammatical. If no clean boundary exists above 90
characters, the full description is kept: Google will truncate it, but the
page still has a complete, readable sentence for users and crawlers.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "scripts" / "content"
LANGS = ["ar", "en", "es", "fr", "de", "pt", "tr", "hi", "id", "ja"]
MAX_KEEP = 165
LIMIT = 160
MIN_LEN = 90


def shorten(text: str) -> str:
    if len(text) <= MAX_KEEP:
        return text
    sentences = re.split(r"(?<=[.!?。])\s+", text)
    first = sentences[0].strip()
    if len(first) >= MIN_LEN and first[-1] in ".!?。":
        return first
    out = text[:LIMIT]
    clauses = list(re.finditer(r"[,;:،]\s", out))
    if clauses:
        cut = out[: clauses[-1].start()].rstrip()
        if len(cut) >= MIN_LEN:
            return cut + "."
    return text


def main():
    for lang in LANGS:
        path = CONTENT / f"guides.{lang}.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        changed = 0
        for target in [data["hub"]] + list(data["pages"].values()):
            new = shorten(target["desc"])
            if new != target["desc"]:
                print(f"{lang}: {len(target['desc'])} -> {len(new)} | {new[:90]}", flush=True)
                target["desc"] = new
                changed += 1
        if changed:
            path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{lang}: {changed} descriptions updated", flush=True)


if __name__ == "__main__":
    main()
