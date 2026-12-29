// Getting out of the car and walking about. The same person is what friends see.
import * as THREE from 'three';
import { person, ready } from './people.js';
import { who } from './me.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turn = (a, b) => { const d = b - a; return d - Math.round(d / 6.28319) * 6.28319; };
// a body that walks by itself from how fast it goes; used for you and for your friends
export class Body {
  constructor(o) { this.sig = JSON.stringify(o); this.ph = 0; this.v = 0; this.b = null; ready(() => { if (!this.gone) { this.b = person(who(o)); this.scene?.add(this.b.q); } }); }
  into(s) { this.scene = s; if (this.b) s.add(this.b.q); }
  move(dt, v, x, y, z, h, back) { const b = this.b; if (!b) return; this.v += (v - this.v) * (1 - Math.exp(-dt * 9)); const s = this.v, r = clamp((s - 2.4) / 2.4, 0, 1), m = clamp(s / 1.5, 0, 1); const p0 = this.ph; this.ph += dt * s / (1.42 + 1.35 * r) * 6.2832 * (back ? -1 : 1); this.foot = Math.floor(p0 / 3.1416) !== Math.floor(this.ph / 3.1416); const t = (this.t = (this.t || 0) + dt);
    if (m > .02) b.pose({ step: this.ph, arm: m * (.42 + r * .34), amp: m * (1 + r * .3), run: r, lean: .03 * m + r * .16, turn: 0 }); else b.pose({ pose: 'rest', turn: Math.sin(t * .37) * .28, nod: Math.sin(t * .53) * .04, lean: Math.sin(t * 1.3) * .006 }); b.q.position.set(x, z + Math.abs(Math.cos(this.ph)) * (.018 + r * .05) * m - .02 * m, y); b.q.rotation.set(0, h, 0); }
  free() { this.gone = 1; this.b?.free(); this.b = null; }
}
export class Walk {
  constructor(d) { this.d = d; this.on = 0; }
  // out of the driver's door, on the free side
  out() { const d = this.d, P = d.P, K = d.K(), c = Math.cos(P.h), s = Math.sin(P.h); let best = null; for (const [u, l] of [[.1, 1], [.1, -1], [-.1 - K.L / 2, 0], [K.L / 2 + .1, 0]]) { const e = l ? K.W / 2 + .55 : .55, x = P.x + c * (u + (l ? 0 : Math.sign(u) * e)) + s * l * e, y = P.y + s * (u + (l ? 0 : Math.sign(u) * e)) - c * l * e, z = d.foot(x, y, P.z); if (Math.abs(z - P.z) < 1.3 && !this.hit(x, y, z, 1)) { best = [x, y, z, l ? P.h - l * .9 : P.h]; break; } } if (!best) return d.say('There is no space to get out here. Move the car a little.'); [this.x, this.y, this.z, this.h] = best; this.i = P.i; this.lat = P.lat; this.gz = this.z; this.vz = 0; this.v = 0; this.on = 1; this.body?.free(); this.body = new Body(d.me()); this.body.into(d.scene); this.a = P.h; this.e = 0; this.snap = 1; d.sound.door(); }
  in() { if (!this.on) return; this.on = 0; this.body?.free(); this.body = null; this.d.sound.door(); }
  end() { this.on = 0; this.body?.free(); this.body = null; }
  get far() { const P = this.d.P; return Math.hypot(this.x - P.x, this.y - P.y); }
  get near() { const P = this.d.P, K = this.d.K(), dx = this.x - P.x, dy = this.y - P.y, c = Math.cos(P.h), s = Math.sin(P.h), u = Math.max(0, Math.abs(dx * c + dy * s) - K.L / 2), l = Math.max(0, Math.abs(-dx * s + dy * c) - K.W / 2); return Math.hypot(u, l) < 2.4; }
  // walls, pumps, cars and rocks: returns how far to push back
  hit(x, y, z, only) {
    const { P, G } = this.d, K = this.d.K(), R = .32, box = (dx, dy, c, s, L, W) => { const u = dx * c + dy * s, l = -dx * s + dy * c, pu = L / 2 + R - Math.abs(u), pl = W / 2 + R - Math.abs(l); if (pu <= 0 || pl <= 0) return null; const k = pu < pl ? [Math.sign(u) * pu, 0] : [0, Math.sign(l) * pl]; return [k[0] * c - k[1] * s, k[0] * s + k[1] * c]; }; let q;
    if (!only && Math.abs(z - P.z) < 2 && (q = box(x - P.x, y - P.y, Math.cos(P.h), Math.sin(P.h), K.L, K.W))) return q;
    const L = G.bld.get(G.key(Math.floor(x / 640), Math.floor(y / 640))); if (L) for (const b of L) { const dx = x - b[0] / 2, dy = y - b[1] / 2; if (dx * dx + dy * dy > 3000) continue; const t = b[4] * Math.PI / 180; if (q = box(dx, dy, Math.cos(t), Math.sin(t), b[2] / 2, b[3] / 2)) return q; }
    const n = G.sp[Math.round(this.i || P.i)], s = n && G.stops[n - 1]; if (s) { const o = G.at(s.i), dx = x - o.x, dy = y - o.y, u = dx * o.dx + dy * o.dy, l = -(dx * o.dy - dy * o.dx) - o.hw; for (const [a, b, c, e] of s.box) { const pu = Math.min(u - a, b - u) + R, pl = Math.min(l - c, e - l) + R; if (pu <= 0 || pl <= 0) continue; const al = pu < pl, k = al ? Math.sign(u - (a + b) / 2) * pu : Math.sign(l - (c + e) / 2) * pl; return al ? [o.dx * k, o.dy * k] : [-o.dy * k, o.dx * k]; } }
    for (const t of this.d.cars()) if (Math.abs(t.z - z) < 2.5 && (q = box(x - t.x, y - t.y, Math.cos(t.h), Math.sin(t.h), t.L, t.W))) return q; return null;
  }
  // k: forward, back, left, right, run (0..1)
  update(dt, k) {
    if (!this.on || !this.body) return; const d = this.d, P = d.P; d.orb.t -= dt; let f = k.f - k.b, l = k.l - k.r; const mv = Math.hypot(f, l) > .1, want = mv ? k.run ? 5.4 : 1.75 : 0; this.v += (want - this.v) * (1 - Math.exp(-dt * (mv ? 7 : 11)));
    if (mv) { const o = d.orb, w = this.a + o.a + Math.atan2(l, f); this.h += clamp(turn(this.h, w), -dt * 8, dt * 8); if (o.t < 0 && f >= -.1) this.a += turn(this.a + o.a, this.h) * (1 - Math.exp(-dt * (f > .1 ? 1.5 : .8))); }
    if (this.v > .03) { const s = this.v * dt; let x = this.x + Math.cos(this.h) * s, y = this.y + Math.sin(this.h) * s; for (let n = 0; n < 3; n++) { const q = this.hit(x, y, this.z); if (!q) break; x += q[0]; y += q[1]; } const z = d.foot(x, y, this.z), up = (z - this.z) / Math.max(.001, Math.hypot(x - this.x, y - this.y)), r2 = Math.hypot(x - P.x, y - P.y); d.G.water(x, y); const wet = d.G.wd < 3 && d.G.wl > z + .5;
      const no = wet ? 'The water is too deep' : z < this.z - 2.2 ? 'It is too steep to go down here' : up > 1.5 && z - this.z > .06 ? 'It is too steep to climb here' : r2 > 260 && r2 > this.far ? 'Do not go too far from your car' : ''; if (no) { this.v *= .2; if (!(this.told > 0)) { d.say(no); this.told = 3; } } else { this.x = x; this.y = y; this.gz = z; } } else this.gz = d.foot(this.x, this.y, this.z); this.told = (this.told || 0) - dt; d.foot(this.x, this.y, this.z); this.i = d.foot.i; this.lat = d.foot.lat;
    if (this.z > this.gz + .05) { this.vz -= 9.8 * dt; this.z = Math.max(this.gz, this.z + this.vz * dt); } else { this.vz = 0; this.z += (this.gz - this.z) * (1 - Math.exp(-dt * 16)); }
    this.body.move(dt, this.v, this.x - d.W.ox, -(this.y - d.W.oy), this.z, this.h); if (this.body.foot && this.v > .5) d.sound.step(this.v, d.soft());
  }
  camera(dt, cam, orb) { const d = this.d, a = this.a + orb.a, e = clamp(.16 + orb.e, -.12, 1.2), r = innerWidth < innerHeight ? 3.7 : 3.1, x = this.x - d.W.ox, z = -(this.y - d.W.oy), h = this.z + 1.45; const c = Math.cos(a), s = Math.sin(a), R = r * Math.cos(e); let px = x - c * R - s * -.35, pz = z + s * R - c * -.35, py = h + r * Math.sin(e) + .1; const g = d.foot(px + d.W.ox, -pz + d.W.oy, this.z) + .3; if (py < g && g < this.z + 6) py = g; const k = this.snap ? 1 : 1 - Math.exp(-dt * 14); this.snap = 0; const q = this.cp ||= new THREE.Vector3(px, py, pz); q.x += (px - q.x) * k; q.y += (py - q.y) * k; q.z += (pz - q.z) * k; cam.position.copy(q); cam.up.set(0, 1, 0); cam.lookAt(x + s * .25 + c * .6, h + .02, z + c * .25 - s * .6); }
  shift(x, z) { if (this.cp) { this.cp.x += x; this.cp.z += z; } }
}
