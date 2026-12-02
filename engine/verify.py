#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""별빛 서재 출생차트 계산 엔진(astro.js) 검증 스크립트.

  python3 verify.py            # astro.js에 들어 있는 계수로 파이썬 재계산 → 기준값과 대조
  python3 verify.py --js       # 위 + astro.js 를 node 로 직접 실행해 파이썬 결과와 교차 확인

무엇을 검증하나
  1) 시간대 해석: astro.js 의 시간대 표가 IANA tzdata 가 주는 UTC 와 같은가 (기준값은 zoneinfo 로 독립 계산)
  2) 행성·달·명왕성·평균노드 황경: Swiss Ephemeris 2.10.03 (= astro.com·astro-seek 가 쓰는 라이브러리)
  3) 상승궁·MC·12하우스 커스프: 같은 기준
  4) 공개된 실제 출생차트(astrotheme / astro-seek)와의 대조

기준값은 verify.py 안에 상수로 박아 두었다(REFERENCE). 다시 만들려면 _build/make_refs.py 참고.
"""
import json
import math
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ASTRO_JS = os.path.join(HERE, 'astro.js')

D2R = math.pi / 180.0
R2D = 180.0 / math.pi
J2000 = 2451545.0
C_AUDAY = 173.1446327
JD_1890 = 2411368.5          # 1890-01-01T00:00Z


# =====================================================================
# 0. astro.js 에서 계수표(DATA)를 그대로 읽는다 — 배포본과 같은 숫자를 검증하기 위해
# =====================================================================
def load_data(path=ASTRO_JS):
    src = open(path, encoding='utf-8').read()
    i = src.index('var DATA = ') + len('var DATA = ')
    j = src.index('};\n', i)
    return json.loads(src[i:j + 1])


DATA = load_data()


# =====================================================================
# 1. astro.js 의 계산 로직을 파이썬으로 옮긴 것 (같은 식·같은 계수)
# =====================================================================
def norm360(x):
    x = math.fmod(x, 360.0)
    return x + 360.0 if x < 0 else x


def wrap180(x):
    x = norm360(x)
    return x - 360.0 if x > 180 else x


def sind(x):
    return math.sin(x * D2R)


def cosd(x):
    return math.cos(x * D2R)


def asind(x):
    return math.asin(max(-1.0, min(1.0, x))) * R2D


def atan2d(y, x):
    return math.atan2(y, x) * R2D


def julian_day(y, m, d, hh=0, mi=0, ss=0.0):
    day = d + (hh + mi / 60.0 + ss / 3600.0) / 24.0
    yy, mm = y, m
    if mm <= 2:
        yy -= 1
        mm += 12
    a = math.floor(yy / 100)
    b = 2 - a + math.floor(a / 4)
    return (math.floor(365.25 * (yy + 4716)) + math.floor(30.6001 * (mm + 1))
            + day + b - 1524.5)


def jd_to_date(jd):
    z = math.floor(jd + 0.5)
    f = jd + 0.5 - z
    a = z
    if z >= 2299161:
        alpha = math.floor((z - 1867216.25) / 36524.25)
        a = z + 1 + alpha - math.floor(alpha / 4)
    b = a + 1524
    c = math.floor((b - 122.1) / 365.25)
    dd = math.floor(365.25 * c)
    e = math.floor((b - dd) / 30.6001)
    day = b - dd - math.floor(30.6001 * e) + f
    month = e - 1 if e < 14 else e - 13
    year = c - 4716 if month > 2 else c - 4715
    di = math.floor(day)
    frac = (day - di) * 24
    hh = math.floor(frac)
    mi = math.floor((frac - hh) * 60)
    return dict(y=year, m=month, d=di, h=hh, mi=mi)


def decimal_year(jd):
    d = jd_to_date(jd)
    y0 = julian_day(d['y'], 1, 1)
    y1 = julian_day(d['y'] + 1, 1, 1)
    return d['y'] + (jd - y0) / (y1 - y0)


def zone_offset_seconds(zone, jdut):
    """해당 UT 시각의 UTC 오프셋(초)"""
    tab = DATA['tz'].get(zone)
    if tab is None:
        return None
    x = (jdut - JD_1890) * 1440      # 표의 시각 키는 '분' 단위
    if x < tab[0][0]:
        return tab[0][1]
    lo, hi = 0, len(tab) - 1
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if tab[mid][0] <= x:
            lo = mid
        else:
            hi = mid - 1
    return tab[lo][1]


def local_to_utc(zone, y, m, d, hh, mi, ss, lon):
    warnings = []
    if zone == 'LMT':
        off = (lon or 0) * 240.0
        return julian_day(y, m, d, hh, mi, ss) - off / 86400, off / 60.0, warnings
    if isinstance(zone, dict) and 'utcOffsetMinutes' in zone:
        off = zone['utcOffsetMinutes'] * 60.0
        return julian_day(y, m, d, hh, mi, ss) - off / 86400, off / 60.0, warnings
    base = julian_day(y, m, d, hh, mi, ss)
    cands = [zone_offset_seconds(zone, base - 1.5), zone_offset_seconds(zone, base),
             zone_offset_seconds(zone, base + 1.5)]
    uniq = []
    for c in cands:
        if c is None:
            return base, 0.0, ['unknown_zone']
        if c not in uniq:
            uniq.append(c)
    uniq.sort(reverse=True)
    for off in uniq:
        jd = base - off / 86400
        if zone_offset_seconds(zone, jd) == off:
            return jd, off / 60.0, warnings
    before = zone_offset_seconds(zone, base - 1.5)
    warnings.append('nonexistent_local_time')
    return base - before / 86400, before / 60.0, warnings


def delta_t_seconds(jdut):
    v = DATA['deltaT']['values']
    s = DATA['deltaT']['start']
    y = decimal_year(jdut)
    idx = y - s
    if idx <= 0:
        return v[0] + idx * (v[1] - v[0])
    if idx >= len(v) - 1:
        n = len(v) - 1
        slope = (v[n] - v[n - 1]) / 5.0
        return v[n] + (idx - n) * max(0.2, slope)
    i = int(math.floor(idx))
    f = idx - i
    return v[i] + f * (v[i + 1] - v[i])


def vsop_sum(planet, key, T, Tp):
    powers = DATA['vsop'][planet].get(key)
    if not powers:
        return 0.0
    total = 0.0
    for pw, arr in powers:
        s = 0.0
        for j in range(0, len(arr), 3):
            s += arr[j] * math.cos(arr[j + 1] * 1e-7 + arr[j + 2] * 1e-6 * T)
        total += s * Tp[pw]
    return total * 1e-7


def helio(planet, jdtt):
    T = (jdtt - J2000) / 365250.0
    Tp = [1, T, T * T, T ** 3, T ** 4, T ** 5]
    return dict(L=norm360(vsop_sum(planet, 'l', T, Tp) * R2D),
                B=vsop_sum(planet, 'b', T, Tp) * R2D,
                R=vsop_sum(planet, 'r', T, Tp))


def xyz(L, B, R):
    cb = cosd(B)
    return [R * cb * cosd(L), R * cb * sind(L), R * sind(B)]


def helio_xyz(planet, jdtt):
    h = helio(planet, jdtt)
    return xyz(h['L'], h['B'], h['R'])


def pluto_helio_j2000(jdtt):
    t = (jdtt - J2000) / 36525.0
    J = (34.35 + 3034.9057 * t) * D2R
    S = (50.08 + 1222.1138 * t) * D2R
    P = (238.96 + 144.9600 * t) * D2R
    sl = sb = sr = 0.0
    for row in DATA['pluto']:
        a = row[0] * J + row[1] * S + row[2] * P
        sa, ca = math.sin(a), math.cos(a)
        sl += row[3] * sa + row[4] * ca
        sb += row[5] * sa + row[6] * ca
        sr += row[7] * sa + row[8] * ca
    return dict(L=norm360(238.958116 + 144.9600 * t + sl * 1e-6),
                B=-3.908239 + sb * 1e-6, R=40.7241346 + sr * 1e-7)


def precess_j2000_to_date(L, B, jdtt):
    eps0 = 23.4392911
    alpha = atan2d(sind(L) * cosd(eps0) - math.tan(B * D2R) * sind(eps0), cosd(L))
    delta = asind(sind(B) * cosd(eps0) + cosd(B) * sind(eps0) * sind(L))
    T = (jdtt - J2000) / 36525.0
    zeta = (2306.2181 * T + 0.30188 * T ** 2 + 0.017998 * T ** 3) / 3600.0
    z = (2306.2181 * T + 1.09468 * T ** 2 + 0.018203 * T ** 3) / 3600.0
    th = (2004.3109 * T - 0.42665 * T ** 2 - 0.041833 * T ** 3) / 3600.0
    A = cosd(delta) * sind(alpha + zeta)
    Bm = cosd(th) * cosd(delta) * cosd(alpha + zeta) - sind(th) * sind(delta)
    Cc = sind(th) * cosd(delta) * cosd(alpha + zeta) + cosd(th) * sind(delta)
    alpha2 = norm360(atan2d(A, Bm) + z)
    delta2 = asind(Cc)
    eps = mean_obliquity(jdtt)
    cl = atan2d(sind(alpha2) * cosd(eps) + math.tan(delta2 * D2R) * sind(eps), cosd(alpha2))
    cb = asind(sind(delta2) * cosd(eps) - cosd(delta2) * sind(eps) * sind(alpha2))
    return dict(L=norm360(cl), B=cb, R=None)


def moon_geo(jdtt):
    t = (jdtt - J2000) / 36525.0
    t2, t3, t4 = t * t, t ** 3, t ** 4
    lp = 218.3164477 + 481267.88123421 * t - 0.0015786 * t2 + t3 / 538841 - t4 / 65194000
    D = 297.8501921 + 445267.1114034 * t - 0.0018819 * t2 + t3 / 545868 - t4 / 113065000
    M = 357.5291092 + 35999.0502909 * t - 0.0001536 * t2 + t3 / 24490000
    Mp = 134.9633964 + 477198.8675055 * t + 0.0087414 * t2 + t3 / 69699 - t4 / 14712000
    F = 93.2720950 + 483202.0175233 * t - 0.0036539 * t2 - t3 / 3526000 + t4 / 863310000
    A1 = 119.75 + 131.849 * t
    A2 = 53.09 + 479264.290 * t
    A3 = 313.45 + 481266.484 * t
    E = 1 - 0.002516 * t - 0.0000074 * t2
    E2 = E * E
    dr, mr, mpr, fr = D * D2R, M * D2R, Mp * D2R, F * D2R
    sl = sr = sb = 0.0
    for row in DATA['moonA']:
        arg = row[0] * dr + row[1] * mr + row[2] * mpr + row[3] * fr
        ef = 1.0 if row[1] == 0 else (E if abs(row[1]) == 1 else E2)
        sl += row[4] * ef * math.sin(arg)
        sr += row[5] * ef * math.cos(arg)
    for row in DATA['moonB']:
        arg = row[0] * dr + row[1] * mr + row[2] * mpr + row[3] * fr
        ef = 1.0 if row[1] == 0 else (E if abs(row[1]) == 1 else E2)
        sb += row[4] * ef * math.sin(arg)
    lp_r = lp * D2R
    sl += 3958 * math.sin(A1 * D2R) + 1962 * math.sin(lp_r - fr) + 318 * math.sin(A2 * D2R)
    sb += (-2235 * math.sin(lp_r) + 382 * math.sin(A3 * D2R)
           + 175 * math.sin(A1 * D2R - fr) + 175 * math.sin(A1 * D2R + fr)
           + 127 * math.sin(lp_r - mpr) - 115 * math.sin(lp_r + mpr))
    return dict(L=norm360(lp + sl * 1e-6), B=sb * 1e-6,
                R=(385000.56 + sr * 0.001) / 149597870.7)


def nutation(jdtt):
    T = (jdtt - J2000) / 36525.0
    D = 297.85036 + 445267.111480 * T - 0.0019142 * T ** 2 + T ** 3 / 189474
    M = 357.52772 + 35999.050340 * T - 0.0001603 * T ** 2 - T ** 3 / 300000
    Mp = 134.96298 + 477198.867398 * T + 0.0086972 * T ** 2 + T ** 3 / 56250
    F = 93.27191 + 483202.017538 * T - 0.0036825 * T ** 2 + T ** 3 / 327270
    Om = 125.04452 - 1934.136261 * T + 0.0020708 * T ** 2 + T ** 3 / 450000
    dr, mr, mpr, fr, orr = D * D2R, M * D2R, Mp * D2R, F * D2R, Om * D2R
    dpsi = deps = 0.0
    for row in DATA['nut']:
        arg = row[0] * dr + row[1] * mr + row[2] * mpr + row[3] * fr + row[4] * orr
        dpsi += (row[5] + row[6] * T) * math.sin(arg)
        deps += (row[7] + row[8] * T) * math.cos(arg)
    return dict(dpsi=dpsi * 1e-4 / 3600, deps=deps * 1e-4 / 3600)


def mean_obliquity(jdtt):
    u = (jdtt - J2000) / 36525.0 / 100.0
    return (84381.448 - 4680.93 * u - 1.55 * u ** 2 + 1999.25 * u ** 3 - 51.38 * u ** 4
            - 249.67 * u ** 5 - 39.05 * u ** 6 + 7.12 * u ** 7 + 27.87 * u ** 8
            + 5.79 * u ** 9 + 2.45 * u ** 10) / 3600.0


def gmst(jdut):
    T = (jdut - J2000) / 36525.0
    return norm360(280.46061837 + 360.98564736629 * (jdut - J2000)
                   + 0.000387933 * T * T - T ** 3 / 38710000)


_earth_cache = {}


def earth_state(jdtt):
    if _earth_cache.get('jd') == jdtt:
        return _earth_cache
    p = helio_xyz('earth', jdtt)
    p1 = helio_xyz('earth', jdtt - 0.5)
    p2 = helio_xyz('earth', jdtt + 0.5)
    _earth_cache.clear()
    _earth_cache.update(jd=jdtt, pos=p, vel=[p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]])
    return _earth_cache


def helio_of(key, jdtt):
    if key == 'sun':
        return [0.0, 0.0, 0.0]
    if key == 'pluto':
        h = pluto_helio_j2000(jdtt)
        p = precess_j2000_to_date(h['L'], h['B'], jdtt)
        return xyz(p['L'], p['B'], h['R'])
    return helio_xyz(key, jdtt)


def apparent_geo(key, jdtt, nut):
    if key == 'moon':
        m = moon_geo(jdtt)
        return dict(lon=norm360(m['L'] + nut['dpsi']), lat=m['B'], dist=m['R'])
    e = earth_state(jdtt)
    p0 = helio_of(key, jdtt)
    d0 = math.dist(p0, e['pos'])
    p = helio_of(key, jdtt - d0 / C_AUDAY)
    d = [p[i] - e['pos'][i] for i in range(3)]
    r = math.sqrt(sum(x * x for x in d))
    u = [d[i] / r + e['vel'][i] / C_AUDAY for i in range(3)]
    r2 = math.sqrt(sum(x * x for x in u))
    u = [x / r2 for x in u]
    return dict(lon=norm360(atan2d(u[1], u[0]) + nut['dpsi']), lat=asind(u[2]), dist=r2)


def mean_node(jdtt):
    T = (jdtt - J2000) / 36525.0
    return norm360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T
                   + T ** 3 / 467441 - T ** 4 / 60616000)


def rise_set_arc(lon, eps, phi):
    dec = asind(sind(eps) * sind(lon))
    t = -math.tan(phi * D2R) * math.tan(dec * D2R)
    if t <= -1 or t >= 1:
        return None
    return math.degrees(math.acos(t))


def placidus(ramc, eps, phi):
    mc = norm360(atan2d(sind(ramc), cosd(ramc) * cosd(eps)))

    def east_ha(lon):
        alpha = norm360(atan2d(sind(lon) * cosd(eps), cosd(lon)))
        return norm360(alpha - ramc)

    def solve(lo, hi, frac):
        if hi <= lo:
            hi += 360.0
        d = 1e-4
        if hi - lo < 4 * d:
            return None
        a, b = lo + d, hi - d

        def f(L):
            s = rise_set_arc(norm360(L), eps, phi)
            if s is None:
                return None
            return east_ha(norm360(L)) - frac(s)

        flo, fhi = f(a), f(b)
        if flo is None or fhi is None or (flo > 0) == (fhi > 0):
            return None
        for _ in range(60):
            mid = (a + b) / 2
            fm = f(mid)
            if fm is None:
                return None
            if (fm > 0) == (flo > 0):
                a, flo = mid, fm
            else:
                b = mid
        return norm360((a + b) / 2)

    ic = norm360(mc + 180)
    asc = solve(mc, mc + 180, lambda s: s)
    if asc is None:
        return None
    c11 = solve(mc, asc, lambda s: s / 3)
    c12 = solve(mc, asc, lambda s: 2 * s / 3)
    span2 = norm360(ic - asc)
    c2 = solve(asc, asc + span2, lambda s: s + (180 - s) / 3)
    c3 = solve(asc, asc + span2, lambda s: s + 2 * (180 - s) / 3)
    if None in (c11, c12, c2, c3):
        return None
    return dict(mc=mc, asc=asc, ramc=ramc,
                cusps=[asc, c2, c3, ic, norm360(c11 + 180), norm360(c12 + 180),
                       norm360(asc + 180), norm360(c2 + 180), norm360(c3 + 180), mc, c11, c12])


def compute_chart(y, m, d, h, mi, s=0, lat=None, lon=None, zone='Asia/Seoul'):
    jdut, off, warns = local_to_utc(zone, y, m, d, h, mi, s, lon)
    dT = delta_t_seconds(jdut)
    jdtt = jdut + dT / 86400.0
    nut = nutation(jdtt)
    eps = mean_obliquity(jdtt) + nut['deps']
    out = dict(jdut=jdut, jdtt=jdtt, offsetMinutes=off, warnings=warns, deltaT=dT,
               utc=jd_to_date(jdut))
    planets = {}
    for key in ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn',
                'uranus', 'neptune', 'pluto']:
        planets[key] = apparent_geo(key, jdtt, nut)['lon']
    out['planets'] = planets
    out['node'] = mean_node(jdtt)
    ramc = norm360(gmst(jdut) + lon + nut['dpsi'] * cosd(eps))
    ph = placidus(ramc, eps, lat)
    out['houses'] = ph
    return out


SIGNS = ['양자리', '황소자리', '쌍둥이자리', '게자리', '사자자리', '처녀자리',
         '천칭자리', '전갈자리', '사수자리', '염소자리', '물병자리', '물고기자리']
BODY_KO = dict(sun='태양', moon='달', mercury='수성', venus='금성', mars='화성',
               jupiter='목성', saturn='토성', uranus='천왕성', neptune='해왕성', pluto='명왕성')


def fmt(lon):
    lon = norm360(lon)
    si = int(lon // 30)
    deg = lon - si * 30
    dd = int(deg)
    mm = int((deg - dd) * 60)
    return f"{dd:2d}°{mm:02d}' {SIGNS[si]}"


def arcsec(a, b):
    return wrap180(a - b) * 3600.0


# =====================================================================
# 2. 기준값 (verify-cases.json)
# =====================================================================
CASES = json.load(open(os.path.join(HERE, 'verify-cases.json'), encoding='utf-8'))
PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus',
           'neptune', 'pluto']

TOL_PLANET_ARCSEC = 60.0      # 1분
TOL_ANGLE_ARCSEC = 60.0
TOL_PUBLISHED_ARCMIN = 1.0    # 공개 차트는 1분 단위로 표시되므로 ±1분 허용


def main():
    failures = []
    print('=' * 78)
    print('별빛 서재 astro.js 검증 —', len(CASES), '건')
    print('=' * 78)

    # ---- 표 1: 시간대 해석 -------------------------------------------
    print('\n[표 1] 지역시각 → UT 해석 (기준: IANA tzdata / zoneinfo)')
    print(f"{'케이스':24s}{'지역시각':18s}{'엔진이 해석한 UT':24s}{'오프셋':>8s}   판정")
    for c in CASES:
        lat, lon = c['lat'], c['lon']
        r = compute_chart(c['y'], c['m'], c['d'], c['h'], c['mi'], c.get('s', 0),
                          lat=lat, lon=lon, zone=c['zone'])
        u = r['utc']
        ut_txt = f"{u['y']}-{u['m']:02d}-{u['d']:02d} {u['h']:02d}:{u['mi']:02d} UT"
        diff_min = (r['jdut'] - c['utcJd']) * 1440
        ok = abs(diff_min) < 0.05 and abs(r['offsetMinutes'] - c['offsetMinutes']) < 0.05
        if not ok:
            failures.append(f"{c['id']}: UT 불일치 {diff_min:+.2f}분")
        local_txt = f"{c['y']}-{c['m']:02d}-{c['d']:02d} {c['h']:02d}:{c['mi']:02d}"
        print(f"{c['label'][:24]:24s}{local_txt:18s}{ut_txt:24s}{r['offsetMinutes']:+8.0f}분"
              f"   {'일치' if ok else '불일치'}")

    # ---- 표 2: 행성 황경 (Swiss Ephemeris 대조) -----------------------
    print('\n[표 2] 행성 황경 차이 — astro.js vs Swiss Ephemeris 2.10.03 (단위: 각초, +는 우리가 큼)')
    header = f"{'케이스':14s}" + ''.join(f"{BODY_KO[p]:>9s}" for p in PLANETS) + f"{'노드':>9s}"
    print(header)
    worst = (0.0, None, None)
    for c in CASES:
        r = compute_chart(c['y'], c['m'], c['d'], c['h'], c['mi'], c.get('s', 0),
                          lat=c['lat'], lon=c['lon'], zone=c['zone'])
        row = f"{c['id']:14s}"
        for p in PLANETS:
            d = arcsec(r['planets'][p], c['swisseph']['planets'][p])
            if abs(d) > abs(worst[0]):
                worst = (d, c['id'], p)
            row += f"{d:9.1f}"
        d = arcsec(r['node'], c['swisseph']['node'])
        row += f"{d:9.1f}"
        if abs(d) > abs(worst[0]):
            worst = (d, c['id'], 'node')
        print(row)
    print(f"  최대 |차이|: {worst[0]:+.1f}\" ({worst[1]} {BODY_KO.get(worst[2], worst[2])})"
          f"  — 허용 {TOL_PLANET_ARCSEC:.0f}\"")
    if abs(worst[0]) > TOL_PLANET_ARCSEC:
        failures.append(f"행성 오차 초과: {worst}")

    # ---- 표 3: 상승궁·하우스 (Swiss Ephemeris 대조) --------------------
    print('\n[표 3] 상승궁·MC·12하우스 커스프 차이 — vs Swiss Ephemeris (각초)')
    print(f"{'케이스':14s}{'ASC':>9s}{'MC':>9s}" + ''.join(f"{str(i+1)+'하우스':>8s}" for i in range(12)) + f"{'최대':>8s}")
    worst3 = (0.0, None)
    for c in CASES:
        r = compute_chart(c['y'], c['m'], c['d'], c['h'], c['mi'], c.get('s', 0),
                          lat=c['lat'], lon=c['lon'], zone=c['zone'])
        h = r['houses']
        if h is None:
            print(f"{c['id']:14s}  (플라시두스 정의 불가)")
            continue
        ds = [arcsec(h['asc'], c['swisseph']['asc']), arcsec(h['mc'], c['swisseph']['mc'])]
        cds = [arcsec(h['cusps'][i], c['swisseph']['cusps'][i]) for i in range(12)]
        mx = max(abs(x) for x in ds + cds)
        if mx > worst3[0]:
            worst3 = (mx, c['id'])
        print(f"{c['id']:14s}{ds[0]:9.1f}{ds[1]:9.1f}" + ''.join(f"{x:8.1f}" for x in cds) + f"{mx:8.1f}")
    print(f"  최대 |차이|: {worst3[0]:.1f}\" ({worst3[1]})  — 허용 {TOL_ANGLE_ARCSEC:.0f}\"")
    if worst3[0] > TOL_ANGLE_ARCSEC:
        failures.append(f"하우스 오차 초과: {worst3}")

    # ---- 표 4: 공개 차트 대조 ----------------------------------------
    print('\n[표 4] 공개된 실제 출생차트와 대조 (공개값은 1분 단위 표시)')
    print(f"{'케이스':14s}{'':4s}{'우리 계산':>22s}{'공개값':>16s}{'차이':>9s}")
    for c in CASES:
        p = c.get('published')
        if not p:
            continue
        r = compute_chart(c['y'], c['m'], c['d'], c['h'], c['mi'], c.get('s', 0),
                          lat=c['lat'], lon=c['lon'], zone=c['zone'])
        h = r['houses']
        for label, ours, ref in (('태양', r['planets']['sun'], p['sunLon']),
                                 ('달', r['planets']['moon'], p['moonLon']),
                                 ('상승궁', h['asc'] if h else None, p['ascLon'])):
            if ours is None:
                continue
            dmin = wrap180(ours - ref) * 60
            ours_txt = fmt(ours)
            ref_txt = p['sun'] if label == '태양' else (p['moon'] if label == '달' else p['asc'])
            mark = '' if abs(dmin) <= TOL_PUBLISHED_ARCMIN else '  <-- 확인 필요'
            if label == '태양':
                print(f"{c['id']:14s}{label:4s}{ours_txt:>22s}{ref_txt:>16s}{dmin:+8.1f}'{mark}")
            else:
                print(f"{'':14s}{label:4s}{ours_txt:>22s}{ref_txt:>16s}{dmin:+8.1f}'{mark}")
            if abs(dmin) > TOL_PUBLISHED_ARCMIN:
                failures.append(f"{c['id']} {label}: 공개값과 {dmin:+.1f}분 차이")
        print(f"{'':14s}출처: {p['site']} / {p['name']}  {p['url']}")
        print()

    # ---- 표 5: (선택) astro.js 실행 결과와 파이썬 재계산의 일치 --------
    if '--js' in sys.argv:
        run_js_check(failures)

    print('\n' + '=' * 78)
    if failures:
        print('실패', len(failures), '건')
        for f in failures:
            print('  -', f)
        return 1
    print('모든 검증 통과')
    return 0


def run_js_check(failures):
    print('\n[표 5] astro.js 를 node 로 실행한 값 vs 이 스크립트의 파이썬 재계산 (각초)')
    node = os.environ.get('NODE') or 'node'
    try:
        subprocess.run([node, '--version'], capture_output=True, check=True)
    except Exception:
        print('  node 가 없어 건너뜀 (NODE 환경변수로 경로 지정 가능)')
        return
    js = '''
const Astro = require(process.argv[2]);
const cases = JSON.parse(require('fs').readFileSync(process.argv[3], 'utf8'));
const out = cases.map(c => {
  const r = Astro.computeChart({y:c.y, m:c.m, d:c.d, h:c.h, mi:c.mi, s:c.s||0,
                                lat:c.lat, lon:c.lon, zone:c.zone});
  const o = {id:c.id, jdut:r.birth.jdUT, planets:{}, node:r.node.lon};
  r.planets.forEach(p => o.planets[p.key] = p.lon);
  if (r.angles) { o.asc = r.angles.asc.lon; o.mc = r.angles.mc.lon; o.cusps = r.houses.map(h=>h.cusp); }
  return o;
});
console.log(JSON.stringify(out));
'''
    path = os.path.join(HERE, '_build', 'jscheck.js')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(js)
    cases_path = os.path.join(HERE, '_build', 'cases-min.json')
    json.dump(CASES, open(cases_path, 'w', encoding='utf-8'), ensure_ascii=False)
    res = subprocess.run([node, path, ASTRO_JS, cases_path], capture_output=True, text=True)
    if res.returncode != 0:
        print('  node 실행 실패:', res.stderr[:300])
        failures.append('node 실행 실패')
        return
    data = {d['id']: d for d in json.loads(res.stdout)}
    worst = 0.0
    for c in CASES:
        d = data[c['id']]
        r = compute_chart(c['y'], c['m'], c['d'], c['h'], c['mi'], c.get('s', 0),
                          lat=c['lat'], lon=c['lon'], zone=c['zone'])
        diffs = [abs(arcsec(r['planets'][p], d['planets'][p])) for p in PLANETS]
        if 'asc' in d and r['houses']:
            diffs.append(abs(arcsec(r['houses']['asc'], d['asc'])))
        mx = max(diffs)
        worst = max(worst, mx)
        print(f"  {c['id']:14s} 최대 {mx:6.3f}\"")
    print(f'  최대 불일치 {worst:.3f}" (같은 계수·같은 식이므로 0.001" 수준이면 정상)')
    if worst > 0.05:
        failures.append(f'JS/파이썬 불일치 {worst:.3f}"')


if __name__ == '__main__':
    sys.exit(main())
