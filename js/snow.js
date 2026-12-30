// Winter on the pass: a snow line on the mountains, snow on roofs, trees and the road, ploughed banks, falling flakes and a grey sky.
import * as THREE from 'three';
const mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, mod = (v, n) => (v % n + n) % n;
const hash = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, wave = v => { const i = Math.floor(v), t = v - i; return mix(hash(i), hash(i + 1), t * t * (3 - 2 * t)); };
const GREY = ['#c3ccd7', '#ccd4dd', '#b9b0b6', '#1b2434'], BOX = [26, 74], PER = 4, BACK = 10, FWD = 46;
// what the snow lies on
export const LAND = 0, ROADS = 1, THINGS = 2, PLANTS = 3, ROCKS = 4, TREES = 5;
const HEAD = `uniform vec4 snw; varying vec3 vSn;
float snH(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float snN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(snH(i),snH(i+vec2(1.,0.)),f.x),mix(snH(i+vec2(0.,1.)),snH(i+vec2(1.,1.)),f.x),f.y); }`;
const BODY = [
  `float d=length(vViewPosition), n=mix(snN(w/6.)*.6+snN(w/1.3)*.4, snN(w/110.)*.6+snN(w/31.)*.4, smoothstep(120.,700.,d)); float k=smoothstep(-150.,150.,h+(n-.5)*150.); s=k*smoothstep(.42+.22*n,.6+.2*n,up); c=vec3(.82,.84,.87)*(.84+.2*snN(w/2.6)*(1.-smoothstep(60.,200.,d))+.06*n);`,
  `float x=(vMapUv.x-.5)*RW, lat=abs(x), n1=snN(w/4.), n2=snN(w*1.7), d=RW<12.?min(abs(lat-.95),abs(lat-2.6)):abs(abs(mod(x,3.65)-1.825)-.85); float k=smoothstep(-150.,150.,h)*snw.y, n3=snN(w*7.)*.6+snN(w*19.)*.4, tr=1.-smoothstep(.1,.72,d+(n1-.5)*.4+(n3-.5)*.42); s=k*clamp(mix(1.,.16+.75*smoothstep(.42,.72,n1*.5+n2*.3+n3*.2),tr)+(n3-.5)*.5*tr,0.,1.); c=mix(vec3(.8,.82,.85),vec3(.5,.5,.51),tr*.75)*(.8+.16*n2+.14*n3); diffuseColor.rgb*=1.-.3*k; rgh=mix(rgh,.72,k);`,
  `float k=smoothstep(-150.,150.,h), n=snN(w*.9); s=k*smoothstep(.5,.72,up+(n-.5)*.2); c=vec3(.82,.84,.87)*(.9+.12*n);`,
  `float k=smoothstep(-150.,150.,h), n=snN(vec2(vSn.x+vSn.z,vSn.y*2.4)*3.1+snw.z)*.5+snN(vec2(vSn.x-vSn.z,vSn.y*2.)*8.3)*.5; s=k*(.1+.85*smoothstep(.36,.62,n+.16*up)); c=vec3(.76,.79,.84);`,
  `float k=smoothstep(-150.,150.,h), n=snN(w*2.3+vSn.y*1.7)*.5+snN(w*7.+vSn.y*4.)*.5; s=k*smoothstep(-.05,.4,up+(n-.5)*.75)*.96; c=vec3(.82,.84,.87)*(.9+.12*n);`,
  `float k=smoothstep(-150.,150.,h), n=snN(w*3.1+vSn.y*2.3)*.55+snN(w*11.+vSn.y*7.)*.45, lu=dot(tx.rgb,vec3(.3,.5,.2)); if(bark>.5) s=k*.8*smoothstep(.5,.72,n*.55+.5*dot(normal,normalize((viewMatrix*vec4(.8,.35,.45,0.)).xyz))); else s=k*(.4+.5*smoothstep(.3,.7,n+up*.22))*vMt.w; c=vec3(.8,.83,.87)*(.62+1.5*lu);`];

// where winter snow really comes down: the whole Shangla pass after Swat, the foot of Nanga Parbat, and the high road before Gilgit. [km from, full, full until, gone, snow line in metres]
const ZONES = [[128, 150, 179, 192, 1200], [463, 468, 476, 480, 1130], [512, 518, 535, 540, 1290]];
export class Snow {
  constructor(scene, W, G, q) {
    this.W = W; this.G = G; this.scene = scene; this.u = { value: new THREE.Vector4(1e5, 1, 0, 0) }; this.mode = 1; this.fall = 0; this.lie = 0; this.cut = 1.4; this.at = new THREE.Vector3(); this.wind = new THREE.Vector3(); this.men = []; this.hem = { c0: [], g0: [] };
    for (const m of [W.tMat, W.fMat]) this.on(m, LAND); W.rMat.forEach((m, i) => this.on(m, ROADS, [13.9, 11, 9.2, 9.6, 11, 9.2, 12.8, 10.2, 8.4, 6.4][i])); for (const m of [W.pMat, W.gMat, W.cMat, W.crMat, W.mudMat, W.yMat, W.yMat2, W.bMat]) this.on(m, THINGS); this.on(W.PL.mat, PLANTS); if (W.grove) this.on(W.grove.mat, TREES); this.on(W.kMat, ROCKS);
    this.flakes([4500, 12000, 18000][q]); this.bank(); this.base = { fog: new THREE.Color(), d: 0 }; this.grey = new THREE.Color(); this.tint = new THREE.Color();
  }
  // lay snow over a material: h is metres above the snow line, up how flat the surface lies
  on(m, kind, width = 1) {
    const old = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m), rough = m.isMeshStandardMaterial, part = rough ? '#include <lights_physical_fragment>' : '#include <lights_lambert_fragment>';
    m.onBeforeCompile = (s, r) => {
      old?.call(m, s, r); s.uniforms.snw = this.u;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSn;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvSn=(modelMatrix*q).xyz; }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace(part, `{ float h=vSn.y-snw.x; if(h>-260.){ vec2 w=vec2(vSn.x,-vSn.z)+snw.zw; float up=dot(normal,vec3(viewMatrix[1][0],viewMatrix[1][1],viewMatrix[1][2])), s, rgh=${rough ? 'roughnessFactor' : '1.'}; vec3 c; ${BODY[kind].replaceAll('RW', width.toFixed(1))} diffuseColor.rgb=mix(diffuseColor.rgb,c,s); ${rough ? 'roughnessFactor=mix(rgh,.9,s); metalnessFactor*=1.-s;' : ''} } }\n${part}`);
    }; const k0 = kind + ':' + width; const plain = key && m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey ? key() : ''; m.customProgramCacheKey = () => plain + 'snow' + k0; m.needsUpdate = true;
  }
  // flakes: points in a box that travels with the camera but stays fixed to the ground
  flakes(n) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); a[i * 2] = Math.random(); a[i * 2 + 1] = i < n * .55 ? 0 : 1; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 2)); this.fu = { o0: { value: new THREE.Vector3() }, o1: { value: new THREE.Vector3() }, tm: { value: 0 }, px: { value: 800 }, k: { value: 0 }, cut: { value: 1.4 }, col: { value: new THREE.Color() } };
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.fu, vertexShader: `attribute vec2 a; uniform vec3 o0,o1; uniform float tm,px,k,cut; varying float al;
      void main(){ bool far=a.y>.5; float B=far?${BOX[1]}.:${BOX[0]}.; vec3 p=position*B+vec3(sin(tm*(.7+a.x)+a.x*40.),-tm*(a.x-.5)*.9,cos(tm*(.6+a.x*.8)+a.x*70.))*vec3(.5,1.,.5); p=mod(p-(far?o1:o0),B)-B*.5+cameraPosition; vec4 v=viewMatrix*vec4(p,1.); float d=-v.z; gl_Position=projectionMatrix*v; float s=(far?.15:.06)*(.5+a.x*.9)*px/max(d,.1); gl_PointSize=clamp(s,1.5,30.); al=step(fract(a.x*7.31),k)*smoothstep(cut,cut*1.7,length(v.xyz))*smoothstep(B*.5,B*.34,length(v.xyz))*min(1.,s/1.4+.25); if(al<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `uniform vec3 col; varying float al; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(col,al*.9*smoothstep(1.,.35,r)); }` })); this.pts.frustumCulled = false; this.pts.visible = false; this.pts.renderOrder = 6; this.scene.add(this.pts);
  }
  // banks the plough has pushed to both edges of the road
  bank() {
    const n = (BACK + FWD) * PER, V = (n + 1) * 2 * 5, g = this.bg = new THREE.BufferGeometry(), ix = []; for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = (s * (n + 1) + i) * 5 + j, b = a + 5; s ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); g.setIndex(ix); this.bn = n; this.cache = new Map(); this.b0 = null;
    const m = new THREE.MeshLambertMaterial({ color: '#dfe6ee' }); m.onBeforeCompile = s => { s.uniforms.snw = this.u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSn;').replace('#include <project_vertex>', '#include <project_vertex>\nvSn=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <color_fragment>', '#include <color_fragment>\n{ vec2 w=vec2(vSn.x,-vSn.z)+snw.zw; float a=snN(w*2.1+vSn.y*3.), b=snN(w*9.+vSn.y*11.); diffuseColor.rgb*=.8+.16*a+.1*b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.29,.28),.35*smoothstep(.62,.9,a*.5+b*.5)); }'); };
    this.bm = new THREE.Mesh(g, m); this.bm.frustumCulled = false; this.bm.receiveShadow = true; this.bm.visible = false; this.W.place(this.bm, 0, 0);
  }
  slice(j) { // one cut through both banks, a quarter of a route step apart
    let c = this.cache.get(j); if (c) return c; const g = this.G, s = j / PER, i = Math.round(s), o = g.at(s), k = this.lieAt(s, o.z), up = Math.max(0, (k - .3) / .7), dead = up < .05 || o.f & 6; c = new Float64Array(30);
    for (let q = 0; q < 2; q++) { const d = q ? 1 : -1, mw = o.f & 1, e = d * o.hw, X = o.x + o.dy * e, Y = o.y - o.dx * e; let h = up * (.3 + .5 * wave(j * .23 + q * 90) + .34 * wave(j * .9 + q * 50)); if (dead || !q && g.yard(s, e - 1) < 4 || g.near2(X + o.dy * d, Y - o.dx * d, o.z) && g.ed < 2.5) h = 0; if (mw && q) h *= .5;
      const L = [-.35 - .3 * wave(j * .5 + q * 9), .15, .7 + .3 * wave(j * .4 + 7), 1.25, 2], H = [-.04, h * .62, h, h * .85, -.35]; for (let n = 0; n < 5; n++) { const l = e + d * L[n], x = o.x + o.dy * l, y = o.y - o.dx * l; let z = o.z + H[n] + (n && n < 4 ? (hash(j * 5 + n + q * 77) - .5) * h * .3 : 0); if (!h) z = o.z - 3; else if (n === 4) z = Math.max(o.z - 1.6, Math.min(o.z + h, g.height(x, y))) - .15; c.set([x, z, -y], (q * 5 + n) * 3); } }
    this.cache.set(j, c); return c;
  }
  banks(i) {
    const on = this.mode && this.lieNear > .3; this.bm.visible = !!on; if (!on) return; const b = Math.max(2, Math.floor(i / 2) * 2 - BACK); if (b === this.b0) return; this.b0 = b; const O = this.G.at(b), p = this.bg.attributes.position, n = this.bn, X = O.x, Z = -O.y; if (this.cache.size > 900) for (const j of this.cache.keys()) if (j < (b - 5) * PER || j > (b + BACK + FWD + 5) * PER) this.cache.delete(j);
    for (let q = 0; q <= n; q++) { const c = this.slice(Math.min((this.G.n - 6) * PER, b * PER + q)); for (let s = 0; s < 2; s++) for (let k = 0; k < 5; k++) { const a = (s * 5 + k) * 3; p.setXYZ((s * (n + 1) + q) * 5 + k, c[a] - X, c[a + 1], c[a + 2] - Z); } }
    p.needsUpdate = true; this.bg.computeVertexNormals(); this.bm.userData.x = O.x; this.bm.userData.y = O.y; this.bm.position.set(O.x - this.W.ox, 0, -(O.y - this.W.oy));
  }
  // the snow line in metres for a place on the route, and how much snow lies at a height there
  line(i) { if (this.mode === 0) return 1e5; if (this.mode === 2) return -5000; const km = i / 100; if (i >= this.G.main) return 2650; let v = 6200; for (const [a, b, c, d, z] of ZONES) if (km > a && km < d) v = Math.min(v, mix(6200, z, ss(a, b, km) * (1 - ss(c, d, km)))); return v; }
  lieAt(i, z) { return ss(-150, 150, z - this.line(i)); }
  fallAt(i, z) { const km = i / 100; if (this.mode !== 1) return this.mode ? 1 : 0; if (i >= this.G.main) return ss(2560, 2900, z); for (const [a, b, c, d, l] of ZONES) if (km > a && km < d) return ss(l - 60, l + 200, z) * ss(a + (b - a) * .7, b, km) * (1 - ss(c, d - 1, km)); return 0; }
  setMode(m) { if (m === this.mode) return; this.mode = m; this.cache.clear(); this.b0 = null; }
  // two snowmen by the road near the top
  man(i, lat, seed) {
    const g = this.G, o = g.at(i), l = lat < 0 ? -o.hw + lat : o.hw + lat, x = o.x + o.dy * l, y = o.y - o.dx * l, z = g.height(x, y), G = new THREE.Group(), sn = this.sm ||= new THREE.MeshLambertMaterial({ color: '#e9eef4' }), dk = this.sd ||= new THREE.MeshLambertMaterial({ color: '#1a1a1c' }), add = (geo, m, a, b, c, r = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(a, b, c); q.rotation.z = r; q.castShadow = true; q.receiveShadow = true; G.add(q); return q; };
    const ball = (r, h) => { const b = new THREE.IcosahedronGeometry(r, 3), p = b.attributes.position; for (let k = 0; k < p.count; k++) { const v = 1 + (wave((p.getX(k) + p.getY(k) * 2 + 9) * 6 + seed) - .5) * .08; p.setXYZ(k, p.getX(k) * v, p.getY(k) * v * .92, p.getZ(k) * v); } b.computeVertexNormals(); add(b, sn, 0, h, 0); }; ball(.62, .5); ball(.44, 1.28); ball(.3, 1.85);
    for (const s of [-1, 1]) { add(new THREE.SphereGeometry(.035, 8, 6), dk, .26, 1.93, s * .11); const arm = add(new THREE.CylinderGeometry(.018, .028, .85, 5), new THREE.MeshLambertMaterial({ color: '#4d3522' }), 0, 1.5, s * .7); arm.rotation.x = s * 1.05; } for (const h of [1.12, 1.3, 1.48]) add(new THREE.SphereGeometry(.035, 8, 6), dk, .42 - Math.abs(h - 1.3) * .2, h, 0);
    add(new THREE.ConeGeometry(.045, .3, 8), new THREE.MeshLambertMaterial({ color: '#e0701c' }), .42, 1.84, 0, -Math.PI / 2); const red = new THREE.MeshLambertMaterial({ color: seed % 2 ? '#c2183a' : '#0a8f9c' }); const sc = add(new THREE.TorusGeometry(.29, .07, 8, 20), red, 0, 1.6, 0); sc.rotation.x = Math.PI / 2; add(new THREE.BoxGeometry(.05, .42, .14), red, .37, 1.4, .13); /* a pakol, the wool cap of these mountains */ const wool = new THREE.MeshLambertMaterial({ color: '#8a6a48' }); add(new THREE.CylinderGeometry(.27, .27, .1, 20), wool, 0, 2.13, 0); const roll = add(new THREE.TorusGeometry(.26, .055, 8, 20), wool, 0, 2.06, 0); roll.rotation.x = Math.PI / 2;
    G.position.y = z - .05; G.rotation.y = Math.atan2(o.dy, o.dx) + (lat < 0 ? Math.PI - .7 : Math.PI + .7); this.W.place(G, x, y); this.men.push([i, G]);
  }
  update(dt, cam, P, night, stay) {
    const W = this.W, line = this.line(P.i), z = P.z, f = this.fallAt(P.i, z) * (1 - (W.tk || 0)); this.u.value.set(line, 1 - (W.tk || 0), W.ox, W.oy); this.lie = this.lieAt(P.i, z) * (1 - (W.tk || 0)); this.lieNear = Math.max(this.lie, this.lieAt(P.i + 40, this.G.at(Math.min(this.G.n - 6, P.i + 40)).z)); this.fall += (f - this.fall) * (stay ? 1 : Math.min(1, dt * 1.5)); const s = this.fall;
    if (!this.men.length) { this.man(16210, 2.6, 1); this.man(16432, -3, 2); this.man(16456, 2.6, 3); this.man(16040, -3, 4); } for (const [i, m] of this.men) m.visible = this.mode > 0 && Math.abs(i - P.i) < 40;
    this.banks(P.i);
    // sky, sun and mist
    this.grey.set(GREY[W.now ?? 0]); W.scene.fog.color.copy(W.fogC).lerp(this.grey, s); W.scene.fog.density = W.fogD + .0015 * s; W.su.ov.value = s; W.su.oc.value.copy(this.grey); W.sun.intensity *= 1 - .72 * s; W.hemi.intensity *= 1 + .45 * s; W.hemi.color.copy(this.hem.c0[W.now] ||= W.hemi.color.clone()).lerp(this.tint.set(night > .5 ? '#7f8fb4' : '#eef0f3'), s); W.hemi.groundColor.copy(this.hem.g0[W.now] ||= W.hemi.groundColor.clone()).lerp(this.tint.set(night > .5 ? '#3a4254' : '#c3c8d0'), Math.max(s, this.lie));
    this.pts.visible = s > .01; if (!this.pts.visible) return; this.t = (this.t || 0) + dt; const gust = .6 + .4 * Math.sin(this.t * .23) + .25 * Math.sin(this.t * .71); this.wind.x += dt * 2.6 * gust; this.wind.y -= dt * 1.9; this.wind.z += dt * 1.3 * Math.sin(this.t * .11 + 1);
    const c = cam.position; BOX.forEach((B, k) => this.fu['o' + k].value.set(mod(c.x + W.ox - this.wind.x, B), mod(c.y - this.wind.y, B), mod(c.z - W.oy - this.wind.z, B))); this.fu.tm.value = this.t; this.fu.k.value = .15 + .85 * s; this.fu.cut.value = this.cut; this.fu.px.value = this.px || 800; this.fu.col.value.setScalar(night > .5 ? .34 : .97);
  }
}
