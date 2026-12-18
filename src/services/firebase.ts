/* The real sync backend: Firebase Auth (Google sign-in) and Firestore, behind SyncBackend.
   cloud.svelte.ts loads this module on demand, so the first screen never waits for the SDK. */
import {initializeApp, type FirebaseOptions} from 'firebase/app';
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
import type {SyncBackend} from './backend.ts';

export function createFirebaseBackend(config: FirebaseOptions): SyncBackend {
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
    watchCollection: (path, next, fail) => onSnapshot(collection(firestore, path), next, fail),
    setDocument: (path, value) => setDoc(doc(firestore, path), value),
  };
}
