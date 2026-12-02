# _build — 개발 중 쓴 검증 도구 (배포물 아님)

`verify.py` 는 이 폴더 없이도 돌아갑니다(기준값은 `verify-cases.json` 에 들어 있음).
여기 있는 스크립트는 그 기준값을 **다시 만들거나**, JPL/DE440 대비 정확도를 재측정할 때 씁니다.

| 파일 | 역할 |
|---|---|
| `make_refs.py` | `verify-cases.json` 생성 — 케이스별 독립 UTC(zoneinfo/LMT) + Swiss Ephemeris 위치 |
| `swref.py` | Swiss Ephemeris 2.10.03 을 ctypes 로 호출하는 얇은 래퍼 |
| `ref.py` | JPL DE440(Skyfield) 겉보기 위치 레퍼런스 |
| `accuracy.py` | 엔진(파이썬 이식본) vs DE440 정확도 통계 |
| `core.py` | 초기 프로토타입(개발 기록용, 현재 엔진과 계수 절단 방식이 같음) |

## 필요한 것 (한 번만)

```bash
pip install --user skyfield numpy                       # DE440 레퍼런스
python3 -c "from skyfield.api import load; load.directory='.'; load('de440s.bsp')"   # 32MB

# Swiss Ephemeris: 빌드 도구가 없으면 미리 만든 wheel 에서 .so 만 꺼내 쓴다
pip download pyswisseph==2.10.3.2 --only-binary=:all: --python-version 311 \
    --platform manylinux2014_x86_64 --implementation cp --abi cp311 -d scratch
cd scratch && python3 -c "import zipfile,glob; zipfile.ZipFile(glob.glob('pyswisseph*.whl')[0]).extractall('sw')"
```

`swref.py` 의 `SO` 경로가 `scratch/sw/*.so` 를 가리킵니다. `.se1` 천체력 파일 없이 내장 Moshier
천체력을 쓰므로 행성 오차 ~1″ 수준이고, 이는 판정 기준(±60″)에 영향이 없습니다.

## 다시 만들기

```bash
python3 make_refs.py > /dev/null      # → refs.json
cp refs.json ../verify-cases.json
python3 accuracy.py                   # DE440 대비 통계
```

시간대 표 전수 검사(63개 존 × 1890~2045년 3일 간격 ≈ 119만 표본)는 `verify.py` 의
`zone_offset_seconds()` 를 반복 호출하는 짧은 스크립트로 돌렸고, 불일치 0건이었습니다.
