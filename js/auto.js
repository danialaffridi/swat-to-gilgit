// Loads the detailed vehicle models: packed meshes with paint, glass, lamps, coloured parts and textured parts.
import * as THREE from 'three';
const bytes = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const patchMR = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mr;varying vec2 vMR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR=mr;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMR;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=max(vMR.y,.06);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMR.x;'); }; return m; };
const D = THREE.DoubleSide, GLSL = '#include <common>\nattribute float dmg;varying float vDm;varying vec3 vPs;';
// parts of the player's car carry a damage amount per vertex: scratched paint, broken lamps, cracked glass
export function wear(m, kind) {
  const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', GLSL).replace('#include <begin_vertex>', '#include <begin_vertex>\nvDm=dmg;vPs=position;');
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDm;varying vec3 vPs;float dh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float dn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}');
    if (kind === 'paint') { m.userData.st ||= { value: new THREE.Vector4(0, 0, 0, 0) }; s.uniforms.uSt = m.userData.st; f = f.replace('varying float vDm;', 'varying float vDm;uniform vec4 uSt;').replace(m.userData.p ? 'float roughnessFactor=mix(.55,uFr,pm);' : '#include <roughnessmap_fragment>', w => w + '\nif(uSt.w>.5){float sz=abs(abs(vPs.z)-.2);diffuseColor.rgb=mix(diffuseColor.rgb,uSt.rgb,(1.-smoothstep(.098,.104,sz))*' + (m.userData.p ? 'pm' : '1.') + ');}if(vDm>.01){float n=dn(vPs*vec3(26.,60.,26.))*.6+dn(vPs*vec3(6.,150.,6.))*.4,k=smoothstep(1.-vDm*.85,1.08-vDm*.62,n+.12);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.16,.155,.15),vec3(.42,.42,.43),dn(vPs*40.)),k);roughnessFactor=mix(roughnessFactor,.8,k);}'); }
    if (kind === 'lamp') f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vDm>.3){float b=smoothstep(.3,.6,vDm);totalEmissiveRadiance*=1.-b;diffuseColor.rgb*=1.-b*(.6+.38*step(.45,dn(vPs*38.)));}');
    if (kind === 'glass') f = f.replace('#include <color_fragment>', '#include <color_fragment>\nif(vDm>.05){vec2 q=vPs.zy*vec2(1.,1.3)-vec2(.22,1.5);float a=atan(q.y,q.x),r=length(q),w=dn(vPs*7.)*.5;float c1=abs(fract((a+w*.25)*2.2)-.5),c2=abs(fract((r+w*.12)*6.+floor((a+w*.25)*2.2)*.37)-.5);float l=smoothstep(.035/(r*2.+.25),0.,c1*.5)+smoothstep(.06,0.,c2)*step(r,.75)*.8;l=clamp(l,0.,1.)*smoothstep(.05,.45,vDm);diffuseColor=mix(diffuseColor,vec4(.85,.9,.92,.85),l);}');
    s.fragmentShader = f;
  }; const key = m.customProgramCacheKey?.bind(m); m.customProgramCacheKey = () => 'w' + kind + (m.userData.p ? 'mask' : ''); return m;
}
export const CM = {
  part: patchMR(new THREE.MeshStandardMaterial({ vertexColors: true, side: D })),
  glass: new THREE.MeshPhysicalMaterial({ color: '#0b1115', roughness: .03, metalness: 0, transparent: true, opacity: .62, side: D, envMapIntensity: 1.5, depthWrite: false, specularIntensity: 1 }),
  dark: new THREE.MeshStandardMaterial({ color: '#0b1115', roughness: .05, metalness: .1, side: D }),
  amber: new THREE.MeshStandardMaterial({ color: '#d9730d', roughness: .2, side: D }),
  head: new THREE.MeshStandardMaterial({ color: '#dfe6ea', roughness: .1, metalness: .3, emissive: '#fff2d2', emissiveIntensity: 0, side: D }),
  tail: new THREE.MeshStandardMaterial({ color: '#a80d16', roughness: .15, emissive: '#ff1a12', emissiveIntensity: 0, side: D }),
};
const files = {}, ready = {};
function part(q, float) {
  const g = new THREE.BufferGeometry(), P = bytes(q.p, Uint16Array), n = P.length, p = new Float32Array(n), b = q.b; for (let i = 0; i < n; i++) { const k = i % 3; p[i] = b[k] + P[i] / 65535 * (b[k + 3] - b[k]); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(bytes(q.n, Int8Array), 3, true)); g.setIndex(new THREE.BufferAttribute(bytes(q.i, q.w === 4 ? Uint32Array : Uint16Array), 1));
  if (q.c) { const c = bytes(q.c, Uint8Array), m = c.length / 5, a = new Uint8Array(m * 3), e = new Uint8Array(m * 2), L = new THREE.Color(); const f = new Float32Array(m * 3); for (let i = 0; i < m; i++) { L.setRGB(c[i * 5] / 255, c[i * 5 + 1] / 255, c[i * 5 + 2] / 255, THREE.SRGBColorSpace); f[i * 3] = L.r; f[i * 3 + 1] = L.g; f[i * 3 + 2] = L.b; e[i * 2] = c[i * 5 + 3]; e[i * 2 + 1] = c[i * 5 + 4]; } g.setAttribute('color', new THREE.BufferAttribute(f, 3)); g.setAttribute('mr', new THREE.BufferAttribute(e, 2, true)); }
  if (q.u) { const u = bytes(q.u, Uint16Array), v = new Float32Array(u.length); for (let i = 0; i < u.length; i++) v[i] = q.ub[0] + u[i] / 65535 * (q.ub[1] - q.ub[0]); g.setAttribute('uv', new THREE.BufferAttribute(v, 2)); }
  g.computeBoundingSphere(); return { role: q.r, k: q.x, g };
}
// id + '.l' is the light version used for traffic
export function load(id, light) {
  const key = id + (light ? '.l' : ''); return files[key] || (files[key] = (async () => {
    const r = await fetch(`data/car/${key}.json`); if (!r.ok) throw new Error(key); const q = await r.json(), o = { ...q, body: q.body.map(p => part(p)), wheel: q.wheel.map(p => part(p)), map: {} };
    await Promise.all(Object.entries(q.tex).map(async ([k, [src, me, ro, mask, col]]) => { const im = new Image(); im.src = src; await im.decode(); const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; o.map[k] = { t, me: me < 0 ? .15 : me, ro: ro < 0 ? .45 : ro, mask, col }; }));
    return ready[key] = o;
  })().catch(e => { delete files[key]; throw e; }));
}
export const loaded = (id, light) => ready[id + (light ? '.l' : '')];
const texM = {};
function textured(o, k, paint, id) { // where the picture is marked as paint it takes the chosen colour
  const t = o.map[k], key = id + k + (t.mask ? paint.uuid : ''); if (texM[key]) return texM[key];
  const m = t.mask ? new THREE.MeshPhysicalMaterial({ map: t.t, roughness: .35, metalness: .1, clearcoat: 1, clearcoatRoughness: .05, side: D }) : new THREE.MeshStandardMaterial({ map: t.t, roughness: t.ro, metalness: t.me, side: D });
  m.userData.keep = 1; if (t.mask) { m.userData.p = { value: paint.color }; m.onBeforeCompile = s => { s.uniforms.uP = m.userData.p; s.uniforms.uR = { value: t.mask }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uP;uniform float uR;float pm;').replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv);pm=clamp((1.-tx.a)*2.,0.,1.);diffuseColor.rgb=mix(tx.rgb,uP*clamp(dot(tx.rgb,vec3(.2126,.7152,.0722))/uR,.35,1.12),pm);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.55,uFr,pm);').replace('uniform vec3 uP;', 'uniform vec3 uP;uniform float uFr;'); s.uniforms.uFr = m.userData.fr ||= { value: .3 }; }; m.customProgramCacheKey = () => 'mask'; } else m.color.set(t.col);
  return texM[key] = m;
}
export function assemble(id, o, paint, lamps, own) { // own: private copies of the body, so it can be dented
  const G = new THREE.Group(), body = new THREE.Group(), pick0 = p => p.role === 'P' ? paint : p.role === 'G' ? CM.glass : p.role === 'H' ? lamps?.head || CM.head : p.role === 'T' ? lamps?.tail || CM.tail : p.role === 'A' ? CM.amber : p.role === 'X' ? textured(o, p.k, paint, id + (own ? '' : '.l')) : CM.part, pick = p => { const m = pick0(p); if (!own) return m; if (p.role === 'G') return G.glass ||= wear(CM.glass.clone(), 'glass'); if (p.role === 'X' && o.map[p.k].mask && !m.userData.w) { m.userData.w = 1; wear(m, 'paint'); } return m; };
  for (const p of o.body) { const m = new THREE.Mesh(own ? p.g.clone() : p.g, pick(p)); if (own) m.geometry.setAttribute('dmg', new THREE.BufferAttribute(new Float32Array(p.g.attributes.position.count), 1)); m.castShadow = p.role !== 'G' && p.role !== 'H'; m.receiveShadow = own; m.role = p.role; if (p.role === 'G') m.renderOrder = 2; body.add(m); }
  G.add(body); G.body = body; G.wheels = []; const S = o.wh?.[o.src ?? 0];
  (o.wh || []).forEach((w, i) => { const h = new THREE.Group(), n = new THREE.Group(), t = new THREE.Group(); for (const p of o.wheel) { const m = new THREE.Mesh(p.g, pick0(p)); m.castShadow = own; t.add(m); } t.scale.setScalar(w[3] / S[3]); if (S[2] * w[2] < 0) t.rotation.y = Math.PI; n.add(t); h.add(n); h.position.set(w[0], w[1], w[2]); G.add(h); G.wheels.push({ h, w: n, front: w[5] !== undefined ? !!w[5] : i % 2 === 0 }); });
  return G;
}
