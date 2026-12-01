"""Build astro.js: inject the generated tables into src/astro.src.js.

    python3 tools/gen_tables.py > _build/tables.json
    python3 tools/build_astro.py

The output _engine/astro.js is self-contained (no data files, no network).
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "src", "astro.src.js")
OUT = os.path.join(HERE, "..", "astro.js")
TABLES = os.path.join(HERE, "..", "_build", "tables.json")


def main():
    data = json.load(open(TABLES, encoding="utf-8"))
    src = open(SRC, encoding="utf-8").read()
    payload = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    if "/*@DATA@*/" not in src:
        raise SystemExit("placeholder /*@DATA@*/ not found in src")
    out = src.replace("/*@DATA@*/", payload)
    open(OUT, "w", encoding="utf-8").write(out)
    print("wrote", OUT, len(out), "bytes")


if __name__ == "__main__":
    main()
