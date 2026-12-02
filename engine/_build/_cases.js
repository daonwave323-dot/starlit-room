const C=[
 ["원강 1988-02-15 09:30 서울",{y:1988,m:2,d:15,h:9,mi:30,city:"seoul"}],
 ["1984-11-22 03:00 뉴욕",{y:1984,m:11,d:22,h:3,mi:0,city:"newyork"}],
 ["아인슈타인 1879-03-14 11:30 울름",{y:1879,m:3,d:14,h:11,mi:30,lat:48.4,lon:9.99,zone:"LMT"}],
 ["오바마 1961-08-04 19:24 호놀룰루",{y:1961,m:8,d:4,h:19,mi:24,city:"honolulu"}],
 ["1958-04-03 12:00 서울",{y:1958,m:4,d:3,h:12,mi:0,city:"seoul"}],
 ["1988-05-08 02:30 서울",{y:1988,m:5,d:8,h:2,mi:30,city:"seoul"}],
 ["시각모름 1990-07-04 서울",{y:1990,m:7,d:4,timeKnown:false,city:"seoul"}],
];
return C.map(([lab,inp])=>{
  try{
    const c=Astro.computeChart(inp);
    return {lab, ok:c.ok, sun:c.planets[0].text, moon:c.planets[1].text,
      asc:c.angles?c.angles.asc.text:null, mc:c.angles?c.angles.mc.text:null,
      node:c.node.ko+" "+c.node.text, nodeSpeed:+(c.node.speed||0).toFixed(4),
      off:c.birth.offsetMinutes, dst:c.birth.dst, utc:c.birth.utcText,
      local:c.birth.local.h+":"+c.birth.local.mi, warn:c.warnings.join(","),
      h1:c.houses?c.houses[0].text:null};
  }catch(e){return {lab, err:String(e)};}
});
