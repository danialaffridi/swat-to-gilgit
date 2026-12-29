// People: real human heads and hands (MakeHuman, CC0) in shalwar kameez, with waistcoats, caps, beards and hair.
// Every man is one set of parts on a small skeleton; a pose is given by where the arms and legs point (x = forward, y = up, z = right).
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let D = null, wait = null; const queue = [];
export let mat = null;
const HIPS = 0, WAIST = 1, CHEST = 2, NECK = 3, HEAD = 4;

export function load(phone) {
  return wait ||= (async () => {
    const j = await (await fetch('data/people/people.json')).json(), h = j.h, raw = atob(j.b), u8 = new Uint8Array(raw.length), P = {}; for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i); const buf = u8.buffer, o = 0;
    for (const [k, p] of Object.entries(h.parts)) P[k] = { n: p.n, p: p.p.map(a => new Int16Array(buf, o + a, p.n * 3)), nn: p.nn.map(a => new Int8Array(buf, o + a, p.n * 3)), uv: p.uv.map(a => new Uint16Array(buf, o + a, p.n * 2)), b: new Uint8Array(buf, o + p.b, p.n * 4), w: new Uint8Array(buf, o + p.w, p.n * 4), i: new Uint16Array(buf, o + p.i, p.t * 3), m: p.m != null ? new Uint8Array(buf, o + p.m, p.n * 3) : null };
    const J = h.joints.map(j => V(...j)); fur(P); const t = await new THREE.TextureLoader().loadAsync('data/people/people.webp'); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = phone ? 2 : 8; mat = cloth(t); D = { P, J, par: h.parent, phone }; for (const f of queue.splice(0)) f(); return D;
  })().catch(e => { console.warn('people', e); return null; });
}
export const ready = f => D ? f() : queue.push(f);

// which triangles of the head carry beard, moustache or hair
function fur(P) { const h = P.head; { const q = P.kameez, o = []; for (let k = 0; k < q.i.length; k += 3) if (!(q.m[q.i[k] * 3] && q.m[q.i[k + 1] * 3] && q.m[q.i[k + 2] * 3])) o.push(q.i[k], q.i[k + 1], q.i[k + 2]); P.under = { ...q, i: o }; P.shirt = { ...q, i: o, hem: .74 }; } P.tri = [0, 1, 2].map(k => { const o = []; for (let q = 0; q < h.i.length; q += 3) if (h.m[h.i[q] * 3 + k] + h.m[h.i[q + 1] * 3 + k] + h.m[h.i[q + 2] * 3 + k] > 120) o.push(h.i[q], h.i[q + 1], h.i[q + 2]); return o; }); }

function cloth(map) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .88, metalness: 0, envMapIntensity: .7, side: THREE.DoubleSide }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fz; varying vec2 vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ=fz;');
    // the picture says how much of the cloth colour it takes (alpha); hair is cut into fine threads
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ; float hz(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }').replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv); diffuseColor.rgb*=tx.rgb;').replace('#include <color_fragment>', `diffuseColor.rgb=tx.rgb*mix(vec3(1.),vColor.rgb,tx.a);
      if(vZ.y>0.){ vec2 q=vMapUv*2048./1.35; float w=max(fwidth(q.x),fwidth(q.y)), h=mix(hz(floor(q)),.5,smoothstep(.8,2.2,w)); if(h>vZ.y*1.25*(1.-vZ.x*.72)) discard; diffuseColor.rgb=vColor.rgb*(.45+.75*vZ.x)*(.75+.5*hz(floor(q)+7.)); }`);
  }; m.customProgramCacheKey = () => 'people'; return m;
}

/* ---- pose ---- */
const DN = V(0, -1, 0), q0 = new THREE.Quaternion(), M4 = () => new THREE.Matrix4();
const dir = a => V(...a).normalize();
// hands: relaxed by the side; work: both forearms up in front; hold: right hand to the chest; talk: right hand open in front; hip: hand on the hip; cross: hands held together in front
export const POSES = {
  stand: { ua: [.02, -1, .20], fa: [.26, -1, .04] }, rest: { ua: [.05, -1, .17], fa: [.34, -1, -.04], R: { ua: [-.03, -1, .2], fa: [.17, -1, .05] }, sway: 1 },
  work: { ua: [.42, -1, .22], fa: [1, -.12, -.22], R: { ua: [.52, -1, .18], fa: [1, .1, -.28] }, nod: .28, lean: .08 },
  talk: { ua: [.02, -1, .19], fa: [.3, -1, .02], R: { ua: [.3, -1, .24], fa: [.95, .42, -.1] } },
  aim: { ua: [.55, -.78, .10], fa: [1, .50, -.42], R: { ua: [.55, -.78, .10], fa: [1, .56, -.30] } },
  hold: { ua: [.05, -1, .2], fa: [.28, -1, .02], R: { ua: [.34, -1, .2], fa: [.72, .5, -.62] } },
  cross: { ua: [.22, -1, .24], fa: [.74, -.62, -.52], R: { ua: [.24, -1, .24], fa: [.76, -.5, -.5] } },
  hip: { ua: [-.26, -1, .72], fa: [.5, -.72, -.62], R: { ua: [.03, -1, .19], fa: [.3, -1, .02] }, sway: 1 },
  sit: { ua: [.26, -1, .20], fa: [.94, -.42, -.12], leg: 1, lean: .05 }, sip: { ua: [.26, -1, .2], fa: [.94, -.42, -.12], R: { ua: [.42, -1, .2], fa: [.55, .75, -.35] }, leg: 1, lean: .02 }
};
const rot = (from, to) => new THREE.Quaternion().setFromUnitVectors(from, to);
function skeleton(o) {
  const J = D.J, p = POSES[o.pose] || POSES.stand, Q = [], T = [], put = (b, q, par) => { Q[b] = q; T[b] = par < 0 ? J[b].clone() : J[b].clone().sub(J[par]).applyQuaternion(Q[par]).add(T[par]); }, ax = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
  const sway = p.sway ? .035 * (o.flip ? -1 : 1) : 0, le = (p.lean || 0) + (o.lean || 0); put(HIPS, ax(sway, 0, 0), -1); if (p.leg) T[HIPS].y += (o.sit || .45) - J[11].y + .085;
  put(WAIST, ax(-sway * .6, 0, -le * .5), HIPS); put(CHEST, ax(-sway * .9, (o.turn || 0) * .15, -le), WAIST); put(NECK, ax(0, (o.turn || 0) * .5, -(p.nod || 0) * .3 - (o.nod || 0) * .4 + .02), CHEST); put(HEAD, ax((o.tip || 0), (o.turn || 0), -(p.nod || 0) - (o.nod || 0)), NECK);
  for (const [s, a, l] of [[-1, 5, 11], [1, 8, 14]]) {
    const u = o.flip ? -s : s, mir = v => { const d = dir([v[0], v[1], v[2] * s]); return d; }; let k = u > 0 && p.R ? p.R : p;
    if (o.arm != null) { const w = Math.sin(o.step + (s > 0 ? Math.PI : 0)) * o.arm, r = o.run || 0; k = { ua: [.02 + w * .8 - r * .1, -1, .19 + r * .06], fa: [.24 + Math.max(0, w) * .55 + r * (1.05 + w * .6), -1 + r * .75, .02 - r * .22] }; }
    const du = J[a + 1].clone().sub(J[a]).normalize(), df = J[a + 2].clone().sub(J[a + 1]).normalize(), qc = Q[CHEST], w1 = rot(du, mir(k.ua)); put(a, qc.clone().multiply(w1), CHEST); const w2 = rot(df.clone().applyQuaternion(w1), mir(k.fa)).multiply(w1); put(a + 1, qc.clone().multiply(w2), a); put(a + 2, Q[a + 1].clone(), a + 1);
    const th = J[l + 1].clone().sub(J[l]).normalize(), sh = J[l + 2].clone().sub(J[l + 1]).normalize(); let ht, hs, qf = q0.clone();
    if (p.leg) { ht = dir([1, -.10, .16 * s]); hs = dir([.10, -1, .02 * s]); } else if (o.step != null) { const g = Math.sin(o.step + (s > 0 ? 0 : Math.PI)), k2 = Math.max(0, Math.cos(o.step + (s > 0 ? 0 : Math.PI))); const m = o.amp ?? 1, n = o.run || 0; ht = dir([(g * .42 + k2 * .16) * m + n * (.12 + k2 * .35), -1, .05 * s]); hs = dir([(g * .42 - k2 * .62) * m - .05 * m - n * k2 * 1.1, -1, .04 * s]); qf = ax(0, 0, (-k2 * .35 + Math.max(0, g) * .2) * m); } else { ht = dir([.02 + (s * (o.flip ? -1 : 1) > 0 ? .05 : -.02), -1, .022 * s]); hs = dir([0, -1, .022 * s]); }
    const y1 = rot(th, ht); put(l, y1, HIPS); T[l] = J[l].clone().sub(J[HIPS]).applyQuaternion(Q[HIPS]).add(T[HIPS]); put(l + 1, rot(sh.clone().applyQuaternion(y1), hs).multiply(y1), l); put(l + 2, qf.multiply(ax(0, -s * .12, 0)), l + 1);
  }
  return Q.map((q, b) => M4().compose(T[b], q, V(1, 1, 1)).multiply(M4().makeTranslation(-J[b].x, -J[b].y, -J[b].z)));
}

/* ---- one crowd = one mesh ---- */
const col = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; }, SKIN = ['#f3e2d6', '#dcc6b6', '#efdccd', '#cdb3a1'], HAIR = ['#120e0c', '#17110e', '#b9b2a8', '#15100d'];
class Out { constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.z = []; this.i = []; } }
function add(o, part, B, c, k = 0, fat = 0, shell, tuck) {
  const P = part.p[k % part.p.length], N = part.nn[k % part.nn.length], U = part.uv[k % part.uv.length], base = o.p.length / 3, idx = shell ? shell.i : part.i, map = new Int32Array(part.n).fill(-1), e = B.map(m => m.elements); let nx = base;
  for (let q = 0; q < idx.length; q++) {
    const v = idx[q]; if (map[v] < 0) {
      map[v] = nx++; let x = P[v * 3] / 16000, y = P[v * 3 + 1] / 16000, z = P[v * 3 + 2] / 16000, a = N[v * 3] / 127, b = N[v * 3 + 1] / 127, d = N[v * 3 + 2] / 127;
      if (part.hem && y < part.hem) y = part.hem; if (shell) { const m = part.m[v * 3 + shell.k] / 255, l = shell.len * shell.f * Math.min(1, m * 1.3), g = shell.drop * shell.f * Math.min(1, m * 1.3) * clamp((1.62 - y) / .1, 0, 1); x += a * l + g * .25; y += b * l - g; z += d * l * (1 - g * 2); o.z.push(shell.f + .001, m * shell.d); } else { if (tuck) { const f = -tuck * clamp((y - .93) / .05, 0, 1) * clamp((1.47 - y) / .06, 0, 1); x += a * f; z += d * f; } if (fat) { const f = fat * clamp((1.27 - y) / .2, 0, 1) * clamp((y - .5) / .3, .35, 1); x += (a > 0 ? a : a * .4) * f * 1.4; z += d * f; } o.z.push(0, 0); }
      let X = 0, Y = 0, Z = 0, A = 0, E = 0, F = 0; const tw = part.w[v * 4] + part.w[v * 4 + 1] + part.w[v * 4 + 2] + part.w[v * 4 + 3]; for (let j = 0; j < 4; j++) { const w = part.w[v * 4 + j] / tw; if (!w) continue; const m = e[part.b[v * 4 + j]]; X += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); Y += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); Z += w * (m[2] * x + m[6] * y + m[10] * z + m[14]); A += w * (m[0] * a + m[4] * b + m[8] * d); E += w * (m[1] * a + m[5] * b + m[9] * d); F += w * (m[2] * a + m[6] * b + m[10] * d); }
      const l = Math.hypot(A, E, F) || 1; o.p.push(X, Y, Z); o.n.push(A / l, E / l, F / l); o.u.push(U[v * 2] / 65535, U[v * 2 + 1] / 65535); o.c.push(c[0], c[1], c[2]); if (o.b) for (let j = 0; j < 4; j++) { o.b.push(part.b[v * 4 + j]); o.w.push(part.w[v * 4 + j] / tw); }
    } o.i.push(map[v]);
  }
}
// what a man looks like, from the few words the places use: c, vest, cap, beard, work, sit
const HATS = { pakol: ['pakol', '#a98e6b'], '#16264d': ['cap', '#16264d'], '#f2f0e6': ['topi', '#f6f4ec'], '#f2c21b': ['hard', '#f2c21b'], '#f07a1c': ['hard', '#f07a1c'] }, HI = new Set(['#c9df1c', '#f07a1c']);
export function look(o, seed = 0) {
  const h = n => { const v = Math.sin((seed + n) * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); }, police = o.cap === '#16264d', face = o.face ?? (o.beard ? (h(1) > .62 ? 2 : h(1) > .25 ? 1 : 3) : police ? (h(1) > .5 ? 1 : 3) : [0, 3, 0, 1][h(1) * 4 | 0]);
  return { ...o, face, skin: SKIN[(face + (h(2) * 2 | 0)) % 4], hair: HAIR[face], beard: o.beard ? (face === 2 ? 3 : h(3) > .5 ? 2 : 1) : 0, mou: o.beard ? 1 : police ? 1 : face === 2 ? 1 : h(4) > .35 ? 1 : 0, tall: .965 + h(5) * .075, fat: h(6) * h(6) * .05 + (face === 1 ? .012 : 0), turn: o.turn ?? (h(7) - .5) * .7, nod: o.nod ?? h(8) * .12 - .03, flip: h(9) > .5, pose: o.pose || (o.sit ? (h(10) > .5 ? 'sip' : 'sit') : o.work ? 'work' : police ? ['hip', 'stand', 'talk'][h(10) * 3 | 0] : ['stand', 'rest', 'talk', 'cross', 'hip', 'hold'][h(10) * 6 | 0]) };
}
export function bake(out, m) {
  const B = skeleton(m), at = M4().makeRotationY(m.a || 0).scale(V(m.tall, m.tall, m.tall)).setPosition(m.x || 0, m.y || 0, m.z || 0); B.forEach(b => b.premultiply(at)); return dress(out, m, B);
}
function dress(out, m, B) {
  const P = D.P;
  const skin = col(m.skin), kam = col(m.c || '#cfc6b0'), dark = kam.map(v => v * .96), hair = col(m.hair), f = m.face, hat = m.hat || m.cap ? m.hat || HATS[m.cap] || ['cap', m.cap] : null, fine = !D.phone, police = m.cap === '#16264d';
  add(out, P.head, B, skin, f); add(out, P.eye, B, [1, 1, 1], f); add(out, P.hand, B, skin); add(out, police ? P.shirt : m.vest ? P.under : P.kameez, B, kam, 0, m.fat, 0, m.vest ? .012 : 0); add(out, P.sleeve, B, kam); add(out, P.shalwar, B, police ? col('#1d2536') : m.pant ? col(m.pant) : dark); add(out, P.shoe, B, col(m.shoe ? m.shoe : police ? '#151416' : ['#4a2f1f', '#1d1917', '#6a4428', '#2a211c'][f]));
  if (m.vest) { const hi = HI.has(m.vest); add(out, hi ? P.hivis : P.vest, B, col(m.vest), 0, m.fat * 1.05); } if (hat) add(out, P[hat[0]], B, col(hat[1]));
  const sh = (k, n, len, drop, d) => { for (let j = 0; j < n; j++) add(out, P.head, B, hair, f, 0, { i: P.tri[k], k, f: j / (n - 1), len, drop, d }); };
  if (m.beard) sh(0, fine ? [0, 5, 6, 8][m.beard] : 4, [0, .007, .013, .021][m.beard], [0, .001, .016, .052][m.beard], .95); if (m.mou) sh(1, fine ? 4 : 3, .0065, .002, .95); if (!hat) sh(2, fine ? 6 : 4, .016, 0, .97); return out;
}
export function geometry(out) { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(out.p, 3)); g.setAttribute('normal', F(out.n, 3)); g.setAttribute('uv', F(out.u, 2)); g.setAttribute('color', F(out.c, 3)); g.setAttribute('fz', F(out.z, 2)); g.setIndex(out.i); return g; }
// adds the men of a place to it as soon as the people are loaded
export function crowd(parent, list, shift = V(0, 0, 0)) {
  ready(() => { const o = new Out(); for (const m of list) bake(o, look(m, m.seed ?? Math.round((m.x || 0) * 7 + (m.z || 0) * 13) + (m.c || '').length + parseInt((m.c || '#777').slice(1), 16) % 97)); const q = new THREE.Mesh(geometry(o), mat); q.castShadow = q.receiveShadow = true; q.position.copy(shift); q.userData.men = list; parent.add(q); });
}

// one man who moves: the graphics card bends him, pose(o) sets the skeleton (step = where he is in his stride, arm, amp, run)
export function person(m) {
  const o = new Out(); o.b = []; o.w = []; dress(o, m, Array.from({ length: 17 }, M4)); const g = geometry(o); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(o.b, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(o.w, 4));
  const bones = Array.from({ length: 17 }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }), q = new THREE.SkinnedMesh(g, mat); q.bindMode = 'detached'; q.bind(new THREE.Skeleton(bones, bones.map(M4)), M4()); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.scale.setScalar(m.tall || 1);
  const pose = s => { skeleton({ ...m, pose: 'stand', ...s }).forEach((b, i) => bones[i].matrixWorld.copy(b)); }; pose({}); return { q, pose, free() { q.removeFromParent(); g.dispose(); q.skeleton.dispose(); } };
}
