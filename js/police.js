// Highway police: speed checks beside the road, a police car that comes after you, and fines paid from your wallet.
import * as THREE from 'three';
import { Mold, M, canvas } from './models.js';
import { man, board, fit } from './stops.js';
import { CARS, buildCar, load, loaded } from './cars.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rs = n => 'Rs ' + Math.round(Math.abs(n)).toLocaleString('en');
const BASE = [640, 2150, 4300, 6500, 9050, 11250, 13350, 15350, 17600, 19420, 21350, 23600, 26500, 29000, 33000, 35200, 38600, 41700, 44960, 47800, 50700, 53100], CAR = 'grande', FREE = 8;
export { rs };

export class Police {
  // d: store, cfg, P, W, G, scene, limit(), toast, panel, siren(k), curve(i), near(i), busy()
  constructor(d) { Object.assign(this, d); this.posts = BASE.map(b => ({ b, i: 0 })); this.cash = this.store.get('cash', 10000); this.paid = this.store.get('paid', [0, 0]); this.run = 0; this.t = 0; this.chase = null; this.say(); }
  say() { const e = document.getElementById('cash'); e.textContent = this.cash < 0 ? `You owe ${rs(this.cash)}` : rs(this.cash); e.classList.toggle('neg', this.cash < 0); e.hidden = !this.cfg.pol; }
  money(n) { this.cash += n; this.store.set('cash', this.cash); this.say(); if (n < 0) { this.paid = [this.paid[0] - n, this.paid[1] + 1]; this.store.set('paid', this.paid); } }

  // a straight, open bit of road with room beside it
  find(p) {
    const G = this.G; for (let i = p.b; i < p.b + 420; i++) { let ok = 1; for (let k = -3; k <= 3 && ok; k++) if (G.f[i + k] & 6 || G.sp[i + k] || G.bz[i + k] & 1 || this.near(i + k) || Math.abs(i + k - G.jat) < 30 || this.curve(i + k) > (i > 15000 ? .011 : .006)) ok = 0; if (!ok) continue; const o = G.at(i); if (!(o.f & 1)) { for (const u of [-.6, 0, .6]) { if (G.bar(i + Math.round(u * 2), -1) > 1) ok = 0; const q = G.at(i + u), l = q.hw + 2, h = G.height(q.x - q.dy * l, q.y + q.dx * l) - q.z; if (h > .6 || h < -1.1) ok = 0; } if (!ok) continue; } return p.i = i; }
    return p.i = -1;
  }
  side(o) { return -(o.f & 1 ? o.hw - .95 : o.hw + .5); } // where the police car stands
  async car() {
    if (this.c || this.wait) return this.c; this.wait = 1; try { await load(CAR, true); } catch { this.wait = 0; return; } this.wait = 0;
    const g = buildCar(CAR, '#f3f5f6'), S = CARS[CAR], b = new Mold(), bar = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .15, roughness: .25 }); this.red = bar('#e01020'); this.blue = bar('#1040ff'); g.traverse(c => { c.userData.keep = true; }); g.updateMatrixWorld(true);
    // how wide the doors and how high the roof really are, so that the paint and the light bar sit on the car
    const v = new THREE.Vector3(); let roof = 0, door = 0, bon = 0; for (const m of g.body.children) { const p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); if (Math.abs(v.x + .15) < .25 && Math.abs(v.z) < .3) roof = Math.max(roof, v.y); if (Math.abs(v.x) < .8 && v.y > .5 && v.y < .8) door = Math.max(door, Math.abs(v.z)); if (Math.abs(v.x - S.L * .33) < .15 && Math.abs(v.z) < .35 && v.y < 1.15) bon = Math.max(bon, v.y); } }
    b.box(.34, .05, 1.16, '#23262a', -.15, roof + .05); b.box(.16, .13, .16, '#e9ecee', -.15, roof + .13); for (const [m, s] of [[this.red, -1], [this.blue, 1]]) { const q = new THREE.Mesh(new THREE.BoxGeometry(.27, .13, .46), m); q.position.set(-.15, roof + .135, s * .33); g.add(q); }
    const side = canvas(1024, 176, (x, w, h) => { x.fillStyle = '#12328f'; x.fillRect(0, 0, w, h); x.fillStyle = '#f0c419'; x.fillRect(0, h - 22, w, 22); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, 'POLICE', w - 340, 120); x.fillText('POLICE', w / 2, h * .46); });
    for (const s of [-1, 1]) board(g, 2.1, .36, -.05, .66, s * (door + .012), s > 0 ? 0 : Math.PI, side, .12);
    g.add(b.mesh(M.matte)); const dot = new THREE.CanvasTexture(canvas(64, 64, x => { const r = x.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); })); this.glow = ['#ff2030', '#3060ff'].map((c, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); s.position.set(-.15, roof + .15, k ? .33 : -.33); s.visible = false; g.add(s); return s; }); g.visible = false; this.scene.add(g); return this.c = g;
  }
  build(p) {
    const G = this.G, o = G.at(p.i), S = new THREE.Group(), D = new Mold(), at = (u, l) => { const q = G.at(p.i + u), x = q.x + q.dy * l, y = q.y - q.dx * l; return { x: x - o.x, y: Math.abs(l) < q.hw + 1.1 ? q.z : Math.max(q.z - .5, Math.min(q.z + .3, G.height(x, y))), z: -(y - o.y), a: Math.atan2(q.dy, q.dx) }; }, l = this.side(o);
    for (const [u, dl, e] of [[-.75, .1, 1], [.5, -.35, 0]]) { const w = at(u, l + dl); man(D, w.x, w.y, w.z, w.a + (e ? Math.PI : 2.2), { c: '#8fb2d0', vest: '#c9df1c', cap: '#16264d' }); if (e) { const c = Math.cos(w.a), s = Math.sin(w.a); D.add(new THREE.BoxGeometry(.3, .12, .09), '#17191c', w.x - c * .42 + s * .12, w.y + 1.38, w.z + s * .42 + c * .12, w.a); D.add(new THREE.BoxGeometry(.08, .2, .06), '#17191c', w.x - c * .33 + s * .12, w.y + 1.25, w.z + s * .33 + c * .12, w.a); } }
    for (const u of [-1.35, -1.1, .75]) { const w = at(u, l + .75); D.add(new THREE.ConeGeometry(.16, .6, 12), '#e8541c', w.x, w.y + .33, w.z).add(new THREE.CylinderGeometry(.1, .125, .13, 12), '#f3f0ea', w.x, w.y + .35, w.z).box(.38, .05, .38, '#2a2624', w.x, w.y + .03, w.z); }
    // the board that warns you
    { const q = G.at(p.i - 32), L = -(q.hw + 2), w = at(-32, L), z = Math.min(w.y, q.z) - .4, c = Math.cos(w.a), s = Math.sin(w.a); for (const e of [-.95, .95]) D.add(new THREE.CylinderGeometry(.055, .055, 3.6, 8), '#8d9396', w.x + s * e, z + 1.8, w.z + c * e);
      const lim = this.limit(p.i); board(S, 2.5, 1.5, w.x - c * .07, z + 3, w.z + s * .07, w.a - Math.PI / 2, canvas(750, 450, (x, W, H) => { x.fillStyle = '#12328f'; x.fillRect(0, 0, W, H); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(14, 14, W - 28, H - 28); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, 'POLICE', 400, 118); x.fillText('POLICE', 250, 120); fit(x, 'SPEED CHECK', 420, 84); x.fillText('SPEED CHECK', 250, 232); fit(x, '300 m ahead', 380, 62, 600); x.fillText('300 m ahead', 250, 336); x.beginPath(); x.arc(595, 225, 108, 0, 7); x.fill(); x.lineWidth = 26; x.strokeStyle = '#cf1f2b'; x.stroke(); x.fillStyle = '#16181b'; fit(x, String(lim), 150, 112); x.fillText(lim, 595, 233); }), .3); }
    S.add(D.mesh(M.matte)); return this.W.place(S, o.x, o.y);
  }
  put(i, lat, dir) { const g = this.c, W = this.W, o = this.G.at(i), x = o.x + o.dy * lat, y = o.y - o.dx * lat; this.px = x; this.py = y; g.position.set(x - W.ox, o.z, -(y - W.oy)); g.rotation.set(0, Math.atan2(o.dy, o.dx) + (dir < 0 ? Math.PI : 0), Math.atan(o.g) * dir, 'YZX'); g.visible = true; }

  fine(over) { return over > 40 ? 5000 : over > 20 ? 2500 : 1000; }
  start(p, dir, why, sum, text) { const o = this.G.at(p.i); this.chase = { p, i: p.i, dir, v: 0, lat: this.side(o), why, sum, text, t: 0, still: 0 }; p.done = 1; }
  update(dt, run) {
    const P = this.P, G = this.G, on = this.cfg.pol && run; this.t += dt; const jp = P.i >= G.main, v = Math.abs(P.v);
    if (run) { this.run += v * dt; if (this.run > 1000) { this.run -= 1000; if (this.cfg.pol) { this.cash += 100; this.store.set('cash', this.cash); this.say(); } } }
    for (const p of this.posts) { const d = jp ? 999 : Math.abs((p.i > 0 ? p.i : p.b) - P.i); if (this.cfg.pol && d < 125 && !p.o && p.i >= 0) { if (!p.i) { if (!G.secs.has(Math.floor(p.b / 5000)) || !G.secs.has(Math.floor((p.b + 420) / 5000)) || this.find(p) < 0) continue; } p.o = this.build(p); this.car(); } else if (p.o && (d > 165 || !this.cfg.pol)) { this.W.drop(p.o); p.o = null; if (this.chase?.p !== p) p.done = 0; } }
    const c = this.chase; if (!on && c && !this.cfg.pol) this.end();
    if (!this.c) return; if (!c && this.stay) { if (Math.abs(this.stay.i - P.i) > 22) this.stay = null; else { this.put(this.stay.i, this.stay.lat, this.stay.dir); this.siren(0); this.hitCar(); return; } }
    if (!c) { const p = this.posts.find(p => p.o); if (p && Math.abs(p.i - P.i) < 125) { this.put(p.i + .15, this.side(G.at(p.i)), 1); this.flash(0); this.hitCar(); } else this.c.visible = false; this.siren(0); if (on && p) this.watch(p); return; }
    if (!run) { this.siren(0); return; } c.t += dt;
    const d = (P.i - c.i) * c.dir * 10, gap = 9.5, want = clamp(v + clamp((d - gap) * .5, -9, 17), 0, 75), lim = Math.max(v + 4, Math.sqrt(7.5 / Math.max(.0008, this.curve(c.i)))); c.v += clamp(Math.min(want, lim) - c.v, -11 * dt, 8.5 * dt); c.i = clamp(c.i + c.v * c.dir * dt / 10, 5, G.main - 6); if (d > 0 && (P.i - c.i) * c.dir < .78) { c.i = P.i - .78 * c.dir; c.v = Math.min(c.v, v); } // never into your boot
    const o = G.at(c.i), mw = o.f & 1, L = mw ? clamp(P.lat, -o.hw + 1, o.hw - 1) : clamp(P.lat, -o.hw + .9, o.hw - .9); c.lat += clamp(L - c.lat, -2.6 * dt, 2.6 * dt) * Math.min(1, c.v / 4); this.put(c.i, c.lat, c.dir); for (const w of this.c.wheels) w.w.rotation.z -= c.v * dt / w.h.position.y; this.flash(1); this.siren(c.out ? 0 : 1 / (1 + (Math.max(0, d - 8) / 38) ** 2));
    const left = Math.ceil(50 - c.t), b = document.getElementById('pol'); b.hidden = false; if (b.n !== left) { b.n = left; document.getElementById('polt').textContent = v < 1 ? 'Wait for the officer' : `${c.why === 'speed' ? 'Too fast' : 'Careless driving'}! Stop the car. ${Math.max(0, left)} s`; }
    if (v < 1 && d < 45) { c.still += dt; if (c.still > 1.4) return this.ticket(); } else c.still = 0;
    if (left <= 0 || d > 700 || d < -500 || jp) { const s = c.sum * 2; this.money(-s); this.toast(`You ran from the police. Double fine: ${rs(s)}`); this.end(); }
  }
  // does the officer have a reason to stop you?
  watch(p) {
    const P = this.P, d = p.i - P.i, o = this.G.at(P.i), dir = Math.cos(P.h - Math.atan2(o.dy, o.dx)) < 0 ? -1 : 1, k = Math.abs(P.v) * 3.6, lim = this.limit(P.i); if (Math.abs(d) > 40) p.done = 0; if (Math.abs(d) > 16) { p.h0 = P.hits; return; } if (p.done || this.busy()) return; // a tap on the brakes just before the officer is not enough
    if (P.hits > p.h0) return this.start(p, dir, 'crash', 3000, 'You hit something in front of the police.'); if (Math.abs(d) > 7) { p.top = 0; return; } p.top = Math.max(p.top || 0, k); if (d * dir < -.6 && p.top > lim + FREE) { const k = p.top, over = k - lim; this.start(p, dir, 'speed', this.fine(over), `You drove at ${Math.round(k)} km/h. The limit here is ${lim} km/h.`); }
  }
  // you can hit the parked police car, and that is never a good idea
  hitCar() { const P = this.P, a = -this.c.rotation.y, dx = P.x - this.px, dy = P.y - this.py; if (dx * dx + dy * dy > 40) return; const c = Math.cos(a), s = -Math.sin(a), u = dx * c + dy * s, w = -dx * s + dy * c, K = this.K(), A = (CARS[CAR].L + K.L) / 2 - .1, B = (1.8 + K.W) / 2 - .1; if (Math.abs(u) > A || Math.abs(w) > B) return; const v = Math.abs(P.v); if (A - Math.abs(u) < (B - Math.abs(w)) * 2) { const m = Math.sign(u) * (A - Math.abs(u)); P.x += c * m; P.y += s * m; P.v *= -.2; this.bang(v * .7, -dx, -dy, undefined, 'You hit a police car'); } else { const m = Math.sign(w) * (B - Math.abs(w)); P.x -= s * m; P.y += c * m; P.v *= .9; this.bang(v * .3, -dx, -dy, undefined, 'You hit a police car'); } }
  flash(on) { const k = on ? Math.floor(this.t * 7) % 4 : 9, n = this.W.night > .5; const r = k === 0 || k === 1 && this.t * 14 % 2 < 1, b = k === 2 || k === 3 && this.t * 14 % 2 < 1; this.red.emissiveIntensity = r ? 5 : .15; this.blue.emissiveIntensity = b ? 5 : .15; [r, b].forEach((q, j) => { this.glow[j].visible = q; this.glow[j].scale.setScalar(n ? 4.6 : 2.4); }); }
  ticket() {
    const c = this.chase, P = this.P, left = this.cash - c.sum; this.siren(0); document.getElementById('pol').hidden = true; c.out = 1;
    this.panel(c.why === 'speed' ? 'Speeding fine' : 'Careless driving fine', `${c.text} ${this.cfg.pl ? `Number plate ${this.cfg.pl}, km` : 'Km'} ${(P.i / 100).toFixed(0)}. Fine: ${rs(c.sum)}. You have ${this.cash < 0 ? 'no money' : rs(this.cash)}.`, [[`Pay ${rs(c.sum)}`, () => { this.money(-c.sum); this.end(1); this.toast(left < 0 ? `You now owe ${rs(left)}. Drive safely to earn money.` : 'Fine paid. Drive safely.'); }]]);
  }
  end(paid) { const c = this.chase; this.chase = null; this.siren(0); const b = document.getElementById('pol'); b.hidden = true; b.n = null; if (this.c) { this.c.visible = false; this.flash(0); } if (c) c.p.done = 1; this.stay = paid && c ? { i: c.i, lat: c.lat, dir: c.dir } : null; }
  clear() { this.end(); for (const p of this.posts) { if (p.o) this.W.drop(p.o); p.o = null; p.done = 0; } }
}
