/* The small surface the app needs from its sync backend. firebase.ts implements it with the Firebase SDK;
   test/support/firebase.js implements it in memory as window.firebaseStandIn. */
export interface AuthUser {
  uid: string;
  email?: string | null;
}
export interface SnapshotDoc {
  id: string;
  data(): unknown;
}
export interface CollectionSnapshot {
  metadata: {fromCache: boolean};
  docs: SnapshotDoc[];
}
export interface SyncBackend {
  readonly currentUser: AuthUser | null;
  onAuthStateChanged(callback: (user: AuthUser | null) => void): () => void;
  signInWithPopup(): Promise<unknown>;
  signInWithRedirect(): Promise<unknown>;
  getRedirectResult(): Promise<unknown>;
  signOut(): Promise<void>;
  watchCollection(
    path: string,
    next: (snapshot: CollectionSnapshot) => void,
    fail: (error: unknown) => void,
  ): () => void;
  /** each document is stored as {j: JSON}, so Firestore's limits (no nested arrays, no undefined) never bite */
  setDocument(path: string, value: {j: string}): Promise<void>;
}
declare global {
  interface Window {
    firebaseStandIn?: SyncBackend;
  }
}
