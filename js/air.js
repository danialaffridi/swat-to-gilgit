// What moves in the air: blossom petals on the wind in the green valleys, and a line of cranes over the river.
import * as THREE from 'three';
const N = 110, B = 34, BIRDS = 11;
export class Air {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#ffdbe6'; x.beginPath(); x.ellipse(16, 16, 13, 8, .6, 0, 7); x.fill(); x.fillStyle = '#ffb3cb'; x.beginPath(); x.ellipse(12, 19, 5, 4, .6, 0, 7); x.fill();
    const g = new THREE.BufferGeometry(); this.a = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) this.a[i] = Math.random() * B * 2; g.setAttribute('position', new THREE.BufferAttribute(this.a, 3));
    this.p = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: .17, transparent: true, alphaTest: .3, depthWrite: false })); this.p.frustumCulled = false; scene.add(this.p); this.t = 0; this.ph = Array.from({ length: N }, () => Math.random() * 6);
    const w = new THREE.BufferGeometry(); this.w = new Float32Array(BIRDS * 12 * 3); w.setAttribute('position', new THREE.BufferAttribute(this.w, 3)); this.b = new THREE.Mesh(w, new THREE.MeshBasicMaterial({ color: '#4a5560', side: THREE.DoubleSide, fog: false })); this.b.frustumCulled = false; scene.add(this.b); this.f = null;
  }
  update(dt, cam, P, W, G, snow = 0) {
    this.t += dt; const km = P.i / 100, c = cam.position, on = P.z < 1700 && W.night < .5 && (km > 40 && km < 215 || km > 492) && !W.tk && snow < .05; this.p.visible = on;
    if (on) { const a = this.a, m = (v, o) => { const s = B * 2; v = (v - o + B) % s; return (v < 0 ? v + s : v) + o - B; }; for (let i = 0; i < N; i++) { const q = i * 3, h = this.ph[i]; a[q] = m(a[q] + dt * (1.3 + Math.sin(this.t + h) * .8), c.x); a[q + 1] = m(a[q + 1] - dt * (.45 + Math.sin(this.t * 2.2 + h) * .35), c.y); a[q + 2] = m(a[q + 2] + dt * (.6 + Math.cos(this.t * .8 + h) * .7), c.z); } this.p.geometry.attributes.position.needsUpdate = true; }
    const day = W.night < .5 && snow < .4; this.b.visible = day; if (!day) return; let f = this.f; if (!f || Math.hypot(f.x - P.x, f.y - P.y) > 1500) { const h = P.h + (Math.random() - .5) * 1.2, s = Math.random() > .5 ? 1 : -1; f = this.f = { x: P.x + Math.cos(h) * 520 + Math.cos(h + 1.57) * 330 * s, y: P.y + Math.sin(h) * 520 + Math.sin(h + 1.57) * 330 * s, z: P.z + 75 + Math.random() * 50, h: h - s * 1.9 }; }
    f.x += Math.cos(f.h) * 12 * dt; f.y += Math.sin(f.h) * 12 * dt; const C = Math.cos(f.h), S = Math.sin(f.h), a = this.w; let n = 0; const put = (u, v, z) => { a[n++] = f.x + u * C - v * S - W.ox; a[n++] = z; a[n++] = -(f.y + u * S + v * C - W.oy); };
    for (let k = 0; k < BIRDS; k++) { const r = Math.ceil(k / 2), sd = k % 2 ? 1 : -1, u = -r * 3.4, v = r * 2.9 * sd, z = f.z + Math.sin(k * 2.1 + this.t * .5) * .7, fl = Math.sin(this.t * 5.5 + k) * .75; for (const w of [-1, 1]) { put(u + .45, v, z); put(u - .4, v, z); put(u + .2, v + w * .95, z + fl * .5); put(u - .4, v, z); put(u - .25, v + w * 1.9, z + fl); put(u + .2, v + w * .95, z + fl * .5); } }
    this.b.geometry.attributes.position.needsUpdate = true;
  }
}
