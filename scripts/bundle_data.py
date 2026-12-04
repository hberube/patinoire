#!/usr/bin/env python3
"""Bundle every data/*.json into data/all.json, one key per file name (without .json).

Served at https://hberube.github.io/patinoire/data/all.json for outside readers (e.g. a Gemini
Canvas page). Run just before data/ is committed. No timestamp is added on purpose, so an
unchanged bundle never creates a commit by itself.

Left out: users.json (PIN salts and hashes; 4-digit PINs are trivial to brute-force) and live.json
(local test copy only; the real one lives on the `live` branch).
"""
import json
import pathlib

DATA = pathlib.Path(__file__).resolve().parent.parent / "data"
OUT = DATA / "all.json"
SKIP = {"all.json", "users.json", "live.json"}


def main():
    bundle = {
        "_about": {
            "source": "https://hberube.github.io/patinoire/",
            "files": "each key is data/<key>.json",
            "liveScores": "https://raw.githubusercontent.com/hberube/patinoire/live/live.json",
        }
    }
    for path in sorted(DATA.glob("*.json")):
        if path.name in SKIP:
            continue
        try:
            bundle[path.stem] = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError) as e:
            print(f"bundle_data: skipped {path.name}: {e}")
    text = json.dumps(bundle, ensure_ascii=False, separators=(",", ":"))
    if not OUT.exists() or OUT.read_text(encoding="utf-8") != text:
        OUT.write_text(text, encoding="utf-8")
    print(f"bundle_data: {len(bundle) - 1} files, {len(text) // 1024} KB")


if __name__ == "__main__":
    main()
