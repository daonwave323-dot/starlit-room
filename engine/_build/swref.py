"""Swiss Ephemeris 2.10.03 reference via ctypes (same library astro.com / astro-seek use).

Loaded from the prebuilt pyswisseph wheel's shared object; falls back to the built-in
Moshier ephemeris (no .se1 data files), whose accuracy is ~1" for planets.
"""
import ctypes, os

HERE = os.path.dirname(os.path.abspath(__file__))
SO = os.path.join(HERE, "scratch", "sw", "swisseph.cpython-311-x86_64-linux-gnu.so")
_lib = ctypes.CDLL(SO)
_lib.swe_version.restype = ctypes.c_char_p
_lib.swe_set_ephe_path(b"/tmp/no-ephe")  # Moshier fallback
_lib.swe_calc_ut.argtypes = [ctypes.c_double, ctypes.c_int32, ctypes.c_int32,
                             ctypes.POINTER(ctypes.c_double), ctypes.c_char_p]
_lib.swe_houses_ex.argtypes = [ctypes.c_double, ctypes.c_int32, ctypes.c_double,
                               ctypes.c_double, ctypes.c_int, ctypes.POINTER(ctypes.c_double),
                               ctypes.POINTER(ctypes.c_double)]

SEFLG_SPEED = 256
SEFLG_SWIEPH = 2
SEFLG_MOSEPH = 4
SEFLG_SIDEREAL = 64 * 1024

PL = {"sun": 0, "moon": 1, "mercury": 2, "venus": 3, "mars": 4, "jupiter": 5,
      "saturn": 6, "uranus": 7, "neptune": 8, "pluto": 9, "mean_node": 10,
      "true_node": 11}


def calc(jd_ut, key, flags=SEFLG_SWIEPH | SEFLG_SPEED):
    xx = (ctypes.c_double * 6)()
    err = ctypes.create_string_buffer(256)
    _lib.swe_calc_ut(ctypes.c_double(jd_ut), PL[key], flags, xx, err)
    return {"lon": xx[0], "lat": xx[1], "dist": xx[2], "speed": xx[3]}


def houses(jd_ut, lat, lon, hsys=b"P", flags=SEFLG_SWIEPH):
    cusps = (ctypes.c_double * 13)()
    ascmc = (ctypes.c_double * 10)()
    _lib.swe_houses_ex(ctypes.c_double(jd_ut), ctypes.c_int32(flags), ctypes.c_double(lat),
                       ctypes.c_double(lon), ctypes.c_int(ord(hsys)), cusps, ascmc)
    return {"cusps": [cusps[i] for i in range(1, 13)], "asc": ascmc[0], "mc": ascmc[1],
            "armc": ascmc[2], "vertex": ascmc[3]}


def version():
    return _lib.swe_version().decode()
