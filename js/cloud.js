/* Where data syncs. In the Claude artifact: its db, keyed by the viewer's Claude user id.
   On the web (GitHub Pages): Firebase sign-in and Firestore, under the same data/users/<uid> paths and
   behind the same small API the sync code uses (collection().onSnapshot, doc().set).
   Firestore rules (firestore.rules) let each account read and write only its own path. */
// The web app's Firebase config. Not a secret: the rules decide who reads what.
// Empty: the web version has no sign-in and saves on the device only.
const FIREBASE={apiKey:'AIzaSyBvIu7s-J8DkClN4vK_gA4V5C2RCFOrbYc',authDomain:'forma-44da8.firebaseapp.com',projectId:'forma-44da8',appId:'1:1085582015154:web:e41f6ff849fd44f55de7ab'};
const FB_SDK='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
let authNeeded=false,fbAuth=null;
// the web app with Firebase set up (a test may supply its own window.firebase); never inside Claude
const onWeb=()=>!window.claude&&!!(window.firebase||FIREBASE.apiKey&&/(^|\.)(github\.io|localhost)$/.test(location.hostname));
const loadScript=src=>new Promise((done,fail)=>{const s=document.createElement('script');s.src=src;s.onload=done;s.onerror=fail;document.head.append(s)});
async function firebaseReady(){
 if(!window.firebase)for(const part of ['app','auth','firestore'])await loadScript(FB_SDK+part+'-compat.js');
 if(!firebase.apps.length)firebase.initializeApp(FIREBASE);
 return firebase
}
// {db, uid} once this viewer can sync, null to stay on this device
async function cloudConnect(){
 if(window.claude){
  const db=await window.claude.use?.('db'),user=db&&await window.claude.use('user');
  return db&&user?{db,uid:await user.id()}:null
 }
 if(!onWeb())return null;
 const fb=await firebaseReady(),fs=fb.firestore();
 // keeps the plan and logged sets usable without signal; a second tab just goes without
 try{fs.enablePersistence({synchronizeTabs:true}).catch(()=>{})}catch(e){}
 fbAuth=fb.auth();
 // signed out: show the sign-in screen until someone signs in
 const user=await new Promise(done=>{let got=false;
  fbAuth.onAuthStateChanged(u=>{
   if(got)return;
   if(u){got=true;authNeeded=false;done(u)}
   else{authNeeded=true;pending=false;render()}
  })
 });
 // the device copy belongs to one account: another account's starts empty
 try{
  if(localStorage.getItem('wp1u')===user.uid)local();
  else{localStorage.removeItem('wp1');localStorage.setItem('wp1u',user.uid)}
 }catch(e){}
 // each doc is stored as {j: JSON}, so Firestore's limits (no nested arrays, no undefined) never bite
 const wrap=d=>{const v=d.data();return{id:d.id,data:()=>typeof v?.j==='string'?JSON.parse(v.j):v}};
 return {uid:user.uid,db:{
  collection:path=>({onSnapshot:(next,fail)=>fs.collection(path).onSnapshot(q=>next({metadata:q.metadata,docs:q.docs.map(wrap)}),fail)}),
  doc:path=>({set:value=>fs.doc(path).set({j:JSON.stringify(value)})})
 }}
}
// sign-in screen actions; each resolves to an error message, or '' when done
const authError=e=>({
 'auth/invalid-credential':'Wrong email or password.','auth/wrong-password':'Wrong email or password.','auth/user-not-found':'No account with that email.',
 'auth/invalid-email':'Check the email address.','auth/email-already-in-use':'That email has an account. Sign in instead.',
 'auth/weak-password':'Use at least 6 characters.','auth/too-many-requests':'Too many tries. Wait a minute.',
 'auth/network-request-failed':'No connection. Try again.','auth/popup-blocked':'Popup blocked. Use email instead.',
 'auth/popup-closed-by-user':'','auth/cancelled-popup-request':''
})[e?.code]??'Could not sign in. Try again.';
const webAuth={
 google:()=>fbAuth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(()=>'',authError),
 signIn:(email,password)=>fbAuth.signInWithEmailAndPassword(email,password).then(()=>'',authError),
 create:(email,password)=>fbAuth.createUserWithEmailAndPassword(email,password).then(()=>'',authError),
 reset:email=>fbAuth.sendPasswordResetEmail(email).then(()=>'',authError),
 // the device copy goes with the account
 async signOut(){await fbAuth.signOut();try{localStorage.removeItem('wp1');localStorage.removeItem('wp1u')}catch(e){}location.reload()}
};
// home-screen install on the web: app name, icon, full screen
if(!window.claude)document.head.insertAdjacentHTML('beforeend',`<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/icon-180.png"><meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Forma">`);
