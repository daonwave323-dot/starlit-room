process.env.GEMINI_API_KEY = 'test-key';
const { handle } = await import('../supabase/functions/verse/index.ts');
const { validatePoem, buildPrompt, parseChat, validateChat } = await import('../supabase/functions/verse/prompt.ts');

let mode = 'ok';
let text = '그 짐부터 내려놓아라. 오늘은 한 발만 내디디면 된다.';
let calls = 0;
globalThis.fetch = async (url, init) => {
  calls++;
  if (mode === 'http429') return new Response(JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED', message: 'quota' } }), { status: 429 });
  const body = JSON.parse(init.body);
  const p = body.contents[0].parts[0].text;
  let out = text;
  if (p.includes('다시') && mode === 'repair-still-bad') out = '네 마음은 반드시 그렇게 됩니다. 정말로요. 아주 좋아요. 확실해요.';
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: out }] }, finishReason: 'STOP' }] }), { status: 200 });
};
const post = (body) => handle(new Request('https://x/functions/v1/verse', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));

const cards = [{ ko: '바보', element: '공기', kw: '한 발', lines: ['흰 장미 한 송이 들고 절벽 끝에 서서','작은 개가 발치에서 짖어 대리니:','짐이 가벼운 자만이 그 틈을 건너고','한 발이 먼저 나갔거든 돌아보지 말라'] }];
const read = ['바보는 짐을 가볍게 든 채 절벽에 선다.','발밑을 안 보는 눈이 아직 너를 데리고 간다.','한 발만 내디디고 나머지는 내일 들어라.'];
const hist = (n) => Array.from({length:n}, (_,i)=>({role:'user',text:'한 줄 '+i}));

let r = await post({ mode:'tarot-chat', cards, read, paid:false, history: hist(3) });
let j = await r.json(); console.log('free 3:', j.ok, j.reply, 'left', j.freeLeft, 'calls', calls);
r = await post({ mode:'tarot-chat', cards, read, paid:false, history: hist(4) });
j = await r.json(); console.log('free 4:', j.ok, j.code);
r = await post({ mode:'tarot-chat', cards, read, paid:true, history: hist(12) });
j = await r.json(); console.log('paid 12:', j.ok, 'left', j.freeLeft);
r = await post({ mode:'tarot-chat', cards, read, paid:true, history: hist(13) });
j = await r.json(); console.log('paid 13:', j.ok, j.code);

mode='repair-still-bad'; calls=0;
r = await post({ mode:'tarot-chat', cards, read, paid:false, history: hist(1) });
j = await r.json(); console.log('repair both bad:', j.ok, j.code, '|reply:', j.reply, '|calls', calls, '|violations', j.violations);

mode='http429';
r = await post({ mode:'tarot-chat', cards, read, paid:false, history: hist(1) });
j = await r.json(); console.log('429:', j.ok, j.code);

mode='ok'; text='그 짐부터 내려놓아라. 오늘은 한 발만 내디디면 된다.';
r = await post({ mode:'tarot-chat', cards, read, paid:false, history: hist(0) });
j = await r.json(); console.log('no turn:', j.ok, j.code);

// 프롬프트에 공통 규칙·목소리가 앞에 붙는가
const pr = buildPrompt('tarot-chat', { cards, read });
console.log('prompt head:', pr.split('\n')[0], '/', pr.split('\n').find(l=>l.startsWith('[목소리')));
const pr2 = buildPrompt('dream', { dream:'문이 나왔다' });
console.log('bard prompt head:', pr2.split('\n')[0], '/', pr2.split('\n').find(l=>l.startsWith('[목소리')));

// 바드 금지어
const poem = { title:'문', lines:Array.from({length:12},(_,i)=> i===3?'죽음이 문 앞에 서 있다':'문이 하나 서 있더라 '+i), today:'문을 두드려라' };
console.log('bard banned:', validatePoem(poem, {}).filter(v=>v.rule==='금지어'));
