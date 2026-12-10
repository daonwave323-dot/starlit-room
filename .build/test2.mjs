process.env.GEMINI_API_KEY='k';
const { handle } = await import('../supabase/functions/verse/index.ts');
let calls=0;
globalThis.fetch=async()=>{calls++;return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'그 짐부터 내려놓아라. 오늘은 한 발만 내디디면 된다.'}]}}]}),{status:200});};
const cards=[{ko:'바보',element:'공기',kw:'한 발',lines:['a','b','c','d']}];
const body={mode:'tarot-chat',cards:cards,read:['r1','r2','r3'],paid:false,history:[{role:'user',text:'힘들다'}]};
const r=await handle(new Request('https://x/v',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));
console.log(r.status, await r.text(), 'calls',calls);
