#!/usr/bin/env python3
"""Add reciprocal internal links from the original guides to the new articles."""
import json
from pathlib import Path

CONTENT = Path(__file__).resolve().parent / "content"
LANGS = ["ar", "en", "es", "fr", "de", "pt", "tr", "hi", "id", "ja"]

# old guide -> most relevant new article
LINKS = {
    "how-to-solve-number-puzzles": "equation-puzzles",
    "math-puzzle-strategies": "logic-puzzles-for-adults",
    "mental-math-practice": "mental-math-tricks",
    "brain-training": "math-brain-teasers",
    "daily-math-practice": "number-puzzle-games-for-kids",
}


def main():
    for lang in LANGS:
        path = CONTENT / f"guides.{lang}.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        changed = 0
        for old, new in LINKS.items():
            page = data["pages"].get(old)
            if not page or new not in data["pages"]:
                continue
            related = page.setdefault("related", [])
            if new not in related:
                related.append(new)
                changed += 1
            # Keep the related block focused; four cards is the design limit.
            if len(related) > 4:
                del related[4:]
        path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(lang, "links added", changed)


if __name__ == "__main__":
    main()
