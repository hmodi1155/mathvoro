#!/usr/bin/env python3
"""Translate the remaining dynamic Arabic UI strings into 9 languages and
insert them into the extraDict object inside i18n.js.

Run after the guide/home translation jobs finish (the LLM proxy allows ~3
concurrent requests). Usage: python3 scripts/dynamic_strings.py [--workers 1]
"""
import argparse
import json
import os
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from openai import OpenAI

ROOT = Path(__file__).resolve().parent.parent
I18N = ROOT / "i18n.js"
CACHE = ROOT / "scripts" / "content" / "dynamic_strings.json"
LANGS = ["en", "es", "fr", "de", "pt", "tr", "hi", "id", "ja"]
LANG_NAMES = {
    "en": "English", "es": "Spanish", "fr": "French", "de": "German",
    "pt": "Portuguese", "tr": "Turkish", "hi": "Hindi", "id": "Indonesian",
    "ja": "Japanese",
}

STRINGS = [
    "أحسنت! اكتشفت الخطأ.",
    "أفضل سلسلة",
    "أوجد الخطأ",
    "اختر التصحيح.",
    "اختر الرمز أو العدد المشتبه فيه.",
    "اختر بديلًا للخانة المحددة.",
    "اختر خانة في المعادلة.",
    "افحص المعادلة وحدد موضع الخطأ.",
    "الإجابة غير مكتملة.",
    "الحل الصحيح:",
    "الشرح:",
    "الطرفان متساويان بعد تطبيق ترتيب العمليات.",
    "المحاولة 1 من 6",
    "المعادلة صحيحة",
    "انتهت المحاولات.",
    "تحقق من الإجابة",
    "رمز العملية المحدد هو سبب عدم تساوي الطرفين.",
    "لا يوجد خطأ، إجابتك صحيحة.",
    "هذا البديل لا يصحح المعادلة. حاول مرة أخرى.",
    "هذا العدد أو الناتج لا يحقق المساواة.",
    "هذا الموضع ليس الخطأ. ابحث عن موضع آخر.",
    "هناك خطأ في المعادلة؛ افحص الرموز والأعداد.",
    "يجب تنفيذ الضرب والقسمة قبل الجمع والطرح.",
]

client = OpenAI()


def translate(lang: str) -> dict:
    prompt = f"""You are a professional game localizer. Translate these UI strings of a math puzzle game ("Spot the Flaw" mode) from Arabic into {LANG_NAMES[lang]}.

Rules:
- Natural, concise game UI tone; keep punctuation (! . :) and mathematical meaning exact.
- Keep it short (these are buttons, labels, and feedback messages).
- "المحاولة 1 من 6" means "Attempt 1 of 6".
- Do not add explanations, only the translation.
- Return ONLY a JSON object whose keys are the original Arabic strings exactly as given, values are the translations.

Strings:
{json.dumps(STRINGS, ensure_ascii=False, indent=1)}"""
    for attempt in range(6):
        try:
            resp = client.chat.completions.create(
                model="gpt-5-mini",
                messages=[{"role": "user", "content": prompt}],
                reasoning_effort="low",
                max_completion_tokens=4096,
            )
            if not resp.choices:
                raise RuntimeError("empty choices")
            text = resp.choices[0].message.content or ""
            m = re.search(r"\{.*\}", text, re.S)
            data = json.loads(m.group(0))
            missing = [s for s in STRINGS if s not in data]
            if missing:
                raise RuntimeError(f"missing {len(missing)} keys")
            return {s: data[s].strip() for s in STRINGS}
        except Exception as e:  # noqa: BLE001
            print(f"[{lang}] attempt {attempt + 1} failed: {e}", flush=True)
            time.sleep(3 + attempt * 2)
    raise SystemExit(f"translation failed for {lang}")


def reuse_home_translations(translations: dict) -> dict:
    """Use the already-approved home-page translations for shared strings."""
    path = CACHE.parent / "home_strings.json"
    if not path.exists():
        return translations
    home = json.loads(path.read_text(encoding="utf-8"))
    for lang, values in translations.items():
        table = home.get(lang, {})
        for key in STRINGS:
            if table.get(key):
                values[key] = table[key]
    return translations


def insert_entries(translations: dict):
    src = I18N.read_text(encoding="utf-8")
    start = src.index("const extraDict=")
    brace = src.index("{", start)
    depth, end = 0, brace
    for i in range(brace, len(src)):
        if src[i] == "{":
            depth += 1
        elif src[i] == "}":
            depth -= 1
            if depth == 0:
                end = i
                break
    block = src[brace + 1:end]
    existing = set(re.findall(r"'([^']+)'\s*:", block))
    lines = []
    for s in STRINGS:
        if s in existing:
            continue
        # tr() indexes language arrays as LANGS (en first), not with Arabic.
        arr = [translations[l][s] for l in LANGS]
        key = s.replace("\\", "\\\\").replace("'", "\\'")
        body = ",".join("'" + v.replace("\\", "\\\\").replace("'", "\\'") + "'" for v in arr)
        lines.append(f"'{key}':[{body}],")
    if not lines:
        print("nothing to insert")
        return
    new_block = block.rstrip()
    if new_block and not new_block.endswith(","):
        new_block += ","
    new_block += "\n" + "\n".join(lines)
    I18N.write_text(src[:brace + 1] + new_block + src[end:], encoding="utf-8")
    print(f"inserted {len(lines)} entries into extraDict")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--workers", type=int, default=1)
    args = ap.parse_args()
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    done = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    todo = [l for l in LANGS if l not in done]
    print(f"cached: {len(done)} languages, todo: {len(todo)}", flush=True)
    with ThreadPoolExecutor(max_workers=args.workers) as ex:
        futures = {ex.submit(translate, l): l for l in todo}
        for fut in as_completed(futures):
            lang = futures[fut]
            done[lang] = fut.result()
            CACHE.write_text(json.dumps(done, ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"OK {lang} ({len(done)}/{len(LANGS)})", flush=True)
    done = reuse_home_translations(done)
    insert_entries(done)


if __name__ == "__main__":
    main()
