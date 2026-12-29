// What the tyres throw up: snow (powder clouds and flying lumps) and water (fine mist and drops). Works for you, the traffic and friends.
import * as THREE from 'three';
const rnd = (a = 1) => Math.random() * a, sgn = a => (Math.random() - .5) * 2 * a, cl = (v, a, b) => Math.max(a, Math.min(b, v)), MIST = 0, LUMP = 1, POWDER = 2, DROP = 3, S = 14; // x y z vx vy vz age life size0 size1 alpha rot kind ground
export class Spray {
  constructor(scene, W, q) {
    this.W = W; this.n = [380, 1000, 1700][q]; this.q = [.45, .8, 1][q]; this.d = new Float32Array(this.n * S); this.k = 0; this.on = 0; this.A = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 4), 4); this.C = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 3), 3); for (const a of [this.A, this.B, this.C]) a.setUsage(THREE.DynamicDrawUsage);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', this.A); g.setAttribute('b', this.B); g.setAttribute('c', this.C); this.g = g;
    const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'); for (let i = 0; i < 90; i++) { const a = rnd(6.283), r = Math.sqrt(rnd()) * 40, w = 6 + rnd(17) * (1 - r / 60), px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r, h = x.createRadialGradient(px, py, 0, px, py, w); h.addColorStop(0, `rgba(255,255,255,${.1 + rnd(.16)})`); h.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = h; x.fillRect(px - w, py - w, w * 2, w * 2); }
    this.u = { map: { value: new THREE.CanvasTexture(cv) }, lit: { value: new THREE.Color(1, 1, 1) } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `attribute vec4 a,b; attribute vec3 c; varying vec2 u; varying float k,o,t,h; void main(){ u=position.xy; h=1.; k=b.z; o=b.x; vec4 p=viewMatrix*vec4(a.xyz,1.); float cs=cos(b.y),sn=sin(b.y); vec2 q=vec2(u.x*cs-u.y*sn,u.x*sn+u.y*cs); t=q.y;
        if(k>2.5){ vec3 v=mat3(viewMatrix)*c; float l=length(v.xy); vec2 d=l>.01?v.xy/l:vec2(0.,1.); p.xy+=d*u.x*(a.w+l*.011)+vec2(-d.y,d.x)*u.y*a.w; } else p.xy+=q*a.w; if(k<.5||k>1.5&&k<2.5){ h=(a.y+q.y*a.w*viewMatrix[1].y-c.x)/a.w; p.z+=min(a.w*.5,-p.z*.4); } o*=smoothstep(.4,2.2,-p.z); gl_Position=projectionMatrix*p; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 lit; varying vec2 u; varying float k,o,t,h; void main(){ float r=length(u),A; vec3 C;
        if(k<.5||k>1.5&&k<2.5){ A=texture2D(map,u*.5+.5).a*smoothstep(1.,.55,r)*smoothstep(-.02,.45,h); C=k<.5?vec3(.80,.84,.88):vec3(.97,.985,1.); C*=k<.5?vec3(.88+.14*t):mix(vec3(.70,.76,.86),vec3(1.02),smoothstep(-.7,.75,t)); } else if(k<1.5){ float an=atan(u.y,u.x); A=smoothstep(1.,.35,r*(1.+.22*sin(an*3.+o*40.)+.14*sin(an*5.))); C=mix(vec3(.80,.85,.93),vec3(1.),smoothstep(-.6,.4,u.y)); } else { A=(1.-u.x*u.x)*(1.-abs(u.y))*1.3; C=vec3(.86,.91,.96); } gl_FragColor=vec4(C*lit,min(1.,A)*o); }` }));
    this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 3; scene.add(this.m);
  }
  put(x, y, z, vx, vy, vz, life, s0, s1, al, kind, gz) { const d = this.d, o = (this.k = (this.k + 1) % this.n) * S; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + 6] = 0; d[o + 7] = life; d[o + 8] = s0; d[o + 9] = s1; d[o + 10] = al; d[o + 11] = rnd(6.28); d[o + 12] = kind; d[o + 13] = gz; this.on = 2; }
  // o the car's own counters; h heading, v speed, slip sliding angle, spin 0..1 turning wheels, snow and wet 0..1, deep in a bank, w W and wb of the car, far 0 near .. 1
  car(o, dt, x, y, z, h, v, slip, spin, snow, wet, deep, W, wb, big, far = 0) {
    const s = Math.abs(v), dr = cl((Math.abs(slip) - .07) * 3.2, 0, 1.2) * Math.min(1, s / 6), c = Math.cos(h), n = Math.sin(h), vx = Math.cos(h - slip) * v, vy = Math.sin(h - slip) * v, out = slip > 0 ? 1 : -1, bk = v < -.5 ? -1 : 1, Q = this.q * (1 - far * .65) * (big ? 1.5 : 1), side = W * .43, hf = wb / 2;
    const go = (key, rate, f) => { let a = (o[key] || 0) + dt * rate; if (a > 30) a = 30; while (a > 1) { a--; f(); } o[key] = a; };
    // a wheel: mostly the back ones, all of them in a slide
    const wheel = all => { const l = Math.random() < .5 ? -side : side, u = (Math.random() < all ? hf : -hf) - .12 * bk + sgn(.12); const back = rnd(dt); return [x + c * u - n * l - vx * back, y + n * u + c * l - vy * back, Math.sign(l)]; };
    if (snow > .12 && (s > 1.2 || spin > .1)) {
      const g = Math.min(1, snow * 1.3), k = Math.min(1, s / 22), pw = 1 + dr * 1.7 + deep * 1.1;
      go('sp', Q * g * Math.min(230, (6 + s * 5.4) * pw + spin * 110), () => { const [a, b, l] = wheel(dr * .4 + deep * .4), up = .7 + rnd(1 + k * 3.4 + dr * 2.4 + spin * 1.8), o2 = l * (.2 + rnd(.5 + k)) - out * dr * (1 + rnd(2.6)), bw = spin * (2.5 + rnd(4)); this.put(a, b, z + .16 + rnd(.16), vx * (.58 + rnd(.34)) - c * bw - n * o2 + sgn(.5), vy * (.58 + rnd(.34)) - n * bw + c * o2 + sgn(.5), up, .9 + rnd(.8) + dr * .4, .24 + rnd(.14), (.7 + k * 1.35 + dr * .9 + spin * .5 + deep * .4) * (.7 + rnd(.6)) * (big ? 1.4 : 1), Math.min(1, .6 + .34 * k + .3 * dr + .3 * spin) * g, POWDER, z); });
      if (far < .6) go('sl', Q * g * Math.min(420, (s * 7) * pw * (1 + dr) + spin * 220), () => { const [a, b, l] = wheel(dr * .5 + deep * .5), o2 = l * rnd(.9) - out * dr * (1 + rnd(4)), bw = spin * (3 + rnd(6)) + rnd(s * .12); this.put(a, b, z + .1 + rnd(.2), vx * (.6 + rnd(.35)) - c * bw - n * o2 + sgn(.6), vy * (.6 + rnd(.35)) - n * bw + c * o2 + sgn(.6), 1 + rnd(1.6 + k * 3 + dr * 2.2 + spin * 2), 1.6, .014 + rnd(rnd(.06)), 0, .8 + rnd(.15), LUMP, z); });
    } else if (wet > .2 && s > 3.5) {
      const k = Math.min(1, (s - 3) / 24), pw = 1 + dr * 1.8;
      go('wm', Q * wet * Math.min(150, (s - 3) * 4.6 * pw), () => { const [a, b, l] = wheel(dr * .5), o2 = l * rnd(1.2) - out * dr * (1 + rnd(2)); this.put(a, b, z + .2 + rnd(.2), vx * (.5 + rnd(.32)) - n * o2 + sgn(.5), vy * (.5 + rnd(.32)) + c * o2 + sgn(.5), .5 + rnd(.8 + k * 2), .6 + rnd(.7), .2 + rnd(.12), (.55 + k * 1.15 + dr * .6) * (.7 + rnd(.6)) * (big ? 1.5 : 1), (.2 + .34 * k + .22 * dr) * wet, MIST, z); });
      if (far < .6) go('wd', Q * wet * Math.min(620, s * 16 * pw), () => { const f = Math.random() < .35, [a, b, l] = wheel(f ? 1 : dr * .5), o2 = l * (.5 + rnd(2 + k * 2.4)) - out * dr * (1 + rnd(5)); this.put(a, b, z + .06 + rnd(.16), vx * (.45 + rnd(.4)) - n * o2, vy * (.45 + rnd(.4)) + c * o2, .5 + rnd(1.1 + k * 2.4 + dr * 1.6), 1.2, .006 + rnd(.009), 0, .5 + rnd(.35), DROP, z); });
    }
  }
  update(dt) {
    if (!this.on) return; const { d, W } = this, A = this.A.array, B = this.B.array, C = this.C.array, wx = W.ox, wy = W.oy; let n = 0; const dk = Math.exp(-dt * 1.7);
    for (let i = 0; i < this.n; i++) { const o = i * S; if (d[o + 6] >= d[o + 7]) continue; const k = d[o + 12], soft = k === MIST || k === POWDER; d[o + 6] += dt; if (soft) { d[o + 3] *= dk; d[o + 4] *= dk; d[o + 5] = d[o + 5] * dk - (k === POWDER ? .22 : .5) * dt; } else d[o + 5] -= 9.8 * dt; d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt; const t = d[o + 6] / d[o + 7]; if (t >= 1 || !soft && d[o + 2] < d[o + 13] - .02) { d[o + 6] = d[o + 7]; continue; }
      const r = soft ? d[o + 8] + (d[o + 9] - d[o + 8]) * (1 - (1 - t) ** 2.2) : d[o + 8]; A[n * 4] = d[o] - wx; A[n * 4 + 1] = d[o + 2]; A[n * 4 + 2] = -(d[o + 1] - wy); A[n * 4 + 3] = r; B[n * 4] = soft ? d[o + 10] * Math.min(1, t * 9) * (1 - t) ** 1.4 : d[o + 10]; B[n * 4 + 1] = d[o + 11] + t * .7; B[n * 4 + 2] = k; C[n * 3] = soft ? d[o + 13] : d[o + 3]; C[n * 3 + 1] = d[o + 5]; C[n * 3 + 2] = -d[o + 4]; n++; }
    this.g.instanceCount = n; this.m.visible = n > 0; this.on = n ? 1 : 0; this.A.needsUpdate = this.B.needsUpdate = this.C.needsUpdate = true; for (const [a, s] of [[this.A, 4], [this.B, 4], [this.C, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * s); }
    const N = W.night || 0; this.u.lit.value.setRGB(1 - N * .84, 1 - N * .82, 1 - N * .76).multiplyScalar(1 - (W.tk || 0) * .5);
  }
  clear() { for (let i = 0; i < this.n; i++) this.d[i * S + 7] = this.d[i * S + 6] = 0; this.m.visible = false; this.on = 0; }
}
