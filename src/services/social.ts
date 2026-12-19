/* Friends and sharing in Firestore, beside the account's own documents. firestore.rules decides who reads what:
   share/<uid>                     {j: JSON of the shared profile}: the owner and their friends read it
   share/<uid>/friends/<friendUid> {name, since}: who may read; added on accepting a request, either side removes
   share/<uid>/requests/<from>     {name, handle, at}: a friend request to <uid>; the two of them read and remove it
   share/<uid>/cheers/<from>_<id>  {from, name, session, label, at}: a friend's cheer on a workout; only the owner reads
   handles/<handle>                {uid, name}: a username, read one at a time by its exact name, never listed */
import {signedInBackend} from './cloud.svelte.ts';
import type {SyncBackend} from './backend.ts';

/** what friends see: activity only, never loads, reps or RIR */
export interface SharedProfile {
  name: string;
  level: number;
  xp: number;
  streak: number;
  best: number;
  week: {monday: string; done: number; target: number};
  /** XP earned in `week`, for the weekly board */
  weekXp: number;
  recent: {id: string; date: string; label: string; sets: number; minutes: number | null}[];
  badges: string[];
  /** the username (profiles shared before usernames have none) */
  handle?: string;
}
export interface Friend {
  uid: string;
  name: string;
}
/** someone behind a username */
export interface Person {
  uid: string;
  name: string;
  handle: string;
}
/** a friend request received */
export interface FriendRequest extends Person {
  at: number;
}
export interface Cheer {
  from: string;
  name: string;
  session: string;
  label: string;
  at: number;
}

// firestore.rules checks the same pattern
export const HANDLE_MIN = 3;
export const HANDLE_MAX = 20;
const HANDLE_PATTERN = /^[a-z][a-z0-9_]{2,19}$/;
export const validHandle = (handle: string) => HANDLE_PATTERN.test(handle);
/** what was typed as a username: lower case, no @, only letters, digits and _ */
export const normalizeHandle = (typed: string) =>
  typed
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, HANDLE_MAX);

type Documents = Pick<SyncBackend, 'setDocument' | 'getDocument' | 'listDocuments' | 'deleteDocument'>;
const WAIT_MS = 15000;
// with no connection a write waits for the server forever: give up instead, so the screen never hangs
const within = <T>(work: Promise<T>): Promise<T> =>
  Promise.race([work, new Promise<T>((_, fail) => setTimeout(() => fail(new Error('timeout')), WAIT_MS))]);
function signedIn(): {backend: Documents; uid: string} {
  const sync = signedInBackend(),
    uid = sync?.currentUser?.uid;
  if (!sync || !uid) throw new Error('Sign in to use friends');
  return {
    uid,
    backend: {
      setDocument: (path, value) => within(sync.setDocument(path, value)),
      getDocument: (path) => within(sync.getDocument(path)),
      listDocuments: (path) => within(sync.listDocuments(path)),
      deleteDocument: (path) => within(sync.deleteDocument(path)),
    },
  };
}
export async function publishProfile(profile: SharedProfile) {
  const {backend, uid} = signedIn();
  await backend.setDocument('share/' + uid, {j: JSON.stringify(profile)});
}
export async function unpublishProfile() {
  const {backend, uid} = signedIn();
  await backend.deleteDocument('share/' + uid);
}
/** a friend's profile; null while they don't share (or the rules refuse it) */
export async function readProfile(friendUid: string): Promise<SharedProfile | null> {
  const {backend} = signedIn();
  try {
    const raw = (await backend.getDocument('share/' + friendUid)) as {j?: string} | null;
    return raw?.j ? (JSON.parse(raw.j) as SharedProfile) : null;
  } catch {
    return null;
  }
}

/** who has this username; null when nobody does */
export async function lookUpHandle(handle: string): Promise<Person | null> {
  const {backend} = signedIn();
  const found = (await backend.getDocument('handles/' + handle)) as {uid?: string; name?: string} | null;
  return found?.uid ? {uid: found.uid, name: String(found.name ?? ''), handle} : null;
}
export class HandleTaken extends Error {}
/** Takes a username (or updates the name on your own), then lets the old one go. HandleTaken when someone has it. */
export async function claimHandle(handle: string, name: string, previous?: string) {
  const {backend, uid} = signedIn();
  if (!validHandle(handle)) throw new Error('Not a username: ' + handle);
  const holder = await lookUpHandle(handle);
  if (holder && holder.uid !== uid) throw new HandleTaken(handle);
  try {
    await backend.setDocument('handles/' + handle, {uid, name});
  } catch (e) {
    // taken a moment ago by someone else: the rules refuse writing over another account's username
    if ((e as {code?: string})?.code === 'permission-denied') throw new HandleTaken(handle);
    throw e;
  }
  if (previous && previous !== handle) await backend.deleteDocument('handles/' + previous).catch(() => {});
}

/** a request is good for this long; an older one can no longer make you friends (firestore.rules) */
export const REQUEST_DAYS = 30;
/** Asks someone to be friends under your username, with the name it shows (the rules check both match). */
export async function sendRequest(to: string, handle: string) {
  const {backend, uid} = signedIn();
  if (to === uid) throw new Error('That’s you');
  const mine = await lookUpHandle(handle);
  if (mine?.uid !== uid) throw new Error('Not your username: ' + handle);
  await backend.setDocument(`share/${to}/requests/${uid}`, {name: mine.name, handle, at: Date.now()});
}
/** whether a request you sent is still waiting */
export async function requestWaiting(to: string): Promise<boolean> {
  const {backend, uid} = signedIn();
  return !!(await backend.getDocument(`share/${to}/requests/${uid}`));
}
export async function cancelRequest(to: string) {
  const {backend, uid} = signedIn();
  await backend.deleteDocument(`share/${to}/requests/${uid}`);
}
/** requests received, oldest first; expired ones are cleared */
export async function listRequests(): Promise<FriendRequest[]> {
  const {backend, uid} = signedIn(),
    oldest = Date.now() - REQUEST_DAYS * 864e5;
  const all = (await backend.listDocuments(`share/${uid}/requests`)).map((d) => {
    const r = d.data() as {name?: unknown; handle?: unknown; at?: unknown};
    return {uid: d.id, name: String(r.name ?? ''), handle: String(r.handle ?? ''), at: Number(r.at) || 0};
  });
  all
    .filter((r) => r.at < oldest)
    .forEach((r) => backend.deleteDocument(`share/${uid}/requests/${r.uid}`).catch(() => {}));
  return all.filter((r) => r.at >= oldest).sort((a, b) => a.at - b.at);
}
/** Each side may then read the other: their list (the rules check their request to you) and your own; the request goes.
    A side already there (friends before, or a retry after one write failed) is left as it is. */
export async function acceptRequest(from: Person, myName: string) {
  const {backend, uid} = signedIn(),
    since = Date.now(),
    theirs = `share/${from.uid}/friends/${uid}`,
    mine = `share/${uid}/friends/${from.uid}`;
  if (!(await backend.getDocument(theirs))) await backend.setDocument(theirs, {name: myName, since});
  if (!(await backend.getDocument(mine))) await backend.setDocument(mine, {name: from.name, since});
  // theirs to you, and yours to them if you both asked: neither may bring a removed friend back later
  await Promise.all([
    backend.deleteDocument(`share/${uid}/requests/${from.uid}`),
    backend.deleteDocument(`share/${from.uid}/requests/${uid}`),
  ]);
}
export async function declineRequest(from: string) {
  const {backend, uid} = signedIn();
  await backend.deleteDocument(`share/${uid}/requests/${from}`);
}
export async function listFriends(): Promise<Friend[]> {
  const {backend, uid} = signedIn();
  return (await backend.listDocuments(`share/${uid}/friends`)).map((d) => ({
    uid: d.id,
    name: String((d.data() as {name?: unknown}).name ?? ''),
  }));
}
/** Both sides go, and any request between you: coming back takes a new request. */
export async function removeFriend(friendUid: string) {
  const {backend, uid} = signedIn();
  await Promise.all([
    backend.deleteDocument(`share/${uid}/friends/${friendUid}`),
    backend.deleteDocument(`share/${friendUid}/friends/${uid}`),
    backend.deleteDocument(`share/${uid}/requests/${friendUid}`),
    backend.deleteDocument(`share/${friendUid}/requests/${uid}`),
  ]);
}

export async function sendCheer(friendUid: string, session: string, label: string, myName: string) {
  const {backend, uid} = signedIn();
  await backend.setDocument(`share/${friendUid}/cheers/${uid}_${session}`, {
    from: uid,
    name: myName,
    session,
    // the rules' limit; workout names are far shorter
    label: label.slice(0, 40),
    at: Date.now(),
  });
}
/** whether you are still in the friend's list (a friend may read their own entry there) */
export async function stillFriendOf(friendUid: string): Promise<boolean> {
  const {backend, uid} = signedIn();
  return !!(await backend.getDocument(`share/${friendUid}/friends/${uid}`).catch(() => null));
}
const CHEERS_KEPT_DAYS = 30;
/** Cheers received, newest first. A time ahead of this clock reads as now; cheers older than a month are cleared. */
export async function listCheers(): Promise<Cheer[]> {
  const {backend, uid} = signedIn(),
    now = Date.now(),
    docs = await backend.listDocuments(`share/${uid}/cheers`),
    old = docs.filter((d) => (d.data() as Cheer).at < now - CHEERS_KEPT_DAYS * 864e5);
  old.forEach((d) => backend.deleteDocument(`share/${uid}/cheers/${d.id}`).catch(() => {}));
  return docs
    .filter((d) => !old.includes(d))
    .map((d) => {
      const cheer = d.data() as Cheer;
      return {...cheer, at: Math.min(cheer.at, now)};
    })
    .sort((a, b) => b.at - a.at);
}
