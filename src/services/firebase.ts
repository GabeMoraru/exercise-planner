// @ts-nocheck
/* The real sync backend: Firebase Auth (Google sign-in) and Firestore, behind the small interface cloud.js uses.
   cloud.js loads this module on demand, so the first screen never waits for the SDK.
   test/support/firebase.js implements the same interface as window.firebaseStandIn. */
import {initializeApp} from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
} from 'firebase/firestore';

export function createFirebaseBackend(config) {
  const app = initializeApp(config),
    auth = getAuth(app),
    google = new GoogleAuthProvider();
  // keeps the plan and logged sets usable without signal, shared across tabs
  const firestore = initializeFirestore(app, {
    localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()}),
  });
  return {
    get currentUser() {
      return auth.currentUser;
    },
    onAuthStateChanged: (callback) => onAuthStateChanged(auth, callback),
    signInWithPopup: () => signInWithPopup(auth, google),
    signInWithRedirect: () => signInWithRedirect(auth, google),
    getRedirectResult: () => getRedirectResult(auth),
    signOut: () => signOut(auth),
    // next gets {metadata: {fromCache}, docs: [{id, data()}]}
    watchCollection: (path, next, fail) => onSnapshot(collection(firestore, path), next, fail),
    setDocument: (path, value) => setDoc(doc(firestore, path), value),
  };
}
