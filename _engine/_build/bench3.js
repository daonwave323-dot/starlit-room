const t0=process.hrtime.bigint(); const Astro=require('/workspace/work/tararin/_engine/astro.js');
const t1=process.hrtime.bigint(); const c=Astro.computeChart({y:1988,m:7,d:1,h:14,mi:30,city:'seoul'});
const t2=process.hrtime.bigint();
for(let i=0;i<10;i++) Astro.computeChart({y:1988,m:7,d:1,h:14,mi:30,city:'seoul'});
const a=process.hrtime.bigint(); for(let i=0;i<500;i++) Astro.computeChart({y:1988,m:7,d:1,h:14,mi:30,city:'seoul'});
console.log('load',(Number(t1-t0)/1e6).toFixed(1),'ms | first',(Number(t2-t1)/1e6).toFixed(1),'ms | warm',(Number(process.hrtime.bigint()-a)/1e6/500).toFixed(3),'ms');
