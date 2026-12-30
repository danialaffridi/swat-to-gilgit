// Life in the bazaars: men at the shops and tea tables, and others who walk along the road.
import * as THREE from 'three';
import { ready, look, townsman, bake, Out, geometry, person, clock, dark, mat } from './people.js';
const turn = (a, b) => { const d = b - a; return d - Math.round(d / 6.28319) * 6.28319; };
export class Street {
  constructor(scene, W, q, foot) { this.s = scene; this.W = W; this.foot = foot; this.R = [45, 70, 95][q]; this.max = [8, 18, 34][q]; this.nw = [2, 5, 8][q]; this.t = 0; this.job = null; this.L = []; this.sets = new Map(); this.on = 0; ready(() => { this.ok = 1; }); }
  // the men of one piece of street become one mesh, one man at a time so that the game never stops for it
  plan(x, y) {
    let n = 0; const all = []; for (const [k, G] of this.W.chunks) { if (!G.men) continue; const gx = G.userData.x, gy = G.userData.y, a = G.men; for (let i = 0; i < a.length; i += 6) { const d = Math.hypot(gx + a[i] - x, gy - a[i + 2] - y); if (d < this.R + 25) all.push([d, G, i]); } }
    this.on = all.length; const by = new Map(); for (const [d, G, i] of all) { const a = G.men, c = `${G.id}|${Math.floor(a[i] / 14)}|${Math.floor(a[i + 2] / 14)}`; let s = by.get(c); if (!s) by.set(c, s = { G, d: 1e9, i: [] }); s.d = Math.min(s.d, d); s.i.push(i); }
    const keep = new Set(); for (const [c, s] of [...by].sort((a, b) => a[1].d - b[1].d)) { if (n >= this.max) break; const o = this.sets.get(c); if (o && o.G !== s.G) { o.m?.removeFromParent(); this.sets.delete(c); } if (s.d > this.R && !this.sets.has(c)) continue; keep.add(c); n += s.i.length; if (!this.sets.has(c)) this.sets.set(c, { G: s.G, i: s.i.slice(0, 7), n: 0, o: new Out(), d: s.d }); }
    for (const [c, s] of this.sets) if (!keep.has(c)) { if (s.m) { s.m.removeFromParent(); s.m.geometry.dispose(); } this.sets.delete(c); }
  }
  build(all) { for (const s of this.sets.values()) { if (s.m) continue; do { const a = s.G.men, i = s.i[s.n++], r = a[i + 5], m = look({ ...townsman(a[i + 4], r), x: a[i], y: a[i + 1], z: a[i + 2], a: a[i + 3] }, Math.floor(r * 9973)); bake(s.o, m); if (s.n >= s.i.length) { s.m = new THREE.Mesh(geometry(s.o), mat); s.o = null; s.m.castShadow = s.m.receiveShadow = true; s.G.add(s.m); } } while (all && !s.m); if (!all) return; } }
  now(n = 30) { for (let i = 0; i < n; i++) this.tick(.1, ...this.last, true); } // all of them at once, for pictures
  tick(dt, P, G, night, honk, all) { this.last = [P, G, night, honk];
    clock.value += dt; dark.value = night > .5 ? 1 : 0; if (!this.ok) return;
    if ((this.t -= dt) < 0 || all) { this.t = .5; this.plan(P.x, P.y); } this.build(all); this.walk(dt, P, G, night, honk);
  }
  // along the edge of the road, in both directions; they step aside for a car
  walk(dt, P, G, night, honk) {
    const want = this.on > 4 ? Math.round(this.nw * (night > .5 ? .5 : 1)) : 0;
    if (this.L.length < want && !(this.wt > 0)) { this.wt = .15; const r = Math.random(), q = person(look({ ...townsman(3, r), pose: 'stand', shawl: 0, turn: 0, nod: 0, tall: .96 + r * .08 }, Math.floor(r * 9973))); this.s.add(q.q); this.L.push({ b: q, i: 1e9, ph: r * 6, v: .9 + Math.random() * .55, r, side: 0 }); } this.wt = (this.wt || 0) - dt;
    if (!want && this.L.length && this.L.every(w => Math.abs(w.i - P.i) > 9)) { for (const w of this.L) w.b.free(); this.L.length = 0; }
    const o = {}, fw = Math.cos(P.h - (this.dir = Math.atan2(G.at(P.i, o).dy, o.dx))) >= 0 ? 1 : -1;
    for (const w of this.L) {
      if (Math.abs(w.i - P.i) > 9.5) { if (!want) { w.b.q.visible = false; continue; } const first = w.i > 1e8, d = first ? (Math.random() * 15 - 6) : 6.5 + Math.random() * 2.5; w.i = P.i + d * fw; w.side = Math.random() < .5 ? -1 : 1; w.d = Math.random() < .5 ? -1 : 1; w.out = .55 + Math.random() * .7; w.off = 0; w.z = null; const c = Math.round(w.i); if (c < 30 || c > G.n - 30 || G.f[c] & 6 || G.sp[c] || G.rt[c] === 0) { w.i = 1e7; w.b.q.visible = false; continue; } }
      G.at(w.i, o); const x0 = o.x, y0 = o.y; const dx = x0 + o.dy * w.side * (o.hw + w.out) - P.x, dy = y0 - o.dx * w.side * (o.hw + w.out) - P.y, near = Math.hypot(dx, dy), ahead = (dx * Math.cos(P.h) + dy * Math.sin(P.h)) * Math.sign(P.v || 1); const flee = near < 5 + Math.abs(P.v) * .9 && ahead > -3 && (Math.abs(P.lat) + 1.2 > o.hw && Math.sign(P.lat) === w.side || honk && near < 9) ? 1 : 0;
      w.off += ((flee ? 1.7 : 0) - w.off) * (1 - Math.exp(-dt * (flee ? 5 : 1))); const v = w.v * (flee ? .3 : 1); w.i += w.d * v * dt / 10; const l = (o.hw + w.out + w.off) * w.side, x = o.x + o.dy * l, y = o.y - o.dx * l, e = Math.abs(l) - o.hw, z1 = o.z - Math.max(0, e - 1.2) * .47, g = e < 1.2 ? o.z : Math.max(G.height(x, y), e < 2.8 ? z1 : -1e9); w.z = w.z == null ? g : w.z + (g - w.z) * (1 - Math.exp(-dt * 12)); w.ph += dt * v / 1.36 * 6.2832; const a = Math.atan2(o.dy * w.d, o.dx * w.d); w.a = w.a == null ? a : w.a + turn(w.a, a) * (1 - Math.exp(-dt * 4)); w.q = w.b.q; w.q.visible = near < this.R * 1.2;
      if (w.q.visible) { const m = Math.min(1, v); w.b.pose({ step: w.ph, arm: .36 * m, amp: m * .92, lean: .025, turn: flee ? turn(a, Math.atan2(-dy, -dx)) * .3 : Math.sin(clock.value * .3 + w.r * 9) * .25, nod: .03 }); w.q.position.set(x - this.W.ox, w.z + Math.abs(Math.cos(w.ph)) * .016 - .018, -(y - this.W.oy)); w.q.rotation.y = w.a; }
    }
  }
  clear() { for (const w of this.L) w.i = 1e9; this.t = 0; }
}
