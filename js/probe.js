// Real surroundings for reflections: a small picture of the mountains, road and sky around the car, one side of it per frame.
import * as THREE from './three.module.min.js';
const L = 1, D = [[1, 0, 0, 0, 1, 0], [-1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, -1], [0, -1, 0, 0, 0, 1], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0]];
export class Probe {
  constructor(R, scene, q) {
    this.R = R; this.S = scene; this.n = q > 1 ? 256 : 128; this.step = q > 1 ? 1 : 3; this.k = 0; this.f = 0; this.on = true; this.seen = new WeakSet(); this.lit = 0;
    this.t = new THREE.WebGLCubeRenderTarget(this.n, { type: THREE.HalfFloatType }); this.pm = new THREE.PMREMGenerator(R); this.at = new THREE.Vector3(1e9, 0, 0);
    this.c = D.map(d => { const c = new THREE.PerspectiveCamera(-90, 1, .6, 120000); c.up.set(d[3], d[4], d[5]); c.d = new THREE.Vector3(d[0], d[1], d[2]); c.layers.set(L); return c; });
  }
  // only land, road, houses and sky go in the picture; trees, grass and cars would cost too much
  tag() {
    for (const o of this.S.children) {
      if (o.isLight) { o.layers.enable(L); continue; } if (this.seen.has(o)) continue; this.seen.add(o);
      o.traverse(m => { if (m.isLight) m.layers.enable(L); if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh) return; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!(g.boundingSphere.radius < 14)) m.layers.enable(L); });
    }
  }
  side(i, p) { const c = this.c[i]; c.position.copy(p); c.lookAt(p.x + c.d.x, p.y + c.d.y, p.z + c.d.z); this.R.setRenderTarget(this.t, i); this.R.clear(); this.R.render(this.S, c); }
  done() { this.o = this.pm.fromCubemap(this.t.texture, this.o || null); this.S.environment = this.o.texture; }
  tick(p, jump) {
    if (!this.on) return; const R = this.R, sh = R.shadowMap.autoUpdate, r0 = R.getRenderTarget(), far = jump || this.at.distanceToSquared(p) > 2500; if (!far && this.f++ % this.step) return;
    if (!this.k || far) { this.tag(); this.at.copy(p); if (far) this.k = 0; } R.shadowMap.autoUpdate = false;
    if (far) { for (let i = 0; i < 6; i++) this.side(i, this.at); this.done(); } else { this.side(this.k++, this.at); if (this.k > 5) { this.k = 0; this.done(); } }
    R.shadowMap.autoUpdate = sh; R.setRenderTarget(r0);
  }
}
