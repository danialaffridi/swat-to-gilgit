// Fog on the motorway: thick banks over the plain, drifting mist, light beams, warning signs with blinking lamps, and a lower speed limit.
import * as THREE from 'three';
import { Mold, M, canvas } from './models.js';
import { board, fit } from './stops.js';
const BANKS = [[1.6, 2.6, 11, 12.6], [21, 22.4, 31, 33], [44, 45.5, 54, 56], [66, 67.5, 76, 78]], COL = ['#c6c8c8', '#c9cfd2', '#c4b3a4', '#29313d'], N = 34, BOX = 150, mod = (v, n) => (v % n + n) % n, ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Fog {
  constructor(scene, W, G) {
    this.scene = scene; this.W = W; this.G = G; this.mode = 1; this.k = 0; this.t = 0; this.c = new THREE.Color(); this.tint = new THREE.Color(); this.signs = [];
    const pic = document.createElement('canvas'); pic.width = pic.height = 128; const x = pic.getContext('2d'); for (let n = 0; n < 46; n++) { const a = n * 2.4, r = Math.sqrt(n / 46) * 38, u = 64 + Math.cos(a) * r, v = 64 + Math.sin(a) * r * .6, s = 12 + (n * 7 % 13), g = x.createRadialGradient(u, v, 0, u, v, s); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
    const map = new THREE.CanvasTexture(pic); this.mist = Array.from({ length: N }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, opacity: 0, rotation: (i * 1.7 % 1 - .5) * .5 })); m.a = [i * .618 % 1, i * .377 % 1, i * .831 % 1]; m.visible = false; m.renderOrder = 6; scene.add(m); return m; });
    // two soft cones of light in front of the car
    const cone = new THREE.CylinderGeometry(.09, 1.9, 13, 20, 1, true); cone.translate(0, -6.5, 0); cone.rotateZ(Math.PI / 2 - .035); this.bu = { k: { value: 0 }, col: { value: new THREE.Color('#fff2d2') } }; const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.bu, vertexShader: 'varying vec3 n,v; varying float t; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-p.xyz; t=clamp(position.x/13.,0.,1.); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float k; uniform vec3 col; varying vec3 n,v; varying float t; void main(){ float e=abs(dot(normalize(n),normalize(v))); gl_FragColor=vec4(col,k*pow(1.-t,1.7)*smoothstep(0.,.75,e)); }' });
    this.beams = [-1, 1].map(s => { const m = new THREE.Mesh(cone, bm); m.s = s; m.frustumCulled = false; m.visible = false; m.renderOrder = 7; m.lampBeam = 1; scene.add(m); return m; });
  }
  setMode(m) { this.mode = m; this.now = 1; }
  // how thick it is at a place on the route, 0 to 1
  at(i) { const G = this.G; if (!this.mode || i >= G.main || G.rt[Math.max(0, Math.min(G.n - 1, Math.round(i)))] !== T_MW) return 0; const km = i / 100; let v = 0; if (this.mode === 2) v = Math.max(ss(-.2, .3, km) , 0); else for (const [a, b, c, d] of BANKS) if (km > a && km < d) v = Math.max(v, ss(a, b, km) * (1 - ss(c, d, km))); return v * (.8 + .2 * Math.sin(km * 5.1) * Math.sin(km * 1.7 + 1)); }
  // 80 instead of 120 where you cannot see far
  limit(i, l) { return l > 80 && this.at(i) > .35 ? 80 : l; }
  // how far another car's lamps can be seen
  far(d) { return this.k < .1 || d < 260 - 190 * this.k; }
  // signs on the left a little before every bank, for both directions
  build(i, dir) {
    const G = this.G, q = G.at(i), S = new THREE.Group(), D = new Mold(), L = dir > 0 ? -(q.hw + 2.1) : OPP + q.hw + 2.1, x = q.x + q.dy * L, y = q.y - q.dx * L, z = Math.max(q.z - .4, G.height(x, y)), f = Math.atan2(q.dy, q.dx) + (dir > 0 ? 0 : Math.PI);
    for (const w of [-1.15, 1.15]) D.add(new THREE.CylinderGeometry(.06, .06, 4.2, 8), '#8d9396', Math.sin(f) * w + Math.cos(f) * .07, z + 2, Math.cos(f) * w - Math.sin(f) * .07); S.add(D.mesh(M.matte));
    board(S, 3.1, 1.75, 0, z + 3.3, 0, f - Math.PI / 2, canvas(744, 420, (c, w, h) => { c.fillStyle = '#f2c21b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#17120c'; c.lineWidth = 12; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = '#17120c'; c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, 'FOG AHEAD', 470, 118); c.fillText('FOG AHEAD', 282, 140); fit(c, 'Lights on, slow down', 470, 60, 600); c.fillText('Lights on, slow down', 282, 282); c.fillStyle = '#fff'; c.beginPath(); c.arc(626, 210, 88, 0, 7); c.fill(); c.lineWidth = 22; c.strokeStyle = '#d01f2c'; c.stroke(); c.fillStyle = '#17120c'; fit(c, '80', 110, 92); c.fillText('80', 626, 216); }), .25);
    S.lamps = [-1.35, 1.35].map(w => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.mist[0].material.map, color: '#ffb21a', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); m.position.set(Math.sin(f) * w - Math.cos(f) * .15, z + 4.45, Math.cos(f) * w + Math.sin(f) * .15); m.scale.setScalar(1.5); S.add(m); const g = new THREE.Mesh(this.bulb ||= new THREE.SphereGeometry(.15, 12, 8), this.bm ||= new THREE.MeshBasicMaterial({ color: '#ffb21a', fog: false })); g.userData.keep = 1; g.position.copy(m.position); S.add(g); return m; });
    return this.W.place(S, x, y);
  }
  post(P) {
    const want = this.mode === 1 ? BANKS.flatMap(([a, , , d]) => [[a * 100 - 14, 1], [d * 100 + 14, -1]]) : []; const near = want.filter(([i]) => i > 6 && Math.abs(i - P.i) < 60 && !(this.G.f[Math.round(i)] & 6));
    for (let n = this.signs.length - 1; n >= 0; n--) { const s = this.signs[n]; if (!near.some(q => q[0] === s.i) || !s.o.parent) { if (s.o.parent) this.W.drop(s.o); this.signs.splice(n, 1); } } for (const [i, d] of near) if (!this.signs.some(s => s.i === i)) this.signs.push({ i, o: this.build(i, d) });
    for (const s of this.signs) s.o.lamps.forEach((m, k) => { m.material.opacity = Math.sin(this.t * 6 + k * Math.PI) > 0 ? 1 : .08; });
  }
  // after the snow and the rain, which set the colour of the sky first
  update(dt, cam, P, car, K, on, lights, inside) {
    const W = this.W, tun = W.tk || 0, want = this.at(P.i); if (Math.abs(P.i - (this.i0 ?? -99)) > 30) this.now = 1; this.i0 = P.i; this.k = this.now ? want : this.k + Math.max(-dt * .5, Math.min(dt * .5, want - this.k)); this.now = 0; this.t += dt; if (on) this.post(P); const k = this.k * (1 - tun), night = W.night > .5;
    if (k > .005) { this.c.set(COL[W.now ?? 0]); W.scene.fog.color.lerp(this.c, Math.min(1, k * 1.6)); W.scene.fog.density += .029 * k * k + .0016 * k; W.su.ov.value = Math.max(W.su.ov.value, Math.min(1, k * 1.5)); W.su.oc.value.lerp(this.c, Math.min(1, k * 1.6)); W.sun.intensity *= 1 - .86 * k; W.hemi.intensity *= 1 + (night ? .25 : .5) * k; W.hemi.color.lerp(this.tint.set(night ? '#4d5a76' : '#dfe2e3'), k * .85); }
    if (!this.glow) { this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.mist[0].material.map, color: '#ffe9c0', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); this.glow.renderOrder = 7; this.scene.add(this.glow); } { const g = this.glow, o = lights && on ? k * (night ? .42 : .1) : 0; g.visible = o > .01; g.material.opacity = o; g.position.set(car.position.x + Math.cos(P.h) * 13, P.z + 1.1, car.position.z - Math.sin(P.h) * 13); g.scale.set(17, 7, 1); }
    const see = k > .03, c = cam.position; this.off = (this.off || 0) + dt * 1.1; for (const [i, m] of this.mist.entries()) { m.visible = see; if (!see) continue; const u = mod(m.a[0] * BOX - c.x - W.ox + this.off * (.6 + m.a[1]), BOX) - BOX / 2, v = mod(m.a[1] * BOX - c.z + W.oy - this.off * .5, BOX) - BOX / 2, d = Math.hypot(u, v); m.position.set(c.x + u, P.z + .7 + m.a[2] * 4.2, c.z + v); m.scale.set(20 + m.a[2] * 22, 5 + m.a[0] * 6, 1); m.material.opacity = k * (night ? .3 : .55) * ss(7, 26, d) * (1 - ss(48, 74, d)); m.material.color.copy(W.scene.fog.color).multiplyScalar(night ? 1.5 : 1.07); }
    const b = lights && on && !inside ? k * (night ? .34 : .13) : 0; this.bu.k.value = b; for (const m of this.beams) { m.visible = b > .004; if (m.visible) { car.updateMatrixWorld(); m.position.set(K.L / 2 - .1, car.nose?.y || .7, m.s * (car.nose?.z || K.W * .36)).applyMatrix4(car.matrixWorld); m.quaternion.copy(car.quaternion); } }
  }
}
