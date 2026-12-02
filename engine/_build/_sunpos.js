const cases=[["1950",2433447.500337],["2000",2451544.500739],["2040",2466154.500807]];
return cases.map(([lab,jdTT])=>{const m=Astro.apparentGeo('sun',jdTT);const n=Astro.nutation(jdTT);return {lab,sLon:m.lon,sLat:m.lat,dpsiArcsec:n.dpsi*3600};});
