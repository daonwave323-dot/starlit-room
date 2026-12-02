"""JPL DE440 reference positions (Skyfield) for verification."""
import math
from skyfield.api import load
from skyfield.framelib import ecliptic_frame as ECL

load.directory = '.'
eph = load('de440s.bsp')
ts = load.timescale()
earth = eph['earth']
sun = eph['sun']

BODY = {'mercury': 'mercury', 'venus': 'venus', 'mars': 'mars barycenter',
        'jupiter': 'jupiter barycenter', 'saturn': 'saturn barycenter',
        'uranus': 'uranus barycenter', 'neptune': 'neptune barycenter',
        'pluto': 'pluto barycenter'}


def delta_t(jd_ut):
    """TT-UT1 seconds, from Skyfield's built-in model."""
    t = ts.ut1_jd(jd_ut)
    return (t.tt - t.ut1) * 86400.0


def apparent(jd_ut, key):
    """apparent geocentric ecliptic lon/lat of date (deg), incl. light-time,
    aberration, deflection and nutation."""
    t = ts.tt_jd(jd_ut + delta_t(jd_ut) / 86400.0)
    if key == 'sun':
        body = sun
    elif key == 'moon':
        body = eph['moon']
    else:
        body = eph[BODY[key]]
    app = earth.at(t).observe(body).apparent()
    lat, lon, _ = app.frame_latlon(ECL)
    return lon.degrees, lat.degrees


def mean_node(jd_tt):
    """mean lunar node (deg), Meeus 47.7"""
    T = (jd_tt - 2451545.0) / 36525.0
    om = (125.0445479 - 1934.1362891 * T + 0.0020754 * T ** 2
          + T ** 3 / 467441.0 - T ** 4 / 60616000.0)
    return om % 360.0
