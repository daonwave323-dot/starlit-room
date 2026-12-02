function wrap180(x){x=((x%360)+360)%360;return x>180?x-360:x;}
const out=[];
for(let y=1900;y<=2050;y+=5){for(const m of [2,5,8,11]){
  const jdUT=Astro.julianDay(y,m,15,12,0,0), jdTT=jdUT+Astro.deltaTSeconds(jdUT)/86400;
  const nut=Astro.nutation(jdTT);
  out.push({
    lab:y+"-"+String(m).padStart(2,"0")+"-15",
    jdTT:+jdTT.toFixed(6),
    trueNodeApparent:+((((Astro.trueNode(jdTT)+nut.dpsi)%360)+360)%360).toFixed(5),
    dpsiArcsec:+(nut.dpsi*3600).toFixed(2),
    meanNode:+Astro.meanNode(jdTT).toFixed(4),
    nodeSpeed:+wrap180(Astro.trueNode(jdTT+0.5)-Astro.trueNode(jdTT-0.5)).toFixed(4)
  });
}}
return out;
