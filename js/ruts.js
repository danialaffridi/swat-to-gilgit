// Ground that gives way: the tyres press ruts into snow, mud, sand and grass, with a small bank on both sides. They stay behind the car and slowly fill up again.
// The ground around the car is kept in one picture that wraps round at its edges: red = how deep, green = how high the bank is. The materials of the land and the roads read it.
import * as THREE from 'three';
const mod = (v, n) => (v % n + n) % n, N = 48;
export const RUT = { rT: { value: null }, rA: { value: new THREE.Vector4(0, 0, 1 / 64, 0) }, rC: { value: new THREE.Vector4(0, 0, 30, 1 / 1024) } }; // where the drawing origin is in the picture, 1 / its size; the car, how far it reaches, one dot
export const RUT_HEAD = `uniform sampler2D rT; uniform vec4 rA, rC;
vec3 rut(vec2 p){ vec2 q=(p+rA.xy)*rA.z; float e=rC.w*1.5; vec2 a=texture2D(rT,q).rg, b=texture2D(rT,q+vec2(e,0.)).rg, c=texture2D(rT,q+vec2(0.,e)).rg; return vec3(a.x-a.y*.55, (b.x-b.y*.55)-(a.x-a.y*.55), (c.x-c.y*.55)-(a.x-a.y*.55)); }`;
export class Ruts {
  constructor(R, W, q) {
    this.R = R; this.W = W; const S = this.S = 64, px = this.px = q > 1 ? 2048 : 1024; RUT.rA.value.z = 1 / S; RUT.rC.value.z = S * .47; RUT.rC.value.w = 1 / px;
    this.t = new THREE.WebGLRenderTarget(px, px, { depthBuffer: false, format: THREE.RGFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.t.texture.wrapS = this.t.texture.wrapT = THREE.RepeatWrapping; RUT.rT.value = this.t.texture;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); g.setAttribute('a', this.a); g.setAttribute('b', this.b); g.instanceCount = 0; this.g = g;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      // a = from, to (0..1 in the picture); b = half width, depth, metres rolled
      vertexShader: `attribute vec4 a; attribute vec3 b; varying vec3 u; varying vec2 k; void main(){ vec2 d=a.zw-a.xy; float l=length(d); d=l>1e-6?d/l:vec2(1.,0.); vec2 n=vec2(-d.y,d.x); vec2 p=mix(a.xy,a.zw,position.x*.5+.5)+d*position.x*b.x*.35+n*position.y*b.x; u=vec3(position.y,b.z+l*${S}.*(position.x*.5+.5),0.); k=vec2(b.y,0.); gl_Position=vec4(p*2.-1.,0.,1.); }`,
      fragmentShader: 'varying vec3 u; varying vec2 k; void main(){ float x=abs(u.x), tr=.86+.14*step(.45,fract(u.y*7.+abs(u.x)*1.6)); float in0=1.-smoothstep(.46,.62,x), ed=smoothstep(.5,.7,x)*(1.-smoothstep(.74,1.,x)); gl_FragColor=vec4(in0*k.x*tr,ed*k.x,0.,1.); }' }));
    this.m.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.m); this.cam = new THREE.Camera(); this.n = 0; this.L = new Map();
    this.f = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(vec3(1./255.),0.); }' })); this.f.frustumCulled = false; this.fs = new THREE.Scene(); this.fs.add(this.f); this.ft = 0;
  }
  // one wheel rolls on: id of the wheel, place on the map, half width, depth 0..1
  roll(id, x, y, w, k) { const l = this.L.get(id); if (k < .04) { if (l) l.on = 0; return; } if (!l || !l.on) { this.L.set(id, { x, y, d: l?.d || 0, on: 1 }); return; } const d = Math.hypot(x - l.x, y - l.y); if (d < .12) return; if (d < 5 && this.n < N) { const S = this.S, A = this.a.array, B = this.b.array, put = (ox, oy) => { if (this.n >= N) return; const n = this.n++; A[n * 4] = u - ox; A[n * 4 + 1] = v - oy; A[n * 4 + 2] = u - ox + (x - l.x) / S; A[n * 4 + 3] = v - oy + (y - l.y) / S; B[n * 3] = w * 1.75 / S; B[n * 3 + 1] = Math.min(1, k); B[n * 3 + 2] = l.d; }, u = mod(l.x, S) / S, v = mod(l.y, S) / S, e = .09;
      const X = u > 1 - e ? 1 : u < e ? -1 : 0, Y = v > 1 - e ? 1 : v < e ? -1 : 0; put(0, 0); if (X) put(X, 0); if (Y) put(0, Y); if (X && Y) put(X, Y); } l.x = x; l.y = y; l.d += d; }
  wipe(x0, y0, w, h) { const p = this.px / this.S, t = this.t; t.scissorTest = true; t.scissor.set(Math.floor(x0 * p), Math.floor(y0 * p), Math.ceil(w * p) + 1, Math.ceil(h * p) + 1); this.R.setRenderTarget(t); this.R.clear(true, false, false); t.scissorTest = false; }
  // fill: how quickly falling snow fills the ruts again
  update(dt, x, y, fill) {
    const R = this.R, S = this.S, W = this.W; RUT.rA.value.x = mod(W.ox, S); RUT.rA.value.y = mod(W.oy, S); RUT.rC.value.x = x - W.ox; RUT.rC.value.y = y - W.oy; const cx = Math.floor(x / 4) * 4, cy = Math.floor(y / 4) * 4, mx = this.cx === undefined ? 1e9 : cx - this.cx, my = this.cx === undefined ? 1e9 : cy - this.cy; this.ft += dt * (.25 + fill * 2.5); const fade = this.ft > 1; if (!this.n && !mx && !my && !fade) return;
    const r0 = R.getRenderTarget(), ac = R.autoClear, sh = R.shadowMap.autoUpdate, col = R.getClearColor(this.cc ||= new THREE.Color()), al = R.getClearAlpha(); R.autoClear = false; R.shadowMap.autoUpdate = false; R.setClearColor(0, 1);
    if (mx || my) { this.cx = cx; this.cy = cy; if (Math.abs(mx) >= S / 2 || Math.abs(my) >= S / 2) { this.wipe(0, 0, S, S); this.L.clear(); this.n = 0; } else { // fresh ground comes into the picture at the far edge
      if (mx) { const a = mx > 0 ? cx - mx + S / 2 : cx - S / 2, w = Math.abs(mx), u = mod(a, S); this.wipe(u, 0, Math.min(w, S - u), S); if (u + w > S) this.wipe(0, 0, u + w - S, S); } if (my) { const a = my > 0 ? cy - my + S / 2 : cy - S / 2, h = Math.abs(my), v = mod(a, S); this.wipe(0, v, S, Math.min(h, S - v)); if (v + h > S) this.wipe(0, 0, S, v + h - S); } } }
    R.setRenderTarget(this.t); if (fade) { this.ft = 0; R.render(this.fs, this.cam); } if (this.n) { this.g.instanceCount = this.n; this.a.needsUpdate = this.b.needsUpdate = true; R.render(this.s, this.cam); this.n = 0; }
    R.setRenderTarget(r0); R.setClearColor(col, al); R.autoClear = ac; R.shadowMap.autoUpdate = sh;
  }
  clear() { this.cx = undefined; this.n = 0; }
}
// kind: 0 land, 1 tarred road, 2 dirt road and mud. Runs after the snow cover (snow.js), whose place on the ground it uses
export function soften(m, kind) {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m)(), std = m.isMeshStandardMaterial, part = std ? '#include <lights_physical_fragment>' : '#include <lights_lambert_fragment>';
  m.onBeforeCompile = (s, r) => { old.call(m, s, r); Object.assign(s.uniforms, RUT); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + RUT_HEAD).replace(part, `{ vec2 lp=vec2(vSn.x,-vSn.z); float e=max(abs(lp.x-rC.x),abs(lp.y-rC.y)); if(e<rC.z){ vec3 r=rut(lp)*(1.-smoothstep(rC.z*.75,rC.z,e)); if(abs(r.x)+abs(r.y)+abs(r.z)>.006){ float sk=smoothstep(-40.,50.,vSn.y-snw.x), dp=mix(${kind === 1 ? '.02' : '.075'},.15,sk)/(rC.w*1.5/rA.z); vec2 g=clamp(r.yz*dp,-1.6,1.6);
    normal=normalize(normal+g.x*viewMatrix[0].xyz-g.y*viewMatrix[2].xyz); float d=max(r.x,0.), b=max(-r.x,0.)*1.8; diffuseColor.rgb*=mix(1.-.62*d,1.-.34*d,sk)*(1.+b*mix(.28,.1,sk)); ${kind === 1 ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.175,.185),d*.6*sk);' : ''} } } }\n${part}`); }; m.customProgramCacheKey = () => key + 'rut' + kind; m.needsUpdate = true;
}
