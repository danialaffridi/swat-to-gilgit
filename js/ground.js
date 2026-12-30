// Photo surfaces (Poly Haven, CC0) for the ground, rocks, roads and walls, and the flowing river.
// All pictures sit in one texture array: 0 dirt, 1 grass, 2 rock, 3 snow, 4 pebbles, 5 asphalt, 6 forest floor, 7 plaster.
import * as THREE from 'three';
const N = 8, S = 512, MEAN = [[.316, .1829, .0806], [.1589, .1182, .0452], [.2356, .1456, .0812], [.3863, .3858, .396], [.235, .197, .1556], [.243, .2266, .2144], [.1506, .1052, .0588], [.5264, .4951, .4572]];
const arr = srgb => { const t = new THREE.DataArrayTexture(new Uint8Array(S * S * 4 * N).fill(128), S, S, N); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function fill(t, src) { const i = await image(src), c = document.createElement('canvas'); c.width = S * 2; c.height = S * 4; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); for (let k = 0; k < N; k++) t.image.data.set(x.getImageData(k % 2 * S, (k >> 1) * S, S, S).data, k * S * S * 4); t.needsUpdate = true; }
export class Ground {
  constructor(fine) { this.fine = fine; this.a = { value: arr(true) }; this.n = { value: arr(false) }; const d = this.n.value.image.data; for (let i = 2; i < d.length; i += 4) d[i] = 255; this.w = { value: null }; }
  async load(wave) { await Promise.all([fill(this.a.value, 'data/tex/ground.jpg'), this.fine ? fill(this.n.value, 'data/tex/normal.jpg') : 0, image('data/tex/water.jpg').then(i => { wave.image = i; wave.needsUpdate = true; })]); }
  head(s) { s.uniforms.gA = this.a; s.uniforms.gN = this.n; return `precision highp sampler2DArray; uniform sampler2DArray gA; uniform sampler2DArray gN;
const vec3 gM[8]=vec3[8](${MEAN.map(m => `vec3(${m.map(v => v.toFixed(4))})`)});
vec3 gT(vec2 u,int l){ return texture(gA,vec3(u,float(l))).rgb/gM[l]; }
vec3 gB(vec2 u,int l){ return texture(gN,vec3(u,float(l))).xyz*2.-1.; }`; }
  // surface detail for a flat strip (roads): uv in metres
  // ln = painted lines, drawn here so that they stay sharp: e = [metres from the middle, half width, yellow?], c = the yellow middle line (broken on straights, double and unbroken in bends), old = how worn they are
  strip(m, layer, w, k = .75, ln) { const paint = !ln ? '' : `
      { float x=(vMapUv.x-.5)*${w.toFixed(1)}, y=vMapUv.y*18., fx=max(fwidth(x),.002), fy=max(fwidth(y),.002), wh=0., ye=0.; vec3 wq=gT(mU*.37+.11,5); float wr=smoothstep(.35,1.05,dot(wq,vec3(.33))+dot(d,vec3(.33))*.35-.2);
        ${(ln.e || []).map(([a, b, c]) => `${c ? 'ye' : 'wh'}=max(${c ? 'ye' : 'wh'},clamp((${b.toFixed(3)}-abs(x-(${a.toFixed(3)})))/fx+.5,0.,1.)*min(1.,${(b * 2).toFixed(3)}/fx*1.4));`).join(' ')}
        ${ln.d ? `{ float t=abs(fract(y/9.)*9.-2.); float o=mix(clamp((1.7-t)/fy+.5,0.,1.),.45,smoothstep(2.,7.,fy)); wh=max(wh,o*clamp((.075-abs(x-${ln.d.toFixed(3)}))/fx+.5,0.,1.)*min(1.,.21/fx)); }` : ''}
        ${ln.c ? `{ float t=abs(fract(y/9.)*9.-2.); float o=mix(clamp((1.8-t)/fy+.5,0.,1.),.5,smoothstep(2.,7.,fy)); float a=o*clamp((.07-abs(x))/fx+.5,0.,1.)*min(1.,.2/fx), b=clamp((.06-abs(abs(x)-.13))/fx+.5,0.,1.)*min(1.,.24/fx); ye=max(ye,mix(a,b,step(.5,vBd))); }` : ''}
        float rub=1.-${(ln.old || .2).toFixed(2)}*(1.-wr); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.74,.71)*(.8+.2*d.g),wh*rub*.95); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.43,.03)*(.8+.2*d.g),ye*rub*.95); }`;
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG; attribute float bd; varying float vBd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position.xz/3.; vBd=bd;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG; varying float vBd;\n' + this.head(s)).replace('#include <map_fragment>', `#include <map_fragment>
      vec2 mU=vec2(vMapUv.x*${w.toFixed(1)},vMapUv.y*18.)/3.; { vec3 d=gT(mU,${layer}), e=gT(mU*.31+.37,${layer}); float lum=dot(diffuseColor.rgb,vec3(.33)); float edge=max(smoothstep(${(1.25 / w).toFixed(3)},${(1.05 / w).toFixed(3)},vMapUv.x),smoothstep(${(1 - 1.25 / w).toFixed(3)},${(1 - 1.05 / w).toFixed(3)},vMapUv.x));
      vec3 g=mix(gT(vG*2.3,4),gT(vG*1.3,0),.6)*.9; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.22,.15),edge*.7); d=mix(d*mix(vec3(1.),e,.55),g,edge*${layer === 5 ? '1.' : '.4'}); diffuseColor.rgb*=mix(vec3(1.),d,${k}*(1.-.55*smoothstep(.45,.75,lum)));${layer === 5 ? `{ float bg=gT(mU*.047+.2,5).g*.5+gT(vG*.021+.6,0).g*.5, sp=gT(mU*2.7,4).g, x5=abs(vMapUv.x-.5)*2.; diffuseColor.rgb*=mix(1.,mix(.74,1.24,smoothstep(.62,1.38,bg)),1.-edge); diffuseColor.rgb*=1.+(sp-1.)*.16*(1.-edge); float du=smoothstep(.72,1.02,x5+(bg-1.)*.4)*(1.-edge); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.21,.155)*(.7+.3*d.g),du*.42); }` : ''}${paint} }`)
      .replace('#include <normal_fragment_maps>', this.fine ? `{ vec3 b=gB(mU,${layer}); vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(mU), s1=dFdy(mU); vec3 q1p=cross(q1,normal), q0p=cross(normal,q0); vec3 T=q1p*s0.x+q0p*s1.x, B=q1p*s0.y+q0p*s1.y; float dt=max(dot(T,T),dot(B,B)); if(dt>0.) normal=normalize(mat3(T,B,normal)*vec3(b.xy*.8*inversesqrt(dt),1.)); }` : ''); }; m.customProgramCacheKey = () => 'strip' + layer + w + k + this.fine + JSON.stringify(ln || 0); return m; }
  // photo detail laid over any solid from its own position (rocks, concrete, walls)
  solid(m, layer, size, k = .8) { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP3; varying vec3 vN3;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP3=position; vN3=normal;\n#ifdef USE_INSTANCING\nvP3*=length(instanceMatrix[0].xyz);\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP3; varying vec3 vN3;\n' + this.head(s)).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 w=pow(abs(normalize(vN3)),vec3(4.)); w/=w.x+w.y+w.z; vec3 p=vP3/${size.toFixed(2)}; vec3 d=gT(p.zy,${layer})*w.x+gT(p.xz,${layer})*w.y+gT(p.xy,${layer})*w.z; diffuseColor.rgb*=mix(vec3(1.),d,${k}); }`); }; m.customProgramCacheKey = () => 'solid' + layer + size + k; return m; }
}

// Buildings: photographed walls (Poly Haven, CC0) with windows, doors, shops and signs, 32 pictures in one texture array.
export class Walls {
  constructor(size) { this.s = size; const t = new THREE.DataArrayTexture(new Uint8Array(4 * 44).fill(170), 1, 1, 44); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; this.a = { value: t }; this.night = { value: 0 }; this.sky = { value: new THREE.Color('#bfd1e4') }; }
  async load() {
    const i = await image('data/tex/build.webp'), S = this.s, c = document.createElement('canvas'); c.width = S * 4; c.height = S; const x = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(S * S * 4 * 44), o = i.width / 4;
    for (let r = 0; r < 11; r++) { x.clearRect(0, 0, S * 4, S); x.drawImage(i, 0, r * o, o * 4, o, 0, 0, S * 4, S); for (let k = 0; k < 4; k++) d.set(x.getImageData(k * S, 0, S, S).data, (r * 4 + k) * S * S * 4); }
    const t = new THREE.DataArrayTexture(d, S, S, 44); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; this.a.value.dispose(); this.a.value = t;
  }
  mat(noise) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = s => {
      s.uniforms.bA = this.a; s.uniforms.nT = noise; s.uniforms.ng = this.night; s.uniforms.sk = this.sky;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 wq; attribute vec4 wk; varying vec2 vB; varying vec2 vQ; varying vec4 vK; varying vec3 vWp, vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=uv; vQ=wq; vK=wk; vWp=(modelMatrix*vec4(position,1.)).xyz; vWn=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        precision highp sampler2DArray; uniform sampler2DArray bA; uniform sampler2D nT; uniform float ng; uniform vec3 sk; varying vec2 vB; varying vec2 vQ; varying vec4 vK; varying vec3 vWp, vWn; float gls, lit, dG; vec2 dH; vec3 lamp;
        float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        // looking into a shop: where the line of sight meets the back wall, the shelves at the sides, the floor or the ceiling of a room behind the front
        vec3 room(vec2 u, float l, vec3 d, vec2 gx, vec2 gy, float h, out float dp){ const float W=3.2,H=2.5; float D=l>25.5?1.1:1.7; d=vec3(d.x<0.?min(d.x,-1e-4):max(d.x,1e-4),d.y<0.?min(d.y,-1e-4):max(d.y,1e-4),max(d.z,1e-4)); vec3 p=vec3((u.x-.5)*W,u.y*H,0.); vec3 s=vec3(((d.x>0.?W*.5:-W*.5)-p.x)/d.x,((d.y>0.?H:0.)-p.y)/d.y,D/d.z); float t=min(s.x,min(s.y,s.z)); vec3 q=p+d*t; dp=q.z/D; vec3 c;
          if(t==s.z){ c=textureGrad(bA,vec3(q.x/W+.5,1.-q.y/H,l),gx,gy).rgb*.92; } else if(t==s.x){ c=l<24.5?textureGrad(bA,vec3(.08+.84*dp,1.-q.y/H,l),gx,gy).rgb*.62:textureGrad(bA,vec3(q.z*.4,q.y*.35,31.),gx,gy).rgb*(l>24.5?vec3(.5,.56,.5):vec3(.55)); c*=.75+.25*dp; }
          else if(d.y<0.) c=textureGrad(bA,vec3(q.xz*.5,6.),gx,gy).rgb*mix(.75,.42,dp); else { float tb=(1.-smoothstep(.05,.09,abs(q.z-D*.55)))*(1.-smoothstep(.96,1.,abs(q.x)/.62)); c=vec3(.42,.41,.38)*(1.-.3*dp)+tb*vec3(1.1,1.12,1.05); }
          vec2 e=vec2(min(u.x,1.-u.x)*W,(1.-u.y)*H); c*=mix(1.,.7,dp*.6)*(.62+.38*smoothstep(0.,.5,q.y)); return c; }`)
        .replace('#include <color_fragment>', `
        { float l=floor(vColor.a*255.+.5); vec3 tint=vColor.rgb; gls=0.; lit=0.; dG=0.; dH=vec2(0.); lamp=vec3(1.,.62,.26); float far0=length(vViewPosition); vec3 Vd=normalize(vWp-cameraPosition), Nw=normalize(vWn+vec3(0.,0.,1e-5)), Uw=normalize(vec3(-Nw.z,0.,Nw.x)+vec3(1e-4,0.,0.)); if(dot(dFdx(vB),vec2(1.,0.))*dot(dFdx(vWp),Uw)+dot(dFdy(vB),vec2(1.,0.))*dot(dFdy(vWp),Uw)<0.) Uw=-Uw; vec3 Dt=vec3(dot(Vd,Uw),Vd.y,-dot(Vd,Nw)); vec2 bx=dFdx(vB), by=dFdy(vB); vec4 t=texture(bA,vec3(vB.x,1.-vB.y,l)); bool wall=l<9.5||l>29.5&&l<31.5||l>41.5;
          vec2 gx=dFdx(vQ), gy=dFdy(vQ);
          if(wall){ vec3 e=texture(bA,vec3(vB.yx*.23+.31,l)).rgb; t.rgb*=mix(1.,clamp(dot(e,vec3(.33))/max(.08,dot(textureLod(bA,vec3(.5,.5,l),9.).rgb,vec3(.33))),.5,1.5),.35);
            float st=texture2D(nT,vec2(vB.x*.55,vB.y*.035)).r, bl=texture2D(nT,vB*.13).r; t.rgb*=(.72+st*.38+bl*.2); if(vB.y<30.) t.rgb*=mix(vec3(.62,.57,.5),vec3(1.),smoothstep(-.02,.42,vB.y+(bl-.5)*.3)); }
          if(vK.x<.5&&vK.w>.5){ lit=0.; gls=0.; dG=vK.w/255.; }
          if(vK.x>.5){ vec2 c=floor(vQ), f=fract(vQ); float h=hs(mod(c,vec2(4096.))); bool dr=vK.w>.5&&abs(mod(c.x,64.)-floor(vK.w-.5))<.5&&c.y<.5; vec2 sz=dr?vec2(vK.y/255.*.8,.69):vK.yz/255.; float si=dr?0.:.31; vec2 q=vec2((f.x-.5)/sz.x+.5,(f.y-si)/sz.y);
            if(dr||h>.09){ if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ float wl=dr?16.+step(.5,fract(h*7.)):(h>.86?13.:floor(vK.x+.5)); t=textureGrad(bA,vec3(q.x,1.-q.y,wl),gx/sz,gy/sz); tint=vec3(1.); gls=clamp((1.-t.a)*2.3,0.,1.); lit=step(.45,fract(h*13.7)); dH=vec2(0.);
              if(gls>.02&&!dr){ float h2=fract(h*91.7), h3=fract(h*37.3); vec2 z=q+Dt.xy/max(.25,Dt.z)*vec2(.11,-.0)/vec2(sz.x*3.4,1.); float op=h2<.25?0.:h2<.7?.14+.2*h3:.44, w=abs(z.x-.5), cu=smoothstep(op-.012,op+.012,w); float fo=.78+.22*sin(z.x*(70.+30.*h3)+sin(z.y*5.+h*20.)*.8); vec3 cc=h3<.3?vec3(.62,.55,.42):h3<.5?vec3(.45,.16,.14):h3<.7?vec3(.2,.32,.38):h3<.85?vec3(.55,.56,.54):vec3(.3,.36,.2); vec3 dk=vec3(.045,.05,.055)+.05*z.y; t.rgb=mix(t.rgb,mix(dk,cc*fo*.62,cu),gls*.86); lit*=mix(1.,fo*.6,cu)*(.5+.7*h3); lamp=mix(h2>.6?vec3(1.,.78,.5):vec3(1.,.6,.25),cc*1.5,cu*.45); } }
              else { vec2 a=abs(q-.5)-.5; float dd=max(a.x*sz.x,a.y*sz.y); t.rgb*=mix(.74,1.,smoothstep(0.,.035,dd)); if(!dr&&q.y<0.&&abs(q.x-.5)<.55) t.rgb*=1.-.22*smoothstep(-.6,0.,q.y)*texture2D(nT,vec2(vB.x*1.3,vB.y*.05)).r; } } }
          else if(!wall){ if(l>21.5&&l<26.5&&far0<130.&&(l<22.5||l>23.5)){ vec2 a=vec2(min(vB.x,1.-vB.x),min(vB.y,1.-vB.y)); float in1=smoothstep(.028,.036,min(a.x,a.y*.8+.012))*(1.-smoothstep(90.,130.,far0)); if(in1>0.){ float dp; vec2 u=(vB-vec2(.03))/.94; vec3 c=room(u,l,Dt,bx,by,0.,dp); t.rgb=mix(t.rgb,c,in1); t.a=1.; dH=vec2(0.); } }
            gls=clamp((1.-t.a)*2.3,0.,1.); if(l>18.5) lit=l<21.5?0.:l<26.5?2.:1.5; tint=vec3(1.); }
          if(far0<70.&&(wall||l>18.5&&l<21.5)){ float k=(l>41.5&&l<42.5||l>2.5&&l<9.5&&l!=6.?1.:l>1.5&&l<2.5?.8:l<1.5||l>29.5&&l<31.5||l==6.?.35:.7)*(1.-smoothstep(30.,70.,far0)); vec3 lw=vec3(.4,.4,.2); vec2 vv=vec2(vB.x,1.-vB.y), ex=vec2(bx.x,-bx.y), ey=vec2(by.x,-by.y); float m=max(length(bx),length(by)), z=max(1.,.0035/max(m,1e-6)); if(l>3.5&&l<4.5) k*=.4; vec2 e2=ex*2.2, e3=ey*2.2; float h0=dot(textureGrad(bA,vec3(vv,l),e2,e3).rgb,lw); dH=vec2(dot(textureGrad(bA,vec3(vv+ex*z,l),e2,e3).rgb,lw)-h0,dot(textureGrad(bA,vec3(vv+ey*z,l),e2,e3).rgb,lw)-h0)/z*k*.075*(gls>.02?0.:1.); }
          if(l>2.5&&l<3.5) t.rgb=mix(t.rgb,vec3(dot(t.rgb,vec3(.4,.4,.2))),.3); diffuseColor.rgb=t.rgb*tint*(wall?1.32:1.2); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(dH.x!=0.||dH.y!=0.){ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), R1=cross(sy,normal), R2=cross(normal,sx); float de=dot(sx,R1); vec3 nn=abs(de)*normal-sign(de)*(dH.x*R1+dH.y*R2); float nl=dot(nn,nn); if(nl>1e-20&&nl<1e20) normal=nn/sqrt(nl); }`)
        .replace('#include <emissivemap_fragment>', `{ vec3 vd=normalize(vViewPosition); float fr=pow(1.-abs(dot(vd,normalize(vNormal))),4.); vec3 rf=reflect(normalize(vWp-cameraPosition),normalize(vWn)); float cl=texture2D(nT,rf.xz/(abs(rf.y)+.35)*.09).r; vec3 rc=mix(vec3(.16,.15,.13),mix(sk,vec3(1.),smoothstep(.45,.7,cl)*.6),smoothstep(-.06,.1,rf.y)); totalEmissiveRadiance+=gls*rc*(1.-ng)*(.09+.75*fr); totalEmissiveRadiance+=ng*(lit>1.2?diffuseColor.rgb*vec3(1.,.86,.62)*lit*.42:gls*lit*lamp*.7+dG*diffuseColor.rgb*vec3(1.,.84,.58)*.8); }`);
    }; m.customProgramCacheKey = () => 'walls'; return m;
  }
}
