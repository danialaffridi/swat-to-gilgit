// Procedural textures and vehicle models. Vehicles face +X, up is +Y, right is +Z.
import * as THREE from 'three';
import { crowd } from './people.js';

export const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
export const tex = (c, rep = true, srgb = true) => { const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---- many boxes merged into one mesh ---- */
export class Boxes {
  constructor() { this.p = []; this.n = []; this.c = []; this.col = new THREE.Color(); }
  quad(a, b, c, d, nx, ny, nz) { for (const v of [a, b, c, a, c, d]) { this.p.push(v[0], v[1], v[2]); this.n.push(nx, ny, nz); this.c.push(this.col.r, this.col.g, this.col.b); } }
  // centre, half sizes (along, up, across), direction on the ground (three.js x,z), slope along
  add(x, y, z, hl, hy, hw, dx, dz, color, g = 0) {
    this.col.set(color); const rx = -dz, rz = dx, P = (a, b, c) => [x + dx * a * hl + rx * c * hw, y + b * hy + a * hl * g, z + dz * a * hl + rz * c * hw];
    const a = P(-1, -1, -1), b = P(1, -1, -1), c = P(1, 1, -1), d = P(-1, 1, -1), e = P(-1, -1, 1), f = P(1, -1, 1), h = P(1, 1, 1), i = P(-1, 1, 1);
    this.quad(b, a, d, c, -rx, 0, -rz); this.quad(e, f, h, i, rx, 0, rz); this.quad(f, b, c, h, dx, 0, dz); this.quad(a, e, i, d, -dx, 0, -dz); this.quad(d, i, h, c, 0, 1, 0); this.quad(a, b, f, e, 0, -1, 0);
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}

/* ---- merge coloured shapes ---- */
export class Mold {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, color, x = 0, y = 0, z = 0, ry = 0, rx = 0) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0)).setPosition(x, y, z); g = g.index ? g.toNonIndexed() : g.clone(); g.applyMatrix4(m); const c = new THREE.Color(color);
    this.p.push(...g.attributes.position.array); this.n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) this.c.push(c.r, c.g, c.b); return this;
  }
  box(l, h, w, color, x, y, z = 0) { return this.add(new THREE.BoxGeometry(l, h, w), color, x, y, z); }
  // side outline extruded across the width
  side(pts, w, color, bevel = .06) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); return this.add(g, color, 0, 0, -w / 2 + bevel); }
  mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); const m = new THREE.Mesh(g, mat); m.castShadow = true; if (this.men) crowd(m, this.men); return m; }
}
export const M = {
  paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .25, envMapIntensity: .9 }),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0 }),
  glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .08, metalness: .6, envMapIntensity: 1.3 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
const wheel = (r, w) => { const m = new Mold(); m.add(new THREE.CylinderGeometry(r, r, w, 18), '#16171a', 0, 0, 0, 0, Math.PI / 2); m.add(new THREE.CylinderGeometry(r * .6, r * .6, w + .03, 10), '#b9bec4', 0, 0, 0, 0, Math.PI / 2); m.add(new THREE.CylinderGeometry(r * .2, r * .2, w + .06, 6), '#55595e', 0, 0, 0, 0, Math.PI / 2); return m.mesh(M.matte); };

/* ---- truck art ---- */
function flower(x, cx, cy, r, a, b, c) { x.fillStyle = a; for (let i = 0; i < 8; i++) { x.save(); x.translate(cx, cy); x.rotate(i * Math.PI / 4); x.beginPath(); x.ellipse(0, -r * .62, r * .26, r * .42, 0, 0, 7); x.fill(); x.restore(); } x.fillStyle = b; x.beginPath(); x.arc(cx, cy, r * .36, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r * .16, 0, 7); x.fill(); }
const ART = ['#c2183a', '#f4b81c', '#0c7f86', '#1f9a55', '#f2f0e6', '#d9488f', '#ef6a21', '#2453a6'];
function band(x, y, w, h, i) { x.fillStyle = ART[i % 8]; x.fillRect(0, y, w, h); for (let k = 0; k < w / h; k++) { x.fillStyle = ART[(i + 1 + k % 2 * 2) % 8]; x.beginPath(); x.moveTo(k * h, y + h); x.lineTo(k * h + h / 2, y + h * .12); x.lineTo(k * h + h, y + h); x.fill(); x.fillStyle = ART[4]; x.beginPath(); x.arc(k * h + h / 2, y + h * .68, h * .14, 0, 7); x.fill(); } }
function artSide(x, w, h) {
  x.fillStyle = '#c2183a'; x.fillRect(0, 0, w, h); band(x, 0, w, h * .13, 1); band(x, h * .87, w, h * .13, 2);
  const n = 5, pw = w / n; for (let i = 0; i < n; i++) {
    const a = i * pw + 10, y = h * .17, H = h * .66; x.fillStyle = ART[[2, 1, 4, 1, 2][i]]; x.fillRect(a, y, pw - 20, H); x.strokeStyle = '#f2f0e6'; x.lineWidth = 7; x.strokeRect(a + 9, y + 9, pw - 38, H - 18);
    if (i === 2) { // Nanga Parbat panel
      x.fillStyle = '#5fb4d8'; x.fillRect(a + 14, y + 14, pw - 48, H - 28); x.fillStyle = '#e9f0f5'; x.beginPath(); x.moveTo(a + 16, y + H * .72); x.lineTo(a + pw * .36, y + H * .2); x.lineTo(a + pw * .5, y + H * .38); x.lineTo(a + pw * .6, y + H * .28); x.lineTo(a + pw - 36, y + H * .72); x.fill(); x.fillStyle = '#1f9a55'; x.fillRect(a + 14, y + H * .7, pw - 48, H * .22); x.fillStyle = '#2453a6'; x.fillRect(a + 14, y + H * .8, pw - 48, H * .07);
    } else { flower(x, a + pw / 2 - 10, y + H * .5, pw * .36, ART[[1, 0, 0, 0, 1][i]], ART[[0, 4, 0, 4, 0][i]], ART[3]); for (const [u, v] of [[.16, .16], [.76, .16], [.16, .84], [.76, .84]]) flower(x, a + pw * u, y + H * v, pw * .11, ART[5], ART[4], ART[6]); }
  }
}
function artBack(x, w, h) {
  x.fillStyle = '#0c7f86'; x.fillRect(0, 0, w, h); band(x, 0, w, h * .12, 0); band(x, h * .88, w, h * .12, 6);
  x.fillStyle = '#f4b81c'; x.fillRect(w * .06, h * .16, w * .88, h * .4); x.fillStyle = '#7cc3dd'; x.fillRect(w * .09, h * .185, w * .82, h * .35); x.fillStyle = '#f5f7fa'; x.beginPath(); x.moveTo(w * .1, h * .47); x.lineTo(w * .36, h * .22); x.lineTo(w * .5, h * .34); x.lineTo(w * .64, h * .25); x.lineTo(w * .9, h * .47); x.fill(); x.fillStyle = '#1f9a55'; x.fillRect(w * .09, h * .46, w * .82, h * .075);
  x.fillStyle = '#c2183a'; x.fillRect(w * .06, h * .59, w * .88, h * .14); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${h * .085}px "Readex Pro",Arial,sans-serif`; x.fillText('SEE YOU AGAIN', w / 2, h * .652); flower(x, w * .18, h * .805, h * .07, ART[1], ART[0], ART[4]); flower(x, w * .82, h * .805, h * .07, ART[1], ART[0], ART[4]); flower(x, w * .5, h * .805, h * .07, ART[5], ART[4], ART[0]);
}
let artM; function art() {
  if (artM) return artM; const m = (w, h, f) => new THREE.MeshStandardMaterial({ map: tex(canvas(w, h, f), false), roughness: .55, metalness: .1 });
  return artM = { side: m(1024, 420, artSide), back: m(512, 512, artBack), crown: m(512, 256, (x, w, h) => { x.fillStyle = '#f4b81c'; x.fillRect(0, 0, w, h); band(x, 0, w, h * .2, 0); band(x, h * .8, w, h * .2, 2); for (let i = 0; i < 5; i++) flower(x, w * (.1 + i * .2), h * .5, h * .24, ART[[0, 2, 0, 2, 0][i]], ART[4], ART[5]); }) };
}
const plane = (w, h, mat, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; return m; };

export const SPEC = {
  truck: { L: 7.6, W: 2.5, H: 3.9, wb: 4.4, r: .52, vmax: 29, acc: 2.4, name: 'Truck Art', off: .6 },
  bus: { L: 10.5, W: 2.55, H: 3.3, wb: 5.6, r: .5, vmax: 30, acc: 2.2, off: .4 },
  rick: { L: 2.7, W: 1.35, H: 1.75, wb: 1.9, r: .22, vmax: 14, acc: 2, off: .4 },
  bike: { L: 1.95, W: .7, H: 1.6, wb: 1.25, r: .29, vmax: 20, acc: 3, off: .4 },
};
export function vehicle(kind, color = '#d8dcdf') {
  const S = SPEC[kind], G = new THREE.Group(), b = new Mold(), gl = new Mold(), li = new Mold(), L = S.L / 2, W = S.W, DK = '#1b1d20', GL = '#1c262c';
  const lights = (y, x1 = L, x2 = -L, w = W) => { for (const s of [-1, 1]) { li.box(.06, .15, .34, '#fff6d8', x1, y, s * (w / 2 - .28)); li.box(.06, .15, .3, '#d21b22', x2, y + .06, s * (w / 2 - .24)); } b.box(.03, .13, .5, '#eef0ea', x2 - .02, y - .24); };
  let wx = [S.wb / 2, -S.wb / 2];
  if (kind === 'truck') {
    const A = art(); b.box(7.4, .3, 1.5, DK, -.1, .75); b.side([[1.9, .7], [3.7, .7], [3.8, 1.3], [3.62, 2.3], [3.3, 2.5], [1.9, 2.5]], W - .1, '#c2183a', .06); gl.box(.1, .75, 2.1, GL, 3.66, 1.95); for (const s of [-1, 1]) { gl.box(.8, .62, .06, GL, 2.95, 1.98, s * (W / 2 - .02)); b.box(5.5, .5, .06, DK, -1, .6, s * (W / 2 - .1)); b.box(.2, .5, .1, '#f4b81c', 3.5, 1.9, s * (W / 2 + .12)); }
    b.box(.25, .32, 2.45, '#f4b81c', 3.82, .82); b.box(.08, .5, 1.5, '#e8e4d4', 3.8, 1.25); b.box(5.55, 2.6, W - .06, '#a51431', -1, 2.25); for (let i = 0; i < 6; i++) b.box(.8, .5 + (i % 2) * .16, W - .35, ['#8a6b3c', '#9a7a46', '#6f6a58'][i % 3], -3.1 + i * .85, 3.65);
    G.add(plane(5.5, 2.6, A.side, -1, 2.25, W / 2 - .01, 0), plane(5.5, 2.6, A.side, -1, 2.25, -W / 2 + .01, Math.PI), plane(W - .1, 2.6, A.back, -3.79, 2.25, 0, -Math.PI / 2), plane(W, 1.25, A.crown, 3.2, 3.1, 0, Math.PI / 2)); b.box(1.5, 1.2, W - .1, '#0c7f86', 2.42, 3.1);
    for (let i = 0; i < 14; i++) b.box(.03, .22, .06, '#c8ccd0', 3.86, .55, -1.1 + i * .17); lights(1.02, 3.9, -3.82); wx = [2.6, -1.6, -2.8];
  } else if (kind === 'bus') {
    b.side([[-5.2, .45], [5.15, .45], [5.25, 1.2], [5.0, 3.1], [-5.2, 3.2]], W, color, .08); gl.side([[5.2, 1.5], [5.03, 2.75], [-4.9, 2.75], [-4.9, 1.5]], W + .02, GL, .02); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) b.box(.1, 1.3, .06, color, 3.4 - i * 1.55, 2.12, s * (W / 2 + .0)); b.box(10, .18, .04, '#1f9a55', 0, 1.2, s * (W / 2 + .01)); b.box(10, .1, .04, '#f4b81c', 0, .98, s * (W / 2 + .01)); b.box(.15, .5, .15, DK, 5.2, 2.3, s * (W / 2 + .15)); } b.box(7, .35, 1.9, '#5d6266', -.6, 3.36); lights(.85, L, -L + .02); wx = [3.4, -2.4];
  } else if (kind === 'rick') {
    b.side([[-1.3, .3], [.9, .3], [1.25, .55], [1.05, 1], [.95, .7], [-.2, .62], [-1.3, .75]], W - .1, color, .05); b.side([[.95, 1.62], [.85, 1.74], [-1.2, 1.74], [-1.3, 1.6]], W, '#f4b81c', .04); gl.box(.05, .6, 1, GL, 1.0, 1.3); for (const s of [-1, 1]) { b.box(.05, 1, .05, DK, .9, 1.2, s * .6); b.box(.05, 1, .05, DK, -1.2, 1.2, s * .6); } b.box(.5, .5, 1.1, '#7a1f2b', -.8, .9); b.box(.35, .6, .45, '#d9d4c4', .2, 1.05); b.box(.2, .22, .2, '#9a6b4a', .22, 1.46); lights(.6, 1.28, -1.33, 1.2); wx = [.9, -.85];
  } else if (kind === 'bike') {
    b.box(1.1, .3, .2, color, 0, .62); b.box(.7, .1, .24, DK, -.3, .84); b.box(.06, .5, .06, '#aaa', .62, .72); b.box(.06, .06, .6, DK, .5, 1.05); b.box(.3, .62, .42, '#6d7f8c', -.15, 1.18); b.box(.22, .24, .22, '#c2183a', -.1, 1.62); for (const s of [-1, 1]) { b.box(.5, .12, .13, '#3b3f45', .08, .84, s * .16); b.box(.5, .09, .09, '#6d7f8c', .2, 1.18, s * .24); } li.box(.05, .14, .16, '#fff6d8', .72, .92); li.box(.05, .08, .12, '#d21b22', -.75, .8); wx = [.62, -.62];
  }
  G.add(b.mesh(M.paint)); if (gl.p.length) G.add(gl.mesh(M.glass)); if (li.p.length) { const m = li.mesh(M.glow); m.castShadow = false; G.add(m); }
  G.wheels = []; const single = kind === 'bike';
  for (const x of wx) for (const s of single || (kind === 'rick' && x > 0) ? [0] : [-1, 1]) { const w = wheel(S.r, single ? .12 : kind === 'truck' || kind === 'bus' ? .34 : .22), h = new THREE.Group(); w.castShadow = false; h.add(w); h.position.set(x, S.r, s * (W / 2 - .09)); G.add(h); G.wheels.push({ h, w, front: x === wx[0] }); }
  G.S = S; G.kind = kind; G.nose = { x: S.L / 2, y: kind === 'truck' ? 1.02 : .8, z: S.W * .38 }; return G;
}

/* ---- plants and rocks ---- */
// Leaves are small textured cards with see-through edges. Atlas cells: 0 pine branch, 1 leaf cluster, 2 whole pine, 3 whole round tree, 4 poplar, 5 grass, 6 bark, 7 bush
function atlas(rich) {
  const S = 256, c = canvas(S * 4, S * 2, x => {
    const cell = (i, f) => { x.save(); x.beginPath(); x.rect(i % 4 * S, (i >> 2) * S, S, S); x.clip(); x.translate(i % 4 * S, (i >> 2) * S); f(); x.restore(); }, g = (a, l) => `hsl(${a + rnd() * 16 - 8},${26 + rnd() * 16}%,${l + rnd() * 12 - 6}%)`;
    const leaf = (a, b, r, h, l) => { x.fillStyle = g(h, l); x.beginPath(); x.ellipse(a, b, r, r * .5, rnd() * 6.28, 0, 7); x.fill(); };
    const needles = (x0, y0, x1, y1, len, h, l) => { const n = Math.hypot(x1 - x0, y1 - y0) / 1.6; for (let i = 0; i < n; i++) { const t = i / n, a = x0 + (x1 - x0) * t, b = y0 + (y1 - y0) * t; x.strokeStyle = g(h, l + t * 7); x.lineWidth = 2.4; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (rnd() - .5) * len * 1.7, b + (rnd() * .9 - .1) * len); x.stroke(); } };
    cell(0, () => { for (let k = 0; k < 9; k++) { const t = k / 9, y = 250 - t * 236, w = 118 * (1 - t * .8); needles(128, y, 128 - w, y - 34, 20, 112, 19 + t * 5); needles(128, y, 128 + w, y - 34, 20, 112, 19 + t * 5); } needles(128, 252, 128, 4, 24, 112, 22); });
    cell(1, () => { for (let i = 0; i < 900; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 112 * (.78 + .22 * Math.sin(a * 5)); leaf(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 6 + rnd() * 7, 84, 24 + (1 - (Math.sin(a) * r + 112) / 224) * 18); } });
    cell(2, () => { x.fillStyle = '#4a3828'; x.fillRect(122, 200, 12, 56); for (let k = 0; k < 15; k++) { const t = k / 15, y = 232 - t * 216, w = 92 * (1 - t) ** .85 + 5; needles(128, y - 12, 128 - w, y + 7, 17, 112, 15 + t * 7); needles(128, y - 12, 128 + w, y + 7, 17, 112, 19 + t * 7); } });
    cell(3, () => { x.fillStyle = '#5c4836'; x.fillRect(120, 150, 16, 106); for (let i = 0; i < 1700; i++) { const k = i % 5, cx = [128, 78, 178, 100, 156][k], cy = [70, 110, 108, 140, 142][k], a = rnd() * 6.28, r = Math.sqrt(rnd()) * 56; leaf(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .9, 5 + rnd() * 5, 84, 20 + (1 - (cy + Math.sin(a) * r) / 200) * 20); } });
    cell(4, () => { x.fillStyle = '#7d7464'; x.fillRect(123, 200, 10, 56); for (let i = 0; i < 1500; i++) { const y = 8 + rnd() * 222, t = y / 230, w = 44 * Math.sin(Math.min(1, t * 1.25 + .1) * 2.3); leaf(128 + (rnd() + rnd() - 1) * w, y, 4 + rnd() * 5, 78, 25 + rnd() * 12); } });
    cell(5, () => { for (let i = 0; i < 130; i++) { const a = 128 + (rnd() - .5) * 150, l = 90 + rnd() * 140, b = (rnd() - .5) * 90; x.strokeStyle = `hsl(${62 + rnd() * 26},${30 + rnd() * 16}%,${30 + rnd() * 22}%)`; x.lineWidth = 3 + rnd() * 3; x.beginPath(); x.moveTo(a, 256); x.quadraticCurveTo(a + b * .2, 256 - l * .6, a + b, 256 - l); x.stroke(); } });
    cell(1, () => { for (let i = 0; i < 420; i++) leaf(128 + (rnd() - .5) * 190, 256 - rnd() * 120, 8 + rnd() * 9, 92, 22 + rnd() * 14); for (let i = 0; i < 46; i++) { const a = 128 + (rnd() - .5) * 170, l = 110 + rnd() * 128, b = a + (rnd() - .5) * 60; x.strokeStyle = `hsl(${84 + rnd() * 16},${36 + rnd() * 14}%,${24 + rnd() * 16}%)`; x.lineWidth = 3 + rnd() * 2; x.beginPath(); x.moveTo(a, 256); x.quadraticCurveTo(a, 256 - l * .6, b, 256 - l); x.stroke(); for (let k = 0; k < 9; k++) { x.fillStyle = `hsl(${48 + rnd() * 8},96%,${50 + rnd() * 14}%)`; x.beginPath(); x.arc(b + (rnd() - .5) * 26, 256 - l + rnd() * 34, 5 + rnd() * 5, 0, 7); x.fill(); } } });
    cell(6, () => { x.fillStyle = '#5b4837'; x.fillRect(0, 0, S, S); for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${rnd() > .5 ? '30,22,14' : '140,118,92'},.3)`; x.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 4, 14 + rnd() * 40); } });
    cell(7, () => { for (let i = 0; i < 900; i++) { const a = rnd() * 3.14, r = Math.sqrt(rnd()) * 118; leaf(128 + Math.cos(a) * r, 250 - Math.sin(a) * r * .9, 5 + rnd() * 6, 72, 26 + Math.sin(a) * r / 118 * 14); } });
  });
  // photo-like trees come from data/tex/trees.webp (rendered from detailed models); grass and bushes are drawn above. Cells: 0,1 cedar, 2,3 broadleaf, 4 acacia, 5 grass, 7 bush
  const w = 2048, h = 1024, big = canvas(w, h, () => { }), X = big.getContext('2d', { willReadFrequently: true }), o = new Uint8Array(w * h * 4), avg = [[44, 56, 38], [150, 140, 50], [84, 94, 52], [84, 94, 52], [96, 104, 64], [120, 124, 68], [226, 172, 188], [92, 100, 56]];
  const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
  t.build = img => { X.clearRect(0, 0, w, h); for (const [from, to] of img ? [[1, 1], [5, 5], [7, 7]] : [[2, 0], [1, 1], [3, 2], [3, 3], [3, 4], [5, 5], [3, 6], [7, 7]]) X.drawImage(c, from % 4 * S, (from >> 2) * S, S, S, to % 4 * 512, (to >> 2) * 512, 512, 512); if (img) { X.drawImage(img, 0, 0); blossom(X); if (rich) lobes(X); } const d = X.getImageData(0, 0, w, h).data; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, q = ((h - 1 - j) * w + i) * 4, m = rich && img && j < 512 && i >> 9 === 1 ? j > 255 ? avg[0] : i > 767 ? [226, 196, 204] : avg[2] : avg[(j >> 9) * 4 + (i >> 9)], a = d[k + 3]; for (let n = 0; n < 3; n++) o[q + n] = a > 40 ? d[k + n] : m[n]; o[q + 3] = a; } t.needsUpdate = true; };
  t.build(); t.load = () => new Promise(r => { const i = new Image(); i.onload = () => { t.build(i); r(); }; i.onerror = r; i.src = 'data/tex/trees.webp'; }); return t;
}
// an apricot tree in flower, painted over the picture of the green tree: the shape and the shade of every leaf stay, the wood too
function blossom(X) {
  const I = X.getImageData(1024, 0, 512, 512), d = I.data; for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) { const k = (j * 512 + i) * 4; if (d[k + 3] < 20) continue; const r = d[k], g = d[k + 1], b = d[k + 2], leaf = Math.min(1, Math.max(0, (g - r * 1.0) / 9)), L = Math.min(1, Math.max(0, ((r + g + b) / 3 - 26) / 76)), n = Math.sin(i * .19 + Math.sin(j * .13) * 2) * Math.sin(j * .17 + 1) * .1, q = Math.min(1, L * 1.1 + n + .12), F = [146 + 100 * q, 118 + 118 * q, 126 + 112 * q]; for (let c = 0; c < 3; c++) d[k + c] = d[k + c] * (1 - leaf) + F[c] * leaf; }
  X.clearRect(1024, 512, 512, 512); X.putImageData(I, 1024, 512);
}
// single bunches of leaves and one pine bough, cut out of the tree pictures. They stand all around the crown of a near tree
function lobes(X) {
  X.clearRect(512, 0, 512, 512); const c = X.canvas, cut = (sx, sy, sw, sh, dx, dy, w, h, soft) => { const t = canvas(w, h, x => { x.drawImage(c, sx, sy, sw, sh, 0, 0, w, h); const I = x.getImageData(0, 0, w, h), d = I.data; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = (i / w - .5) * 2, v = (j / h - .5) * 2, a = Math.atan2(v, u), e = soft ? Math.hypot(u, v) + .16 * Math.sin(a * 5 + 1) + .1 * Math.sin(a * 11) + (Math.sin(i * .9) * Math.sin(j * .8)) * .1 : u < -.9 ? 0 : 0; if (e > .86) d[(j * w + i) * 4 + 3] = 0; } x.putImageData(I, 0, 0); }); X.drawImage(t, dx, dy); };
  cut(1090, 40, 230, 230, 512, 0, 256, 256, 1); cut(1090, 552, 230, 230, 768, 0, 256, 256, 1); cut(262, 226, 246, 104, 512, 256, 512, 256, 0);
}
// light goes round and through leaves and grass: they glow when the sun is behind them and have no hard dark side
export const leafy = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_lambert_pars_fragment>', THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;', 'float nl=dot(geometryNormal,directLight.direction), th=pow(saturate(dot(-geometryViewDir,directLight.direction)),3.);\n\tvec3 irradiance=(saturate((nl+.35)/1.35)+vec3(.92,1.05,.62)*(.14*saturate(.4-nl)+.42*th)*(1.-smoothstep(.22,.5,material.diffuseColor.b)))*directLight.color;')); };
export function plants(rich = false) {
  const o = {}, V = THREE.Vector3; class Tree {
    constructor() { this.p = []; this.n = []; this.u = []; }
    // card: base centre, along (height) vector, across vector, atlas cell, normal origin
    card(b, up, ac, cell, c0) { const e = 6 / 256, u0 = (cell % 4 + e) / 4, u1 = (cell % 4 + 1 - e) / 4, v0 = (cell < 4 ? 1 : 0) / 2 + e / 2, v1 = v0 + .5 - e, q = [[-.5, 0, u0, v0], [.5, 0, u1, v0], [.5, 1, u1, v1], [-.5, 1, u0, v1]].map(([a, t, u, v]) => [new V().copy(b).addScaledVector(ac, a).addScaledVector(up, t), u, v]); for (const i of [0, 1, 2, 0, 2, 3]) { const [p, u, v] = q[i], n = new V().copy(p).sub(c0); n.normalize(); n.y += .35; n.normalize(); this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); } }
    // card from any part of the picture: uv = [left, bottom, right, top] in pixels of the 2048 x 1024 sheet, y down
    piece(b, up, ac, [x0, y0, x1, y1], c0, ny = .35) { const u0 = x0 / 2048, u1 = x1 / 2048, v0 = 1 - y0 / 1024, v1 = 1 - y1 / 1024, q = [[-.5, 0, u0, v0], [.5, 0, u1, v0], [.5, 1, u1, v1], [-.5, 1, u0, v1]].map(([a, t, u, v]) => [new V().copy(b).addScaledVector(ac, a).addScaledVector(up, t), u, v]); for (const i of [0, 1, 2, 0, 2, 3]) { const [p, u, v] = q[i], n = new V().copy(p).sub(c0).normalize(); n.y += ny; n.normalize(); this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); } }
    // bunches of leaves on the outside of an egg-shaped crown
    crown(n, y, rx, ry, s, uv) { const c0 = new V(0, y - ry * .3, 0); for (let i = 0; i < n; i++) { const t = (i + .5) / n, h = 1 - 1.75 * t, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - h * h)), k = .72 + .22 * Math.sin(i * 7.3), p = new V(Math.cos(a) * r * rx * k, y + h * ry * k, Math.sin(a) * r * rx * k), out = new V(Math.cos(a) * r, h * .7, Math.sin(a) * r).normalize(), ac = new V(-out.z, .25 * Math.sin(i * 3.1), out.x).normalize(), up = new V().crossVectors(out, ac).normalize(), z = s * (.8 + .4 * Math.abs(Math.sin(i * 5.7))); up.multiplyScalar(up.y < 0 ? -z : z); ac.multiplyScalar(z); p.addScaledVector(up, -.5); this.piece(p, up, ac, uv, c0); } }
    // boughs in rings around the trunk, each hanging a little
    boughs(H, R, rows) { for (let k = 0; k < rows; k++) { const t = k / (rows - 1), y = H * (.17 + .74 * t), r = R * (1 - t * .86), n = k > rows - 3 ? 3 : 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + k * 1.3, d = new V(Math.cos(a), -.2 + t * .3, Math.sin(a)).normalize(), side = new V(-Math.sin(a), .35 * (i % 2 ? 1 : -1), Math.cos(a)).normalize(), c = new V(0, y - H * .05, 0), w = r * .62, b = new V(0, y, 0).addScaledVector(d, r * .5).addScaledVector(side, -w / 2); this.piece(b, side.multiplyScalar(w), d.multiplyScalar(r), [514, 510, 1022, 258], c, .6); } } }
    trunk(r0, r1, h) { const g = new THREE.CylinderGeometry(r1, r0, h, 6, 1, true).toNonIndexed(), a = g.attributes; for (let i = 0; i < a.position.count; i++) { this.p.push(a.position.getX(i), a.position.getY(i) + h / 2 - .4, a.position.getZ(i)); this.n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); this.u.push((2.1 + a.uv.getX(i) * .8) / 4, .05 + a.uv.getY(i) * .4); } }
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); return g; }
  }
  const cross = (cell, w, h, n = 2) => { const t = new Tree(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI; t.card(new V(0, -.2, 0), new V(0, h, 0), new V(Math.cos(a) * w, 0, Math.sin(a) * w), cell, new V(0, h * .35, 0)); } return t.geo(); };
  const tree = (w, h, cells, n) => { const t = new Tree(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI; t.card(new V(0, -.15, 0), new V(0, h, 0), new V(Math.cos(a) * w, 0, Math.sin(a) * w), cells[i % cells.length], new V(0, h * .3, 0)); } return t.geo(); };
  const full = (w, h, cells, more) => { const t = new Tree(); for (let i = 0; i < 2; i++) { const a = i / 2 * Math.PI + .3; const o = [-.02, 0, -.027, .01, 0, 0, -.027][cells[i % cells.length]] * w; t.card(new V(Math.cos(a) * o, -.15, Math.sin(a) * o), new V(0, h, 0), new V(Math.cos(a) * w, 0, Math.sin(a) * w), cells[i % cells.length], new V(0, h * .3, 0)); } more(t); return t.geo(); };
  o.pine = tree(7.4, 14, [0], 4); o.pine2 = tree(5.6, 10.6, [0], 2); o.leaf = tree(6.2, 8.2, [2, 3], 4); o.leaf2 = tree(6.2, 8.2, [2, 3], 2); o.poplar = tree(3.5, 12.5, [2, 3], 4); o.poplar2 = tree(3.5, 12.5, [2, 3], 2); o.acacia = tree(7.6, 5.4, [4], 3); o.acacia2 = tree(7.6, 5.4, [4], 2);
  o.bloom = tree(6.4, 5.8, [6], 4); o.bloom2 = tree(6.4, 5.8, [6], 2); o.flower = cross(1, .9, .6, 3); o.bush = cross(7, 2, 1.3, 3); o.grass = cross(5, .9, .62, 2);
  if (rich) { const L = [514, 254, 766, 2], B = [770, 254, 1022, 2]; o.leaf = full(6.2, 8.2, [2, 3], t => t.crown(20, 5.35, 2.7, 2.5, 2.5, L)); o.poplar = full(3.5, 12.5, [2, 3], t => t.crown(20, 7.6, 1.25, 4.3, 2.1, L)); o.bloom = full(6.4, 5.8, [6], t => t.crown(20, 3.8, 2.7, 1.8, 2.2, B)); o.pine = full(7.4, 14, [0], t => t.boughs(14, 3.7, 8)); }
  const jig = (g, a) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = (Math.sin(p.getX(i) * 9.1 + p.getY(i) * 4.7) + Math.sin(p.getZ(i) * 17.3 + p.getY(i) * 11) * .6) * a; p.setXYZ(i, p.getX(i) * (1 + k), p.getY(i) * (1 + k * .4), p.getZ(i) * (1 + k)); } g.computeVertexNormals(); return g; };
  const m = new Mold(), rg = new THREE.IcosahedronGeometry(1, rich ? 5 : 3); { // a boulder: a ball broken along flat faces, the edges worn round
    const p = rg.attributes.position, v = new THREE.Vector3(), cut = Array.from({ length: 13 }, (_, k) => { const y = 1 - (k + .5) / 6.5, r = Math.sqrt(1 - y * y), a = k * 2.4 + Math.sin(k * 7.3) * .5; return [new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), .56 + (Math.sin(k * 12.9) * .5 + .5) * .34]; });
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let r = 1.02; for (const [n, d] of cut) { const c = v.dot(n); if (c > .2) { const q = d / c, h = Math.max(0, .07 - Math.abs(r - q)) / .07; r = Math.min(r, q) - h * h * .01; } } r *= 1 + .03 * Math.sin(v.x * 11 + v.y * 5) * Math.sin(v.z * 13 - v.y * 7) + .014 * Math.sin(v.x * 29 + v.z * 23) * Math.sin(v.y * 31); p.setXYZ(i, v.x * r * 1.2, v.y * r * .85, v.z * r); }
    rg.computeVertexNormals(); const N = rg.attributes.normal, K = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(q => Math.round(q * 500)).join(); for (let i = 0; i < p.count; i++) { const k = key(i), t = K.get(k) || [0, 0, 0]; t[0] += N.getX(i); t[1] += N.getY(i); t[2] += N.getZ(i); K.set(k, t); }
    for (let i = 0; i < p.count; i++) { const t = K.get(key(i)); v.set(...t).normalize(); v.x += N.getX(i) * .8; v.y += N.getY(i) * .8; v.z += N.getZ(i) * .8; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  } m.add(rg, '#8b7d6d', 0, .35, 0); o.rock = m.mesh(null).geometry;
  o.mat = new THREE.MeshLambertMaterial({ map: atlas(rich), alphaTest: .42, side: THREE.DoubleSide, alphaToCoverage: true });
  o.mat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;').replace('#include <common>', '#include <common>\nvarying vec3 vTi;').replace('#include <map_fragment>', '#include <map_fragment>\nif(diffuseColor.g>diffuseColor.r*1.02) diffuseColor.rgb*=vTi*1.22; else if(diffuseColor.b<.3) { float lu=dot(diffuseColor.rgb,vec3(.35,.5,.15)); diffuseColor.rgb=mix(vec3(lu)*vec3(.82,.97,.86),diffuseColor.rgb,.1); }'); leafy(s);
    // no two trees have quite the same green
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTi;').replace('#include <begin_vertex>', `#include <begin_vertex>
vTi=vec3(1.);
#ifdef USE_INSTANCING
{ vec2 q=instanceMatrix[3].xz; float a=fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453), b=fract(sin(dot(q,vec2(39.346,11.135)))*24634.6345); vTi=mix(vec3(.82,.9,.72),vec3(1.34,1.14,.86),a)*(.82+.4*b)*mix(.72,1.12,smoothstep(-.3,.9,normal.y)); }
#endif`);
  };
  return o;
}
export function sheepGeo() { const m = new Mold(), g = new THREE.IcosahedronGeometry(.42, 1); g.scale(1.35, .95, .9); m.add(g, '#ece6d8', 0, .68, 0); m.box(.3, .26, .22, '#3a332c', .66, .86); for (const x of [-.3, .3]) for (const z of [-.18, .18]) m.box(.08, .45, .08, '#3a332c', x, .22, z); return m.mesh(null).geometry; }

/* ---- surface textures ---- */
export function surfaces() {
  const o = {}, W = 512, H = 1024;
  const grain = (x, n, cols, s) => { for (let i = 0; i < n; i++) { x.fillStyle = cols[rnd() * cols.length | 0]; const r = rnd() * s + .5; x.fillRect(rnd() * W, rnd() * H, r, r); } };
  // the drawing spans the paved width plus 1.2 m of gravel on each side; 18 m long
  const road = (hw, base, f) => tex(canvas(W, H, x => {
    const X = m => (m + hw + 1.2) / (2 * hw + 2.4) * W; x.fillStyle = '#8f8169'; x.fillRect(0, 0, W, H); grain(x, 9000, ['rgba(176,162,136,.5)', 'rgba(110,98,80,.45)', 'rgba(190,178,154,.4)'], 2.6);
    x.fillStyle = base; x.beginPath(); const e = hw < 4 ? 4 : 0; x.moveTo(X(-hw), 0); for (let y = 0; y <= H; y += 32) x.lineTo(X(-hw) + Math.sin(y / H * 6.283 * 3) * e + Math.sin(y / H * 6.283 * 7) * e * .6, y); for (let y = H; y >= 0; y -= 32) x.lineTo(X(hw) + Math.sin(y / H * 6.283 * 4 + 1) * e + Math.cos(y / H * 6.283 * 9) * e * .6, y); x.fill();
    x.save(); x.clip(); grain(x, 60000, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.09)', 'rgba(150,152,156,.07)'], 1.5); f(x, X); x.restore();
  }));
  const wear = (x, X, at) => { for (const m of at) { const g = x.createLinearGradient(X(m - .5), 0, X(m + .5), 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X(m - .5), 0, X(m + .5) - X(m - .5), H); } };
  const cracks = (x, n) => { x.lineWidth = 2; for (let i = 0; i < n; i++) { x.strokeStyle = 'rgba(20,18,16,.5)'; x.beginPath(); let a = rnd() * W, b = rnd() * H * .8 + 60; x.moveTo(a, b); for (let k = 0; k < 7; k++) x.lineTo(a += (rnd() - .5) * 60, b += rnd() * 18); x.stroke(); } };
  // mended squares of newer tar and broken edges, like real repairs
  const patch = (x, n) => { x.save(); x.filter = 'blur(5px)'; for (let i = 0; i < n; i++) { const w = 60 + rnd() * 90, h = 110 + rnd() * 220, a = 70 + rnd() * (W - 180 - w), b = 40 + rnd() * (H - 90 - h); x.fillStyle = rnd() > .4 ? 'rgba(16,17,20,.16)' : 'rgba(150,148,142,.07)'; x.beginPath(); x.moveTo(a, b); for (let k = 1; k <= 6; k++) x.lineTo(a + w * k / 6, b + (rnd() - .5) * 14); for (let k = 1; k <= 8; k++) x.lineTo(a + w + (rnd() - .5) * 12, b + h * k / 8); for (let k = 5; k >= 0; k--) x.lineTo(a + w * k / 6, b + h + (rnd() - .5) * 14); x.closePath(); x.fill(); } x.restore(); };
  o[0] = road(5.75, '#4f5051', (x, X) => { wear(x, X, [-1.7, -.1, 1.95, 3.55]); });
  o[1] = road(4.3, '#4c4c4d', (x, X) => { wear(x, X, [-2.9, -1.3, 1.3, 2.9]); patch(x, 1); });
  o[2] = road(3.4, '#535250', (x, X) => { wear(x, X, [-2.4, -1, 1, 2.4]); patch(x, 2); cracks(x, 5); });
  o[3] = road(3.6, '#575550', (x, X) => { wear(x, X, [-2.5, -1, 1, 2.5]); patch(x, 3); cracks(x, 10); });
  o[4] = road(4.3, '#434447', (x, X) => { wear(x, X, [-2.9, -1.3, 1.3, 2.9]); });
  o[7] = road(3.9, '#4e4f50', (x, X) => { wear(x, X, [-1, 1]); });
  o[8] = road(3, '#575551', (x, X) => { wear(x, X, [-1.6, 1.6]); patch(x, 2); cracks(x, 6); });
  o[5] = tex(canvas(W, H, x => { x.fillStyle = '#94846a'; x.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { x.fillStyle = ['rgba(176,162,136,.5)', 'rgba(118,104,84,.45)', 'rgba(190,178,154,.4)', 'rgba(96,84,68,.4)'][rnd() * 4 | 0]; const r = .8 + rnd() * rnd() * 4; x.beginPath(); x.ellipse(rnd() * W, rnd() * H, r, r * .8, rnd() * 3, 0, 7); x.fill(); } for (const m of [.3, .42, .6, .72]) { const g = x.createLinearGradient(W * (m - .05), 0, W * (m + .05), 0); g.addColorStop(0, 'rgba(70,58,42,0)'); g.addColorStop(.5, 'rgba(70,58,42,.4)'); g.addColorStop(1, 'rgba(70,58,42,0)'); x.fillStyle = g; x.fillRect(W * (m - .05), 0, W * .1, H); } for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(66,54,40,.45)'; x.beginPath(); x.ellipse(90 + rnd() * (W - 180), 70 + rnd() * (H - 140), 14 + rnd() * 34, 12 + rnd() * 34, 0, 0, 7); x.fill(); } }));
  // the jeep track: loose stones and dust, two deep wheel ruts, a rough ridge between them
  o[9] = tex(canvas(W, H, x => { x.fillStyle = '#8d7c63'; x.fillRect(0, 0, W, H); for (let i = 0; i < 12000; i++) { x.fillStyle = ['rgba(186,170,142,.5)', 'rgba(104,90,70,.5)', 'rgba(206,194,170,.4)', 'rgba(78,68,54,.45)'][rnd() * 4 | 0]; const r = .8 + rnd() * rnd() * 5; x.beginPath(); x.ellipse(rnd() * W, rnd() * H, r, r * .75, rnd() * 3, 0, 7); x.fill(); }
    for (const m of [.355, .645]) for (const [w, a] of [[.085, .3], [.05, .42]]) { x.fillStyle = `rgba(84,68,48,${a})`; x.beginPath(); const e = (y, s) => W * (m + s * w) + (Math.sin(y / H * 6.283 * 2 + m * 9) * 9 + Math.sin(y / H * 6.283 * 5 + s) * 5); x.moveTo(e(0, -1), 0); for (let y = 0; y <= H; y += 16) x.lineTo(e(y, -1), y); for (let y = H; y >= 0; y -= 16) x.lineTo(e(y, 1), y); x.fill(); }
    for (let i = 0; i < 420; i++) { const a = rnd() * W, b = rnd() * H, r = 2.5 + rnd() * rnd() * 11; x.fillStyle = 'rgba(50,42,32,.5)'; x.beginPath(); x.ellipse(a + r * .25, b + r * .35, r, r * .8, 0, 0, 7); x.fill(); x.fillStyle = ['#a99a80', '#988a74', '#b8ab93', '#857862'][i % 4]; x.beginPath(); x.ellipse(a, b, r, r * .72, rnd() * 3, 0, 7); x.fill(); } }));
  o[6] = road(5.2, '#525150', (x, X) => { wear(x, X, [-3.4, -1.7, 1.7, 3.4]); patch(x, 2); cracks(x, 3); });
  // building fronts: one bay x one floor
  const nz = (s, f) => tex(canvas(s, s, x => { const im = x.createImageData(s, s), d = im.data; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const v = f(i, j, s), k = (j * s + i) * 4; d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; d[k + 3] = 255; } x.putImageData(im, 0, 0); }), true, false);
  const R = new Float32Array(65536).map(rnd), vn = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, r = (a, b) => R[((b % p + p) % p) * 256 + (a % p + p) % p], s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (r(i, j) * (1 - s) + r(i + 1, j) * s) * (1 - t) + (r(i, j + 1) * (1 - s) + r(i + 1, j + 1) * s) * t; };
  const fb = (i, j, s) => { let a = 0, w = .5; for (let p = 8; p <= 128; p *= 2) { a += w * vn(i / s * p, j / s * p, p); w *= .55; } return a / 1.05; };
  o.noise = nz(256, (i, j, s) => { const a = fb(i, j, s) * 255, b = vn(i / s * 128, j / s * 128, 128) * 255; return [a, b, (a + b) / 2]; });
  o.wave = nz(256, (i, j, s) => { const a = fb(i, j, s), b = fb(i + 1, j, s), c = fb(i, j + 1, s); return [128 + (b - a) * 1500, 128 + (c - a) * 1500, 255].map(v => Math.max(0, Math.min(255, v))); });
  return o;
}
