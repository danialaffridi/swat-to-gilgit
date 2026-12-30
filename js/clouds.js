// Real clouds: a layer of air 1.5 to 4 km above the car is walked through ray by ray, with sunlight worked out inside every cloud. Only a small part of the sky picture is drawn each frame, and the older pictures are moved along with the wind and the car in between.
// The same clouds throw their shadows on the land, and thin mist lies on the valley floor in the morning. Both are put into every material through three.js' own light and fog code.
import * as THREE from './three.module.min.js';
const T = 32768, HB = 1500, HT = 4300, C = THREE.ShaderChunk, SH = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), tex0 = SH.texture; tex0.wrapS = tex0.wrapT = 1000; tex0.isTexture = false; // not copied for every material, so all of them share this one
// cA: car to map x and z, sun direction x/y and z/y; cB: strength of the cloud shadows, height of the clouds, -, -; mA: mist: height of the floor, thickness, density, time; mC its colour
const G = { cldT: { value: tex0 }, cA: { value: new Float32Array(4) }, cB: { value: new Float32Array(4) }, mA: { value: new Float32Array(4) }, mC: { value: new Float32Array(4) } };
for (const k of ['lambert', 'standard', 'physical', 'phong', 'basic', 'points', 'sprite', 'dashed']) Object.assign(THREE.ShaderLib[k].uniforms, G);
C.lights_pars_begin += '\nuniform sampler2D cldT; uniform vec4 cA, cB;\n';
C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `$&
		#if UNROLLED_LOOP_INDEX == 0
		if( cB.x > 0. ) { vec3 cp = cameraPosition - transpose( mat3( viewMatrix ) ) * vViewPosition; directLight.color *= 1. - cB.x * texture2D( cldT, ( cp.xz + cA.xy + cA.zw * ( cB.y - cp.y ) ) / ${T}. ).r; }
		#endif`);
C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vFw;'); C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vFw = transpose( mat3( viewMatrix ) ) * mvPosition.xyz;');
C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', `varying float vFogDepth; varying vec3 vFw; uniform vec4 mA, mC;
	vec3 mist( vec3 c ) { if( mA.z <= 0. ) return c; float L = length( vFw ), H = mA.y, e = vFw.y / H, h0 = max( 0., cameraPosition.y - mA.x ) / H, h1 = max( 0., cameraPosition.y + vFw.y - mA.x ) / H;
		vec2 q = cameraPosition.xz + vFw.xz; float n = sin( q.x * .0043 + mA.w ) * sin( q.y * .0051 - mA.w * .7 ) + .6 * sin( q.x * .0117 - q.y * .0083 + mA.w * 1.3 ) + .35 * sin( q.y * .027 + q.x * .019 );
		float t = L * mA.z * ( abs( h1 - h0 ) > .02 ? ( exp( - h0 ) - exp( - h1 ) ) / ( h1 - h0 ) : exp( - h0 ) ) * ( .16 + .95 * smoothstep( - .5, 1.3, n ) ); return mix( c, mC.rgb, ( 1. - exp( - t ) ) * mC.a ); }`);
C.fog_fragment = C.fog_fragment.replace(/#endif\s*$/, '\tgl_FragColor.rgb = mist( gl_FragColor.rgb );\n#endif');

const QUAD = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const NOISE = `varying vec2 vUv; uniform float z; vec3 h3(vec3 p,float n){ p=mod(p,n); p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
  float wo(vec3 p,float n){ p*=n; vec3 i=floor(p), f=p-i; float d=9.; for(int a=-1;a<2;a++) for(int b=-1;b<2;b++) for(int c=-1;c<2;c++){ vec3 g=vec3(a,b,c), r=g+h3(i+g,n)-f; d=min(d,dot(r,r)); } return 1.-min(1.,sqrt(d)); }
  float pe(vec3 p,float n){ p*=n; vec3 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.-15.)+10.); 
  #define GR(o) dot(h3(i+o,n)*2.-1.,f-o)
  return mix(mix(mix(GR(vec3(0,0,0)),GR(vec3(1,0,0)),u.x),mix(GR(vec3(0,1,0)),GR(vec3(1,1,0)),u.x),u.y),mix(mix(GR(vec3(0,0,1)),GR(vec3(1,0,1)),u.x),mix(GR(vec3(0,1,1)),GR(vec3(1,1,1)),u.x),u.y),u.z); }`;
const CLD = `precision highp sampler3D; uniform sampler3D N3; uniform sampler2D wM; uniform float cov; const float T=${T}., HB=${HB}., HT=${HT}.;
  float rm(float v,float a,float b){ return clamp((v-a)/(b-a),0.,1.); }
  float dens(vec3 p,float h,bool fine){ vec2 w=texture(wM,p.xz/T).rg; float c=clamp(w.r+cov-.5,0.,1.); if(c<.02) return 0.; float top=.22+.78*w.g*c; float g=smoothstep(0.,.07,h)*(1.-smoothstep(top*.45,top,h)); if(g<=0.) return 0.;
    float b=texture(N3,p/4096.).r; float d=rm(b*(.35+.65*g),1.-c*.93,1.)*g; if(d<=0.||!fine) return d; vec3 f=texture(N3,p/1024.+vec3(.3,.1,.7)).gba; vec3 f2=texture(N3,p/330.+vec3(.6,.2,.1)).gba; float e=f.x*.46+f.y*.24+f2.x*.2+f2.y*.1; e=mix(e,1.-e,clamp(h*4.,0.,1.)); return min(1.,rm(d,e*.62,1.)*2.1); }`;
export class Clouds {
  constructor(R, W, Q) {
    this.R = R; this.W = W; this.w = Q > 1 ? 2560 : 1536; this.h = Q > 1 ? 720 : 432; this.n = Q > 1 ? 36 : 30; this.i = 0; this.t = 0; this.at = new THREE.Vector3(); this.cam = new THREE.OrthographicCamera(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const mat = (f, u) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    // the noise the clouds are made of, drawn once
    const n3 = this.n3 = new THREE.WebGL3DRenderTarget(64, 64, 64, { depthBuffer: false }); n3.texture.format = THREE.RGBAFormat; Object.assign(n3.texture, { wrapS: 1000, wrapT: 1000, wrapR: 1000, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const nm = mat(NOISE + 'void main(){ vec3 p=vec3(vUv,z); float a=wo(p,8.),b=wo(p,16.),c=wo(p,28.), w=wo(p,4.)*.6+a*.28+b*.12, q=pe(p,4.)*.62+pe(p,8.)*.3+pe(p,16.)*.14; q=clamp(q*.9+.5,0.,1.); gl_FragColor=vec4(clamp((w-(1.-q)*.42)/(1.-(1.-q)*.42)*1.25,0.,1.),a,b,c); }', { z: { value: 0 } });
    this.keep(() => { for (let k = 0; k < 64; k++) { nm.uniforms.z.value = (k + .5) / 64; this.pass(nm, n3, k); } }); nm.dispose();
    const rt = (w, h, type) => { const r = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); r.texture.wrapS = 1000; return r; };
    const wm = this.wm = rt(512, 512, THREE.UnsignedByteType); wm.texture.wrapT = 1000; const w0 = mat(NOISE + 'void main(){ vec3 p=vec3(vUv,.37); float a=pe(p,6.)*.78+pe(p+.13,13.)*.46+pe(p+.4,29.)*.1, b=pe(p+.7,5.)*.9+pe(p+.2,12.)*.5; gl_FragColor=vec4(clamp(a*1.15+.5,0.,1.),clamp(b*1.2+.55,0.,1.),0.,1.); }', {}); this.keep(() => this.pass(w0, wm)); w0.dispose();
    const u = this.u = { N3: { value: n3.texture }, wM: { value: wm.texture }, cov: { value: .4 }, at: { value: new THREE.Vector2() }, sd: { value: new THREE.Vector3() }, sc: { value: new THREE.Color() }, top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, gr: { value: new THREE.Color() }, st: { value: 44 }, fr: { value: 0 } };
    this.sm = mat(CLD + 'varying vec2 vUv; void main(){ float s=0.; for(int k=0;k<12;k++){ float h=(float(k)+.5)/12.; s+=dens(vec3(vUv.x*T,HB+h*(HT-HB),vUv.y*T),h,false); } gl_FragColor=vec4(1.-exp(-s*1.9),0.,0.,1.); }', u);
    this.sh = SH;
    this.cm = mat(CLD + `varying vec2 vUv; uniform vec2 at; uniform vec3 sd,sc,top,hor,gr; uniform float st,fr; const float RE=600000.;
      float shell(float s,float h){ float q=2.*RE*h+h*h; return q/(RE*s+sqrt(RE*RE*s*s+q)); } float hg(float c,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796; }
      void main(){ float el=vUv.y*vUv.y*1.570796, az=vUv.x*6.283185; vec3 v=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az)); float t0=shell(v.y,HB), t1=min(shell(v.y,HT),t0+15000.), dt=(t1-t0)/st;
        float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy+fr*5.588,vec2(.06711056,.00583715)))), t=t0+dt*jit, Tr=1., mu=dot(v,sd), ph=mix(hg(mu,.72),hg(mu,-.18),.55)*9.5; ph=ph/(1.+max(0.,ph-1.)*.42); float far=0., wt=0.; vec3 L=vec3(0.);
        for(int k=0;k<64;k++){ if(float(k)>=st||Tr<.015) break; vec3 p=v*t; float h=(p.y+dot(p.xz,p.xz)/(2.*RE)-HB)/(HT-HB); p.xz+=at; p.y=HB+h*(HT-HB); float d=dens(p,h,true);
          if(d>0.){ float od=0., s=70.; vec3 q=p; for(int j=0;j<5;j++){ q+=sd*s; float hh=(q.y-HB)/(HT-HB); if(hh>1.) break; od+=dens(q,hh,j<2)*s; s*=1.75; } od*=.02;
            float sun=exp(-od)*.78+exp(-od*.22)*.3*(.4+.6*h); float pw=1.-.55*exp(-d*5.)*(.5+.5*mu*-1.); vec3 am=mix(gr,mix(hor,top,.35)*1.05,.25+.75*sqrt(clamp(h*1.4,0.,1.)))*(.55+.45*h);
            float a=1.-exp(-d*dt*.021); vec3 S=sc*sun*ph*pw+am; L+=Tr*a*S; far+=Tr*a*t; wt+=Tr*a; Tr*=1.-a; } t+=dt; }
        if(wt>0.) far/=wt; float f=exp(-far*2.6e-5); L=L*f+hor*(1.-f)*(1.-Tr); float lo=smoothstep(0.,.035,v.y); gl_FragColor=vec4(L*lo,mix(1.,Tr,lo)); }`, u);
    this.rt = [0, 1, 2].map(() => rt(this.w, this.h, THREE.HalfFloatType)); this.snap = [0, 1, 2].map(() => new THREE.Vector4()); // map place x, z and time of every picture
    Object.assign(W.su, { cl0: { value: this.rt[0].texture }, cl1: { value: this.rt[1].texture }, co0: { value: new THREE.Vector2() }, co1: { value: new THREE.Vector2() }, cf: { value: 0 }, con: { value: 0 } }); this.wind = new THREE.Vector2(26, 11); this.now = -1; this.W.air2 = this;
  }
  keep(f) { const R = this.R, t = R.getRenderTarget(), a = R.autoClear, s = R.shadowMap.autoUpdate, n = R.toneMapping; R.autoClear = false; R.shadowMap.autoUpdate = false; f(); R.setRenderTarget(t); R.autoClear = a; R.shadowMap.autoUpdate = s; }
  pass(m, rt, layer = 0) { this.q.material = m; this.R.setRenderTarget(rt, layer); this.R.render(this.s, this.cam); }
  // a new time of day: other light, other clouds
  time(k) {
    const W = this.W, u = this.u, n = W.night > .5; this.now = k; u.cov.value = [.5, .53, .5, .42][k]; u.sd.value.copy(W.sd); u.sc.value.copy(W.su.sc.value).multiplyScalar(n ? .11 : [1.75, 2, 1.7][k]); u.top.value.copy(W.su.top.value); u.hor.value.copy(W.su.hor.value); if (n) { u.top.value.multiplyScalar(1.6); u.hor.value.multiplyScalar(.8); } u.gr.value.copy(u.hor.value).multiplyScalar(n ? .3 : k === 2 ? .34 : .5);
    this.keep(() => this.pass(this.sm, this.sh)); this.due = true; W.su.con.value = 1;
  }
  ready() { this.time(this.W.now); this.due = false; this.full(); }
  strip(r, a, b) { r.scissorTest = true; r.scissor.set(0, a, this.w, b - a); this.pass(this.cm, r); }
  note(k) { this.snap[k].set(this.at.x, this.at.z, this.t, 0); this.u.at.value.set(((this.at.x - this.wind.x * this.t) % T + T) % T, ((this.at.z - this.wind.y * this.t) % T + T) % T); }
  full(st = 26) { const u = this.u; this.keep(() => { u.st.value = st; for (const k of [0, 1]) { this.note(k); this.strip(this.rt[k], 0, this.h); u.fr.value++; if (st < 40) { this.snap[1].copy(this.snap[0]); [this.rt[1], this.rt[0]] = [this.rt[0], this.rt[1]]; this.strip(this.rt[0], 0, this.h); break; } } }); this.a = 0; this.b = 1; this.c = 2; this.i = 0; }
  tick(dt, cam, ov, P, G2) {
    const W = this.W, su = W.su, u = this.u; this.t += dt; this.at.set(cam.x + W.ox, cam.y, cam.z - W.oy); if (W.now !== this.now) this.time(W.now);
    if (this.due || Math.hypot(this.at.x - this.snap[this.b].x, this.at.z - this.snap[this.b].y) > 2500) { this.due = false; this.full(); }
    if (ov < .97) { const n = this.n, k = this.i++; this.keep(() => { if (!k) this.note(this.c); else { const s = this.snap[this.c]; u.at.value.set(((s.x - this.wind.x * s.z) % T + T) % T, ((s.y - this.wind.y * s.z) % T + T) % T); } u.st.value = this.w > 1500 ? 46 : 34; this.strip(this.rt[this.c], Math.floor(k * this.h / n), Math.floor((k + 1) * this.h / n)); }); if (this.i >= n) { [this.a, this.b, this.c] = [this.b, this.c, this.a]; this.i = 0; u.fr.value = (u.fr.value + 1) % 64; if (this.slow) this.n = 96; } }
    su.cl0.value = this.rt[this.a].texture; su.cl1.value = this.rt[this.b].texture; su.cf.value = this.i / this.n; [this.a, this.b].forEach((k, j) => { const s = this.snap[k]; su['co' + j].value.set(this.at.x - s.x - this.wind.x * (this.t - s.z), this.at.z - s.y - this.wind.y * (this.t - s.z)); });
    const A = G.cA.value, B = G.cB.value, M = G.mA.value, d = W.sd; A[0] = ((W.ox - this.wind.x * this.t) % T + T) % T; A[1] = ((-W.oy - this.wind.y * this.t) % T + T) % T; const hy = Math.max(.16, d.y); A[2] = d.x / hy; A[3] = d.z / hy; B[0] = (1 - ov) * (W.night > .5 ? .5 : .74) * (1 - (W.tk || 0)); B[1] = cam.y + HB + 250;
    this.mist(dt, cam, ov, P, G2);
  }
  // mist lies on the lowest ground around: thick over a river far below the road, thin on the plain
  mist(dt, cam, ov, P, g) {
    const W = this.W, M = G.mA.value, c = G.mC.value; if (!this.mt || Math.hypot(P.x - this.mt.x, P.y - this.mt.y) > 120) { const jump = !this.mt || Math.hypot(P.x - this.mt.x, P.y - this.mt.y) > 900; let lo = 1e9; for (const r of [120, 300, 600, 1100]) for (let k = 0; k < 10; k++) lo = Math.min(lo, g.height(P.x + Math.cos(k * .6283) * r, P.y + Math.sin(k * .6283) * r)); this.mt = { x: P.x, y: P.y, lo: Math.max(lo, P.z - 400) }; if (jump) this.lo = this.mt.lo; }
    this.lo += (this.mt.lo - this.lo) * Math.min(1, dt * .25); const deep = Math.max(0, Math.min(1, (P.z - this.lo - 8) / 60)), k = [1, 0, .22, .4][W.now ?? 0] * (1 - ov) * (1 - (W.tk || 0)); M[0] = this.lo; M[1] = 7 + deep * 19; M[2] = k * (.0024 + .0052 * deep); M[3] = this.t * .02;
    const h = W.scene.fog.color, s = W.su.sc.value, q = W.night > .5 ? .05 : .3; c[0] = h.r * .92 + s.r * q; c[1] = h.g * .92 + s.g * q; c[2] = h.b * .92 + s.b * q; c[3] = .88;
  }
}
// what the sky dome does with the pictures
export const DOME = `uniform sampler2D cl0,cl1; uniform vec2 co0,co1; uniform float cf,con;
  vec4 look(sampler2D m,vec3 v,vec2 o){ float s=max(v.y,.004), q=2.*600000.*2000., t=q/(600000.*s+sqrt(3.6e11*s*s+q)); vec3 p=vec3(v.x*t+o.x,s*t,v.z*t+o.y); p=normalize(p); vec2 u=vec2(fract(atan(p.z,p.x)/6.2831853),sqrt(asin(clamp(p.y,0.,1.))/1.5707963)), e=.75/vec2(textureSize(m,0)); return .25*(texture2D(m,u+e*vec2(1.,.4))+texture2D(m,u+e*vec2(-.4,1.))+texture2D(m,u+e*vec2(-1.,-.4))+texture2D(m,u+e*vec2(.4,-1.))); }`;
