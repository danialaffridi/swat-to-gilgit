// Loads the detailed vehicle models: packed meshes with paint, glass, lamps, coloured parts and textured parts.
import * as THREE from 'three';
const bytes = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const patchMR = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mr;varying vec2 vMR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR=mr;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMR;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=max(vMR.y,.06);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMR.x;'); }; return m; };
const D = THREE.DoubleSide, GLSL = '#include <common>\nattribute float dmg;varying float vDm;varying vec3 vPs;';
// patterns painted over the colour (uSt.w = number, see parts.js) and special paints (uFx.w). p is in metres on the car, q runs from -1 to 1 along and across, 0 to 1 in height
const STRIPE = `
float sln(float e,float x){return 1.-smoothstep(e-.003,e+.003,x);}
float stripe(vec3 p,inout vec3 col){
  float w=uSt.w,z=abs(p.z),k=0.;vec3 q=vec3(p.x/uSg.x,p.y/uSg.y,p.z/uSg.z);float side=smoothstep(.74,.78,abs(q.z));
  if(w<1.5)k=sln(.1,abs(z-.2));
  else if(w<2.5)k=sln(.24,z);
  else if(w<3.5)k=max(sln(.035,abs(z-.13)),sln(.035,z));
  else if(w<4.5)k=max(sln(.11,abs(p.z-.34)),sln(.02,abs(p.z-.17)));
  else if(w<5.5)k=side*max(sln(.045,abs(p.y-.42)),sln(.012,abs(p.y-.33)));
  else if(w<6.5){float m=p.y-(.36+.3*smoothstep(.7,-.8,q.x)+.05*sin(p.x*2.2));k=side*max(sln(.06*(1.2-q.x),abs(m)),sln(.014,abs(m-.15)));}
  else if(w<7.5){float e=.42*uSg.y;k=max(1.-smoothstep(e-.003,e+.003,p.y),0.);if(abs(p.y-e-.02)<.007){k=1.;col=vec3(.75);}}
  else if(w<8.5){float a=mod(floor(p.x/.11)+floor(p.z/.11),2.);k=a*step(z,.33);}
  else if(w<9.5){float a=mod(floor(p.x/.09)+floor(p.y/.09),2.);float b=step(abs(p.y-.54),.09)*side;k=b;col=mix(vec3(.02),col,a);}
  else if(w<10.5){float a=dn(p*vec3(2.6,4.2,3.2)+3.),b=dn(p*vec3(3.4,4.6,3.6)+17.);k=.0;if(a>.5){k=1.;}if(b>.6){k=1.;col*=.42;}if(dn(p*vec3(3.,5.,3.)+41.)>.66){k=1.;col=mix(col,vec3(.35,.27,.16),.7);}}
  else if(w<11.5){float a=sin(p.x*17.+dn(vec3(p.x*2.,p.y*3.,p.z*3.))*9.);k=smoothstep(.52,.6,a-.35*smoothstep(.3,1.,q.y)+.1);}
  else if(w<12.5)k=step(.42,q.x)*smoothstep(.4,.41,q.y)*sln(.86*uSg.z,z);
  else if(w<13.5)k=smoothstep(.905,.912,q.y+.05*q.z*q.z);
  else if(w<14.5){float a=fract((p.x+p.y*.7)/.34);k=side*step(a,.45)*step(-.42,q.x)*step(q.x,.12+a*0.);}
  else if(w<15.5){float n=dn(vec3(p.x*2.,p.y*5.,p.z*5.));float a=abs(fract(p.y*3.4+p.z*2.6*step(.5,q.y)+n*.7)-.5)*2.;float e=q.x-(.05+.75*a+.18*n);k=smoothstep(0.,.02,e);col=mix(col,vec3(1.,.82,.25)*max(max(col.r,col.g),col.b),smoothstep(.12,.5,e)*.75);}
  else if(w<16.5){vec2 g=abs(q.z)>.8?p.xy:p.xz;k=sln(.05,length((fract(g/.2)-.5)*.2));}
  else if(w<17.5)k=smoothstep(.55,-.85,q.x+dn(p*3.)*.12);
  else if(w<18.5){float a=dn(p*vec3(5.,7.,5.));k=smoothstep(.71,.73,a)+smoothstep(.8,.82,dn(p*19.));k=min(k,1.);}
  else if(w<19.5)k=step(p.z,0.);
  else{float e=q.x+.62;k=1.;if(e<0.)col=vec3(.9,.91,.92);}
  return clamp(k,0.,1.);
}
vec3 paintFx(vec3 c,inout float r){
  float w=uFx.w;vec3 p=vPs;float v=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.4);
  if(w<1.5){float s=dh(floor(p*420.)+floor(normalize(vViewPosition)*9.));c+=step(.965,s)*vec3(.75);r=mix(r,.12,step(.965,s));}
  else if(w<2.5){float a=dn(p*4.)*.55+dn(p*13.)*.3+dn(p*37.)*.15+.12*(1.-p.y/uSg.y);float k=smoothstep(.56,.68,a);c=mix(c*.72,mix(vec3(.2,.07,.025),vec3(.42,.17,.05),dn(p*31.)),k);r=mix(r,.96,k);}
  else if(w<3.5){float a=dn(vec3(p.x*3.,p.y*190.,p.z*190.));c*=.72+.5*a;r=.28+.3*a;}
  else if(w<4.5){float a=clamp(1.15-p.y/(uSg.y*.75),0.,1.)*.85+.25*dn(p*9.)+.12*dn(p*33.)-.1;c=mix(c,vec3(.38,.29,.19),clamp(a,0.,.92));r=mix(r,.95,clamp(a,0.,1.));}
  else if(w<5.5)c=mix(c,uFx.rgb,clamp(v*1.35,0.,1.));
  else if(w<6.5){float h=v*1.3+p.x*.14+p.y*.3;c=.12+.8*(.5+.5*cos(6.2832*(h+vec3(0.,.33,.67))));}
  return c;
}`;
// parts of the player's car carry a damage amount per vertex: scratched paint, broken lamps, cracked glass
export function wear(m, kind) {
  const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', GLSL).replace('#include <begin_vertex>', '#include <begin_vertex>\nvDm=dmg;vPs=position;');
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDm;varying vec3 vPs;float dh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float dn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}');
    if (kind === 'paint') { const u = m.userData, v4 = () => ({ value: new THREE.Vector4(0, 0, 0, 0) }); u.st ||= v4(); u.fx ||= v4(); u.sg ||= { value: new THREE.Vector3(2, 1.5, .9) }; s.uniforms.uSt = u.st; s.uniforms.uFx = u.fx; s.uniforms.uSg = u.sg; f = f.replace('varying float vDm;', 'varying float vDm;uniform vec4 uSt,uFx;uniform vec3 uSg;').replace('void main() {', STRIPE + '\nvoid main() {').replace(m.userData.p ? 'float roughnessFactor=mix(.55,uFr,pm);' : '#include <roughnessmap_fragment>', w => w + '\nfloat pk=' + (m.userData.p ? 'pm' : '1.') + ';if(uFx.w>.5){float ck=roughnessFactor;vec3 q=paintFx(diffuseColor.rgb,ck);diffuseColor.rgb=mix(diffuseColor.rgb,q,pk);roughnessFactor=mix(roughnessFactor,ck,pk);if(uFx.w>6.5)totalEmissiveRadiance+=diffuseColor.rgb*pk*.55;}if(uSt.w>.5){vec3 sc=uSt.rgb;float sk=stripe(vPs,sc);diffuseColor.rgb=mix(diffuseColor.rgb,sc,sk*pk);}if(vDm>.01){float n=dn(vPs*vec3(26.,60.,26.))*.6+dn(vPs*vec3(6.,150.,6.))*.4,k=smoothstep(1.-vDm*.85,1.08-vDm*.62,n+.12);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.16,.155,.15),vec3(.42,.42,.43),dn(vPs*40.)),k);roughnessFactor=mix(roughnessFactor,.8,k);}'); }
    if (kind === 'lamp') f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vDm>.3){float b=smoothstep(.3,.6,vDm);totalEmissiveRadiance*=1.-b;diffuseColor.rgb*=1.-b*(.6+.38*step(.45,dn(vPs*38.)));}');
    if (kind === 'glass') { s.uniforms.uGt = m.userData.gt ||= { value: 0 }; f = f.replace('varying float vDm;', 'varying float vDm;uniform float uGt;').replace('#include <color_fragment>', '#include <color_fragment>\nif(vPs.y<uGt)diffuseColor=vec4(.003,.006,.008,.55);if(vDm>.05){vec2 q=vPs.zy*vec2(1.,1.3)-vec2(.22,1.5);float a=atan(q.y,q.x),r=length(q),w=dn(vPs*7.)*.5;float c1=abs(fract((a+w*.25)*2.2)-.5),c2=abs(fract((r+w*.12)*6.+floor((a+w*.25)*2.2)*.37)-.5);float l=smoothstep(.035/(r*2.+.25),0.,c1*.5)+smoothstep(.06,0.,c2)*step(r,.75)*.8;l=clamp(l,0.,1.)*smoothstep(.05,.45,vDm);diffuseColor=mix(diffuseColor,vec4(.85,.9,.92,.85),l);}'); }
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
