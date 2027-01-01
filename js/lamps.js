// Where the real lamps of every car are, and the light that shines on exactly that part of the body.
import * as THREE from 'three';
import { CM } from './auto.js';
// r = back lamps, f = head lamps: [height, distance from the middle, width, height of the lamp] in metres. A distance of 0 is one lamp in the middle.
// d = the body sits a little to one side. red = the model has no red glass of its own, so it gets some.
export const LAMPS = {
  alto: { r: [[.82, .6, .15, .17]], f: [[.735, .57, .2, .17]] },
  agera: { r: [[.72, .78, .2, .13], [.41, .725, .16, .035]], f: [[.57, .77, .14, .1]] },
  hellcat: { r: [[.835, .49, .56, .11]], f: [[.69, .745, .14, .14], [.69, .56, .12, .12]] },
  r35: { r: [[.805, .68, .19, .19], [.785, .465, .15, .15]], f: [[.64, .69, .24, .2]] },
  evo2: { r: [[.67, .41, .31, .12]], f: [[.655, .51, .3, .13]] },
  sec: { r: [[.70, .58, .44, .15]], f: [[.69, .57, .24, .14]] },
  h2r: { r: [[.94, 0, .12, .07]], f: [[.79, .1, .1, .045]] },
  m3gtr: { r: [[.76, .55, .38, .14]], f: [[.655, .58, .3, .12]] },
  contgt3: { r: [[.78, .67, .36, .12]], f: [[.61, .69, .2, .19], [.62, .89, .1, .1]] },
  spur: { r: [[.845, .65, .36, .11]], f: [[.675, .69, .21, .2], [.69, .89, .1, .1]] },
  bolan: { r: [[.69, .63, .11, .15]], f: [[.6, .54, .14, .14]] },
  bus: { r: [[.76, .97, .3, .05], [.5, .95, .24, .07]], f: [[.6, .93, .3, .1]], red: 1 },
  movers: { r: [[1.42, 1.1, .17, .74]], f: [[.985, .965, .36, .11]] },
  corolla09: { r: [[.87, .67, .40, .15]], f: [[.722, .725, .14, .09]] },
  crown97: { r: [[.80, .50, .58, .13]], f: [[.704, .60, .25, .12]] },
  crown13: { r: [[.86, .60, .44, .14]], f: [[.742, .775, .13, .08]] },
  camry: { r: [[.89, .6, .46, .12]], f: [[.72, .7, .26, .1]] },
  city: { r: [[.9, .56, .4, .11]], f: [[.73, .61, .32, .08]], d: .05, red: 1 },
  civic: { r: [[.86, .58, .4, .15]], f: [[.68, .64, .36, .1]] },
  corolla: { r: [[.725, .555, .3, .11]], f: [[.6, .5, .28, .13]] },
  cultus: { r: [[.63, .59, .13, .13]], f: [[.53, .48, .2, .09]], red: 1 },
  fortuner: { r: [[1.2, .6, .46, .07]], f: [[1.03, .66, .28, .1]] },
  grande: { r: [[.92, .56, .4, .07]], f: [[.68, .63, .28, .1]] },
  gt3: { r: [[.73, .62, .44, .08]], f: [[.58, .73, .25, .16]] },
  haval: { r: [[1.01, .75, .18, .17], [1.075, .56, .14, .04]], f: [[.88, .74, .19, .18]] },
  hiace: { r: [[.85, .735, .1, .18]], f: [[.86, .65, .26, .15]], red: 1 },
  lc300: { r: [[1.14, .68, .38, .16]], f: [[1, .77, .3, .1]] },
  markx: { r: [[.82, .5, .5, .08]], f: [[.7, .59, .34, .1]] },
  mehran: { r: [[.725, .61, .13, .15]], f: [[.632, .52, .25, .13]] },
  mustang: { r: [[.77, .71, .08, .16], [.77, .605, .08, .16], [.77, .5, .08, .16]], f: [[.66, .76, .12, .1]] },
  p911: { r: [[.755, .62, .34, .06], [.77, 0, .8, .025]], f: [[.73, .7, .2, .2]] },
  prado: { r: [[.9, .83, .11, .12]], f: [[.96, .53, .16, .16]] },
  r34: { r: [[.81, .65, .17, .17], [.79, .455, .13, .13], [.918, 0, .15, .025]], f: [[.62, .59, .3, .1]] },
  revo: { r: [[1.07, .86, .16, .34]], f: [[1.02, .72, .3, .12]] },
  rick: { r: [[.42, .7, .09, .08]], f: [[.65, 0, .22, .22]], red: 1 },
  bike: { r: [[.75, 0, .1, .07]], f: [[.92, 0, .16, .16]], red: 1 },
  rs6: { r: [[.87, .62, .38, .07]], f: [[.7, .74, .28, .09]] },
  sportage: { r: [[1.11, .6, .38, .14]], f: [[.85, .64, .22, .1]] },
  supra: { r: [[.77, .56, .38, .08]], f: [[.65, .62, .28, .09]] },
  supra4: { r: [[.82, .455, .085, .085], [.82, .35, .085, .085]], f: [[.58, .47, .26, .11]] },
  swift: { r: [[.87, .65, .23, .2]], f: [[.79, .62, .22, .14]] },
  truck: { r: [[1.08, 1.01, .29, .14]], f: [[1.04, .97, .33, .1]] },
  tucson: { r: [[1.09, .6, .42, .09]], f: [[.92, .73, .2, .09]] },
  typer: { r: [[.89, .6, .36, .11]], f: [[.7, .63, .34, .09]] },
  vitz: { r: [[.8, .57, .18, .26]], f: [[.69, .57, .28, .12]] },
  wagonr: { r: [[.95, .63, .13, .32]], f: [[.78, .57, .2, .2]] },
  yaris: { r: [[.93, .52, .42, .12]], f: [[.78, .6, .26, .12]] },
};
const NX = 7, NY = 4;
// lay a small sheet on the body over each lamp: look along the car and keep the first surface met
function sheets(G, list) {
  const pts = [], v = new THREE.Vector3(), inv = new THREE.Matrix4(), mt = new THREE.Matrix4(); G.updateMatrixWorld(true); inv.copy(G.matrixWorld).invert();
  for (const l of list) { l.p = []; for (let a = 0; a < NY; a++) for (let b = 0; b < NX; b++) { const q = { e: l.e, y: l.y + (.5 - a / (NY - 1)) * l.h, z: l.z + (b / (NX - 1) - .5) * l.w, x: -9 }; l.p.push(q); } pts.push(l); }
  for (const m of (G.body || G).children) {
    if (!m.isMesh || !m.role) continue; const p = m.geometry.attributes.position, I = m.geometry.index?.array, n = p.count, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); mt.multiplyMatrices(inv, m.matrixWorld); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mt); X[i] = v.x; Y[i] = v.y; Z[i] = v.z; }
    for (let t = 0, N = I ? I.length : n; t < N; t += 3) { const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2, y0 = Math.min(Y[a], Y[b], Y[c]), y1 = Math.max(Y[a], Y[b], Y[c]), z0 = Math.min(Z[a], Z[b], Z[c]), z1 = Math.max(Z[a], Z[b], Z[c]);
      for (const l of pts) { if (X[a] * l.e < 0 || y1 < l.y - l.h / 2 || y0 > l.y + l.h / 2 || z1 < l.z - l.w / 2 || z0 > l.z + l.w / 2) continue; const D = (Y[b] - Y[c]) * (Z[a] - Z[c]) + (Z[c] - Z[b]) * (Y[a] - Y[c]); if (Math.abs(D) < 1e-9) continue;
        for (const q of l.p) { const u = ((Y[b] - Y[c]) * (q.z - Z[c]) + (Z[c] - Z[b]) * (q.y - Y[c])) / D, w = ((Y[c] - Y[a]) * (q.z - Z[c]) + (Z[a] - Z[c]) * (q.y - Y[c])) / D; if (u < -.001 || w < -.001 || u + w > 1.001) continue; const x = (u * X[a] + w * X[b] + (1 - u - w) * X[c]) * l.e; if (x > q.x) q.x = x; } } }
  }
  for (const l of pts) { const h = l.p.filter(q => q.x > -9).map(q => q.x).sort((a, b) => a - b), md = h.length ? h[h.length >> 1] : G.S.L / 2; l.x = md * l.e; for (const q of l.p) q.x = Math.min(md + .16, Math.max(md - .24, q.x > -9 ? q.x : md)) + .012;
    const g = l.g = new THREE.BufferGeometry(), P = [], U = [], J = []; l.p.forEach((q, i) => { P.push(q.x * l.e, q.y, q.z); U.push(i % NX / (NX - 1), 1 - (i / NX | 0) / (NY - 1)); }); for (let a = 0; a < NY - 1; a++) for (let b = 0; b < NX - 1; b++) { const i = a * NX + b, j = i + NX; J.push(i, j, i + 1, i + 1, j, j + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(J); g.computeVertexNormals(); }
  return pts;
}
const lampList = (id, e) => { const t = LAMPS[id]; if (!t) return []; const L = []; for (const [y, z, w, h] of e > 0 ? t.f : t.r) for (const s of z ? [-1, 1] : [1]) L.push({ e, s: z ? s : 0, y, z: s * z + (t.d || 0), w, h }); return L; };
// the amber indicators: the outer end of the lamp on every corner
const amberList = id => { const t = LAMPS[id]; if (!t) return []; const L = []; for (const e of [1, -1]) { let [y, z, w, h] = (e > 0 ? t.f : t.r).reduce((a, b) => b[1] > a[1] ? b : a); if (!z || id === 'bike' || id === 'h2r') { z = id === 'bike' ? .17 : id === 'h2r' ? .11 : .34; w = .09; h = .08; } const n = Math.min(w, Math.max(.09, w * .45)); for (const s of [-1, 1]) L.push({ e, s, am: 1, y, z: s * (z + w / 2 - n / 2) + (t.d || 0), w: n, h: Math.max(.07, h) }); } return L; };
let lensT, haloT; const cv = f => { const c = document.createElement('canvas'); c.width = c.height = 64; f(c.getContext('2d')); return new THREE.CanvasTexture(c); };
const lens = () => lensT || (lensT = cv(x => { const m = x.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const u = Math.abs(i - 31.5) / 32, v = Math.abs(j - 31.5) / 32, r = Math.pow(u ** 5 + v ** 5, .2), a = Math.max(0, Math.min(1, (1 - r) * 5)), k = (j * 64 + i) * 4, w = a * (.72 + .28 * (1 - r)); m.data[k] = m.data[k + 1] = m.data[k + 2] = 255 * w; m.data[k + 3] = 255; } x.putImageData(m, 0, 0); }));
const halo = () => haloT || (haloT = cv(x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.3, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
const lit = (r, g, b, o = 1) => new THREE.MeshBasicMaterial({ map: lens(), color: new THREE.Color().setRGB(r, g, b), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: o, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, fog: false });
const RED = [2.1, .03, .015], WHITE = [2.2, 2, 1.6], AMBER = [2.6, .78, .03];
// red glass for models that came without it
function glass(G, L, mat) { for (const l of L) { const m = new THREE.Mesh(l.g, mat); m.lamp = 1; G.add(m); } }
export function middle(id) { const t = LAMPS[id]; return t && { f: t.f[0], r: t.r[0] }; }
// all lamps of the player's own car. Call again when the body has changed its shape.
export function wire(car) {
  for (const m of car.gl || []) { m.removeFromParent(); m.material.dispose(); } for (const g of car.lg || []) g.dispose(); for (const m of [...car.children]) if (m.lamp) car.remove(m); car.gl = []; car.lg = [];
  const L = sheets(car, [...lampList(car.kind, 1), ...lampList(car.kind, -1), ...amberList(car.kind)]); if (LAMPS[car.kind]?.red) glass(car, L.filter(l => l.e < 0 && !l.am), car.lamps?.tail || CM.tail);
  for (const l of L) { const f = l.e > 0 ? 1 : 0, m = new THREE.Mesh(l.g, lit(...l.am ? AMBER : f ? WHITE : RED, l.am ? 1 : 0)), a = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: l.am ? '#ff9a1c' : f ? '#fff3d6' : '#ff2010', blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0, fog: false })); car.lg.push(l.g);
    a.position.set(l.x + l.e * .05, l.y, l.z); a.w = l.w; a.h = l.h; a.halo = 1; for (const q of [m, a]) { q.f = f; q.s = l.s; q.am = l.am; q.visible = false; q.renderOrder = 4; car.add(q); car.gl.push(q); } }
  if (L.length) for (const s of [-1, 1]) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: '#ff9a1c', blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0, fog: false })), l = L.find(l => l.am && l.e > 0 && l.s === s); q.position.set(l.x - car.S.L * .2, l.y + .1, s * car.S.W / 2); q.am = q.halo = q.side = 1; q.s = s; q.f = 1; q.w = q.h = .03; q.visible = false; q.renderOrder = 4; car.add(q); car.gl.push(q); } // the small one on the wing
}
export function shine(car, face, flash, brake, night, sig = 0, side = 0) { // sig: 1 left, 2 right, 3 both
  for (const m of car.gl) { if (m.am) { const a = sig & (m.s < 0 ? 1 : 2) && (m.side || !car.lost[m.f + ',' + m.s]), e = !a ? 0 : !m.halo ? 1 : Math.max(0, Math.min(1, (m.side ? side * m.s : m.f ? face : -face) * 3 + .2)); m.material.opacity = e; m.visible = e > 0; if (m.halo) m.scale.setScalar(m.side ? .3 : .34 + m.h + (night ? .18 : .22)); continue; }
    const on = !car.lost[m.f + ',' + m.s], up = m.f ? flash ? flash : night ? .6 : 0 : brake || flash ? 1 : night ? .3 : 0, dip = sig && m.f && !flash && (!m.s || sig & (m.s < 0 ? 1 : 2)) ? .3 : 1; if (!m.halo) { m.material.opacity = on ? up * dip : 0; m.visible = on && up > 0; continue; }
    const see = Math.max(0, Math.min(1, (m.f ? face : -face) * 3 + .2)), o = on ? see * up * dip * (m.f ? .85 : .8) : 0, k = m.f ? flash ? 1.25 : .8 : brake || flash ? .42 : .25; m.material.opacity = o; m.visible = o > 0; m.scale.set(m.w * (.5 + .5 * Math.abs(face)) + k, m.h + k, 1); }
}
// the other cars share one sheet for each kind, and two lights: driving at night, and braking
const kinds = {}; let braking, tail, amber;
export function fit(G, id) {
  let k = kinds[id]; if (!k) { k = kinds[id] = {}; const all = sheets(G, [...lampList(id, -1), ...amberList(id)]), join = L => { const P = [], U = [], N = [], J = []; for (const l of L) { const o = P.length / 3; P.push(...l.g.attributes.position.array); U.push(...l.g.attributes.uv.array); N.push(...l.g.attributes.normal.array); J.push(...[...l.g.index.array].map(i => i + o)); l.g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(J); return g; }; k.r = join(all.filter(l => !l.am)); if (all.length) k.a = [-1, 1].map(s => join(all.filter(l => l.am && l.s === s))); }
  braking ||= lit(...RED, 1); tail ||= lit(...RED, .3); if (LAMPS[id]?.red) { const m = new THREE.Mesh(k.r, CM.tail); m.lamp = 1; G.add(m); } const m = G.stop = new THREE.Mesh(k.r, braking); m.lamp = 1; m.visible = false; m.renderOrder = 4; G.add(m); amber ||= lit(...AMBER, 1); if (k.a) G.amb = k.a.map(g => { const q = new THREE.Mesh(g, amber); q.lamp = 1; q.visible = false; q.renderOrder = 4; G.add(q); return q; }); return G;
}
export function slow(G, brake, night) { const m = G.stop; if (!m) return; m.visible = brake || night; m.material = brake ? braking : tail; }
export function blink(G, sig) { if (!G.amb) return; G.amb[0].visible = !!(sig & 1); G.amb[1].visible = !!(sig & 2); }
