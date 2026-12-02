"""트루 노드 검증 — JPL Horizons(DE441) 달 궤도요소의 승교점과 대조.

Horizons 는 J2000 황도 기준 GEOMETRIC 궤도요소를 준다. 우리 엔진 값은 '날짜 황도' 기준이므로
① Horizons 요소 → 직교좌표(J2000 황도) → J2000 적도 → IAU1976 세차 → 날짜 적도 → 날짜 황도
   로 옮긴 뒤 승교점을 다시 계산해 비교한다.
② 세차 변환은 Meeus 21.b 예제로 자체 검증한다.
"""
import json, math, sys, urllib.request, urllib.parse

D2R = math.pi / 180.0
EPS0 = 23.4392911

def mm(A, B):
    return [[sum(A[i][k] * B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]

def mv(M, v):
    return [sum(M[i][k] * v[k] for k in range(3)) for i in range(3)]

def rot_x(a):
    c, s = math.cos(a), math.sin(a)
    return [[1, 0, 0], [0, c, -s], [0, s, c]]

def rot_z(a):
    c, s = math.cos(a), math.sin(a)
    return [[c, -s, 0], [s, c, 0], [0, 0, 1]]

def rot_y(a):
    c, s = math.cos(a), math.sin(a)
    return [[c, 0, s], [0, 1, 0], [-s, 0, c]]

def precession_matrix(T):
    """J2000 적도 → 날짜 적도 (IAU 1976, Meeus 21.2 각)."""
    zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T ** 3) / 3600 * D2R
    z = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T ** 3) / 3600 * D2R
    th = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T ** 3) / 3600 * D2R
    return mm(rot_z(z), mm(rot_y(-th), rot_z(zeta)))

def mean_obliquity_deg(jd_tt):
    """엔진(astro.js)과 같은 IAU 1980 식."""
    u = (jd_tt - 2451545.0) / 36525 / 100
    e = (84381.448 - 4680.93 * u - 1.55 * u ** 2 + 1999.25 * u ** 3 - 51.38 * u ** 4
         - 249.67 * u ** 5 - 39.05 * u ** 6 + 7.12 * u ** 7 + 27.87 * u ** 8
         + 5.79 * u ** 9 + 2.45 * u ** 10)
    return e / 3600

def self_test():
    # Meeus 예제 21.b : 2000.0 알파=2h44m12.975s 델타=+49°13'39.9" → 2028-11-13.19 TT
    a = (2 + 44 / 60 + 12.975 / 3600) * 15 * D2R
    d = (49 + 13 / 60 + 39.9 / 3600) * D2R
    v = [math.cos(d) * math.cos(a), math.cos(d) * math.sin(a), math.sin(d)]
    jd = 2462088.69
    T = (jd - 2451545.0) / 36525
    w = mv(precession_matrix(T), v)
    ra = math.atan2(w[1], w[0]) / D2R / 15
    de = math.asin(w[2]) / D2R
    return ra, de   # 기대: 2h46m11.331s, +49°20'54.54"

def horizons_omega(jd_tdb):
    q = {
        "format": "text", "COMMAND": "'301'", "OBJ_DATA": "'NO'", "MAKE_EPHEM": "'YES'",
        "EPHEM_TYPE": "'ELEMENTS'", "CENTER": "'500@399'",
        "START_TIME": f"'JD {jd_tdb:.6f}'", "STOP_TIME": f"'JD {jd_tdb + 0.001:.6f}'",
        "STEP_SIZE": "'1'", "REF_PLANE": "'ECLIPTIC'", "OUT_UNITS": "'AU-D'",
    }
    url = "https://ssd.jpl.nasa.gov/api/horizons.api?" + urllib.parse.urlencode(q)
    txt = urllib.request.urlopen(url, timeout=60).read().decode("utf-8", "replace")
    lines = txt.splitlines()
    for i, ln in enumerate(lines):
        if "OM=" in ln:
            om = float(ln.split("OM=")[1].split()[0])
            blob = ln
            if "IN=" in ln:
                inc = float(ln.split("IN=")[1].split()[0])
            else:
                inc = float(lines[i - 1].split("IN=")[1].split()[0])
            return om, inc
    raise RuntimeError(txt[:800])

def omega_to_date(om_j2000_deg, jd_tt):
    """J2000 황도 승교점 → 날짜 황도 승교점(평균)."""
    om = om_j2000_deg * D2R
    v_ecl = [math.cos(om), math.sin(om), 0.0]
    v_equ = mv(rot_x(EPS0 * D2R), v_ecl)                      # 황도 → 적도
    T = (jd_tt - 2451545.0) / 36525
    v_equ2 = mv(precession_matrix(T), v_equ)                  # 세차
    v_ecl2 = mv(rot_x(-mean_obliquity_deg(jd_tt) * D2R), v_equ2)  # 적도 → 날짜 황도
    return math.atan2(v_ecl2[1], v_ecl2[0]) / D2R % 360

if __name__ == "__main__":
    ra, de = self_test()
    print(f"[세차 자체검증] Meeus 21.b → RA {int(ra)}h{int(ra%1*60)}m{(ra%1*60%1)*60:.3f}s  Dec {de:.2f}°  (기대 2h46m11.331s / +49.3440°)")
    cases = json.load(open(sys.argv[1]))
    print(f"{'날짜':22} {'엔진 노드(평균, 날짜황도)':>22} {'Horizons Ω→날짜황도':>20} {'차이':>10}")
    out = []
    prev = None
    for c in cases:
        om, inc = horizons_omega(c["jdTT"])
        conv = omega_to_date(om, c["jdTT"])
        diff = ((c["nodeMean"] - conv + 180) % 360) - 180
        d_arcsec = diff * 3600
        print(f"{c['lab']:12} {c['nodeMean']:22.5f} {conv:20.5f} {d_arcsec:+10.1f}\"")
        out.append(dict(c, horizons_OM=om, horizons_inc=inc, omega_date=conv, diff_arcsec=round(d_arcsec, 2)))
    print(json.dumps(out, ensure_ascii=False, indent=1))
