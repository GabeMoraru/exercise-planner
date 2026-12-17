local();pending=!known;render();
window.claude?.hot?.snapshot?.(()=>({view,sx,draft,hg,query,rEnd,rLen}));
const resume=d=>{
 if(!d?.view)return;
 view=d.view==='gear'?'hist':d.view;sx=d.sx||sx;draft=d.draft||{};hg=d.hg||hg;query=d.query||'';
 if(d.rEnd>Date.now()){
  restStart((d.rEnd-Date.now())/1000);rLen=d.rLen;tick()
 }
 render()
};
window.claude?.hot?.ready?window.claude.hot.ready(resume):0;
(async()=>{try{
 db=await window.claude?.use?.('db');const user=db&&await window.claude.use('user');
 if(!db||!user)throw 0;uid=await user.id();col='data/users/'+uid;
 const timer=setTimeout(()=>{toast('Working from this device for now');ready()},10000);
 db.collection(col).onSnapshot(q=>{clearTimeout(timer);if(q.metadata?.fromCache&&!q.docs.length)return;
  let hasCfg=false;
  q.docs.forEach(d=>{const v=d.data();if(d.id==='widget')return;if(d.id==='cfg'){hasCfg=true;st.cfg=norm(JSON.parse(JSON.stringify(v)))}else if(!(view==='sess'&&d.id===sx.id))st.sess[d.id]=JSON.parse(JSON.stringify(v))});
  // a setup made on this device before the first sync
  if(!hasCfg&&!q.metadata?.fromCache&&st.cfg.gyms)saveCfg();
  _bc=null;saveLocal();pending=false;if(view!=='sess'&&!panel.open)render()},e=>{clearTimeout(timer);toast('Sync paused; saving on this device');ready()});
}catch(e){ready()}})();
function ready(){if(pending){pending=false;render()}}
