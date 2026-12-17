// day modes: pref = lift; rest = rest, free for a make-up; off = rest, free only if turned on that week
const blocked=d=>st.cfg.days?.[dow(d)]?.s==='off';
function allowed(d){if(st.cfg.skip[d]||st.cfg.rec?.[d])return false;return !blocked(d)||!!st.cfg.on[d]}
// calendar tap: on a lift or workout day it switches the date off; on a recovery day it makes that date a lift day; a second tap undoes
// calendar tap cycles a date: workout -> recovery (grey Rest) -> off (red) -> workout. on = forced lift, rec = recovery, skip = off
function toggleDay(d,shown){const c=st.cfg;c.rec||={};delete c.on[d];delete c.skip[d];delete c.rec[d];
 if(shown==='workout')c.rec[d]=1;else if(shown==='rest')c.skip[d]=1;else c.on[d]=1}
const DEAD=7;// rest days between mesocycles
function plan(n=8){
 const trained=new Set(doneList().map(s=>s.date));
 const live=liveSession();
 let t=nextTpl(),cur=today(),out=[];
 if(live){
  out.push(live);trained.add(live.date);
  t=ORDER[(ORDER.indexOf(live.tpl)+1)%ORDER.length]
 }
 if(trained.has(today()))cur=add(cur,1);
 const nd=doneList().length,starts=new Set(blocks().filter(b=>b.gen).map(b=>b.start));
 const inWk=(x,m)=>x>=m&&x<add(m,7),lift=e=>dayMode(e)==='pref'||!!st.cfg.on[e];
 for(let k=out.length;k<n;k++){
  let best=null,score=1e9;
  if(starts.has(nd+k)){const last=k?out[k-1].date:doneList().at(-1)?.date;if(last&&cur<add(last,DEAD+1))cur=add(last,DEAD+1)}
  for(let j=0;j<8;j++){const d=add(cur,j);if(!allowed(d))continue;
   const forced=!!st.cfg.on[d];// a date you forced on ignores the 2-in-a-row and 4-a-week limits
   const mr=2;let run=0;while(run<mr&&trained.has(add(d,-run-1)))run++;if(run>=mr&&!forced)continue;
   if(trained.has(d))continue;
   {const m=monday(d);if(!forced&&doneList().filter(x=>inWk(x.date,m)).length+out.filter(x=>inWk(x.date,m)).length>=4)continue}
   if(!lift(d))continue;
   if(j<score){score=j;best=d}}
  if(!best)break;
  out.push({tpl:t,date:best,gym:gymFor(best),micro:microNo()});
  trained.add(best);cur=add(best,1);t=ORDER[(ORDER.indexOf(t)+1)%4]}
 return out}
