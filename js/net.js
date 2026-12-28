// Rooms for the game on its own website, where Claude's rooms do not exist. Players connect straight to each other with WebRTC (PeerJS).
// The one who made the room passes everybody's car on. If that player leaves, another one takes over and the room goes on.
// A room here has the same calls as a Claude room: peers, onPeers, presence, leave.
const LIMIT = 12, ID = 'swat-gilgit-room-', wait = ms => new Promise(r => setTimeout(r, ms)), err = c => Object.assign(new Error(c), { code: c });
let lib; const load = () => lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/peerjs.min.js'; s.onload = () => ok(window.Peer); s.onerror = () => { lib = null; no(err('net')); }; document.head.append(s); });
const small = q => { try { return q && typeof q === 'object' && !Array.isArray(q) && JSON.stringify(q).length < 1500; } catch { return false; } };

// open a line to the meeting point, under a fixed name or a random one
async function line(id) {
  const Peer = await load(); return new Promise((ok, no) => {
    const p = id ? new Peer(id, { debug: 0 }) : new Peer({ debug: 0 }), t = setTimeout(() => { p.destroy(); no(err('net')); }, 12000);
    p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { if (p.open) return; clearTimeout(t); p.destroy(); no(err(e.type === 'unavailable-id' ? 'taken' : 'net')); });
    p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => { if (!p.destroyed && p.disconnected) try { p.reconnect(); } catch { } }, 3000); });
  });
}

class Room {
  constructor(code) { this.code = code; this.P = new Map(); this.C = new Map(); this.subs = new Set(); this.mine = {}; this.new = new Set(); this.gone = false; this.me = ''; this.host = ''; this.heard = 0; }
  peers() { return [...this.P].map(([id, o]) => o.v ||= { peer: id, kind: 'viewer', sameTab: id === this.me, presence: o.q }); }
  onPeers(f, bad) { const s = { f, bad }; this.subs.add(s); setTimeout(() => this.subs.has(s) && f({ peers: this.peers() })); return () => this.subs.delete(s); }
  fire() { if (this.due) return; this.due = setTimeout(() => { this.due = 0; const c = { peers: this.peers() }; for (const s of this.subs) s.f(c); }, 16); }
  put(id, q) { const o = this.P.get(id); if (o) { o.q = q; o.v = null; o.at = Date.now(); } else this.P.set(id, { q, at: Date.now() }); this.new.add(id); this.fire(); }
  del(id) { if (this.P.delete(id)) { this.new.delete(id); this.fire(); } }
  async presence(q) { this.mine = q; this.put(this.me, q); if (this.up?.open) this.up.send({ t: 'p', q }); }
  // the one who made the room
  serve(peer) {
    this.boss = true; this.peer = peer; this.up = null; this.host = this.me ||= peer.id; this.put(this.me, this.mine); this.new.clear();
    peer.on('connection', c => {
      const id = c.peer; c.on('open', () => {
        if (this.gone || !this.C.has(id) && this.C.size >= LIMIT - 1) { c.send({ t: 'full' }); setTimeout(() => c.close(), 1500); return; }
        const old = this.C.get(id); this.C.set(id, c); old?.close(); this.put(id, this.P.get(id)?.q || {}); c.n = 0; c.send({ t: 'in', host: this.me, a: [...this.P].map(([k, o]) => [k, o.q]) });
      });
      c.on('data', m => { const o = this.P.get(id); if (this.C.get(id) !== c || !o) return; o.at = Date.now(); if (m?.t === 'bye') return this.out(id); if (m?.t === 'p' && ++c.n < 40 && small(m.q)) this.put(id, m.q); });
      c.on('close', () => { if (this.C.get(id) === c) this.out(id); });
    });
    const all = m => { for (const c of this.C.values()) if (c.open) c.send(m); }; this.all = all; let k = 0;
    this.beat = setInterval(() => {
      if (this.new.size) { all({ t: 's', a: [...this.new].map(i => [i, this.P.get(i)?.q || {}]) }); this.new.clear(); } else if (k % 12 === 0) all({ t: 'k' });
      if (++k % 12 === 0) { const now = Date.now(); for (const c of this.C.values()) c.n = 0; for (const [i, o] of this.P) if (i !== this.me && now - o.at > 20000) this.out(i); }
    }, 80);
  }
  out(id) { const c = this.C.get(id); this.C.delete(id); this.del(id); this.all?.({ t: 'x', id }); c?.close(); }
  // everyone else
  dial() {
    return new Promise((ok, no) => {
      const c = this.peer.connect(ID + this.code, { reliable: true, serialization: 'json' }), bad = e => { if (e.type === 'peer-unavailable') end(err('none')); }; let done = 0;
      const t = setTimeout(() => end(err('blocked')), 15000), end = e => { if (done) return; done = 1; clearTimeout(t); this.peer.off('error', bad); if (e) { c.close(); no(e); } else ok(); };
      this.peer.on('error', bad);
      c.on('data', m => {
        if (this.gone || !m) return; this.heard = Date.now();
        if (m.t === 'full') return end(err('full'));
        if (m.t === 'in' && Array.isArray(m.a)) { this.up = c; this.host = String(m.host); const has = new Set([this.me]); for (const [i, q] of m.a.slice(0, LIMIT)) if (i !== this.me && small(q)) { has.add(i); this.put(i, q); } for (const i of [...this.P.keys()]) if (!has.has(i)) this.del(i); this.put(this.me, this.mine); if (Object.keys(this.mine).length) c.send({ t: 'p', q: this.mine }); return end(); }
        if (this.up !== c) return;
        if (m.t === 's' && Array.isArray(m.a)) { for (const [i, q] of m.a.slice(0, LIMIT)) if (i !== this.me && small(q) && (this.P.has(i) || this.P.size < LIMIT)) this.put(i, q); }
        else if (m.t === 'x' && m.id !== this.me) this.del(m.id); else if (m.t === 'bye') this.move();
      });
      c.on('close', () => { end(err('net')); if (this.up === c) this.move(); });
    });
  }
  watch() { this.beat = setInterval(() => { if (!this.up) return; if (Date.now() - this.heard > 9000) return this.move(); if (this.up.open) this.up.send({ t: 'k' }); }, 2000); }
  // the host is gone: the first in line takes the room over, the others connect to them
  async move() {
    if (this.gone || this.moving || this.boss) return; this.moving = true; const c = this.up; this.up = null; c?.close(); this.del(this.host); const at = [...this.P.keys()].sort().indexOf(this.me);
    await wait(200 + at * 1200);
    for (let k = 0; k < 8 && !this.gone; k++) {
      try { await this.dial(); this.moving = false; return; } catch (e) { if (e.code === 'full') break; if (e.code === 'none') try { const p = await line(ID + this.code); if (this.gone) return p.destroy(); clearInterval(this.beat); const old = this.peer; this.serve(p); old.destroy(); this.moving = false; const now = Date.now(); for (const o of this.P.values()) o.at = now; return; } catch { } }
      await wait(1200);
    }
    if (!this.gone) { const s = [...this.subs]; this.leave(); for (const x of s) x.bad?.({ code: 'net' }); }
  }
  async leave() {
    if (this.gone) return; this.gone = true; clearInterval(this.beat); this.subs.clear(); removeEventListener('pagehide', this.bye);
    try { if (this.boss) this.all({ t: 'bye' }); else if (this.up?.open) this.up.send({ t: 'bye' }); } catch { } const p = this.peer; await wait(150); p?.destroy();
  }
}
async function open(code, make) {
  const r = new Room(code); if (make) r.serve(await line(ID + code)); else { r.peer = await line(); r.me = r.peer.id; try { await r.dial(); } catch (e) { r.gone = true; r.peer.destroy(); throw e; } r.watch(); }
  r.bye = () => { r.leave(); r.peer?.destroy(); }; addEventListener('pagehide', r.bye); return r;
}
export const web = { open };
