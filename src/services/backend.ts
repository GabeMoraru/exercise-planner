/* The small surface the app needs from its sync backend. firebase.ts implements it with the Firebase SDK;
   test/support/firebase.js implements it in memory as window.firebaseStandIn. */
export interface AuthUser {
  uid: string;
  email?: string | null;
  displayName?: string | null;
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
  /** the account's documents are stored as {j: JSON}, so Firestore's limits (no nested arrays, no undefined) never bite */
  setDocument(path: string, value: Record<string, unknown>): Promise<void>;
  /** null when it does not exist; rejects when the rules refuse it */
  getDocument(path: string): Promise<unknown>;
  listDocuments(path: string): Promise<SnapshotDoc[]>;
  deleteDocument(path: string): Promise<void>;
}
declare global {
  interface Window {
    firebaseStandIn?: SyncBackend;
  }
}
