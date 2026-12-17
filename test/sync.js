// Claude sync regression tests. Run: node test/sync.js (needs Playwright + Chromium).
// Inside Claude every save comes back as a db snapshot. Open views must keep working after that echo.
const assert=require('node:assert/strict');
const {chromium}=require('playwright'),open=require('./support/app'),GYMS=require('./support/gyms');
const cfg={days:[0,1,2,3,4,5,6].map(d=>({g:'home',s:[1,2,4,6].includes(d)?'pref':'rest'})),gyms:GYMS,legacy:1,on:{},skip:{},keep:{},steps:{},gym:{},setup:{},eqv:2};
// A stand-in for window.claude's db: one collection whose snapshots echo every write as fresh copies.
function fakeClaude(cfg){
 const docs=new Map([['cfg',JSON.stringify(cfg)]]),listeners=[];
 const snapshot=()=>({metadata:{},docs:[...docs].map(([id,json])=>({id,data:()=>JSON.parse(json)}))});
 const db={
  collection:()=>({onSnapshot:cb=>{listeners.push(cb);setTimeout(()=>cb(snapshot()),0)}}),
  doc:path=>({set:async value=>{docs.set(path.split('/').pop(),JSON.stringify(value));setTimeout(()=>listeners.forEach(cb=>cb(snapshot())),20)}})
 };
 window.claude={use:async name=>name==='db'?db:{id:async()=>'u1'}}
}
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.clock.setFixedTime(new Date('2026-12-17T09:00:00'));
 await p.addInitScript(fakeClaude,cfg);
 await open(p,'get st(){return st},goTo',400);
 await p.evaluate(()=>T.goTo('week'));await p.waitForTimeout(300);
 const pick=async mode=>{await p.locator(`[data-wd="1"][data-mode="${mode}"]`).click();await p.waitForTimeout(400)};
 const monday=()=>p.evaluate(()=>[T.st.cfg.days[1].s,document.querySelector('[data-wd="1"][aria-pressed=true]').dataset.mode]);
 for(const mode of ['rest','pref','rest','pref']){
  await pick(mode);
  assert.deepEqual(await monday(),[mode,mode],`Monday ${mode} after the save echoed back`)
 }
 assert.deepEqual(errors,[]);
 console.log('ok   Usual week toggles keep working after each save echoes back');
 await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
