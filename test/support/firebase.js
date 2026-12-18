// A stand-in for Firebase Auth (Google sign-in) and Firestore, for js/cloud.js. Use: p.addInitScript(fakeFirebase, seed).
// Accounts and documents live in sessionStorage so they survive reloads. Writes outside
// data/users/<signed-in uid>/ are refused, like firestore.rules; seed.readOnly refuses every write.
// seed (applied on the first load only): uid = already signed in, docs = {path: {j: JSON}}.
// Google sign-in signs in window.googleAs (an email, new ones get an account); window.popupError makes the popup fail with that code.
module.exports=function fakeFirebase(seed={}){
 if(!sessionStorage.getItem('fbSeeded')){sessionStorage.setItem('fbSeeded','1');if(seed.uid)sessionStorage.setItem('fbUser',seed.uid);if(seed.docs)sessionStorage.setItem('fbDocs',JSON.stringify(seed.docs))}
 const load=k=>JSON.parse(sessionStorage.getItem(k)||'{}'),keep=(k,v)=>sessionStorage.setItem(k,JSON.stringify(v));
 const accounts=load('fbAccounts'),docs=load('fbDocs'),listeners=[],subs=[];
 let current=sessionStorage.getItem('fbUser')?{uid:sessionStorage.getItem('fbUser'),email:accounts[sessionStorage.getItem('fbUser')]?.email}:null;
 const fail=code=>Promise.reject(Object.assign(new Error(code),{code}));
 const become=u=>{current=u;u?sessionStorage.setItem('fbUser',u.uid):sessionStorage.removeItem('fbUser');listeners.forEach(cb=>setTimeout(()=>cb(current),0))};
 const google=()=>{
  const email=window.googleAs;if(!email)return fail('auth/popup-closed-by-user');
  let uid=Object.keys(accounts).find(k=>accounts[k].email===email);
  if(!uid){uid='u'+(Object.keys(accounts).length+1);accounts[uid]={email};keep('fbAccounts',accounts)}
  return Promise.resolve(become({uid,email}))
 };
 const auth={
  get currentUser(){return current},
  onAuthStateChanged(cb){listeners.push(cb);setTimeout(()=>cb(current),10);return()=>{}},
  signInWithPopup:()=>window.popupError?fail(window.popupError):google(),
  // the real one leaves the page and comes back signed in
  signInWithRedirect:()=>{window.redirected=true;return google()},
  getRedirectResult:()=>Promise.resolve({user:null}),
  signOut:()=>Promise.resolve(become(null))
 };
 const snapshot=path=>({metadata:{fromCache:false},docs:Object.entries(docs).filter(([k])=>k.slice(0,k.lastIndexOf('/'))===path).map(([k,v])=>({id:k.split('/').pop(),data:()=>v}))});
 const fs={
  enablePersistence:()=>Promise.resolve(),
  collection:path=>({onSnapshot(next){if(!path.startsWith('data/users/'+current?.uid))throw new Error('permission-denied');subs.push([path,next]);setTimeout(()=>next(snapshot(path)),10);return()=>{}}}),
  doc:path=>({set(v){if(seed.readOnly||!current||!path.startsWith('data/users/'+current.uid+'/'))return fail('permission-denied');if(Object.keys(v).join()!=='j'||typeof v.j!=='string')return fail('invalid-shape');docs[path]=v;keep('fbDocs',docs);subs.forEach(([p,next])=>p===path.slice(0,path.lastIndexOf('/'))&&setTimeout(()=>next(snapshot(p)),10));return Promise.resolve()}})
 };
 window.firebase={apps:[],initializeApp(){this.apps.push({})},auth:Object.assign(()=>auth,{GoogleAuthProvider:function(){}}),firestore:()=>fs};
};
