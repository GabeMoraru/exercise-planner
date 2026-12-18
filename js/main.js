// on the web the device copy waits for sign-in: it belongs to one account
const web=onWeb();if(!web)local();pending=!known;render();
window.claude?.hot?.snapshot?.(()=>({view,sx,draft,hg,query}));
const resume=d=>{
 if(!d?.view)return;
 view=d.view==='gear'?'hist':d.view;sx=d.sx||sx;draft=d.draft||{};hg=d.hg||hg;query=d.query||'';
 render()
};
window.claude?.hot?.ready?window.claude.hot.ready(resume):0;
(async()=>{try{
 const cloud=await cloudConnect();
 if(!cloud)throw 0;db=cloud.db;uid=cloud.uid;col='data/users/'+uid;
 if(web){pending=!known;render()}
 const timer=setTimeout(()=>{toast('Working from this device for now');ready()},10000);
 db.collection(col).onSnapshot(q=>{clearTimeout(timer);if(q.metadata?.fromCache&&!q.docs.length)return;
  let hasCfg=false;const was=canon([st.cfg,st.sess]),held=[st.cfg,{...st.sess}];
  q.docs.forEach(d=>{const v=d.data();if(d.id==='widget')return;if(d.id==='cfg'){hasCfg=true;st.cfg=norm(JSON.parse(JSON.stringify(v)))}else if(!(view==='sess'&&d.id===sx.id))st.sess[d.id]=JSON.parse(JSON.stringify(v))});
  // a setup made on this device before the first sync
  if(!hasCfg&&!q.metadata?.fromCache&&st.cfg.gyms)saveCfg();
  // our own save comes back as a snapshot; redrawing then would cut off the tap's animation,
  // so keep the objects the open view's handlers already hold, or their next edit is lost
  const same=canon([st.cfg,st.sess])===was;
  if(same){st.cfg=held[0];Object.assign(st.sess,held[1])}
  _bc=null;saveLocal();const first=pending;pending=false;if(view!=='sess'&&!panel.open&&(first||!same))render()},e=>{clearTimeout(timer);toast('Sync paused; saving on this device');ready()});
}catch(e){if(web&&!known)local();ready()}})();
// JSON with sorted keys, so a synced copy compares equal to the local one
function canon(x){return JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)):v)}
function ready(){if(pending){pending=false;render()}}
