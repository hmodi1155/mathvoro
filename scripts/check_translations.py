#!/usr/bin/env python3
"""Validate MathVoro's 12-language home strings and guide content."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "scripts" / "content"
SITE = json.loads((CONTENT / "site.json").read_text(encoding="utf-8"))
LANGS = [item["code"] for item in SITE["languages"]]
NON_LATIN = {"ar", "hi", "ja", "ko", "zh-CN"}
LATIN_RUN = re.compile(r"[A-Za-z][A-Za-z'’-]*(?:\s+[A-Za-z][A-Za-z'’-]*){3,}")
EN_STOP = {
    "the", "and", "with", "this", "that", "your", "you", "what", "when", "why",
    "how", "from", "they", "are", "is", "of", "to", "for", "in", "an",
    "was", "were", "been", "can", "will", "not", "it", "as", "at", "by",
    "or", "has", "have", "had", "but", "their", "there", "which", "who", "we",
}

def shape(obj):
    if isinstance(obj, dict):
        return {key: shape(value) for key, value in obj.items()}
    if isinstance(obj, list):
        return [shape(value) for value in obj]
    if isinstance(obj, str):
        return "S"
    return obj

def walk(obj, path=""):
    if isinstance(obj, dict):
        for key, value in obj.items():
            yield from walk(value, f"{path}.{key}" if path else key)
    elif isinstance(obj, list):
        for index, value in enumerate(obj):
            yield from walk(value, f"{path}[{index}]")
    elif isinstance(obj, str):
        yield path, obj

def english_hits(text, lang):
    matches = list(LATIN_RUN.finditer(text))
    if lang in NON_LATIN:
        return [match.group(0) for match in matches if not match.group(0).startswith("MathVoro")]
    hits = []
    for match in matches:
        words = re.findall(r"[a-z]+", match.group(0).lower())
        if len(set(words) & EN_STOP) >= 3:
            hits.append(match.group(0))
    return hits

def main():
    problems = 0
    def report(message):
        nonlocal problems
        problems += 1
        print("ERROR", message)

    home_path = CONTENT / "home_strings.json"
    home = json.loads(home_path.read_text(encoding="utf-8"))
    expected_home_keys = set(home.get("en", {}))
    for lang in LANGS:
        strings = home.get(lang)
        if not isinstance(strings, dict):
            report(f"home strings: missing locale {lang}")
            continue
        if set(strings) != expected_home_keys:
            report(f"home strings {lang}: key mismatch (missing={sorted(expected_home_keys-set(strings))[:8]}, extra={sorted(set(strings)-expected_home_keys)[:8]})")
        for key, value in strings.items():
            if not isinstance(value, str) or not value.strip():
                report(f"home strings {lang}/{key}: empty or non-string")

    guides = {}
    for lang in LANGS:
        path = CONTENT / f"guides.{lang}.json"
        if not path.is_file():
            report(f"guides: missing file {path.name}")
            continue
        try:
            guides[lang] = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            report(f"guides {lang}: invalid JSON ({exc})")
    if "en" not in guides:
        report("guides: English reference file is missing")
    else:
        reference = guides["en"]
        expected_pages = set(reference.get("pages", {}))
        for lang, data in guides.items():
            if data.get("lang") != lang:
                report(f"guides {lang}: lang field is {data.get('lang')!r}")
            if shape(data.get("hub")) != shape(reference.get("hub")):
                report(f"guides {lang}: hub structure differs from English")
            pages = data.get("pages", {})
            if set(pages) != expected_pages:
                report(f"guides {lang}: page set differs (missing={sorted(expected_pages-set(pages))[:8]}, extra={sorted(set(pages)-expected_pages)[:8]})")
            if shape(pages) != shape(reference.get("pages", {})):
                report(f"guides {lang}: article structure differs from English")
            for where, text in walk(data):
                if not text.strip():
                    report(f"guides {lang}/{where}: empty string")
                    continue
                for hit in (english_hits(text, lang) if lang != "en" else []):
                    report(f"guides {lang}/{where}: likely untranslated English: {hit[:90]!r}")

    print(f"languages={len(LANGS)} guide_files={len(guides)} home_keys={len(expected_home_keys)} translation_problems={problems}")
    return 1 if problems else 0

if __name__ == "__main__":
    sys.exit(main())
