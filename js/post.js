// The camera of the game. The picture is drawn in full light values first. Then come soft shadows in corners, glow round bright things,
// blur from speed, an eye that gets used to dark and bright places, and the colours of film.
import * as THREE from 'three';
const V2 = THREE.Vector2, HF = THREE.HalfFloatType, vs = 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), null), stage = new THREE.Scene(), eye = new THREE.Camera(); quad.frustumCulled = false; stage.add(quad);
const pass = (fs, un, def) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), defines: def || {}, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
const DEPTH = `uniform sampler2D tD; uniform mat4 iP; uniform vec2 nf;
float lin(float d){ return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); }
vec3 pos(vec2 q){ float z=lin(texture2D(tD,q).r); vec4 r=iP*vec4(q*2.-1.,1.,1.); return r.xyz/(-r.z)*z; }`;
const AO = `varying vec2 u; uniform vec2 px; uniform float sy,rad,far0,fr; ${DEPTH}
void main(){ vec3 p=pos(u); float z=-p.z; if(z>far0){ gl_FragColor=vec4(1.,min(z,9000.),0.,1.); return; }
  vec3 r=pos(u+vec2(px.x,0.))-p, l=p-pos(u-vec2(px.x,0.)), t=pos(u+vec2(0.,px.y))-p, b=p-pos(u-vec2(0.,px.y));
  vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
  float R=rad*clamp(z*.055,.45,3.2), s=R*sy/z; float a=fract(52.9829189*fract(dot(gl_FragCoord.xy+fr,vec2(.06711056,.00583715))))*6.283, o=0.; s=min(s,.22);
  for(int i=0;i<NS;i++){ float k=(float(i)+.5)/float(NS), g=a+float(i)*2.39996; vec2 q=u+vec2(cos(g)*px.x/px.y,sin(g))*s*k; vec3 v=pos(q)-p; float vv=dot(v,v), vn=dot(v,n)-.004*z-.012*R; o+=max(0.,vn)/(vv+.02*R*R)*max(0.,1.-vv/(R*R*1.6)); }
  float ao=max(0.,1.-o*R*1.7/float(NS)); gl_FragColor=vec4(mix(ao,1.,smoothstep(far0*.45,far0,z)),z,0.,1.); }`;
const BLUR = `varying vec2 u; uniform sampler2D tA; uniform vec2 d; void main(){ vec2 c=texture2D(tA,u).rg; float s=c.r,w=1.; for(int i=1;i<4;i++) for(int j=-1;j<2;j+=2){ vec2 q=texture2D(tA,u+d*float(i*j)).rg; float k=exp(-float(i*i)*.12)*max(0.,1.-abs(q.g-c.g)/(c.g*.05+.05)); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`;
const DOWN = `varying vec2 u; uniform sampler2D tA; uniform vec2 px; uniform float first; vec3 g(vec2 o){ vec3 c=min(texture2D(tA,u+o*px).rgb,vec3(60.)); return c; } float w(vec3 c){ return first>.5?1./(1.+max(c.r,max(c.g,c.b))):1.; }
void main(){ vec3 a=g(vec2(-1.,-1.)),b=g(vec2(1.,-1.)),c=g(vec2(-1.,1.)),d=g(vec2(1.,1.)),e=g(vec2(0.)); float wa=w(a),wb=w(b),wc=w(c),wd=w(d),we=w(e)*2.; vec3 s=(a*wa+b*wb+c*wc+d*wd+e*we)/(wa+wb+wc+wd+we); if(!(s.r+s.g+s.b<1e4)) s=vec3(0.); gl_FragColor=vec4(s,1.); }`;
const UP = `varying vec2 u; uniform sampler2D tA,tB; uniform vec2 px; void main(){ vec3 s=texture2D(tB,u).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); s+=texture2D(tB,u+o*px).rgb*2.; } s+=texture2D(tB,u+vec2(px.x*1.5,0.)).rgb+texture2D(tB,u-vec2(px.x*1.5,0.)).rgb+texture2D(tB,u+vec2(0.,px.y*1.5)).rgb+texture2D(tB,u-vec2(0.,px.y*1.5)).rgb; gl_FragColor=vec4(mix(texture2D(tA,u).rgb,s/16.,.62),1.); }`;
const LUM = `varying vec2 u; uniform sampler2D tA,tB; uniform float k; void main(){ float s=0.,w=0.; for(int i=0;i<8;i++) for(int j=0;j<8;j++){ vec2 q=(vec2(float(i),float(j))+.5)/8.; float m=1.-.75*smoothstep(.55,1.,q.y); s+=log(max(.004,dot(texture2D(tA,q).rgb,vec3(.2126,.7152,.0722))))*m; w+=m; } gl_FragColor=vec4(mix(texture2D(tB,vec2(.5)).r,exp(s/w),k),0.,0.,1.); }`;
const FINAL = `varying vec2 u; uniform sampler2D tC,tA,tG,tE,tI,tJ,tW; uniform vec2 px; uniform float ao,cab,gl,mb,ev,key,ngt,tm,eyeK,sat,con; uniform vec3 gS,gH; uniform mat4 rP,bx; uniform vec3 bs; ${DEPTH}
#include <common>
#include <tonemapping_pars_fragment>
vec3 film(vec3 c){ // a gentle film curve: clean blacks, bright parts roll off softly and keep their colour
  c=ACESFilmicToneMapping(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.06); return c; }
bool own(vec2 q){ vec3 p=pos(q); vec3 b=(bx*vec4(p,1.)).xyz; return all(lessThan(abs(b),bs)); }
void main(){ vec3 c=texture2D(tC,u).rgb;
  #ifdef SHARP
  { vec3 a=texture2D(tC,u+vec2(0.,px.y)).rgb, b=texture2D(tC,u-vec2(0.,px.y)).rgb, d=texture2D(tC,u+vec2(px.x,0.)).rgb, e=texture2D(tC,u-vec2(px.x,0.)).rgb; vec3 lo=min(min(a,b),min(min(d,e),c)), hi=max(max(a,b),max(max(d,e),c)); c=clamp(c+(c*4.-a-b-d-e)*.11,lo,hi); }
  #endif
  if(mb>.001){ float z=texture2D(tD,u).r; vec4 q=rP*vec4(u*2.-1.,z*2.-1.,1.); vec2 v=(u-(q.xy/q.w*.5+.5))*mb; float l=length(v/px); if(l>.8&&!own(u)){ v*=min(1.,30./l); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5, w=1.; for(int i=0;i<MB;i++){ vec2 s=u+v*((float(i)+.5+j)/float(MB)-.5); if(own(s)) continue; c+=texture2D(tC,s).rgb; w+=1.; } c/=w; } }
  if(ao>0.){ float a=texture2D(tA,u).r, l=dot(c,vec3(.3,.6,.1)); c*=mix(1.,mix(a,1.,smoothstep(.5,2.2,l)),ao); }
  float in0=0.; if(cab>.5){ vec4 i=texture2D(tI,u); in0=i.a; float a=mix(1.,texture2D(tJ,u).r,.9); c=c*(1.-i.a)+i.rgb*mix(1.,a,smoothstep(.5,.98,i.a)); }
  c+=(mix(texture2D(tG,u).rgb,texture2D(tW,u).rgb,in0)-c)*gl*(1.-.55*in0); // inside the car only the wide, soft part of the glow: the sharp part would draw the road on the dashboard
  float e=texture2D(tE,vec2(.5)).r; c*=ev*mix(1.,clamp(pow(key/max(e,.001),.45),.72,1.5),eyeK);
  c=film(c); vec2 q=(u-.5)*vec2(1.,.86); c*=1.-(.42-.27*in0)*smoothstep(.18,.62,dot(q,q)*1.35);
  // the colours of a film: cool shadows, warm lights, rich but not loud, and deeper contrast. Skies and grey roads keep their place
  float l=dot(c,vec3(.3,.6,.1)); c*=mix(gS,gH,smoothstep(.03,.62,l)); l=dot(c,vec3(.3,.6,.1)); float vi=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); c=mix(vec3(l),c,1.+sat*(1.-vi)); c=clamp(c,0.,1.); c=mix(c,c*c*(3.-2.*c),con); c+=vec3(.010,.013,.019)*(1.-l)*(1.-l);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453)-.5)*(.011+.012*ngt); }`;
// the look of every time of day: tint of the shadows, tint of the lights, colour, contrast. The last one is the garage
const LOOK = [[.95, 1, 1.07, 1.045, 1.005, .935, .13, .17], [.96, 1, 1.06, 1.03, 1.005, .95, .13, .18], [.95, .99, 1.1, 1.07, 1, .87, .14, .15], [.9, .98, 1.13, 1.05, 1, .9, .05, .14], [.965, .99, 1.045, 1.02, 1, .965, 0, .16]];
export class Post {
  static can(R) { return R.capabilities.isWebGL2 !== false && !!R.getContext().getExtension('EXT_color_buffer_float') || !!R.getContext().getExtension('EXT_color_buffer_half_float'); }
  constructor(R, q) {
    this.R = R; this.q = q; this.ao = true; this.mb = true; this.g = null; this.w = this.h = 0; this.f = 0; this.vp = new THREE.Matrix4(); this.pv = new THREE.Matrix4(); this.pc = new THREE.Vector3(); this.M = new THREE.Matrix4();
    const n = () => null; this.mAO = pass(AO, { tD: null, iP: new THREE.Matrix4(), nf: new V2(), px: new V2(), sy: 1, rad: 1, far0: 160, fr: 0 }, { NS: q > 1 ? 14 : 9 }); this.mB = pass(BLUR, { tA: null, d: new V2() }); this.mD = pass(DOWN, { tA: null, px: new V2(), first: 0 }); this.mU = pass(UP, { tA: null, tB: null, px: new V2() }); this.mL = pass(LUM, { tA: null, tB: null, k: 1 });
    this.mF = pass(FINAL, { tC: null, tA: null, tG: null, tE: null, tI: null, tJ: null, tW: null, tD: null, iP: new THREE.Matrix4(), nf: new V2(), px: new V2(), ao: 1, cab: 0, gl: .05, mb: 0, ev: 1, key: .3, ngt: 0, sat: 0, con: .16, gS: new THREE.Vector3(), gH: new THREE.Vector3(), tm: 0, eyeK: 1, rP: new THREE.Matrix4(), bx: new THREE.Matrix4(), bs: new THREE.Vector3(), toneMappingExposure: 1 }, { SHARP: 1, MB: q > 1 ? 7 : 4 });
    const one = () => new THREE.WebGLRenderTarget(1, 1, { type: HF, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.e = [one(), one()]; this.new = true;
  }
  size(w, h) {
    if (w === this.w && h === this.h) return; this.free(); this.w = w; this.h = h; const T = (a, b, o) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: HF, depthBuffer: false, ...o }); this.T = T;
    const full = () => { const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; return T(w, h, { depthBuffer: true, depthTexture: d, samples: 4 }); }; this.a = full(); this.full = full; this.b = null;
    const H = { type: HF }; this.o = [T(w / 2, h / 2, H), T(w / 2, h / 2, H)]; this.m = []; for (let i = 0, a = w / 2, b = h / 2; i < 6 && b > 6; i++, a /= 2, b /= 2) this.m.push([T(a, b), T(a, b)]);
  }
  free() { for (const t of [this.a, this.b, ...(this.o || []), ...(this.oc || []), ...(this.m || []).flat()]) if (t) { t.depthTexture?.dispose(); t.dispose(); } this.oc = null; this.b = null; }
  go(m, to) { quad.material = m; this.R.setRenderTarget(to); this.R.render(stage, eye); }
  shade(rt, cam, out, rad, far) { // soft shadows from the depth picture
    const u = this.mAO.uniforms, v = this.mB.uniforms, w = out[0].width, h = out[0].height; u.tD.value = rt.depthTexture; u.iP.value.copy(cam.projectionMatrixInverse); u.nf.value.set(cam.near, cam.far); u.px.value.set(1 / w, 1 / h); u.sy.value = .5 / Math.tan(cam.fov * Math.PI / 360); u.rad.value = rad; u.far0.value = far; u.fr.value = 0; this.go(this.mAO, out[0]);
    v.tA.value = out[0].texture; v.d.value.set(1 / w, 0); this.go(this.mB, out[1]); v.tA.value = out[1].texture; v.d.value.set(0, 1 / h); this.go(this.mB, out[0]);
  }
  // o: { cab, car, size, dt, night, snap }
  draw(scene, cam, o) {
    const R = this.R, D = R.domElement; this.size(D.width, D.height); const F = this.mF.uniforms, ac = R.autoClear, sh = R.shadowMap.autoUpdate; this.f++;
    R.setRenderTarget(this.a); o.paint ? o.paint() : R.render(scene, cam);
    if (o.cab) { if (!this.b) this.b = this.full(); if (!this.oc && this.ao) this.oc = this.o.map(t => this.T(t.width, t.height)); R.setRenderTarget(this.b); R.setClearColor(0, 0); R.clear(); o.cab.draw(R, cam, true); if (this.ao) this.shade(this.b, o.cab.cam, this.oc, .22, 9); }
    R.shadowMap.autoUpdate = false; if (this.ao) this.shade(this.a, cam, this.o, o.paint ? .7 : 1, 170);
    { const d = this.mD.uniforms; let src = this.a; for (const [i, t] of this.m.entries()) { d.tA.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = i ? 0 : 1; this.go(this.mD, t[0]); src = t[0]; } const p = this.mU.uniforms; let up = this.m.at(-1)[0]; for (let i = this.m.length - 2; i >= 0; i--) { p.tA.value = this.m[i][0].texture; p.tB.value = up.texture; p.px.value.set(1 / up.width, 1 / up.height); this.go(this.mU, this.m[i][1]); up = this.m[i][1]; } F.tG.value = up.texture; F.tW.value = this.m[Math.min(4, this.m.length - 2)][1].texture; }
    { const l = this.mL.uniforms; l.tA.value = this.m.at(-2)[0].texture; l.tB.value = this.e[1].texture; l.k.value = this.new || o.snap ? 1 : 1 - Math.exp(-o.dt * 1.6); this.new = false; this.go(this.mL, this.e[0]); this.e.reverse(); }
    cam.updateMatrixWorld(); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const jump = o.snap || this.pc.distanceTo(cam.position) > 8 || !this.had; F.mb.value = this.mb && !jump ? Math.min(1.7, .012 / Math.max(.004, o.dt)) : 0; F.rP.value.copy(this.pv).multiply(this.M.copy(this.vp).invert()); this.pv.copy(this.vp); this.pc.copy(cam.position); this.had = true;
    if (o.car && !o.cab) { F.bx.value.copy(o.car.matrixWorld).invert().multiply(cam.matrixWorld); F.bs.value.set(o.size.L * .62, o.size.H * 1.25, o.size.W * .7); } else F.bs.value.set(-1, -1, -1);
    F.tC.value = this.a.texture; F.tA.value = this.o[0].texture; F.tE.value = this.e[1].texture; F.tD.value = this.a.depthTexture; F.iP.value.copy(cam.projectionMatrixInverse); F.nf.value.set(cam.near, cam.far); F.px.value.set(1 / this.w, 1 / this.h); F.ao.value = this.ao ? 1 : 0; F.cab.value = o.cab ? 1 : 0; F.tI.value = this.b?.texture || null; F.tJ.value = this.oc?.[0].texture || this.o[0].texture; F.toneMappingExposure.value = 1; F.ev.value = R.toneMappingExposure; F.ngt.value = o.night > .5 ? 1 : 0; F.gl.value = o.night > .5 ? .10 : .055; F.key.value = o.night > .5 ? .03 : .34; F.tm.value = this.f % 61; F.eyeK.value = o.paint ? 0 : 1;
    { const t = o.paint ? LOOK[4] : LOOK[o.time ?? 0], g = this.g ||= t.slice(), k = o.snap || o.paint || this.last !== !!o.paint ? 1 : 1 - Math.exp(-o.dt * 1.5); this.last = !!o.paint; for (let i = 0; i < 8; i++) g[i] += (t[i] - g[i]) * k; F.gS.value.fromArray(g, 0); F.gH.value.fromArray(g, 3); F.sat.value = g[6]; F.con.value = g[7]; }
    this.go(this.mF, null); R.shadowMap.autoUpdate = sh; R.autoClear = ac;
  }
}
