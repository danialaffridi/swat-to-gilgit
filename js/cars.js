// The vehicles: real figures for the garage, building from the model files, and what a crash does to the body.
// Cars face +X, up is +Y, right is +Z. Origin: ground, middle of the car.
import * as THREE from 'three';
import { canvas, tex, SPEC } from './models.js';
import { CM, load, loaded, assemble, wear } from './auto.js';
export { CM, load, loaded };

// name, group, length, width, height, wheelbase, tyre radius (m), top speed (m/s), pull (m/s2), off-road grip 0..1, hp, Nm, kg, driven wheels, colour
const C = (n, g, L, W, H, wb, r, vmax, acc, off, hp, nm, kg, dr, col) => ({ n, g, L, W, H, wb, r, vmax, acc, off, hp, nm, kg, dr, col });
export const CARS = {
  alto: C("Suzuki Alto", 0, 3.395, 1.475, 1.475, 2.395, 0.283, 42, 4.2, 0.5, 63, 103, 670, 'FWD', '#e9ecee'),
  mehran: C("Suzuki Mehran", 0, 3.3, 1.405, 1.41, 2.17, 0.262, 36, 3, 0.5, 39, 59, 640, 'FWD', '#44687a'),
  cultus: C("Suzuki Cultus", 0, 3.745, 1.682, 1.235, 2.166, 0.27, 42, 3.6, 0.5, 59, 79, 745, 'FWD', '#1f5f8f'),
  wagonr: C("Suzuki Wagon R", 0, 3.6, 1.6, 1.68, 2.38, 0.293, 40, 3.4, 0.5, 67, 90, 825, 'FWD', '#b9bec4'),
  swift: C("Suzuki Swift", 0, 3.845, 1.848, 1.626, 2.45, 0.3, 48, 4.6, 0.5, 82, 113, 905, 'FWD', '#c2183a'),
  vitz: C("Toyota Vitz", 0, 3.885, 1.741, 1.458, 2.443, 0.305, 46, 4, 0.5, 69, 92, 970, 'FWD', '#3e6fa8'),
  corolla: C("Toyota Corolla 1986", 1, 4.25, 1.822, 1.289, 2.469, 0.298, 46, 4.1, 0.5, 74, 103, 905, 'FWD', '#e4e1d6'),
  yaris: C("Toyota Yaris", 1, 4.425, 1.8, 1.48, 2.573, 0.315, 50, 4.6, 0.5, 106, 140, 1090, 'FWD', '#c2183a'),
  city: C("Honda City", 1, 4.55, 1.954, 1.513, 2.6, 0.31, 51, 4.7, 0.5, 119, 145, 1110, 'FWD', '#1d1f23'),
  civic: C("Honda Civic RS", 1, 4.68, 1.9, 1.417, 2.733, 0.322, 59, 6.2, 0.5, 176, 240, 1370, 'FWD', '#f1f2f2'),
  grande: C("Toyota Corolla Altis", 1, 4.63, 1.88, 1.438, 2.689, 0.321, 55, 5, 0.5, 138, 173, 1300, 'FWD', '#e9ecee'),
  corolla09: C("Toyota Corolla S 2009", 1, 4.54, 1.76, 1.465, 2.6, 0.317, 53, 4.8, 0.5, 132, 174, 1260, 'FWD', '#b2b7bc'),
  crown97: C("Toyota Crown 1997", 1, 4.82, 1.76, 1.425, 2.78, 0.322, 59, 5.9, 0.45, 220, 294, 1500, 'RWD', '#b4b9be'),
  crown13: C("Toyota Crown Hybrid 2013", 1, 4.895, 1.8, 1.46, 2.85, 0.333, 60, 6.3, 0.5, 217, 300, 1650, 'RWD', '#b4babb'),
  camry: C("Toyota Camry", 1, 4.885, 1.93, 1.471, 2.83, 0.335, 60, 6, 0.5, 203, 247, 1530, 'FWD', '#1d1f23'),
  markx: C("Toyota Mark II", 1, 4.76, 1.98, 1.394, 2.76, 0.32, 66, 7.4, 0.4, 276, 378, 1480, 'RWD', '#1d1f23'),
  haval: C("Haval Big Dog", 2, 4.62, 1.96, 1.712, 2.749, 0.365, 55, 5.6, 0.85, 208, 325, 1690, 'AWD', '#5d6b52'),
  sportage: C("Kia Sportage", 2, 4.44, 1.98, 1.772, 2.685, 0.339, 52, 5, 0.7, 155, 196, 1520, 'AWD', '#a9242e'),
  tucson: C("Hyundai Tucson", 2, 4.475, 1.98, 1.64, 2.639, 0.353, 53, 5.1, 0.7, 155, 196, 1540, 'AWD', '#17508c'),
  fortuner: C("Toyota Fortuner", 2, 4.795, 1.98, 1.865, 2.727, 0.384, 50, 5.2, 1, 201, 500, 2190, '4x4', '#e9ecee'),
  prado: C("Land Cruiser Prado 1990", 2, 4, 1.98, 1.907, 2.259, 0.38, 43, 4, 1, 105, 185, 1690, '4x4', '#c9ccd0'),
  lc300: C("Land Cruiser V8", 2, 4.95, 1.98, 1.897, 2.839, 0.4, 57, 6.2, 1, 304, 439, 2500, '4x4', '#f1f2f2'),
  revo: C("Hilux Revo", 2, 5.33, 1.98, 1.984, 3.04, 0.39, 49, 5, 1, 201, 500, 2080, '4x4', '#1d1f23'),
  supra: C("Toyota Supra GR", 3, 4.38, 1.98, 1.309, 2.485, 0.345, 71, 9.6, 0.3, 382, 500, 1540, 'RWD', '#e0b21c'),
  supra4: C("Toyota Supra MK4", 3, 4.515, 1.906, 1.253, 2.554, 0.3, 74, 9, 0.3, 326, 440, 1510, 'RWD', '#b3141f'),
  typer: C("Honda Civic Type R", 3, 4.595, 1.93, 1.411, 2.741, 0.319, 76, 8.6, 0.35, 315, 420, 1430, 'FWD', '#f1f2f2'),
  r34: C("Nissan Skyline GT-R R34", 3, 4.6, 1.85, 1.313, 2.666, 0.312, 72, 9.4, 0.4, 330, 392, 1560, 'AWD', '#17508c'),
  rs6: C("Audi RS 6 Avant", 3, 4.995, 1.99, 1.509, 2.94, 0.368, 78, 10.4, 0.5, 591, 800, 2075, 'AWD', '#7c8288'),
  mustang: C("Ford Mustang GT", 3, 4.784, 1.96, 1.333, 2.73, 0.345, 71, 9, 0.3, 435, 542, 1680, 'RWD', '#c2183a'),
  p911: C("Porsche 911 Turbo S", 3, 4.535, 1.95, 1.311, 2.452, 0.35, 88, 12, 0.35, 641, 800, 1640, 'AWD', '#e0b21c'),
  gt3: C("Mercedes-AMG GT3", 3, 4.746, 2.05, 1.267, 2.687, 0.355, 80, 11, 0.2, 550, 650, 1285, 'RWD', '#e06a10'),
  agera: C("Koenigsegg Agera RS", 3, 4.293, 2.05, 1.12, 2.616, 0.335, 124, 12.6, 0.2, 1160, 1280, 1395, 'RWD', '#0b1226'),
  hellcat: C("Dodge Challenger Hellcat", 3, 5.017, 1.96, 1.423, 2.961, 0.371, 89, 8.8, 0.3, 707, 881, 2018, 'RWD', '#14508c'),
  r35: C("Nissan GT-R R35 Liberty Walk", 3, 4.75, 2.14, 1.308, 2.726, 0.335, 88, 11.6, 0.3, 565, 633, 1752, 'AWD', '#5e3526'),
  evo2: C("Mercedes 190E Evo II", 3, 4.543, 1.72, 1.269, 2.676, 0.333, 69.5, 7.6, 0.4, 235, 245, 1340, 'RWD', '#0a0b0d'),
  sec: C("Mercedes 560 SEC AMG", 3, 4.96, 1.95, 1.403, 2.822, 0.338, 83, 8.6, 0.4, 385, 566, 1750, 'RWD', '#8d9298'),
  m3gtr: C("BMW M3 GTR E46", 3, 4.7, 1.98, 1.43, 2.718, 0.32, 82, 10.6, 0.25, 444, 480, 1350, 'RWD', '#e4e7ea'),
  contgt3: C("Bentley Continental GT3", 3, 5.1, 2.1, 1.38, 2.863, 0.358, 79, 11, 0.2, 600, 800, 1295, 'RWD', '#14502c'),
  spur: C("Bentley Flying Spur", 1, 5.282, 1.98, 1.484, 3.194, 0.376, 92.5, 8.4, 0.45, 626, 900, 2437, 'AWD', '#10241b'),
  h2r: C("Kawasaki Ninja H2R", 5, 2.07, 0.8, 1.16, 1.446, 0.3, 111, 13, 0.25, 310, 165, 216, 'RWD', '#0c0e0f'),
  bolan: C("Suzuki Bolan", 4, 3.35, 1.787, 1.588, 1.817, 0.27, 33, 2.7, 0.5, 37, 62, 675, 'RWD', '#e9ecee'),
  hiace: C("Toyota HiAce", 4, 4.69, 1.98, 1.962, 2.396, 0.32, 42, 3.7, 0.5, 134, 300, 1850, 'RWD', '#e9ecee'),
  bus: C("Intercity coach", 4, 12, 2.55, 3.523, 6.66, 0.5, 33, 2.4, 0.4, 290, 1100, 12500, 'RWD', '#17508c'),
  movers: C("Afridi Movers", 4, 12.9, 2.55, 3.74, 6.44, 0.5, 36, 2.7, 0.4, 420, 1900, 15800, 'RWD', '#0b43c6'),
  rick: C("Auto rickshaw", 4, 2.7, 1.612, 1.708, 1.99, 0.2, 17, 2.3, 0.5, 10, 17, 340, 'RWD', '#1f7a4a'),
};
Object.assign(SPEC.truck, { n: 'Decorated truck', g: 4, hp: 210, nm: 657, kg: 9200, dr: 'RWD', col: '#c2183a' });
const BIKE = { n: 'Yamaha YBR 125', L: 2, W: .75, H: 1.6, wb: 1.23, r: .29, vmax: 25, acc: 3, off: .4, col: '#b3141f' };
export const GROUPS = ['City cars', 'Sedans', 'SUVs and 4x4s', 'Sports cars', 'Vans and heavy', 'Motorbikes'];

// someone sitting: hip point, hand points (hx, hy, +-hz), foot point
const cloth = {}, mat = c => cloth[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: .85 });
function rider(x, y, z, hx, hy, hz, fx, fy) {
  const G = new THREE.Group(), T = ['#c9c2ae', '#6d7f8c', '#8a8f78', '#e4e1d6'][Math.random() * 4 | 0], limb = (a, b, r, c) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, A.distanceTo(B), 3, 8), mat(c)); m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); m.castShadow = true; G.add(m); };
  const sx = x + .13, sy = y + .52; limb([x, y + .05, z], [sx - .02, sy - .06, z], .155, T); for (const s of [-1, 1]) { const el = [x + .22, y + .27, z + s * .27]; limb([sx, sy - .02, z + s * .18], el, .055, T); limb(el, [hx, hy, z + s * hz], .042, '#a8795a'); const kn = [x + .42, y + .04, z + s * .15]; limb([x, y, z + s * .09], kn, .085, T); limb(kn, [fx + .06, fy + .06, z + s * .16], .06, T); limb([fx - .03, fy, z + s * .16], [fx + .14, fy, z + s * .16], .045, '#2a2522'); }
  const h = new THREE.Mesh(new THREE.SphereGeometry(.105, 14, 12), mat('#a8795a')); h.position.set(sx + .07, sy + .2, z); const c = new THREE.Mesh(new THREE.SphereGeometry(.122, 14, 10, 0, 6.3, 0, 1.75), mat(Math.random() > .5 ? '#1d1f23' : '#b3141f')); c.position.set(sx + .06, sy + .23, z); G.add(h, c); return G;
}

// the rider of the big bike: lying on the tank, black leather, closed helmet with a dark visor
function racer(k = '#35c13a') {
  const G = new THREE.Group(), L = new THREE.MeshStandardMaterial({ color: '#141517', roughness: .5 }), A = new THREE.MeshStandardMaterial({ color: k, roughness: .45 }), H = new THREE.MeshPhysicalMaterial({ color: '#0d0e10', roughness: .2, clearcoat: 1 }), vis = new THREE.MeshPhysicalMaterial({ color: '#1a2024', roughness: .05, metalness: .6 }), v = a => new THREE.Vector3(...a), up = new THREE.Vector3(0, 1, 0);
  const limb = (a, b, r, m, r2 = r) => { const P = v(a), Q = v(b), l = P.distanceTo(Q), g = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 5, 12), m), p = g.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 + (r2 / r - 1) * Math.min(1, Math.max(0, p.getY(i) / l + .5)); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } g.geometry.computeVertexNormals(); g.position.copy(P).lerp(Q, .5); g.quaternion.setFromUnitVectors(up, Q.sub(P).normalize()); g.castShadow = true; G.add(g); return g; }, ball = (a, r, m, s) => { const g = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), m); g.position.set(...a); if (s) g.scale.set(...s); g.castShadow = true; G.add(g); return g; };
  limb([-.40, .93, 0], [-.10, 1.17, 0], .135, L, .165); ball([-.42, .93, 0], .155, L, [1, .85, 1.1]); ball([-.20, 1.25, 0], .12, L, [1.5, .7, .9]).rotation.z = .6; // back, hips and the hump of the suit
  for (const s of [-1, 1]) { limb([-.06, 1.19, s * .17], [.08, .99, s * .31], .058, L, .048); limb([.08, .99, s * .31], [.34, .925, s * .26], .046, L, .036); ball([.36, .925, s * .265], .046, A, [1.2, .8, 1]); limb([-.38, .90, s * .11], [.02, .74, s * .21], .088, L, .066); limb([.02, .74, s * .21], [-.30, .46, s * .19], .062, L, .046); limb([-.33, .43, s * .19], [-.18, .385, s * .2], .046, L, .036); ball([.045, .745, s * .215], .066, A, [.8, 1, .8]); limb([-.36, 1.0, s * .135], [-.08, 1.13, s * .19], .022, A); }
  const h = new THREE.Group(); h.position.set(.10, 1.33, 0); h.rotation.z = -.12; const S = new THREE.Mesh(new THREE.SphereGeometry(.137, 28, 20), H); S.scale.set(1.12, 1.04, .93); const V = new THREE.Mesh(new THREE.SphereGeometry(.139, 24, 12, Math.PI * .68, Math.PI * .64, 1.15, .68), vis); V.scale.set(1.12, 1.04, .94); V.rotation.y = 0; const C = new THREE.Mesh(new THREE.SphereGeometry(.085, 16, 12), H); C.scale.set(1, .6, 1.05); C.position.set(.085, -.085, 0); const T = new THREE.Mesh(new THREE.TorusGeometry(.139, .006, 6, 30, Math.PI), A); T.scale.set(1.12, 1.04, 1); T.position.z = .0; h.add(S, V, C, T); for (const m of h.children) m.castShadow = true; limb([-.06, 1.2, 0], [.06, 1.27, 0], .065, L); G.add(h); G.head = h; return G;
}

// how hard it corners, by group, with a few vehicles of their own
export const GRIP = { 0: 1, 1: 1.03, 2: .93, 3: 1.14, 4: .88, civic: 1.07, grande: 1.04, camry: 1.03, markx: 1.09, crown13: 1.05, r34: 1.22, typer: 1.2, rs6: 1.18, p911: 1.28, gt3: 1.42, agera: 1.34, hellcat: 1.1, r35: 1.3, evo2: 1.13, sec: 1.06, m3gtr: 1.36, contgt3: 1.42, spur: 1.12, h2r: 1.16, 5: 1.1, mehran: .95, bus: .74, movers: .76, truck: .7, rick: .72 };
let blob; export function shadowBlob(L, W) { if (!blob) blob = new THREE.MeshBasicMaterial({ map: tex(canvas(128, 128, x => { x.filter = 'blur(12px)'; x.fillStyle = 'rgba(0,0,0,.85)'; x.fillRect(26, 26, 76, 76); }), false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); const m = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.45, W * 1.6), blob); m.rotation.x = -Math.PI / 2; m.position.y = .03; m.renderOrder = 1; return m; }
const paints = {}, newPaint = color => new THREE.MeshPhysicalMaterial({ color, roughness: .34, metalness: .32, clearcoat: 1, clearcoatRoughness: .04, side: THREE.DoubleSide });
// middle of the lamps on one end: [height, distance from the centre line]
function lampAt(G, role, sg, L) { let y = 0, z = 0, n = 0; for (const m of G.body.children) if (m.role === role) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) if (p.getX(i) * sg > L * .28) { y += p.getY(i); z += Math.abs(p.getZ(i)); n++; } } return n ? [y / n, z / n] : null; }
export function buildCar(id, color, player) {
  const s = CARS[id] || BIKE, o = player ? loaded(id) : loaded(id, true) || loaded(id), paint = player ? wear(newPaint(color), 'paint') : paints[color] || (paints[color] = newPaint(color)), lamps = player ? { head: wear(CM.head.clone(), 'lamp'), tail: wear(CM.tail.clone(), 'lamp') } : null;
  const G = assemble(id, o, paint, lamps, !!player), h = lampAt(G, 'H', 1, s.L) || [s.H * .47, s.W * .36], t = lampAt(G, 'T', -1, s.L) || [s.H * .52, s.W * .4]; if (id === 'rick' || id === 'bike') h[1] = .02; if (id === 'bike') { G.add(rider(-.22, .8, 0, .4, .98, .27, -.02, .28)); h[0] = .92; t[0] = .75; t[1] = .02; } if (id === 'rick') G.add(rider(.28, .72, 0, .66, 1.02, .2, .6, .3));
  if (id === 'h2r') G.add(G.man = racer()); G.lamps = lamps; G.add(shadowBlob(s.L, s.W)); G.S = s; G.kind = id; G.nose = { x: s.L / 2, y: h[0], z: h[1] }; G.rear = { y: t[0], z: t[1] }; G.paint = paint; return G;
}

/* ---------- crash damage ---------- */
// push the body in around the point (x, y, z), given in the car's own metres. k = 0 light touch .. 1 heavy crash
export function dent(G, x, y, z, k) {
  const S = G.S, own = !!G.lamps, R = .38 + k * .85, deep = .035 + k * .42, l = Math.hypot(x, z * 1.4) || 1, ix = -x / l, iz = -z * 1.4 / l, e = .12 + k * .1;
  for (const m of G.body?.children || []) {
    if (!m.role) continue; let g = m.geometry; const b = g.boundingBox || (g.computeBoundingBox(), g.boundingBox); if (x < b.min.x - R || x > b.max.x + R || z < b.min.z - R || z > b.max.z + R || y < b.min.y - R || y > b.max.y + R) continue;
    if (!own && !m.own) { g = m.geometry = g.clone(); m.own = true; } const p = g.attributes.position, n = g.attributes.normal, d = g.attributes.dmg, hit = [], o0 = m.p0 || (m.p0 = p.array.slice());
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), c = p.getY(i), f = p.getZ(i), q = Math.hypot(a - x, (c - y) * .8, f - z) / R; if (q >= 1) continue; const w = (1 - q * q) ** 2, u = Math.sin(a / e * 3.1 + 1.7 * Math.sin(c * 6)), v = Math.sin(c / e * 2.7 + f * 3), t = Math.sin(f / e * 2.9 + a * 4), r = .9 + .2 * (u * v + v * t + t * u), up = k > .45 && x > 0 && c > S.H * .42 && a > S.L * .12 ? w * k * .16 * (.5 + .5 * t * u) : 0; let D = deep * w * r; const j = i * 3, was = Math.hypot(a - o0[j], f - o0[j + 2]); D = Math.min(D, Math.max(0, .62 - was));
      p.setXYZ(i, a + ix * D, c + up - (k > .3 ? D * .12 : 0), f + iz * D + u * v * D * .17); if (d) d.setX(i, Math.min(1, d.getX(i) + w * (.35 + k * 1.1))); hit.push(i);
    }
    if (!hit.length) continue; p.needsUpdate = true; if (d) d.needsUpdate = true; const old = n.clone(); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.count * 3), 3)); g.computeVertexNormals(); /* bytes are too coarse for small triangles: they came out black */ const nn = g.attributes.normal; const T = new Set(hit); for (let i = 0; i < p.count; i++) { if (!T.has(i)) nn.setXYZ(i, old.getX(i), old.getY(i), old.getZ(i)); else if (nn.getX(i) * old.getX(i) + nn.getY(i) * old.getY(i) + nn.getZ(i) * old.getZ(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i)); } nn.needsUpdate = true;
  }
}
// tear the bumper off one end: returns it as a loose piece, and leaves the dark metal behind it showing
export function tear(G, end) {
  const S = G.S, out = new THREE.Group(), x0 = S.L / 2 - (S.g === 4 ? .22 : .34), y1 = S.H * .36; let got = 0; if (!G.lamps || S.g === 5) return null;
  for (const m of G.body.children) { if (!m.role || m.role === 'G') continue; const g = m.geometry, p = g.attributes.position, I = g.index.array, keep = [], loose = []; for (let i = 0; i < I.length; i += 3) { let ok = true; for (let k = 0; k < 3; k++) { const v = I[i + k]; if (p.getX(v) * end < x0 || p.getY(v) > y1) { ok = false; break; } } (ok ? loose : keep).push(I[i], I[i + 1], I[i + 2]); }
    if (loose.length < 30) continue; got += loose.length; const h = g.clone(); h.setIndex(loose); const q = new THREE.Mesh(h, m.material); q.castShadow = true; out.add(q); m.i0 ||= g.index; g.setIndex(keep); }
  if (got < 200) return null; const beam = new THREE.Group(), dk = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: .9 }), mt = new THREE.MeshStandardMaterial({ color: '#6f7377', roughness: .5, metalness: .7 }), add = (a, b, c, x, y, mm) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), mm); m.position.set(x * end, y, 0); beam.add(m); }; add(.2, y1 * .74, S.W * .64, x0 - .3, y1 * .6, dk); add(.08, .1, S.W * .66, x0 - .17, y1 * .74, mt); beam.fix = 1; G.body.add(beam); return out;
}
// like new again
export function repair(G) {
  for (const m of [...G.body?.children || []]) { if (m.fix) { G.body.remove(m); continue; } if (!m.role) continue; const g = m.geometry; if (m.i0) { g.setIndex(m.i0); m.i0 = null; } if (m.p0) { g.attributes.position.array.set(m.p0); g.attributes.position.needsUpdate = true; m.p0 = null; if (g.attributes.dmg) { g.attributes.dmg.array.fill(0); g.attributes.dmg.needsUpdate = true; } const src = loaded(G.kind)?.body.find(q => q.g.attributes.normal.count === g.attributes.normal.count && q.role === m.role); if (src) g.setAttribute('normal', src.g.attributes.normal.clone()); } }
  for (const w of G.wheels) w.h.rotation.x = 0;
}
