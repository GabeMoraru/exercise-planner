// Scheduler regression tests. Run: node test/schedule.js (needs Playwright + Chromium).
// Loads index.html with its internals exposed and checks plan() against fixed dates.
const fs=require('fs'),path=require('path'),os=require('os'),{chromium}=require('playwright');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const i=src.lastIndexOf('</script>'),j=src.lastIndexOf('}',i);
const tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'plan-')),'t.html');
fs.writeFileSync(tmp,src.slice(0,j)+'window.T={get st(){return st},norm,plan};\n'+src.slice(j));
const GYMS=[{db:100,eq:['db','bench','smith','cable','cableRow','convpress','inclinePress','pecdeck','shoulder','pulldown','legpress','legext','curlLying','adduct','tbar','latRaise','preacher','crunch','curlSeated','cable2'],ic:'home',id:'home',name:'Personal gym'},{db:50,eq:['db','bench','smith','cable','cableRow','convpress','inclinePress','pecdeck','shoulder','pulldown','csrow','legpress','legext','curlLying','adduct','cable2'],ic:'work',id:'work',name:'Work gym'}];
const CASES=[{
 name:'stale unlogged session from Dec 16 is ignored; order continues UB after LA',
 now:'2026-12-17T12:00:00',
 cfg:{days:[{g:'home',s:'pref'},{g:'home',s:'pref'},{g:'work',s:'pref'},{g:'work',s:'rest'},{g:'work',s:'pref'},{g:'home',s:'off'},{g:'home',s:'pref'}],gyms:GYMS,legacy:1,on:{'2026-12-18':1,'2026-12-25':1},skip:{},keep:{},steps:{},gym:{},setup:{},eqv:2},
 sess:{'s_2026-12-16_UB':{blk:'m4',date:'2026-12-16',gym:'home',id:'s_2026-12-16_UB',log:{},micro:9,started:1797482389052,tpl:'UB'}},
 want:['2026-12-18 UB','2026-12-19 LB','2026-12-21 UA','2026-12-22 LA','2026-12-24 UB','2026-12-25 LB','2027-01-02 UA']
},{
 name:'Gabe 12-17 20:33: Fri no lift, Sun no lift, Wed allowed; max 2 in a row, 4 a week',
 now:'2026-12-17T12:00:00',
 cfg:{days:[{g:'home',s:'rest'},{g:'home',s:'pref'},{g:'work',s:'pref'},{g:'work',s:'pref'},{g:'work',s:'pref'},{g:'home',s:'off'},{g:'home',s:'pref'}],gyms:GYMS,legacy:1,on:{},skip:{},keep:{},steps:{},gym:{},setup:{},eqv:2},
 sess:{'s_2026-12-16_UB':{blk:'m4',date:'2026-12-16',gym:'home',id:'s_2026-12-16_UB',log:{},micro:9,started:1797482389052,tpl:'UB'}},
 want:['2026-12-19 UB','2026-12-21 LB','2026-12-22 UA','2026-12-24 LA','2026-12-26 UB','2026-12-28 LB','2027-01-05 UA']
},{
 name:'override a no-lift Friday for that date only',
 now:'2026-12-17T12:00:00',
 cfg:{days:[{g:'home',s:'rest'},{g:'home',s:'pref'},{g:'work',s:'pref'},{g:'work',s:'pref'},{g:'work',s:'pref'},{g:'home',s:'off'},{g:'home',s:'pref'}],gyms:GYMS,legacy:1,on:{'2026-12-18':1},skip:{},keep:{},steps:{},gym:{},setup:{},eqv:2},
 sess:{},
 want:['2026-12-18 UB','2026-12-19 LB','2026-12-21 UA','2026-12-22 LA','2026-12-24 UB']
}];
(async()=>{const b=await chromium.launch();let fail=0;
 for(const c of CASES){const p=await b.newPage();
  await p.clock.setFixedTime(new Date(c.now));
  await p.goto('file://'+tmp);await p.waitForTimeout(300);
  const got=await p.evaluate(c=>{const st=T.st;st.cfg=T.norm(c.cfg);st.sess=c.sess;return T.plan(c.want.length).map(x=>x.date+' '+x.tpl)},c);
  const ok=JSON.stringify(got)===JSON.stringify(c.want);if(!ok)fail++;
  console.log((ok?'ok   ':'FAIL ')+c.name+(ok?'':'\n  want '+c.want.join(', ')+'\n  got  '+got.join(', ')));await p.close()}
 await b.close();process.exit(fail?1:0)})();
