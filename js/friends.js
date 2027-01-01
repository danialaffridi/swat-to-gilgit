// Play with friends: a named room with a 4 digit code. Inside Claude it is a Claude room, on the game's own website it is a room from net.js. Everyone sends where their own car is about 12 times a second;
// each screen draws the others. Everything received comes from another person's page, so every value is checked before use.
import { Cops } from './cops.js';
import * as THREE from "three";
import { web } from './net.js';
import { cleanPlate } from './plate.js';
const $ = id => document.getElementById(id), num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
const clean = s => String(typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, 14) || 'Driver';
const words = s => String(typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
const wait = ms => new Promise(r => setTimeout(r, ms)), MAX = 12, WEB = !window.claude && /^http/.test(location.protocol) && !/claude/.test(location.hostname), TINT = ['#d81b60', '#0a8f9c', '#f0803c', '#4a9c3f', '#8a5cc0', '#2f6fd0'];

export class Friends {
  // g: the game's own parts and helpers, see game.js
  constructor(g) {
    this.g = g; this.r = null; this.code = ''; this.L = new Map(); this.t = 0; this.busy = 0; this.name = clean(g.store.get('name', ''));
    this.cops = new Cops(this, g);
    this.ns = (async () => { try { return await window.claude?.use?.('room') || null; } catch { return null; } })();
    const d = $('fr'); for (const e of ['keydown', 'keyup']) d.addEventListener(e, ev => { ev.stopPropagation(); if (e === 'keydown' && ev.key === 'Escape') this.close(); });
    $('frn').value = this.name === 'Driver' ? '' : this.name; $('frn').oninput = () => { this.name = clean($('frn').value); g.store.set('name', this.name); };
    $('frc').oninput = () => { $('frc').value = $('frc').value.replace(/\D/g, '').slice(0, 4); }; $('frf').onsubmit = e => { e.preventDefault(); this.enter($('frc').value); };
    if (WEB) { $('frw').textContent = 'Tell your friends this code, or send them the invite link. No account is needed. Players connect straight to each other, so share it only with people you know.'; $('fri').querySelector('.gb').append($('frcp')); $('frcp').hidden = false;
      $('frcp').onclick = async () => { const u = location.origin + location.pathname + '?room=' + this.code; try { await navigator.clipboard.writeText(u); this.say('Link copied. Send it to your friends.'); } catch { this.say(u); } };
      const c = new URLSearchParams(location.search).get('room'); if (/^\d{4}$/.test(c || '')) { history.replaceState(null, '', location.pathname); this.ask = c; } }
    { const box = $('room'), i = $('chi'); for (const e of ['keydown', 'keyup']) box.addEventListener(e, v => { v.stopPropagation(); if (v.key === 'Escape') i.blur(); }); $('chf').lastElementChild.onpointerdown = e => e.preventDefault(); i.onfocus = () => g.release(); // typing never drives the car
      $('chf').onsubmit = e => { e.preventDefault(); this.chat(i.value); i.value = ''; i.blur(); }; const shut = v => { box.classList.toggle('shut', v); $('rmh').setAttribute('aria-expanded', !v); }; $('rmh').onclick = () => { shut(!box.classList.contains('shut')); $('rmh').blur(); };
      i.placeholder = matchMedia('(pointer:coarse)').matches ? 'Message' : 'Press Enter to chat'; addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat && this.r && !box.hidden && $('fr').hidden && box.offsetParent !== undefined && box.offsetWidth && (document.activeElement === document.body || !document.activeElement)) { e.preventDefault(); i.focus(); } }); setInterval(() => this.side(), 500); }
    $('frm').onclick = () => this.create(); $('frx').onclick = () => this.close(); $('frl').onclick = () => this.leave(); $('frg').onclick = () => { const f = [...this.L.values()].filter(q => q.on).sort((a, b) => b.i - a.i)[0]; this.close(); f ? this.to(f) : g.start(); };
  }
  // the list at the side, and the messages under it
  side() {
    const box = $('room'), t = performance.now(), b = document.body.classList; b.toggle('inmenu', !$('menu').hidden); b.toggle('mapon', !$('map').hidden || !$('set').hidden || !$('pp').hidden || !$('fr').hidden); if (box.hidden === !!this.r) box.hidden = !this.r; if (!this.r) return; if (t - (this.st || 0) < 400 && !this.dirty) return; this.st = t; this.dirty = 0;
    const me = this.g.driving(), D = this.g.P, far = f => { if (!f.on) return this.cops.role(f) === 'c' ? 'watching' : 'in the menu'; if (!me) return 'at km ' + Math.round(f.i / 100); const d = f.i - D.i, k = Math.abs(d) / 100; return k < .06 ? 'near you' : (k < 1 ? Math.round(k * 100) * 10 + ' m' : k.toFixed(k < 10 ? 1 : 0) + ' km') + (d > 0 ? ' ahead' : ' behind'); };
    const C = this.cops, L = [[this.name, 'you', '#fff', C.mine], ...[...this.L.values()].map(f => [f.name || 'Driver', far(f), f.tint, C.role(f)])], sig = JSON.stringify(L); if (sig === this.ssig) return; this.ssig = sig;
    $('rmn').textContent = L.length === 1 ? '1 player' : L.length + ' players'; $('rmc').textContent = 'Room ' + this.code; $('rml').replaceChildren(...L.map(([n, s, c, k]) => { const li = document.createElement('li'), i = document.createElement('i'), b = document.createElement('b'), m = document.createElement('small'); i.style.setProperty('--t', c === '#fff' ? '#2b1833' : c); b.textContent = n; m.textContent = s; if (k) { const e = document.createElement('em'); e.textContent = k === 'p' ? 'police' : k === 'c' ? 'arrested' : 'chor'; e.className = k === 'p' ? 'cop' : 'chor'; m.prepend(e); } li.append(i, b, m); return li; }));
  }
  line(name, text, tint) { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = name; b.style.setProperty('--t', tint); p.append(b, text); $('cht').append(p); while ($('cht').children.length > 8) $('cht').firstChild.remove(); setTimeout(() => p.classList.add('old'), 14000); }
  chat(text) { const t = words(text); if (!t || !this.r) return; this.cn = (this.cn || 0) + 1; this.said = [...(this.said || []), [this.cn, t, performance.now()]].slice(-3); this.line('You', t, '#ffc2d8'); this.send(); }
  open() { $('fr').hidden = false; this.g.release(); this.show(); }
  close() { $('fr').hidden = true; }
  say(t, bad) { $('frs').textContent = t; $('frs').classList.toggle('bad', !!bad); }
  async join(code, make) {
    if (WEB) return this.wrap(await web.open(code, make));
    const ns = await Promise.race([this.ns, wait(20000)]); if (!ns) throw new Error('off');
    return this.wrap(await ns.join('g-' + code));
  }
  wrap(r) {
    let seen = () => { };
    const off = r.onPeers(c => { seen(c); if (this.r === r) this.got(c.peers); }, e => { if (this.r === r) this.lost(e?.code); });
    return { r, off, others: () => r.peers().filter(p => !p.sameTab && p.kind === 'viewer'), on: f => { seen = f; } };
  }
  fail(e) { const c = e?.code || e?.message; this.say(c === 'full' ? 'This room is full. A room has space for ' + MAX + ' players.' : c === 'none' ? 'Nobody is in this room. Check the code, and ask your friend to keep the game open.' : c === 'blocked' ? 'The room is there, but your internet or your friend\'s internet blocks the connection. Try another Wi-Fi or mobile data.' : c === 'off' || c === 'not_granted' || c === 'not_permitted' || c === 'revoked' ? 'The room could not open. The public link is only for playing alone. To play together, ask the owner to press Share and invite your email. Then open that email, sign in to Claude and accept.' : c === 'limit_reached' ? 'Too many rooms are open right now. Try again in a minute.' : 'Could not connect. Check your internet and try again.', true); }
  async run(f) { if (this.busy) return; this.busy = 1; this.lock(true); try { await f(); } catch (e) { this.fail(e); } this.busy = 0; this.lock(false); }
  lock(v) { for (const i of ['frm', 'frj', 'frc']) $(i).disabled = v; }
  create() { return this.run(async () => {
    this.say('Making a room…'); for (let k = 0; k < 5; k++) { const code = String(1000 + Math.floor(Math.random() * 9000)); let j; try { j = await this.join(code, true); } catch (e) { if (e.code === 'taken') continue; throw e; } if (!WEB) await wait(1500); if (j.others().length) { j.off(); await j.r.leave(); continue; } this.enterRoom(code, j); return; } throw new Error('limit_reached');
  }); }
  enter(code) { if (!/^\d{4}$/.test(code)) return this.say('Type the 4 digit code your friend gave you.', true); return this.run(async () => {
    this.say('Looking for room ' + code + '…'); const j = await this.join(code); for (let k = 0; k < 24 && !j.others().length; k++) await wait(250);
    if (!j.others().length) { j.off(); await j.r.leave(); return this.say('Nobody is in room ' + code + '. Check the code, and ask your friend to keep the game open.', true); } if (j.others().length >= MAX) { j.off(); await j.r.leave(); throw new Error('full'); } this.enterRoom(code, j);
  }); }
  enterRoom(code, j) { this.r = j.r; this.off = j.off; this.code = code; this.sent = ''; this.say(''); this.send(); this.got(j.r.peers()); this.show(); this.g.badge(true); this.dirty = 1; this.side(); }
  leave(quiet) { this.cops.finish(''); this.cops.last = null; const r = this.r; this.off?.(); this.r = null; this.off = null; this.code = ''; for (const f of this.L.values()) this.drop(f); this.L.clear(); if (r) r.leave().catch(() => { }); this.said = []; $('cht').replaceChildren(); this.side(); this.g.badge(false); this.show(); if (!quiet) this.say(''); }
  lost(c) { this.leave(true); this.g.toast('The room was closed'); this.fail({ code: c }); }
  drop(f) { if (f.g) { this.g.police().strip(f.g); this.g.scene.remove(f.g); this.g.scrap(f.g); f.g = null; } f.man?.free(); f.man = null; f.tag?.remove(); f.tag = null; }
  // take in what the others sent
  got(peers) {
    const live = new Set();
    for (const p of peers) {
      if (p.sameTab || p.kind !== 'viewer') continue; if (live.size >= MAX - 1) break; live.add(p.peer); let f = this.L.get(p.peer); if (!f) { f = { id: p.peer, tint: TINT[this.L.size % TINT.length], x: 0, y: 0, z: 0, h: 0, p: 0, r: 0, hn: 0 }; this.L.set(p.peer, f); f.fresh = 1; }
      if (f.src === p.presence) continue; f.src = p.presence; const q = p.presence || {}, had = f.name; f.name = clean(q.n); f.kind = this.g.ALL.includes(q.c) ? q.c : 'corolla'; f.pans = this.g.tidyPans(q.w); f.col = this.g.HEX.test(q.k) ? q.k : this.g.COLORS[num(q.k, 0, this.g.COLORS.length - 1) | 0]; f.parts = String(q.o || '').slice(0, 160); f.on = q.m === 1; f.i = num(q.i, 0, 1e5);
      const D = this.g.P; f.T = { x: num(q.x, -1e7, 1e7), y: num(q.y, -1e7, 1e7), z: num(q.z, -500, 9000), h: num(q.h, -1e4, 1e4), p: num(q.p, -1, 1), r: num(q.r, -1, 1), v: num(q.v, -30, 120), s: num(q.s, -.7, .7), sl: num(q.l, -1.5, 1.5), at: performance.now() };
      { const w = Array.isArray(q.a) ? q.a : null; f.W = w ? { x: num(w[0], -1e7, 1e7), y: num(w[1], -1e7, 1e7), z: num(w[2], -500, 9000), h: num(w[3], -1e4, 1e4), v: num(w[4], 0, 7), c: String(w[5] || '').slice(0, 20) } : null; } const hk = q.b === 1; f.sig = num(q.u, 0, 3) | 0; if (hk && !f.hk && f.g && Math.hypot(f.x - D.x, f.y - D.y) < 250) this.g.toot(f); f.hk = hk;
      const d = num(q.d, 0, 100); if (f.d > 1 && d < 1) this.drop(f); f.d = d; const H = Array.isArray(q.w) ? q.w : null; if (H && num(H[0], 0, 1e9) !== f.hn) { f.hn = num(H[0], 0, 1e9); if (f.g && d > 0) this.g.dent(f.g, num(H[1], -6, 6), num(H[2], 0, 3), num(H[3], -2, 2), num(H[4], .02, 1, .1)); }
      { const p = cleanPlate(typeof q.t === 'string' ? q.t.slice(0, 40) : ''); if (p !== f.plt) { f.plt = p; if (f.g) this.g.plate(f.g, p); } } if (f.fresh && q.n !== undefined && this.r) { f.fresh = 0; this.g.toast(f.name + ' is in the room'); } if (had !== f.name) this.dirty = 1;
      this.cops.hear(f, q);
      if (Array.isArray(q.y)) for (const m of q.y.slice(0, 3)) { if (!Array.isArray(m)) continue; const n = num(m[0], 0, 1e9), t = words(m[1]); if (n <= (f.cn || 0) || !t) continue; f.cn = n; f.msg = t; f.mt = performance.now(); this.line(f.name, t, f.tint); this.g.ping?.(); }
    }
    for (const [k, f] of this.L) if (!live.has(k)) { this.drop(f); this.L.delete(k); this.g.toast(f.name + ' left the room'); }
    if (!$('fr').hidden) this.show(); $('frb').textContent = $('dotn').textContent = this.L.size + 1; $('dotn').hidden = $('frh').hidden;
  }
  send() {
    if (!this.r) return; const D = this.g.P, m = this.g.driving() && !this.cops.see ? 1 : 0, r = v => Math.round(v * 100) / 100, q = { n: this.name, t: this.g.cfg.pl || '', c: this.g.cfg.veh, k: this.g.colOf(this.g.cfg.veh) || 0, w: this.g.pansOf(this.g.cfg.veh), o: this.g.parts(), m, i: Math.round(D.i), x: r(D.x), y: r(D.y), z: r(D.z), h: Math.round(D.h * 1000) / 1000, p: r(D.pitch), r: r(D.roll), v: r(D.v), s: r(D.st), b: this.g.honk() ? 1 : 0, u: this.g.sig(), d: Math.round(D.dmg), w: D.last || null }; q.l = Math.abs(D.slip) > .08 ? r(D.slip) : 0; q.a = 0; { const y = (this.said || []).filter(m => performance.now() - m[2] < 15000).map(m => [m[0], m[1]]); if (y.length) q.y = y; } { const w = this.g.stroll(); if (w) q.a = [r(w[0]), r(w[1]), r(w[2]), r(w[3]), r(w[4]), w[5]]; } this.cops.say(q); const s = JSON.stringify(q);
    if (s === this.sent) return; this.sent = s; this.r.presence(q).catch(() => { });
  }
  // draw the others, and bump into them
  tick(dt) {
    if (!this.r) return; this.cops.tick(dt); const t = performance.now(); if (t - this.t > 80) { this.t = t; this.send(); } const { P: D, W, scene } = this.g, cam = this.g.cam();
    for (const f of this.L.values()) {
      const T = f.T, near = T && f.on && Math.hypot(T.x - D.x, T.y - D.y) < 1500; if (!near) { if (f.g) this.drop(f); continue; }
      const key = f.kind + f.col + (f.parts || '') + JSON.stringify(f.pans || {}); if (f.g && f.key !== key) this.drop(f);
      if (!f.g) { if (f.kind !== 'truck' && !this.g.loaded(f.kind, true)) { if (!f.ld) { f.ld = 1; this.g.load(f.kind, true).then(() => { f.ld = 0; }, () => setTimeout(() => { f.ld = 0; }, 5000)); } continue; } f.g = this.g.make(f.kind, f.col); this.g.dress(f.g, f.parts); this.g.panelPaint(f.g, f.pans || {}, false); f.key = key; scene.add(f.g); this.g.plate(f.g, f.plt); f.x = T.x; f.y = T.y; f.z = T.z; f.h = T.h; f.tag = document.createElement('p'); f.tag.className = 'ftag'; f.tag.style.setProperty('--t', f.tint); $('tags').append(f.tag); f.txt = ''; }
      const age = Math.min(.5, (t - T.at) / 1000), tx = T.x + Math.cos(T.h) * T.v * age, ty = T.y + Math.sin(T.h) * T.v * age, tz = T.z + Math.sin(T.p) * T.v * age, k = 1 - Math.exp(-dt * 12), c = Math.cos(f.h), s = Math.sin(f.h);
      if (Math.hypot(tx - f.x, ty - f.y) > 30) { f.x = tx; f.y = ty; f.z = tz; f.h = T.h; } else { f.x += Math.cos(T.h) * T.v * dt; f.y += Math.sin(T.h) * T.v * dt; f.x += (tx - f.x) * k; f.y += (ty - f.y) * k; f.z += (tz - f.z) * k; } let e = T.h - f.h; e -= Math.round(e / 6.2832) * 6.2832; f.h += e * k; f.p += (T.p - f.p) * k; f.r += (T.r - f.r) * k;
      f.g.position.set(f.x - W.ox, f.z + (f.g.ride || 0), -(f.y - W.oy)); f.g.rotation.set(f.r, f.h, f.p, 'YZX'); this.g.blink(f.g, f.sig || 0); for (const w of f.g.wheels) { w.w.rotation.z -= T.v * dt / (w.r || w.h.position.y); if (w.front) w.h.rotation.y = T.s; }
      this.stroll(f, dt); const S = f.g.S || this.g.spec(f.kind), dist = Math.hypot(f.x - D.x, f.y - D.y); this.v ||= new THREE.Vector3(); const v = (f.W ? this.v.set(f.wx - W.ox, f.wz + 2.05, -(f.wy - W.oy)) : this.v.set(f.x - W.ox, f.z + S.H + .7, -(f.y - W.oy))).project(cam), vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && this.g.driving(); f.tag.hidden = !vis;
      if (vis) { f.tag.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-100%)`; const ro = this.cops.role(f), nm = f.name + (ro === 'p' ? ', police' : ro === 'c' ? ', arrested' : ro ? ', chor' : ''), x = dist > 40 ? nm + ' · ' + Math.round(dist / 10) * 10 + ' m' : nm; const say = f.msg && t - f.mt < 7000 ? f.msg : ''; f.tag.classList.toggle('hp', ro === 'r'); if (ro === 'r') f.tag.style.setProperty('--d', Math.min(100, f.d || 0) + '%'); if (x + say !== f.txt) { f.txt = x + say; f.tag.textContent = x; if (say) { const e = document.createElement('em'); e.textContent = say; f.tag.append(e); } } }
      if (dist < 14 && Math.abs(f.z - D.z) < 3 && this.g.driving() && !this.cops.see && this.cops.mine !== 'c' && this.cops.role(f) !== 'c') {
        const K = this.g.K(), dx = D.x - f.x, dy = D.y - f.y, u = dx * c + dy * s, w = -dx * s + dy * c, Lm = (S.L + K.L) / 2 - .1, Wm = (S.W + K.W) / 2 - .08;
        if (Math.abs(u) < Lm && Math.abs(w) < Wm) { const rel = Math.hypot(Math.cos(D.h) * D.v - Math.cos(f.h) * T.v, Math.sin(D.h) * D.v - Math.sin(f.h) * T.v), sg = Math.sign(u) || 1, sw = Math.sign(w) || 1; if (Lm - Math.abs(u) < (Wm - Math.abs(w)) * 2.5) { const m = (Lm - Math.abs(u)) * .6; D.x += c * sg * m; D.y += s * sg * m; const own = Math.cos(D.h - f.h); D.v += (T.v * own - D.v) * .55; } else { const m = (Wm - Math.abs(w)) * .6; D.x -= s * sw * m; D.y += c * sw * m; D.v *= .96; } if (!this.cops.touch(f, rel, dt) && rel > 1.5) this.g.bang(rel * .8, f.x - D.x + c * u, f.y - D.y + s * u); }
      }
    }
  }
  // a friend who got out of the car
  stroll(f, dt) {
    const w = f.W, W = this.g.W; if (!w) { f.man?.free(); f.man = null; return; } if (f.man && f.mc !== w.c) { f.man.free(); f.man = null; } if (!f.man) { f.mc = w.c; f.man = new this.g.Body(this.g.meRead(w.c)); f.man.into(this.g.scene); f.wx = w.x; f.wy = w.y; f.wz = w.z; f.wh = w.h; }
    f.wx += Math.cos(w.h) * w.v * dt; f.wy += Math.sin(w.h) * w.v * dt; const k = 1 - Math.exp(-dt * 8), e = w.h - f.wh; f.wx += (w.x - f.wx) * k; f.wy += (w.y - f.wy) * k; f.wz += (w.z - f.wz) * k; f.wh += (e - Math.round(e / 6.28319) * 6.28319) * k; f.man.move(dt, w.v, f.wx - W.ox, -(f.wy - W.oy), f.wz, f.wh);
  }
  to(f) { const i = f.i || 0; this.g.goto(Math.round(i > 12 ? i - 2 - this.L.size : i + 3)); }
  show() {
    const inn = !!this.r; $('fro').hidden = inn; $('fri').hidden = !inn; if (!inn) return; { const k = [...this.L.values()].map(f => f.u + f.name + f.tm).join() + !!this.cops.G; if (k !== this.csig) { this.csig = k; this.cops.show(); } } $('frk').textContent = this.code; $('frct').textContent = 'Room code, ' + (this.L.size + 1) + ' of ' + MAX + ' players'; const row = (name, sub, tint, f) => { const li = document.createElement('li'), b = document.createElement('b'), sm = document.createElement('small'); b.textContent = name; sm.textContent = sub; li.append(b, sm); if (f) { const g = document.createElement('button'); g.className = 'btn alt'; g.textContent = 'Go there'; g.onclick = () => { this.close(); this.to(f); }; li.append(g); } return li; };
    const F = [...this.L.values()], sig = this.name + F.map(f => f.name + f.kind + f.on + Math.round((f.i || 0) / 10)).join(); if (sig === this.sig && $('frp').children.length) return; this.sig = sig; const nm = k => this.g.spec(k)?.n || k;
    $('frp').replaceChildren(row(this.name + ' (you)', nm(this.g.cfg.veh), '#fff'), ...F.map(f => row(f.name, nm(f.kind) + (f.on ? ', at ' + (f.i / 100).toFixed(1) + ' km' : ', in the menu'), f.tint, f.on ? f : null))); $('frw').hidden = F.length > 0 && !WEB; $('frg').textContent = F.some(f => f.on) ? 'Drive with friends' : 'Start driving';
  }
}
