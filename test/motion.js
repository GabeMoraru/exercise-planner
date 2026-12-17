// Run with Playwright. Every tap that redraws a view animates something, and reduced motion animates nothing.
const assert=require('node:assert/strict');
const {chromium}=require('playwright'),open=require('./app');
const shots=process.env.SHOTS;
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const reducedMotion of ['no-preference','reduce']){
   const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await open(p,'today,dow');
   const tap=s=>p.locator(s).first().tap();
   await tap('#go');await tap('[data-gid]');await tap('#gymForm .primary');await tap('#setupDone');
   // count WAAPI animations started by a tap (CSS ones excluded)
   const moving=async(selector,name)=>{
    await p.evaluate(()=>window.__a=new Set(document.getAnimations()));
    await tap(selector);
    const n=await p.evaluate(()=>document.getAnimations().filter(a=>!window.__a.has(a)&&!(a instanceof CSSTransition)).length);
    if(shots){await p.waitForTimeout(90);await p.screenshot({path:shots+'/'+name+'.png'})}
    await p.waitForTimeout(450);
    return n
   };
   const day=await p.evaluate(()=>T.dow(T.today())),other=(day+1)%7;
   const lift=await p.locator(`[data-wd="${other}"][data-mode=pref]`).getAttribute('aria-pressed');
   const mode=lift==='true'?'rest':'pref';
   const results={
    usualWeek:await moving(`[data-wd="${other}"][data-mode=${mode}]`,'usual-week'),
    usualBack:await moving(`[data-wd="${other}"][data-mode=${mode==='rest'?'pref':'rest'}]`,'usual-back'),
    calendar:await moving('.cd[data-day]:not([disabled]):not(.now)','calendar')
   };
   await tap('[data-view=today]');await p.waitForTimeout(500);
   await tap('#start');await p.waitForTimeout(500);
   results.rir=await moving('[data-rir]','rir');
   await p.fill('#L','20');await p.fill('#R','5');
   results.log=await moving('#log','log');
   await tap('#restSkip');
   results.next=await moving('#next','next');
   for(const [k,n] of Object.entries(results))
    reducedMotion==='reduce'?assert.equal(n,0,k+' moves with reduced motion'):assert(n>0,k+' has no animation');
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('Passed motion ('+reducedMotion+'): '+JSON.stringify(results))
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
