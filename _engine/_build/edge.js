const A = require('/workspace/work/tararin/_engine/astro.js');
function show(label, kw) {
  const c = A.computeChart(kw);
  console.log(label, '|', c.birth.utcText, '| off', c.birth.offsetMinutes, '| dst', c.birth.dst,
    '| asc', c.angles ? c.angles.asc.text : null, '| warn', JSON.stringify(c.warnings));
}
show('DST시작 직후 없는 시각 1988-05-08 02:30', {y:1988,m:5,d:8,h:2,mi:30,city:'seoul'});
show('DST 종료 겹치는 시각 1988-10-09 01:30', {y:1988,m:10,d:9,h:1,mi:30,city:'seoul'});
show('DST 시작 전날 1988-05-07 02:30', {y:1988,m:5,d:7,h:2,mi:30,city:'seoul'});
show('DST 첫날 정오 1988-05-08 12:00', {y:1988,m:5,d:8,h:12,mi:0,city:'seoul'});
show('1750 (범위 밖)', {y:1750,m:1,d:1,h:12,mi:0,city:'seoul'});
