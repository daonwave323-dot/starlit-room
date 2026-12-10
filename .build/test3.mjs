process.env.GEMINI_API_KEY='k';
const { handle } = await import('../supabase/functions/verse/index.ts');
let calls=0, bad=true;
globalThis.fetch=async()=>{calls++;const t = bad
  ? '네 마음은 반드시 그렇게 됩니다. 정말로요. 아주 좋아요. 확실해요. 오늘은 쉬세요.'
  : '그 짐부터 내려놓아라. 오늘은 한 발만 내디디면 된다.';
 return new Response(JSON.stringify({candidates:[{content:{parts:[{text:t}]}}]}),{status:200});};
const cards=[{ko:'바보',element:'공기',kw:'한 발',lines:['a','b','c','d']}];
const hist=n=>Array.from({length:n},(_,i)=>({role:'user',text:'한 줄 '+i}));
const post=b=>handle(new Request('https://x/v',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}));
let j=await (await post({mode:'tarot-chat',cards,read:['r1','r2','r3'],paid:true,history:hist(12)})).json();
console.log('paid 12:',j.ok,'left',j.freeLeft);
j=await (await post({mode:'tarot-chat',cards,read:['r1','r2','r3'],paid:true,history:hist(13)})).json();
console.log('paid 13:',j.ok,j.code);
calls=0;
j=await (await post({mode:'tarot-chat',cards,read:['r1','r2','r3'],paid:false,history:hist(1)})).json();
console.log('all bad:',j.ok,j.code,'calls',calls,'reply:',j.reply,'violations:',j.violations);
