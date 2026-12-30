// Whole trees with a trunk, branches and photographed leaves, for the ones close to the car. Farther away stands a flat picture of the very same tree.
// Shapes made with EZ-Tree (MIT, Daniel Greenheck), barks from Poly Haven and TextureCan. data/trees.json holds the shapes, data/tex/leaves.webp 8 pictures: ash, poplar, oak, pine, blossom, three barks.
import * as THREE from 'three';
import { leafy } from './models.js';
const S = 512, KIND = { leaf: 'leaf', poplar: 'poplar', acacia: 'oak', pine: 'pine', bloom: 'bloom' }, MAX = { leaf: 70, poplar: 60, acacia: 50, pine: 90, bloom: 60 };
const un = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export class Trees {
  constructor(W, q) {
    this.W = W; this.R = q > 1 ? 105 : 62; this.k = q > 1 ? 1 : .5; this.un = { tA: { value: null }, tm: { value: 0 }, wd: { value: 1 } }; this.at = new THREE.Vector3(1e9, 0, 0); this.had = new Map(); this.kinds = new Set(Object.keys(KIND));
    const swing = `{ float lf=step(tm2.x,4.5), hh=position.y; vec2 q=instanceMatrix[3].xz; float w=sin(tm*1.1+q.x*.21+q.y*.13)*.6+sin(tm*2.3+q.x)*.3; transformed.xz+=vec2(.8,.45)*w*hh*hh*.0009*wd; transformed+=lf*wd*.035*vec3(sin(tm*3.1+position.x*2.3+position.y*3.),sin(tm*2.7+position.z*3.1),cos(tm*3.4+position.y*2.1+q.y)); }`;
    const pic = `vec4 tx=texture(tA,vec3(vMt.x,1.-vMt.y,floor(vMt.z+.5))); float bark=step(4.5,vMt.z);`;
    const m = this.mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: .3, alphaToCoverage: true });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 tu, tm2; varying vec4 vMt; varying vec3 vTi; uniform float tm,wd;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvMt=vec4(tu,tm2.x,tm2.y); { vec2 q=instanceMatrix[3].xz; float a=fract(instanceMatrix[0].x*13.7+instanceMatrix[2].x*7.3), b=fract(instanceMatrix[0].z*17.1+instanceMatrix[0].x*3.9); vTi=mix(vec3(.84,.92,.78),vec3(1.24,1.1,.86),a)*(.86+.32*b); } ${swing}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray tA; varying vec4 vMt; varying vec3 vTi;')
        .replace('#include <map_fragment>', `${pic} diffuseColor.rgb*=tx.rgb*vMt.w; if(bark<.5){ diffuseColor.a=min(1.,tx.a*1.25); diffuseColor.rgb*=vMt.z>3.5?vec3(1.12):vTi*(vMt.z>.5&&vMt.z<1.5?1.45:1.3); }`).replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); leafy(s);
    }; m.customProgramCacheKey = () => 'tree';
    const d = this.depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, alphaTest: .4 }); d.onBeforeCompile = s => { Object.assign(s.uniforms, this.un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 tu, tm2; varying vec4 vMt; uniform float tm,wd;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvMt=vec4(tu,tm2); ${swing}`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray tA; varying vec4 vMt;').replace('#include <map_fragment>', `${pic} diffuseColor.a=max(tx.a,bark);`); };
  }
  async load() {
    const [J, i] = await Promise.all([fetch('data/trees.json').then(r => r.json()), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data/tex/leaves.webp'; })]);
    const c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const x = c.getContext('2d', { willReadFrequently: true }), D = new Uint8Array(S * S * 32); x.drawImage(i, 0, 0); for (let k = 0; k < 8; k++) D.set(x.getImageData(k % 4 * S, (k >> 2) * S, S, S).data, k * S * S * 4);
    // the browser drops the colour under see-through parts: put the mean colour of the leaves there, so that no dark edge shows from far
    for (let k = 0; k < 5; k++) { let r = 0, g = 0, b = 0, n = 0; const o = k * S * S * 4; for (let p = 0; p < S * S * 4; p += 16) if (D[o + p + 3] > 200) { r += D[o + p]; g += D[o + p + 1]; b += D[o + p + 2]; n++; } r /= n; g /= n; b /= n; for (let p = 0; p < S * S * 4; p += 4) if (D[o + p + 3] < 90) { D[o + p] = r; D[o + p + 1] = g; D[o + p + 2] = b; } }
    const t = new THREE.DataArrayTexture(D, S, S, 8); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; this.un.tA.value = t;
    this.geo = {}; this.im = {}; const G = this.G = new THREE.Group(); for (const k in KIND) {
      const o = J[KIND[k]], g = new THREE.BufferGeometry(), P = un(o.p, Int16Array), U = un(o.u, Int16Array), M = un(o.m, Uint8Array), p = new Float32Array(P.length), u = new Float32Array(U.length), m = new Float32Array(M.length); for (let q = 0; q < p.length; q++) p[q] = P[q] / 2000; for (let q = 0; q < u.length; q++) u[q] = U[q] / 2000; for (let q = 0; q < m.length; q += 2) { m[q] = M[q]; m[q + 1] = M[q + 1] / 255; }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(un(o.n, Int8Array), 3, true)); g.setAttribute('tu', new THREE.BufferAttribute(u, 2)); g.setAttribute('tm2', new THREE.BufferAttribute(m, 2)); g.setIndex(new THREE.BufferAttribute(un(o.i, Uint16Array), 1)); g.computeBoundingSphere(); this.geo[k] = g;
      const n = Math.ceil(MAX[k] * this.k), im = this.im[k] = new THREE.InstancedMesh(g, this.mat, n); im.count = 0; im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.customDepthMaterial = this.depth; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.add(im);
    } this.ok = true; this.all();
  }
  // a tree that belongs to a place (rest area, tea house) is always the full one
  grow(im, k) { if (!this.ok) { (this.wait ||= []).push([im, k]); return; } im.geometry = this.geo[k]; im.material = this.mat; im.customDepthMaterial = this.depth; im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); }
  all() { for (const [im, k] of this.wait || []) this.grow(im, k); this.wait = null; }
  tick(dt, C) { // C: the camera in the scene
    this.un.tm.value += dt; if (!this.ok) return; const W = this.W, key = W.ox + ',' + W.oy + ',' + W.turfN; if (key === this.key && this.at.distanceToSquared(C) < 25) return; const same = key === this.key; this.key = key; this.at.copy(C);
    if (!this.put) { this.put = 1; W.place(this.G, 0, 0); } const G = this.G; G.userData.x = W.ox; G.userData.y = W.oy; G.position.set(0, 0, 0);
    const L = {}, R2 = this.R * this.R; for (const k in KIND) L[k] = []; const now = new Map(), z = zero;
    for (const c of W.chunks.values()) if (!c.lod) for (const im of c.children) { const a = im.trees; if (!a) continue; const px = c.position.x - C.x, py = c.position.y - C.y, pz = c.position.z - C.z, l = L[im.kind]; for (let i = 0, j = 0; i < a.length; i += 5, j++) { const x = a[i] + px, z = a[i + 2] + pz, d = x * x + z * z + (a[i + 1] + py) ** 2 * .3; if (d < R2) l.push([d, im, j, c]); } }
    for (const k in L) { const im = this.im[k], l = L[k], n = Math.min(l.length, im.instanceMatrix.count); if (l.length > n) l.sort((a, b) => a[0] - b[0]); for (let i = 0; i < n; i++) { const [, o, j, c] = l[i], a = o.trees, e = j * 5; mx.makeRotationY(a[e + 4]); mx.scale(v3.setScalar(a[e + 3])); mx.setPosition(a[e] + c.position.x, a[e + 1] + c.position.y, a[e + 2] + c.position.z); im.setMatrixAt(i, mx); let h = now.get(o); if (!h) now.set(o, h = new Set()); h.add(j); } im.count = n; im.instanceMatrix.needsUpdate = n > 0; }
    // the flat pictures of the same trees go away
    for (const [o, h] of this.had) { const w = now.get(o); let ch = false; for (const j of h) if (!w?.has(j)) { const a = o.trees, e = j * 5; mx.makeRotationY(a[e + 4]); mx.scale(v3.setScalar(a[e + 3])); mx.setPosition(a[e], a[e + 1], a[e + 2]); o.setMatrixAt(j, mx); ch = true; } if (ch) o.instanceMatrix.needsUpdate = true; }
    for (const [o, h] of now) { const w = this.had.get(o); let ch = false; for (const j of h) if (!w?.has(j)) { o.setMatrixAt(j, z); ch = true; } if (ch) o.instanceMatrix.needsUpdate = true; } this.had = now;
  }
}
const mx = new THREE.Matrix4(), v3 = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -500, 0);
