// Thunder, built the way it really forms: a crooked bolt many hundred metres long, every piece of it cracks at the same moment,
// and the pieces reach the ear one after another. Far away the sharp part is lost in the air; the mountains send it back as echoes.
// d = distance in metres. Returns samples, loudest = 1.
export function clap(d, rate = 32000, rnd = Math.random) {
  const near = Math.max(0, 1 - d / 1600), len = Math.round(rate * (near > .3 ? 7.5 : 9)), a = new Float32Array(len), N = 1500, gs = () => rnd() + rnd() + rnd() - 1.5; let x = d, y = 0, z = 0, vx = 0, vy = 0; const seg = [];
  const branch = (x, y, z, n, w) => { let a = gs() * .9, b = gs() * .9; for (let i = 0; i < n; i++) { if (i % 14 === 0) { a = a * .4 + gs() * 1.5; b = b * .4 + gs() * 1.5; } const s = 2.6; x += s * (a + gs() * .8) * .7; y += s * (b + gs() * .8) * .7; z += s; seg.push([Math.hypot(x, y, z), w * (.45 + rnd() * .9)]); if (w > .5 && rnd() < .008) branch(x, y, z, 90, .4); } };
  branch(x, y, z, N, 1); let r0 = 1e9; for (const s of seg) if (s[0] < r0) r0 = s[0];
  for (const [r, w] of seg) { // one piece: a short push and pull of the air, longer and softer with distance
    const T = (.0011 + rnd() * .0032 + r * 1.15e-6) * rate, at = Math.round((r - r0) / 340 * rate + .012 * rate), g = w * (r0 + 60) / (r + 60), n = Math.ceil(T); if (at + n >= len) continue; const sg = rnd() < .5 ? -1 : 1; for (let k = 0; k < n; k++) { const u = k / T; a[at + k] += sg * g * (1 - 2 * u) * Math.min(1, u * 14, (1 - u) * 14); } }
  // echoes from the slopes, each a little later, softer and duller
  const dry = a.slice(); for (const [t, g, c] of [[.19, .5, .34], [.43, .42, .24], [.81, .4, .17], [1.37, .33, .12], [2.1, .27, .09], [3.05, .2, .07]]) { const o = Math.round((t * (.85 + rnd() * .3)) * rate); let l = 0; for (let k = 0; k < len - o; k++) { l += (dry[k] - l) * c; a[k + o] += l * g * 1.6; } }
  // the air takes the high part away with distance; what a small speaker can play (150-900 Hz) stays
  const c = Math.min(1, .95 * Math.exp(-d / 1500) + .085); let l1 = 0, l2 = 0, hp = 0, lo = 0, mx = 0; for (let k = 0; k < len; k++) { l1 += (a[k] - l1) * c; l2 += (l1 - l2) * Math.min(1, c * 1.6); hp += (l2 - hp) * .0065; lo += (l2 - hp - lo) * .028; a[k] = (l2 - hp) + lo * .35; }
  // even out: the ear should hear it roll on, not one bang and silence
  let e = 0, EV = 0; for (let k = 0; k < len; k++) EV = Math.max(EV, Math.abs(a[k])); EV *= .035; for (let k = 0; k < len; k++) { const v = Math.abs(a[k]); e += (v - e) * (v > e ? .004 : .00012); a[k] /= e + EV; }
  if (near > 0) { // the tearing crack right at the start
    const m = Math.round(rate * .5); let l = 0, h = 0; for (let k = 0; k < m; k++) { const t = k / rate, e = (Math.exp(-t * 17) + .5 * Math.exp(-t * 6) * (.3 + .7 * Math.abs(Math.sin(t * 61 + 9 * Math.sin(t * 23)))) ** 2) * Math.min(1, t * 1400), n = rnd() * 2 - 1; l += (n - l) * .36; h += (l - h) * .05; a[k + Math.round(rate * .012)] += (l - h) * e * near * 4; } }
  for (let k = 0; k < len; k++) { a[k] *= Math.min(1, (len - k) / (rate * 2.2)) ** 1.4 * Math.exp(-k / rate * (near > .3 ? .3 : .2)); mx = Math.max(mx, Math.abs(a[k])); } for (let k = 0; k < len; k++) { const v = a[k] / mx * 3.2; a[k] = Math.tanh(v) / Math.tanh(3.2); } return a;
}
