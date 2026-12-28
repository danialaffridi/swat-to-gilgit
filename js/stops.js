// Places to stop beside the road: petrol pumps with a tuck shop, and chai dhabas in the mountains.
// Everything is built around the middle of the yard: x = along the road, y = up, z = across (the yard lies on the left, at minus z).
import * as THREE from 'three';
import { Boxes, Mold, M, canvas, tex, vehicle } from './models.js';

const FONT = 'Overpass,"Readex Pro",Arial,sans-serif', BRAND = { 'MARKHOR PETROLEUM': ['#c8201f', '#ffc61a'], 'KARAKORAM FUELS': ['#0b6b3f', '#f5d327'], 'INDUS PETROLEUM': ['#0d4fa3', '#ffffff'] };
const lin = c => { const k = new THREE.Color(c); return [k.r * 255, k.g * 255, k.b * 255]; }, cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, n = 10) => new THREE.SphereGeometry(r, n, 7);

// walls that use the building pictures (same picture numbers as in houses())
class Wall {
  constructor() { this.P = []; this.U = []; this.C = []; this.N = []; }
  quad(v, n, l, c, uv) { for (const k of [0, 1, 2, 0, 2, 3]) { this.P.push(...v[k]); this.U.push(...uv[k]); this.C.push(c[0], c[1], c[2], l); this.N.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); } }
  face(ax, az, bx, bz, y0, y1, l, c, pic) { const L = Math.hypot(bx - ax, bz - az) || 1, u = pic ? 1 : L / 3, v0 = pic ? pic[0] : 0, v1 = pic ? pic[1] : (y1 - y0) / 3; this.quad([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [-(bz - az) / L, 0, (bx - ax) / L], l, c, [[0, v0], [u, v0], [u, v1], [0, v1]]); }
  box(x0, x1, z0, z1, y0, y1, l, c, top = l, tc = c) { this.face(x0, z1, x1, z1, y0, y1, l, c); this.face(x1, z1, x1, z0, y0, y1, l, c); this.face(x1, z0, x0, z0, y0, y1, l, c); this.face(x0, z0, x0, z1, y0, y1, l, c); this.quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], top, tc, [[x0 / 3, z1 / 3 + 40], [x1 / 3, z1 / 3 + 40], [x1 / 3, z0 / 3 + 40], [x0 / 3, z0 / 3 + 40]]); }
  // a sloping sheet roof: front edge at z1, back edge at z0
  roof(x0, x1, z0, z1, y0, y1, c) { const n = Math.hypot(y0 - y1, z1 - z0); this.quad([[x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0]], [0, (z1 - z0) / n, (y0 - y1) / n], 7, c, [[x0 / 3, 0], [x1 / 3, 0], [x1 / 3, n / 3], [x0 / 3, n / 3]]); }
  mesh(mat) { const n = this.P.length / 3, g = new THREE.BufferGeometry(), A = THREE.BufferAttribute; g.setAttribute('position', new A(new Float32Array(this.P), 3)); g.setAttribute('uv', new A(new Float32Array(this.U), 2)); g.setAttribute('color', new A(new Uint8Array(this.C), 4, true)); g.setAttribute('normal', new A(new Int8Array(this.N), 4, true)); g.setAttribute('wq', new A(new Float32Array(n * 2), 2)); g.setAttribute('wk', new A(new Uint8Array(n * 4), 4)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
}

// a man in shalwar kameez, standing or sitting; a = where he looks (0 = along the road)
export function man(m, x, y, z, a, o = {}) {
  const c = Math.cos(a), s = Math.sin(a), col = o.c || '#cfc6b0', sit = o.sit, h = sit ? y + sit - .52 : y, put = (g, k, u, v, w, rx = 0, rz = 0) => { g = g.toNonIndexed(); g.rotateX(rx); g.rotateZ(rz); m.add(g, k, x + u * c + w * s, h + v, z - u * s + w * c, a); }, skin = o.skin || '#a87a58';
  for (const q of [-1, 1]) {
    if (sit) { put(cyl(.095, .085, .44, 8), col, .24, .56, q * .11, 0, Math.PI / 2 - .1); put(cyl(.09, .06, .46, 8), col, .46, .33, q * .12, 0, .1); put(new THREE.BoxGeometry(.25, .08, .1), '#3a2a20', .52, .06, q * .12); }
    else { put(cyl(.1, .065, .62, 8), col, 0, .36, q * .1); put(new THREE.BoxGeometry(.26, .08, .1), '#3a2a20', .05, .04, q * .1); }
    if (o.work) { put(cyl(.055, .045, .34, 7), col, .1, 1.2, q * .23, q * .1, .7); put(cyl(.042, .035, .3, 7), skin, .31, 1.09, q * .2, 0, 1.45); } else { put(cyl(.055, .045, .33, 7), col, .02, 1.21, q * .24, -q * .16); put(cyl(.045, .035, .3, 7), sit ? skin : col, sit ? .16 : .06, sit ? .95 : .92, q * .26, 0, sit ? .9 : .25); }
  }
  put(cyl(.2, sit ? .23 : .27, sit ? .62 : .82, 12), col, 0, sit ? .86 : .92, 0); put(ball(.2, 12).scale(.8, .42, 1.18), col, 0, sit ? 1.17 : 1.33, 0); if (o.vest) put(cyl(.215, .235, .5, 12), o.vest, 0, 1.12, 0);
  const t = sit ? 1.2 : 1.36; put(cyl(.055, .065, .14, 8), skin, 0, t + .04, 0); put(ball(.108, 12).scale(1, 1.18, .88), skin, .015, t + .2, 0); if (o.beard) put(ball(.085, 9).scale(.8, .9, .85), '#2a211c', .05, t + .125, 0); else put(new THREE.BoxGeometry(.02, .016, .08), '#241a16', .115, t + .165, 0); put(ball(.03, 6), skin, .118, t + .195, 0);
  if (o.cap === 'pakol') { put(cyl(.125, .14, .07, 14), '#a08662', 0, t + .3, 0); put(cyl(.145, .15, .04, 14), '#8d7452', 0, t + .265, 0); } else if (o.cap) put(cyl(.1, .112, .09, 12), o.cap, 0, t + .3, 0); else put(ball(.112, 12).scale(1, .75, .94), '#1c1715', -.015, t + .25, 0);
}
// rope bed with a bright cushion
export function charpai(m, x, y, z, a, k) {
  const c = Math.cos(a), s = Math.sin(a), at = (g, col, u, v, w) => m.add(g, col, x + u * c + w * s, y + v, z - u * s + w * c, a), wood = '#5c3a22'; for (const u of [-.95, .95]) for (const w of [-.48, .48]) { at(cyl(.045, .035, .52, 8), wood, u, .26, w); at(ball(.055, 7), '#c2183a', u, .53, w); }
  for (const w of [-.48, .48]) at(new THREE.BoxGeometry(1.9, .06, .06), wood, 0, .43, w); for (const u of [-.95, .95]) at(new THREE.BoxGeometry(.06, .06, .96), wood, u, .43, 0); at(new THREE.BoxGeometry(1.86, .035, .92), '#d9c79a', 0, .44, 0); for (let i = -4; i < 5; i++) at(new THREE.BoxGeometry(.03, .012, .92), '#a88f5d', i * .2, .462, 0);
  at(new THREE.CapsuleGeometry(.12, .6, 3, 9).rotateX(Math.PI / 2), ['#c2183a', '#17508c', '#1f8f5a', '#e08a1c'][k % 4], -.72, .57, 0); at(new THREE.BoxGeometry(1.1, .05, .8), ['#7a1f3a', '#123f5c', '#5c2d6e', '#8a3b12'][k % 4], .25, .478, 0);
}
export function glass(m, x, y, z) { m.add(cyl(.036, .028, .085, 14), '#b9703a', x, y + .046, z); m.add(cyl(.039, .03, .012, 14), '#d9d4c8', x, y + .006, z); m.add(cyl(.0365, .0365, .004, 14), '#d39a62', x, y + .09, z); m.add(new THREE.TorusGeometry(.0385, .0022, 5, 18).rotateX(Math.PI / 2), '#f4f1ea', x, y + .102, z); }
export function kettle(m, x, y, z, k = 1, col = '#c9ced2') { m.add(ball(.15 * k, 14).scale(1, .85, 1), col, x, y + .13 * k, z); m.add(cyl(.07 * k, .09 * k, .04 * k, 12), '#8c9297', x, y + .26 * k, z); m.add(ball(.022 * k, 7), '#2a2320', x, y + .3 * k, z); m.add(cyl(.018 * k, .035 * k, .2 * k, 8).rotateZ(-.8), col, x + .19 * k, y + .17 * k, z); m.add(new THREE.TorusGeometry(.13 * k, .012 * k, 6, 16, Math.PI), '#2a2320', x, y + .24 * k, z); }
export function table(m, x, y, z, w = 1, d = .6, h = .5, col = '#7a4f2c') { m.add(new THREE.BoxGeometry(w, .045, d), col, x, y + h, z); for (const u of [-1, 1]) for (const v of [-1, 1]) m.add(new THREE.BoxGeometry(.05, h, .05), '#4c2f1a', x + u * (w / 2 - .05), y + h / 2, z + v * (d / 2 - .05)); }
export function chair(m, x, y, z, a, col) { const c = Math.cos(a), s = Math.sin(a), at = (g, u, v, w) => m.add(g, col, x + u * c + w * s, y + v, z - u * s + w * c, a); at(new THREE.BoxGeometry(.46, .04, .46), 0, .43, 0); at(new THREE.BoxGeometry(.04, .46, .44), -.23, .68, 0); for (const u of [-.2, .2]) for (const w of [-.2, .2]) at(cyl(.022, .02, .43, 6), u, .21, w); for (const w of [-.23, .23]) { at(new THREE.BoxGeometry(.4, .03, .04), .01, .64, w); at(new THREE.BoxGeometry(.03, .2, .03), .19, .54, w); } }

export function board(G, w, h, x, y, z, ry, c, glow = .25) { const t = tex(c, false), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: glow })); m.userData.tex = t; m.position.set(x, y, z); m.rotation.y = ry; G.add(m); return m; }
export const fit = (x, t, w, size, wt = 700) => { x.font = `${wt} ${size}px ${FONT}`; const m = x.measureText(t).width; if (m > w) x.font = `${wt} ${size * w / m}px ${FONT}`; };
// painted dhaba board in truck-art colours
export const dhabaBoard = (name, sub) => canvas(1024, 256, (x, W, H) => {
  x.fillStyle = '#a5122b'; x.fillRect(0, 0, W, H); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); x.fillStyle = '#f4b81c'; x.fillRect(0, 0, W, 20); x.fillRect(0, H - 20, W, 20); for (let i = 0; i < 32; i++) { x.fillStyle = ['#0c7f86', '#fff', '#1f8f5a', '#d9488f'][i % 4]; for (const y of [10, H - 10]) { x.beginPath(); x.arc(i * 32 + 16, y, 7, 0, 7); x.fill(); } }
  for (const [u, d] of [[70, 1], [W - 70, -1]]) { x.save(); x.translate(u, 128); x.scale(d, 1); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-34, -22); x.lineTo(30, -22); x.quadraticCurveTo(28, 40, 6, 42); x.lineTo(-10, 42); x.quadraticCurveTo(-32, 40, -34, -22); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.arc(32, 2, 15, -1.3, 1.5); x.stroke(); x.strokeStyle = '#f4b81c'; x.lineWidth = 6; for (const q of [-16, 0, 16]) { x.beginPath(); x.moveTo(q, -34); x.quadraticCurveTo(q + 9, -46, q, -56); x.quadraticCurveTo(q - 9, -66, q, -76); x.stroke(); } x.restore(); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2b0a10'; fit(x, name, W - 260, 118, 700); x.fillText(name, W / 2 + 4, 106); x.fillStyle = '#ffe27a'; x.fillText(name, W / 2, 101); x.fillStyle = '#fff'; fit(x, sub, W - 340, 44); x.fillText(sub, W / 2, 188); x.fillStyle = g; x.fillRect(0, 0, W, H);
});

export function buildStop(W, s, night) {
  const g = W.geo, o = g.at(s.i), G = new THREE.Group(), hw = o.hw, Z = l => -(hw + l), a = g.at(s.i - s.hl / 10), b = g.at(s.i + s.hl / 10), gr = (b.z - a.z) / (s.hl * 2), I = new THREE.Group(), m = new Mold(), gl = new Mold(), wl = new Wall(), P = s.k === 1, white = [255, 255, 255];
  G.stop = s;
  { // the yard itself follows the road
    const pos = [], nn = [], col = [], id = [], n = Math.ceil(s.hl / 4) * 2, L = [-.05, 1.2, s.D * .35, s.D * .7, s.D, s.D + 1.2], C = lin(P ? '#8d8b86' : '#a3937a'); for (let k = 0; k <= n; k++) { const u = (k / n * 2 - 1), e = Math.abs(u) === 1, q = g.at(s.i + u * (s.hl + 1) / 10); L.forEach((l, j) => { const la = -(q.hw + l), sink = j === 5 || e ? -.45 : .035; pos.push(q.x - o.x + q.dy * la, q.z - o.z + sink, -(q.y - o.y - q.dx * la)); nn.push(0, 1, 0); const v = (.9 + hash(k + s.i, j) * .16) / 255; col.push(C[0] * v, C[1] * v, C[2] * v); }); if (k) for (let j = 0; j < 5; j++) { const p = k * 6 + j; id.push(p - 6, p + 1, p - 5, p - 6, p, p + 1); } }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); h.setIndex(id); const q = new THREE.Mesh(h, P ? W.yMat : W.yMat2); q.receiveShadow = true; G.add(q);
    const bx = new Boxes(), line = (u0, u1, l, hy, w, f, y = 0) => { const N = Math.max(1, Math.round((u1 - u0) / 1.5)); for (let k = 0; k < N; k++) { const A = g.at(s.i + (u0 + (u1 - u0) * k / N) / 10), B = g.at(s.i + (u0 + (u1 - u0) * (k + 1) / N) / 10), p = q => [q.x - o.x - q.dy * (q.hw + l), q.z - o.z, -(q.y - o.y + q.dx * (q.hw + l))], c = p(A), d = p(B), D = Math.hypot(d[0] - c[0], d[2] - c[2]) || 1; bx.add((c[0] + d[0]) / 2, (c[1] + d[1]) / 2 + y + hy, (c[2] + d[2]) / 2, D / 2 + .01, hy, w, (d[0] - c[0]) / D, (d[2] - c[2]) / D, f(k), (d[1] - c[1]) / D); } };
    if (P) { line(-13, 13, 2.2, .09, .55, k => k % 2 ? '#f2c21b' : '#24262a'); line(-12.5, 12.5, 2.2, .06, .4, () => '#5f7a3a', .1); }
    // low wall at the back and at both ends of a dhaba yard, whitewashed stones
    else { line(-s.hl + .5, s.hl - .5, s.D - .1, .42, .18, k => k % 2 ? '#e9e2d2' : '#d8d0be', -.1); line(-s.hl + .4, s.hl - .4, s.D - .1, .05, .24, () => '#9a3324', .74); }
    const w = new THREE.Mesh(bx.geo(), P ? W.pMat : W.cMat); w.castShadow = w.receiveShadow = true; G.add(w);
  }
  if (P) pump(W, s, I, m, gl, wl, Z, white); else dhaba(W, s, I, m, gl, wl, Z, white, g, o);
  I.add(m.mesh(M.matte)); I.children[I.children.length - 1].receiveShadow = true; if (gl.p.length) { const q = gl.mesh(M.glow); q.castShadow = false; I.add(q); } if (wl.P.length) I.add(wl.mesh(W.bMat));
  I.rotation.set(0, Math.atan2(o.dy, o.dx), Math.atan(gr), 'YZX'); G.add(I); G.position.y = o.z; G.inner = I; I.updateMatrix();
  return W.place(G, o.x, o.y);
}

function pump(W, s, G, m, gl, wl, Z, white) {
  const [A, B] = BRAND[s.n], bx = (x, y, z, l, h, w, c) => m.box(l, h, w, c, x, y, z), c1 = Z(8.5), c2 = Z(14.5), mid = (c1 + c2) / 2, top = 5.7;
  // roof over the pumps, brand colour all round, lights under it
  bx(0, top + .55, mid, 19, 1.1, 14, '#f2f3f3'); for (const q of [-1, 1]) { bx(0, top + .55, mid + q * 7.03, 19.1, .74, .08, A); bx(q * 9.53, top + .55, mid, .08, .74, 14.1, A); bx(0, top + .1, mid + q * 7.04, 19.12, .12, .09, B); bx(q * 9.54, top + .1, mid, .09, .12, 14.12, B); }
  gl.box(18.9, .02, 13.9, '#b4babd', 0, top - .015, mid); for (const u of [-6, 0, 6]) for (const z of [c1 + .9, c2 - .9, mid]) gl.box(1.5, .04, .7, '#fffaf0', u, top - .02, z);
  const nm = canvas(1024, 72, (x, w, h) => { x.fillStyle = A; x.fillRect(0, 0, w, h); x.fillStyle = B; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, s.n, w - 80, 62); x.fillText(s.n, w / 2, h / 2 + 5); }); board(G, 10, .7, 0, top + .55, mid + 7.08, 0, nm, .5); board(G, 10, .7, -9.58, top + .55, mid, -Math.PI / 2, nm, .5);
  for (const z of [c1, c2]) {
    bx(0, .1, z, 12.4, .2, 1.2, '#b9b6ae'); for (const q of [-1, 1]) { bx(q * 6.15, .11, z, .12, .22, 1.24, '#f2c21b'); m.add(cyl(.09, .09, .8, 10), '#f2c21b', q * 5.8, .6, z); for (const y of [.55, .8]) m.add(cyl(.093, .093, .09, 10), '#24262a', q * 5.8, y, z); }
    for (const u of [-1.7, 1.7]) { bx(u, top / 2 + .1, z, .38, top, .38, '#e8eaea'); bx(u, 1.1, z, .42, 1, .42, A); }
    for (const u of [-4, 4]) { // one pump: two faces with a screen, buttons and two nozzles
      bx(u, 1.08, z, .95, 1.76, .52, '#f4f5f5'); bx(u, .42, z, .97, .42, .54, A); bx(u, 2.06, z, 1.02, .3, .58, A); bx(u, 1.9, z, 1.0, .05, .56, B);
      for (const q of [-1, 1]) { bx(u, 1.5, z + q * .27, .72, .42, .03, '#15181b'); for (const v of [1.6, 1.43]) gl.box(.46, .1, .035, '#9ff0c0', u - .06, v, z + q * .275); for (let k = 0; k < 6; k++) bx(u - .16 + k % 3 * .1, 1.13 - (k > 2 ? .09 : 0), z + q * .27, .07, .06, .03, '#c9ced2');
        for (const e of [-1, 1]) { bx(u + e * .53, 1.12, z + q * .12, .1, .34, .12, '#17181a'); m.add(cyl(.02, .02, .2, 7).rotateZ(.5 * e), '#8f9499', u + e * .6, .94, z + q * .12); m.add(new THREE.TorusGeometry(.3, .022, 6, 16, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI), '#17181a', u + e * .57, .85, z + q * .12 + q * .02); } }
    }
  }
  // tuck shop, tyre shop and prayer room behind
  const z0 = Z(27), z1 = Z(21), c = lin('#e6dccb'), st = [22, 23, 25, 22, 26, 19]; wl.box(-14, 13, z0, z1, -.6, 3.9, 31, c, 6, lin('#c4c0b8')); st.forEach((k, i) => { const x = -13.6 + i * 4.4; wl.face(x, z1 + .03, x + 4, z1 + .03, .02, 2.75, k, white, [0, 1]); }); bx(-.5, 3.02, z1 + .55, 27.4, .1, 1.2, '#d7d3ca'); bx(-.5, 3.98, (z0 + z1) / 2, 27.5, .16, 6.5, '#d7d3ca');
  board(G, 9.6, .8, -8.8, 3.52, z1 + .06, 0, canvas(1024, 85, (x, w, h) => { x.fillStyle = '#ffd22e'; x.fillRect(0, 0, w, h); x.fillStyle = '#b3141f'; x.textAlign = 'center'; x.textBaseline = 'middle'; const t = s.m.toUpperCase(); fit(x, t, w - 60, 72); x.fillText(t, w / 2, h / 2 + 6); }), .4); board(G, 7.6, .8, .6, 3.52, z1 + .06, 0, canvas(810, 85, (x, w, h) => { x.fillStyle = '#14532d'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, 'CHAI AND SNACKS', w - 60, 66); x.fillText('CHAI AND SNACKS', w / 2, h / 2 + 6); }), .4); board(G, 6.6, .8, 8.8, 3.52, z1 + .06, 0, canvas(700, 85, (x, w, h) => { x.fillStyle = '#1b1d20'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd22e'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, 'TYRE SHOP', w - 60, 66); x.fillText('TYRE SHOP', w / 2, h / 2 + 6); }), .4);
  // tyres, drums, air machine, plastic chairs
  for (let i = 0; i < 9; i++) m.add(new THREE.TorusGeometry(.26, .1, 8, 16).rotateX(Math.PI / 2), '#17181a', 7.2 + (i / 3 | 0) * .8, .12 + i % 3 * .21, z1 + 1.1); for (const [x, k] of [[11.6, '#17508c'], [12.3, '#c2183a']]) { m.add(cyl(.3, .3, .88, 16), k, x, .46, z1 + .9); for (const y of [.3, .6]) m.add(cyl(.31, .31, .03, 16), '#d8d8d8', x, y, z1 + .9); }
  bx(16.5, .7, Z(20), .5, 1.4, .4, '#d9252a'); gl.box(.02, .2, .25, '#fff2c0', 16.24, 1.1, Z(20)); table(m, -1.2, 0, z1 + 2.2, 1.1, .7, .72, '#e9e6de'); chair(m, -2.2, 0, z1 + 2.2, 0, '#c2183a'); chair(m, -.2, 0, z1 + 2.2, Math.PI, '#c2183a'); glass(m, -1.3, .745, z1 + 2.1); glass(m, -1, .745, z1 + 2.35);
  man(m, -4.9, .2, c1 + .1, -1.2, { c: '#24406e', cap: '#c2183a', work: 1 }); man(m, 4.7, 0, c2 - 1.1, 2, { c: '#24406e', cap: '#c2183a' }); man(m, -2.2, 0, z1 + 2.2, 0, { sit: .45, c: '#d8d2c2', beard: 1, cap: 'pakol' }); man(m, -8.4, 0, z1 + .9, -Math.PI / 2, { c: '#7f8f86', vest: '#3a3f44' });
  // tall sign by the way in
  const u = -s.hl + 5, z = Z(2.2); for (const q of [-.95, .95]) bx(u, 2.9, z + q, .16, 6.4, .16, '#c9ced2'); const T = canvas(384, 1024, (x, w, h) => { x.fillStyle = A; x.fillRect(0, 0, w, 300); x.fillStyle = B; x.beginPath(); x.moveTo(192, 40); x.bezierCurveTo(260, 130, 262, 160, 262, 182); x.arc(192, 182, 70, 0, Math.PI); x.bezierCurveTo(122, 160, 124, 130, 192, 40); x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle'; const [p, q] = s.n.split(' '); fit(x, p, w - 40, 60); x.fillText(p, w / 2, 282 - 5); x.fillStyle = '#fff'; x.fillRect(0, 300, w, h - 300); [['PETROL', '#c8201f'], ['DIESEL', '#1b1d20'], ['HI OCTANE', '#0b6b3f'], ['TUCK SHOP', '#0d4fa3'], ['CHAI', '#8a4a14'], ['TYRES, AIR', '#1b1d20']].forEach(([t, c], i) => { x.fillStyle = c; x.fillRect(16, 316 + i * 118, w - 32, 104); x.fillStyle = '#fff'; fit(x, t, w - 80, 62); x.fillText(t, w / 2, 316 + i * 118 + 57); }); });
  bx(u, 4.15, z, .2, 5.1, 2, '#e8eaea'); for (const q of [-1, 1]) board(G, 1.9, 5, u + q * .115, 4.15, z, q * Math.PI / 2, T, .45);
}

function dhaba(W, s, G, m, gl, wl, Z, white, g, o) {
  const bx = (x, y, z, l, h, w, c) => m.box(l, h, w, c, x, y, z), z0 = Z(18.4), z1 = Z(12.6), stone = lin('#cfc4b2'), mud = lin('#c9a87c'), alt = s.i % 2;
  // kitchen of stone or mud plaster, with a tin roof that shades the front
  wl.box(-19, -4, z0, z1, -.6, 3.1, alt ? 5 : 1, alt ? stone : mud, 6, lin('#b9b2a4')); [25, 22, 25].forEach((k, i) => wl.face(-18.4 + i * 4.9, z1 + .03, -14 + i * 4.9, z1 + .03, .02, 2.65, k, white, [0, 1])); wl.roof(-19.6, -3.4, z0 - .4, z1 + 3.6, 3.75, 2.75, lin(alt ? '#c9603f' : '#8fb0a4')); for (const x of [-19.2, -14, -8.8, -3.8]) { m.add(cyl(.075, .09, 2.8, 8), '#5c3a22', x, 1.38, z1 + 3.3); } bx(-11.5, 2.7, z1 + 3.3, 15.8, .12, .12, '#5c3a22');
  for (let i = 0; i < 8; i++) { bx(-18.6 + i * 2, 2.5, z1 + 3.42, 1.9, .32, .03, ['#c2183a', '#f4b81c', '#0c7f86', '#1f8f5a'][i % 4]); }
  const B = dhabaBoard(s.n, s.m); for (const x of [-17, -6]) bx(x, 3.9, z1 + 1.9, .08, 1.6, .08, '#5c3a22'); board(G, 12, 1.9, -11.5, 4.1, z1 + 2, .0, B, .38); bx(-11.5, 4.1, z1 + 1.93, 12.1, 2, .06, '#3a2417');
  // clay stove, kettles, pans and the chai maker
  const zc = z1 + 1.9; bx(-11.5, .42, zc, 5.2, .84, .85, '#a8764a'); bx(-11.5, .86, zc, 5.3, .06, .95, '#8a5a36'); for (const [x, k] of [[-13.4, 1.5], [-12.2, 1.25]]) { gl.box(.26, .1, .02, '#ff7a1c', x, .4, zc + .44); bx(x, .4, zc + .43, .34, .2, .02, '#1a1210'); kettle(m, x, .89, zc, k); } m.add(cyl(.36, .24, .16, 18), '#2b2b2d', -10.7, .97, zc); m.add(cyl(.33, .33, .02, 18), '#c78a3a', -10.7, 1.04, zc); for (let i = 0; i < 6; i++) glass(m, -9.75 + i % 3 * .13, .89, zc - .15 + (i / 3 | 0) * .16); m.add(cyl(.14, .14, .34, 14), '#b9bec4', -9.2, 1.06, zc);
  man(m, -12.6, 0, zc - .85, -Math.PI / 2, { c: '#e6e0d0', vest: '#4a3526', cap: 'pakol', beard: 1, work: 1 }); man(m, -7, 0, zc + 1.6, -.5, { c: '#7d93a8', cap: '#f2f0e6' });
  // sitting places: rope beds and tables towards the view
  const zs = [Z(9.6), Z(14.8)]; [[1.6, zs[0], 0], [6.2, zs[0], 1], [1.6, zs[1], 2], [11.6, zs[1], 3]].forEach(([x, z, k]) => { charpai(m, x, 0, z - .95, 0, k); charpai(m, x, 0, z + .95, Math.PI, k + 1); table(m, x, 0, z, 1.1, .5, .46); glass(m, x - .2, .485, z); glass(m, x + .3, .485, z + .1); if (k !== 1) kettle(m, x + .05, .485, z - .08, .62, '#3b6ea5'); });
  man(m, 1.4, 0, zs[0] - .85, -Math.PI / 2, { sit: .47, c: '#cdbf9f', cap: 'pakol', beard: 1 }); man(m, 1.9, 0, zs[1] + .9, Math.PI / 2, { sit: .47, c: '#8fa08c', vest: '#2f3338' }); man(m, 12.1, 0, zs[1] - .85, -Math.PI / 2, { sit: .47, c: '#b7c2cc', cap: '#f2f0e6' }); man(m, 11.1, 0, zs[1] + .9, Math.PI / 2, { sit: .47, c: '#a98f73', beard: 1 });
  for (const [x, a] of [[14.6, 0], [15.6, Math.PI]]) chair(m, x, 0, Z(17), a, '#17508c'); 
  // bulbs on a wire over the yard
  const L = [[-3.4, 2.9, Z(9)], [6, 4, Z(12.2)], [15.5, 3.6, Z(17.8)]]; m.add(cyl(.05, .07, 4.1, 8), '#6b5136', 6, 2, Z(12.2)); m.add(cyl(.05, .07, 3.7, 8), '#6b5136', 15.5, 1.8, Z(17.8)); for (let k = 0; k < 2; k++) for (let i = 1; i < 9; i++) { const t = i / 9, A = L[k], C = L[k + 1], y = A[1] + (C[1] - A[1]) * t - Math.sin(t * Math.PI) * .5; gl.add(ball(.07, 7), i % 3 ? '#ffe2a0' : '#ff9a5a', A[0] + (C[0] - A[0]) * t, y, A[2] + (C[2] - A[2]) * t); }
  // painted truck having a rest, a shady tree, and the board you see from the road
  const tr = vehicle('truck'); tr.position.set(21.8, 0, Z(10.9)); tr.rotation.y = Math.PI; G.add(tr); if (W.PL.leaf) { const t = new THREE.InstancedMesh(W.PL.leaf, W.PL.mat, 1); t.setMatrixAt(0, new THREE.Matrix4().makeScale(1.25, 1.25, 1.25).setPosition(23, -.1, Z(17.2))); t.setColorAt(0, new THREE.Color('#fff')); t.castShadow = true; G.add(t); }
  const u = -s.hl + 3, z = Z(2.4); for (const q of [-2.2, 2.2]) m.add(cyl(.07, .08, 3.6, 8), '#6b5136', u + .06, 1.75, z + q); bx(u + .05, 3.15, z, .06, 1.8, 5.3, '#3a2417'); for (const q of [-1, 1]) board(G, 5.2, 1.3, u + .05 + q * .05, 3.35, z, q * Math.PI / 2, B, .35); board(G, 5.2, .42, u - .001, 2.48, z, -Math.PI / 2, canvas(768, 66, (x, w, h) => { x.fillStyle = '#0c7f86'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, 'CHAI   PARATHA   KARAHI   REST PLACE', w - 40, 46); x.fillText('CHAI   PARATHA   KARAHI   REST PLACE', w / 2, h / 2 + 4); }), .35);
  // your own table: you face the most open side of the valley with high mountains behind it, not the hut or the truck
  const x = 7.4, zt = Z(12.4), px = o.x + o.dx * x + o.dy * zt, py = o.y + o.dy * x - o.dx * zt; let view = 0, best = -9; for (let k = 0; k < 32; k++) { const f = k * Math.PI / 16 - Math.PI, u = Math.cos(f), v = Math.sin(f); if (Math.abs(f) > 2.35 || f > -.5 && f < .15) continue; const wx = o.dx * u + o.dy * v, wy = o.dy * u - o.dx * v; let nr = -1, fr = 0; for (const d of [40, 90, 170, 320, 600]) nr = Math.max(nr, (g.dem(px + wx * d, py + wy * d) - o.z) / d); for (const d of [1400, 2500, 4500, 8000, 14000]) fr = Math.max(fr, (g.farH(px + wx * d, py + wy * d) - o.z) / d); const q = Math.min(fr, .4) * 1.1 - Math.max(-.05, nr) * 1.5 - (v < 0 ? 0 : .06); if (q > best) { best = q; view = f; } }
  const out = 1; table(m, x, 0, zt, 1.2, .62, .62); glass(m, x - .17, .645, zt + .02); glass(m, x + .36, .645, zt - .12); kettle(m, x + .16, .645, zt - .06 * out, .7, '#3b6ea5'); m.add(cyl(.13, .1, .02, 18), '#e8e4da', x - .43, .655, zt + .04); for (let i = 0; i < 5; i++) m.add(cyl(.04, .04, .012, 12), '#c98d4a', x - .47 + i % 3 * .05, .672 + (i > 2 ? .012 : 0), zt + .02 + i % 2 * .05);
  G.seat = { x, y: .645, z: zt, out, view };
}
