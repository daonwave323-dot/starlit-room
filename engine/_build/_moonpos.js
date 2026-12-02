const cases=[["1950",2433447.500337],["1988",2447206.500647],["2000",2451544.500739],["2026",2461376.5008],["2040",2466154.500807]];
return cases.map(([lab,jdTT])=>{const m=Astro.apparentGeo('moon',jdTT);const n=Astro.nutation(jdTT);return {lab,mLon:m.lon,mLat:m.lat,mDist:m.dist,dpsiArcsec:n.dpsi*3600};});
