// @ts-nocheck
import {reduce} from './icons.ts';
/* Shared interaction motion. Views re-render with innerHTML, which would make
   every change jump. On each click, change or input we note where things were,
   and right after the handler redraws we animate the difference:
   - a new selection in a group (Lift/No lift, set tabs, RIR) slides its pill over,
   - elements that appear grow in, and elements that moved glide to their place,
   - a changed value ticks in, and the tapped control (redrawn or not) gives a press.
   Views keep owning their own motion; anything already animating is left alone. */
const MOVE = {ease: 'cubic-bezier(.2,.9,.25,1)', spring: 'cubic-bezier(.2,1.5,.35,1)'};
const ON = '[aria-pressed=true],[aria-current=true],[aria-selected=true],.selected,.on';
// Identify an element across a redraw by its id, data-* or label, else by a button's class + text.
function mKey(el) {
  if (el.id) return '#' + el.id;
  let k = '';
  for (const a of el.attributes)
    if (a.name.startsWith('data-') && a.name !== 'data-live') k += a.name + '=' + a.value + ';';
  if (k) return el.tagName + '[' + k;
  const l = el.getAttribute('aria-label');
  if (l) return el.tagName + '@' + l;
  if (el.tagName === 'BUTTON') return 'B.' + el.className + ':' + el.textContent.trim().slice(0, 40);
  return '';
}
const M_SEL =
  '[id],button,select,input,label,a,summary,canvas,[data-day],[data-ex],[data-gid],[data-set],[data-rir],[data-mode],[data-wg],[aria-label],.row,.surface>*';
function mScan(root) {
  const out = new Map();
  for (const el of root.querySelectorAll(M_SEL)) {
    if (el.closest('svg,.mGhost')) continue;
    let k = mKey(el);
    if (!k) continue;
    if (out.has(k)) {
      let n = 2;
      while (out.has(k + '~' + n)) n++;
      k += '~' + n;
    }
    out.set(k, el);
  }
  return out;
}
function mSig(el) {
  const t = el.childElementCount <= 6 ? el.textContent.trim().slice(0, 80) : '';
  return (
    (el.className.baseVal ?? el.className) +
    '|' +
    el.matches(ON) +
    '|' +
    el.disabled +
    '|' +
    (el.type === 'checkbox' ? el.checked : (el.value ?? '')) +
    '|' +
    t
  );
}
function mLook(el) {
  const c = getComputedStyle(el);
  return {bg: c.backgroundColor, img: c.backgroundImage, r: c.borderRadius, sh: c.boxShadow, color: c.color};
}
let mSnap = null,
  mObs = null;
const mEnds = new Set();
function mRoot(t) {
  return t?.closest?.('dialog[open],main');
}
function mShot(root) {
  const els = mScan(root),
    items = new Map(),
    base = root.getBoundingClientRect();
  els.forEach((el, k) => {
    const r = el.getBoundingClientRect();
    const it = {
      el,
      x: r.left - base.left,
      y: r.top - base.top + root.scrollTop,
      w: r.width,
      h: r.height,
      sig: mSig(el),
      on: el.matches(ON),
    };
    // groups keep each member's look, so a new pick can slide over from the old one
    if (it.on || el.parentElement?.querySelector(':scope>' + ON.split(',').join(',:scope>')))
      Object.assign(it, mLook(el), {
        px: r.left - el.parentElement.getBoundingClientRect().left - el.parentElement.clientLeft,
        py: r.top - el.parentElement.getBoundingClientRect().top - el.parentElement.clientTop,
      });
    items.set(k, it);
  });
  return {root, items, els};
}
function mTake(e) {
  if (reduce.matches) return;
  // a slide still running would be measured mid-way and restore the wrong styles: finish it first
  mEnds.forEach((end) => end());
  const root = mRoot(e.target);
  if (!root) return;
  // a sheet's handler often redraws the page behind it too (pick a gym, save settings)
  const shots = [mShot(root)];
  if (root.tagName === 'DIALOG') shots.push(mShot(document.querySelector('main')));
  const hit = e.target.closest?.('button,[data-day],.row,label,select,input');
  mSnap = {shots, hit: hit && [...shots[0].els].find(([, el]) => el === hit)?.[0], at: performance.now()};
  mObs.disconnect();
  for (const x of shots)
    mObs.observe(x.root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-pressed', 'aria-current', 'aria-selected', 'class', 'disabled', 'hidden', 'open'],
    });
  setTimeout(() => {
    if (mSnap && performance.now() - mSnap.at >= 590) {
      mSnap = null;
      mObs.disconnect();
    }
  }, 600);
}
function mBusy(root) {
  // our own WAAPI work and the views' motion() calls; CSS animations don't block
  return document
    .getAnimations()
    .filter(
      (a) =>
        !(a instanceof CSSAnimation || a instanceof CSSTransition) &&
        a.playState === 'running' &&
        a.effect?.target &&
        root.contains(a.effect.target),
    )
    .map((a) => a.effect.target);
}
function mDiff() {
  const s = mSnap;
  mSnap = null;
  mObs.disconnect();
  if (!s || reduce.matches) return;
  s.shots.forEach((x, i) => {
    if (x.root.isConnected) mDiffRoot(x, i ? null : s.hit);
  });
}
function mDiffRoot({root, items}, hit) {
  const now = mScan(root);
  let fresh = 0;
  now.forEach((_, k) => {
    if (!items.has(k)) fresh++;
  });
  // a whole new screen (tab change, next sheet) has its own entrance
  if (now.size && fresh / now.size > 0.6) return;
  const busy = mBusy(root);
  if (busy.includes(root) || busy.includes(root.firstElementChild)) return;
  const inBusy = (el) => busy.some((b) => b === el || b.contains(el)),
    done = new Set();
  const base = root.getBoundingClientRect();
  // 1. a pill slides to the new pick
  now.forEach((el, k) => {
    const was = items.get(k);
    if (!el.matches(ON) || was?.on) return;
    const group = el.parentElement;
    if (!group || done.has(group)) return;
    const from = [...group.children]
      .map((c) => [c, mKeyIn(now, c)])
      .map(([, ck]) => items.get(ck))
      .find((x) => x?.on && x.bg);
    if (from && was && slide(group, el, from, was)) done.add(group);
    else if (!inBusy(el)) {
      el.animate(
        [
          {scale: 0.9, opacity: 0.6},
          {scale: 1, opacity: 1},
        ],
        {duration: 300, easing: MOVE.spring},
      );
      done.add(el);
    }
    done.add(el);
  });
  // 2. new elements grow in; 3. moved ones glide; 4. changed values tick
  const moved = new Set(),
    born = [];
  now.forEach((el, k) => {
    if (done.has(el) || inBusy(el)) return;
    const was = items.get(k);
    if (!was) {
      if (![...born].some((b) => b.contains(el))) born.push(el);
      return;
    }
    const r = el.getBoundingClientRect(),
      dx = was.x - (r.left - base.left),
      dy = was.y - (r.top - base.top + root.scrollTop);
    if ((Math.abs(dx) > 2 || Math.abs(dy) > 2) && Math.abs(dy) < innerHeight) (moved.add(el), (el._d = [dx, dy]));
    else if (was.sig !== mSig(el)) el._ch = 1;
  });
  born.slice(0, 24).forEach((el, i) =>
    el.animate(
      [
        {opacity: 0, transform: 'translateY(-6px) scale(.97)'},
        {opacity: 1, transform: 'none'},
      ],
      {duration: 280, delay: Math.min(i, 8) * 18, easing: MOVE.ease, fill: 'backwards'},
    ),
  );
  moved.forEach((el) => {
    for (let p = el.parentElement; p && p !== root; p = p.parentElement) if (moved.has(p)) return;
    el.animate([{transform: `translate(${el._d[0]}px,${el._d[1]}px)`}, {transform: 'none'}], {
      duration: 340,
      easing: MOVE.ease,
    });
  });
  const changed = [...now.values()].filter((el) => el._ch);
  changed.forEach((el) => {
    delete el._ch;
    if (changed.some((c) => c !== el && el.contains(c))) return;
    el.animate(
      [
        {opacity: 0.4, transform: 'scale(.94)'},
        {opacity: 1, transform: 'none'},
      ],
      {duration: 300, easing: MOVE.spring},
    );
    done.add(el);
  });
  moved.forEach((el) => delete el._d);
  // 5. the control that was tapped, if the view redrew it
  const tapped = hit && now.get(hit);
  if (
    tapped &&
    tapped !== items.get(hit)?.el &&
    !done.has(tapped) &&
    !moved.has(tapped) &&
    !born.includes(tapped) &&
    !inBusy(tapped)
  )
    tapped.animate([{scale: 0.95}, {scale: 1}], {duration: 260, easing: MOVE.spring});
}
function mKeyIn(map, el) {
  for (const [k, v] of map) if (v === el) return k;
}
// Lift each member's fill into a layer beneath the labels, then slide the pick's fill across.
function slide(group, el, from, was) {
  const gs = getComputedStyle(group);
  if (gs.display.includes('inline') && !gs.display.includes('flex') && !gs.display.includes('grid')) return false;
  const keep = {position: group.style.position, isolation: group.style.isolation};
  if (gs.position === 'static') group.style.position = 'relative';
  group.style.isolation = 'isolate';
  const layers = [],
    restore = [];
  const box = (c, look, x, y) => {
    const d = document.createElement('i');
    d.className = 'mGhost';
    d.setAttribute('aria-hidden', 'true');
    Object.assign(d.style, {
      left: x + 'px',
      top: y + 'px',
      width: c.offsetWidth + 'px',
      height: c.offsetHeight + 'px',
      backgroundColor: look.bg,
      backgroundImage: look.img,
      borderRadius: look.r,
      boxShadow: look.sh,
    });
    group.insertBefore(d, group.firstChild);
    layers.push(d);
    return d;
  };
  const pick = mLook(el);
  for (const c of [...group.children]) {
    if (c.classList.contains('mGhost')) continue;
    const own = c === el ? was : mLook(c);
    box(c, own, c.offsetLeft, c.offsetTop);
    restore.push([c, c.style.background, c.style.boxShadow, c.style.transition]);
    c.style.transition = 'none';
    c.style.background = 'transparent';
    c.style.boxShadow = 'none';
  }
  const pill = box(el, pick, el.offsetLeft, el.offsetTop);
  group.insertBefore(pill, [...group.children].find((c) => !c.classList.contains('mGhost')) || null);
  const dx = from.px - el.offsetLeft,
    dy = from.py - el.offsetTop,
    sx = from.w / el.offsetWidth,
    sy = from.h / el.offsetHeight;
  const a = pill.animate(
    [
      {transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, transformOrigin: '0 0'},
      {transform: 'none', transformOrigin: '0 0'},
    ],
    {duration: 320, easing: MOVE.ease},
  );
  el.animate([{color: was.color}, {color: pick.color}], {duration: 260, easing: 'ease-out'});
  const end = () => {
    if (!mEnds.delete(end)) return;
    a.cancel();
    layers.forEach((d) => d.remove());
    restore.forEach(([c, b, sh]) => {
      c.style.background = b;
      c.style.boxShadow = sh;
      getComputedStyle(c).backgroundColor;
    });
    restore.forEach(([c, , , t]) => (c.style.transition = t));
    Object.assign(group.style, keep);
  };
  mEnds.add(end);
  a.onfinish = a.oncancel = end;
  return true;
}
mObs = new MutationObserver(() => {
  if (mSnap) mDiff();
});
for (const type of ['click', 'change', 'input']) document.addEventListener(type, mTake, true);
// Sheets fade and drop away on close, also where the browser can't transition a closing dialog.
if (!CSS.supports('overlay', 'auto')) {
  const dlg = document.getElementById('panel'),
    shut = dlg.close.bind(dlg);
  dlg.close = function () {
    if (dlg.open && !reduce.matches) {
      const r = dlg.getBoundingClientRect(),
        ghost = dlg.cloneNode(true);
      ghost.removeAttribute('id');
      ghost.setAttribute('open', '');
      ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      const shade = document.createElement('div');
      shade.className = 'mShade';
      ghost.className += ' mGone';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      Object.assign(ghost.style, {
        position: 'fixed',
        left: r.left + 'px',
        top: r.top + 'px',
        width: r.width + 'px',
        height: r.height + 'px',
        margin: 0,
        zIndex: 20,
        animation: 'none',
      });
      document.body.append(shade, ghost);
      ghost.querySelectorAll('canvas').forEach((c, i) => {
        const o = dlg.querySelectorAll('canvas')[i];
        try {
          c.getContext('2d').drawImage(o, 0, 0);
        } catch (e) {}
      });
      ghost.scrollTop = dlg.scrollTop;
      const opt = {duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards'};
      shade.animate([{opacity: 1}, {opacity: 0}], opt);
      ghost.animate(
        [
          {opacity: 1, transform: 'none'},
          {opacity: 0, transform: 'translateY(36px)'},
        ],
        opt,
      ).onfinish = () => {
        ghost.remove();
        shade.remove();
      };
    }
    shut();
  };
}
// iOS Safari only shows :active press styles once a touch listener exists.
document.addEventListener('touchstart', () => {}, {passive: true});
