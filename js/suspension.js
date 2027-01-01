// Springs and shock absorbers. Every wheel follows the road by itself, and the body floats on the four springs above it:
// it sinks after a jump, goes light over a crest, rocks over potholes, dives and leans. Soft in a jeep, hard in a sports car.
// D = the state of the car on the road, K = its figures, car = the model with its wheels
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t);
const hash = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j), a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1; };
// how rough each kind of road is, in the order of the list ROAD: [long waves, short bumps, chance of a pothole, its depth], in metres
const ROUGH = [[.007, .0015, 0, 0], [.011, .003, .02, .02], [.014, .005, .05, .03], [.018, .006, .06, .035], [.008, .0018, 0, 0], [.035, .018, .22, .06], [.011, .004, .04, .025], [.05, .028, .16, .07]], WILD = [.06, .03, 0, 0];
export function bump(x, y, type, soft = 0) { // height of the small bumps at a place; snow fills them
  const r = type < 0 ? WILD : ROUGH[type] || ROUGH[1]; let h = noise(x / 5.3, y / 5.3, 1) * r[0] + noise(x / .9, y / .9, 2) * r[1] * (1 - soft * .6);
  if (r[2]) { const i = Math.floor(x / 4), j = Math.floor(y / 2.2); if (hash(i, j, 3) < r[2]) { const d = Math.hypot(x - (i + .3 + hash(i, j, 4) * .4) * 4, y - (j + .3 + hash(i, j, 5) * .4) * 2.2) / .55; if (d < 1) h -= r[3] * (1 - d ** 4) * (1 - soft); } }
  return h;
}
export class Springs {
  constructor() { this.h = this.hv = this.p = this.pv = this.r = this.rv = this.vf = this.hit = 0; this.load = 1; this.max = .14; this.w = [0, 0, 0, 0, 0, 0]; this.g = [0, 0, 0, 0, 0, 0]; }
  still() { this.h = this.hv = this.p = this.pv = this.r = this.rv = this.vf = this.hit = 0; this.load = 1; }
  update(dt, D, K, car, snow) {
    const W = car.wheels, n = W.length; if (!n || dt <= 0) return; const kg = K.kg || 1300, type = D.on === 1 ? D.rt : -1, low = (car.ride || 0) < -.01 ? 1.25 : 1;
    const f = clamp((K.g === 3 || K.g === 5 ? 15 : K.g === 2 ? 9.5 : 11.5) / Math.sqrt(kg / 1300) ** .5, 7, 16) * low, z = K.g === 3 || K.g === 5 ? .42 : K.g === 2 ? .27 : .32, max = K.g === 2 ? .2 : K.g === 3 || K.g === 5 ? .09 : .14, c = Math.cos(D.h), s = Math.sin(D.h), air = D.air > .05, wb = K.wb || K.L * .6, tw = K.W * .8;
    const m = Math.min(6, Math.ceil(dt * 120)), q = dt / m, vf = this.vf; this.vf += (D.vz - vf) * (1 - Math.exp(-dt / .045)); const az = clamp((this.vf - vf) / dt, -32, 70); // the road lifts or drops the whole car
    for (let k = 1; k <= m; k++) {
      const back = D.v * dt * (1 - k / m); let a = 0, b = 0, e = 0;
      for (let i = 0; i < n; i++) { const o = W[i].h.position, x = D.x + c * (o.x - back) + s * o.z, y = D.y + s * (o.x - back) - c * o.z, g = air ? -.07 : bump(x, y, type, snow), t = this.g[i] = g; a += t; b += Math.sign(o.x) * t; e += Math.sign(o.z) * t; }
      a /= n; b = b / n * 2 / wb; e = -e / n * 2 / tw;
      this.hv += ((a - this.h) * f * f - 2 * z * f * this.hv - az) * q; this.h += this.hv * q; if (Math.abs(this.h) > max) { this.h = Math.sign(this.h) * max; if (this.hv * this.h > 0) { this.hit = Math.max(this.hit, Math.abs(this.hv)); this.hv *= -.15; } }
      const fp = f * 1.12, fr = f * 1.2; this.pv += ((b - this.p) * fp * fp - 2 * z * fp * this.pv) * q; this.p = clamp(this.p + this.pv * q, -.09, .09); this.rv += ((e - this.r) * fr * fr - 2 * z * fr * this.rv) * q; this.r = clamp(this.r + this.rv * q, -.1, .1);
    }
    this.load = clamp(1 + ((a0(this, n) - this.h) * f * f) / 9.8 * .5, .84, 1.05); this.max = max;
  }
  // the wheels stay on the road while the body moves: pitch and lean are all the turning that the body has done on its springs
  place(car, pitch, lean) { car.wheels.forEach((w, i) => { const o = w.h.position; if (w.y0 === undefined) { w.y0 = o.y; w.r ||= o.y; } const t = clamp(this.g[i] - (this.h + pitch * o.x - lean * o.z), -this.max * .8, this.max * .8); this.w[i] += (t - this.w[i]) * .8; o.y = w.y0 + this.w[i]; }); }
}
const a0 = (s, n) => { let a = 0; for (let i = 0; i < n; i++) a += s.g[i]; return a / n; };
