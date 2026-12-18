// Web app accounts (js/cloud.js). Run: node test/web.js (needs Playwright + Chromium).
// Outside Claude the app signs in with Firebase and syncs to Firestore. This stands in for both:
// accounts and documents live in sessionStorage so they survive reloads, and writes outside
// data/users/<signed-in uid>/ are refused, like firestore.rules.
const {chromium}=require('playwright'),open=require('./support/app');
function fakeFirebase(){
 const load=k=>JSON.parse(sessionStorage.getItem(k)||'{}'),keep=(k,v)=>sessionStorage.setItem(k,JSON.stringify(v));
 const accounts=load('fbAccounts'),docs=load('fbDocs'),listeners=[],subs=[];
 let current=sessionStorage.getItem('fbUser')?{uid:sessionStorage.getItem('fbUser'),email:accounts[sessionStorage.getItem('fbUser')]?.email}:null;
 const fail=code=>Promise.reject(Object.assign(new Error(code),{code}));
 const become=u=>{current=u;u?sessionStorage.setItem('fbUser',u.uid):sessionStorage.removeItem('fbUser');listeners.forEach(cb=>setTimeout(()=>cb(current),0))};
 const auth={
  get currentUser(){return current},
  onAuthStateChanged(cb){listeners.push(cb);setTimeout(()=>cb(current),10);return()=>{}},
  signInWithEmailAndPassword(email,pass){const a=Object.entries(accounts).find(([,x])=>x.email===email);return a&&a[1].pass===pass?Promise.resolve(become({uid:a[0],email})):fail('auth/invalid-credential')},
  createUserWithEmailAndPassword(email,pass){if(Object.values(accounts).some(x=>x.email===email))return fail('auth/email-already-in-use');if(pass.length<6)return fail('auth/weak-password');const uid='u'+(Object.keys(accounts).length+1);accounts[uid]={email,pass};keep('fbAccounts',accounts);return Promise.resolve(become({uid,email}))},
  signInWithPopup:()=>fail('auth/popup-closed-by-user'),
  sendPasswordResetEmail:()=>Promise.resolve(),
  signOut:()=>Promise.resolve(become(null))
 };
 const snapshot=path=>({metadata:{fromCache:false},docs:Object.entries(docs).filter(([k])=>k.slice(0,k.lastIndexOf('/'))===path).map(([k,v])=>({id:k.split('/').pop(),data:()=>v}))});
 const fs={
  enablePersistence:()=>Promise.resolve(),
  collection:path=>({onSnapshot(next){if(!path.startsWith('data/users/'+current?.uid))throw new Error('permission-denied');subs.push([path,next]);setTimeout(()=>next(snapshot(path)),10);return()=>{}}}),
  doc:path=>({set(v){if(!current||!path.startsWith('data/users/'+current.uid+'/'))return fail('permission-denied');if(Object.keys(v).join()!=='j'||typeof v.j!=='string')return fail('invalid-shape');docs[path]=v;keep('fbDocs',docs);subs.forEach(([p,next])=>p===path.slice(0,path.lastIndexOf('/'))&&setTimeout(()=>next(snapshot(p)),10));return Promise.resolve()}})
 };
 window.firebase={apps:[],initializeApp(){this.apps.push({})},auth:Object.assign(()=>auth,{GoogleAuthProvider:function(){}}),firestore:()=>fs};
}
let fail=0;const check=(ok,name,info)=>{if(!ok)fail++;console.log((ok?'ok   ':'FAIL ')+name+(ok?'':'\n  '+JSON.stringify(info)))};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.clock.setFixedTime(new Date('2026-12-19T09:00:00'));
 await p.addInitScript(fakeFirebase);
 const screen=()=>p.evaluate(()=>({main:document.querySelector('main').className.split(' ')[0],header:!document.getElementById('header').hidden,msg:document.getElementById('authMsg')?.textContent,gyms:(st.cfg.gyms||[]).map(g=>g.name)}));
 const docOf=uid=>p.evaluate(uid=>{const d=JSON.parse(sessionStorage.getItem('fbDocs')||'{}')['data/users/'+uid+'/cfg'];return d&&{raw:Object.keys(d),cfg:JSON.parse(d.j)}},uid);
 const signIn=async(email,pass,create)=>{
  if(create)await p.click('#authMode');
  await p.fill('#authEmail',email);await p.fill('#authPass',pass);await p.click('#authGo');await p.waitForTimeout(400)
 };
 const reload=async()=>{await p.reload();await p.waitForTimeout(500)};
 try{
  await open(p,'',500);
  let s=await screen();
  check(s.main==='welcome'&&s.msg===''&&!s.header,'signed out: the sign-in screen, no header or tabs',s);
  await p.click('#authReset');s=await screen();
  check(s.msg==='Enter your email first.','password reset asks for the email first',s);
  await signIn('a@x.co','wrongpass');s=await screen();
  check(s.msg==='Wrong email or password.','a wrong password says so',s);
  await signIn('a@x.co','secret1',true);s=await screen();
  check(s.main==='welcome'&&s.msg===undefined,'a new account gets the setup screen',s);
  await p.click('#go');await p.waitForTimeout(200);
  await p.click('[data-gid]');await p.fill('#gName','Garage');await p.click('#gymForm .primary');await p.waitForTimeout(400);
  const a=await docOf('u1');
  check(a?.raw.join()==='j'&&a.cfg.gyms?.[0]?.name==='Garage','setup syncs to the account as one JSON field',a);
  await reload();s=await screen();
  check(s.main!=='welcome'&&s.gyms.join()==='Garage','a reload keeps you signed in with your setup',s);
  // sign out from Gym setup: the device copy goes too
  await p.evaluate(()=>goTo('setup'));await p.waitForTimeout(200);
  check(await p.locator('#signOut').count()===1&&/a@x\.co/.test(await p.locator('.account').innerText()),'Gym setup shows the account and Sign out',await p.locator('main').innerText());
  await p.click('#signOut');await p.waitForTimeout(700);s=await screen();
  check(s.main==='welcome'&&s.msg===''&&!await p.evaluate(()=>localStorage.getItem('wp1')),'signing out returns to sign-in and clears the device copy',s);
  // a second account on the same browser starts empty
  await signIn('b@x.co','secret2',true);s=await screen();
  check(s.main==='welcome'&&!s.gyms.length,'another account does not see the first one\'s setup',s);
  await p.click('#go');await p.waitForTimeout(400);
  await p.evaluate(()=>goTo('setup'));await p.click('#signOut');await p.waitForTimeout(700);
  await signIn('a@x.co','secret1');await p.waitForTimeout(300);s=await screen();
  check(s.gyms.join()==='Garage','signing back in brings your setup back from the account',s);
  check((await docOf('u2'))?.cfg.gyms?.[0]?.name==='My gym'&&(await docOf('u1')).cfg.gyms[0].name==='Garage','each account keeps its own data',[await docOf('u1'),await docOf('u2')]);
  check(!errors.length,'no page errors',errors);
 }finally{await b.close()}
 process.exit(fail?1:0)})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
