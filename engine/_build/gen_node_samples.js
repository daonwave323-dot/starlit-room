// 여러 날짜의 트루 노드(프로토타입) — 평균 프레임/표시값 둘 다
function vec(jdTT){const m=Astro.apparentGeo('moon',jdTT);const d2r=Math.PI/180,L=m.lon*d2r,B=m.lat*d2r,R=m.dist;
 return [R*Math.cos(B)*Math.cos(L),R*Math.cos(B)*Math.sin(L),R*Math.sin(B)];}
function nodeAt(jdTT,h){h=h||0.05;
 const a=vec(jdTT-2*h),b=vec(jdTT-h),c=vec(jdTT+h),d=vec(jdTT+2*h),r=vec(jdTT),f=1/(12*h);
 const vx=(a[0]-8*b[0]+8*c[0]-d[0])*f,vy=(a[1]-8*b[1]+8*c[1]-d[1])*f,vz=(a[2]-8*b[2]+8*c[2]-d[2])*f;
 const hx=r[1]*vz-r[2]*vy,hy=r[2]*vx-r[0]*vz;
 return (Math.atan2(hx,-hy)*180/Math.PI%360+360)%360;}
const out=[];
for(let y=1900;y<=2050;y+=5){for(const m of [2,5,8,11]){
  const jdUT=Astro.julianDay(y,m,15,12,0,0), jdTT=jdUT+Astro.deltaTSeconds(jdUT)/86400;
  const nut=Astro.nutation(jdTT);
  out.push({lab:y+"-"+String(m).padStart(2,"0")+"-15",jdTT:+jdTT.toFixed(6),nodeApparent:+nodeAt(jdTT).toFixed(5),dpsiArcsec:+(nut.dpsi*3600).toFixed(2),meanNode:+Astro.meanNode(jdTT).toFixed(4)});
}}
return out;
