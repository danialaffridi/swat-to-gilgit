// The engine itself: plays a long recording of a real engine one firing at a time, so that the sound follows the revs exactly.
// Every firing of the wanted engine takes the next firing of the recording that was made at the same speed, laid over the one before it.
// Runs as an audio worklet, or inside the page where worklets are not allowed (see sound.js).
export class Core {
  // b: { x samples, m [cycle start marks of each piece], n firings per cycle, rate }
  constructor(rate) { this.rate = rate; this.f = this.want = 25; this.b = null; this.g = Array.from({ length: 12 }, () => ({ on: 0, p: 0, r: 1, c: 0, h: 1, a: 0 })); this.next = 0; this.k = -1; this.j = 0; this.left = 0; this.s = 1; this.N = 4; this.rough = 0; this.seed = 7; this.dir = 0; this.pat = null; this.lag = null; this.pure = 0; this.nk = null; this.kr = []; this.kl = 0; }
  rnd() { this.seed = Math.imul(this.seed, 1664525) + 1013904223 | 0; return (this.seed >>> 0) / 4294967296; }
  load({ x, m, n }) {
    let t = 0; for (const q of m) t += q.length - 1; const cs = new Float64Array(t), cl = new Float64Array(t), end = new Int32Array(t), dr = new Float32Array(t), used = new Float64Array(t).fill(-1e9), seg = new Int32Array(t), lv = new Float32Array(t); let i = 0;
    for (const q of m) { const a = i, e = i + q.length - 1; for (let k = 0; k < q.length - 1; k++, i++) { cs[i] = q[k]; cl[i] = q[k + 1] - q[k]; end[i] = e; seg[i] = a; let p = 0; for (let u = q[k] | 0; u < q[k + 1]; u++) p += x[u] * x[u] || 0; lv[i] = Math.sqrt(p / cl[i]); } for (let k = a; k < e; k++) dr[k] = Math.log(cl[Math.max(a, k - 3)] / cl[Math.min(e - 1, k + 3)]) / Math.max(1, Math.min(e - 1, k + 3) - Math.max(a, k - 3)); }
    const mid = lv.slice().sort()[t >> 1]; for (let k = 0; k < t; k++) lv[k] = mid / Math.max(1e-6, (lv[Math.max(seg[k], k - 1)] + 2 * lv[k] + lv[Math.min(end[k] - 1, k + 1)]) / 4);
    this.b = { x, n, cs, cl, end, seg, lv, dr, used, t, hz: Float64Array.from(cl, l => this.rate / l * n) }; const o = this.b.hz.slice().sort(); this.lo = o[Math.min(t - 1, 14)]; this.hi = o[Math.max(0, t - 30)]; this.k = -1; this.left = 0; this.turn = 0;
  }
  pick(f) { // the best place in the recording for this speed: same revs, same direction, not heard just now
    const { hz, dr, end, seg, lv, used, t } = this.b, d = Math.max(-.008, Math.min(.03, this.dir)), here = this.k > 0 ? seg[this.k - 1] : -1; let best = 0, bs = 1e9;
    for (let i = 0; i < t; i++) { const run = end[i] - i, off = Math.abs(Math.log(hz[i] / f)), age = this.turn - used[i], c = off * 26 + Math.max(0, off - .06) * 60 + Math.abs(dr[i] - d) * 30 + (run < 6 ? (6 - run) * .35 : 0) + (age < 80 ? (80 - age) * .02 : 0) + (seg[i] !== here ? 2.6 : 0) + (lv[i] > 1.5 || lv[i] < .6 ? 3 : 0) + this.rnd() * .4; if (c < bs) { bs = c; best = i; } }
    this.k = best; this.left = Math.max(14, (.7 + this.rnd()) * this.f / this.N) | 0; // stay for about a second
  }
  fire() {
    const b = this.b, n = b.n; let f = this.f / this.s;
    f = Math.max(this.lo, Math.min(this.hi, f)); if (this.k < 0) this.pick(f); else if (++this.j >= this.N) { // a whole turn of the engine is over: go on to the next one, or to a better place
      this.j = 0; this.k++; this.turn++; this.left--; const off = this.k < b.end[this.k - 1] ? Math.abs(Math.log(b.hz[this.k] / f)) : 9; if (off > 1 || this.left <= 0 || off > (Math.abs(this.dir) > .012 ? .26 : .1)) { const o = this.k - 1; this.pick(f); if (off < 1 && Math.abs(Math.log(b.hz[this.k] / f)) > off * .8) { this.k = o + 1; this.left = 12; } }
    }
    const cy = this.j % this.N; b.used[this.k] = this.turn; const w = b.cl[this.k] / n, src = b.hz[this.k], q = this.f / src, r = this.s * Math.max(.75, Math.min(1.3, (q / this.s) ** .4)); let g = this.g.find(g => !g.on); if (!g) return;
    g.on = 1; g.r = r; g.h = w; g.p = -w; g.c = b.cs[this.k] + (this.pure > this.rnd() ? 0 : this.j % n) * w; const gap = this.rate / this.f, laid = w / r; g.a = Math.max(.8, Math.min(1.25, b.lv[this.k])) * Math.sqrt(Math.min(1, gap / laid)) * (1 + (this.rnd() - .5) * this.rough) * (this.pat ? this.pat[cy % this.pat.length] : 1); if (this.nk) this.hit();
  }
  // what a diesel says at every firing (and loose tappets, on an old small engine): a short hard knock, ringing at a few pitches of the block
  hit() { const [hz, a, soft] = this.nk, v = a * (.55 + .9 * this.rnd()) * Math.max(.12, 1 - soft * Math.min(1, this.f / (this.hz1 || 150))) * (.55 + .45 * this.kl); for (const q of this.kr) { const d = 1 + (this.rnd() - .5) * .07, w = 6.2832 * hz * q.m * d / this.rate; q.c = 2 * q.r * Math.cos(w); q.in += v * q.g * Math.sin(w); } }
  render(o) {
    const n = o.length, b = this.b; if (!b) { o.fill(0); return; } const x = b.x, X = x.length - 3, slew = 1 - Math.exp(-1 / (.022 * this.rate)); o.fill(0);
    let i = 0; while (i < n) {
      if (this.next <= 0) { this.fire(); const L = this.lag, q = this.j % this.N; this.next += this.rate / this.f * (1 + (this.rnd() - .5) * this.rough * .12 + (L ? L[(q + 1) % L.length] - L[q % L.length] : 0)); }
      const e = Math.min(n, i + Math.max(1, Math.ceil(this.next))), len = e - i, f0 = this.f;
      for (const g of this.g) { if (!g.on) continue; let p = g.p; const r = g.r, h = g.h, iw = Math.PI / h, a = g.a * .5; for (let k = i; k < e; k++) { if (p >= h) { g.on = 0; break; } const at = g.c + p; if (at > 1 && at < X) { const q = at | 0, u = at - q, y0 = x[q - 1], y1 = x[q], y2 = x[q + 1], y3 = x[q + 2], c1 = .5 * (y2 - y0), c2 = y0 - 2.5 * y1 + 2 * y2 - .5 * y3, c3 = .5 * (y3 - y0) + 1.5 * (y1 - y2); o[k] += (((c3 * u + c2) * u + c1) * u + y1) * a * (1 + Math.cos(p * iw)); } p += r; } g.p = p; }
      if (this.nk) for (const q of this.kr) { let a = q.a, b2 = q.b; const c = q.c, rr = q.r * q.r; for (let k = i; k < e; k++) { const y = c * a - rr * b2; b2 = a; a = y + q.in; q.in = 0; o[k] += a; } q.a = a; q.b = b2; }
      this.next -= len; this.f += (this.want - this.f) * (1 - (1 - slew) ** len); const turn = this.rate / this.f * this.N; this.dir += (Math.log(this.f / f0) / len * turn - this.dir) * Math.min(1, len / this.rate * 14); i = e;
    }
  }
  tell(d) { if (d.bank) { this.N = d.N; this.s = d.s; this.rough = d.rough; this.pat = d.pat || null; this.lag = d.lag || null; this.pure = d.pure || 0; this.nk = d.knock || null; this.hz1 = d.top; this.kr = d.knock ? [[1, 1, .0035], [2.13, .75, .0022], [3.4, .45, .0013]].map(([m, g, t]) => ({ m, g, r: Math.exp(-1 / (t * this.rate)), a: 0, b: 0, c: 0, in: 0 })) : []; this.load(d.bank); } if (d.l !== undefined) this.kl = d.l; if (d.f) { this.want = d.f; if (d.now) this.f = d.f; } }
}
if (typeof registerProcessor === 'function') registerProcessor('real-engine', class extends AudioWorkletProcessor {
  constructor() { super(); this.core = new Core(sampleRate); this.port.onmessage = e => { if (e.data.end) this.end = 1; else this.core.tell(e.data); }; }
  process(_, [o]) { this.core.render(o[0]); for (let i = 1; i < o.length; i++) o[i].set(o[0]); return !this.end; }
});
