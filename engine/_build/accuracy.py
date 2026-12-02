"""Accuracy of the shipped engine (same code/coefficients as astro.js, verified 0.000\" vs JS)
against JPL DE440 apparent geocentric ecliptic longitude."""
import sys, math
sys.path.insert(0, '..')
import verify as E
from ref import apparent

BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']
YEARS = list(range(1900, 2051, 10))
DATES = [(y, m, 8) for y in YEARS for m in (1, 4, 7, 10)]


def ours(key, jdut):
    jdtt = jdut + E.delta_t_seconds(jdut) / 86400.0
    return E.apparent_geo(key, jdtt, E.nutation(jdtt))['lon']


print(f"{'body':10s}{'mean':>8s}{'p95':>8s}{'max':>8s}   (arcsec, apparent ecliptic longitude of date)")
summary = {}
for key in BODIES:
    diffs = []
    for (y, m, d) in DATES:
        jd = E.julian_day(y, m, d, 12)
        a = ours(key, jd)
        b, _ = apparent(jd, key)
        diffs.append(abs(E.wrap180(a - b) * 3600))
    diffs.sort()
    summary[key] = (sum(diffs) / len(diffs), diffs[int(0.95 * (len(diffs) - 1))], diffs[-1])
    print(f"{key:10s}{summary[key][0]:8.2f}{summary[key][1]:8.2f}{summary[key][2]:8.2f}")

# moon by decade
print('\nmoon vs DE440 by decade (arcsec):')
for dec in range(1900, 2060, 20):
    ds = []
    for (y, m, d) in DATES:
        if dec <= y < dec + 20:
            jd = E.julian_day(y, m, d, 12)
            ds.append(abs(E.wrap180(ours('moon', jd) - apparent(jd, 'moon')[0]) * 3600))
    if ds:
        print(f'  {dec}-{dec+19}: mean {sum(ds)/len(ds):.2f}  max {max(ds):.2f}  (n={len(ds)})')
