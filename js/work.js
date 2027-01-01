// Earning money on the road. Bus: people at the bus stands get in, Rs 1,000 each. Taxi: a person beside the road waves, you bring them where they want to go.
import * as THREE from 'three';
import { person, look, ready, townsman, POSES } from './people.js';
import { PLACES } from './places.js';
import { canvas, tex } from './models.js';
import { rs } from './police.js';

export const SEAT = 1000, START = 1000, PERKM = 1000, TIP = 500, CRASH = 100, SEATS = { bus: 30, movers: 44, hiace: 12 };
POSES.hail = { ua: [.02, -1, .19], fa: [.3, -1, .02], R: { ua: [.5, .55, .42], fa: [.45, 1, .05] } }; POSES.hail2 = { ...POSES.hail, R: { ua: [.62, .35, .5], fa: [.75, .8, -.2] } };
const hyp = Math.hypot, turn = (a, b) => { const d = b - a; return d - Math.round(d / 6.28319) * 6.28319; }, clamp = (v, a, b) => v < a ? a : v > b ? b : v, pick = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const nice = s => s.toLowerCase().replace(/(^|\s)\w/g, c => c.toUpperCase());
export const nameOf = s => s.k === 6 ? s.n + ' Bus Stand' : s.k === 4 ? PLACES[s.id][0] : s.rest || nice(s.n);

// one person who waits, walks to a door, or walks away from it
class Man {
  constructor(d, r) { this.r = r; this.b = person(look({ ...townsman(3, r), lod: 1, pose: 'stand', shawl: 0, turn: 0, nod: 0 }, Math.floor(r * 9973))); this.ph = r * 6; this.v = 1.35 + r * .5; this.sp = 0; d.scene.add(this.b.q); this.b.q.visible = false; }
  put(x, y, z, h) { this.x = x; this.y = y; this.z = z; this.h = h; this.go = null; this.t = 0; this.sp = 0; return this; }
  // walks to this.go, or stands and looks along this.h; true when it is there
  move(d, dt, hail) {
    const g = this.go; let there = !g, far = 0; if (g) { const dx = g[0] - this.x, dy = g[1] - this.y; far = hyp(dx, dy); there = far < .3; if (!there) { const a = Math.atan2(dy, dx), v = this.v * (g[2] || 1); this.h += turn(this.h, a) * (1 - Math.exp(-dt * 9)); this.sp += (v - this.sp) * (1 - Math.exp(-dt * 6)); const s = Math.min(far, this.sp * dt); this.x += dx / far * s; this.y += dy / far * s; } } if (there) this.sp += -this.sp * (1 - Math.exp(-dt * 8));
    const z = d.ground(this.x, this.y, this.z); this.z += (z - this.z) * (1 - Math.exp(-dt * 12)); this.t += dt; this.ph += dt * this.sp / 1.36 * 6.2832; const q = this.b.q, n = hyp(this.x - d.P.x, this.y - d.P.y); q.visible = n < 170; if (!q.visible) return there; this.b.far(n > 24);
    const m = Math.min(1, this.sp); if (m > .05) this.b.pose({ step: this.ph, arm: .36 * m, amp: m * .92, lean: .025, turn: 0, nod: .03 }); else this.b.pose({ pose: hail ? Math.sin(this.t * 7) > 0 ? 'hail' : 'hail2' : this.r > .6 ? 'hip' : this.r > .3 ? 'rest' : 'hold', turn: Math.sin(this.t * .5 + this.r * 9) * .35, nod: .03 });
    q.position.set(this.x - d.W.ox, this.z + Math.abs(Math.cos(this.ph)) * .016 * m - .018, -(this.y - d.W.oy)); q.rotation.y = this.h; return there;
  }
  free() { this.b.free(); }
}

// yellow TAXI light for the roof
let sign; function roof() {
  const face = (t => { t.anisotropy = 8; return t; })(tex(canvas(512, 150, (c, w, h) => { c.fillStyle = '#f5b800'; c.fillRect(0, 0, w, h); for (let i = 0; i < 32; i++) for (const y of [0, h - 16]) { c.fillStyle = (i + (y ? 1 : 0)) % 2 ? '#111' : '#f5b800'; c.fillRect(i * 16, y, 16, 16); } c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 112px Overpass,Arial,sans-serif'; c.fillText('TAXI', w / 2, h / 2 + 9); }))), side = new THREE.MeshStandardMaterial({ color: '#f5b800', emissive: '#f5b800', emissiveIntensity: .25, roughness: .4 }), f = new THREE.MeshStandardMaterial({ map: face, emissiveMap: face, emissive: '#fff', emissiveIntensity: .4, roughness: .4 });
  const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(.2, .19, .66), [f, f, side, side, side, side]), k = new THREE.Mesh(new THREE.BoxGeometry(.26, .035, .5), new THREE.MeshStandardMaterial({ color: '#17181a', roughness: .6 })); b.position.y = .125; k.position.y = .015; b.castShadow = true; g.add(b, k); g.mats = [f, side]; return g;
}
// the words that float over a person or a place, so that you see them from far away
function flag(t, a, b) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(canvas(384, 176, (c, w) => { c.fillStyle = a; c.beginPath(); c.roundRect(6, 6, w - 12, 116, 34); c.moveTo(w / 2 - 26, 120); c.lineTo(w / 2, 168); c.lineTo(w / 2 + 26, 120); c.fill(); c.fillStyle = b; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 74px Overpass,Arial,sans-serif'; c.fillText(t, w / 2, 70, w - 50); })), depthWrite: false, fog: false })); m.center.set(.5, 0); m.renderOrder = 8; m.visible = false; return m; }

export class Work {
  // d: P, G, W, scene, ground, K, veh, car, pay, toast, ring, door, off (no work now), near (a hanging bridge or the like)
  constructor(d) { Object.assign(this, d); this.on = d.store.get('taxi', 0); this.S = this.G.stops.filter(s => s.k === 6).sort((a, b) => a.i - b.i); this.pool = []; this.wait = []; this.out = []; this.seats = []; this.at = null; this.c = null; this.ride = null; this.t = 0; this.next = 0; this.lk = {}; ready(() => { this.ok = 1; }); this.fl = { c: flag('Taxi!', '#f5b800', '#111'), d: flag('Drop here', '#0b4ea2', '#fff') }; for (const k in this.fl) this.scene.add(this.fl[k]); }
  get bus() { return SEATS[this.veh()] || 0; }
  can(id = this.veh()) { return !SEATS[id] && id !== 'truck' && id !== 'h2r'; }
  get taxi() { return !!this.on && this.can(); }
  get dir() { const P = this.P, o = this.G.at(P.i); return o.f & 1 || Math.cos(P.h - Math.atan2(o.dy, o.dx)) >= 0 ? 1 : -1; }
  set(on) { this.on = on ? 1 : 0; this.store.set('taxi', this.on); if (!on) { if (this.ride) this.toast('Your passenger got out'); this.endRide(); } this.next = 0; this.say(); }
  man() { return this.pool.pop() || new Man(this, Math.random()); }
  back(m) { m.b.q.visible = false; m.go = null; this.pool.length < 14 ? this.pool.push(m) : m.free(); }
  // everything new: the car was moved to another place
  clear() { for (const m of [...this.wait, ...this.out, ...(this.c?.m || [])]) this.back(m); this.wait = []; this.out = []; this.seats = []; this.at = this.c = this.ride = null; this.lk = {}; this.next = 0; for (const k in this.fl) this.fl[k].visible = false; this.say(); }
  endRide() { if (this.c) { for (const m of this.c.m) this.back(m); this.c = null; } this.ride = null; for (const k in this.fl) this.fl[k].visible = false; }
  // another car under the same driver: nobody stays in it
  changed() { if (this.seats.length || this.ride) this.clear(); this.say(); }
  hit() { if (this.ride) this.ride.hits++; }
  side(i, l) { const o = this.G.at(i), q = l < 0 ? l - o.hw : l + o.hw; return [o.x + o.dy * q, o.y - o.dx * q, o.z, Math.atan2(o.dy, o.dx)]; }
  door(back) { const P = this.P, K = this.K(), c = Math.cos(P.h), s = Math.sin(P.h), u = back ? -K.L * .08 : this.bus > 40 ? K.L * .395 : this.bus > 20 ? K.L * .36 : K.L * .1, l = K.W / 2 + .4; return [P.x + c * u - s * l, P.y + s * u + c * l]; }
  tick(dt) {
    const P = this.P, G = this.G; if (!this.ok) return; if (this.off() || P.i >= G.main) { if (this.at || this.c || this.out.length) this.clear(); this.tell(''); return; } dt = Math.min(dt, .05); this.v = Math.abs(P.v);
    for (let k = this.out.length - 1; k >= 0; k--) { const m = this.out[k]; m.move(this, dt); if (hyp(m.x - P.x, m.y - P.y) > 90 || m.t > 50 && hyp(m.x - P.x, m.y - P.y) > 30) { this.out.splice(k, 1); this.back(m); } }
    this.stand(dt); this.cab(dt); this.sign(); if ((this.t -= dt) < 0) { this.t = .3; this.say(); }
  }
  /* ---- the bus ---- */
  spot(s, k) { const u = -11 + (k * 3.7) % 21 + Math.sin(k * 9) * .5, l = 5.15 + (k % 3) * .32; return this.side(s.i + u / 10, -l); }
  stand(dt) {
    const P = this.P, near = this.S.find(s => Math.abs(s.i - P.i) < 17); if (near !== this.at) { const A = this.at, L = A && !near && P.i > A.i && this.seats.filter(q => q.to.i <= A.i); if (L?.length) { const nx = this.S.find(q => q.i > A.i); for (const q of L) q.to = nx || A; this.toast(`${L.length} ${L.length > 1 ? 'people' : 'person'} wanted to get out at ${A.n}`); } for (const m of this.wait) this.back(m); this.wait = []; this.at = near || null; this.want = near ? this.lk[near.i] === undefined ? pick(4, 9) : this.lk[near.i] : 0; this.mk = 0; this.got = this.left = 0; } const s = this.at; if (!s) return;
    if (this.wait.length < this.want && this.mk <= 0) { this.mk = .08; const m = this.man(), q = this.spot(s, this.wait.length + 1); m.home = q; m.put(q[0], q[1], q[2] + .1, q[3] - Math.PI / 2 + (Math.random() - .5)); this.wait.push(m); } this.mk -= dt;
    const o = this.G.at(s.i), dx = P.x - o.x, dy = P.y - o.y, u = dx * o.dx + dy * o.dy, l = -(dx * o.dy - dy * o.dx) - o.hw, here = Math.abs(u) < 20 && l > -3.2 && l < 7 && Math.cos(P.h - Math.atan2(o.dy, o.dx)) > .8; this.here = here; this.open = here && this.v < .7 && this.bus > 0;
    if (!this.open) { this.gap = .4; for (const m of this.wait) { if (m.go) { const H = m.home; m.go = hyp(H[0] - m.x, H[1] - m.y) > .4 ? [H[0], H[1]] : null; if (!m.go) m.h = H[3] - Math.PI / 2; } m.move(this, dt); } return; }
    // first those who get out here, then the others get in, one behind the other
    const D = this.door(), off = this.seats.findIndex(q => q.to === s); if (off >= 0) { if ((this.gap -= dt) < 0) { this.gap = .55; this.seats.splice(off, 1); this.left++; this.step(D); this.doorS(); } for (const m of this.wait) m.move(this, dt); return; }
    const A = this.S.filter(q => q.i > s.i + 5), room = this.bus - this.seats.length; this.full = !room; this.end = !A.length; let n = 0; for (const m of [...this.wait]) { if (n >= room || !A.length) { m.move(this, dt); continue; } n++; const a = Math.cos(P.h), b = Math.sin(P.h), q = m.near ? D : [D[0] - b * .9 - a * (n - 1) * .75, D[1] + a * .9 - b * (n - 1) * .75]; m.go = [q[0], q[1], 1.25]; const t = m.move(this, dt); if (t && n === 1 && !m.near) { m.near = 1; } else if (t && m.near) { m.near = 0; this.wait.splice(this.wait.indexOf(m), 1); this.back(m); this.seats.push({ to: A[Math.min(A.length - 1, pick(0, 2))] }); this.got++; this.want--; this.lk[s.i] = this.want; this.pay(SEAT); this.ring([1046, 1568]); this.doorS(); } }
  }
  step(D, far = 1) { const P = this.P, m = this.man(), a = P.h + Math.PI / 2, r = Math.random(), k = (r - .5) * 12 * far; m.put(D[0], D[1], P.z, a); m.go = [D[0] + Math.cos(a) * (1.6 + r) + Math.cos(P.h) * k, D[1] + Math.sin(a) * (1.6 + r) + Math.sin(P.h) * k]; this.out.push(m); }
  /* ---- the taxi ---- */
  free(i) { const G = this.G; if (i < 30 || i > G.main - 60) return 0; for (let k = -3; k <= 3; k++) if (G.f[i + k] & 6 || G.sp[i + k]) return 0; return Math.abs(i - G.jat) > 30 && !this.near(i); }
  cab(dt) {
    const P = this.P, G = this.G; if (!this.taxi) { if (this.c || this.ride) this.endRide(); return; } const D = this.dir, R = this.ride; this.hint = null;
    if (!R && !this.c && (this.next -= dt) <= 0) { const a = Math.round(P.i), s0 = pick(24, 60); for (let k = 0; k < 120; k++) { const i = a + D * (s0 + k); if (!this.free(i)) continue; const q = this.side(i, D > 0 ? -.35 : .35), m = []; for (let n = 0; n < (Math.random() < .35 ? 2 : 1); n++) { const w = this.man(), e = this.side(i + n * .1, D > 0 ? -.35 - n * .3 : .35 + n * .3); m.push(w.put(e[0], e[1], e[2], q[3] + (D > 0 ? Math.PI : 0) + .5)); } this.c = { i, D, m, off: 0, in: 0 }; break; } if (!this.c) this.next = 5; }
    const c = this.c; if (c && !R) {
      const d = (c.i - P.i) * 10 * c.D, lat = hyp(c.m[0].x - P.x, c.m[0].y - P.y), halt = this.v < .7 && Math.abs(d) < 24 && lat < 25; if (d < -90 || d > 1400) { for (const m of c.m) this.back(m); this.c = null; this.next = .5; this.fl.c.visible = false; if (d < 0) this.toast('You passed the customer. The next one is ahead'); return; }
      const wait = []; c.m.forEach((m, n) => { const away = this.v > 4 && lat < 7 ? 1.3 : 0; if (halt) { const q = this.door(1); m.go = [q[0], q[1], clamp(lat / 4.5, 1.3, 2.3)]; if (m.move(this, dt) && !m.in) { m.in = 1; m.b.q.visible = false; this.doorS(); } } else { m.go = null; m.in = 0; m.off = (m.off || 0) + (away - (m.off || 0)) * (1 - Math.exp(-dt * 5)); const e = this.side(c.i + n * .1, (c.D > 0 ? -1 : 1) * (.35 + n * .3 + m.off)); m.x += (e[0] - m.x) * Math.min(1, dt * 4); m.y += (e[1] - m.y) * Math.min(1, dt * 4); m.h += turn(m.h, Math.atan2(P.y - m.y, P.x - m.x)) * Math.min(1, dt * 3); m.move(this, dt, d < 260 && n === 0); } if (!m.in) wait.push(m); else m.b.q.visible = false; });
      if (!wait.length) { for (const m of c.m) { m.in = 0; this.back(m); } const n = c.m.length; this.c = null; this.fl.c.visible = false; this.leave(n, D); return; } this.show('c', c.m[0].x, c.m[0].y, c.m[0].z + 2.05, lat); this.hint = Math.abs(d) < 120 ? halt ? ['Your customer is coming', 'Wait a moment'] : ['A customer waves at you', 'Stop next to them'] : null;
    }
    if (R) { const t = R.to, d = Math.abs(t.i - P.i) * 10, in_ = t.hl ? t.hl + 4 : 22, x = (t.i - P.i) * R.D; this.show('d', R.x, R.y, R.z + 3.4, hyp(R.x - P.x, R.y - P.y)); if (d < in_) { this.hint = this.v < .7 ? null : [nameOfTo(t), 'Stop here to drop your passenger']; if (this.v < .7) return this.arrive(); } else if (x < -12) { this.hint = [`You passed ${nameOfTo(t)}`, 'Turn back to drop your passenger']; } }
  }
  // where to: a real place 2 to 8 km ahead, or a spot beside the road if there is none
  leave(n, D) {
    const P = this.P, G = this.G, L = G.stops.filter(s => { const a = (s.i - P.i) * D; return a > 170 && a < 850 && !(s.k === 4 && !this.seen(s.id)); }); let t = L[pick(0, L.length - 1)]; if (!t) { let i = Math.round(P.i) + D * 350; for (let k = 0; k < 200 && !this.free(i); k++) i += D; if (!this.free(i)) { i = Math.round(P.i) - D * 300; } t = { i: clamp(i, 40, G.main - 60) }; }
    const km = Math.abs(t.i - P.i) / 100, o = this.side(t.i, t.hl ? -3 : D > 0 ? -.5 : .5); this.ride = { to: t, n, D, km, fare: Math.round((START + km * PERKM) / 100) * 100, hits: 0, x: o[0], y: o[1], z: o[2] }; this.toast(`Take me to ${nameOfTo(t)}, please. I pay ${rs(this.ride.fare)}`); this.ring([784, 1046]); this.say();
  }
  arrive() {
    const R = this.ride, tip = R.hits ? 0 : TIP; this.ride = null; this.fl.d.visible = false; this.doorS(); for (let k = 0; k < R.n; k++) this.step(this.door(1), .5); this.pay(R.fare + tip); this.ring([784, 988, 1319]); this.toast(tip ? `${rs(R.fare)} and ${rs(TIP)} extra for a safe ride` : `You get ${rs(R.fare)}. No extra money, because of the accident`); const a = this.store.get('rides', 0) + 1; this.store.set('rides', a); this.next = 4; this.say();
  }
  show(k, x, y, z, d) { const f = this.fl[k], s = clamp(d / 11, 1.2, 15); f.visible = d < 900; f.position.set(x - this.W.ox, z, -(y - this.W.oy)); f.scale.set(1.5 * s, .69 * s, 1); }
  // the light on the roof sits on the real roof of each car
  sign() {
    const c = this.car(), on = this.taxi && c?.body; if (!on) { if (sign?.parent) sign.removeFromParent(); return; } sign ||= roof(); const e = this.W.night > .5 ? 1.1 : .35; sign.mats[0].emissiveIntensity = e; sign.mats[1].emissiveIntensity = e * .6; if (sign.parent === c) return; sign.removeFromParent();
    const K = this.K(), ray = new THREE.Raycaster(), D = new THREE.Vector3(0, -1, 0).transformDirection(c.matrixWorld), box = c.body.children.filter(m => m.isMesh && m.role); c.updateMatrixWorld(true); const inv = c.matrixWorld.clone().invert(); let best = null; for (const u of [-.06, -.02, .02]) { ray.set(new THREE.Vector3(K.L * u, K.H + 1.5, 0).applyMatrix4(c.matrixWorld), D); ray.far = 2.4; const h = ray.intersectObjects(box, false)[0]; if (h) { const p = h.point.applyMatrix4(inv); if (!best || p.y > best.y) best = p; } } sign.position.set(best ? best.x : 0, best ? best.y : K.H - .03, 0); c.add(sign);
  }
  /* ---- words on the screen ---- */
  act(f) { // the card at the bottom; true when this work uses it
    if (this.hint && this.taxi) { f('t', this.hint[0], this.hint[1], ''); return true; } const s = this.at; if (!s || !this.here) return false; const n = this.want, t = nameOf(s);
    if (!this.bus) { f('b', t, this.ride ? 'You have a passenger in your taxi' : n ? `${n} people wait here for a bus` : 'Nobody waits here now', this.ride ? '' : 'Work'); return true; }
    const c = `${this.seats.length} of ${this.bus} seats taken`; f('b', t, !this.open ? n || this.seats.some(q => q.to === s) ? 'Stop here. People want to get in or out' : 'You can drive on. ' + c : this.seats.some(q => q.to === s) ? 'People are getting out' : this.end ? 'Last stop' : this.full ? 'Your bus is full. Drive to the next stand' : n ? `People are getting in, ${rs(SEAT)} each. ${c}` : `All are in. ${c}`, ''); return true;
  }
  tell(a, b = '') { const k = a + '|' + b; if (k === this.sg) return; this.sg = k; const e = document.getElementById('job'); e.hidden = !a; document.body.classList.toggle('work', !!a); if (a) { e.firstChild.textContent = a; e.lastChild.textContent = b; } }
  say() {
    const P = this.P, far = m => m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m'; if (this.bus) { const q = this.S.find(s => s.i > P.i + 2.4), m = q ? (q.i - P.i) * 10 : 0, n = q ? this.seats.filter(e => e.to.i <= q.i).length : 0; return this.tell(`${this.seats.length} of ${this.bus} seats`, q ? `${q.n} stand ${far(m)}${n ? `, ${n} get out` : ''}` : 'End of the road'); }
    if (!this.taxi) return this.tell(''); const R = this.ride, c = this.c; if (R) return this.tell(`To ${nameOfTo(R.to)}`, `${far(Math.abs(R.to.i - P.i) * 10)}, ${rs(R.fare)}`); this.tell('Taxi', c ? `Customer ${far(Math.max(0, (c.i - P.i) * 10 * c.D))} ahead` : 'Looking for a customer');
  }
  // dots for the small map: [x, y, colour]
  get dots() { const L = []; if (this.ride) L.push([this.ride.x, this.ride.y, '#0b4ea2']); else if (this.c) L.push([this.c.m[0].x, this.c.m[0].y, '#f5b800']); return L; }
  nearest(i) { return this.S.filter(s => s.i > i - 30)[0] || this.S[this.S.length - 1]; }
}
const nameOfTo = t => t.k ? nameOf(t) : `km ${Math.round(t.i / 100)}`;
