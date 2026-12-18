// @ts-nocheck
import {toast} from '../model/select.ts';
import {local, setPending} from '../model/store.ts';
import {render} from '../ui/views.ts';
/* Where data syncs: Google sign-in (Firebase Auth) and Firestore, under data/users/<uid> paths and
   behind the small API the sync code uses (collection().onSnapshot, doc().set). The SDK lives in firebase.js.
   Firestore rules (firestore.rules) let each account read and write only its own path. */
// The web app's Firebase config. Not a secret: the rules decide who reads what.
// Empty: the web version has no sign-in and saves on the device only.
const FIREBASE = {
  apiKey: 'AIzaSyBvIu7s-J8DkClN4vK_gA4V5C2RCFOrbYc',
  authDomain: 'liftforma.com',
  projectId: 'forma-44da8',
  appId: '1:1085582015154:web:e41f6ff849fd44f55de7ab',
};
export let authNeeded = false,
  firebaseBackend = null;
// the web app with Firebase set up (a test may supply window.firebaseStandIn, see test/support/firebase.js)
export const onWeb = () =>
  !!(
    window.firebaseStandIn ||
    (FIREBASE.apiKey && /(^|\.)(liftforma\.com|github\.io|localhost)$/.test(location.hostname))
  );
const firebaseReady = async () =>
  window.firebaseStandIn || (await import('./firebase.ts')).createFirebaseBackend(FIREBASE);
// {db, uid} once this viewer can sync, null to stay on this device
export async function cloudConnect() {
  if (!onWeb()) return null;
  firebaseBackend = await firebaseReady();
  // a failed redirect sign-in (the popup fallback) only reports back here
  firebaseBackend.getRedirectResult().catch((e) => {
    const m = authError(e);
    if (m) toast(m);
  });
  // signed out: show the sign-in screen until someone signs in
  const user = await new Promise((done) => {
    let got = false;
    firebaseBackend.onAuthStateChanged((u) => {
      if (got) return;
      if (u) {
        got = true;
        authNeeded = false;
        done(u);
      } else {
        authNeeded = true;
        setPending(false);
        render();
      }
    });
  });
  // the device copy belongs to one account: another account's starts empty
  try {
    if (localStorage.getItem('wp1u') === user.uid) local();
    else {
      localStorage.removeItem('wp1');
      localStorage.setItem('wp1u', user.uid);
    }
  } catch (e) {}
  // each doc is stored as {j: JSON}, so Firestore's limits (no nested arrays, no undefined) never bite
  const wrap = (d) => {
    const v = d.data();
    return {id: d.id, data: () => (typeof v?.j === 'string' ? JSON.parse(v.j) : v)};
  };
  return {
    uid: user.uid,
    db: {
      collection: (path) => ({
        onSnapshot: (next, fail) =>
          firebaseBackend.watchCollection(path, (q) => next({metadata: q.metadata, docs: q.docs.map(wrap)}), fail),
      }),
      doc: (path) => ({set: (value) => firebaseBackend.setDocument(path, {j: JSON.stringify(value)})}),
    },
  };
}
// sign-in screen actions; each resolves to an error message, or '' when done
const authError = (e) =>
  ({
    'auth/network-request-failed': 'No connection. Try again.',
    'auth/too-many-requests': 'Too many tries. Wait a minute.',
    'auth/user-disabled': 'This account is disabled.',
    'auth/unauthorized-domain': 'Sign-in is not set up for this site.',
    'auth/popup-closed-by-user': '',
    'auth/cancelled-popup-request': '',
    'auth/user-cancelled': '',
  })[e?.code] ?? 'Could not sign in. Try again.';
export const webAuth = {
  // home-screen apps (iOS) may refuse popups: sign in by leaving the page instead
  google() {
    return firebaseBackend
      .signInWithPopup()
      .catch((e) =>
        /popup-blocked|operation-not-supported/.test(e?.code)
          ? firebaseBackend.signInWithRedirect()
          : Promise.reject(e),
      )
      .then(() => '', authError);
  },
  // the device copy goes with the account
  async signOut() {
    await firebaseBackend.signOut();
    try {
      localStorage.removeItem('wp1');
      localStorage.removeItem('wp1u');
    } catch (e) {}
    location.reload();
  },
};
