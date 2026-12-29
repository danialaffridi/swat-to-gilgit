// Chor police: a chase for the players of one room. One or more are police, the others are chor (thieves).
// Nobody keeps the score for all: every player says only what he is himself, and all count the same way.
const LEN = 240, HEAD = 10, HOLD = 2, NEAR = 7.8, CATCH = 5000, FREE = 10000, TAG = /^[a-z0-9]{6}$/;
const $ = id => document.getElementById(id), clamp = (v, a, b) => v < a ? a : v > b ? b : v, rs = n => 'Rs ' + n.toLocaleString('en'), clock = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const tag = () => Array.from({ length: 6 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.random() * 32 | 0]).join('');
const list = a => Array.isArray(a) ? [...new Set(a.filter(t => typeof t === 'string' && TAG.test(t)))].slice(0, 12) : [];

export class Cops {
  // fr: the room, g: what the game lends us
  constructor(fr, g) { this.fr = fr; this.g = g; this.me = tag(); this.G = null; this.last = null; this.pick = ''; this.k = 0; this.t = 0; this.done = new Set(); $('cpg').onclick = () => this.G ? this.quit() : this.start(); }
  get all() { return [...this.fr.L.values()].filter(f => f.u); }
  // what goes out with my car: my own tag, what I am, and, from the one who started it, the game itself
  say(q) { q.u = this.me; const G = this.G; if (G) { q.g = [G.id, this.st, this.by || '']; if (G.boss) q.j = [G.id, Math.ceil((G.end - performance.now()) / 1000), G.i, G.pol, G.run]; } else if (this.last) q.g = this.last; }
  hear(f, q) {
    f.u = typeof q.u === 'string' && TAG.test(q.u) ? q.u : ''; const a = Array.isArray(q.g) && Number.isInteger(q.g[0]) && 'rpcx'.includes(q.g[1]) && String(q.g[1]).length === 1 ? { id: q.g[0], st: q.g[1], by: TAG.test(q.g[2]) ? q.g[2] : '' } : null, G = this.G;
    if (a && G && a.id === G.id && a.st !== f.gs?.st && G.run.includes(f.u) && f.gs?.id === a.id) { if (a.st === 'c') this.told(f, a.by); else if (a.st === 'x') this.g.toast(f.name + ' left the chase'); } f.gs = a;
    const j = q.j; if (Array.isArray(j) && Number.isInteger(j[0]) && j[0] > 0 && j[1] > 0 && j[1] <= LEN + HEAD && Number.isInteger(j[2])) this.join({ id: j[0], left: +j[1], i: clamp(j[2], 40, 54000), pol: list(j[3]), run: list(j[4]) }, f);
  }
  told(f, by) { const mine = by === this.me; if (mine) { this.g.police().money(CATCH); this.got = (this.got || 0) + 1; } this.g.toast(mine ? `You caught ${f.name}! ${rs(CATCH)}` : `${f.name} is caught`); this.g.ring([988, 1319]); }
  role(f) { const G = this.G; if (!G || !f.u) return ''; const s = f.gs?.id === G.id ? f.gs.st : ''; return s === 'x' ? '' : G.pol.includes(f.u) || s === 'c' ? 'p' : G.run.includes(f.u) ? 'r' : ''; }
  get mine() { return !this.G ? '' : this.st === 'c' ? 'p' : this.st === 'x' ? '' : this.st; }
  get hold() { const G = this.G; return !!G && (this.st === 'p' && G.end - performance.now() > LEN * 1000 || this.st === 'c' && performance.now() - this.ct < 4000); }
  // a jump on the map would spoil the chase
  get stuck() { return !!this.mine && !this.going; }

  start() {
    const T = [this.me, ...this.all.map(f => f.u)]; if (T.length < 2) return this.fr.say('Chor police needs two or more players. Share the room code with a friend.', true);
    const n = T.length < 6 ? 1 : T.length < 10 ? 2 : 3, P = T.includes(this.pick) ? [this.pick] : []; while (P.length < n) { const t = T[Math.random() * T.length | 0]; if (!P.includes(t)) P.push(t); }
    this.join({ id: 1 + Math.floor(Math.random() * 1e9), left: LEN + HEAD, i: this.g.spot(), pol: P, run: T.filter(t => !P.includes(t)), boss: true });
  }
  join(j, from) {
    const now = performance.now(), G = this.G; if (G?.id === j.id) { const e = now + j.left * 1000; if (!G.boss && Math.abs(e - G.end) > 1500) G.end = e; return; } if (this.done.has(j.id)) return;
    if (G && !(now - G.t0 < 4000 && j.id < G.id)) return; // two pressed start together: the lower number counts for both
    const mine = j.pol.includes(this.me) ? 'p' : j.run.includes(this.me) ? 'r' : ''; if (!mine || j.left < LEN - 30) { this.done.add(j.id); return void this.g.toast('The others are playing chor police. You can join the next one.'); }
    if (G) { this.done.add(G.id); this.end0(); } this.G = { id: j.id, i: j.i, pol: j.pol, run: j.run, boss: !!j.boss, t0: now, end: now + j.left * 1000 }; this.st = mine; this.by = ''; this.k = 0; this.got = 0; this.away = 0; this.bad = 0; this.was = '';
    const L = mine === 'p' ? j.pol : j.run, k = L.indexOf(this.me); this.going = 1; const p = this.g.police(); p.off = true; p.s0 = p.siren; p.siren = () => { }; document.body.classList.add('chase');
    if (from) this.g.toast(from.name + ' started chor police'); this.g.go(Math.round(mine === 'p' ? j.i - k * 2 : j.i + 14 + k * 2)).finally(() => { this.going = 0; this.fr.sent = ''; }); this.fr.send(); this.fr.dirty = 1;
  }
  quit() { this.st = 'x'; this.finish(''); this.fr.show(true); }
  // put away the lights, the siren and the bar at the top
  end0() { const p = this.g.police(); p.off = false; if (p.s0) { p.siren = p.s0; p.s0 = null; } p.siren(0); p.strip(this.g.car()); for (const f of this.fr.L.values()) p.strip(f.g); $('cps').hidden = true; document.body.classList.remove('chase'); }
  finish(win) {
    const G = this.G; if (!G) return; const was = this.mine, st = this.st, got = this.got; this.last = [G.id, st, this.by || '']; this.done.add(G.id); this.G = null; this.end0(); this.fr.sent = ''; this.fr.send(); this.fr.dirty = 1; if (!win) return;
    const free = [...(st === 'r' ? ['You'] : []), ...this.all.filter(f => G.run.includes(f.u) && f.gs?.id === G.id && f.gs.st === 'r').map(f => f.name)], me = win === 'r' ? st === 'r' : was === 'p'; if (win === 'r' && st === 'r') this.g.police().money(FREE); this.g.ring(me ? [784, 988, 1319] : [494, 392]);
    this.g.panel(win === 'r' ? 'The chor got away!' : 'The police win!', win === 'r' ? (win === 'r' && st === 'r' ? `You escaped and get ${rs(FREE)}. ` : '') + `Still free: ${free.join(', ')}.` : `Every chor is caught.${got ? ` You caught ${got} and got ${rs(got * CATCH)}.` : ''}`, [['Keep driving', () => { }], ['Play again', () => this.fr.open()]]);
  }

  tick(dt) {
    const G = this.G; if (!G) return; const now = performance.now(), left = (G.end - now) / 1000, D = this.g.P, mine = this.mine, pol = this.g.police(), F = this.all.map(f => [f, this.role(f)]), on = this.g.driving();
    // lights and siren
    this.t += dt; pol.strobe(this.t); if (mine === 'p') pol.badge(this.g.car()); let near = 1e9; for (const [f, r] of F) { if (f.g) r === 'p' ? pol.badge(f.g) : pol.strip(f.g); if (r === 'p' && f.on && f.T) near = Math.min(near, Math.hypot(f.T.x - D.x, f.T.y - D.y)); } pol.s0?.(!on || left > LEN ? 0 : mine === 'p' ? .3 : near < 700 ? 1 / (1 + (near / 45) ** 2) : 0);
    if (this.going) return; if (!on && !this.g.waiting()) { this.away += dt; if (this.away > 3) return this.quit(); } else this.away = 0;
    const run = F.filter(q => q[1] === 'r').map(q => q[0]), cop = F.filter(q => q[1] === 'p').map(q => q[0]), age = LEN + HEAD - left, free = run.length + (mine === 'r' ? 1 : 0);
    this.bad = age > 8 && (!free || !cop.length && mine !== 'p') ? this.bad + dt : 0; if (this.bad > 1) return this.finish(free ? 'r' : 'p'); if (left < -.3) return this.finish(free ? 'r' : 'p');
    // the chor himself says when he is caught: a police car stays close, or stands next to him when he has stopped
    let who = null, b = 1e9; for (const f of mine === 'r' ? cop : run) { if (!f.on || !f.T) continue; const d = Math.hypot((f.g ? f.x : f.T.x) - D.x, (f.g ? f.y : f.T.y) - D.y); if (d < b && Math.abs(f.T.z - D.z) < 6) { b = d; who = f; } }
    const close = who && left < LEN && (b < NEAR || b < 15 && Math.abs(mine === 'r' ? D.v : who.T.v) < 2.5); this.k = clamp(this.k + (close ? dt / HOLD : -dt / 2.5), 0, 1);
    if (mine === 'r' && this.k >= 1) { this.st = 'c'; this.by = who.u; this.ct = now; this.k = 0; this.fr.sent = ''; this.fr.send(); this.fr.dirty = 1; this.g.ring([392, 294]); this.g.toast(`${who.name} caught you!${free > 1 ? ' Now you are police too' : ''}`); }
    if (mine === 'p' && this.k >= 1) this.k = .98;
    // a police car that has fallen far back gets a little more power, so that a fast car alone does not win
    if (mine === 'p' && who && b > 150 && D.thr > .5 && D.v > 14 && D.on === 1 && D.v < this.g.K().vmax * 1.12) D.v += dt * 1.8;
    if ((this.hud = (this.hud || 0) - dt) > 0) return; this.hud = .15; const fw = this.g.dir(), far = who ? Math.abs(who.i - D.i) > 12 ? Math.abs(who.i - D.i) * 10 : b : 0, dist = far > 950 ? (far / 1000).toFixed(1) + ' km' : Math.max(10, Math.round(far / 10) * 10) + ' m', side = who && (who.i - D.i) * fw < 0 ? 'behind' : 'ahead', h = Math.ceil(left - LEN);
    const say = h > 0 ? mine === 'p' ? `Wait ${h}, then catch them` : `Run! The police start in ${h}` : this.hold ? 'You are caught. Now help the police' : !who ? 'Looking for the others' : mine === 'r' ? close ? 'They are catching you! Get away' : `${who.name} is ${dist} ${side}` : close ? `Stay close to ${who.name}` : `${who.name} is ${dist} ${side}`;
    $('cps').hidden = false; $('cps').className = mine === 'p' ? 'cop' : 'chor'; $('cpr').textContent = mine === 'p' ? 'POLICE' : 'CHOR'; $('cpt').textContent = say; $('cpc').textContent = clock(Math.min(left, LEN)); $('cpf').textContent = free + ' free'; $('cpk').style.transform = `scaleX(${this.k})`; $('cpm').style.visibility = this.k > .02 ? 'visible' : 'hidden';
  }
  // the part of the friends window that starts it
  show() {
    const T = [['', 'Anyone'], [this.me, 'You'], ...this.all.map(f => [f.u, f.name])]; if (!T.some(t => t[0] === this.pick)) this.pick = ''; $('cpg').textContent = this.G ? 'Leave the chase' : 'Start chor police'; $('cpw').hidden = !!this.G;
    $('cpw').replaceChildren(...T.map(([u, n]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', u === this.pick); b.onclick = () => { this.pick = u; this.show(); }; return b; }));
  }
}
