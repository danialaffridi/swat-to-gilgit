// People: real human heads and hands (MakeHuman, CC0) in shalwar kameez, with waistcoats, caps, beards and hair.
// Every man is one set of parts on a small skeleton; a pose is given by where the arms and legs point (x = forward, y = up, z = right).
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let D = null, wait = null; const queue = [];
export let mat = null;
const HIPS = 0, WAIST = 1, CHEST = 2, NECK = 3, HEAD = 4;

export function load(phone) {
  return wait ||= (async () => {
    const [j, low] = await Promise.all(['people', 'low'].map(async f => (await fetch(`data/people/${f}.json`)).json())), h = j.h, raw = atob(j.b), u8 = new Uint8Array(raw.length), P = {}; for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i); const buf = u8.buffer, o = 0;
    for (const [k, p] of Object.entries(h.parts)) P[k] = { n: p.n, p: p.p.map(a => new Int16Array(buf, o + a, p.n * 3)), nn: p.nn.map(a => new Int8Array(buf, o + a, p.n * 3)), uv: p.uv.map(a => new Uint16Array(buf, o + a, p.n * 2)), b: new Uint8Array(buf, o + p.b, p.n * 4), w: new Uint8Array(buf, o + p.w, p.n * 4), i: new Uint16Array(buf, o + p.i, p.t * 3), m: p.m != null ? new Uint8Array(buf, o + p.m, p.n * 3) : null };
    const J = h.joints.map(j => V(...j)); for (const k in low) if (P[k]) P[k].lo = low[k]; fur(P); warm(P); P.shawl = shawl(0, 15); P.edge = shawl(15, 17); P.shawl.lo = thin(15, 5, 3); P.edge.lo = thin(2, 5, 2); P.head.lt = tris(P.head, low.head); const t = await new THREE.TextureLoader().loadAsync('data/people/people.webp'); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = phone ? 2 : 8; mat = cloth(t); D = { P, J, par: h.parent, phone }; for (const f of queue.splice(0)) f(); return D;
  })().catch(e => { console.warn('people', e); return null; });
}
export const ready = f => D ? f() : queue.push(f);

// which triangles of the head carry beard, moustache or hair
function fur(P) { const h = P.head; { const q = P.kameez, o = []; for (let k = 0; k < q.i.length; k += 3) if (!(q.m[q.i[k] * 3] && q.m[q.i[k + 1] * 3] && q.m[q.i[k + 2] * 3])) o.push(q.i[k], q.i[k + 1], q.i[k + 2]); const lo = []; for (let k = 0; k < q.lo.length; k += 3) if (!(q.m[q.lo[k] * 3] && q.m[q.lo[k + 1] * 3] && q.m[q.lo[k + 2] * 3])) lo.push(q.lo[k], q.lo[k + 1], q.lo[k + 2]); P.under = { ...q, i: o, lo }; P.shirt = { ...q, i: o, lo, hem: .74 }; } P.tri = tris(h, h.i); }
const tris = (h, I) => [0, 1, 2].map(k => { const o = []; for (let q = 0; q < I.length; q += 3) if (h.m[I[q] * 3 + k] + h.m[I[q + 1] * 3 + k] + h.m[I[q + 2] * 3 + k] > 120) o.push(I[q], I[q + 1], I[q + 2]); return o; });
const thin = (rows, a, b) => { const I = [], C = 61; for (let j = 0; j + b <= rows; j += b) for (let i = 0; i < 60; i += a) { const p = j * C + i, q = p + a, r = p + b * C, s = r + a; I.push(p, q, r, q, s, r); } return I; }; // every few columns and rows of the shawl, for men far away

// a friendlier face: the corners of the mouth a little up, the inner ends of the brows down
function warm(P) { const b = (v, c, w) => { const d = (v - c) / w; return Math.exp(-d * d); }; for (const a of P.head.p) for (let i = 0; i < a.length; i += 3) { const y = a[i + 1] / 16000, z = Math.abs(a[i + 2] / 16000), x = a[i] / 16000; if (x < .06) continue; const m = b(y, 1.562, .011) * b(z, .026, .011), n = b(y, 1.651, .013); a[i + 1] += 16000 * (.0034 * m + n * (z < .03 ? -.0034 * (1 - z / .03) : .0026 * Math.min(1, (z - .03) / .012))); a[i + 2] += Math.sign(a[i + 2]) * 16000 * .0012 * m; } }
// every man his own face: between two of the four heads, and a little narrower or wider
function face(part, k, o) { const n = part.p.length; if (!o.mix || n < 2) return { ...part, p: [part.p[k % n]], nn: [part.nn[k % part.nn.length]], uv: [part.uv[k % part.uv.length]] }; const a = part.p[k % n], c = part.p[o.f2 % n], q = new Int16Array(a.length), nn = part.nn.length > 1 ? new Int8Array(a.length) : part.nn[0]; for (let i = 0; i < a.length; i++) { q[i] = a[i] + (c[i] - a[i]) * o.mix; if (part.nn.length > 1) nn[i] = part.nn[k][i] + (part.nn[o.f2][i] - part.nn[k][i]) * o.mix; } for (let i = 2; i < q.length; i += 3) q[i] *= 1 + o.wide; return { ...part, p: [q], nn: [nn], uv: [part.uv[k % part.uv.length]] }; }
// the big woollen shawl of the mountains, laid round the shoulders with its end thrown across
function shawl(r0, r1) {
  const N = 60, R = [[1.525, .078, .098], [1.515, .092, .112], [1.497, .118, .158], [1.475, .138, .2], [1.44, .153, .235], [1.38, .158, .25], [1.32, .18, .268], [1.25, .204, .28], [1.18, .226, .288], [1.11, .24, .292], [1.04, .246, .294], [.97, .246, .294], [.91, .246, .294], [.86, .247, .295], [.82, .248, .296], [.79, .249, .297], [.755, .25, .298], [.75, .24, .288]], P = [], W = [], B = [];
  const at = (j, i) => { const [y, rx, rz] = R[j], a = i / N * 6.28319, c = Math.cos(a), s = Math.sin(a), t = Math.min(1, Math.max(0, (1.47 - y) / .3)), f = t * (.011 * Math.sin(a * 7 + y * 9) + .008 * Math.sin(a * 13 - y * 14 + 1) + .005 * Math.sin(a * 23 + y * 6)) + (1 - t) * .004 * Math.sin(a * 11 + y * 40);
    const back = c < 0 ? 1 - .28 * -c * Math.min(1, Math.max(0, (1.42 - y) / .2)) : 1, d = s * .23 + (y - 1.2) * .62, lap = c > -.1 ? .017 / (1 + Math.exp(-d * 90)) : .017 / (1 + Math.exp(-(s * .23 + .06) * 60)); const e = f + lap; return [.012 + c * (rx * back + e), y - .03 * t * Math.max(0, c) * s - (j > 9 ? .05 * Math.max(0, -s) * Math.min(1, (j - 9) / 5) : 0), s * (rz + e)]; };
  for (let j = r0; j <= r1; j++) for (let i = 0; i <= N; i++) { const q = at(j, i % N); P.push(...q); const y = q[1], u = clamp((y - .95) / .3, 0, 1), h = clamp((y - 1.47) / .06, 0, .6); B.push(1, 2, 3, 0); W.push((1 - u) * 160, u * 255 * (1 - h), h * 255, (1 - u) * 95); }
  const n = P.length / 3, I = [], C = N + 1; for (let j = 0; j < r1 - r0; j++) for (let i = 0; i < N; i++) { const a = j * C + i; I.push(a, a + 1, a + C, a + 1, a + C + 1, a + C); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const nn = g.attributes.normal.array; for (let j = 0; j <= r1 - r0; j++) for (let k = 0; k < 3; k++) { const a = j * C * 3 + k, b = a + N * 3; nn[a] = nn[b] = (nn[a] + nn[b]) / 2; } let s = 0; for (let i = 0; i < n; i++) s += nn[i * 3] * (P[i * 3] - .012) + nn[i * 3 + 2] * P[i * 3 + 2]; const f = s < 0 ? -127 : 127; if (s < 0) for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
  const uv = new Uint16Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = (1520 + 100 * ((i % C) / N)) / 2048 * 65535; uv[i * 2 + 1] = (1470 + 100 * (r0 + (i / C | 0)) / 18) / 2048 * 65535; }
  return { n, p: [Int16Array.from(P, v => v * 16000)], nn: [Int8Array.from(nn, v => v * f)], uv: [uv], b: Uint8Array.from(B), w: Uint8Array.from(W), i: I };
}

export const clock = { value: 0 }, dark = { value: 0 }; // everyone breathes
function cloth(map) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .88, metalness: 0, envMapIntensity: .7, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.tm = clock; s.uniforms.ng = dark;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fz; varying vec2 vZ; varying float vI; uniform float tm;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vZ=fz; vI=0.;
      #ifndef USE_SKINNING
      { vI=1.; float ph=floor(position.x*.9)*2.1+floor(position.z*.9)*3.7, h=clamp(position.y-.9,0.,1.); transformed.x+=sin(tm*.7+ph)*.012*h*h; transformed.z+=sin(tm*.53+ph*1.7)*.01*h*h; transformed+=normal*(.5+.5*sin(tm*1.5+ph))*.004*h; }
      #endif`);
    // the picture says how much of the cloth colour it takes (alpha); hair is cut into fine threads
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ; varying float vI; uniform float ng; float hz(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }').replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv); diffuseColor.rgb*=tx.rgb; float sk=0., ey=0., hr=0.; vec2 bm=vec2(0.);').replace('#include <color_fragment>', `
      { vec2 ex=dFdx(vMapUv), ey2=dFdy(vMapUv); float m=max(length(ex),length(ey2)), near=1.-smoothstep(.0016,.005,m), z=max(1.,.0011/max(m,1e-6)); vec3 lw=vec3(.33); ey=step(.777,vMapUv.x)*step(vMapUv.x,.864)*step(.62,vMapUv.y)*step(vMapUv.y,.706); sk=(1.-smoothstep(.15,.6,tx.a))*(1.-ey);
        // what the picture draws as light and dark folds becomes real relief, and the drawing itself gets weaker
        float l0=dot(tx.rgb,lw), l1=dot(textureLod(map,vMapUv,3.).rgb,lw); if(vZ.y<=0.){ float lo=mix(2.,1.2,sk), z2=max(z,1.); z2=max(1.,.002/max(m,1e-6)); float b0=dot(textureLod(map,vMapUv,lo).rgb,lw); bm=vec2(dot(textureLod(map,vMapUv+ex*z2,lo).rgb,lw)-b0,dot(textureLod(map,vMapUv+ey2*z2,lo).rgb,lw)-b0)/z2*near*mix(.0105,.0009,sk)*(1.-ey); }
        vec3 cl=tx.rgb*mix(1.,mix(1.,mix(l1,.85,.7*step(.55,l1))/max(l0,.05),.74),tx.a*step(.35,l0)); diffuseColor.rgb=mix(tx.rgb,cl*vColor.rgb,tx.a); if(sk<.5&&ey<.5&&vZ.y<=0.){ vec2 q=vMapUv*2048.*1.7; float wv=1.-smoothstep(.35,1.2,max(fwidth(q.x),fwidth(q.y))); diffuseColor.rgb*=1.+wv*.10*(sin(q.x*3.1416)*sin(q.y*3.1416)+hz(floor(q))-.5); }
        if(sk>.5) diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*tx.rgb*vColor.rgb*1.25,0.)*mix(vec3(1.),vColor.rgb,1.-tx.a); }
      if(vZ.y>0.){ hr=1.; vec2 q=vMapUv*2048.*vec2(.34,1.05), qi=floor(q); float w=max(fwidth(q.x),fwidth(q.y)), h=mix(hz(qi),.5,smoothstep(.8,2.2,w)); float c=abs(fract(q.y)-.5)*2.; if(h>vZ.y*1.3*(1.-vZ.x*.66)||(c>1.25-vZ.x*.8&&w<.5)) discard; diffuseColor.rgb=mix(vColor.rgb,vec3(dot(vColor.rgb,vec3(.33)))*vec3(1.25,1.,.8),hz(qi+3.)*.5)*(.42+.8*vZ.x)*(.7+.75*hz(qi+7.))*(.62+.8*hz(floor(vMapUv*2048.*vec2(.05,.22)))); bm=vec2(hz(qi+vec2(0.,1.))-.5)*.0; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(mix(.93,.5,sk),.08,ey),.78,hr);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(bm.x!=0.||bm.y!=0.){ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), R1=cross(sy,normal), R2=cross(normal,sx); float de=dot(sx,R1); vec3 nn=abs(de)*normal-sign(de)*(bm.x*R1+bm.y*R2); float nl=dot(nn,nn); if(nl>1e-24&&nl<1e20) normal=nn/sqrt(nl); }`)
      // light goes a little way into skin and comes out red; cloth has a soft bright edge
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { float nl=dot(normal,directLight.direction), a=max(0.,nl), b=max(0.,(nl+.45)/1.45); reflectedLight.directDiffuse+=sk*directLight.color*(b*b-a*a*.9<0.?0.:b*b*.9-a*.62<0.?0.:b*b*.9-a*.62)*vec3(1.,.32,.16)*diffuseColor.rgb*.42*.3183*3.1416; }
        #endif
        { float f=pow(1.-max(0.,dot(normal,geometryViewDir)),3.); reflectedLight.indirectDiffuse*=1.+(1.-sk)*(1.-hr)*f*.7; reflectedLight.indirectDiffuse+=ng*vI*diffuseColor.rgb*vec3(1.,.8,.55)*(.16+.16*max(0.,normal.y)+.5*f); }`);
  }; m.customProgramCacheKey = () => 'people2'; return m;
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
  wrap: { ua: [.06, -1, .1], fa: [.62, -.2, -.86], R: { ua: [.1, -1, .1], fa: [.6, .1, -.86] } },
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
const col = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; }, SKIN = ['#f3e2d6', '#dcc6b6', '#efdccd', '#cdb3a1', '#bfa28e', '#e6cfbd'], HAIR = ['#120e0c', '#17110e', '#b9b2a8', '#15100d'];
class Out { constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.z = []; this.i = []; } }
function add(o, part, B, c, k = 0, fat = 0, shell, tuck) {
  const P = part.p[k % part.p.length], N = part.nn[k % part.nn.length], U = part.uv[k % part.uv.length], base = o.p.length / 3, idx = shell ? shell.i : o.lo && part.lo || part.i, map = new Int32Array(part.n).fill(-1), e = B.map(m => m.elements); let nx = base;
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
const SHAWL = ['#8d7a62', '#5f5347', '#a89c88', '#6d6f70', '#4b4038', '#c4b8a2'], HATS = { pakol: ['pakol', '#a98e6b'], '#16264d': ['cap', '#16264d'], '#f2f0e6': ['topi', '#f6f4ec'], '#f2c21b': ['hard', '#f2c21b'], '#f07a1c': ['hard', '#f07a1c'] }, HI = new Set(['#c9df1c', '#f07a1c']);
export function look(o, seed = 0) {
  const h = n => { const v = Math.sin((seed + n) * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); }, police = o.cap === '#16264d', face = o.face ?? (o.beard ? (h(1) > .62 ? 2 : h(1) > .25 ? 1 : 3) : police ? (h(1) > .5 ? 1 : 3) : [0, 3, 0, 1][h(1) * 4 | 0]);
  return { ...o, face, skin: SKIN[h(2) * SKIN.length | 0], hair: HAIR[face], beard: o.beard ? (face === 2 ? 3 : h(3) > .5 ? 2 : 1) : 0, mou: o.beard ? 1 : police ? 1 : face === 2 ? 1 : h(4) > .35 ? 1 : 0, tall: .955 + h(5) * .09, f2: (face + 1 + (h(11) * 3 | 0)) % 4, mix: o.face == null ? h(12) * (face === 2 ? .3 : .55) : 0, wide: (h(13) - .5) * .07, shawl: typeof o.shawl === 'string' ? o.shawl : o.shawl ? SHAWL[h(14) * SHAWL.length | 0] : null, fat: h(6) * h(6) * .05 + (face === 1 ? .012 : 0), turn: o.turn ?? (h(7) - .5) * .7, nod: o.nod ?? h(8) * .12 - .03, flip: h(9) > .5, pose: o.shawl && !o.sit ? 'wrap' : o.pose || (o.sit ? (h(10) > .5 ? 'sip' : 'sit') : o.work ? 'work' : police ? ['hip', 'stand', 'talk'][h(10) * 3 | 0] : ['stand', 'rest', 'talk', 'cross', 'hip', 'hold'][h(10) * 6 | 0]) };
}
function bake(out, m) {
  const B = skeleton(m), at = M4().makeRotationY(m.a || 0).scale(V(m.tall, m.tall, m.tall)).setPosition(m.x || 0, m.y || 0, m.z || 0); B.forEach(b => b.premultiply(at)); return dress(out, m, B);
}
function dress(out, m, B) {
  const P = D.P;
  const skin = col(m.skin), kam = col(m.c || '#cfc6b0'), dark = kam.map(v => v * .96), hair = col(m.hair), f = m.face, hat = m.hat || m.cap ? m.hat || HATS[m.cap] || ['cap', m.cap] : null, fine = !D.phone, low = !!out.lo, police = m.cap === '#16264d';
  const H = face(P.head, f, m); add(out, H, B, skin); if (!low) add(out, face(P.eye, f, m), B, [1, 1, 1]); add(out, P.hand, B, skin); add(out, police ? P.shirt : m.vest ? P.under : P.kameez, B, kam, 0, m.fat, 0, m.vest ? .012 : 0); add(out, P.sleeve, B, kam); add(out, P.shalwar, B, police ? col('#1d2536') : m.pant ? col(m.pant) : dark); add(out, P.shoe, B, col(m.shoe ? m.shoe : police ? '#151416' : ['#4a2f1f', '#1d1917', '#6a4428', '#2a211c'][f]));
  if (m.shawl) { const w = col(m.shawl); add(out, P.shawl, B, w); add(out, P.edge, B, w.map((v, i) => v * [.42, .36, .34][i])); }
  if (m.vest) { const hi = HI.has(m.vest); add(out, hi ? P.hivis : P.vest, B, col(m.vest), 0, m.fat * 1.05); } if (hat) add(out, P[hat[0]], B, col(hat[1]));
  const sh = (k, n, len, drop, d) => { if (low) n = 2; for (let j = 0; j < n; j++) add(out, H, B, hair, 0, 0, { i: low ? P.head.lt[k] : P.tri[k], k, f: low ? j * .6 : j / (n - 1), len, drop, d: low ? 1.3 : d }); };
  if (m.beard) sh(0, fine ? [0, 5, 6, 8][m.beard] : 4, [0, .007, .013, .021][m.beard], [0, .001, .016, .052][m.beard], .95); if (m.mou) sh(1, fine ? 4 : 3, .0065, .002, .95); if (!hat) sh(2, fine ? 6 : 4, .016, 0, .97); return out;
}
// the words for a man of the bazaar: w = 1 sits, 2 works, 3 stands, 4 talks; r = his own number
const CL = ['#e6e0d0', '#cdbf9f', '#8f9aa0', '#5d6f7c', '#6f7a68', '#b9ad96', '#4b4a48', '#7b6a58', '#9db0b6', '#dcd9d0', '#35404a', '#a08c74'], VS = ['#2b2a2c', '#4a3526', '#3a3f44', '#5a5248', '#1f2a24'];
export function townsman(w, r) { const h = n => { const v = Math.sin((r * 91.7 + n) * 78.233) * 43758.5453; return v - Math.floor(v); }; const cap = h(1); return { c: CL[h(2) * CL.length | 0], vest: h(3) > .58 ? VS[h(4) * VS.length | 0] : null, cap: cap > .72 ? 'pakol' : cap > .56 ? '#f2f0e6' : null, beard: h(5) > .55, sit: w === 1 ? .44 : 0, shawl: w > 2 && h(6) > .78 ? 1 : 0, pose: w === 2 ? 'work' : w === 4 ? (h(7) > .5 ? 'talk' : 'cross') : undefined }; }
export { bake, Out };
export function geometry(out) { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(out.p, 3)); g.setAttribute('normal', F(out.n, 3)); g.setAttribute('uv', F(out.u, 2)); g.setAttribute('color', F(out.c, 3)); g.setAttribute('fz', F(out.z, 2)); g.setIndex(out.i); return g; }
// adds the men of a place to it as soon as the people are loaded
export function crowd(parent, list, shift = V(0, 0, 0)) {
  ready(() => { const o = new Out(); for (const m of list) bake(o, look(m, m.seed ?? Math.round((m.x || 0) * 7 + (m.z || 0) * 13) + (m.c || '').length + parseInt((m.c || '#777').slice(1), 16) % 97)); const q = new THREE.Mesh(geometry(o), mat); q.castShadow = q.receiveShadow = true; q.position.copy(shift); q.userData.men = list; parent.add(q); });
}

// one man who moves: the graphics card bends him, pose(o) sets the skeleton (step = where he is in his stride, arm, amp, run)
export function person(m) {
  const body = lo => { const o = new Out(); o.lo = lo; o.b = []; o.w = []; dress(o, m, Array.from({ length: 17 }, M4)); const g = geometry(o); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(o.b, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(o.w, 4)); return g; }, G = [m.lod ? null : body(), m.lod ? body(1) : null], g = G[m.lod ? 1 : 0];
  const bones = Array.from({ length: 17 }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }), q = new THREE.SkinnedMesh(g, mat); q.bindMode = 'detached'; q.bind(new THREE.Skeleton(bones, bones.map(M4)), M4()); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.scale.setScalar(m.tall || 1);
  const pose = s => { skeleton({ ...m, pose: 'stand', ...s }).forEach((b, i) => bones[i].matrixWorld.copy(b)); }; pose({}); return { q, pose, far(f) { f = f ? 1 : 0; G[f] ||= body(f); if (q.geometry !== G[f]) q.geometry = G[f]; }, free() { q.removeFromParent(); for (const g of G) g?.dispose(); q.skeleton.dispose(); } };
}
