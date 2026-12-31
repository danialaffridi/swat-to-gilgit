// Songs in the car: a small player with a list, shown in the menu and on the screen of the dashboard.
// Every song is free to use in a public game. Names and licences are in the credits of index.html.
export const SONGS = [
  { g: 'Sad Pashto', f: 'home', t: 'Far From Home', a: 'Sarod, harmonium and tabla', s: 209 },
  { f: 'night', t: 'Night Rain in Swat', a: 'Slow sarod and bansuri', s: 194 },
  { g: 'Sad Turkish', f: 'atas', t: 'Ah Bir Ataş Ver', a: 'Turku, Nomads of the Silk Road', s: 169 },
  { f: 'agri', t: 'Ağrı Dağından Uçtum', a: 'Turku, Nomads of the Silk Road', s: 240 },
  { f: 'uskudar', t: 'Üsküdar’a Gider İken', a: 'Turku, Nomads of the Silk Road', s: 142 },
  { f: 'ney', t: 'Ney Solo', a: 'Yavuz Akalın', s: 88 },
  { f: 'oud', t: 'Oud Solo', a: 'Yurdal Tokcan', s: 97 },
  { g: 'Desi and northern', f: 'karakoram', t: 'Karakoram Dhol', a: 'Rubab and dhol', s: 124 },
  { f: 'mastoom', t: 'Mastoom Mastoom, Asmar Asmar', a: 'Turku, Nomads of the Silk Road', s: 242 },
  { f: 'swat', t: 'Swat River Evening', a: 'Bansuri and harmonium', s: 118 },
  { f: 'lahore', t: 'Lahore Dhamal', a: 'Dhol players in Lahore', s: 118 },
  { f: 'gilgit', t: 'Gilgit Dance', a: 'Rubab and bansuri', s: 85 },
];
const $ = id => document.getElementById(id), mmss = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
const PLAY = 'M8 5l11 7-11 7z', STOP = 'M8 5v14M16 5v14';
export class Music {
  // may: true while music should be heard (driving, not paused); sound: the game's sound, which owns the audio context
  constructor({ cfg, save, sound, toast }) { Object.assign(this, { cfg, save, sound, toast }); const m = cfg.mus && typeof cfg.mus === 'object' ? cfg.mus : {}; this.i = Math.max(0, SONGS.findIndex(q => q.f === m.f)); this.v = m.v >= 0 && m.v <= 1 ? m.v : .6; this.on = !!m.on; this.may = false; this.far = 0; this.load = false; this.fails = 0; this.n = 0; this.ui(); }
  get song() { return SONGS[this.i]; }
  keep() { this.cfg.mus = { f: this.song.f, v: this.v, on: this.on }; this.save(); }
  // the song comes down only when it is wanted
  async open(i) {
    const n = ++this.n; this.i = (i + SONGS.length) % SONGS.length; this.load = true; this.have = -1; this.el?.pause(); this.keep(); this.show();
    try {
      const r = await fetch(`data/music/${this.song.f}.mp3`); if (!r.ok) throw new Error(r.status); const b = await r.blob(); if (n !== this.n) return; if (this.url) URL.revokeObjectURL(this.url); this.url = URL.createObjectURL(b.type.startsWith('audio') ? b : new Blob([b], { type: 'audio/mpeg' }));
      if (!this.el) { const e = this.el = new Audio(); e.onended = () => { if (this.on) this.open(this.i + 1); }; e.onplay = e.onpause = () => this.show(); }
      this.el.src = this.url; this.el.volume = this.node ? 1 : this.v; this.have = this.i; this.load = false; this.fails = 0; this.wire(); this.run(); this.show();
    } catch { if (n !== this.n) return; this.load = false; this.on = false; this.show(); this.toast('This song did not load. Check your internet and try again.'); }
  }
  // through the game's audio, so that it can sound like it comes from inside the car when you stand outside
  wire() { const c = this.sound.c; if (!c || this.node || !this.el) return; try { const s = this.node = c.createMediaElementSource(this.el), f = this.lp = c.createBiquadFilter(), g = this.g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 18000; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); this.el.volume = 1; } catch { this.node = null; } }
  run() { const e = this.el; if (!e || this.have !== this.i) return; const go = (this.on && this.may || performance.now() < (this.try || 0)) && this.cfg.snd; if (go && e.paused && !this.ask) { this.ask = true; this.wire(); this.sound.c?.resume?.(); e.play().catch(() => { this.wait = 1; }).finally(() => { this.ask = false; }); } else if (!go && !e.paused) e.pause(); }
  play(on = !this.on) { if (on && !this.cfg.snd) return this.toast('Sound is off. Turn it on in Settings.'); this.on = on; this.wait = 0; this.keep(); if (on && this.have !== this.i) { if (!this.load) this.open(this.i); } else this.run(); this.show(); }
  step(d) { if (d < 0 && this.el && this.el.currentTime > 4 && this.have === this.i) { this.el.currentTime = 0; return this.show(); } if (!this.cfg.snd) return this.play(true); this.on = true; this.wait = 0; this.open(this.i + d); }
  vol(v) { this.v = Math.min(1, Math.max(0, v)); $('muv').value = Math.round(this.v * 100); this.onvol?.(); if (this.el && !this.node) this.el.volume = this.v; clearTimeout(this.vt); this.vt = setTimeout(() => this.keep(), 300); }
  // a few seconds of the song while you move the bar in the settings, when no music is playing
  async taste() { if (!this.cfg.snd || !this.v || this.el && !this.el.paused) return; this.sound.start(); if (this.have !== this.i && !this.load) await this.open(this.i); this.try = performance.now() + 5000; }
  // every frame. far: 0 in the car, 1 standing outside it; duck: quieter while the horn or siren sounds
  tick(may, far, duck) {
    this.may = may; if (this.on && may && this.have !== this.i && !this.load) this.open(this.i); if (!this.wait) this.run();
    if (this.g) { const t = this.sound.c.currentTime; this.g.gain.setTargetAtTime(this.v ** 1.6 * 1.1 * (1 - .82 * far) * (duck ? .6 : 1), t, .12); this.lp.frequency.setTargetAtTime(far ? 620 : 18000, t, .15); }
    if (!$('mus').hidden && (this.tt = (this.tt || 0) + 1) % 15 === 0) this.bar();
  }
  get at() { return this.have === this.i && this.el ? this.el.currentTime || 0 : 0; }
  bar() { const s = this.song.s; $('mun').textContent = mmss(this.at); $('mub').style.width = Math.min(100, this.at / s * 100) + '%'; }
  // what the screen of the car draws
  get face() { const f = this.fc ||= {}; f.t = this.song.t; f.a = this.song.a; f.on = this.on; f.load = this.load; f.u = Math.min(1, this.at / this.song.s); f.k = `${this.i}${this.on}${this.load}${this.at | 0}`; return f; }
  // a touch on the car's screen: left third back, right third next, the middle plays or stops
  touch(u) { u < .34 ? this.step(-1) : u > .66 ? this.step(1) : this.play(); }
  ui() {
    $('mul').innerHTML = SONGS.map((s, i) => `${s.g ? `<li class="mug">${s.g}</li>` : ''}<li><button data-s="${i}"><b>${s.t}</b><span>${s.a}</span><em>${mmss(s.s)}</em></button></li>`).join('');
    $('mul').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.s; b.blur(); if (i === this.i && this.have === i) return this.play(); if (!this.cfg.snd) return this.play(true); this.on = true; this.wait = 0; this.open(i); };
    $('mup').onclick = e => { this.play(); e.currentTarget.blur(); }; $('muk').onclick = e => { this.step(-1); e.currentTarget.blur(); }; $('muf').onclick = e => { this.step(1); e.currentTarget.blur(); }; $('mux').onclick = () => this.panel(false); const v = $('muv'); v.value = Math.round(this.v * 100); v.oninput = () => this.vol(v.value / 100); v.onchange = () => v.blur(); this.show();
  }
  panel(on = $('mus').hidden) { $('mus').hidden = !on; document.body.classList.toggle('muson', on); if (on) { this.show(); this.bar(); } }
  show() { const s = this.song; $('mut').textContent = s.t; $('mua').textContent = this.load ? 'Loading' : s.a; $('mup').ariaLabel = this.on ? 'Stop the music' : 'Play'; $('mup').querySelector('path').setAttribute('d', this.on ? STOP : PLAY); $('mup').classList.toggle('st', this.on); $('muo').textContent = this.on ? 'On' : 'Off'; for (const b of $('mul').querySelectorAll('button')) b.classList.toggle('sel', +b.dataset.s === this.i); }
}
