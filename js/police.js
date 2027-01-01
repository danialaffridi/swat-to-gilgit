// Highway police: speed checks beside the road, a police car that comes after you, roadblocks when you run, and fines paid from your wallet.
import * as THREE from 'three';
import { Mold, M, canvas } from './models.js';
import { man, board, fit } from './stops.js';
import { CARS, buildCar, load, loaded } from './cars.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rs = n => 'Rs ' + Math.round(Math.abs(n)).toLocaleString('en');
const BASE = [640, 2150, 4300, 6500, 9050, 11250, 13350, 15350, 17600, 19420, 21350, 23600, 26500, 29000, 33000, 35200, 38600, 41700, 44960, 47800, 50700, 53100, 55850, 58700, 61900, 64700, 68050], CAR = 'grande', FREE = 8, ASK = 25, HIDE = 10;
export { rs };

export class Police {
  // d: store, cfg, P, W, G, scene, limit(), toast, panel, siren(k), curve(i), near(i), busy(), burst()
  constructor(d) { Object.assign(this, d); this.posts = BASE.map(b => ({ b, i: 0 })); this.cash = this.store.get('cash', 10000); this.paid = this.store.get('paid', [0, 0]); this.run = 0; this.t = 0; this.chase = this.n = null; this.want = this.store.get('want', 0); this.say(); }
  say() { const e = document.getElementById('cash'); e.textContent = this.cash < 0 ? `You owe ${rs(this.cash)}` : rs(this.cash); e.classList.toggle('neg', this.cash < 0); e.hidden = false; }
  money(n, fine) { this.cash += n; this.store.set('cash', this.cash); this.say(); if (fine) { this.paid = [this.paid[0] - n, this.paid[1] + 1]; this.store.set('paid', this.paid); } }

  // a straight, open bit of road with room beside it
  find(p) {
    const G = this.G; for (let i = p.b; i < p.b + 420; i++) { let ok = 1; for (let k = -3; k <= 3 && ok; k++) if (G.f[i + k] & 6 || G.sp[i + k] || G.bz[i + k] & 1 || this.near(i + k) || Math.abs(i + k - G.jat) < 30 || this.curve(i + k) > (i > 15000 ? .011 : .006)) ok = 0; if (!ok) continue; const o = G.at(i); if (!(o.f & 1)) { for (const u of [-.6, 0, .6]) { if (G.bar(i + Math.round(u * 2), -1) > 1) ok = 0; const q = G.at(i + u), l = q.hw + 2, h = G.height(q.x - q.dy * l, q.y + q.dx * l) - q.z; if (h > .6 || h < -1.1) ok = 0; } if (!ok) continue; } return p.i = i; }
    return p.i = -1;
  }
  side(o) { return -(o.f & 1 ? o.hw - .95 : o.hw + .5); } // where the police car stands
  async car() { if (this.c || this.wait) return this.c; this.wait = 1; try { await load(CAR, true); } catch { this.wait = 0; return; } this.wait = 0; this.bars(); this.c = this.paint(); this.c2 = this.paint(); return this.c; }
  bars() { this.red ||= this.bar('#e01020'); this.blue ||= this.bar('#1040ff'); }
  bar(c) { return new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .15, roughness: .25 }); }
  paint() {
    const g = buildCar(CAR, '#f3f5f6'), S = CARS[CAR], b = new Mold(); g.traverse(c => { c.userData.keep = true; }); g.updateMatrixWorld(true);
    // how wide the doors and how high the roof really are, so that the paint and the light bar sit on the car
    const v = new THREE.Vector3(); let roof = 0, door = 0, bon = 0; for (const m of g.body.children) { const p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); if (Math.abs(v.x + .15) < .25 && Math.abs(v.z) < .3) roof = Math.max(roof, v.y); if (Math.abs(v.x) < .8 && v.y > .5 && v.y < .8) door = Math.max(door, Math.abs(v.z)); if (Math.abs(v.x - S.L * .33) < .15 && Math.abs(v.z) < .35 && v.y < 1.15) bon = Math.max(bon, v.y); } }
    b.box(.34, .05, 1.16, '#23262a', -.15, roof + .05); b.box(.16, .13, .16, '#e9ecee', -.15, roof + .13); for (const [m, s] of [[this.red, -1], [this.blue, 1]]) { const q = new THREE.Mesh(new THREE.BoxGeometry(.27, .13, .46), m); q.position.set(-.15, roof + .135, s * .33); g.add(q); }
    const side = canvas(1024, 176, (x, w, h) => { x.fillStyle = '#12328f'; x.fillRect(0, 0, w, h); x.fillStyle = '#f0c419'; x.fillRect(0, h - 22, w, 22); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, 'POLICE', w - 340, 120); x.fillText('POLICE', w / 2, h * .46); });
    for (const s of [-1, 1]) board(g, 2.1, .36, -.05, .66, s * (door + .012), s > 0 ? 0 : Math.PI, side, .12);
    g.add(b.mesh(M.matte)); const dot = new THREE.CanvasTexture(canvas(64, 64, x => { const r = x.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); })); g.glow = ['#ff2030', '#3060ff'].map((c, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); s.position.set(-.15, roof + .15, k ? .33 : -.33); s.visible = false; g.add(s); return s; }); g.visible = false; this.scene.add(g); return g;
  }
  // any car as a police car, for chor police: a bar of lights on the roof and the word on the doors. It comes off again
  badge(g) {
    if (!g || g.cop) return; this.bars(); g.cop = 1; const S = g.S || CARS[CAR], b = new Mold(), C = new THREE.Group(), v = new THREE.Vector3(), I = new THREE.Matrix4(); g.updateMatrixWorld(true); I.copy(g.matrixWorld).invert(); let roof = 0, door = 0; const X = -S.L * .04;
    g.body?.traverse(m => { const p = m.isMesh && m.geometry?.attributes.position; if (!p) return; for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld).applyMatrix4(I); if (Math.abs(v.x - X) < .35 && Math.abs(v.z) < .45) roof = Math.max(roof, v.y); if (Math.abs(v.x) < .9 && v.y > .5 && v.y < 1) door = Math.max(door, Math.abs(v.z)); } }); if (!(roof > .6 && roof < 4.5)) roof = S.H || 1.5; if (!(door > .3 && door < 1.6)) door = (S.W || 1.8) / 2; const w = Math.min(1.16, door * 1.3);
    b.box(.34, .06, w, '#23262a', X, roof + .04); b.box(.16, .13, .16, '#e9ecee', X, roof + .12); for (const [m, s] of [[this.red, -1], [this.blue, 1]]) { const q = new THREE.Mesh(new THREE.BoxGeometry(.27, .14, w * .4), m); q.position.set(X, roof + .13, s * w * .285); C.add(q); }
    this.word ||= canvas(1024, 176, (x, W, H) => { x.fillStyle = '#12328f'; x.fillRect(0, 0, W, H); x.fillStyle = '#f0c419'; x.fillRect(0, H - 22, W, 22); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, 'POLICE', W - 340, 120); x.fillText('POLICE', W / 2, H * .46); }); const y = Math.max(.62, roof * .47); for (const s of [-1, 1]) board(C, Math.min(2.1, S.L * .47), .36, 0, y, s * (door + .015), s > 0 ? 0 : Math.PI, this.word, .12); C.add(b.mesh(M.matte));
    this.dot ||= new THREE.CanvasTexture(canvas(64, 64, x => { const r = x.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); })); C.glow = ['#ff2030', '#3060ff'].map((c, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); s.position.set(X, roof + .16, (k ? 1 : -1) * w * .285); s.visible = false; C.add(s); return s; }); g.add(C); g.cop = C; (this.cops ||= new Set()).add(C);
  }
  strip(g) { const C = g?.cop; if (!C) return; g.cop = null; if (C === 1) return; this.cops.delete(C); g.remove(C); C.traverse(m => { if (m.isSprite) m.material.dispose(); else m.geometry?.dispose(); }); }
  strobe(t) { if (!this.cops?.size) return; const k = Math.floor(t * 7) % 4, h = t * 14 % 2 < 1, r = k === 0 || k === 1 && h, b = k === 2 || k === 3 && h, n = this.W.night > .5; this.red.emissiveIntensity = r ? 5 : .15; this.blue.emissiveIntensity = b ? 5 : .15; for (const C of this.cops) [r, b].forEach((q, j) => { C.glow[j].visible = q; C.glow[j].scale.setScalar(n ? 4.6 : 2.4); }); }
  build(p) {
    const G = this.G, o = G.at(p.i), S = new THREE.Group(), D = new Mold(), at = (u, l) => { const q = G.at(p.i + u), x = q.x + q.dy * l, y = q.y - q.dx * l; return { x: x - o.x, y: Math.abs(l) < q.hw + 1.1 ? q.z : Math.max(q.z - .5, Math.min(q.z + .3, G.height(x, y))), z: -(y - o.y), a: Math.atan2(q.dy, q.dx) }; }, l = this.side(o);
    for (const [u, dl, e] of [[-.75, .1, 1], [.5, -.35, 0]]) { const w = at(u, l + dl); man(D, w.x, w.y, w.z, w.a + (e ? Math.PI : 2.2), { c: '#8fb2d0', vest: '#c9df1c', cap: '#16264d', pose: e ? 'aim' : 'talk', turn: 0 }); if (e) { const c = Math.cos(w.a), s = Math.sin(w.a); D.add(new THREE.BoxGeometry(.3, .12, .09), '#17191c', w.x - c * .42 + s * .12, w.y + 1.38, w.z + s * .42 + c * .12, w.a); D.add(new THREE.BoxGeometry(.08, .2, .06), '#17191c', w.x - c * .33 + s * .12, w.y + 1.25, w.z + s * .33 + c * .12, w.a); } }
    for (const u of [-1.35, -1.1, .75]) { const w = at(u, l + .75); D.add(new THREE.ConeGeometry(.16, .6, 12), '#e8541c', w.x, w.y + .33, w.z).add(new THREE.CylinderGeometry(.1, .125, .13, 12), '#f3f0ea', w.x, w.y + .35, w.z).box(.38, .05, .38, '#2a2624', w.x, w.y + .03, w.z); }
    // the board that warns you
    { const q = G.at(p.i - 32), L = -(q.hw + 2), w = at(-32, L), z = Math.min(w.y, q.z) - .4, c = Math.cos(w.a), s = Math.sin(w.a); for (const e of [-.95, .95]) D.add(new THREE.CylinderGeometry(.055, .055, 3.6, 8), '#8d9396', w.x + s * e, z + 1.8, w.z + c * e);
      const lim = this.limit(p.i); board(S, 2.5, 1.5, w.x - c * .07, z + 3, w.z + s * .07, w.a - Math.PI / 2, canvas(750, 450, (x, W, H) => { x.fillStyle = '#12328f'; x.fillRect(0, 0, W, H); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(14, 14, W - 28, H - 28); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, 'POLICE', 400, 118); x.fillText('POLICE', 250, 120); fit(x, 'SPEED CHECK', 420, 84); x.fillText('SPEED CHECK', 250, 232); fit(x, '300 m ahead', 380, 62, 600); x.fillText('300 m ahead', 250, 336); x.beginPath(); x.arc(595, 225, 108, 0, 7); x.fill(); x.lineWidth = 26; x.strokeStyle = '#cf1f2b'; x.stroke(); x.fillStyle = '#16181b'; fit(x, String(lim), 150, 112); x.fillText(lim, 595, 233); }), .3); }
    S.add(D.mesh(M.matte)); return this.W.place(S, o.x, o.y);
  }
  put(i, lat, dir, turn = 0) { const g = this.c, W = this.W, o = this.G.at(i), x = o.x + o.dy * lat, y = o.y - o.dx * lat; this.px = x; this.py = y; g.position.set(x - W.ox, o.z + (this.dz?.(i) || 0), -(y - W.oy)); g.rotation.set(0, Math.atan2(o.dy, o.dx) + (dir < 0 ? Math.PI : 0) + turn * Math.PI, Math.atan(o.g) * dir * (1 - turn), 'YZX'); g.visible = true; }

  fine(over) { return over > 40 ? 5000 : over > 20 ? 2500 : 1000; }
  start(p, dir, why, sum, text) { const o = this.G.at(p.i); this.chase = { p, i: p.i, dir, v: 0, lat: this.side(o), why, sum, text, t: 0, still: 0, ph: 0, k: 0, turn: 0, lost: 0, back: 0 }; p.done = 1; }
  update(dt, run) {
    const P = this.P, G = this.G, on = this.cfg.pol && run && !this.off; this.t += dt; const jp = P.i >= G.main, v = Math.abs(P.v);
    if (run) { this.run += v * dt; if (this.run > 1000) { this.run -= 1000; this.money(5000); } } this.block(dt, run);
    for (const p of this.posts) { const d = jp ? 999 : Math.abs((p.i > 0 ? p.i : p.b) - P.i); if (this.cfg.pol && d < 125 && !p.o && p.i >= 0) { if (!p.i) { if (!G.secs.has(Math.floor(p.b / 5000)) || !G.secs.has(Math.floor((p.b + 420) / 5000)) || this.find(p) < 0) continue; } p.o = this.build(p); this.car(); } else if (p.o && (d > 165 || !this.cfg.pol)) { this.W.drop(p.o); p.o = null; if (this.chase?.p !== p) p.done = 0; } }
    const c = this.chase; if (c && (!this.cfg.pol || this.off)) return this.end(2);
    if (!this.c) return; if (!c && this.stay) { if (Math.abs(this.stay.i - P.i) > 22) this.stay = null; else { this.put(this.stay.i, this.stay.lat, this.stay.dir); this.flash(1); this.siren(0); this.hitCar(this.c); return; } }
    if (!c) { const p = this.posts.find(p => p.o); if (p && Math.abs(p.i - P.i) < 125) { this.put(p.i + .15, this.side(G.at(p.i)), 1); this.flash(1); this.hitCar(this.c); } else this.c.visible = false; this.siren(0); if (on && p) this.watch(p); return; }
    if (!run) { this.siren(0); return; } c.t += dt; if (jp) return this.away('You left the highway. ');
    const go = c.ph === 1, o1 = G.at(P.i), pd = Math.cos(P.h - Math.atan2(o1.dy, o1.dx)) < 0 ? -1 : 1; c.turn = Math.max(0, c.turn - dt * 1.1);
    // you turned round: so do they, and the next roadblock comes on that side
    c.back = go && pd !== c.dir && v > 3 ? c.back + dt : 0; if (c.back > 1.2) { c.back = 0; c.dir = pd; c.turn = 1; c.v *= .3; c.next = 0; if (this.n && Math.abs(this.n.i - P.i) > 25) this.open(); }
    const d = (P.i - c.i) * c.dir * 10, gap = 9.5, cv = Math.max(.0008, this.curve(c.i)), want = clamp(v + clamp((d - gap) * .5, -9, 17), 0, go ? 56 : 75), lim = go ? Math.max(9, Math.sqrt(8.4 / cv)) : Math.max(v + 4, Math.sqrt(7.5 / cv)); c.v += clamp(Math.min(want, lim) - c.v, -11 * dt, (c.turn > .1 ? 2 : 8.5) * dt); c.i = clamp(c.i + c.v * c.dir * dt / 10, 5, G.main - 6); if (d > 0 && (P.i - c.i) * c.dir < .78) { c.i = P.i - .78 * c.dir; c.v = Math.min(c.v, v); } // never into your boot
    const o = G.at(c.i), mw = o.f & 1, c0 = mw && P.lat > OPP / 2 ? OPP : 0, n = this.n; let L = clamp(P.lat, c0 - o.hw + .95, c0 + o.hw - .95); if (n?.o && n.dir === c.dir) { const u = (c.i - n.i) * c.dir * 10; if (u > -26 && u < n.gap + 12) L = n.c0 + c.dir * o.hw * (u < 9 ? .5 : -.5); } c.lat += clamp(L - c.lat, -3.2 * dt, 3.2 * dt) * Math.min(1, c.v / 4); this.put(c.i, c.lat, c.dir, c.turn); for (const w of this.c.wheels) w.w.rotation.z -= c.v * dt / w.h.position.y; this.flash(1); this.siren(c.out ? 0 : 1 / (1 + (Math.max(0, Math.abs(d) - 8) / 38) ** 2)); if (go) this.hitCar(this.c);
    const left = Math.ceil(ASK - c.t), b = document.getElementById('pol'); b.hidden = false; document.body.classList.add('chased'); let say;
    if (v < 1) say = 'Wait for the officer'; else if (!go) say = `${{ speed: 'Too fast', crash: 'Careless driving', want: 'We know your car' }[c.why]}! Stop the car. ${Math.max(0, left)} s`;
    else if (P.flat) say = 'Your tyres are gone. Stop the car'; else if (c.lost > .5) say = `They cannot see you. Keep going. ${Math.ceil(HIDE - c.lost)} s`; else { const a = n && !n.past ? (n.i - P.i) * n.dir * 10 : 0; say = c.t - c.f > 4 && a > 40 && n.dir === c.dir ? `Roadblock in ${a > 950 ? (a / 1000).toFixed(1) + ' km' : Math.max(50, Math.round(a / 50) * 50) + ' m'}. Fine ${rs(c.sum)}` : `You are running! Fine is now ${rs(c.sum)}`; }
    if (b.n !== say) { b.n = say; document.getElementById('polt').textContent = say; }
    if (v < 1 && (Math.abs(d) < 45 || go && n?.o && Math.abs(n.i - P.i) < 7)) { c.still += dt; if (c.still > 1.4) return this.ticket(); } else c.still = 0;
    if (!go) { if (left <= 0 || d > 260) this.flee(); return; }
    c.lost = d > 430 || d < -500 ? c.lost + dt : Math.max(0, c.lost - dt * 2); if (c.lost > HIDE) return this.away('You got away. ');
    if (!this.n && (c.next = (c.next || 0) - dt) < 0) { c.next = 4; this.lay(); }
  }
  // you did not stop: the fine doubles and a roadblock goes up ahead
  flee() { const c = this.chase; c.ph = 1; c.sum = Math.min(40000, c.sum * 2); c.next = 0; c.f = c.t; }
  away(t) { this.chase.ph = 1; this.end(); this.toast(t + 'But the police wrote down your number plate'); }

  /* ---- roadblock: two rows of barriers, one from each side, with a police car behind the first. From the second one on there are spikes ---- */
  lay() {
    const G = this.G, P = this.P, c = this.chase, D = c.dir, mw = G.at(P.i).f & 1; for (let a = c.k ? 165 : 135; a < 420; a++) { const i = Math.round(P.i + a * D); if (i < 40 || i > G.main - 50) return; let ok = Math.abs(i - G.jat) > 30 && !this.posts.some(p => p.i > 0 && Math.abs(p.i - i) < 45); for (let k = -7; k <= 7 && ok; k++) if (G.f[i + k] & 6 || (G.f[i + k] & 1) !== mw || G.sp[i + k] || this.near(i + k) || this.curve(i + k) > (mw ? .003 : a > 300 ? .016 : .009)) ok = 0; if (!ok) continue; this.n = { i, dir: D, k: c.k++, gap: mw ? 42 : 27, c0: mw && P.lat > OPP / 2 ? OPP : 0, bars: [], spike: c.k > 1 }; return; }
  }
  at(n, u, l) { const q = this.G.at(n.i + u / 10 * n.dir), L = n.c0 + l * n.dir; return { x: q.x + q.dy * L, y: q.y - q.dx * L, z: q.z, a: Math.atan2(q.dy, q.dx) + (n.dir < 0 ? Math.PI : 0), hw: q.hw }; }
  barrier() {
    if (this.bm) return this.bm.clone(); const m = new Mold(), A = '#d5202b', B = '#f3f2ee'; for (const z of [-.86, .86]) { for (const e of [-1, 1]) m.add(new THREE.BoxGeometry(.05, 1.15, .06), '#d9b21c', e * .17, .55, z, 0, 0); m.box(.55, .05, .08, '#24262a', 0, .03, z); m.box(.4, .05, .06, '#d9b21c', 0, 1.1, z); } for (const y of [.55, .95]) for (let k = 0; k < 6; k++) m.box(.05, .2, .335, k % 2 ? B : A, 0, y, -.8375 + k * .335);
    const g = new THREE.Group(), q = m.mesh(M.matte); q.userData.keep = true; q.receiveShadow = true; g.add(q); const t = canvas(256, 64, (x, w, h) => { x.fillStyle = '#12328f'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, 'POLICE', w - 40, 48); x.fillText('POLICE', w / 2, h / 2 + 3); }); for (const e of [-1, 1]) { const w = board(g, 1.1, .27, e * .04, .75, 0, e * Math.PI / 2, t, .25); w.userData.keep = true; w.userData.tex = null; } this.bm = g; return g.clone();
  }
  raise(n) {
    const G = this.G, o = G.at(n.i), S = new THREE.Group(), D = new Mold(), hw = o.hw, mw = o.f & 1, put = w => [w.x - o.x, w.z, -(w.y - o.y)]; n.x = o.x; n.y = o.y;
    const row = (u, l0, l1) => { const N = Math.ceil((l1 - l0) / 2), w = (l1 - l0) / N; for (let k = 0; k < N; k++) { const a = this.at(n, u, l0 + w * (k + .5)), g = this.barrier(); g.position.set(...put(a)); g.rotation.y = a.a + (hash(k, n.i) - .5) * .16; S.add(g); n.bars.push({ g, x: a.x, y: a.y, z: a.z, a: a.a, hit: 0 }); } }, e = mw ? hw * .1 : 0; row(0, -hw - .5, e); row(n.gap, -e, hw + .5);
    { const a = this.at(n, 7.5, -hw * (mw ? .5 : .66)); n.cx = a.x; n.cy = a.y; n.cz = a.z; n.ca = a.a + (mw ? 1.15 : .42); }
    if (n.spike) { const s = new Mold(), l0 = -hw - .6, l1 = -e; for (let l = l0; l < l1; l += .34) { const a = this.at(n, n.gap + .1, l), [x, y, z] = put(a); s.add(new THREE.BoxGeometry(.42, .05, .36), '#1b1c1f', x, y + .04, z, a.a); for (const q of [-.1, .1]) s.add(new THREE.ConeGeometry(.022, .13, 5), '#c9ced2', x + Math.cos(a.a) * q, y + .12, z - Math.sin(a.a) * q); } n.sp = s.mesh(M.matte); n.s0 = l0; n.s1 = l1; S.add(n.sp); }
    for (const [u, l, t] of [[3.4, -hw - .9, Math.PI], [n.gap + 2, hw + .9, Math.PI], [n.gap + 3, -hw - .9, Math.PI - .4]]) { const a = this.at(n, u, l), [x, y, z] = put(a); man(D, x, y - .05, z, a.a + t, { c: '#8fb2d0', vest: '#c9df1c', cap: '#16264d', work: 1 }); }
    for (let k = 0; k < 6; k++) { const a = this.at(n, -22 + k * 3.6, -hw + .3 + k * hw * .15), [x, y, z] = put(a); D.add(new THREE.ConeGeometry(.17, .62, 12), '#e8541c', x, y + .34, z).add(new THREE.CylinderGeometry(.105, .13, .13, 12), '#f3f0ea', x, y + .36, z).box(.4, .05, .4, '#2a2624', x, y + .03, z); }
    { const a = this.at(n, -120, -hw - 1.9), [x, y, z] = put(a), c = Math.cos(a.a), s = Math.sin(a.a); for (const q of [-.95, .95]) D.add(new THREE.CylinderGeometry(.055, .055, 3.6, 8), '#8d9396', x + s * q, y + 1.3, z + c * q); board(S, 2.5, 1.5, x - c * .07, y + 2.5, z + s * .07, a.a - Math.PI / 2, canvas(750, 450, (x, W, H) => { x.fillStyle = '#c21724'; x.fillRect(0, 0, W, H); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(14, 14, W - 28, H - 28); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, 'STOP', 600, 190); x.fillText('STOP', W / 2, 160); fit(x, 'POLICE ROADBLOCK', W - 90, 84); x.fillText('POLICE ROADBLOCK', W / 2, 335); }), .35); }
    S.add(D.mesh(M.matte)); n.o = this.W.place(S, o.x, o.y); this.car();
  }
  open() { const n = this.n; if (n?.o) this.W.drop(n.o); this.n = null; if (this.c2) this.c2.visible = false; }
  block(dt, run) {
    const n = this.n, P = this.P, W = this.W; if (!n) return; const jp = P.i >= this.G.main, d = jp ? 999 : (P.i - n.i) * n.dir; if (d > 8) n.past = 1; if (!n.o) { if (Math.abs(d) < 125 && this.G.secs.has(Math.floor(n.i / 5000))) this.raise(n); else if (!this.chase) return this.open(); else return; }
    if (Math.abs(d) > (n.past ? 45 : this.chase ? 420 : 130)) return this.open(); const c = this.c2; if (c) { c.visible = true; c.position.set(n.cx - W.ox, n.cz, -(n.cy - W.oy)); c.rotation.set(0, n.ca, 0); if (!this.chase) this.flash(1); this.hitCar(c, n.cx, n.cy); } if (!run) return;
    const K = this.K(), v = Math.abs(P.v); for (const b of n.bars) {
      if (b.hit) { if (b.v[2] || b.g.position.y > b.z + .02) { b.v[1] -= 9.8 * dt; b.g.position.x += b.v[0] * dt; b.g.position.z += b.v[2] * dt; b.g.position.y += b.v[1] * dt; b.g.rotation.x += b.w[0] * dt; b.g.rotation.z += b.w[1] * dt; if (b.g.position.y < b.z + .06) { b.g.position.y = b.z + .06; b.v[1] = Math.abs(b.v[1]) * .3; for (const q of [0, 2]) b.v[q] *= .55; b.w[0] *= .4; b.w[1] *= .4; if (Math.hypot(b.v[0], b.v[2]) < .5) { b.v = [0, 0, 0]; b.g.rotation.x = Math.PI / 2 * Math.sign(b.w[0] || 1); b.g.rotation.z = 0; b.g.position.y = b.z + .2; } } } continue; }
      const dx = P.x - b.x, dy = P.y - b.y; if (dx * dx + dy * dy > 30) continue; const C = Math.cos(b.a), s = Math.sin(b.a), u = dx * C + dy * s, w = -dx * s + dy * C, h = P.h - b.a, A = Math.abs(Math.cos(h)) * K.L / 2 + Math.abs(Math.sin(h)) * K.W / 2 + .12, B = Math.abs(Math.cos(h)) * K.W / 2 + Math.abs(Math.sin(h)) * K.L / 2 + .9; if (Math.abs(u) > A || Math.abs(w) > B) continue;
      if (v > 3.5) { const vx = Math.cos(P.h) * P.v, vy = Math.sin(P.h) * P.v, r = Math.random() - .5; b.hit = 1; b.v = [vx * 1.1 - vy * r * .5, 2.4 + v * .11, -(vy * 1.1 + vx * r * .5)]; b.w = [(Math.random() < .5 ? -1 : 1) * (3 + v * .2), r * 9]; this.bang(Math.min(9, 1.6 + v * .24), -dx, -dy, 0, 'You hit a roadblock'); P.v *= .86; } else { const m = Math.sign(u) * (A - Math.abs(u)); P.x += C * m; P.y += s * m; P.v *= -.1; }
    }
    if (n.sp?.visible) { const q = this.at(n, n.gap, 0), l = (P.lat - n.c0) * n.dir, u = (P.x - q.x) * Math.cos(q.a) + (P.y - q.y) * Math.sin(q.a), a = Math.abs(u) < K.L / 2 || n.u !== undefined && n.u * u < 0 && Math.abs(u) < 9; n.u = u; if (a && l + K.W / 2 > n.s0 && l - K.W / 2 < n.s1 - .1 && !P.flat) this.burst(); }
  }
  // other cars wait before a roadblock, and none appears inside it
  hold(t) { const n = this.n; if (!n || this.G.f[n.i] & 1 && t.dir !== n.dir) return false; const d = (n.i - t.i) * t.dir; return t.dir === n.dir ? d > 3.6 && d < 7 : d > n.gap / 10 + 2.5 && d < n.gap / 10 + 6; }
  shut(i) { return this.n && Math.abs(i - this.n.i) < 14; }

  // does the officer have a reason to stop you?
  watch(p) {
    const P = this.P, d = p.i - P.i, o = this.G.at(P.i), dir = Math.cos(P.h - Math.atan2(o.dy, o.dx)) < 0 ? -1 : 1, k = Math.abs(P.v) * 3.6, lim = this.limit(P.i); if (Math.abs(d) > 40) p.done = 0; if (Math.abs(d) > 16) { p.h0 = P.hits; return; } if (p.done || this.busy()) return; // a tap on the brakes just before the officer is not enough
    if (P.hits > p.h0) return this.start(p, dir, 'crash', 3000, 'You hit something in front of the police.'); if (this.want && d * dir < -.6 && Math.abs(d) < 7) return this.start(p, dir, 'want', this.want, 'You ran from the police before, and they were looking for your car.'); if (Math.abs(d) > 7) { p.top = 0; return; } p.top = Math.max(p.top || 0, k); if (d * dir < -.6 && p.top > lim + FREE) { const k = p.top, over = k - lim; this.start(p, dir, 'speed', this.fine(over), `You drove at ${Math.round(k)} km/h. The limit here is ${lim} km/h.`); }
  }
  // you can hit the parked police car, and that is never a good idea
  hitCar(g, x = this.px, y = this.py) { const P = this.P, a = g.rotation.y, dx = P.x - x, dy = P.y - y; if (dx * dx + dy * dy > 40) return; const c = Math.cos(a), s = Math.sin(a), u = dx * c + dy * s, w = -dx * s + dy * c, K = this.K(), A = (CARS[CAR].L + K.L) / 2 - .1, B = (1.8 + K.W) / 2 - .1; if (Math.abs(u) > A || Math.abs(w) > B) return; const v = Math.abs(P.v); if (A - Math.abs(u) < (B - Math.abs(w)) * 2) { const m = Math.sign(u) * (A - Math.abs(u)); P.x += c * m; P.y += s * m; P.v *= -.2; this.bang(v * .7, -dx, -dy, undefined, 'You hit a police car'); } else { const m = Math.sign(w) * (B - Math.abs(w)); P.x -= s * m; P.y += c * m; P.v *= .9; this.bang(v * .3, -dx, -dy, undefined, 'You hit a police car'); } }
  // at night the lights of the nearest police car colour the road and the walls, slowly from red to blue so that it never flickers. It borrows the lamp of the yards, so it costs nothing
  wash() {
    const l = this.W.yLamp; if (!l) return; if (this.W.night < .5 || l.intensity > 0) { if (l.cop) { l.cop = 0; l.color.set('#ffd9a0'); } return; } const P = this.P, W = this.W, x = P.x - W.ox, z = -(P.y - W.oy); let b = 70, g = null; const see = (c, on) => { if (!c || !on) return; this.v ||= new THREE.Vector3(); c.getWorldPosition(this.v); const d = Math.hypot(this.v.x - x, this.v.z - z); if (d < b) { b = d; g = c; } };
    see(this.c, this.c?.visible); see(this.c2, this.c2?.visible); for (const C of this.cops || []) see(C, 1); if (!g) return; const k = .5 + .5 * Math.sin(performance.now() * .0062), q = k * k * (3 - 2 * k); g.getWorldPosition(this.v); l.position.set(this.v.x, this.v.y + 2.6, this.v.z); l.color.setRGB(.25 + .75 * q, .06, .15 + .85 * (1 - q)); l.intensity = 24; l.cop = 1;
  }
  flash(on) { const k = on ? Math.floor(this.t * 7) % 4 : 9, n = this.W.night > .5; const r = k === 0 || k === 1 && this.t * 14 % 2 < 1, b = k === 2 || k === 3 && this.t * 14 % 2 < 1; this.red.emissiveIntensity = r ? 5 : .15; this.blue.emissiveIntensity = b ? 5 : .15; for (const g of [this.c, this.c2]) [r, b].forEach((q, j) => { g.glow[j].visible = q; g.glow[j].scale.setScalar(n ? 4.6 : 2.4); }); }
  ticket() {
    const c = this.chase, P = this.P, left = this.cash - c.sum; this.siren(0); document.getElementById('pol').hidden = true; c.out = 1;
    this.panel(c.ph ? 'You are caught' : { speed: 'Speeding fine', crash: 'Careless driving fine', want: 'The police know your car' }[c.why], `${c.text}${c.ph ? ' Then you ran from the police, so the fine is double.' : ''} ${this.cfg.pl ? `Number plate ${this.cfg.pl}, km` : 'Km'} ${(P.i / 100).toFixed(0)}. Fine: ${rs(c.sum)}. You have ${this.cash < 0 ? 'no money' : rs(this.cash)}.`, [[`Pay ${rs(c.sum)}`, () => { const f = P.flat; P.flat = 0; this.money(-c.sum, 1); this.end(1); this.toast(left < 0 ? `You now owe ${rs(left)}. Drive safely to earn money.` : f ? 'Fine paid. A mechanic changed your tyres.' : 'Fine paid. Drive safely.'); }]]);
  }
  // how: 1 = paid, 2 = let go, nothing = you slipped away and they remember you
  end(how) {
    const c = this.chase; this.chase = null; this.siren(0); const b = document.getElementById('pol'); b.hidden = true; b.n = null; document.body.classList.remove('chased'); if (this.c) { this.c.visible = false; this.flash(0); } if (c) { c.p.done = 1; const w = how ? 0 : c.ph ? c.sum : this.want; if (w !== this.want) this.store.set('want', this.want = w); } if (this.n) { this.n.past = 1; if (this.n.sp) this.n.sp.visible = false; } this.stay = how === 1 && c && Math.abs(c.i - this.P.i) < 20 ? { i: c.i, lat: c.lat, dir: c.dir } : null;
  }
  clear() { this.end(); this.open(); for (const p of this.posts) { if (p.o) this.W.drop(p.o); p.o = null; p.done = 0; } }
}
