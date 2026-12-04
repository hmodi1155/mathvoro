#!/usr/bin/env python3
"""Check guide translations for missing fields and untranslated English sentences."""
import json
import re
import sys
from pathlib import Path

CONTENT = Path(__file__).resolve().parent / "content"
LANGS = ["ar", "es", "fr", "de", "pt", "tr", "hi", "id", "ja"]
NON_LATIN = {"ar", "hi", "ja"}
NEW = [
    "math-brain-teasers",
    "mental-math-tricks",
    "number-puzzle-games-for-kids",
    "logic-puzzles-for-adults",
    "equation-puzzles",
]
LATIN_RUN = re.compile(r"[A-Za-z][A-Za-z'’-]*(?:\s+[A-Za-z][A-Za-z'’-]*){3,}")
# Function words that are common in English but rare in the other Latin-script targets.
EN_STOP = {
    "the", "and", "with", "this", "that", "your", "you", "what", "when", "why",
    "how", "from", "they", "are", "is", "of", "to", "for", "in", "an",
    "was", "were", "been", "can", "will", "not", "it", "as", "at", "by",
    "or", "has", "have", "had", "but", "their", "there", "which", "who", "we",
}


def shape(o):
    if isinstance(o, dict):
        return {k: shape(v) for k, v in o.items()}
    if isinstance(o, list):
        return [shape(v) for v in o]
    if isinstance(o, str):
        return "S"
    return o


def walk(o, path=""):
    if isinstance(o, dict):
        for k, v in o.items():
            yield from walk(v, f"{path}.{k}" if path else k)
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk(v, f"{path}[{i}]")
    elif isinstance(o, str):
        yield path, o


def english_hits(text, lang):
    if lang in NON_LATIN:
        return [m.group(0) for m in LATIN_RUN.finditer(text) if not m.group(0).startswith("MathVoro")]
    hits = []
    for m in LATIN_RUN.finditer(text):
        words = re.findall(r"[a-z]+", m.group(0).lower())
        if len(set(words) & EN_STOP) >= 2:
            hits.append(m.group(0))
    return hits


def main():
    en = json.loads((CONTENT / "guides.en.json").read_text(encoding="utf-8"))
    problems = 0
    for lang in LANGS:
        path = CONTENT / f"guides.{lang}.json"
        if not path.exists():
            print(f"{lang}: missing file")
            problems += 1
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        for slug in NEW:
            page = data["pages"].get(slug)
            if page is None:
                print(f"{lang}/{slug}: missing page")
                problems += 1
                continue
            if shape(page) != shape(en["pages"][slug]):
                print(f"{lang}/{slug}: shape mismatch")
                problems += 1
            for field, value in walk(page):
                if not value.strip():
                    print(f"{lang}/{slug}.{field}: empty")
                    problems += 1
                for text in english_hits(value, lang):
                    print(f"{lang}/{slug}.{field}: English? {text[:90]!r}")
                    problems += 1
    print("translation problems:", problems)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
