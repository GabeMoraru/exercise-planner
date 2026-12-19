/* Friends and sharing in Firestore, beside the account's own documents. firestore.rules decides who reads what:
   share/<uid>                     {j: JSON of the shared profile}: the owner and their friends read it
   share/<uid>/friends/<friendUid> {name, code, since}: who may read; added on accepting an invite, either side removes
   share/<uid>/cheers/<from>_<id>  {from, name, session, label, at}: a friend's cheer on a workout; only the owner reads
   invites/<code>                  {from, name, exp}: read by its code when signed in, never listed */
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
}
export interface Friend {
  uid: string;
  name: string;
}
export interface Invite {
  from: string;
  name: string;
  exp: number;
}
export interface Cheer {
  from: string;
  name: string;
  session: string;
  label: string;
  at: number;
}

const INVITE_DAYS = 7;
// no 0/O or 1/I/L, so a code read aloud or typed is never ambiguous
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 8;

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

export async function createInvite(name: string): Promise<string> {
  const {backend, uid} = signedIn(),
    random = crypto.getRandomValues(new Uint32Array(CODE_LENGTH)),
    code = [...random].map((n) => CODE_LETTERS[n % CODE_LETTERS.length]).join('');
  await backend.setDocument('invites/' + code, {from: uid, name, exp: Date.now() + INVITE_DAYS * 864e5});
  return code;
}
export const normalizeCode = (typed: string) =>
  typed
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH);
/** the invite behind a code; null when there is none or it expired */
export async function readInvite(code: string): Promise<Invite | null> {
  const {backend} = signedIn();
  const invite = (await backend.getDocument('invites/' + code).catch(() => null)) as Invite | null;
  return invite && invite.exp > Date.now() ? invite : null;
}
/** Each side may then read the other: the inviter's list (the rules check the code) and your own.
    A side already there (friends before, or a retry after one write failed) is left as it is. */
export async function acceptInvite(code: string, invite: Invite, myName: string) {
  const {backend, uid} = signedIn(),
    since = Date.now();
  if (invite.from === uid) throw new Error('That’s your own code');
  const theirs = `share/${invite.from}/friends/${uid}`,
    mine = `share/${uid}/friends/${invite.from}`;
  if (!(await backend.getDocument(theirs))) await backend.setDocument(theirs, {name: myName, code, since});
  if (!(await backend.getDocument(mine))) await backend.setDocument(mine, {name: invite.name, code, since});
}
export async function listFriends(): Promise<Friend[]> {
  const {backend, uid} = signedIn();
  return (await backend.listDocuments(`share/${uid}/friends`)).map((d) => ({
    uid: d.id,
    name: String((d.data() as {name?: unknown}).name ?? ''),
  }));
}
/** Both sides go; the invite they came in with goes too, so its code can't bring them back. */
export async function removeFriend(friendUid: string) {
  const {backend, uid} = signedIn(),
    entry = (await backend.getDocument(`share/${uid}/friends/${friendUid}`)) as {code?: string} | null,
    invite = entry?.code
      ? ((await backend.getDocument('invites/' + entry.code).catch(() => null)) as Invite | null)
      : null;
  await Promise.all([
    backend.deleteDocument(`share/${uid}/friends/${friendUid}`),
    backend.deleteDocument(`share/${friendUid}/friends/${uid}`),
    invite?.from === uid ? backend.deleteDocument('invites/' + entry?.code) : null,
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
