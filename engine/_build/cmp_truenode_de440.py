"""트루 노드 대조 — JPL DE440(Skyfield) 상태벡터로 승교점을 직접 계산해 엔진 값과 비교.

- 기준: DE440 달·지구 상태벡터(ICRF=J2000 적도) → 검증된 IAU1976 세차 → 날짜 적도 → 날짜 황도
        → h = r × v → Ω = atan2(h_x, −h_y) → (표시용으로 +Δψ)
- 엔진 값은 _build_node_cases.json (astro.js 를 크롬에서 실행해 얻은 값)
"""
import json, math, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import cmp_truenode as C
from ref import eph, ts, earth

D2R = math.pi / 180

def de440_node(jd_tt):
    t = ts.tt_jd(jd_tt)
    m = eph['moon'].at(t)
    e = earth.at(t)
    r = [a - b for a, b in zip(m.position.au, e.position.au)]
    v = [a - b for a, b in zip(m.velocity.au_per_d, e.velocity.au_per_d)]
    T = (jd_tt - 2451545.0) / 36525
    P = C.precession_matrix(T)
    req = C.mv(P, r); veq = C.mv(P, v)
    eps = C.mean_obliquity_deg(jd_tt) * D2R
    R = C.rot_x(-eps)
    re = C.mv(R, req); ve = C.mv(R, veq)
    hx = re[1] * ve[2] - re[2] * ve[1]
    hy = re[2] * ve[0] - re[0] * ve[2]
    om = math.degrees(math.atan2(hx, -hy)) % 360
    # 달 위치(날짜 황도, 평균) 도 같이
    lon = math.degrees(math.atan2(re[1], re[0])) % 360
    lat = math.degrees(math.asin(re[2] / math.sqrt(sum(x * x for x in re))))
    return om, lon, lat

def de440_apparent(jd_ut, key='moon'):
    from ref import apparent
    return apparent(jd_ut, key)

if __name__ == "__main__":
    eng = {x['lab']: x for x in json.load(open(sys.argv[1]))}
    rows = []
    print(f"{'날짜':20} {'엔진 노드(표시값)':>16} {'DE440 노드(표시값)':>18} {'차이':>10}")
    for lab, jd in [("1950", 2433447.500337), ("1988", 2447206.500647), ("2000", 2451544.500739),
                    ("2026", 2461376.5008), ("2040", 2466154.500807)]:
        om, lon, lat = de440_node(jd)
        nut = eng[[k for k in eng if k.startswith(lab)][0]]
        dpsi = nut['dpsiArcsec'] / 3600
        om_app = (om + dpsi) % 360
        e = eng[[k for k in eng if k.startswith(lab)][0]]
        d = ((e['nodeApparent'] - om_app + 180) % 360 - 180) * 3600
        print(f"{lab:20} {e['nodeApparent']:16.4f} {om_app:18.4f} {d:+10.1f}\"")
        rows.append(dict(lab=lab, engine=e['nodeApparent'], de440=om_app, diff_arcsec=round(d, 2),
                         moon_geom_lon=lon, moon_geom_lat=lat))
    print(json.dumps(rows, ensure_ascii=False, indent=1))
