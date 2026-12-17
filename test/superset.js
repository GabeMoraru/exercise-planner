// Superset regression tests. Run: node test/superset.js (needs Playwright + Chromium).
// Row + Kelso shrug stay paired in every block and at every gym, share one session screen, and alternate A1, B1, A2, B2.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),open=require('./app');
const GYMS=eval(fs.readFileSync(path.join(__dirname,'schedule.js'),'utf8').match(/const GYMS=(\[.*?\]);/s)[1]);
const cfg={days:[0,1,2,3,4,5,6].map(d=>({g:[2,3,4].includes(d)?'work':'home',s:'pref'})),gyms:GYMS,legacy:1,on:{},skip:{},keep:{},steps:{},gym:{},setup:{},eqv:2};
let fail=0;const check=(ok,name,info='')=>{if(!ok)fail++;console.log((ok?'ok   ':'FAIL ')+name+(ok?'':'\n  '+info))};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.clock.setFixedTime(new Date('2026-12-19T09:00:00')); // Saturday: home gym, UB is next
 await p.addInitScript(c=>localStorage.setItem('wp1',JSON.stringify({cfg:c,sess:{}})),cfg);
 await open(p,'get st(){return st},blocks,verOf,pagesOf,setSeq,ROLEOF',400);
 const plan=await p.evaluate(()=>{const out=[];
  for(const bk of T.blocks())for(const d of ['UA','UB'])for(const g of ['home','work','x']){
   if(g==='x')T.st.cfg.visits={x:{id:'x',name:'Other',eq:['db','bench','smith','cable','cable2','pulldown','cableRow']}};
   const s={id:'p',tpl:d,date:'2026-12-19',gym:g,log:{},blk:bk.id,micro:3},pg=T.pagesOf(s),pair=pg.filter(q=>q.length>1);
   out.push({bk:bk.id,d,g,pairs:pair.map(q=>q.map(x=>x.ex).join('+'))})}
  return out});
 const bad=plan.filter(x=>x.pairs.length!==1||!/^[a-zA-Z0-9]+\+[a-zA-Z0-9]+$/.test(x.pairs[0]));
 check(!bad.length,'every upper day has one superset pair in every block and at every gym',JSON.stringify(bad));
 const rows=new Set(plan.map(x=>x.pairs[0]?.split('+')).filter(Boolean).map(([a,b2])=>a));
 const shrugs=new Set(plan.map(x=>x.pairs[0]?.split('+')[1]).filter(Boolean));
 const roles=await p.evaluate(([r,s])=>[r.map(x=>T.ROLEOF[x]),s.map(x=>T.ROLEOF[x])],[[...rows],[...shrugs]]);
 check(roles[0].every(r=>r==='rowH')&&roles[1].every(r=>r==='traps'),'pairs are always a row then a shrug',JSON.stringify([...rows,...shrugs]));
 check(plan.some(x=>x.pairs[0]==='rowH+kelsoH')&&plan.some(x=>x.pairs[0]==='rowW+kelsoW'),'Meso 4 pairs the T-bar row with its Kelso shrug, and the work gym row with its own');
 const seq=await p.evaluate(()=>T.setSeq([{sl:{sets:2}},{sl:{sets:2}}]).map(x=>'AB'[x.e]+(x.k+1)).join(' '));
 check(seq==='A1 B1 A2 B2','sets alternate',seq);
 // Today groups the pair
 check(await p.locator('.plan .superset .row').count()===2,'Today shows the pair in one bracket');
 // session: UB opens on the pair
 await p.click('#start');await p.waitForTimeout(300);
 const tabs=await p.locator('.setTabs button').allTextContents();
 check(await p.locator('.ssEx').count()===2&&tabs.join(' ')==='A1 B1 A2 B2','session shows both exercises with A1 B1 A2 B2',tabs.join(' '));
 const logSet=async()=>{await p.fill('#L','100');await p.fill('#R','5');await p.click('[data-rir="1"]');await p.click('#log');await p.waitForTimeout(250)};
 await logSet();
 let st=await p.evaluate(()=>({tab:document.querySelector('.setTabs [aria-pressed=true]').textContent,ex:document.querySelector('.ssEx[aria-pressed=true] b').textContent,toast:document.getElementById('toast').textContent}));
 check(st.tab==='B1'&&st.ex==='B'&&/no rest/.test(st.toast),'after A1, straight to B1',JSON.stringify(st));
 await logSet();
 st=await p.evaluate(()=>({tab:document.querySelector('.setTabs [aria-pressed=true]').textContent,toast:document.getElementById('toast').textContent,log:Object.keys(T.st.sess[Object.keys(T.st.sess)[0]].log)}));
 check(/A2$/.test(st.tab)&&/^Rest/.test(st.toast)&&st.log.length===2,'after B1, rest then A2; each exercise keeps its own log',JSON.stringify(st));
 const count=await p.locator('#list').textContent();
 check(/^1\/\d+ exercises$/.test(count.trim()),'footer counts exercises',count);
 await p.click('[data-pick="1"]');await p.waitForTimeout(150);
 check((await p.locator('.setTabs [aria-pressed=true]').textContent())==='B2'&&/^2\//.test((await p.locator('#list').textContent()).trim()),'tapping B jumps to its next set');
 check(!errors.length,'no page errors',errors.join('\n'));
 await b.close();process.exit(fail?1:0)})();
