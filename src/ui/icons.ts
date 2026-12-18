// @ts-nocheck
import {reducedMotion} from '../lib/motion.ts';
/* Inline artwork keeps the planner usable without a network connection. */
const paths = {
  pause: 'M8 5v14M16 5v14',
  homeView: 'M12 2 3 7v10l9 5 9-5V7zm0 20V12L3 7m9 5 9-5',
  guides: 'M3 18C3 4 21 20 21 6m-4 3 4-4 1 5M5 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  orbit: 'M16 7c4 1 6 3 6 5s-4 5-10 5S2 15 2 12s2-4 6-5m-3-3 3 3-2 4M12 3v18',
  week: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
  hist: 'M3 4v16h18M6 14l5-5 4 3 6-7m-5 0h5v5',
  gear: 'M3 5h3m4 0h11M3 12h11m4 0h3M3 19h5m4 0h9M10 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0m8 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0m-6 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  layer: 'm12 3 10 5-10 5L2 8 12 3ZM2 12l10 5 10-5M2 16l10 5 10-5',
  right: 'm9 6 6 6-6 6',
  left: 'm15 6-6 6 6 6',
  down: 'm6 9 6 6 6-6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  pin: 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  close: 'm6 6 12 12M6 18 18 6',
  check: 'm4 12 5 5L20 6',
  plus: 'M5 12h14m-7-7v14',
  minus: 'M5 12h14',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  play: 'M6 4Q6 2 8 3l13 8q1 1 0 2L8 21q-2 1-2-1Z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  lock: 'M6 11h12v10H6ZM8 11V8a4 4 0 0 1 8 0v3',
  list: 'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
  link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1m2 4a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  today: 'm2 15 7 7M5 12l7 7M12 5l7 7M15 2l7 7M3 19l2 2M19 3l2 2M9 15l6-6',
  home: 'M3 10l9-7 9 7v10H3ZM9 20v-7h6v7',
  work: 'M4 21V4h11v17m0-11h5v11M2 21h20M8 8h3m-3 4h3m-3 4h3',
};

export function icon(name, size = 20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
export const reduce = reducedMotion;
export const iconSvg = icon;
export function motion(el, frames, duration = 300) {
  if (!reduce.matches) el?.animate?.(frames, {duration, easing: 'cubic-bezier(.18,.8,.25,1)'});
}
// Curves share a normalized length so each stroke lands in sequence.
export function contours() {
  return `<svg class="contours" viewBox="0 0 400 320" preserveAspectRatio="none" aria-hidden="true">
  ${Array.from({length: 24}, (_, i) => `<path style="--i:${i}" pathLength="1" d="M-15 ${86 + 9 * i} C100 ${-155 + 18 * i} 286 ${428 - 18 * i} 420 ${42 + 9 * i}"/>`).join('')}
 </svg>`;
}
export function revealRows(root) {
  if (reduce.matches) return;
  [...root.children].slice(0, 9).forEach((row, i) =>
    row.animate(
      [
        {opacity: 0.45, transform: 'translateY(9px)'},
        {opacity: 1, transform: 'none'},
      ],
      {duration: 255, delay: i * 22, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards'},
    ),
  );
}
// Also cover keyboard activation and taps too quick to paint :active.
document.addEventListener(
  'click',
  (event) => {
    const b = event.target.closest('button');
    // tabs pop their icon in CSS when they become current
    if (!b || b.disabled || reduce.matches || b.closest('#tabs')) return;
    const target = b.querySelector('svg:not(.contours)') || b;
    motion(target, [{scale: target === b ? '.96' : '.82'}, {scale: '1'}], 210);
  },
  true,
);
/* Orthographic lathe. Project rings along the weight axis and shade the exposed
   half of each cylinder. The end cap artwork lives in the rotating face plane. */
export function weight(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width,
    H = canvas.height;
  function draw(turn, roll) {
    ctx.resetTransform();
    ctx.clearRect(0, 0, W, H);
    ctx.translate(W / 2, H / 2);
    ctx.scale(W / 396, W / 396);
    ctx.rotate(roll);
    const c = Math.cos(turn),
      s = Math.sin(turn);
    function gradient(y, r, colors) {
      const g = ctx.createLinearGradient(0, y - r, 0, y + r);
      colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
      return g;
    }
    const metal = [
      '#322c53',
      '#a69ecf',
      '#fff',
      '#e7e9ff',
      '#787990',
      '#303144',
      '#171529',
      '#9f9dbd',
      '#484466',
      '#181427',
    ];
    const rubber = ['#211c43', '#49416a', '#343052', '#282643', '#1c1931', '#121123', '#0c0b19', '#17132d', '#0b0914'];
    const violet = [
      '#352575',
      '#9f89ff',
      '#beaaff',
      '#855afa',
      '#693dda',
      '#592ec6',
      '#5228b4',
      '#391d92',
      '#311e77',
      '#1b0f4d',
      '#5733ab',
    ];
    function face(x, r, paint) {
      ctx.beginPath();
      ctx.ellipse(x * c, 0, r * s, r, 0, 0, 2 * Math.PI);
      ctx.fillStyle = paint;
      ctx.fill();
    }
    function tube(x, end, r, colors, cap, knurl = false) {
      const a = x * c,
        b = end * c;
      face(end, r, gradient(0, r, colors));
      ctx.fillStyle = gradient(0, r, colors);
      ctx.fillRect(a, -r, b - a, 2 * r);
      if (knurl) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(a, -r, b - a, r * 2);
        ctx.clip();
        for (let i = a - 2 * r; i < b + 2 * r; i += 3) {
          ctx.beginPath();
          ctx.moveTo(i - r, -r);
          ctx.lineTo(i + r, r);
          ctx.moveTo(i - r, r);
          ctx.lineTo(i + r, -r);
          ctx.lineWidth = 0.65;
          ctx.strokeStyle = '#17122e70';
          ctx.stroke();
        }
        ctx.restore();
      }
      face(x, r, cap || gradient(0, r, ['#75699e', '#292440', '#100e23']));
    }
    function plate(x, r) {
      tube(x + 2, x + 28, r - 2, rubber);
      tube(x + 4, x + 25, r, violet);
      tube(x + 2, x + 5, r - 1, rubber, '#17132e');
      tube(x, x + 3, r - 3, rubber, gradient(-12, r, ['#524782', '#352e59', '#211c3d', '#100d27']));
      face(x, r - 7, gradient(0, r, ['#120e26', '#8172ba']));
      face(x, r - 8, gradient(0, r, ['#65569e', '#302557', '#191532']));
      face(x, r - 11, gradient(-12, r, ['#332272', '#5b38bc', '#281265']));
      face(x, r - 13, gradient(-10, r, ['#9480ef', '#714bd7', '#4627a0', '#342079']));
    }
    ctx.save();
    ctx.translate(11 * c, 0);
    tube(134, 146, 24, metal);
    plate(110, 68);
    plate(78, 73);
    plate(47, 69);
    tube(37, 48, 26, metal);
    tube(32, 40, 21, rubber);
    ctx.restore();
    tube(-58, 45, 15, metal);
    tube(-36, 34, 15.8, metal, null, true);
    ctx.translate(-11 * c, 0);
    tube(-46, -34, 21, rubber);
    tube(-49, -37, 26, metal);
    plate(-75, 73);
    plate(-107, 78);
    plate(-139, 73);
    face(-139, 35, gradient(0, 35, ['#211352', '#ae94ff']));
    face(-139, 33, gradient(-3, 33, ['#241450', '#412281']));
    tube(-145, -139, 24, metal, gradient(0, 25, ['#efefff', '#8c8cae', '#474459', '#cecbe5']));
    face(-145, 17, '#131125');
    face(-145, 14, gradient(0, 15, metal));
    ctx.save();
    ctx.translate(-145 * c, 0);
    ctx.scale(s, 1);
    ctx.rotate(-roll * 0.6);
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) ctx.lineTo(9 * Math.sin((i * Math.PI) / 3), 9 * Math.cos((i * Math.PI) / 3));
    ctx.fillStyle = '#17132d';
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(-139 * c, 0);
    ctx.scale(s, 1);
    ctx.rotate(-roll * 0.65);
    ctx.fillStyle = '#d8ceff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px Arial';
    for (let i = 0; i < 2; i++) {
      [...'FORMA'].forEach((l, j) => {
        ctx.save();
        ctx.rotate((j - 2) * 0.226);
        ctx.fillText(l, 0, -42);
        ctx.restore();
      });
      ctx.rotate(Math.PI);
    }
    for (const x of [-48, 48]) {
      ctx.beginPath();
      ctx.arc(x, 0, 2.6, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }
  let frame,
    from,
    offset = 0;
  function spin() {
    if (reduce.matches) return;
    cancelAnimationFrame(frame);
    from = performance.now();
    function move(t) {
      if (!canvas.isConnected) return;
      const u = Math.min(1, (t - from) / 850),
        a = Math.sin(u * Math.PI) * (1 - u);
      draw(0.62 + 0.61 * a, -0.62 - 0.44 * a);
      if (u < 1) frame = requestAnimationFrame(move);
    }
    frame = requestAnimationFrame(move);
  }
  draw(0.62, -0.62);
  if (canvas.closest('.enter'))
    motion(
      canvas,
      [
        {transform: 'translate3d(15%, -16%,0) rotate(19deg)', opacity: 0.25},
        {transform: 'none', opacity: 1},
      ],
      630,
    );
  const btn = canvas.parentElement;
  btn.onclick = (e) => {
    if (!e.detail || Math.abs(offset) < 5) spin();
    offset = 0;
  };
  let x;
  btn.onpointerdown = (e) => {
    cancelAnimationFrame(frame);
    offset = 0;
    x = e.clientX;
    btn.setPointerCapture(e.pointerId);
  };
  btn.onpointermove = (e) => {
    if (x == null || reduce.matches) return;
    offset = e.clientX - x;
    const a = Math.max(-1, Math.min(offset / 100, 1));
    draw(0.62 + a * 0.52, -0.62 + a * 0.67);
  };
  btn.onpointerup = btn.onpointercancel = () => {
    x = null;
    if (!offset || reduce.matches) return;
    const a = Math.max(-1, Math.min(offset / 100, 1)),
      start = performance.now();
    function settle(t) {
      if (!canvas.isConnected) return;
      const q = a * Math.pow(1 - Math.min(1, (t - start) / 390), 3);
      draw(0.62 + q * 0.52, -0.62 + q * 0.67);
      if (q) frame = requestAnimationFrame(settle);
    }
    frame = requestAnimationFrame(settle);
  };
}
