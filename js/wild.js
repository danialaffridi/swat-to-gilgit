// Animals that live beside the road: grazing in the fields, standing about in the bazaars, and wild markhor on the cliffs of the Indus gorge.
import * as THREE from 'three';
import { geoOf, hide, KINDS } from './herd.js';
const CL = 20, clamp = (v, a, b) => v < a ? a : v > b ? b : v, turn = (a, b) => { const d = b - a; return d - Math.round(d / 6.28319) * 6.28319; };
// the places where markhor stand, as kilometres of the road, from the gorge after Dasu to the last cliffs before Gilgit
export const MARKHOR = [262.5, 288, 312, 334, 356, 379, 401, 424, 442, 458.5, 472, 487, 503, 517, 529, 564, 583, 601, 624, 652, 671, 684.6];
export class Wild {
  constructor(scene, W, q, d) {
    this.s = scene; this.W = W; this.d = d; this.far = [130, 210, 300][q]; this.hi = [14, 30, 48][q]; this.lo = [16, 26, 34][q]; this.sets = {}; this.cells = new Map(); this.seen = new Set(); this.t = 0; this.L = []; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.P = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  clear() { this.cells.clear(); this.L.length = 0; for (const k in this.sets) this.sets[k].count = 0; this.t = 0; }
  // the height of the land as it is drawn, not as it is reckoned: far pieces are coarser
  ground(x, y) {
    const a = Math.floor(x / CH), b = Math.floor(y / CH), C = this.W.chunks.get(a + ',' + b); if (!C) return null; const p = C.children[0].geometry.attributes.position, m = Math.round(Math.sqrt(p.count + 4)) - 2, st = CH / (m - 1), u = clamp((x - a * CH) / st, 0, m - 1.001), v = clamp((y - b * CH) / st, 0, m - 1.001), i = u | 0, j = v | 0, A = p.array, h = (i, j) => A[(j * m + i) * 3 + 1], s = u - i, t = v - j;
    const h0 = h(i, j), h1 = h(i + 1, j), h2 = h(i, j + 1), h3 = h(i + 1, j + 1); return s > t ? h0 + (h1 - h0) * s + (h3 - h1) * t : h0 + (h3 - h2) * s + (h2 - h0) * t; // the two triangles of the square
  }
  house(x, y, r = 1.5) { const G = this.d.G(), a = Math.floor(x / CH), b = Math.floor(y / CH); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const h of G.bld.get(G.key(i, j)) || []) if (Math.hypot(h[0] / 2 - x, h[1] / 2 - y) < Math.hypot(h[2], h[3]) / 4 + r) return true; return false; }
  add(cell, k, o, x, y, a, s, wild) { cell.push({ k, o, x, y, z: null, a, s, ph: Math.random() * 60, g: 0, wild, a1: a, run: 0, go: 0, w: 1 + Math.random() * 9, free: KINDS[k].r }); }
  // what lives in one stretch of road, on one side of it
  fill(c, sd) {
    const G = this.d.G(), cell = [], i = Math.round((c + .5) * CL), r = hash(c * 2 + sd, 511), r2 = hash(c * 2 + sd, 512), r3 = hash(c * 2 + sd, 513); if (i < 60 || i > G.main - 60 && i < G.J0 + 30 || i > G.n - 40) return cell; const o = {}, t = G.rt[i], s = sd ? 1 : -1, z = G.at(i, o).z;
    const town = t === T_CITY || (G.bz[i] & (sd ? 2 : 1)), mw = t === T_MW, jp = i >= G.main; let k, n, a, b;
    if (town) { if (r > (t === T_CITY ? .8 : .72)) return cell; k = ['dog', 'goat', 'dog', 'donkey', 'cow', 'goat', 'dog'][r2 * 7 | 0]; n = k === 'goat' ? 2 + r3 * 4 | 0 : k === 'dog' ? 1 + r3 * 3 | 0 : 1 + r3 * 1.6 | 0; a = 1.3; b = k === 'dog' ? 3.4 : 2.9; }
    else if (mw) { if (r > .42) return cell; k = ['cow', 'buffalo', 'goat', 'sheep', 'cow'][r2 * 5 | 0]; n = (k === 'goat' || k === 'sheep' ? 7 : 3) + r3 * 5 | 0; a = 10; b = 44; }
    else { if (r > (jp ? .3 : .55)) return cell; const L = z > 2600 ? ['yak', 'yak', 'goat', 'horse', 'sheep'] : i < 14600 ? ['cow', 'buffalo', 'goat', 'sheep', 'donkey', 'cow', 'horse'] : i < 21000 ? ['goat', 'cow', 'sheep', 'goat', 'horse', 'donkey'] : ['goat', 'sheep', 'goat', 'cow', 'donkey', 'goat', 'horse']; k = L[r2 * L.length | 0]; n = (k === 'goat' || k === 'sheep' ? 6 : 2) + r3 * (k === 'goat' || k === 'sheep' ? 7 : 4) | 0; a = jp ? 3 : 4.5; b = jp ? 16 : 34; }
    const big = KINDS[k].r > .7, steep = k === 'goat' ? .75 : big ? .3 : .45, i0 = i + (hash(c, 514 + sd) - .5) * CL * .7, l0 = a + (b - a) * hash(c, 516 + sd), W2 = town ? 9 : big ? 16 : 11;
    for (let q = 0; q < n * 7 && cell.length < n; q++) { // a loose group round one spot, on ground that is flat enough and free
      const u = i0 + (hash(c * 40 + q, 517 + sd) - .5) * W2 / 5, j = clamp(Math.round(u), 2, G.n - 3); if (G.f[j] & 6 || G.sp[j]) continue; G.at(u, o); const l = o.hw + clamp(l0 + (hash(c * 40 + q, 519 + sd) - .5) * W2 * (town ? .15 : 1), a, b) + (mw && s > 0 ? 0 : 0), lat = mw && s > 0 ? OPP + l : l, x = o.x + o.dy * lat * s, y = o.y - o.dx * lat * s;
      if (Math.min(...cell.map(e => Math.hypot(e.x - x, e.y - y)), 99) < KINDS[k].r * 2.1 + .4) continue; const h = this.ground(x, y); if (h == null) { cell.miss = 1; continue; } if (Math.abs(h - o.z) > (town ? 1.2 : 16)) continue; const e = 1.2, gx = (this.ground(x + e, y) ?? h) - h, gy = (this.ground(x, y + e) ?? h) - h; if (Math.hypot(gx, gy) / e > steep) continue;
      const w = G.stream(x, y); if (w && w.d < 5) continue; if (this.house(x, y, town ? .3 : 1.5)) continue; const v = KINDS[k].o; this.add(cell, k, v[hash(c * 40 + q, 521 + sd) * v.length | 0], x, y, hash(c * 40 + q, 523) * 6.28, .88 + hash(q, c) * .2);
    }
    return cell;
  }
  // a family of markhor on the rocks above the road: finds the flattest ledges between 5 and 34 m up
  cliff(km) {
    const G = this.d.G(), cell = [], o = {}, C = []; let miss = 0;
    for (let q = 0; q < 620; q++) { const u = km * 100 + (hash(q, km * 10 | 0) - .5) * 26, j = Math.round(u); if (G.f[j] & 6 || G.sp[j] || G.bz[j]) continue; G.at(u, o); const s = q & 1 ? 1 : -1, l = (o.hw + 7 + 34 * hash(q, 77)) * s, x = o.x + o.dy * l, y = o.y - o.dx * l, h = this.ground(x, y); if (h == null) { miss = 1; continue; } const up = h - o.z; if (up < 4 || up > 34) continue; const e = 1, a = this.ground(x + e, y) ?? h, b = this.ground(x - e, y) ?? h, c = this.ground(x, y + e) ?? h, d = this.ground(x, y - e) ?? h, sl = Math.hypot(a - b, c - d) / 2;
      const m = Math.abs(l) - o.hw, see = Math.atan2(up, m); if (see > 1.05 || this.house(x, y, 14)) continue; // straight above the car nobody can see them
      C.push({ x, y, u, s, l, up, sl, sc: sl * 1.1 + Math.abs(up - 9) * .026 + m * .016 }); }
    if (miss) { cell.miss = 1; return cell; }
    // can they be seen from the road, from beside them and from 60 m before?
    const sees = (p, back) => { G.at(p.u + back, o); const h = this.ground(p.x, p.y) + .7; for (let t = .12; t < .97; t += .06) { const x = o.x + (p.x - o.x) * t, y = o.y + (p.y - o.y) * t; if ((this.ground(x, y) ?? 0) > o.z + 1.4 + (h - o.z - 1.4) * t) return 0; } return 1; };
    C.sort((a, b) => a.sc - b.sc); C.length = Math.min(C.length, 150); for (const p of C) { const n = sees(p, 0) + sees(p, -3) + sees(p, -7); p.sc += [2.2, .7, .2, 0][n]; } C.sort((a, b) => a.sc - b.sc); if (!C.length || C[0].sl > .95) return cell; const A = C[0], n = 5 + hash(km * 10 | 0, 5) * 3 | 0;
    for (const p of C) { if (cell.length >= n) break; if (p.s !== A.s || Math.abs(p.u - A.u) > 3 || p.sc > A.sc + 1.1 || p.sl > 1.15 || cell.some(e => Math.hypot(e.x - p.x, e.y - p.y) < 2.7)) continue; G.at(p.u, o); const f = cell.length, k = f === 0 || f === 2 || f === 5 ? 'markhor' : 'markhorf', look = Math.atan2(o.dy, o.dx) + (hash(f, km * 10 | 0) > .5 ? 0 : Math.PI) + (hash(f, 9) - .5) * 1.2; this.add(cell, k, 0, p.x, p.y, look, k === 'markhor' ? .95 + hash(f, 3) * .12 : .9 + hash(f, 4) * .2, 1); cell[f].sl = p.sl; }
    return cell;
  }
  plan(P) {
    const G = this.d.G(), R = Math.ceil(this.far / 10 / CL) + 1, c0 = Math.floor(P.i / CL), keep = new Set(); let made = 0;
    for (let q = 0; q <= R * 2; q++) { const c = c0 + (q & 1 ? -(q + 1 >> 1) : q >> 1); for (const s of [0, 1]) { const id = c * 2 + s + ''; keep.add(id); if (this.cells.has(id) || made > 1) continue; const L = this.fill(c, s); made++; if (!L.miss) this.cells.set(id, L); } }
    if (P.i < G.main) for (const km of MARKHOR) if (Math.abs(P.i - km * 100) < this.far / 10 + 14) { const id = 'm' + km; keep.add(id); if (!this.cells.has(id) && made < 3) { const L = this.cliff(km); made += 2; if (!L.miss) { this.cells.set(id, L); L.km = km; } } }
    for (const k of this.cells.keys()) if (!keep.has(k)) this.cells.delete(k); this.L = [...this.cells.values()].flat();
  }
  set(id, k, o, n) { let s = this.sets[id]; if (!s) { const g = geoOf(id.endsWith('_') ? k + '_' : k, o).clone(), a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('gait', a); s = this.sets[id] = new THREE.InstancedMesh(g, hide(k, o), n); s.customDepthMaterial = hide(k, o).userData.depth; s.gait = a; s.castShadow = true; s.receiveShadow = !id.endsWith('_'); s.frustumCulled = false; s.max = n; this.s.add(s); } return s; }
  now() { for (let i = 0; i < 40; i++) { this.t = 0; this.update(.05, ...this.last); } }
  update(dt, P, cam, honk) {
    this.last = [P, cam, honk]; if ((this.t -= dt) < 0) { this.t = .3; this.plan(P); } const W = this.W, e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz) || 1, cx = cam.position.x + W.ox, cy = W.oy - cam.position.z, sp = Math.abs(P.v); for (const k in this.sets) this.sets[k].count = 0; let nh = 0;
    const L = this.L; for (const b of L) b.d = Math.hypot(b.x - cx, b.y - cy); L.sort((a, b) => a.d - b.d);
    for (const b of L) {
      if (b.d > this.far) break; const near = b.d < 60;
      if (near) { // feeds, takes a few steps now and then, and runs from a car that comes too close or sounds its horn
        const dx = b.x - P.x, dy = b.y - P.y, dc = Math.hypot(dx, dy); if (!(b.run > 0) && (dc < 3.5 + sp * (b.wild ? .2 : .28) && sp > 1.5 || honk && dc < (b.wild ? 42 : 20))) { b.run = 1.2 + Math.random() * 1.6; const o = this.d.G().at(P.i), s = Math.sign((b.x - o.x) * o.dy - (b.y - o.y) * o.dx) || 1; b.a1 = Math.atan2(-o.dx * s, o.dy * s) + (Math.random() - .5) * 1.1; }
        b.w -= dt; if (b.w < 0) { if (b.go > 0) { b.go = 0; b.w = 5 + Math.random() * 14; } else { b.go = 1; b.w = 1.5 + Math.random() * 3; if (!(b.run > 0)) b.a1 = b.a + (Math.random() - .5) * 1.5; } }
        b.run -= dt; const v = b.run > 0 ? (b.free > .9 ? 2.6 : 4) : b.go && !b.wild ? .45 : 0; b.g += (Math.min(1, v) - b.g) * (1 - Math.exp(-dt * 5)); b.a += turn(b.a, b.a1) * (1 - Math.exp(-dt * (b.run > 0 ? 6 : 1.2))) * Math.min(1, b.g * 2);
        if (v) { const x = b.x + Math.cos(b.a) * v * dt, y = b.y + Math.sin(b.a) * v * dt, G = this.d.G(), z = this.ground(x, y), o = G.at(P.i), l = Math.abs((x - o.x) * o.dy - (y - o.y) * o.dx), l0 = Math.abs((b.x - o.x) * o.dy - (b.y - o.y) * o.dx); if (z != null && Math.abs(z - (b.z ?? z)) < Math.max(.05, v * dt * 1.25) && (l > o.hw + 1.1 || l > l0) && !this.house(x, y, .2)) { b.x = x; b.y = y; b.z = null; } else { b.a1 = b.a + 1.7; b.g *= .7; if (b.run > 0) b.run = 0; } b.ph += dt * (2.2 + v * 2.1) / Math.max(.6, b.free) ; }
      }
      if (b.z == null || b.lod !== W.chunks.get(Math.floor(b.x / CH) + ',' + Math.floor(b.y / CH))) { b.lod = W.chunks.get(Math.floor(b.x / CH) + ',' + Math.floor(b.y / CH)); const z = this.ground(b.x, b.y); if (z == null) continue; b.z = z; const r = b.free * .5, c = Math.cos(b.a), s = Math.sin(b.a), f = this.ground(b.x + c * r, b.y + s * r) ?? z, k = this.ground(b.x - c * r, b.y - s * r) ?? z; b.p = Math.atan2(f - k, 2 * r) * .8; b.z = (f + k) / 2 - Math.abs(f - k) * .06; }
      const ax = b.x - cx, ay = -(b.y - cy), fwd = (ax * fx + ay * fz) / fl; if (fwd < -14 || b.d > 30 && fwd < b.d * .3) continue;
      const hi = b.d < (b.wild ? this.lo * 1.7 : this.lo) && nh < this.hi; if (hi) nh++; const id = b.k + b.o + (hi ? '' : '_'), S = this.set(id, b.k, b.o, hi ? 40 : 90); if (S.count >= S.max) continue; const n = S.count++;
      this.E.set(0, b.a, b.p); this.M.compose(this.P.set(b.x - W.ox, b.z, -(b.y - W.oy)), this.Q.setFromEuler(this.E), this.S.setScalar(b.s)); S.setMatrixAt(n, this.M); S.gait.setXY(n, b.g, b.ph);
      if (b.wild && b.d < 85 && fwd > b.d * .6) { const km = MARKHOR.find(k => Math.abs(P.i - k * 100) < 40); if (km && !this.seen.has(km)) { this.seen.add(km); this.d.spot(this.seen.size, MARKHOR.length); } }
    }
    for (const k in this.sets) { const s = this.sets[k]; s.visible = s.count > 0; if (s.count) { s.instanceMatrix.needsUpdate = true; s.gait.needsUpdate = true; } }
  }
}
