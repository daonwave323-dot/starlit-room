"""Build the reference dataset used by verify.py.

For each case:
  - independent UTC from IANA tzdata (Python zoneinfo) or LMT = lon*4 min
  - Swiss Ephemeris 2.10.03 positions at that UTC (the library astro.com / astro-seek use)
  - published chart values (site + URL) where they exist
"""
import json, os
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
import swref
import core as C

CASES = [
    dict(id='cusp-mar', label='경계일 ① 3월 20일생', y=1976, m=3, d=20, h=22, mi=41, s=0,
         lat=33.4484, lon=-112.0740, zone='America/Phoenix',
         place='Phoenix, AZ, 미국',
         published=dict(site='astrotheme', url='https://www.astrotheme.com/astrology/Chester_Bennington',
                        name='Chester Bennington', sun="0°44' 양자리", asc="21°54' 전갈자리", moon="11°12' 사수자리")),
    dict(id='cusp-nov', label='경계일 ② 11월 22일생', y=1984, m=11, d=22, h=3, mi=0, s=0,
         lat=40.7128, lon=-74.0060, zone='America/New_York',
         place='New York, NY, 미국',
         published=dict(site='astrotheme', url='https://www.astrotheme.com/astrology/Scarlett_Johansson',
                        name='Scarlett Johansson', sun="0°12' 사수자리", asc="13°52' 천칭자리", moon="21°46' 전갈자리")),
    dict(id='obama', label='공개 인물 ① (1961, 하와이)', y=1961, m=8, d=4, h=19, mi=24, s=0,
         lat=21.3, lon=-157.86666666666667, zone='Pacific/Honolulu',
         place='Honolulu, HI, 미국',
         published=dict(site='astrotheme + astro-seek', url='https://www.astrotheme.com/astrology/Barack_Obama',
                        name='Barack Obama', sun="12°33' 사자자리", asc="18°03' 물병자리", moon="3°21' 쌍둥이자리"),
         exact=dict(site='astro-seek (Swiss Ephemeris)',
                    url='https://www.astro-seek.com/birth-chart/barack-obama-horoscope',
                    planets=dict(sun=132.54792028359, moon=63.35733628125, mercury=122.33159332813,
                                 venus=91.789367127344, mars=172.57655047109, jupiter=300.85859547109,
                                 saturn=295.33070752891, uranus=145.27069952422, neptune=218.60584284609,
                                 pluto=156.97791666094),
                    node=147.89257659844,
                    cusps=[318.04582657608, 355.90055382554, 30.292002243187, 58.887827282182,
                           83.975985362369, 109.01767714359, 138.04582657608, 175.90055382554,
                           210.292002243187, 238.887827282182, 263.975985362369, 289.01767714359])),
    dict(id='gates', label='공개 인물 ② (1955, 워싱턴주)', y=1955, m=10, d=28, h=22, mi=0, s=0,
         lat=47.6062, lon=-122.3321, zone='America/Los_Angeles',
         place='Seattle, WA, 미국',
         published=dict(site='astrotheme', url='https://www.astrotheme.com/astrology/Bill_Gates',
                        name='Bill Gates', sun="5°02' 전갈자리", asc="26°58' 게자리", moon="8°15' 양자리")),
    dict(id='monroe', label='공개 인물 ③ (1926, 캘리포니아)', y=1926, m=6, d=1, h=9, mi=30, s=0,
         lat=34.0522, lon=-118.2437, zone='America/Los_Angeles',
         place='Los Angeles, CA, 미국',
         published=dict(site='astrotheme', url='https://www.astrotheme.com/astrology/Marilyn_Monroe',
                        name='Marilyn Monroe', sun="10°27' 쌍둥이자리", asc="13°04' 사자자리", moon="19°06' 물병자리")),
    dict(id='einstein', label='공개 인물 ④ (1879, LMT)', y=1879, m=3, d=14, h=11, mi=30, s=0,
         lat=48.4, lon=10.0, zone='LMT',
         place='Ulm, 독일 (동경 10°)',
         published=dict(site='astrotheme', url='https://www.astrotheme.com/astrology/Albert_Einstein',
                        name='Albert Einstein', sun="23°30' 물고기자리", asc="11°38' 게자리", moon="14°32' 사수자리")),
    dict(id='kr-1988dst', label='한국 서머타임 (1988-07-01)', y=1988, m=7, d=1, h=14, mi=30, s=0,
         lat=37.5665, lon=126.9780, zone='Asia/Seoul', place='서울'),
    dict(id='kr-1955', label='한국 UTC+8:30 (1955-03-15)', y=1955, m=3, d=15, h=10, mi=0, s=0,
         lat=37.5665, lon=126.9780, zone='Asia/Seoul', place='서울'),
    dict(id='kr-1950dst', label='한국 서머타임 (1950-06-15, 기준 +9)', y=1950, m=6, d=15, h=10, mi=0, s=0,
         lat=37.5665, lon=126.9780, zone='Asia/Seoul', place='서울'),
]

BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']


def independent_utc(c):
    if c['zone'] == 'LMT':
        off_min = c['lon'] * 4.0
        jd = C.jd_from_utc(c['y'], c['m'], c['d'], c['h'], c['mi'], c['s']) - off_min / 1440
        return jd, off_min, 'LMT'
    tz = ZoneInfo(c['zone'])
    dt = datetime(c['y'], c['m'], c['d'], c['h'], c['mi'], c['s'], tzinfo=tz)
    off = dt.utcoffset().total_seconds() / 60
    jd = C.jd_from_utc(c['y'], c['m'], c['d'], c['h'], c['mi'], c['s']) - off / 1440
    return jd, off, c['zone']


SIGN_KO = ['양자리', '황소자리', '쌍둥이자리', '게자리', '사자자리', '처녀자리',
           '천칭자리', '전갈자리', '사수자리', '염소자리', '물병자리', '물고기자리']


def parse_published(txt):
    """'0°44\' 양자리' -> 0.7333 (도). 천체의 황경."""
    deg, rest = txt.split('°')
    mins = float(rest.split("'")[0])
    sign = rest.split("'")[1].strip()
    return SIGN_KO.index(sign) * 30 + float(deg) + mins / 60.0


SIGN_KO = ['양자리', '황소자리', '쌍둥이자리', '게자리', '사자자리', '처녀자리',
           '천칭자리', '전갈자리', '사수자리', '염소자리', '물병자리', '물고기자리']


def parse_published(txt):
    """'0°44\' 양자리' -> 0.7333 (도)"""
    deg, rest = txt.split('°')
    mins = float(rest.split("'")[0])
    sign = rest.split("'")[1].strip()
    return SIGN_KO.index(sign) * 30 + float(deg) + mins / 60.0


def main():
    out = []
    for c in CASES:
        jd, off, src = independent_utc(c)
        bodies = {k: swref.calc(jd, k)['lon'] for k in BODIES}
        node = swref.calc(jd, 'mean_node')['lon']
        h = swref.houses(jd, c['lat'], c['lon'])
        if 'published' in c:
            p = dict(c['published'])
            p['sunLon'] = parse_published(p['sun'])
            p['ascLon'] = parse_published(p['asc'])
            p['moonLon'] = parse_published(p['moon'])
            c = dict(c, published=p)
        if 'published' in c:
            p = dict(c['published'])
            p['sunLon'] = parse_published(p['sun'])
            p['ascLon'] = parse_published(p['asc'])
            p['moonLon'] = parse_published(p['moon'])
            c = dict(c, published=p)
        rec = dict(c, utcJd=jd, utcText=C.jd_to_text(jd) if hasattr(C, 'jd_to_text') else None,
                   offsetMinutes=off, offsetSource=src,
                   swisseph=dict(planets=bodies, node=node, asc=h['asc'], mc=h['mc'], cusps=h['cusps']))
        out.append(rec)
        print(f"{c['id']:12s} {src:20s} off={off:7.1f}  jd={jd:.5f}  asc={h['asc']:9.5f}  sun={bodies['sun']:9.5f}")
    json.dump(out, open(os.path.join(os.path.dirname(__file__), 'refs.json'), 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
