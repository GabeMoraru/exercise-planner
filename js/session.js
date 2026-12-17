/* Training blocks */
const planGym=()=>gymById(hg)?hg:gymFor(today());
const blockEnd=b=>b.start+(b.len-b.startMicro+1)*4-1;
function timeline(){
 const d=doneList(),bl=blocks().filter(b=>blockEnd(b)>=d.length),p=plan(Math.max(1,blockEnd(bl.at(-1))-d.length+1));
 const at=i=>i<d.length?d[i].date:p[i-d.length]?.date;
 return bl.map((b,i)=>({b,a:at(b.start),z:at(blockEnd(b)),dead:i<bl.length-1&&at(blockEnd(b))?[add(at(blockEnd(b)),1),add(at(blockEnd(b)),DEAD)]:null}))}
const focusName=f=>{const n=f.map(g=>MUSC[g]);return (n.length>1?n.slice(0,-1).join(', ')+' & '+n.at(-1):n[0])+' Focus'};
function timelineHTML(tl){
 const cur=curBlock(),m=microNo(),range=(a,z)=>a&&z?shortDate(a)+' – '+shortDate(z):'';
 return `<div class="surface timeline">${tl.map(({b,a,z,dead})=>`<div class="row tl ${b===cur?'current':''}"><i class="dot"></i><span class="name">${b.name} · ${b.gen?focusName(b.f1):'Overall'}<small>${range(a,z)}</small>${b===cur?`<span class="bar"><i style="width:${Math.round((m-b.startMicro+.5)/(b.len-b.startMicro+1)*100)}%"></i></span>`:''}</span>${b===cur?`<small>Week ${m} of ${b.len}</small>`:''}</div>${dead?`<div class="row tl dead"><i class="dot"></i><span class="name">Dead week<small>${range(dead[0],dead[1])} · no training</small></span></div>`:''}`).join('')}</div>`}
function startSess(nx){
 let s=Object.values(st.sess).find(x=>!x.done&&x.started&&x.tpl===nx.tpl);
 if(!s){
  if(!slotsOf(preview({...nx,gym:gymFor(today())})).length){
   render();return toast('No exercises available. Check gym equipment.')
  }
  const id='s_'+today()+'_'+nx.tpl,b=curBlock();
  if(st.sess[id]?.done)return toast('Already logged today');
  s=st.sess[id]={id,tpl:nx.tpl,date:today(),gym:gymFor(today()),log:{},started:Date.now(),blk:b.id,micro:microNo()};
  if(b.gen&&!st.cfg.frozen?.[b.id]){st.cfg.frozen={...st.cfg.frozen,[b.id]:b.tpl};saveCfg()}
  if(freezeVer(b))saveCfg()
  if(st.cfg.skip[today()]){delete st.cfg.skip[today()];saveCfg()}
  saveSess(id)
 }
 const first=slotsOf(s).findIndex(({sl,i})=>logged(s,i)<sl.sets);
 if(sx.id!==s.id){sx={id:s.id,i:first<0?0:first};draft={}}
 goTo('sess')}
const setName=(sl,k)=>sl.sides?(k%2?'Right':'Left')+(sl.sets>2?' '+(1+(k>>1)):''):'Set '+(k+1);
function renderSess(){
 const s=st.sess[sx.id];if(!s||s.done)return goTo('today');
 const slots=slotsOf(s);
 if(!slots.length){toast('Check gym equipment to resume');return goTo('today')}
 sx.i=Math.min(sx.i,slots.length-1);
 const {sl,i,ex}=slots[sx.i],e=EX[ex],key=ex+'@'+s.gym;
 const lg=s.log[s.tpl+':'+i]||[];
 const next=Array.from({length:sl.sets},(_,n)=>n).find(n=>!lg[n]);
 const k=Math.min(sx.k??next??sl.sets-1,sl.sets-1),id=i+'_'+k,done=lg[k],p=prescribe(s,i,k),prev=prevEntry(key,k,s.id);
 const L=draft[id+'L']??done?.load??p.load??'',R=draft[id+'R']??done?.reps??p.reps,rv=draft[id+'I']??done?.rir;
 const stepper=(field,label,value)=>`<div class="step">
  <button data-t="${field}" data-add="-1" aria-label="Decrease ${label}">${icon('minus')}</button>
  <label><span>${label}</span><input name="${field}" id="${field}" inputmode="${field==='L'?'decimal':'numeric'}" autocomplete="off" value="${esc(value)}" placeholder="—"></label>
  <button data-t="${field}" data-add="1" aria-label="Increase ${label}">${icon('plus')}</button></div>`;
 const count=totalLogged(s),total=countSets(s),last=sx.i===slots.length-1,all=count===total;
 const vd=done?verdict(done,prev):null;
 v.className='session';
 v.innerHTML=`<header class="sbar"><button class="round" id="back" aria-label="Back to Today">${icon('left')}</button>
 <button id="jump">${TT(s)[s.tpl].name} ${icon('down',16)}</button><button class="text" id="finish">Finish</button></header>
 <div class="track">${slots.map(({sl:x,i:j},n)=>`<i class="${n===sx.i?'on':''} ${logged(s,j)>=x.sets?'ok':''}"><span style="width:${100*logged(s,j)/x.sets}%"></span></i>`).join('')}</div>
 <article id="exercise">
 <div class="exerciseHead">${muscle(e.g,e.delt)}<div><small>${sx.i+1} / ${slots.length} · ${e.m}</small><h1>${e.n}</h1></div></div>
 <div class="meta"><button id="setup">${icon('gear',17)} Setup</button><button id="gym">${icon('pin',16)} ${gymName(s.gym)}</button><button id="more">${icon('clock',16)} ${timeLabel(sl.rest)} ${icon('down',15)}</button></div>
 ${DEMO[ex]?`<button class="text cueLine" id="form">${formView.thumbnail(ex,true)}<span><strong>${icon('play',12)} Exercise form</strong>${esc(HOW[ex]?.s[0]||'How to do it')}</span>${icon('right',17)}</button>`:''}
 ${setupVals(key)}
 ${e.uni&&!sl.sides?'<p class="note">Train both sides. Log the weaker side.</p>':''}
 <div class="surface logger">
 <div class="pair setTabs">${Array.from({length:sl.sets},(_,j)=>`<button data-set="${j}" aria-pressed="${j===k}">${lg[j]?icon('check',16):''}${setName(sl,j)}</button>`).join('')}</div>
 <div id="entry">
 <button id="target" class="text">${done?(vd?({up:'Improved',same:'Matched',down:'Below last'})[vd]:'Logged'):'Target'} · ${(done||p).load==null?'Choose load':fmtL((done||p).load)+' lb'} × ${(done||p).reps} @ ${rirLabel((done||p).rir)} RIR ${icon('down',15)}</button>
 <div class="steps">${stepper('L','Weight (lb)',L)}${stepper('R','Reps',R)}</div>
 <div class="hint">Reps in reserve</div>
 <div class="choices" id="rir">${RIRS.map(r=>`<button data-rir="${r.v}" aria-label="RIR ${r.l}" aria-pressed="${rv===r.v}" class="${p.rir===r.v?'goal':''}">${r.l}</button>`).join('')}</div>
 <button class="primary" id="log">${icon('check')}${done?'Update set':'Log set'}</button></div></div>
 ${(h=>h.length?`<section class="recent"><div class="hint">History</div>${histTable(h)}</section>`:'')(exHistory(key).filter(x=>x.sid!==s.id).slice(-3).reverse())}
 <div class="nextBar"><button class="round" id="prev" aria-label="Previous exercise" ${sx.i===0?'disabled':''}>${icon('left')}</button>
 <button class="text" id="list">${icon('list',18)}${count}/${total} sets</button>
 <button id="next">${all?'Finish':last?'Unlogged':'Next'} ${icon('right',17)}</button></div>
 </article>`;
 formView.previews(v);
 function move(n,j){
  if(n<0||n>=slots.length)return;
  const dir=n-sx.i;sx.i=n;sx.k=j;renderSess();buzz(5);
  if(dir){v.scrollTop=0;scrollTo(0,0)}
  motion($(dir?'exercise':'entry'),[{opacity:.25,transform:dir?`translateX(${Math.sign(dir)*38}px) rotateY(${-7*Math.sign(dir)}deg)`:'translateY(8px)'},{opacity:1,transform:'none'}])
 }
 $('back').onclick=()=>goTo('today');
 $('setup').onclick=()=>setupSheet(key);$('gym').onclick=()=>chooseGym(s,true);if($('form'))$('form').onclick=()=>demoSheet(ex);
 $('jump').onclick=$('list').onclick=()=>{
  sheet(TT(s)[s.tpl].name,slots.map(({sl:x,i:j},n)=>`<button class="row" data-jump="${n}" aria-current="${n===sx.i}"><span class="name">${EX[exAt(s,j)].n}</span><small>${logged(s,j)}/${x.sets}</small>${icon('right',16)}</button>`).join(''));
  panel.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{closeSheet();move(+b.dataset.jump)})
 };
 $('target').onclick=$('more').onclick=()=>{
  sheet(e.n,`<p class="note">${sl.range.join('–')} reps · Tempo ${e.tempo} · ${timeLabel(sl.rest)} rest</p>
   <div class="target">Target <strong>${rx(p)} RIR</strong></div><p class="note">${esc(p.why)}</p>
   ${prev?'<div class="target">Previous <strong>'+rx(prev)+' RIR</strong></div>':''}`)
 };
 $('prev').onclick=()=>move(sx.i-1);
 $('next').onclick=()=>all?finish(s):move(last?slots.findIndex(x=>logged(s,x.i)<x.sl.sets):sx.i+1);
 $('finish').onclick=()=>{
  if(!count)return toast('Log a set before finishing');
  if(all)return finish(s);
  sheet('Finish session?',`<p class="note">${count} of ${total} sets logged. Unlogged sets will be skipped.</p><button class="primary" id="confirmFinish">Finish session</button>`);
  $('confirmFinish').onclick=()=>finish(s)
 };
 v.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>move(sx.i,+b.dataset.set));
 for(const t of ['L','R']){
  $(t).oninput=()=>{draft[id+t]=$(t).value};
  $(t).onfocus=()=>$(t).select();
  $(t).onkeydown=ev=>{if(ev.key==='Enter')$(t).blur()}
 }
 v.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{
  const t=b.dataset.t,inp=$(t),inc=t==='L'?stepOf(key):1;
  const val=Number(inp.value.replace(',','.'))||0;
  draft[id+t]=inp.value=Math.max(t==='L'?0:1,Math.round((val+inc*Number(b.dataset.add))*10)/10);
  buzz(6);motion(inp,[{transform:'scale(1.17)'},{transform:'none'}],200)
 });
 v.querySelectorAll('[data-rir]').forEach(b=>b.onclick=()=>{draft[id+'I']=+b.dataset.rir;selectOne(b)});
 $('log').onclick=()=>{
  const load=Number($('L').value.replace(',','.')),reps=Number($('R').value),rir=draft[id+'I']??done?.rir;
  if(!$('L').value.trim()||!Number.isFinite(load)||load<0){$('L').focus();return toast('Enter a weight in lb')}
  if(!Number.isInteger(reps)||reps<1){$('R').focus();return toast('Enter whole reps')}
  if(rir==null){motion($('rir'),[{transform:'translateX(-6px)'},{transform:'translateX(6px)'},{transform:'none'}]);return toast('Choose reps in reserve')}
  s.log[s.tpl+':'+i]=lg;lg[k]={load,reps,rir,ts:Date.now()};s.ex={...s.ex,[i]:ex};
  for(const t of ['L','R','I'])delete draft[id+t];
  saveSess(s.id);buzz([10,40,18]);
  const completed=sx.i,remaining=slots.findIndex(({sl:x,i:j})=>logged(s,j)<x.sets);
  if(!done&&remaining>=0){
   restStart(sl.rest);
   const following=slots.findIndex(({sl:x,i:j},n)=>n>sx.i&&logged(s,j)<x.sets);
   move(logged(s,i)<sl.sets?sx.i:following<0?remaining:following)
  }else{renderSess();toast(done?'Set updated':'All sets logged')}
  if(!done){
   motion(v.querySelectorAll('.track i span')[completed],[{transform:'scaleX(.1)'},{transform:'none'}],420);
   motion($('list'),[{transform:'scale(1.15)'},{transform:'none'}])
  }
  motion($('log'),[{transform:'scale(.95)'},{transform:'scale(1.015)'},{transform:'none'}])
 };
 let start;
 $('exercise').ontouchstart=ev=>{start=ev.touches.length===1&&!ev.target.closest('input,button')?ev.touches[0]:null};
 $('exercise').ontouchend=ev=>{
  if(!start)return;
  const end=ev.changedTouches[0],dx=end.clientX-start.clientX;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.8)move(sx.i-Math.sign(dx))
 }
}
/* Wall time keeps rest accurate across app switches. */
let rT,rEnd=0,rLen;
function restStart(sec){
 rLen=sec;rEnd=Date.now()+sec*1000;
 $('rest').hidden=false;clearInterval(rT);rT=setInterval(tick,250);tick()
}
function tick(){
 const left=Math.max(0,(rEnd-Date.now())/1000);
 $('restT').textContent=timeLabel(Math.ceil(left));$('restArc').style.strokeDashoffset=100*(1-left/rLen);
 if(!left){stopRest();buzz([30,60,30]);toast('Rest complete')}
}
function stopRest(){clearInterval(rT);rEnd=0;$('rest').hidden=true}
$('restAdd').onclick=()=>{rEnd+=30000;rLen+=30;tick();motion($('restT'),[{transform:'scale(1.2)'},{transform:'none'}])};
$('restSkip').onclick=stopRest;
function finish(s){
 let up=0,same=0,down=0;
 Object.entries(s.log).forEach(([key,arr])=>{
  const i=+key.split(':')[1],station=exAt(s,i)+'@'+s.gym;
  arr.forEach((x,j)=>{
   if(!x)return;
   const result=verdict(x,prevEntry(station,j,s.id));
   if(result==='up')up++;else if(result==='down')down++;else if(result)same++
  })
 });
 s.done=true;s.finished=Date.now();saveSess(s.id);stopRest();buzz([20,50,20,50,40]);
 goTo('today');
 sheet(TT(s)[s.tpl].name+' complete',`<div class="celebrate">${icon('check',42)}</div>
 <p class="summary">${totalLogged(s)} sets · ${gymName(s.gym)}</p>
 ${up+same+down?`<p class="summary">${up} improved · ${same} matched · ${down} below last</p>`:''}
 <button class="primary" id="done">Done</button>`);
 $('done').onclick=closeSheet
}
