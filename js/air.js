// What moves in the air: blossom petals on the wind in the green valleys, carried along with the camera.
import * as THREE from 'three';
const N = 110, B = 34;
export class Air {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#ffdbe6'; x.beginPath(); x.ellipse(16, 16, 13, 8, .6, 0, 7); x.fill(); x.fillStyle = '#ffb3cb'; x.beginPath(); x.ellipse(12, 19, 5, 4, .6, 0, 7); x.fill();
    const g = new THREE.BufferGeometry(); this.a = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) this.a[i] = Math.random() * B * 2; g.setAttribute('position', new THREE.BufferAttribute(this.a, 3));
    this.p = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: .17, transparent: true, alphaTest: .3, depthWrite: false })); this.p.frustumCulled = false; scene.add(this.p); this.t = 0; this.ph = Array.from({ length: N }, () => Math.random() * 6);
  }
  update(dt, cam, P, W, G, snow = 0) {
    this.t += dt; const km = P.i / 100, c = cam.position, on = P.z < 1700 && W.night < .5 && (km > 40 && km < 215 || km > 492) && !W.tk && snow < .05; this.p.visible = on;
    if (on) { const a = this.a, m = (v, o) => { const s = B * 2; v = (v - o + B) % s; return (v < 0 ? v + s : v) + o - B; }; for (let i = 0; i < N; i++) { const q = i * 3, h = this.ph[i]; a[q] = m(a[q] + dt * (1.3 + Math.sin(this.t + h) * .8), c.x); a[q + 1] = m(a[q + 1] - dt * (.45 + Math.sin(this.t * 2.2 + h) * .35), c.y); a[q + 2] = m(a[q + 2] + dt * (.6 + Math.cos(this.t * .8 + h) * .7), c.z); } this.p.geometry.attributes.position.needsUpdate = true; }
  }
}
