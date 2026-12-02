#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""해설 데이터 조립·검증.

data/interpretations/_parts/planet-*.json 을 모아 planets.json 을 만들고,
해설 규칙(문장 수·금지 어미·반복 문형)을 검사한다.

사용: python3 data/interpretations/build.py [--check-only]
"""
import json
import pathlib
import re
import sys

DATA = pathlib.Path(__file__).resolve().parent
BASE = DATA.parents[1]
PARTS = DATA / "_parts"

ORDER = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn",
         "uranus", "neptune", "pluto", "ascendant"]

SIGNS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra",
         "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"]

BANNED = ["습니다", "입니다", "하세요", "당신", "해주세요", "되세요"]


def sentences(text):
    return [s for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s]


def build():
    out = {
        "generated": "2026-12-02",
        "rule": "행성 10 + 상승궁 × 별자리 12 = 132조각. 조각마다 정석 의미(body) · 실생활(life) · 좋을 때(strong) · 흐릴 때(faint) · 한 줄 조언(advice)을 나눠 쓴다. 미래 예측·시기·수익·건강 단정 없음.",
        "bodies": ORDER,
        "schema": ["headline", "lead", "why", "body", "life", "strong", "faint", "advice", "shadow", "keywords"],
    }
    counts = {}
    for key in ORDER:
        p = PARTS / ("planet-%s.json" % key)
        part = json.loads(p.read_text(encoding="utf-8"))
        assert part["key"] == key, (p, part["key"])
        assert list(part["signs"]) == SIGNS, (key, list(part["signs"]))
        out[key] = {"label": part["label"], "glyph": part["glyph"],
                    "role": part["role"], "signs": part["signs"]}
        counts[key] = len(part["signs"])
    return out, counts


def check(out):
    errors = []
    seen = {}
    strong_open = {}
    faint_open = {}
    flds = ["headline", "lead", "why", "body", "life", "strong", "faint", "advice", "shadow"]
    for key in ORDER:
        body = out[key]
        for sign, piece in body["signs"].items():
            where = "%s/%s" % (key, sign)
            for f in flds:
                if not str(piece.get(f, "")).strip():
                    errors.append("%s: %s 비어 있음" % (where, f))
            joined = " ".join(str(piece[f]) for f in flds)
            for bad in BANNED:
                if bad in joined:
                    errors.append("%s: 금지 어미 '%s'" % (where, bad))
            n = len(sentences(" ".join(str(piece[f]) for f in
                                       ["lead", "why", "body", "life", "strong", "faint", "advice"])))
            if n < 8:
                errors.append("%s: 문장 %d개 (8개 이상 필요)" % (where, n))
            if len(piece["keywords"]) != 3:
                errors.append("%s: keywords %d개" % (where, len(piece["keywords"])))
            # 문형 반복 검사 — body 도입부와 강/흐림 도입절이 같은 문형이면 신호
            sig = piece["body"][:18]
            if sig in seen:
                errors.append("%s: body 도입부가 %s와 겹침" % (where, seen[sig]))
            seen[sig] = where
            strong_open[piece["strong"].split(",")[0][:12]] = strong_open.get(piece["strong"].split(",")[0][:12], 0) + 1
            faint_open[piece["faint"].split(",")[0][:12]] = faint_open.get(piece["faint"].split(",")[0][:12], 0) + 1
    for name, counter in (("강한 쪽", strong_open), ("흐린 쪽", faint_open)):
        for k, c in counter.items():
            if c > 12:
                errors.append("%s 도입절 '%s'가 %d번 반복" % (name, k, c))
    return errors


def check_extra():
    errors = []
    h = json.loads((DATA / "houses.json").read_text(encoding="utf-8"))
    if len(h["houses"]) != 12:
        errors.append("houses: 12개 아님")
    if len(h.get("signTemper", [])) != 12:
        errors.append("houses.signTemper: 12개 아님")
    for house in h["houses"]:
        joined = " ".join(str(house[f]) for f in
                          ["headline", "lead", "body", "life", "strong", "faint", "advice"])
        for bad in BANNED:
            if bad in joined:
                errors.append("house %s: 금지 어미 %s" % (house["n"], bad))
        n = len(sentences(joined))
        if n < 7:
            errors.append("house %s: 문장 %d개" % (house["n"], n))
    a = json.loads((DATA / "aspects.json").read_text(encoding="utf-8"))
    if len(a["aspects"]) != 5:
        errors.append("aspects: 5종 아님")
    if len(a["pairs"]) != 45:
        errors.append("aspects.pairs: 45쌍 아님 (%d)" % len(a["pairs"]))
    for k, v in a["aspects"].items():
        joined = " ".join(str(v[f]) for f in ["headline", "lead", "body", "life", "strong", "faint", "advice"])
        for bad in BANNED:
            if bad in joined:
                errors.append("aspect %s: 금지 어미 %s" % (k, bad))
        if len(sentences(joined)) < 7:
            errors.append("aspect %s: 문장 부족" % k)
    return errors


def main():
    out, counts = build()
    errs = check(out) + check_extra()
    if "--check-only" not in sys.argv:
        (DATA / "planets.json").write_text(
            json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    total = sum(counts.values())
    print("조각:", ", ".join("%s %d" % (k, v) for k, v in counts.items()))
    print("합계 %d조각 · 오류 %d" % (total, len(errs)))
    for e in errs[:40]:
        print(" -", e)
    sys.exit(1 if errs else 0)


if __name__ == "__main__":
    main()
