// Animals on the road: goats, sheep, cows, buffaloes, donkeys and yaks with their herder and dog. Animals face +X, up is +Y.
import * as THREE from 'three';
import { Mold } from './models.js';
import { man } from './stops.js';

// the bodies are made once by a small program (bones, muscles and skin in one smooth surface) and kept in data/animals.json
let D = null; const cache = {}, mats = {}, uT = { value: 0 };
export async function loadBeasts() { try { const j = await (await fetch('data/animals.json')).json(), raw = atob(j.b), u = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i); D = { h: j.h, b: u.buffer }; } catch (e) { console.warn('animals', e); } }
export function geoOf(k, i) {
  if (cache[k + i]) return cache[k + i]; const g = new THREE.BufferGeometry(); if (!D) return g; const h = D.h[k], n = h.n, A = (T, o, m) => new T(D.b, o, n * m), c = A(Uint8Array, h.c[i % h.c.length], 3), col = new Float32Array(n * 3); for (let q = 0; q < n * 3; q++) col[q] = Math.pow(c[q] / 255, 2.2);
  const p = A(Int16Array, h.p, 3), P = new Float32Array(n * 3); for (let q = 0; q < n * 3; q++) P[q] = p[q] / 12000; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(A(Int8Array, h.nn, 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('wa', new THREE.BufferAttribute(A(Uint8Array, h.w, 4), 4)); g.setAttribute('wb', new THREE.BufferAttribute(A(Uint8Array, h.w2, 4), 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(D.b, h.i, h.t * 3), 1)); return cache[k + i] = g;
}
// gait: x = how strongly it walks (0 stands), y = where it is in its step. Legs swing from hip and knee, the neck nods, a standing animal puts its head down to graze now and then
const MOVE = `attribute vec4 wa; attribute vec4 wb; attribute vec2 gait; uniform float tm; uniform vec4 pF, pH, pN; uniform vec2 pT; varying vec3 vP; varying float vG;
  void turn(inout vec3 p, inout vec3 n, vec2 c, float a){ float s=sin(a), k=cos(a); vec2 q=p.xy-c; p.xy=c+vec2(q.x*k-q.y*s,q.x*s+q.y*k); n.xy=vec2(n.x*k-n.y*s,n.x*s+n.y*k); }
  void alive(inout vec3 p, inout vec3 n){ float id=floor(wa.x/64.+.5), wl=wa.y/255., wk=wa.z/255., wn=wa.w/255., hd=step(1.5,id), g=gait.x, ph=gait.y+(hd>.5?0.:1.5708)+mod(id,2.)*3.14159; vec4 b=hd>.5?pH:pF;
    float lift=max(0.,cos(ph)); lift*=lift; if(wk>0.) turn(p,n,b.zw,-wk*g*lift*(hd>.5?.75:1.05)); if(wl>0.) turn(p,n,b.xy,wl*g*(sin(ph)*.36+lift*(hd>.5?.16:.2)));
    float st=1.-min(1.,g*3.), eat=smoothstep(.0,.5,sin(tm*.17+gait.y*3.1))*st; if(wn>0.) turn(p,n,pN.xy,wn*(-pN.z*eat+g*.05*sin(gait.y*2.+.6)+st*.04*sin(tm*.9+gait.y))); 
    if(wb.x>0.){ float t=wb.x/255.; float s=sin(tm*1.7+gait.y*2.)*sin(tm*.43+gait.y)*.5*t; float y=p.y-pT.y; p.z+=-y*s*.6; } if(wl<.02) p.y+=g*.012*pF.y*sin(gait.y*2.); }`;
function patch(s, k) { const v = D ? D.h[k].piv : Array(13).fill(0); s.uniforms.tm = uT; s.uniforms.pF = { value: new THREE.Vector4(v[0], v[1], v[2], v[3]) }; s.uniforms.pH = { value: new THREE.Vector4(v[4], v[5], v[6], v[7]) }; s.uniforms.pN = { value: new THREE.Vector4(v[8], v[9], v[10], 0) }; s.uniforms.pT = { value: new THREE.Vector2(v[11], v[12]) };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + MOVE).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ vec3 q=position; alive(q,objectNormal); }').replace('#include <begin_vertex>', 'vec3 transformed=position; { vec3 n0=vec3(0.,1.,0.); alive(transformed,n0); } vP=position; vG=wb.y/255.;'); }
// patches of a second colour: how big, how much, which colour, and how far forward they go
const SPOTS = { cow1: [2.7, .555, '#241d1a', .95], goat1: [5.2, .57, '#604634', .2], horse1: [9, .56, '#a9a39a', .5] };
export function hide(k, i = 0) {
  const id = k + i, sp = SPOTS[id]; if (mats[id]) return mats[id]; const m = mats[id] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, envMapIntensity: .7 }), big = KINDS[k].r > .8 ? 1 : 1.7, wool = k === 'sheep' ? 1 : k === 'yak' ? .8 : k === 'goat' || k === 'markhor' ? .45 : 0;
  m.onBeforeCompile = s => { patch(s, k); s.uniforms.s1 = { value: new THREE.Vector3(...(sp ? [sp[0], sp[1], sp[3]] : [1, 9, 0])) }; s.uniforms.s2 = { value: new THREE.Color(sp ? sp[2] : '#000') }; s.uniforms.fr = { value: new THREE.Vector2(big, wool) };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP; varying float vG; uniform vec2 fr; uniform vec3 s1, s2; float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float hair(vec3 p){ vec3 d=normalize(vec3(-.75,-.66,0.)); float a=dot(p,d); vec3 q=p-d*a; float c=n3(vec3(q*150.*fr.x)+d*a*14.*fr.x), w=n3(p*46.*fr.x)*.6+n3(p*95.*fr.x)*.4; return mix(c,w,fr.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float q=n3(vP*vec3(1.,1.,.8)*s1.x+3.7)*.78+n3(vP*s1.x*3.1)*.16+n3(vP*s1.x*14.)*.06; diffuseColor.rgb=mix(diffuseColor.rgb,s2*(.8+.4*n3(vP*9.)),smoothstep(s1.y-.012,s1.y+.012,q)*(1.-smoothstep(s1.z-.1,s1.z,vP.x))*(1.-vG)*step(.09,vP.y)); }
        float hh=0., nr=0.; { float fw=max(length(dFdx(vP)),length(dFdy(vP))); nr=(1.-smoothstep(.003,.009,fw))*(1.-vG); if(nr>0.) hh=hair(vP); diffuseColor.rgb*=1.+nr*(hh-.5)*mix(.62,.5,fr.y); diffuseColor.rgb*=.86+.28*n3(vP*7.*fr.x); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,vG);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(nr>0.){ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), R1=cross(sy,normal), R2=cross(normal,sx); float de=dot(sx,R1); vec3 nn=abs(de)*normal-sign(de)*(dFdx(hh)*R1+dFdy(hh)*R2)*nr*mix(.0022,.007,fr.y)/fr.x; float nl=dot(nn,nn); if(nl>1e-24&&nl<1e20) normal=nn/sqrt(nl); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float f=pow(1.-max(0.,dot(normal,geometryViewDir)),3.)*(1.-vG); reflectedLight.indirectDiffuse*=1.+f*.9; reflectedLight.directDiffuse*=1.+f*.35; }`);
  }; m.customProgramCacheKey = () => 'beast'; const d = m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = s => patch(s, k); d.customProgramCacheKey = () => 'beastd'; return m;
}
export const KINDS = { // n = how many cross together, r = half length for hits, v = walking speed
  sheep: { n: 12, r: .5, v: .8, t: 'Sheep', o: [0, 1] },
  goat: { n: 10, r: .5, v: 1, t: 'Goats', o: [0, 1] },
  cow: { n: 4, r: 1.1, v: .65, t: 'Cows', o: [0, 1] },
  buffalo: { n: 4, r: 1.2, v: .55, t: 'Buffaloes', o: [0] },
  yak: { n: 5, r: 1.2, v: .55, t: 'Yaks', o: [0, 1] },
  donkey: { n: 3, r: .9, v: .9, t: 'Donkeys', o: [0] },
  horse: { n: 3, r: 1.2, v: 1, t: 'Horses', o: [0, 1] },
  dog: { n: 1, r: .4, v: 1, t: 'Dog', o: [0] },
  markhor: { n: 3, r: .8, v: .9, t: 'Markhor', o: [0] },
  markhorf: { n: 4, r: .6, v: .9, t: 'Markhor', o: [0] } };
// a few animals standing still in one place, for meadows and yards
export function grazing(k, i, list) { const g = geoOf(k, i).clone(); g.setAttribute('gait', new THREE.InstancedBufferAttribute(Float32Array.from({ length: list.length * 2 }, (_, n) => n % 2 ? n * 2.3 : 0), 2)); const im = new THREE.InstancedMesh(g, hide(k, i), list.length); im.customDepthMaterial = hide(k, i).userData.depth; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0); list.forEach(([x, y, z, a, s = 1], n) => im.setMatrixAt(n, m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(U, a), new THREE.Vector3(s, s, s)))); im.castShadow = true; im.frustumCulled = false; return im; }

const MAX = 14, CELL = 125;
export class Herd {
  constructor(scene, d) { this.scene = scene; this.d = d; this.on = null; this.seen = new Set(); this.sets = {}; this.boys = ['#cdbf9f', '#8fa08c', '#7d93a8'].map((c, i) => { const m = new Mold(); man(m, 0, 0, 0, 0, { c, cap: i % 2 ? '#f2f0e6' : 'pakol', vest: i ? '#3a3f44' : '#4a3526', beard: i === 0 }); m.add(new THREE.CylinderGeometry(.018, .02, 1.5, 6), '#6b4c30', .22, .75, .3); const q = m.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 })); q.visible = false; scene.add(q); return q; }); this.boy = this.boys[0]; }
  set(k, i) { const id = k + i; let s = this.sets[id]; if (!s) { const g = geoOf(k, i).clone(), a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('gait', a); s = this.sets[id] = new THREE.InstancedMesh(g, hide(k, i), MAX); s.customDepthMaterial = hide(k, i).userData.depth; s.receiveShadow = true; s.frustumCulled = false; s.castShadow = true; s.gait = a; this.scene.add(s); } return s; }
  hideAll() { for (const k in this.sets) this.sets[k].visible = false; for (const b of this.boys) b.visible = false; }
  clear() { this.on = null; this.seen.clear(); this.hideAll(); }
  list() { return this.on ? this.on.filter(s => Math.abs(s.lat) < 5) : []; }
  // which animals live along this part of the road
  kind(i, z, h) { const G = this.d.G(), t = G.rt[i], L = i >= G.main ? z > 2500 ? ['yak', 'goat', 'horse', 'yak'] : ['goat', 'donkey'] : t === T_MW || t === T_CITY || i > 53500 && i < 55400 ? null : i > 55400 ? z > 2350 ? ['yak', 'goat', 'sheep', 'goat', 'cow'] : ['goat', 'sheep', 'cow', 'donkey'] : i < 14600 ? ['cow', 'buffalo', 'goat', 'donkey', 'cow'] : i < 21000 ? ['goat', 'cow', 'sheep', 'donkey'] : ['goat', 'sheep', 'cow', 'goat', 'donkey', 'sheep']; return L && L[h * L.length | 0]; }
  start(at, kind) { const K = KINDS[kind], w = Math.min(1, K.r); this.kindNow = kind; this.at = at; const nar = at >= this.d.G().main ? .36 : 1; this.on = Array.from({ length: K.n }, (_, k) => ({ i: at + (Math.random() - .5) * (K.n > 6 ? 1.5 : 1.1), lat: (-5.5 - Math.random() * 5 * w + k * .45 * w) * nar, m: 7.5 * nar, v: K.v * (.8 + Math.random() * .5), d: 1, p: Math.random() * 6, o: k % K.o.length, k: kind, r: K.r, s: .9 + Math.random() * .2, a: 0, w: 0 })); this.on.push({ i: at + .5, lat: -7 * nar, m: 7.5 * nar, v: .95, d: 1, p: 0, o: 0, k: 'dog', r: .4, s: 1, a: 0, w: 0 }); this.hideAll(); this.boy = this.boys[Math.random() * 3 | 0]; this.boy.visible = true; }
  update(dt, now, honk) {
    const { P, W, K } = this.d, G = this.d.G(), car = K(); uT.value = now;
    if (!this.on) { const fw = P.i + (Math.cos(P.h - this.d.dir()) < 0 ? -26 : 26), c = Math.floor(fw / CELL), at = c * CELL + 25 + hash(c, 91) * 85, i = Math.round(at), d = Math.abs(at - P.i); if (this.seen.has(c) || this.d.clear?.(at) || d < 17 || d > 36 || hash(c, 90) > .8 || i < 8000 || i >= G.main - 20 && i < G.J0 + 30 || i > G.n - 40 || G.f[i] & 6 || G.sp[i]) return; this.seen.add(c); const k = this.kind(i, G.z[i], hash(c, 92)); if (!k) return; this.start(at, k); }
    if (Math.abs(P.i - this.at) > 60 || Math.abs(P.i - this.at) > 14 && this.on.every(s => s.off || Math.abs(s.lat) > 6)) { this.on = null; this.hideAll(); return; }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), z1 = new THREE.Vector3(), slow = KINDS[this.kindNow].r > .9, fear = honk ? 45 : (slow ? 5 : 7) + Math.abs(P.v) * (slow ? .8 : 1.15), n = {}; for (const k in this.sets) this.sets[k].visible = false;
    for (const s of this.on) {
      const d = Math.hypot((s.i - P.i) * 10, s.lat - P.lat); let v = s.off && Math.abs(s.lat) > 7.4 ? 0 : s.off ? (slow ? 1.8 : 3) : s.v; if (d < fear && Math.abs(P.v) > 2) { v = slow ? 3.2 : 6; if (!s.off) s.d = s.lat > P.lat ? 1 : -1; s.off = 1; } s.lat += v * s.d * dt; if (s.lat > s.m) { s.lat = s.m; v = 0; } if (s.lat < -s.m - 1) { s.lat = -s.m - 1; if (s.off) v = 0; else s.d = 1; }
      const nx = car.L / 2 + s.r * .5, ny = car.W / 2 + s.r * (slow ? .9 : .6); if (d < nx + 1 && Math.abs(s.i - P.i) * 10 < nx && Math.abs(s.lat - P.lat) < ny) { if (slow && Math.abs(P.v) > 5) this.d.bang(Math.abs(P.v) * .4); P.v *= slow ? .55 : .9; s.lat = P.lat + Math.sign(s.lat - P.lat || 1) * (ny + .1); s.off = 1; }
      const o = G.at(s.i), x = o.x + o.dy * s.lat, y = o.y - o.dx * s.lat, z = Math.abs(s.lat) > o.hw + 1.3 ? G.height(x, y) : o.z, want = Math.atan2(-o.dx * s.d, o.dy * s.d); s.w += (v - s.w) * Math.min(1, dt * 4); const S = this.set(s.k, s.o), k = n[s.k + s.o] = (n[s.k + s.o] ?? -1) + 1; if (k >= MAX) continue; e.set(0, want + Math.sin(s.s * 97) * .22, 0); m.compose(p.set(x - W().ox, z, -(y - W().oy)), q.setFromEuler(e), z1.setScalar(s.s)); S.setMatrixAt(k, m); s.p += dt * (s.w < .02 ? 0 : (1.2 + s.w * (s.r > .8 ? 3.1 : 4.6))); S.gait.setXY(k, Math.min(1.35, s.w * (s.r > .8 ? 1.3 : 1.1)), s.p); S.count = k + 1; S.visible = true; S.instanceMatrix.needsUpdate = S.gait.needsUpdate = true;
    }
    const o = G.at(this.at + 1.3), l = -o.hw - 1.6, x = o.x + o.dy * l, y = o.y - o.dx * l; this.boy.position.set(x - W().ox, G.height(x, y) + .02, -(y - W().oy)); this.boy.rotation.y = Math.atan2(-o.dx, o.dy);
  }
}
