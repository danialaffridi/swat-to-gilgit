// Chor police: a chase for the players of one room, up to 5 police and up to 5 chor (thieves).
// Police hit the car of a chor. At 100 percent damage it stops for good, and a police player gets out and walks to it to catch the chor, who then watches the others.
// Nobody keeps the score for all: every player says only what he is himself, and all count the same way.
const LEN = 240, HEAD = 10, SIDE = 5, REACH = 1.7, CATCH = 5000, FREE = 10000, TAG = /^[a-z0-9]{6}$/;
const $ = id => document.getElementById(id), clamp = (v, a, b) => v < a ? a : v > b ? b : v, rs = n => 'Rs ' + n.toLocaleString('en'), clock = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const tag = () => Array.from({ length: 6 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.random() * 32 | 0]).join('');
const list = a => Array.isArray(a) ? [...new Set(a.filter(t => typeof t === 'string' && TAG.test(t)))].slice(0, 12) : [];

export class Cops {
  // fr: the room, g: what the game lends us
  constructor(fr, g) { this.fr = fr; this.g = g; this.me = tag(); this.G = null; this.last = null; this.team = ''; this.wail = true; this.see = null; $('sirb').onclick = () => { this.toot(); $('sirb').blur(); }; addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && this.mine === 'p' && document.activeElement === document.body) this.toot(); }); this.t = 0; this.rn = 0; this.rm = []; $('cpjp').onclick = () => this.side('p'); $('cpjr').onclick = () => this.side('r'); $('cpn').onclick = () => this.next(1); addEventListener('keydown', e => { if (this.see && !e.repeat && document.activeElement === document.body) { if (/^(ArrowRight|KeyD)$/.test(e.code)) this.next(1); else if (/^(ArrowLeft|KeyA)$/.test(e.code)) this.next(-1); } }); this.done = new Set(); $('cpg').onclick = () => this.G ? this.quit() : this.start(); }
  get all() { return [...this.fr.L.values()].filter(f => f.u); }
  // what goes out with my car: my own tag, what I am, and, from the one who started it, the game itself
  say(q) { q.u = this.me; q.tm = this.team; q.si = this.mine === 'p' && this.wail ? 1 : 0; q.rm = this.G && this.rm.length ? [this.G.id, ...this.rm] : 0; const G = this.G; if (G) { q.g = [G.id, this.st, this.by || '']; if (G.boss) q.j = [G.id, Math.ceil((G.end - performance.now()) / 1000), G.i, G.pol, G.run]; } else if (this.last) q.g = this.last; }
  hear(f, q) {
    f.u = typeof q.u === 'string' && TAG.test(q.u) ? q.u : ''; f.si = q.si !== 0; f.tm = q.tm === 'p' || q.tm === 'r' ? q.tm : ''; const a = Array.isArray(q.g) && Number.isInteger(q.g[0]) && 'rpcx'.includes(q.g[1]) && String(q.g[1]).length === 1 ? { id: q.g[0], st: q.g[1], by: TAG.test(q.g[2]) ? q.g[2] : '' } : null, G = this.G;
    if (a && G && a.id === G.id && a.st !== f.gs?.st && G.run.includes(f.u) && f.gs?.id === a.id) { if (a.st === 'c') this.told(f, a.by); else if (a.st === 'x') this.g.toast(f.name + ' left the chase'); } f.gs = a;
    if (G && Array.isArray(q.rm) && q.rm[0] === G.id) for (const r of q.rm.slice(1, 4)) if (Array.isArray(r) && r[0] > (f.rid === G.id ? f.rn : 0) && r[0] < 1e6) { f.rid = G.id; f.rn = r[0]; if (r[1] === this.me && this.role(f) === 'p') this.struck(f, clamp(+r[2] || 0, 0, 30)); }
    const j = q.j; if (Array.isArray(j) && Number.isInteger(j[0]) && j[0] > 0 && j[1] > 0 && j[1] <= LEN + HEAD && Number.isInteger(j[2])) this.join({ id: j[0], left: +j[1], i: clamp(j[2], 40, 54000), pol: list(j[3]), run: list(j[4]) }, f);
  }
  told(f, by) { const mine = by === this.me; if (mine) { this.g.police().money(CATCH); this.got = (this.got || 0) + 1; } this.g.toast(mine ? `You arrested ${f.name}! ${rs(CATCH)}` : `${f.name} is arrested`); this.g.ring([988, 1319]); }
  // p police, r free chor, c caught chor, nothing for everybody else
  role(f) { const G = this.G; if (!G || !f.u) return ''; const s = f.gs?.id === G.id ? f.gs.st : ''; return s === 'x' ? '' : G.pol.includes(f.u) ? 'p' : G.run.includes(f.u) ? s === 'c' ? 'c' : 'r' : ''; }
  get mine() { return !this.G || this.st === 'x' ? '' : this.st; }
  get hold() { const G = this.G; return !!G && (this.st === 'p' && G.end - performance.now() > LEN * 1000 || this.st === 'c'); }
  // a jump on the map would spoil the chase
  get stuck() { return !!this.mine && !this.going; }
  get live() { const G = this.G; return !!G && !this.going && G.end - performance.now() < LEN * 1000; }

  // my own car is finished and stands still
  get broke() { return this.mine === 'r' && this.live && this.g.P.dmg >= 99.5; }
  down(f) { return this.role(f) === 'r' && f.d >= 100 && f.on && !!f.T; }
  // a broken car near enough to get out for
  get target() { if (this.mine !== 'p' || !this.live) return null; const D = this.g.P; let r = null, b = 45; for (const f of this.all) if (this.down(f)) { const d = Math.hypot(f.T.x - D.x, f.T.y - D.y); if (d < b) { b = d; r = f; } } return r; }
  // how far somebody on foot is from the side of a car
  gap(w, c, h, K) { const x = w.x - c.x, y = w.y - c.y, a = Math.cos(h), b = Math.sin(h); return Math.abs((w.z ?? 0) - (c.z ?? 0)) > 4 ? 99 : Math.hypot(Math.max(0, Math.abs(x * a + y * b) - K.L / 2), Math.max(0, Math.abs(-x * b + y * a) - K.W / 2)); }

  // two cars touch, seen from my screen. Every screen is a little late, so the hit counts when either of the two saw it
  touch(f, rel, dt) {
    const a = this.mine, b = this.role(f); if (!this.live || !(a === 'r' && b === 'p' || a === 'p' && b === 'r')) return false; const now = performance.now(); f.rub = now - (f.rubT || 0) < 300 ? f.rub + dt : 0; f.rubT = now; let p = rel > 1.2 ? rel : 0; if (!p && f.rub > .9) { f.rub = 0; p = 1.2; } if (!p) return a === 'r';
    if (a === 'r') { this.struck(f, p); return true; } if (now - (f.ht || 0) > 800) { f.ht = now; this.rm = [...this.rm, [++this.rn, f.u, Math.round(p * 10) / 10]].slice(-3); this.fr.sent = ''; this.fr.send(); } return false;
  }
  struck(f, p) {
    const now = performance.now(); if (this.mine !== 'r' || !this.live || this.broke || now - (f.hit || 0) < 800) return; f.hit = now; this.by0 = f.u; this.byT = now; const D = this.g.P, d = D.dmg, x = f.g ? f.x : f.T?.x ?? D.x, y = f.g ? f.y : f.T?.y ?? D.y;
    this.g.bang(Math.max(2, p * .9), x - D.x, y - D.y, true); this.g.harm(Math.min(100, d + clamp(3 + p * 1.7, 4, 40)) - D.dmg);
  }
  // off the road into the river or down the mountain: nobody dies in this game, but it costs a chor
  fell() { if (this.mine === 'r' && this.live) this.g.harm(20); }
  // the siren of my own police car, on or off
  toot() { if (this.mine !== 'p') return; this.wail = !this.wail; $('sirb').setAttribute('aria-pressed', this.wail); this.g.toast(this.wail ? 'Siren on' : 'Siren off'); this.fr.sent = ''; }
  next(k) { const F = this.all.filter(f => this.role(f) === 'r' && f.on && f.T), P = F.length ? F : this.all.filter(f => this.role(f) === 'p' && f.on && f.T); if (!P.length) return; const i = P.indexOf(this.see); this.see = P[i < 0 ? 0 : (i + k + P.length) % P.length]; this.g.watch(this.see); this.hud = 0; }

  // who wants to be what: everybody chooses for himself, the rest is dealt out at the start
  side(t) { this.team = this.team === t ? '' : t; this.fr.sent = ''; this.fr.send(); this.show(); }
  teams() { const T = [{ u: this.me, name: 'You', tm: this.team }, ...this.all.map(f => ({ u: f.u, name: f.name, tm: f.tm }))].sort((a, b) => a.u < b.u ? -1 : 1), P = T.filter(t => t.tm === 'p').slice(0, SIDE), R = T.filter(t => t.tm === 'r').slice(0, SIDE); return { P, R, F: T.filter(t => !P.includes(t) && !R.includes(t)) }; }
  start() {
    const { P, R, F } = this.teams(), n = P.length + R.length + F.length; if (n < 2) return this.fr.say('Chor police needs two or more players. Share the room code with a friend.', true); const want = clamp(Math.floor(n / 2), 1, SIDE);
    for (const f of F.sort(() => Math.random() - .5)) { if (P.length < want && (P.length < R.length || R.length >= Math.min(SIDE, n - want))) P.push(f); else if (R.length < SIDE) R.push(f); else if (P.length < SIDE) P.push(f); }
    if (!P.length || !R.length) return this.fr.say(P.length ? 'Everybody is police. One player must join the chor.' : 'Everybody is chor. One player must join the police.', true); this.fr.say('');
    this.join({ id: 1 + Math.floor(Math.random() * 1e9), left: LEN + HEAD, i: this.g.spot(), pol: P.map(t => t.u), run: R.map(t => t.u), boss: true });
  }
  join(j, from) {
    const now = performance.now(), G = this.G; if (G?.id === j.id) { const e = now + j.left * 1000; if (!G.boss && Math.abs(e - G.end) > 1500) G.end = e; return; } if (this.done.has(j.id)) return;
    if (G && !(now - G.t0 < 4000 && j.id < G.id)) return; // two pressed start together: the lower number counts for both
    const mine = j.pol.includes(this.me) ? 'p' : j.run.includes(this.me) ? 'r' : ''; if (!mine || j.left < LEN - 30) { this.done.add(j.id); return void this.g.toast('The others are playing chor police. You can play in the next one.'); }
    if (G) { this.done.add(G.id); this.end0(); } this.G = { id: j.id, i: j.i, pol: j.pol, run: j.run, boss: !!j.boss, t0: now, end: now + j.left * 1000 }; this.st = mine; this.by = ''; this.by0 = ''; this.rn = 0; this.rm = []; this.weak = this.told0 = this.k = 0; this.got = 0; this.away = 0; this.bad = 0; this.was = '';
    const L = mine === 'p' ? j.pol : j.run, k = L.indexOf(this.me); this.going = 1; const p = this.g.police(); p.off = true; p.s0 = p.siren; p.siren = () => { }; document.body.classList.add('chase'); document.body.classList.toggle('cop', mine === 'p'); this.wail = true; $('sirb').setAttribute('aria-pressed', true);
    if (from) this.g.toast(from.name + ' started chor police'); this.g.go(Math.round(mine === 'p' ? j.i - k * 2 : j.i + 14 + k * 2)).finally(() => { this.going = 0; this.fr.sent = ''; }); this.fr.send(); this.fr.dirty = 1;
  }
  quit() { this.st = 'x'; this.finish(''); this.fr.show(true); }
  // put away the lights, the siren and the bar at the top
  end0() { const p = this.g.police(); p.off = false; if (p.s0) { p.siren = p.s0; p.s0 = null; } p.siren(0); p.strip(this.g.car()); for (const f of this.fr.L.values()) p.strip(f.g); $('cps').hidden = $('cpd').hidden = true; this.dsig = ''; document.body.classList.remove('chase', 'arrest', 'cop'); if (this.st === 'c' || this.see) { this.see = null; this.g.back(); } }
  finish(win) {
    const G = this.G; if (!G) return; const was = this.mine, st = this.st, got = this.got; this.last = [G.id, st, this.by || '']; this.done.add(G.id); this.G = null; this.end0(); this.fr.sent = ''; this.fr.send(); this.fr.dirty = 1; if (!win) return;
    const free = [...(st === 'r' ? ['You'] : []), ...this.all.filter(f => G.run.includes(f.u) && f.gs?.id === G.id && f.gs.st === 'r').map(f => f.name)], me = win === 'r' ? was !== 'p' : was === 'p'; if (win === 'r' && st === 'r') this.g.police().money(FREE); this.g.ring(me ? [784, 988, 1319] : [494, 392]);
    this.g.panel(win === 'r' ? 'The chor got away!' : 'The police win!', win === 'r' ? (win === 'r' && st === 'r' ? `You escaped and get ${rs(FREE)}. ` : '') + `Still free: ${free.join(', ')}.` : `Every chor is caught.${got ? ` You caught ${got} and got ${rs(got * CATCH)}.` : ''}`, [['Keep driving', () => { }], ['Play again', () => this.fr.open()]]);
  }

  tick(dt) {
    const G = this.G; if (!G) return; const now = performance.now(), left = (G.end - now) / 1000, D = this.g.P, mine = this.mine, pol = this.g.police(), F = this.all.map(f => [f, this.role(f)]), on = this.g.driving();
    // lights and siren
    this.t += dt; pol.strobe(this.t); if (mine === 'p') pol.badge(this.g.car()); let near = 1e9; for (const [f, r] of F) { if (f.g) r === 'p' ? pol.badge(f.g) : pol.strip(f.g); if (r === 'p' && f.on && f.T && f.si) near = Math.min(near, Math.hypot(f.T.x - D.x, f.T.y - D.y)); }
    { const far = near < 900 ? 1 / (1 + (near / 75) ** 2) : 0, own = mine === 'p' && this.wail ? this.g.stroll() ? .3 : .55 : 0, d = (this.nr ?? near) - near; this.nr = near; const s = Math.abs(d) < 8 && dt > 0 ? clamp(d / dt / 340, -.12, .12) : 0; this.dop = (this.dop || 0) + (s - (this.dop || 0)) * Math.min(1, dt * 4); pol.s0?.(!on ? 0 : Math.max(own, far), own >= far ? 1 : 1 + this.dop); }
    if (this.going) return; if (!on && !this.g.waiting()) { this.away += dt; if (this.away > 3) return this.quit(); } else this.away = 0;
    const run = F.filter(q => q[1] === 'r').map(q => q[0]), cop = F.filter(q => q[1] === 'p').map(q => q[0]), age = LEN + HEAD - left, free = run.length + (mine === 'r' ? 1 : 0);
    this.bad = age > 8 && (!free || !cop.length && mine !== 'p') ? this.bad + dt : 0; if (this.bad > 1) return this.finish(free ? 'r' : 'p'); if (left < -.3) return this.finish(free ? 'r' : 'p');
    let who = null, b = 1e9; for (const f of mine === 'r' ? cop : run) { if (!f.on || !f.T) continue; const d = Math.hypot((f.g ? f.x : f.T.x) - D.x, (f.g ? f.y : f.T.y) - D.y); if (d < b) { b = d; who = f; } }
    if (mine === 'r' && D.dmg >= 80 && !this.weak) { this.weak = 1; this.g.toast('Your car is breaking down. It gets slower now!'); }
    if (mine === 'r' && this.broke && !this.told0) { this.told0 = 1; const h = now - (this.byT || 0) < 20000 && this.all.find(f => f.u === this.by0); this.g.release(); this.g.ring([392, 294]); this.g.toast(`${h ? h.name + ' broke your car.' : 'Your car is broken.'} The police are coming to arrest you!`); }
    if (mine === 'p') for (const f of run) if (this.down(f) && f.bk !== G.id) { f.bk = G.id; this.g.toast(`${f.name}'s car is broken. Go there, get out and arrest ${f.name}`); this.g.ring([784, 988]); }
    // a police player on foot stands at the broken car: the chor himself says that he is caught
    const foot = mine === 'p' ? this.g.stroll() : null; let by = null; if (mine === 'r' && this.broke) by = cop.find(f => f.W && this.gap(f.W, D, D.h, this.g.K()) < REACH); else if (foot) { const w = { x: foot[0], y: foot[1], z: foot[2] }; by = null; let q = 1e9; for (const f of run) if (this.down(f)) { const e = this.gap(w, f.T, f.T.h, f.g?.S || this.g.spec(f.kind)); if (e < q) { q = e; who = f; b = e; } } if (q < REACH) by = who; }
    this.k = clamp((this.k || 0) + (by ? dt / 1.3 : -dt), 0, 1); if (mine === 'r' && by && this.k >= 1) { this.st = 'c'; this.by = by.u; this.ct = now; this.k = 0; this.fr.sent = ''; this.fr.send(); this.fr.dirty = 1; this.g.ring([392, 294]); this.g.toast(`${by.name} arrested you!`); }
    const goal = mine === 'p' ? this.target : null; document.body.classList.toggle('arrest', !!goal || !!foot);
    if (this.st === 'c' && now - this.ct > 3500 && (!this.see || !this.see.on || !this.fr.L.has(this.see.id) || !this.role(this.see) || this.role(this.see) === 'c')) this.next(1);
    // a police car that has fallen far back gets a little more power, so that a fast car alone does not win
    if (mine === 'p' && who && b > 150 && D.thr > .5 && D.v > 14 && D.on === 1 && D.v < this.g.K().vmax * 1.12) D.v += dt * 1.8;
    if ((this.hud = (this.hud || 0) - dt) > 0) return; this.hud = .15; const fw = this.g.dir(), far = who ? Math.abs(who.i - D.i) > 12 ? Math.abs(who.i - D.i) * 10 : b : 0, dist = far > 950 ? (far / 1000).toFixed(1) + ' km' : Math.max(10, Math.round(far / 10) * 10) + ' m', side = who && (who.i - D.i) * fw < 0 ? 'behind' : 'ahead', h = Math.ceil(left - LEN);
    const touch = matchMedia('(pointer:coarse)').matches, say = h > 0 ? mine === 'p' ? `Wait ${h}, then hit their cars` : `Run! The police start in ${h}` : mine === 'c' ? this.see ? `Watching ${this.see.name}` : 'You are caught' : mine === 'r' && this.broke ? by ? `${by.name} is arresting you` : 'Your car is broken. Police are coming' : !who ? 'Looking for the others' : by ? `Arresting ${who.name}...` : foot ? this.down(who) ? `Walk to ${who.name}, ${Math.max(1, Math.round(b))} m` : 'Get back in your car' : goal ? Math.abs(D.v) > 1.5 ? `Stop here and arrest ${goal.name}` : `${touch ? 'Tap Get out' : 'Press B to get out'} and arrest ${goal.name}` : mine === 'p' && this.down(who) ? `${who.name} is broken down, ${dist}` : mine === 'p' && b < 25 ? `Hit the car of ${who.name}!` : mine === 'r' && b < 25 ? `${who.name} is on you! Get away` : `${who.name} is ${dist} ${side}`;
    $('cps').hidden = false; $('cps').className = mine === 'p' ? 'cop' : 'chor'; $('cpr').textContent = mine === 'p' ? 'POLICE' : mine === 'c' ? 'CAUGHT' : 'CHOR'; $('cpt').textContent = say; $('cpc').textContent = clock(Math.min(left, LEN)); $('cpf').textContent = free + ' free'; $('cpn').hidden = !this.see || free < 2;
    // the car of every chor, for everybody to see
    const C = [...(G.run.includes(this.me) && mine ? [['You', D.dmg, mine]] : []), ...F.filter(q => q[1] === 'r' || q[1] === 'c').map(q => [q[0].name, q[0].d || 0, q[1]])].map(q => [q[0], q[2] === 'c' ? 100 : Math.min(100, Math.round(q[1])), q[2]]), sg = JSON.stringify(C); if (sg === this.dsig) return; this.dsig = sg; $('cpd').hidden = false;
    $('cpd').replaceChildren(...C.map(([n, d, r]) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = n; s.textContent = r === 'c' ? 'arrested' : d >= 100 ? 'broken' : d + '%'; li.style.setProperty('--d', d + '%'); li.className = r === 'c' ? 'out' : d > 60 ? 'bad' : ''; li.append(b, s); return li; }));
  }
  // the part of the friends window that starts it
  show() {
    const { P, R, F } = this.teams(), put = (id, L) => $(id).replaceChildren(...L.map(t => { const li = document.createElement('li'); li.textContent = t.name; return li; })); $('cpg').textContent = this.G ? 'Leave the chase' : 'Start chor police'; $('cpw').hidden = !!this.G; put('cplp', P); put('cplr', R); $('cpnp').textContent = `${P.length} of ${SIDE}`; $('cpnr').textContent = `${R.length} of ${SIDE}`;
    for (const [id, t, L, n] of [['cpjp', 'p', P, 'Join police'], ['cpjr', 'r', R, 'Join chor']]) { const on = this.team === t; $(id).textContent = on ? 'Leave team' : L.length >= SIDE ? 'Team is full' : n; $(id).setAttribute('aria-pressed', on); $(id).disabled = !on && L.length >= SIDE; }
    $('cpq').textContent = F.length ? `${F.map(t => t.name).join(', ')}: no team yet. The game picks one at the start.` : '';
  }
}
