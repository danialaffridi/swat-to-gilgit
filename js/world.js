// Terrain streaming, road building, sky and roadside things.
import * as THREE from "three";
import { Boxes, Mold, M, canvas, tex, surfaces, plants } from './models.js';
import { Ground, Walls } from './ground.js';
import { buildStop } from './stops.js';

export const TOWNS = [ // km along the real route, name
  [0, 'Swat Motorway'], [50.3, 'Katlang'], [81.4, 'Chakdara'], [86, 'Thana'], [102.5, 'Barikot'], [113.7, 'Udigram'], [120.1, 'Mingora'], [129.6, 'Manglawar'], [132.7, 'Charbagh'], [145.5, 'Khwazakhela'],
  [164.3, 'Shangla Top'], [175.4, 'Alpuri'], [209.1, 'Besham'], [246, 'Pattan'], [282.2, 'Dasu'], [414.2, 'Chilas'], [468.4, 'Raikot Bridge'], [497.7, 'Jaglot'], [530.4, 'Minawar'], [545, 'Gilgit']];
const PEAKS = [['Nanga Parbat', 8126, 74.589, 35.2375], ['Rakaposhi', 7788, 74.489, 36.1425], ['Haramosh', 7409, 74.8975, 35.84]];
// the same names in Urdu, for the big blue boards over the road
const URDU = { Katlang: 'کاٹلنگ', Chakdara: 'چکدرہ', Thana: 'تھانہ', Barikot: 'بریکوٹ', Udigram: 'اوڈیگرام', Mingora: 'مینگورہ', Manglawar: 'منگلور', Charbagh: 'چارباغ', Khwazakhela: 'خوازہ خیلہ', 'Shangla Top': 'شانگلہ ٹاپ', Alpuri: 'الپوری', Besham: 'بشام', Pattan: 'پتن', Dasu: 'داسو', Chilas: 'چلاس', 'Raikot Bridge': 'رائیکوٹ پل', Jaglot: 'جگلوٹ', Minawar: 'مناور', Gilgit: 'گلگت' };
const LAND = new Set('10_10 10_9 11_10 11_12 11_8 11_9 12_10 12_11 12_12 12_13 12_8 12_9 13_10 13_11 13_12 13_9 14_10 14_11 14_12 14_9 1_3 1_4 1_5 1_6 2_1 2_2 2_3 2_4 2_5 2_6 3_1 3_2 3_3 3_4 3_5 3_6 3_7 4_5 4_6 4_7 5_6 5_7 5_8 6_6 6_7 6_8 6_9 7_10 7_7 7_8 7_9 8_10 8_8 8_9 9_10 9_11 9_9'.split(' ')); // satellite tiles that exist
const SECN = 11, FAIRY = 11, box3 = new THREE.Vector3(), tint = new THREE.Color();

// long road barriers: a folded steel rail, and a sloped concrete wall. The side facing the traffic is given by sd (1 = to the right of travel)
const WB = [[0, .42], [.075, .47], [.075, .53], [.012, .585], [.012, .625], [.075, .68], [.075, .74], [0, .79]], NJ = [[.27, -.35], [.27, .08], [.17, .3], [.11, .82], [-.11, .82], [-.17, .3], [-.27, .08], [-.27, -.35]];
class Rails {
  constructor() { this.w = new Boxes(); this.c = new Boxes(); }
  skin(b, A, B, prof, f, h0, h1, close) {
    const dx = B[0] - A[0], dz = B[2] - A[2], L = Math.hypot(dx, dz) || 1, rx = -dz / L, rz = dx / L, at = (Q, [o, h], k) => [Q[0] + rx * o * f, Q[1] + h * k, Q[2] + rz * o * f];
    for (let j = 0; j < prof.length - 1; j++) { const p = prof[j], q = prof[j + 1], no = q[1] - p[1], nh = -(q[0] - p[0]), l = Math.hypot(no, nh) || 1, nx = rx * no / l * f, nz = rz * no / l * f; const v = [at(A, p, h0), at(B, p, h1), at(B, q, h1), at(A, q, h0)]; f > 0 ? b.quad(v[0], v[1], v[2], v[3], nx, nh / l, nz) : b.quad(v[1], v[0], v[3], v[2], nx, nh / l, nz); }
    if (close) for (const [Q, s, k] of [[A, -1, h0], [B, 1, h1]]) for (let j = 0; j < 3; j++) { const v = [prof[j], prof[7 - j], prof[6 - j], prof[j + 1]].map(p => at(Q, p, k)); s * f > 0 ? b.quad(v[1], v[0], v[3], v[2], dx / L * s, 0, dz / L * s) : b.quad(v[0], v[1], v[2], v[3], dx / L * s, 0, dz / L * s); }
  }
  beam(A, B, sd, h0, h1) { this.w.col.setRGB(.66, .685, .7); this.skin(this.w, A, B, WB, sd, h0, h1); }
  wall(A, B, c, h, lean) { this.c.col.setRGB(...c); const o = [[A[0], A[1] + lean, A[2]], [B[0], B[1] - lean, B[2]]]; this.skin(this.c, o[0], o[1], NJ, 1, h, h, true); }
}

export class World {
  constructor(scene, geo, worker, opt) {
    this.scene = scene; this.geo = geo; this.w = worker; this.opt = opt; this.ox = 0; this.oy = 0; this.placed = new Set(); this.chunks = new Map(); this.roads = new Map(); this.pend = null; this.queue = []; this.secs = new Map(); this.id = 0;
    this.S = surfaces(); this.PL = plants(); this.time = { value: 0 }; this.hole = { value: new THREE.Vector4(1, 1, -1, -1) }; this.glowMats = [];
    this.xr = new Map(); this.mats(); this.sky(); this.idx = CELLS.map(n => new THREE.BufferAttribute(new Uint32Array(gridIndex(n)), 1));
    worker.onmessage = e => this.msg(e.data);
    this.signs = this.planSigns();
  }
  mats() {
    const S = this.S, noise = { value: S.noise }, hole = this.hole, L = this.land = { map: { value: null }, rel: { value: null }, on: { value: 0 }, at: { value: new THREE.Vector2() }, up: { value: new THREE.Vector3(300, 0, 3000) }, nm: { value: null }, nr: { value: null }, nb: { value: new THREE.Vector3(0, 0, 0) } }, gr = this.gr = new Ground(this.opt.fine), ter = far => {
      const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      m.onBeforeCompile = s => {
        s.uniforms.nT = noise; s.uniforms.hole = hole; s.uniforms.lM = L.map; s.uniforms.lR = L.rel; s.uniforms.lOn = L.on; s.uniforms.lAt = L.at; s.uniforms.lUp = L.up; s.uniforms.nM = L.nm; s.uniforms.nR = L.nr; s.uniforms.nB = L.nb;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 sp; varying vec4 vS; varying vec3 vL; varying vec3 vN2; varying vec3 vW2; uniform vec3 lUp;').replace('#include <begin_vertex>', `#include <begin_vertex>
vS=sp; vL=position; vN2=normal; vW2=(modelMatrix*vec4(position,1.)).xyz;${far ? ' { float r=max(0.,position.y-lUp.x)*lUp.y*smoothstep(lUp.z,lUp.z+6500.,distance(vW2.xz,cameraPosition.xz)); transformed.y+=r; vW2.y+=r; }' : ''}`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vS; varying vec3 vL; varying vec3 vN2; varying vec3 vW2; uniform sampler2D nT; uniform vec4 hole; uniform sampler2D lM, lR; uniform float lOn; uniform vec2 lAt; uniform sampler2D nM, nR; uniform vec3 nB; vec3 gNm;\nvec2 eH(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }\nvec3 ero(vec2 p,vec2 d){ vec2 b=floor(p), f=p-b; vec3 v=vec3(0.); float t=0.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 o=vec2(float(i),float(j)), q=f-o-.2-.6*eH(b+o); float w=max(0.,1.-dot(q,q)*.55); w*=w*w; float m=dot(q,d)*6.283; v+=vec3(cos(m),-sin(m)*d)*w; t+=w; } return v/max(t,.001); }\nvec4 carve(vec3 n,vec2 p,float k,float big){ vec2 g=vec2(-n.x,n.z)/max(.25,n.y); float l=length(g), s=smoothstep(.12,.6,l); vec2 d=vec2(-g.y,g.x)/max(l,.001)*1.35*s; vec3 a=ero(p/(118.*big),d); vec2 g1=g+a.yz*.55*s; float l1=length(g1); vec3 b=ero(p/(43.*big)+7.,vec2(-g1.y,g1.x)/max(l1,.001)*1.35*s); vec2 e=g+(a.yz*.62+b.yz*.6)*s*k; return vec4(normalize(vec3(-e.x,1.,e.y)),(a.x*.6+b.x*.5)*s*k); }\nfloat inN(vec2 p){ if(nB.z<1.) return 0.; vec2 a=abs((p-nB.xy)/nB.z-.5); return smoothstep(.5,.47,max(a.x,a.y)); }\n' + gr.head(s)).replace('#include <color_fragment>', `#include <color_fragment>
          ${far ? 'if(vW2.x>hole.x&&vW2.x<hole.z&&vW2.z>hole.y&&vW2.z<hole.w) discard;' : ''}
          { vec3 nn=normalize(vN2), an=abs(nn); float st=smoothstep(.5,.8,1.-an.y+.18); bool sx=an.x>an.z; vec2 side=sx?vL.zy:vL.xy, top=vL.xz; gNm=nn;
            float a=mix(texture2D(nT,top/${far ? '1500.' : '40.'}).r,texture2D(nT,side*vec2(1.,.55)/${far ? '1500.' : '40.'}).r,st), b=texture2D(nT,top/${far ? '6000.' : '160.'}).r;
            float str=st*st*smoothstep(.35,.1,an.y*an.y)*(texture2D(nT,vec2(side.x/${far ? '4000.' : '160.'},vL.y/${far ? '900.' : '26.'})).r-.5);
            ${far ? '{ vec3 tw=an*an; tw/=tw.x+tw.y+tw.z; vec3 P=vL/700.; vec3 r=gT(P.zy,2)*tw.x+gT(P.xz,2)*tw.y+gT(P.xy,2)*tw.z; r*=mix(vec3(1.),gT(vL.xz/2600.,2),.6); vec3 g=mix(gT(top/420.,0),gT(top/500.,1),vS.x); diffuseColor.rgb*=mix(vec3(1.),mix(g,r,clamp(vS.y+st*.6,0.,1.)),.8*(1.-vS.z*.7))*(.6+a*.4+b*.36+str*.5); if(lOn>.5){ vec2 q=(vec2(vW2.x,-vW2.z)+lAt)/vec2(333900.,301800.); vec3 l=texture2D(lM,q).rgb; vec2 e=texture2D(lR,q).rg*2.-1.; vec2 wp=vec2(vW2.x,-vW2.z)+lAt; float iN=inN(wp); if(iN>0.){ vec2 u=(wp-nB.xy)/nB.z; l=mix(l,texture2D(nM,u).rgb,iN); e=mix(e,texture2D(nR,u).rg*2.-1.,iN); } float d=length(vViewPosition), near=1.-smoothstep(2500.,11000.,d); e+=(texture2D(nT,wp/170.).rg-.5)*.16*near; gNm=normalize(vec3(e.x*1.35,sqrt(max(.04,1.-dot(e,e))),e.y*1.35)); if(near>.01){ vec3 w3=an*an; w3/=w3.x+w3.y+w3.z; vec3 Q=vec3(wp.x,vL.y,wp.y); vec3 rk=(gT(Q.zy/95.,2)*w3.x+gT(Q.xz/95.,2)*w3.y+gT(Q.xy/95.,2)*w3.z)*mix(vec3(1.),gT(Q.zy/31.,2)*w3.x+gT(Q.xz/31.,2)*w3.y+gT(Q.xy/31.,2)*w3.z,.6); float br=dot(l,vec3(.33)); l*=mix(vec3(1.),vec3(dot(rk,vec3(.33))),near*(.35+.45*smoothstep(.35,.75,length(e)))*(1.-smoothstep(.5,.8,br)*.6)); } '+(gr.fine?'{ float ck=1.-smoothstep(9000.,16000.,d); if(ck>.01){ vec4 cv=carve(gNm,wp,ck,2.1); gNm=cv.xyz; l*=1.+cv.w*.34; } }':'')+' diffuseColor.rgb=pow(l,vec3(.95))*1.04; } }' : `
            vec2 u=top/4., v=side/8.; float dist=length(vViewPosition), farK=smoothstep(260.,620.,dist), nearK=1.-smoothstep(90.,320.,dist); float gw=smoothstep(.3,.7,vS.x+(a-.5)*.5), rw=clamp(max(smoothstep(.25,.6,vS.y+(a-.5)*.35),smoothstep(.2,.42,1.-an.y+(a-.5)*.16))*(1.-vS.z),0.,1.);
            vec3 d=mix(gT(u,0),gT(u*1.25+.2,1),gw), far1=mix(gT(u*.11+.4,0),gT(u*.13,1),gw); d*=mix(vec3(1.),far1,.6);
            vec3 tw=an*an*an; tw/=tw.x+tw.y+tw.z; vec3 P=vL/8.; vec3 r=gT(P.zy,2)*tw.x+gT(P.xz,2)*tw.y+gT(P.xy,2)*tw.z; P=P*.16+.3; r*=mix(vec3(1.),gT(P.zy,2)*tw.x+gT(P.xz,2)*tw.y+gT(P.xy,2)*tw.z,.75); r=mix(vec3(dot(r,vec3(.33))),r,.7); r*=mix(vec3(1.),r,.75); d=mix(d,r,rw); if(vS.w>.02) d=mix(d,gT(u*1.6,4)*mix(vec3(1.),gT(u*.2,4),.4),smoothstep(.15,.6,vS.w+(a-.5)*.4)); if(vS.z>.02) d=mix(d,mix(vec3(1.),gT(u*.7,3),.7),smoothstep(.2,.6,vS.z));
            vec3 wide=mix(mix(gT(u*.045,0),gT(u*.05,1),gw),gT(side/70.,2),rw); d=mix(mix(vec3(1.),wide,.75)*mix(vec3(1.),far1,.35),d,max(nearK,rw*.4)); diffuseColor.rgb*=d*(.62+a*.3+b*.36+str*.5); if(lOn>.5) { vec2 wp=vec2(vW2.x,-vW2.z)+lAt; vec3 l=texture2D(lM,wp/vec2(333900.,301800.)).rgb; float iN=inN(wp); if(iN>0.) l=mix(l,texture2D(nM,(wp-nB.xy)/nB.z).rgb,iN); diffuseColor.rgb=mix(diffuseColor.rgb,pow(l,vec3(.95))*1.04*(.72+a*.3+b*.26)*mix(vec3(1.),r,rw*.5),smoothstep(180.,900.,dist)*(.45+.45*iN)); }
            ${gr.fine ? `if(nearK>.02){ vec3 g=gB(mix(u,u*1.25+.2,step(.5,gw)),gw>.5?1:0), qa=gB(vL.zy/8.,2), qb=gB(vL.xy/8.,2), qc=gB(vL.xz/8.,2); if(vS.w>.5) g=gB(u*1.6,4); vec3 tn=normalize(nn+vec3(g.x,0.,-g.y)*.85), sn=normalize(nn+(vec3(0.,qa.y,qa.x)*tw.x+vec3(qb.x,qb.y,0.)*tw.z+vec3(qc.x,0.,-qc.y)*tw.y)*1.7); gNm=normalize(mix(nn,normalize(mix(tn,sn,rw)),nearK)); }` : ''}
            ${gr.fine ? 'if(farK<1.&&rw>.02){ vec4 cv=carve(gNm,vec2(vW2.x,-vW2.z)+lAt,(1.-farK)*rw*.95,.2); gNm=cv.xyz; diffuseColor.rgb*=1.+cv.w*.5; }' : ''}
            { float lm=dot(diffuseColor.rgb,vec3(.3,.5,.2)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lm)*vec3(1.05,1.,.93),rw*.42*(1.-smoothstep(.02,.12,diffuseColor.g-diffuseColor.r))); }
            ${gr.fine ? 'if(farK>0.){ vec4 cv=carve(nn,vec2(vW2.x,-vW2.z)+lAt,farK,1.); gNm=cv.xyz; diffuseColor.rgb*=1.+cv.w*.3; }' : ''}`} }`)
          .replace('#include <fog_fragment>', '{ vec3 ex=exp(-vFogDepth*fogDensity*vec3(.82,1.05,1.4)); vec3 hz=mix(fogColor,fogColor*vec3(.78,.91,1.08),exp(-vFogDepth*fogDensity*.7)); gl_FragColor.rgb=gl_FragColor.rgb*ex+hz*(1.-ex); }')
          .replace('#include <normal_fragment_begin>', `vec3 normal=normalize((viewMatrix*vec4(gNm,0.)).xyz); vec3 nonPerturbedNormal=normal;`);
      }; m.customProgramCacheKey = () => 'ter' + far + gr.fine; return m;
    };
    this.tMat = ter(false); this.fMat = ter(true); this.tMat.side = this.fMat.side = THREE.FrontSide;
    const wide = [13.9, 11, 9.2, 9.6, 11, 9.2, 12.8, 10.2, 8.4, 6.4]; this.rMat = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => gr.strip(new THREE.MeshStandardMaterial({ map: S[i], roughness: i === 5 || i === 9 ? 1 : .86, metalness: 0, envMapIntensity: .55, side: THREE.DoubleSide, ...(i > 6 ? { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 8 } : {}) }), i === 5 || i === 9 ? 0 : 5, wide[i], i === 5 || i === 9 ? .9 : .8));
    this.pMat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.gMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .35, roughness: .5, side: THREE.DoubleSide }); this.cMat = gr.solid(new THREE.MeshLambertMaterial({ vertexColors: true }), 7, 2.2, .75); this.kMat = gr.solid(new THREE.MeshLambertMaterial({ vertexColors: true }), 2, 2.2, .95);
    this.yMat = gr.solid(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), 7, 3.4, .8); this.yMat2 = gr.solid(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), 4, 2.6, .85);
    this.house = new Walls(this.opt.big || this.opt.fine ? 512 : 256); this.bMat = this.house.mat(noise);
    this.tunMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
    // the river: two copies of the ripple picture ride down the current and fade into each other, foam gathers where it is steep or shallow
    this.wMat = new THREE.MeshStandardMaterial({ color: '#5f8583', roughness: .1, metalness: 0, envMapIntensity: 1.1, transparent: true, side: THREE.DoubleSide }); const time = this.time, wave = this.wave = new THREE.Texture(); wave.wrapS = wave.wrapT = THREE.RepeatWrapping; wave.anisotropy = 4; const wv = { value: wave };
    this.wMat.onBeforeCompile = s => { s.uniforms.wv = wv; s.uniforms.tm = time; s.uniforms.nT = noise; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 flow; varying vec3 vF; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position.xz; vF=flow;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; varying vec3 vF; uniform sampler2D wv; uniform sampler2D nT; uniform float tm; vec3 wN; float fo;').replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 f=vec2(vF.x,-vF.y); float sp=length(f); vec2 dir=f/max(sp,.001); float bank=clamp(-vF.z/14.,0.,1.); vec2 mv=dir*(.55+sp)*(.45+bank*.75); float p0=fract(tm*.34), p1=fract(tm*.34+.5), k=abs(p0-.5)*2.;
          vec2 q=vec2(dot(vQ,dir),dot(vQ,vec2(-dir.y,dir.x))); vec2 u=vQ/9.; vec3 a=texture2D(wv,u-mv*p0*.9).xyz, b=texture2D(wv,u+.43-mv*p1*.9).xyz, c=texture2D(wv,vQ/31.-mv*tm*.06).xyz; vec2 w=(mix(a,b,k).xy-.5)*1.5+(c.xy-.5)*.9; wN=normalize(vec3(w.x*(.35+sp*.4),1.,w.y*(.35+sp*.4)));
          float n0=texture2D(nT,vQ/23.-mv*p0*.36).g*.6+texture2D(nT,vQ/61.-mv*p0*.13).r*.6, n1=texture2D(nT,vQ/23.+.3-mv*p1*.36).g*.6+texture2D(nT,vQ/61.+.3-mv*p1*.13).r*.6; float n=mix(n0,n1,k); float rapid=smoothstep(.6,1.4,sp), edge=smoothstep(-5.,2.,vF.z);
          fo=smoothstep(.78-rapid*.16-edge*.2,.98-rapid*.1-edge*.12,n+w.x*.18)*(.3+rapid*.6+edge*.35); diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.35,.72,bank),vec3(.9,.95,.95),clamp(fo,0.,.92)); diffuseColor.a=mix(.55,.97,clamp(bank*2.5+fo,0.,1.)); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.75,clamp(fo,0.,1.));').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(wN,0.)).xyz);'); };
    { // the land seen from space: true colours of every mountain and valley, laid over the real heights
      const ld = (f, srgb, k) => new THREE.TextureLoader().load('data/tex/' + f, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; k.value = t; if (L.map.value && L.rel.value) L.on.value = 1; });
      const big = this.opt.big; ld(big ? 'land.webp' : 'land_s.webp', true, L.map); ld('relief.webp', false, L.rel);
      fetch('data/hills.json').then(r => r.json()).then(j => this.w.postMessage({ t: 'hills', j })).catch(() => { }); }
    this.ready = Promise.all([gr.load(wave), this.house.load(), this.PL.mat.map.load()]).catch(() => { });
  }
  sky() {
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); const c = this.sun.shadow.camera; c.left = c.bottom = -75; c.right = c.top = 75; c.near = 1; c.far = 600; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .22;
    this.hemi = new THREE.HemisphereLight('#bcd6ee', '#8a7a62', 1.4); this.yLamp = new THREE.PointLight('#ffd9a0', 0, 46, 1.6); this.scene.add(this.sun, this.sun.target, this.hemi, this.yLamp); this.scene.fog = new THREE.FogExp2('#bcd0de', .000035);
    this.su = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sd: { value: new THREE.Vector3() }, sc: { value: new THREE.Color() }, nT: { value: this.S.noise }, ni: { value: 0 }, tm: this.time, sky: { value: null }, sk: { value: 0 }, rot: { value: 0 }, gain: { value: 1 }, ov: { value: 0 }, oc: { value: new THREE.Color() } }; this.skies = {};
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(80000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.su, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 top,hor,sd,sc; uniform sampler2D nT; uniform float ni,tm,sk,rot,gain,ov; uniform vec3 oc; uniform sampler2D sky;
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.55)); float s=max(dot(v,sd),0.); c+=sc*(pow(s,6.)*.16+pow(s,60.)*.3+smoothstep(.9994,.9998,s)*3.);
      vec2 q=v.xz/(y+.12); float n=texture2D(nT,q*.045+tm*.0004).r*.65+texture2D(nT,q*.15+tm*.0007).r*.35; float cl=smoothstep(.52,.78,n)*smoothstep(.03,.22,y); c=mix(c,mix(hor,vec3(1.),.6)*(1.-ni*.85),cl*.7*(1.-ni*.6));
      float st=step(.985,texture2D(nT,q*.9).g)*step(.9,texture2D(nT,q*2.7+.3).g); c+=vec3(st*ni*(1.-cl));
      if(sk>.5){ float el=asin(clamp(v.y,-1.,1.)); vec2 uv=vec2(fract(atan(v.z,v.x)/6.283185+rot),1.-(1.570796-max(el,-.08))/3.14159265*(1024./544.)); vec3 e=min(pow(texture2D(sky,uv).rgb,vec3(2.2)),vec3(.988)); vec3 q=e/(1.-e)*gain; q=mix(q,mix(q,hor,.75),smoothstep(.12,-.01,v.y)); c=q+sc*smoothstep(.99965,.9999,s)*6.; } c=mix(c,oc*(.93+.14*texture2D(nT,v.xz/(y+.3)*.05+tm*.001).r),ov*(1.-.25*smoothstep(.1,.9,y)*(1.-ov)));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.dome.renderOrder = -10; this.dome.frustumCulled = false; this.scene.add(this.dome);
  }
  setTime(k) {
    const T = [ // azimuth, elevation, sun colour, power, sky top, horizon, ambient, fog, night, sky picture: where its sun is, brightness
      { a: 100, e: 24, c: '#ffd9a6', p: 3, t: '#3f7fc0', h: '#cdd3d8', m: 1.55, f: .000022, n: 0, u: .6128, g: .82 }, { a: 155, e: 50, c: '#fff4e2', p: 3.6, t: '#2c74c4', h: '#bfd1e4', m: 1.3, f: .000018, n: 0, u: .5947, g: .95 },
      { a: 262, e: 13, c: '#ffab5e', p: 3, t: '#41639f', h: '#eab98f', m: 1.6, f: .000023, n: .15, u: .6045, g: .72 }, { a: 200, e: 42, c: '#9db8ea', p: .55, t: '#060d22', h: '#1a2a45', m: .5, f: .00002, n: 1 }][k];
    const a = T.a * Math.PI / 180, e = T.e * Math.PI / 180; this.sd = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); this.sun.color.set(T.c); this.power = T.p; this.sun.intensity = T.p; this.hemi.intensity = this.amb = T.m; this.hemi.color.set(T.n > .5 ? '#6f8cc4' : '#c4daf0'); this.hemi.groundColor.set(T.n > .5 ? '#2a3040' : '#9a866a');
    this.su.top.value.set(T.t); this.su.hor.value.set(T.h); this.su.sd.value.copy(this.sd); this.su.sc.value.set(T.c).multiplyScalar(T.n > .5 ? .4 : 1); this.su.ni.value = T.n; this.su.sk.value = 0; this.now = k; if (T.u) { this.su.gain.value = T.g; this.su.rot.value = T.u - Math.atan2(this.sd.z, this.sd.x) / 6.283185; this.photo(k); } this.scene.fog.color.set(T.h); this.scene.fog.density = T.f; this.fogC = new THREE.Color(T.h); this.fogD = T.f; this.night = T.n;
this.house.night.value = T.n > .5 ? 1 : 0; this.house.sky.value.set(T.h);
  }
  photo(k) { // photographed sky for this time of day; the painted one shows until it arrives
    const use = t => { if (this.now !== k) return; this.su.sky.value = t; this.su.sk.value = 1; this.onSky?.(); }; if (this.skies[k]) return use(this.skies[k]);
    new THREE.TextureLoader().load(`data/tex/sky${k}.jpg`, t => { t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; this.skies[k] = t; use(t); });
  }
  place(o, x, y) { o.userData.x = x; o.userData.y = y; o.position.set(x - this.ox, o.position.y, -(y - this.oy)); this.scene.add(o); this.placed.add(o); return o; }
  drop(o) { this.placed.delete(o); this.scene.remove(o); o.traverse(c => { if (c.isInstancedMesh) c.dispose(); else if (c.geometry && !c.userData.keep) { c.geometry.index = null; c.geometry.dispose(); } if (c.userData.tex) { c.userData.tex.dispose(); c.material.dispose(); } }); }
  rebase(x, y) { this.ox = Math.round(x); this.oy = Math.round(y); this.land.at.value.set(this.ox + 164703.4, this.oy + 163010.4); for (const o of this.placed) { o.position.x = o.userData.x - this.ox; o.position.z = -(o.userData.y - this.oy); } this.setHole(); }
  // while the land is still loading after a jump, open the hole only over the pieces that are already there
  setHole() { if (this.done && this.cur) { const [a, b] = this.cur.split(",").map(Number); if (Math.max(Math.abs(a - this.done[0]), Math.abs(b - this.done[1])) > this.done[2]) this.done = null; } if (!this.done && this.cur) { const [a, b] = this.cur.split(",").map(Number); let r = -1; for (; r < 9; r++) { let all = true; for (let i = -r - 1; i <= r + 1 && all; i++) for (let j = -r - 1; j <= r + 1; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r + 1 && !this.chunks.has((a + i) + ',' + (b + j))) { all = false; break; } if (!all) break; } if (r >= 0) this.hole.value.set((a - r) * CH - this.ox, -((b + r + 1) * CH - this.oy), (a + r + 1) * CH - this.ox, -((b - r) * CH - this.oy)); }
    if (this.done) { const [a, b, r] = this.done, e = 30; this.hole.value.set((a - r) * CH - this.ox + e, -((b + r + 1) * CH - this.oy) + e, (a + r + 1) * CH - this.ox - e, -((b - r) * CH - this.oy) - e); } }

  /* ---- data sections ---- */
  need(i) { const g = this.geo, J = g.J0; if (i >= g.main) return Promise.all([this.sec(FAIRY), ...(i - J < 500 ? [this.sec(9)] : [])]); if (Math.abs(i - g.jat) < 260) this.sec(FAIRY).catch(() => { }); const s = Math.floor(i / 5000), o = i % 5000, L = [s]; if (o > 4500) L.push(s + 1); if (o < 500) L.push(s - 1); return Promise.all(L.filter(k => k >= 0 && k < SECN).map(k => this.sec(k))); }
  sec(k) {
    if (!this.secs.has(k)) this.secs.set(k, (async () => { const rows = await (await fetch(`data/sec${k}.json`)).json(); this.w.postMessage({ t: 'sec', id: k, rows }); await this.geo.addSec(k, rows); })().catch(e => { this.secs.delete(k); throw e; }));
    return this.secs.get(k);
  }

  /* ---- terrain ---- */
  msg(m) {
    if (m.t === 'err') { console.error('worker', m.m); this.busy = 0; return; }
    if (m.t === 'hills') this.farAt = null; // sharper heights arrived: build the far mountains again
    if (m.t === 'far') this.setFar(m.c);
    if (m.t === 'chunk') { this.busy--; if (m.id === this.id) this.setChunk(m.c); this.pump(); }
  }
  setFar(c) {
    if (this.farM) this.drop(this.farM); const g = new THREE.BufferGeometry(); this.attr(g, c); if (!this.fIdx) { const n = c.m - 1, a = new Uint32Array(n * n * 6); let q = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * c.m + i; a[q++] = k; a[q++] = k + 1; a[q++] = k + c.m + 1; a[q++] = k; a[q++] = k + c.m + 1; a[q++] = k + c.m; } this.fIdx = new THREE.BufferAttribute(a, 1); }
    g.setIndex(this.fIdx); const m = new THREE.Mesh(g, this.fMat); m.frustumCulled = false; this.farM = this.place(m, c.x, c.y); this.farBusy = false; this.farOk = true;
  }
  attr(g, c) { g.setAttribute('position', new THREE.BufferAttribute(c.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(c.nr, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c.col, 4, true)); if (c.sp) g.setAttribute('sp', new THREE.BufferAttribute(c.sp, 4, true)); }
  setChunk(c) {
    const k = c.ci + ',' + c.cj, old = this.chunks.get(k), G = new THREE.Group(), g = new THREE.BufferGeometry(); this.attr(g, c); g.setIndex(c.index ? new THREE.BufferAttribute(c.index, 1) : this.idx[c.lod]);
    const m = new THREE.Mesh(g, this.tMat); m.receiveShadow = c.lod === 0; G.add(m);
    if (c.water) { const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(c.water.pos, 3)); const nn = new Float32Array(c.water.pos.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; w.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); w.setAttribute('flow', new THREE.BufferAttribute(c.water.fl, 3)); w.setIndex(new THREE.BufferAttribute(c.water.index, 1)); G.add(new THREE.Mesh(w, this.wMat)); }
    const X = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Z = new THREE.Vector3();
    for (const t in c.trees) { const a = c.trees[t], n = a.length / 5, im = new THREE.InstancedMesh(c.lod && this.PL[t + '2'] || this.PL[t], t === 'rock' ? this.kMat : this.PL.mat, n); for (let i = 0; i < n; i++) { Q.setFromAxisAngle(U, a[i * 5 + 4]); P.set(a[i * 5], a[i * 5 + 1], a[i * 5 + 2]); Z.setScalar(a[i * 5 + 3] * (t === 'pine' && c.lod ? 1.35 : 1)); X.compose(P, Q, Z); im.setMatrixAt(i, X); if (t === 'bloom') { const q = a[i * 5 + 4] * 5.7 % 1; im.setColorAt(i, tint.setRGB(1.1, .8 + q * .3, .9 + q * .2)); } else if (t !== 'rock') { const q = a[i * 5 + 4] * 7.3 % 1; im.setColorAt(i, tint.setRGB(.82 + q * .5, .86 + (q * 3.7 % 1) * .3, .7 + (q * 5.1 % 1) * .35)); } } im.castShadow = c.lod === 0 && t !== 'grass' && t !== 'flower'; im.receiveShadow = t === 'grass' || t === 'flower'; im.computeBoundingSphere(); G.add(im); }
    if (c.bld) { const b = c.bld, h = new THREE.BufferGeometry(); this.attr(h, b); h.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2)); h.setAttribute('wq', new THREE.BufferAttribute(b.wq, 2)); h.setAttribute('wk', new THREE.BufferAttribute(b.wk, 4)); const q = new THREE.Mesh(h, this.bMat); q.castShadow = q.receiveShadow = c.lod === 0; G.add(q); }
    G.lod = c.lod; if (old) this.drop(old); this.place(G, c.ci * CH, c.cj * CH); this.chunks.set(k, G); if (!this.done) this.setHole();
  }
  pump() { while ((this.busy || 0) < 2 && this.queue.length) { const q = this.queue.shift(); this.busy = (this.busy || 0) + 1; this.w.postMessage({ t: 'chunk', id: this.id, dens: this.opt.dens, ...q }); }
    if (!this.busy && !this.queue.length && this.pend) { const [a, b, r] = this.done = this.pend; this.pend = null; for (const [k, o] of this.chunks) { const [i, j] = k.split(',').map(Number); if (Math.max(Math.abs(i - a), Math.abs(j - b)) > r) { this.drop(o); this.chunks.delete(k); } } this.setHole(); } }
  tall(h, d) { const u = this.land.up.value, t = Math.max(0, Math.min(1, (d - u.z) / 6500)); return h + Math.max(0, h - u.x) * u.y * t * t * (3 - 2 * t); }
  clear() { this.upOk = false; for (const o of this.chunks.values()) this.drop(o); this.chunks.clear(); for (const r of this.roads.values()) this.drop(r); this.roads.clear(); for (const r of this.xr.values()) this.drop(r); this.xr.clear(); for (const o of this.yd?.values() || []) this.drop(o); this.yd?.clear(); this.done = null; this.cur = null; this.id++; this.queue = []; this.hole.value.set(1, 1, -1, -1); }
  progress() { return this.total ? 1 - (this.queue.length + (this.busy || 0)) / this.total : 0; }
  // close satellite pictures: the tiles around the car are drawn into one 41 km square that moves along with it
  async near(x, y) {
    if (this.nBusy || !this.land.map.value || !this.land.rel.value || this.nAt && Math.hypot(x - this.nAt[0], y - this.nAt[1]) < 5000) return; this.nBusy = true; this.nAt = [x, y];
    try {
      const T = 20480, X0 = -164703.4, Y0 = -163010.4, big = this.opt.big, S = big ? 2048 : 1024, W = 40960, bx = Math.round((x - W / 2 - X0) / 320) * 320, by = Math.round((y - W / 2 - Y0) / 320) * 320, L = [], im = async f => { const i = new Image(); i.src = f; await i.decode(); return i; };
      for (let i = Math.floor(bx / T); i <= Math.floor((bx + W - 1) / T); i++) for (let j = Math.floor(by / T); j <= Math.floor((by + W - 1) / T); j++) if (LAND.has(i + '_' + j)) L.push([i, j]);
      this.tc ||= new Map(); const get = k => { let p = this.tc.get(k); if (!p) { this.tc.set(k, p = im(`data/land/${k}.webp`)); p.catch(() => this.tc.delete(k)); } return p; };
      const pics = await Promise.all(L.flatMap(([i, j]) => [get(`${i}_${j}`).catch(() => 0), get(`${i}_${j}n`).catch(() => 0)]));
      const make = (size, base, odd, srgb) => { const c = document.createElement('canvas'); c.width = c.height = size; const q = c.getContext('2d'), k = size / W; q.imageSmoothingQuality = 'high'; const iw = base.width / 333900, ih = base.height / 301800; q.drawImage(base, bx * iw, base.height - (by + W) * ih, W * iw, W * ih, 0, 0, size, size); L.forEach(([i, j], n) => { const p = pics[n * 2 + odd]; if (p) q.drawImage(p, Math.round((i * T - bx) * k), Math.round(size - ((j + 1) * T - by) * k), Math.round(T * k), Math.round(T * k)); }); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
      const a = make(S, this.land.map.value.image, 0, true), b = make(1024, this.land.rel.value.image, 1, false); this.land.nm.value?.dispose(); this.land.nr.value?.dispose(); this.land.nm.value = a; this.land.nr.value = b; this.land.nb.value.set(bx, by, W);
      const keep = new Set(L.flatMap(([i, j]) => [`${i}_${j}`, `${i}_${j}n`])); for (const k of this.tc.keys()) if (!keep.has(k)) this.tc.delete(k);
    } catch { this.nAt = null; } this.nBusy = false;
  }
  update(x, y, i, dx = 0, dy = 0) {
    const i0 = i;
    this.near(x, y);
    { const u = this.land.up.value, z = this.geo.z[Math.max(0, Math.min(this.geo.n - 1, Math.round(i)))], k = i >= this.geo.main ? .3 : 1.35 - .8 * sstep(76, 104, i / 100); u.z = (this.opt.ring + 1) * CH * 1.42; if (!this.upOk || Math.abs(u.x - z) > 250) { this.upOk = true; u.x = z; u.y = k; } else { u.x += (z - u.x) * .01; u.y += (k - u.y) * .01; } } // far mountains stand a little taller than life, as they feel from the road
    if (Math.hypot(x - this.ox, y - this.oy) > 2500) this.rebase(x, y);
    const a = Math.floor(x / CH), b = Math.floor(y / CH), k = a + ',' + b;
    if (k !== this.cur && !this.queue.length) {
      this.cur = k; if (this.done) this.setHole(); const R = this.opt.ring, Q = []; for (let u = -R; u <= R; u++) for (let v = -R; v <= R; v++) { const d = Math.max(Math.abs(u), Math.abs(v)), lod = d <= 1 ? 0 : d <= 3 ? 1 : 2, o = this.chunks.get((a + u) + ',' + (b + v)); if (!o || o.lod !== lod) Q.push({ ci: a + u, cj: b + v, lod, p: d + (u * dx + v * dy < 0 ? .5 : 0) }); }
      Q.sort((p, q) => p.p - q.p); this.queue = Q; this.total = Q.length; this.pend = [a, b, R]; this.pump();
    }
    if (!this.farBusy && (!this.farAt || Math.hypot(x - this.farAt[0], y - this.farAt[1]) > 3500)) { this.farBusy = true; this.farAt = [x, y]; this.w.postMessage({ t: 'far', x, y }); }
    // pieces of road near the car: the main road, the jeep track, or both around the turning at Raikot
    const g = this.geo, J = g.J0 / 16, jp = i >= g.main, c = Math.floor(i / 16), near = jp ? i - g.J0 : Math.abs(i - g.jat), L = [[c - (jp ? 9 : 5), c + (jp ? 22 : 17), jp]]; if (near < (jp ? 620 : 150)) L.push(jp ? [Math.floor(g.jat / 16) - 11, Math.floor(g.jat / 16) + 11, false] : [J, J + 22, true]); let built = 0;
    for (const [a, b, t] of L) for (let q = a; q <= b; q++) if ((t ? q >= J && q * 16 < g.n - 4 : q >= 0 && q * 16 < g.main - 4) && !this.roads.has(q)) { this.roads.set(q, this.road(q)); if (++built > (this.fast ? 99 : 0)) break; }
    for (const [q, o] of this.roads) if (!L.some(([a, b, t]) => t === q >= J && q >= a - 2 && q <= b + 2)) { this.drop(o); this.roads.delete(q); }
    if (jp) i = near < 620 ? g.jat : -999;
    if (!this.exn) this.exn = 0; const all = this.geo.ex; for (let k = 0; k < (this.fast ? all.length : 40); k++) { // ramps, overpasses and side roads near the car
      const q = this.exn = (this.exn + 1) % all.length, e = all[q], near = e.i0 < i + 170 && e.i1 > i - 90, o = this.xr.get(q);
      if (near && !o) { this.xr.set(q, this.extra(e)); if (!this.fast) break; } else if (!near && o && (e.i0 > i + 200 || e.i1 < i - 120)) { this.drop(o); this.xr.delete(q); }
    }
    this.yards(i); this.need(i0).catch(() => { });
  }

  // petrol pumps and dhabas near the car, and one warm lamp for the nearest one at night
  yards(i) {
    this.yd ||= new Map(); let best = null, bd = 60; for (const s of this.geo.stops) { const d = Math.abs(s.i - i), o = this.yd.get(s); if (d < 130 && !o) { this.yd.set(s, buildStop(this, s)); if (!this.fast) break; } else if (o && d > 170) { this.drop(o); this.yd.delete(s); } if (d < bd) { bd = d; best = s; } }
    const l = this.yLamp, o = best && this.yd.get(best); if (!l) return; if (!o || this.night < .1) { l.intensity = 0; return; } o.updateMatrixWorld(); l.position.set(best.k === 1 ? 0 : best.k === 3 ? -4 : 2, best.k === 1 ? 5.2 : 4.6, -(this.geo.hw[best.i] + (best.k === 1 ? 14 : 11))); o.inner.localToWorld(l.position); l.intensity = this.night > .5 ? 260 : 60;
  }

  extra(e) {
    const rl = new Rails(), rails = this.geo.rails(e), g = this.geo, G = new THREE.Group(), X = e.x[0], Y = e.y[0], n = e.n, bx = new Boxes(), pos = [], uv = [], nn = [], id = [], w = e.hw + (e.link ? .5 : 1); let run = 0;
    for (let k = 0; k < n; k++) {
      const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), dx = e.x[b] - e.x[a], dy = e.y[b] - e.y[a], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l; if (k) run += Math.hypot(e.x[k] - e.x[k - 1], e.y[k] - e.y[k - 1]);
      for (const [s, h, u] of [[-w - 1.5, -.8, 0], [-w, 0, 0], [w, 0, 1], [w + 1.5, -.8, 1]]) { pos.push(e.x[k] - X + uy * s, e.z[k] + h, -(e.y[k] - Y - ux * s)); nn.push(0, 1, 0); uv.push(u, run / 18); }
      if (k) for (let j = 0; j < 3; j++) { const p = k * 4 + j; id.push(p - 4, p - 3, p + 1, p - 4, p + 1, p); }
      if (k < n - 1) for (const s of [-1, 1]) { const j = s > 0 ? 1 : 0; if (rails[k * 2 + j] !== 1 || !rails[k * 2 + 2 + j] || e.b[k]) continue; const c = Math.min(n - 1, k + 2), vx = e.x[c] - e.x[k], vy = e.y[c] - e.y[k], v = Math.hypot(vx, vy) || 1, r = s * (e.hw + .75), A = [e.x[k] - X + uy * r, e.z[k], -(e.y[k] - Y - ux * r)], B = [e.x[k + 1] - X + vy / v * r, e.z[k + 1], -(e.y[k + 1] - Y - vx / v * r)]; rl.beam(A, B, -s, k && rails[k * 2 - 2 + j] ? 1 : .25, k < n - 2 && rails[k * 2 + 4 + j] ? 1 : .25); bx.add(A[0] + uy * s * .12, A[1] + .28, A[2] + ux * s * .12, .05, .46, .05, ux, -uy, '#7f868a'); }
      if (k < n - 1 && (e.b[k] || e.b[k + 1])) { const L = Math.hypot(e.x[k + 1] - e.x[k], e.y[k + 1] - e.y[k]) || .1, vx = (e.x[k + 1] - e.x[k]) / L, vy = (e.y[k + 1] - e.y[k]) / L, mx = (e.x[k] + e.x[k + 1]) / 2 - X, my = (e.y[k] + e.y[k + 1]) / 2 - Y, mz = (e.z[k] + e.z[k + 1]) / 2, gr = (e.z[k + 1] - e.z[k]) / L;
        bx.add(mx, mz - .72, -my, L / 2 + .1, .6, w + .4, vx, -vy, '#b0a99c', gr); for (const s of [-w - .15, w + .15]) { bx.add(mx + vy * s, mz + .5, -(my - vx * s), L / 2 + .1, .5, .14, vx, -vy, '#cfcabd', gr); bx.add(mx + vy * s, mz + 1.15, -(my - vx * s), L / 2 + .1, .05, .05, vx, -vy, '#8d9396', gr); }
        const pn = g.nearest(e.x[k], e.y[k]), lat = g.nlat, i = Math.round(g.ns), mw = pn && g.f[i] & 1; if (mw ? Math.abs(lat - OPP / 2) < 5 || Math.abs(Math.abs(lat - OPP / 2) - 18) < 5 : k % 3 === 0) { const gd = g.height(e.x[k], e.y[k]), h = e.z[k] - 1.3 - gd; if (h > 1.5) for (const s of [-w * .55, w * .55]) bx.add(e.x[k] - X + uy * s, gd + h / 2 - .5, -(e.y[k] - Y - ux * s), .45, h / 2 + .6, .45, ux, -uy, '#a39c90'); } }
    }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); h.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); h.setIndex(id); const m = new THREE.Mesh(h, this.rMat[e.link ? 7 : e.hw > 5 ? 0 : 8]); m.receiveShadow = true; G.add(m);
    if (rl.w.p.length) { const b = new THREE.Mesh(rl.w.geo(), this.gMat); b.castShadow = b.receiveShadow = true; G.add(b); }
    if (bx.p.length) { const b = new THREE.Mesh(bx.geo(), this.pMat); b.castShadow = b.receiveShadow = true; G.add(b); } return this.place(G, X, Y);
  }

  /* ---- road pieces, 160 m each ---- */
  road(q) {
    const g = this.geo, i0 = Math.max(1, q * 16), jeep = q * 16 >= g.J0, i1 = Math.min((jeep ? g.n : g.main) - 3, q * 16 + 16), G = new THREE.Group(), O = g.at(i0), X = O.x, Y = O.y, P = [], bx = new Boxes(), bush = [], stones = [], lampsAt = []; G.rocks = [...(this.xrock?.get(q) || [])];
    for (let s = i0; s <= i1 + .01; s += .5) { const o = g.at(s); o.s = s; o.x -= X; o.y -= Y; P.push(o); }
    // is there a ramp or side road joining at this distance from the centre line?
    const open = (o, l) => g.near2(o.x + X + o.dy * l, o.y + Y - o.dx * l, o.z) && g.ed < .9;
    const strip = (a, b, type, off, flip) => { // one surface run
      const n = b - a + 1, pos = new Float32Array(n * 12), uv = new Float32Array(n * 8), nn = new Float32Array(n * 12), id = [];
      for (let k = 0; k < n; k++) { const o = P[a + k], w = o.hw + (jeep ? .35 : 1.2), ue = 1.2 / (2 * w), sk = jeep ? .5 : 1.6, sd = jeep ? -.5 : -.75, oL = off || !(o.f & 1) || off === 0 ? open(o, off - o.hw - 1.6) : false, oR = open(o, off + o.hw + 1.6), L = [oL ? [-o.hw, -.12, ue] : [-w - sk, sd, jeep ? -.09 : 0], oL ? [-o.hw, 0, ue] : [-w, 0, 0], oR ? [o.hw, 0, 1 - ue] : [w, 0, 1], oR ? [o.hw, -.12, 1 - ue] : [w + sk, sd, jeep ? 1.09 : 1]]; L.forEach(([l, h, u], j) => { const m = (k * 4 + j) * 3, e = l + off; pos[m] = o.x + o.dy * e; pos[m + 1] = o.z + h; pos[m + 2] = -(o.y - o.dx * e); nn[m + 1] = 1; uv[(k * 4 + j) * 2] = flip ? 1 - u : u; uv[(k * 4 + j) * 2 + 1] = o.s * 10 / 18; }); if (k) for (let j = 0; j < 3; j++) { const p = k * 4 + j; id.push(p - 4, p - 3, p + 1, p - 4, p + 1, p); } }
      const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(pos, 3)); h.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); h.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); h.setIndex(id); const m = new THREE.Mesh(h, this.rMat[type === T_JEEP ? 9 : type]); m.receiveShadow = true; G.add(m);
    };
    for (let a = 0; a < P.length - 1;) { let b = a + 1; if (jeep && P[a].f & F_BRIDGE) { a = b; continue; } while (b < P.length - 1 && P[b].t === P[a].t && !(jeep && P[b].f & F_BRIDGE)) b++; strip(a, b, P[a].t, 0); if (P[a].f & 1) strip(a, b, 0, OPP, true); a = b; }
    const seg = (a, b, l, y, hy, hw, col) => { const x0 = a.x + a.dy * l, y0 = a.y - a.dx * l, x1 = b.x + b.dy * l, y1 = b.y - b.dx * l, L = Math.hypot(x1 - x0, y1 - y0) || .01; bx.add((x0 + x1) / 2, (a.z + b.z) / 2 + y, -(y0 + y1) / 2, L / 2 + .02, hy, hw, (x1 - x0) / L, -(y1 - y0) / L, col, (b.z - a.z) / L); };
    const post = (o, l, y, hy, hl, col) => bx.add(o.x + o.dy * l, o.z + y, -(o.y - o.dx * l), hl, hy, hl, o.dx, -o.dy, col);
    const rl = new Rails(), bars = [-1, 1].map(s => P.map(o => o.f & 7 ? 1 : g.bar(Math.round(o.s), s)));
    this.barriers(P, bars, rl, bx, post);
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], b = P[k + 1], mw = a.f & 1, br = a.f & F_BRIDGE, tu = a.f & F_TUNNEL, L = -(a.hw + 1.1), R = (mw ? OPP : 0) + a.hw + 1.1, whole = k % 2 === 0;
      if (tu) continue;
      if (br && jeep) { // logs laid across two long beams, with thin rails
        for (const e of [-1.35, 1.35]) seg(a, b, e, -.42, .2, .2, '#4a3524'); for (let j = 0; j < 14; j++) { const o = g.at(a.s + (j + .5) / 28), r = hash(a.i * 31 + j + k % 2 * 14, 5), wd = o.hw + .35 + r * .5; bx.add(o.x - X, o.z - .09 + r * .03, -(o.y - Y), .165, .1, wd, o.dx, -o.dy, ['#6f5236', '#7d5f40', '#5f452d', '#8a6b49'][r * 4 | 0], o.g); }
        for (const s of [-1, 1]) { const e = s * (a.hw + .75); seg(a, b, e, .82, .05, .05, '#7a5c3e'); seg(a, b, e, .42, .04, .04, '#6b4f34'); post(a, e, .35, .62, .07, '#5a422b'); } if (whole) for (const e of [-1.3, 1.3]) { const gd = g.height(a.x + X + a.dy * e, a.y + Y - a.dx * e), h = a.z - gd; if (h > 2) post(a, e, -.5 - h / 2, h / 2, .16, '#4f3a27'); }
        continue;
      }
      if (br) {
        for (const [l, r] of mw ? [[L, a.hw + 1.1], [OPP - a.hw - 1.1, R]] : [[L, R]]) { seg(a, b, (l + r) / 2, -.75, .6, (r - l) / 2 + .3, '#a39c90'); for (const e of [l, r]) { seg(a, b, e, .95, .07, .07, '#d8d5cc'); seg(a, b, e, .5, .06, .05, '#d8d5cc'); post(a, e, .5, .5, .1, '#e6e2d6'); }
          if (a.i % 3 === 0 && whole) { const gd = g.height(a.x + X + a.dy * (l + r) / 2, a.y + Y - a.dx * (l + r) / 2), h = a.z - gd; if (h > 2) bx.add(a.x + a.dy * (l + r) / 2, a.z - 1.3 - (h + 3) / 2, -(a.y - a.dx * (l + r) / 2), .8, (h + 3) / 2, (r - l) / 2 * .6, a.dx, -a.dy, '#958e82'); } }
        continue;
      }
      if (mw && whole && a.i % 4 === 0 && g.stops.some(t => t.rest && Math.abs(a.i - t.i) < 24)) { const mx = a.x + a.dy * OPP / 2, my = a.y - a.dx * OPP / 2; bx.add(mx, a.z + 5.5, -my, .1, 6, .1, 1, 0, '#a7adb0'); for (const s of [-1, 1]) { bx.add(mx + a.dy * s * 1.5, a.z + 11.5, -(my - a.dx * s * 1.5), .06, .06, 1.5, a.dx, -a.dy, '#a7adb0'); lampsAt.push([mx + a.dy * s * 3, a.z + 11.38, -(my - a.dx * s * 3)]); } }
      if (mw) { for (const e of [L - .3, a.hw + .9, OPP - a.hw - .9, R + .3]) { if ((e < 0 || e > OPP) && (open(a, e) || open(b, e)) || e < 0 && (g.yard(a.s, e) < 1.5 || g.yard(b.s, e) < 1.5)) continue; { const A = this.off(a, e), B = this.off(b, e), sd = e < 0 || e > OPP - a.hw - 1.2 && e < OPP ? 1 : -1; rl.beam(A, B, sd, 1, 1); if (whole) { post(a, e - sd * .12, .28, .46, .05, '#8d9396'); if (a.i % 3 === 0) post(a, e + sd * .1, .62, .045, .02, e > OPP / 2 ? '#e03020' : '#f4b41c'); } } } if (whole) bush.push([a.x + a.dy * OPP / 2, a.z - .4, -(a.y - a.dx * OPP / 2), a.i]); continue; }
      if (whole) for (const s of [-1, 1]) { const l = s * (a.hw + 1), e = s * (a.hw + 11), fall = open(a, l) || open(a, l * 1.8) ? 0 : a.z - g.height(a.x + X + a.dy * e, a.y + Y - a.dx * e); a[s] = fall;
        if (bars[s > 0 ? 1 : 0][k] < 2 && fall < -3 && (a.t === T_KKH || a.t === T_GRAVEL || a.t === T_NEW || jeep && a.i - g.J0 > 14) && hash(a.i, 9) > (jeep ? .35 : .55)) { const r = jeep ? hash(a.i, 31) * .28 + .14 : hash(a.i, 31) * .9 + .35, u = jeep ? l + s * .1 : l * 1.05 + s * .8; stones.push([a.x + a.dy * u, a.z - .15, -(a.y - a.dx * u), r, a.i]); } }
      // fallen rocks on the edge of the old highway
      if (whole && (a.t === T_KKH || a.t === T_GRAVEL) && hash(a.i, 201) < .012) { const s = (a[1] || 0) < (a[-1] || 0) ? 1 : -1; for (let j = 0; j < 4; j++) { const r = .4 + hash(a.i, 60 + j) * .5, l = s * (a.hw * (.62 + hash(a.i, 70 + j) * .5)), o = g.at(a.s + hash(a.i, 80 + j) * .8), px = o.x + o.dy * l, py = o.y - o.dx * l; stones.push([px - X, o.z - .1, -(py - Y), r, a.i + j]); G.rocks.push({ x: px, y: py, r, i: o.i, l }); } }
      // power poles in the settled valleys
      if (g.sp[a.i] && whole) continue; const hid = this.sgi.has(a.i);
      if (jeep) continue; if (!hid && whole && a.i % 5 === 0 && a.s / 100 < 146 || (!hid && whole && a.i % 5 === 0 && a.s / 100 > 485)) { const l = -(a.hw + 3.4), h = g.height(a.x + X + a.dy * l, a.y + Y - a.dx * l); if (Math.abs(h - a.z) < 3 && !(g.near2(a.x + X + a.dy * l, a.y + Y - a.dx * l) && g.ed < 2)) { const p = { ...a, z: h }; bx.add(p.x + p.dy * l, h + 4, -(p.y - p.dx * l), .13, 4.4, .13, 1, 0, '#8f8a80'); bx.add(p.x + p.dy * l, h + 7.8, -(p.y - p.dx * l), .07, .07, 1.1, p.dx, -p.dy, '#5f5a50'); } }
    }
    if (bush.length) { const im = new THREE.InstancedMesh(this.PL.bush, this.PL.mat, bush.length), m = new THREE.Matrix4(); bush.forEach((b, k) => { const r = 1.1 + hash(b[3], 4) * .7; m.makeRotationY(b[3]).scale(box3.set(r, r * 1.5, r)).setPosition(b[0], b[1], b[2]); im.setMatrixAt(k, m); }); im.castShadow = true; G.add(im); }
    if (lampsAt.length) { this.lampM ||= new THREE.MeshBasicMaterial({ color: '#fff' }); const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .12, .5), this.lampM, lampsAt.length), m = new THREE.Matrix4(); lampsAt.forEach((b, k) => im.setMatrixAt(k, m.setPosition(b[0], b[1], b[2]))); G.add(im); }
    if (stones.length) { const im = new THREE.InstancedMesh(this.PL.rock, this.kMat, stones.length), m = new THREE.Matrix4(); stones.forEach((b, k) => { m.makeRotationY(b[4]).scale(box3.setScalar(b[3])).setPosition(b[0], b[1], b[2]); im.setMatrixAt(k, m); }); im.castShadow = im.receiveShadow = true; G.add(im); }
    if (rl.w.p.length) { const m = new THREE.Mesh(rl.w.geo(), this.gMat); m.castShadow = m.receiveShadow = true; G.add(m); } if (rl.c.p.length) { const m = new THREE.Mesh(rl.c.geo(), this.cMat); m.castShadow = m.receiveShadow = true; G.add(m); }
    this.tunnel(G, P, i0, X, Y);
    for (const s of this.signs) if (s.i >= i0 && s.i < i1) this.sign(G, bx, s, X, Y);
    const m = new THREE.Mesh(bx.geo(), this.pMat); m.castShadow = m.receiveShadow = true; G.add(m); return this.place(G, X, Y);
  }
  off(o, l) { return [o.x + o.dy * l, o.z, -(o.y - o.dx * l)]; }
  // steel rails and painted walls beside the open road
  barriers(P, bars, rl, bx, post) {
    [-1, 1].forEach((s, q) => { const B = bars[q]; for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1]; if (B[k] < 2 || B[k + 1] < 2 || (a.f | b.f) & 7) continue; const l = s * (a.hw + 1), l2 = s * (b.hw + 1), pr = k ? B[k - 1] : this.geo.bar(Math.round(a.s - 1), s), nx = k < P.length - 2 ? B[k + 2] : this.geo.bar(Math.round(b.s + 1), s);
      if (B[k] === 2) { rl.beam(this.off(a, l), this.off(b, l2), -s, pr < 2 ? .25 : 1, nx < 2 ? .25 : 1); for (const o of [a, this.geo.at(a.s + .25)]) { const c = o === a ? a : { ...o, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }; post(c, l + s * .12, .2, .54, .05, '#7f868a'); } if (a.i % 2 === 0 && k % 2 === 0) post(a, l - s * .1, .62, .045, .02, s < 0 ? '#f4b41c' : '#e03020'); }
      else { const n = 2, red = a.s / 100 < 209.5; for (let j = 0; j < n; j++) { const t0 = j / n + .025, t1 = (j + 1) / n - .025, A = this.off(a, l), C = this.off(b, l2), m = t => [mix(A[0], C[0], t), mix(A[1], C[1], t), mix(A[2], C[2], t)], id = Math.round(a.s * 2) * 2 + j; if (hash(id, 77 + q) < .035) continue; rl.wall(m(t0), m(t1), id % 2 ? [.83, .81, .74] : red ? [.52, .1, .07] : [.075, .075, .075], .92 + hash(id, 5) * .16, (hash(id, 9) - .5) * .05); } } } });
  }
  tunnel(G, P, i0, X, Y) {
    const g = this.geo; for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], b = P[k + 1]; if (!(a.f & F_TUNNEL)) continue; const w = a.hw + 1.3, A = []; for (let j = 0; j <= 12; j++) { const t = j / 12 * Math.PI; A.push([-Math.cos(t) * w, j === 0 || j === 12 ? -.3 : 2.4 + Math.sin(t) * 4.6]); }
      a.tn = A; const pos = [], col = []; for (const off of [0, OPP]) for (let j = 0; j < 12; j++) { const p = (o, [l, h]) => [o.x + o.dy * (l + off), o.z + h, -(o.y - o.dx * (l + off))], v = [p(a, A[j]), p(b, A[j]), p(b, A[j + 1]), p(a, A[j + 1])], lamp = (j === 3 || j === 8) && a.i % 2 === 0 && k % 2 === 0, d = lamp ? [1.6, 1.35, .85] : j < 2 || j > 9 ? [.2, .185, .15] : [.13, .115, .095], br = lamp ? 1 : .75 + .5 * Math.abs(Math.sin(a.s * 1.57)); for (const q of [0, 1, 2, 0, 2, 3]) { pos.push(...v[q]); col.push(d[0] * br, d[1] * br, d[2] * br); } }
      const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); if (!this.tunMat2) { this.tunMat.side = THREE.DoubleSide; this.tunMat2 = 1; } G.add(new THREE.Mesh(h, this.tunMat));
      const start = !(g.f[a.i - 1] & F_TUNNEL) && a.s === a.i, end = !(g.f[a.i + 1] & F_TUNNEL) && a.s !== a.i;
      if (start || end) { // portal block
        const s = new THREE.Shape(), W = w + 13; s.moveTo(-W, -3); s.lineTo(-W, 10); s.lineTo(-W + 5, 13); s.lineTo(OPP + W - 5, 13); s.lineTo(OPP + W, 10); s.lineTo(OPP + W, -3); s.lineTo(-W, -3);
        for (const off of [0, OPP]) { const p = new THREE.Path(); A.forEach(([l, h], i) => i ? p.lineTo(l + off, h) : p.moveTo(l + off, -.3)); s.holes.push(p); }
        const e = new THREE.ExtrudeGeometry(s, { depth: 34, bevelEnabled: false }), o = start ? a : b, m = new THREE.Mesh(e, this.porM || (this.porM = new THREE.MeshLambertMaterial({ color: '#b9ae9b', side: THREE.DoubleSide }))); // local x = right, z = forward
        m.matrixAutoUpdate = false; const sg = start ? 1 : -1; m.matrix.set(o.dy, 0, o.dx * sg, o.x, 0, 1, 0, o.z, o.dx, 0, -o.dy * sg, -o.y, 0, 0, 0, 1); m.receiveShadow = true; G.add(m);
      }
    }
  }

  /* ---- sign boards ---- */
  planSigns() {
    const S = [], g = this.geo, at = km => Math.round(km * 100), T = TOWNS.filter(t => t[0] !== 164.3 && t[0] > 1), end = TOWNS[19];
    // the next two places and Gilgit; on the motorway too
    const next = km => { const L = T.filter(t => t[0] > km + .8).slice(0, 2); if (km < 520 && !L.includes(end)) L.push(end); return L.map(t => [t[1], Math.max(1, Math.round(t[0] - km))]); };
    const dist = new Set(); for (let km = 1.6; km < 543; km += 5) dist.add(km); for (const t of T) if (t[0] < 541) dist.add(t[0] + .7); let lk = -9; for (const km of [...dist].sort((a, b) => a - b)) { if (km - lk < 1.8) continue; lk = km; S.push({ i: at(km), k: 'dist', km }); }
    for (const t of TOWNS) if (t[0] > 1 && t[0] !== 50.3) S.push({ i: at(Math.max(.5, t[0] - .9)), k: t[0] === 164.3 ? 'info' : 'town', a: t[1], b: 'Mountain pass', c: t[0] === 164.3 ? '2,137 m' : '' });
    for (const [km, a, b, c] of [[466.6, 'Nanga Parbat', 'Mountain view', '8,126 m'], [493.1, 'Junction Point', 'Three mountain ranges meet', 'Himalaya · Karakoram · Hindukush'], [464.9, 'Tatta Pani', 'Hot springs', 'Landslide area'], [467.72, 'Fairy Meadows', 'Jeep track, 400 m ahead on the right', 'Only 4x4 vehicles can climb it'], [467.2, 'Raikot Bridge', 'Road to Fairy Meadows', 'and Nanga Parbat base camp']]) S.push({ i: at(km), k: 'info', a, b, c });
    for (const [km, t] of [[.35, 'SWAT MOTORWAY  M-16'], [81.2, 'WELCOME TO SWAT'], [207.9, 'BESHAM'], [212.5, 'KARAKORAM HIGHWAY  N-35'], [411.8, 'WELCOME TO CHILAS'], [541.6, 'WELCOME TO GILGIT']]) S.push({ i: at(km), k: 'gate', a: t, fix: 1 });
    for (const t of g.stops) for (const m of t.rest ? [5000, 2000, 700] : [2000, 500]) S.push({ i: t.i - m / 10, k: 'stop', st: t, m });
    for (let i = 60, lt = -1, li = -999; i < g.main - 60; i += 10) { const t = g.rt[i]; if (t === 5 || t === lt && i - li < 900 || i - li < 60) continue; lt = t; li = i; S.push({ i: i + 6, k: 'lim', v: [120, 80, 50, 60, 80, 30, 50][t] }); }
    for (const i of [15290, 15760, 16240, 16600, 17080, 17560]) S.push({ i, k: 'snow' });
    for (let i = 14600; i < 46900; i += 1) if (hash(i, 501) < .0035) S.push({ i, k: hash(i, 8) > .5 && i > 21000 ? 'slide' : 'bend' });
    // slide each board along until it stands clear of yards, tunnels, bridges, side roads and other boards
    const used = new Set(S.filter(q => q.fix).flatMap(q => [q.i - 1, q.i, q.i + 1])), out = S.filter(q => q.fix); for (const q of S.sort((a, b) => ['stop', 'town', 'info', 'dist', 'snow', 'lim', 'slide', 'bend'].indexOf(a.k) - ['stop', 'town', 'info', 'dist', 'snow', 'lim', 'slide', 'bend'].indexOf(b.k))) { if (q.fix) continue; for (let k = 0; k < 40; k++) { const i = q.i + k, o = g.at(i), l = o.hw + 3; if (i > g.main - 30) break; if (o.f & 6 || g.sp[i] || used.has(i) || used.has(i - 2) || used.has(i + 2) || g.near2(o.x - o.dy * l, o.y + o.dx * l, o.z) && g.ed < 3) continue; q.i = i; used.add(i); out.push(q); break; } }
    // every second distance board is a big blue one over the road, where there is room for its two posts
    let big = 0; for (const q of out.filter(q => q.k === 'dist').sort((a, b) => a.i - b.i)) { q.rows = next(q.i / 100); if (big++ % 2) continue; const o = g.at(q.i), l = o.hw + 1.4; if (o.t !== 5 && q.rows.length > 1 && Math.abs(g.height(o.x + o.dy * l, o.y - o.dx * l) - o.z) < 4) q.k = 'over'; else big--; }
    for (let i = 100; i < 54500; i += 100) if (!g.sp[i]) out.push({ i, k: 'km', km: i / 100 }); this.sgi = new Set(out.filter(q => q.k !== 'km').flatMap(q => [0, 1, 2, 3, 4, 5].map(k => q.i - k))); return out;
  }
  sign(G, bx, s, X, Y) {
    const g = this.geo, o = g.at(s.i), mw = o.f & 1; if (o.f & 6) return; let up = 0; if ('dist town stop info'.includes(s.k)) { const q = o.hw + (mw ? 5.5 : 4.4); up = Math.max(0, Math.min(2.6, g.height(o.x - o.dy * q, o.y + o.dx * q) - o.z + .1)); } const en = 'Overpass,"Readex Pro",Arial,sans-serif';
    const board = (w, h, l, y, c, two) => { const t = tex(c, false), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .22, transparent: true, alphaTest: .4, side: two ? THREE.DoubleSide : THREE.FrontSide })); m.userData.tex = t; y += up; if (!two && w > 1.2) bx.add(o.x - X + o.dy * l + o.dx * .05, o.z + y, -(o.y - Y - o.dx * l + o.dy * .05), .02, h / 2 - .03, w / 2 - .03, o.dx, -o.dy, '#878d91'); m.position.set(o.x - X + o.dy * l, o.z + y, -(o.y - Y - o.dx * l)); m.rotation.y = Math.atan2(-o.dx, o.dy); m.castShadow = true; G.add(m); };
    const pole = (l, h, r = .08, c = '#9aa0a3') => bx.add(o.x - X + o.dy * l + o.dx * (.09 + r), o.z + (h + up) / 2 - .5, -(o.y - Y - o.dx * l + o.dy * (.09 + r)), r, (h + up) / 2 + .5, r, o.dx, -o.dy, c);
    const grn = (c, w, h, col = '#046a38') => { c.fillStyle = col; c.beginPath(); c.roundRect(2, 2, w - 4, h - 4, 20); c.fill(); c.strokeStyle = '#f4f6f4'; c.lineWidth = 7; c.beginPath(); c.roundRect(11, 11, w - 22, h - 22, 14); c.stroke(); for (let k = 0; k < 14; k++) { const u = hash(s.i, k) * w; c.fillStyle = `rgba(20,22,18,${.02 + hash(s.i, k + 40) * .05})`; c.fillRect(u, 0, 4 + hash(k, s.i) * 26, h); } c.fillStyle = '#f7f9f7'; c.textBaseline = 'middle'; };
    // road number plate: white shield with a green head, as on the national highways
    const km0 = s.i / 100, rn = km0 < 81 ? 'M-16' : km0 < 145.6 ? 'N-95' : km0 < 209.5 ? 'N-90' : 'N-35', shield = (c, x, y, r) => { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(-r, -r * .8); c.quadraticCurveTo(0, -r * 1.12, r, -r * .8); c.quadraticCurveTo(r * 1.08, r * .5, 0, r * 1.1); c.quadraticCurveTo(-r * 1.08, r * .5, -r, -r * .8); c.fillStyle = '#fff'; c.fill(); c.lineWidth = r * .09; c.strokeStyle = '#111'; c.stroke(); c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${r * .72}px ${en}`; c.fillText(rn, 0, r * .04); c.restore(); };
    const L = -(o.hw + (mw ? 3.4 : 2.7));
    if (s.k === 'dist') { // places with the kilometres to go
      const n = s.rows.length, k = mw ? 1.55 : 1.05, H = 118 * n + 116; board(3.3 * k, 3.3 * k * H / 720, L - 1.3 * k, (mw ? 1.35 : 1.25) + 1.65 * k * H / 720, canvas(720, H, (c, w, h) => { grn(c, w, h); shield(c, 88, 66, 42); c.fillStyle = '#f7f9f7'; c.textAlign = 'left'; c.font = `700 44px ${en}`; c.fillText(mw ? 'Swat Motorway' : { 'N-95': 'Swat Highway', 'N-90': 'Shangla Road', 'N-35': 'Karakoram Highway' }[rn], 152, 72, 420); c.textAlign = 'right'; c.font = `700 40px ${en}`; c.fillText('km', w - 42, 74); c.fillRect(26, 116, w - 52, 5); s.rows.forEach((r, i) => { const y = 178 + i * 114; c.textAlign = 'left'; c.font = `700 80px ${en}`; c.fillText(r[0], 40, y + 6, 470); c.textAlign = 'right'; c.font = `700 88px ${en}`; c.fillText(r[1], w - 42, y + 6); }); })); for (const e of [-2.5, -.1]) pole(L + e * k, 1.5 * k + .8, mw ? .1 : .07);
    }
    if (s.k === 'over') { // blue board across the road on bent sea-green pipes: Urdu, English, kilometres and an arrow for every place
      const n = s.rows.length, half = o.hw + 1.5, yb = 7, bh = 2.5, bw = Math.min(half * 2 - 2.6, n > 2 ? 10.4 : 7.4), P = '#6fb7ae', q = new Mold(), R = .17, pipe = (g, x, y) => q.add(g, P, x, y, 0);
      for (const e of [-1, 1]) { const x = e * half, gy = Math.min(0, g.height(o.x + o.dy * x, o.y - o.dx * x) - o.z) - .6, top = yb - .9; pipe(new THREE.CylinderGeometry(R, R, top - gy, 14), x, (top + gy) / 2); pipe(new THREE.TorusGeometry(.9, R, 10, 12, Math.PI / 2).rotateY(e > 0 ? 0 : Math.PI), x - e * .9, top); const a = bw / 2 - .1, b = half - .9; pipe(new THREE.CylinderGeometry(R, R, b - a, 14).rotateZ(Math.PI / 2), e * (a + b) / 2, yb); for (const y of [top, 1.1]) q.add(new THREE.CylinderGeometry(R + .035, R + .035, .13, 14), '#4d8f88', x, y, 0); q.add(new THREE.CylinderGeometry(.34, .34, .3, 14), '#b9b5ab', x, Math.max(gy + .5, .02), 0); }
      q.box(bw + .16, bh + .16, .12, '#dfe5ea', 0, yb, -.02); const G2 = new THREE.Group(), pm = q.mesh(this.gMat), t = tex(canvas(1536, Math.round(1536 * bh / bw), (c, w, h) => {
        const k = h / 370; c.fillStyle = '#0a2f9e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#eef2f7'; c.lineWidth = 9 * k; c.strokeRect(9 * k, 9 * k, w - 18 * k, h - 18 * k); for (let j = 0; j < 12; j++) { c.fillStyle = `rgba(6,16,50,${.03 + hash(s.i, j) * .07})`; c.fillRect(hash(j, s.i) * w, 0, 8 + hash(s.i, j + 9) * 40, h); }
        for (const [x, a, b, d] of [[58, '#e98a1d', '#7a3a08', rn], [-58, '#8e1a3c', '#fff', 'NHA']]) { c.save(); c.translate((x < 0 ? w : 0) + x * k, 58 * k); c.beginPath(); c.arc(0, 0, 36 * k, 0, 7); c.fillStyle = a; c.fill(); c.lineWidth = 4 * k; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = b; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${25 * k}px ${en}`; c.fillText(d, 0, 2 * k); c.restore(); }
        c.fillStyle = '#fff'; c.textAlign = 'center'; const W = (w - 190 * k) / n; s.rows.forEach((r, j) => { const x = 95 * k + W * (j + .5); c.direction = 'rtl'; c.textBaseline = 'alphabetic'; c.font = `700 ${62 * k}px "Nastaliq",serif`; c.fillText(URDU[r[0]] || '', x, 112 * k, W - 16 * k); c.direction = 'ltr'; c.textBaseline = 'middle'; c.font = `700 ${66 * k}px ${en}`; c.fillText(r[0], x, 188 * k, W - 16 * k); c.font = `700 ${56 * k}px ${en}`; c.fillText(r[1] + ' km', x, 252 * k); const y = 288 * k, a = 17 * k; c.beginPath(); c.moveTo(x - a * .55, y); c.lineTo(x + a * .55, y); c.lineTo(x + a * .55, y + a * 1.3); c.lineTo(x + a * 1.7, y + a * 1.3); c.lineTo(x, y + a * 3.2); c.lineTo(x - a * 1.7, y + a * 1.3); c.lineTo(x - a * .55, y + a * 1.3); c.fill(); });
      }), false), f = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .25 })); f.userData.tex = t; f.position.set(0, yb, .05); pm.castShadow = true; G2.add(pm, f); G2.position.set(o.x - X, o.z, -(o.y - Y)); G2.rotation.y = Math.atan2(-o.dx, o.dy); G.add(G2);
    }
    if (s.k === 'stop' && s.st.rest) { // rest area ahead: what you will find there
      board(4.6, 3.1, L - 2, 3.1, canvas(920, 620, (c, w, h) => { grn(c, w, h, '#0b4ea2'); c.textAlign = 'center'; c.font = `700 112px ${en}`; c.fillText('REST AREA', w / 2, 100, w - 80); c.font = `700 62px ${en}`; c.fillText(s.st.rest.replace(' Rest Area', ''), w / 2, 186, w - 80); ['P', 'pump', 'food', 'mosque'].forEach((k, j) => { const x = 66 + j * 204, y = 246; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y, 176, 176, 18); c.fill(); c.save(); c.translate(x + 88, y + 88); c.fillStyle = c.strokeStyle = '#0b4ea2'; c.lineWidth = 12; c.lineCap = 'round'; if (k === 'P') { c.font = `700 150px ${en}`; c.fillText('P', 0, 10); } if (k === 'pump') { c.fillRect(-46, -56, 60, 108); c.fillRect(-56, 48, 80, 12); c.fillStyle = '#fff'; c.fillRect(-36, -44, 40, 30); c.beginPath(); c.moveTo(16, -10); c.lineTo(30, -10); c.lineTo(30, 32); c.quadraticCurveTo(40, 46, 50, 32); c.lineTo(50, -24); c.lineTo(32, -46); c.stroke(); } if (k === 'food') { for (const q of [-44, -28, -12]) { c.beginPath(); c.moveTo(q, -58); c.lineTo(q, -26); c.stroke(); } c.beginPath(); c.moveTo(-44, -22); c.lineTo(-12, -22); c.moveTo(-28, -20); c.lineTo(-28, 58); c.moveTo(34, 58); c.lineTo(34, -56); c.quadraticCurveTo(10, -30, 16, 4); c.lineTo(34, 4); c.stroke(); } if (k === 'mosque') { c.beginPath(); c.arc(0, 0, 34, Math.PI, 0); c.fill(); c.fillRect(-34, 0, 68, 56); c.fillRect(-60, -34, 12, 90); c.fillRect(48, -34, 12, 90); c.fillRect(-3, -56, 6, 26); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 32, 12, Math.PI, 0); c.rect(-12, 32, 24, 26); c.fill(); } c.restore(); }); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 96px ${en}`; c.fillText(s.m >= 1000 ? s.m / 1000 + ' km' : s.m + ' m, keep left', w / 2, 522, w - 80); })); pole(L - 3.8, 4.2, .1); pole(L - .2, 4.2, .1); return;
    }
    if (s.k === 'town') { board(3.1, 1.5, L - 1.25, 2.35, canvas(620, 300, (c, w, h) => { grn(c, w, h); c.textAlign = 'center'; c.font = `700 52px ${en}`; c.fillText('Welcome to', w / 2, 76); c.font = `700 124px ${en}`; c.fillText(s.a, w / 2, 192, w - 60); })); pole(L - 2.4, 2.5); pole(L - .1, 2.5); }
    if (s.k === 'stop') { // blue service board: pump or cup, name, how far
      const P = s.st.k === 1; board(3.1, 1.75, L - 1.25, 2.3, canvas(620, 350, (c, w, h) => { grn(c, w, h, '#0b4ea2'); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(34, 40, 168, 182, 14); c.fill(); c.fillStyle = c.strokeStyle = '#111'; c.lineJoin = c.lineCap = 'round'; if (P) { c.fillRect(68, 66, 66, 126); c.fillRect(58, 188, 86, 12); c.fillStyle = '#fff'; c.fillRect(80, 80, 42, 34); c.lineWidth = 10; c.beginPath(); c.moveTo(136, 118); c.lineTo(150, 118); c.lineTo(150, 170); c.quadraticCurveTo(160, 184, 170, 170); c.lineTo(170, 104); c.lineTo(152, 80); c.stroke(); } else if (s.st.k === 3) { c.fillRect(56, 92, 12, 96); c.fillRect(56, 150, 124, 16); c.fillRect(168, 150, 12, 38); c.beginPath(); c.roundRect(98, 116, 82, 36, 12); c.fill(); c.beginPath(); c.arc(83, 132, 13, 0, 7); c.fill(); } else { c.beginPath(); c.moveTo(66, 118); c.lineTo(144, 118); c.quadraticCurveTo(142, 178, 122, 180); c.lineTo(88, 180); c.quadraticCurveTo(68, 178, 66, 118); c.fill(); c.fillRect(56, 190, 98, 9); c.lineWidth = 10; c.beginPath(); c.arc(148, 138, 17, -1.4, 1.5); c.stroke(); c.lineWidth = 7; for (const q of [86, 106, 126]) { c.beginPath(); c.moveTo(q, 106); c.quadraticCurveTo(q + 9, 94, q, 84); c.quadraticCurveTo(q - 9, 74, q, 62); c.stroke(); } }
        c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = `700 74px ${en}`; c.fillText(P ? 'Petrol' : s.st.k === 3 ? 'Hotel' : 'Chai', 232, 88, w - 262); c.fillText(P ? 'pump' : s.st.k === 3 ? 'rooms' : 'dhaba', 232, 166, w - 262); c.textAlign = 'center'; c.font = `700 72px ${en}`; c.fillText(s.m >= 1000 ? s.m / 1000 + ' km  ahead' : s.m + ' m  on left', w / 2, 286, w - 50); })); pole(L - 2.4, 2.4); pole(L - .1, 2.4); }
    if (s.k === 'snow') { // winter warning: a snowflake and what to do
      board(2.7, 1.55, L - 1.05, 2.2, canvas(620, 356, (c, w, h) => { grn(c, w, h, '#f3b61f'); c.strokeStyle = c.fillStyle = '#111'; c.lineWidth = 7; c.beginPath(); c.roundRect(11, 11, w - 22, h - 22, 14); c.stroke(); c.save(); c.translate(116, 142); c.lineCap = 'round'; c.lineWidth = 10; for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -76); c.moveTo(-20, -66); c.lineTo(0, -46); c.lineTo(20, -66); c.stroke(); } c.restore(); c.textAlign = 'left'; c.font = `700 78px ${en}`; c.fillText('Snow', 222, 102, w - 250); c.fillText('area', 222, 184, w - 250); c.textAlign = 'center'; c.font = `700 56px ${en}`; c.fillText('Slippery road, go slow', w / 2, 290, w - 50); })); pole(L - 2.1, 2.3); pole(L - .1, 2.3); }
    if (s.k === 'lim') { board(.95, .95, L + .3, 2.3, canvas(256, 256, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.strokeStyle = '#c8102e'; c.lineWidth = 30; c.beginPath(); c.arc(128, 128, 108, 0, 7); c.stroke(); c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${s.v > 99 ? 100 : 124}px ${en}`; c.fillText(s.v, 128, 138); })); pole(L + .3, 2.5, .05); }
    if (s.k === 'km') { // a stone every kilometre with the distance to Gilgit; a green plate on the motorway
      const left = Math.round(545 - s.km), l = mw ? L + .6 : -(o.hw + (g.bar(s.i, -1) > 1 ? .5 : 1.75));
      if (mw) { board(.82, .82, l, 1.55, canvas(200, 200, (c, w, h) => { grn(c, w, h); c.textAlign = 'center'; c.font = `700 52px ${en}`; c.fillText('KM', w / 2, 58); c.font = `700 92px ${en}`; c.fillText(s.km, w / 2, 134, w - 36); })); pole(l, 1.7, .045); }
      else { bx.add(o.x - X + o.dy * l, o.z + .4, -(o.y - Y - o.dx * l), .11, .62, .3, o.dx, -o.dy, '#eeeade'); board(.6, 1.02, l, .52, canvas(192, 326, (c, w, h) => { c.fillStyle = '#f3f0e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2c21b'; c.fillRect(0, 0, w, 92); c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 64px ${en}`; c.fillText(rn, w / 2, 52, w - 16); c.font = `700 46px ${en}`; c.fillText('GILGIT', w / 2, 146, w - 16); c.font = `700 100px ${en}`; c.fillText(left, w / 2, 226, w - 14); c.font = `700 40px ${en}`; c.fillText('km', w / 2, 294); })); G.children[G.children.length - 1].position.x -= o.dx * .13; G.children[G.children.length - 1].position.z += o.dy * .13; } }
    if (s.k === 'info') { board(4, 1.9, L - 1.7, 2.7, canvas(720, 342, (c, w, h) => { grn(c, w, h, '#7a3d16'); c.textAlign = 'center'; c.font = `700 84px ${en}`; c.fillText(s.a, w / 2, 86, w - 60); c.font = `600 48px ${en}`; c.fillText(s.b, w / 2, 192, w - 60); c.font = `600 40px ${en}`; c.fillText(s.c, w / 2, 282, w - 60); })); pole(L - 3.2, 2.2, .1, '#6b5136'); pole(L - .2, 2.2, .1, '#6b5136'); }
    if (s.k === 'gate') { const w = mw ? OPP + o.hw * 2 + 6 : o.hw * 2 + 5, c0 = mw ? OPP / 2 : 0; for (const e of [c0 - w / 2, c0 + w / 2]) { bx.add(o.x - X + o.dy * e, o.z + 3.2, -(o.y - Y - o.dx * e), .8, 4.4, .8, o.dx, -o.dy, '#e9e2cf'); bx.add(o.x - X + o.dy * e, o.z + 7.9, -(o.y - Y - o.dx * e), 1, .3, 1, o.dx, -o.dy, '#0c7f86'); } bx.add(o.x - X + o.dy * c0, o.z + 6.7, -(o.y - Y - o.dx * c0), .5, .95, w / 2, o.dx, -o.dy, '#c2183a'); o.x -= o.dx * .56; o.y -= o.dy * .56; board(Math.min(w - 2, 13), 1.7, c0, 6.7, canvas(1024, 134 * (mw ? 1 : 1.3) | 0, (c, W, H) => { c.fillStyle = '#c2183a'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `700 ${H * .6}px ${en}`; c.fillText(s.a, W / 2, H / 2 + 5, W - 60); })); }
    if (s.k === 'bend' || s.k === 'slide') { board(1.05, 1.05, L, 2.1, canvas(256, 256, c => { c.translate(128, 160); c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -140); c.lineTo(112, 72); c.lineTo(-112, 72); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#c8102e'; c.lineWidth = 26; c.stroke(); c.scale(.72, .72); c.translate(0, 8); c.strokeStyle = '#111'; c.lineWidth = 16; c.lineJoin = 'round'; c.beginPath(); if (s.k === 'bend') { c.moveTo(-10, 62); c.lineTo(-10, 20); c.lineTo(26, -8); c.lineTo(-10, -58); } else { c.moveTo(-54, -50); c.lineTo(-30, -14); c.lineTo(-24, 50); } c.stroke(); c.fillStyle = '#111'; if (s.k === 'slide') for (const [x, y, r] of [[2, -20, 13], [24, 14, 15], [44, 46, 11], [6, 44, 10]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } })); pole(L, 2); }
  }
  peaks() { const g = this.geo, k = 111320 * Math.cos(35.1 * Math.PI / 180); return PEAKS.map(([n, h, lo, la]) => ({ n, h, x: (lo - 73.3) * k, y: (la - 35.1) * 110950 })); }
}
