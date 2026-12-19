/* Sharing with friends: the shared profile and keeping it published, friends and their progress, invites and cheers.
   Device-only saves (no sign-in) have none of it. Data access is services/social.ts. */
import {today} from '../lib/clock.svelte.ts';
import {add, monday} from '../lib/dates.ts';
import {toast} from '../lib/feedback.svelte.ts';
import {templatesOf} from '../model/plan.svelte.ts';
import {badges, points, sessionPoints} from '../model/points.svelte.ts';
import {doneList, saveCfg, store, totalLogged} from '../model/store.svelte.ts';
import {account} from '../services/cloud.svelte.ts';
import * as social from '../services/social.ts';
import type {Cheer, Invite, SharedProfile} from '../services/social.ts';

const NAME_MAX = 24;
export const canShare = () => account.signedIn;
export const sharing = () => account.signedIn && !!store.cfg.share?.on;
// capped: the default comes from the Google name or the email, and the rules refuse names past 40 characters
export const shareName = () => (store.cfg.share?.name || account.firstName || 'Friend').slice(0, NAME_MAX);
/** true (and says so) with no connection: friends need the server */
function offline() {
  if (navigator.onLine) return false;
  toast('You’re offline. Try again with a connection.');
  return true;
}

/** what friends see: activity only, never loads, reps or RIR */
const profile = $derived.by((): SharedProfile => {
  const p = points(),
    week = monday(today());
  let weekXp = 0;
  const recent = doneList()
    .filter((s) => totalLogged(s))
    .slice(-5)
    .reverse()
    .map((s) => ({
      id: s.id,
      date: s.date,
      label: templatesOf(s)[s.tpl].name,
      sets: totalLogged(s),
      minutes: s.started && s.finished ? Math.max(1, Math.round((s.finished - s.started) / 60000)) : null,
    }));
  doneList().forEach((s) => {
    if (monday(s.date) === week) weekXp += sessionPoints(s.id)?.total ?? 0;
  });
  return {
    name: shareName(),
    level: p.level,
    xp: p.xp,
    streak: p.streak,
    best: p.best,
    week: {monday: week, done: p.week.done, target: p.week.target},
    weekXp,
    recent,
    badges: badges()
      .filter((b) => b.earned)
      .map((b) => b.id),
  };
});
export const sharedProfile = (): SharedProfile => profile;

// published only when it changed, a moment after the last change (a finish changes several things at once)
let published = '';
let publishTimer: ReturnType<typeof setTimeout> | undefined;
/** Keeps the shared profile current while sharing (App effect). */
export function keepPublished(next: SharedProfile) {
  const json = JSON.stringify(next);
  if (json === published) return;
  clearTimeout(publishTimer);
  publishTimer = setTimeout(() => {
    social.publishProfile(next).then(
      () => (published = json),
      () => {},
    );
  }, 600);
}

/** Turns sharing on or off; off takes the profile down at once. False when it could not change. */
export async function setSharing(on: boolean): Promise<boolean> {
  if (offline()) return false;
  const was = store.cfg.share;
  try {
    if (on) {
      store.cfg.share = {on: 1, name: shareName()};
      await social.publishProfile(profile);
      published = JSON.stringify(profile);
    } else {
      store.cfg.share = {name: shareName()};
      clearTimeout(publishTimer);
      await social.unpublishProfile();
      published = '';
    }
    saveCfg();
    return true;
  } catch {
    store.cfg.share = was;
    clearTimeout(publishTimer);
    // a write that timed out still goes out once there is a connection: queue its undo after it
    if (on) social.unpublishProfile().catch(() => {});
    else {
      published = '';
      keepPublished(profile);
    }
    toast(on ? 'Couldn’t turn on sharing. Try again.' : 'Couldn’t stop sharing. Try again.');
    return false;
  }
}
export function setShareName(typed: string) {
  const name = typed.trim().slice(0, NAME_MAX);
  if (!name || name === shareName()) return;
  store.cfg.share = {...store.cfg.share, name};
  saveCfg();
}

/* ---------- friends ---------- */
export interface FriendView {
  uid: string;
  name: string;
  /** null: not sharing right now */
  profile: SharedProfile | null;
}
export const friends = $state({list: [] as FriendView[], loaded: false, loading: false, failed: false});
// the lists belong to one account
let listsOf: string | null = null;
function forThisAccount() {
  if (listsOf === account.uid) return;
  listsOf = account.uid;
  friends.list = [];
  friends.loaded = false;
  cheers.list = [];
}
export async function loadFriends() {
  if (!sharing() || friends.loading) return;
  forThisAccount();
  friends.loading = true;
  try {
    const list = await social.listFriends();
    friends.list = await Promise.all(
      list.map(async (f) => {
        const p = await social.readProfile(f.uid);
        return {uid: f.uid, name: p?.name || f.name, profile: p};
      }),
    );
    friends.loaded = true;
    friends.failed = false;
  } catch {
    friends.failed = true;
  } finally {
    friends.loading = false;
  }
}
/** a friend's share is from this week (a profile only updates while its owner opens the app) */
export const sharedThisWeek = (p: SharedProfile | null) => !!p && p.week.monday === monday(today());
/** a friend's streak as far as their last share tells: gone once a whole week passed without a share */
export const streakOf = (p: SharedProfile | null) => (p && p.week.monday >= add(monday(today()), -7) ? p.streak : 0);
/** a friend's XP this week (0 when their last share is from an earlier week) */
export const weekXpOf = (p: SharedProfile | null) => (p && p.week.monday === monday(today()) ? p.weekXp : 0);

export async function removeFriend(uid: string) {
  if (offline()) return false;
  try {
    await social.removeFriend(uid);
    friends.list = friends.list.filter((f) => f.uid !== uid);
    return true;
  } catch {
    toast('Couldn’t remove. Try again.');
    return false;
  }
}

/* ---------- invites ---------- */
export const inviteLink = (code: string) => `${location.origin}/#add=${code}`;
/** Makes an invite and hands it to the share sheet (or copies it). */
export async function shareInvite(): Promise<string | null> {
  if (offline()) return null;
  let code: string;
  try {
    code = await social.createInvite(shareName());
  } catch {
    toast('Couldn’t make an invite. Try again.');
    return null;
  }
  // a link opens Safari, not the Home Screen app: the code works in either
  const text = `Train with me on Forma. In Forma, open Progress, then Friends, and add code ${code}`,
    url = inviteLink(code);
  try {
    if (navigator.share) await navigator.share({title: 'Forma', text, url});
    else {
      await navigator.clipboard.writeText(text + ': ' + url);
      toast('Invite copied');
    }
  } catch {
    // closing the share sheet is fine: the code still shows
  }
  return code;
}
/** an invite code from an opened link (#add=CODE), kept until it is used */
const PENDING_KEY = 'formaAdd';
export function takeLinkedCode() {
  const match = /^#add=([A-Za-z0-9]+)/.exec(location.hash);
  if (!match) return;
  try {
    sessionStorage.setItem(PENDING_KEY, social.normalizeCode(match[1]));
  } catch {
    // no storage: the link just opens the app
  }
  history.replaceState(null, '', location.pathname + location.search);
}
export function pendingCode(): string | null {
  try {
    const code = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    return code;
  } catch {
    return null;
  }
}
export type InviteLookup = {ok: true; invite: Invite} | {ok: false; message: string};
export async function lookUpInvite(typed: string): Promise<InviteLookup> {
  const code = social.normalizeCode(typed);
  if (code.length !== social.CODE_LENGTH) return {ok: false, message: `Codes have ${social.CODE_LENGTH} characters`};
  if (!navigator.onLine) return {ok: false, message: 'You’re offline. Try again with a connection.'};
  const invite = await social.readInvite(code);
  if (!invite) return {ok: false, message: 'That code didn’t work. It may have expired.'};
  if (invite.from === account.uid) return {ok: false, message: 'That’s your own code'};
  return {ok: true, invite};
}
/** Adds the inviter as a friend (turning sharing on: friends see each other). */
export async function acceptInvite(typed: string, invite: Invite): Promise<boolean> {
  const wasSharing = sharing();
  if (!wasSharing && !(await setSharing(true))) return false;
  try {
    await social.acceptInvite(social.normalizeCode(typed), invite, shareName());
    friends.loaded = false;
    return true;
  } catch (e) {
    // a slow connection: the write may still land, and adding again is safe, so sharing stays on for the retry
    if ((e as Error)?.message === 'timeout') {
      toast('Slow connection. Tap Add again.');
      return false;
    }
    // refused: sharing goes back off if it was only turned on for this
    if (!wasSharing) await setSharing(false);
    toast('Couldn’t add. Try again.');
    return false;
  }
}

/* ---------- cheers ---------- */
export const cheered = (friendUid: string, session: string) => !!store.cfg.cheered?.includes(friendUid + '_' + session);
export async function cheer(friendUid: string, session: string, label: string): Promise<boolean> {
  if (offline()) return false;
  try {
    await social.sendCheer(friendUid, session, label, shareName());
  } catch (e) {
    // refused: still friends means this cheer is already there (sent from another device), and it counts
    const refused = (e as {code?: string})?.code === 'permission-denied';
    if (!refused || !(await social.stillFriendOf(friendUid))) {
      toast(refused ? 'You’re no longer friends' : 'Couldn’t cheer. Try again.');
      return false;
    }
  }
  store.cfg.cheered = [...(store.cfg.cheered ?? []), friendUid + '_' + session].slice(-200);
  saveCfg();
  return true;
}
export const cheers = $state({list: [] as Cheer[]});
/** cheers not looked at yet (Friends marks them seen): a dot on the level ring and a line on the Friends row */
export const unseenCheers = () => cheers.list.filter((c) => c.at > (store.cfg.cheersSeen ?? 0)).length;
// each cheer is announced once per visit; it stays new until Friends is opened
let announcedUpTo = 0;
/** Loads cheers received and announces new ones. */
export async function checkCheers() {
  if (!sharing()) return;
  forThisAccount();
  try {
    cheers.list = await social.listCheers();
  } catch {
    return;
  }
  const fresh = cheers.list.filter((c) => c.at > Math.max(store.cfg.cheersSeen ?? 0, announcedUpTo));
  if (!fresh.length) return;
  announcedUpTo = fresh[0].at;
  toast(
    fresh.length === 1 ? `${fresh[0].name} cheered your ${fresh[0].label}` : `${fresh.length} new cheers from friends`,
  );
}
/** Friends is open: every cheer has been seen. */
export function markCheersSeen() {
  const newest = cheers.list[0]?.at;
  // a cheer stamped ahead of this clock must not hide the ones after it
  if (!newest || newest <= (store.cfg.cheersSeen ?? 0)) return;
  store.cfg.cheersSeen = Math.min(newest, Date.now());
  saveCfg();
}
