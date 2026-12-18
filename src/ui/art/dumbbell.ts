/* Orthographic lathe. Project rings along the weight axis and shade the exposed
   half of each cylinder. The end cap artwork lives in the rotating face plane. */
import {animate, reducedMotion} from '../../lib/motion.ts';

/** Draws the hero dumbbell on a canvas inside a button; tap spins it, drag tilts it. Returns cleanup. */
export function dumbbell(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  const ctx = context;
  const W = canvas.width,
    H = canvas.height;
  function draw(turn: number, roll: number) {
    ctx.resetTransform();
    ctx.clearRect(0, 0, W, H);
    ctx.translate(W / 2, H / 2);
    ctx.scale(W / 396, W / 396);
    ctx.rotate(roll);
    const c = Math.cos(turn),
      s = Math.sin(turn);
    function gradient(y: number, r: number, colors: string[]) {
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
    function face(x: number, r: number, paint: string | CanvasGradient) {
      ctx.beginPath();
      ctx.ellipse(x * c, 0, r * s, r, 0, 0, 2 * Math.PI);
      ctx.fillStyle = paint;
      ctx.fill();
    }
    function tube(
      x: number,
      end: number,
      r: number,
      colors: string[],
      cap?: string | CanvasGradient | null,
      knurl = false,
    ) {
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
    function plate(x: number, r: number) {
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
  let frame = 0,
    from = 0,
    offset = 0;
  function spin() {
    if (reducedMotion.matches) return;
    cancelAnimationFrame(frame);
    from = performance.now();
    function move(t: number) {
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
    animate(
      canvas,
      [
        {transform: 'translate3d(15%, -16%,0) rotate(19deg)', opacity: 0.25},
        {transform: 'none', opacity: 1},
      ],
      630,
    );
  const btn = canvas.parentElement as HTMLElement;
  btn.onclick = (e) => {
    if (!e.detail || Math.abs(offset) < 5) spin();
    offset = 0;
  };
  let x: number | null = null;
  btn.onpointerdown = (e) => {
    cancelAnimationFrame(frame);
    offset = 0;
    x = e.clientX;
    btn.setPointerCapture(e.pointerId);
  };
  btn.onpointermove = (e) => {
    if (x == null || reducedMotion.matches) return;
    offset = e.clientX - x;
    const a = Math.max(-1, Math.min(offset / 100, 1));
    draw(0.62 + a * 0.52, -0.62 + a * 0.67);
  };
  btn.onpointerup = btn.onpointercancel = () => {
    x = null;
    if (!offset || reducedMotion.matches) return;
    const a = Math.max(-1, Math.min(offset / 100, 1)),
      start = performance.now();
    function settle(t: number) {
      if (!canvas.isConnected) return;
      const q = a * Math.pow(1 - Math.min(1, (t - start) / 390), 3);
      draw(0.62 + q * 0.52, -0.62 + q * 0.67);
      if (q) frame = requestAnimationFrame(settle);
    }
    frame = requestAnimationFrame(settle);
  };
  return () => cancelAnimationFrame(frame);
}
