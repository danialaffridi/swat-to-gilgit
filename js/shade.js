// Shadows of whole mountains: a second, very wide sun shadow made from the land alone. It is drawn again only when the car has moved on, the land has loaded or the sun has changed.
import * as THREE from './three.module.min.js';
const R = 5200, C = THREE.ShaderChunk, A = 'directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
C.lights_fragment_begin = C.lights_fragment_begin.replace(A, A + `
		#if NUM_DIR_LIGHT_SHADOWS > 1 && UNROLLED_LOOP_INDEX == 0
		{ vec3 fq = abs( vDirectionalShadowCoord[ 1 ].xyz / vDirectionalShadowCoord[ 1 ].w * 2. - 1. ); DirectionalLightShadow fs = directionalLightShadows[ 1 ];
		directLight.color *= mix( getShadow0( directionalShadowMap[ 1 ], fs.shadowMapSize, fs.shadowIntensity, fs.shadowBias, fs.shadowRadius, vDirectionalShadowCoord[ 1 ] ), 1., smoothstep( .86, 1., max( fq.x, fq.y ) ) ); }
		#endif`);
// Soft edges: sharp where a thing touches the ground, softer the higher the thing is that throws the shadow. Only the edges cost extra work
{ const k = 'shadowmap_pars_fragment', s = C[k], a = s.indexOf('float getShadow( sampler2DShadow'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a), f = s.slice(a, b); if (a < 0 || b < 0) console.warn('soft shadows: other three.js'); else C[k] = s.slice(0, a) + f.replace('getShadow(', 'getShadow0(') + `
		float getShadow( sampler2DShadow m, vec2 size, float strength, float bias, float radius, vec4 q ) {
			q.xyz /= q.w; q.z += bias; if ( q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || q.z > 1. ) return 1.;
			float px = 1. / size.x, R = radius * px, phi = interleavedGradientNoise( gl_FragCoord.xy ) * 6.2831853, s = 0.;
			for ( int i = 0; i < 5; i ++ ) s += texture( m, vec3( q.xy + vogelDiskSample( i, 5, phi ) * R, q.z ) );
			if ( s < .01 || s > 4.99 ) return mix( 1., s * .2, strength );
			float f = 0.; for ( int i = 0; i < 4; i ++ ) f += texture( m, vec3( q.xy + vogelDiskSample( i, 4, phi + 1. ) * R, q.z - .0032 ) );
			float r = mix( 1.3 * px, R, clamp( ( 4. - f ) * .6, 0., 1. ) ); s = 0.; for ( int i = 0; i < SOFT; i ++ ) s += texture( m, vec3( q.xy + vogelDiskSample( i, SOFT, phi ) * r, q.z ) );
			return mix( 1., s / float( SOFT ), strength ); }
	` + s.slice(b); }
export const soft = n => { C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replaceAll('SOFT', n); };
export class Shade {
  constructor(r, W, G, q) {
    this.W = W; this.G = G; const l = this.l = new THREE.DirectionalLight('#000', 1), s = l.shadow, c = s.camera; l.castShadow = true; s.mapSize.setScalar(q > 1 ? 2048 : 1024); c.left = c.bottom = -R; c.right = c.top = R; c.near = 10; c.far = 24000; s.bias = -.0004; s.normalBias = 2; s.radius = 1.6; s.autoUpdate = false; s.intensity = .94;
    W.scene.add(l, l.target); this.due = true; this.k = ''; this.at = new THREE.Vector2(1e9, 0); this.t = 0; this.n = 0; W.lit = 1;
    const p = this.p = new THREE.Group(); p.matrixAutoUpdate = false; const hole = W.hole, d = this.d = new THREE.MeshDepthMaterial({ side: THREE.BackSide });
    d.onBeforeCompile = s => { s.uniforms.hole = hole; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHo=(modelMatrix*vec4(position,1.)).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vHo; uniform vec4 hole;').replace('#include <map_fragment>', '#include <map_fragment>\nif(vHo.x>hole.x&&vHo.x<hole.z&&vHo.y>hole.y&&vHo.y<hole.w) discard;'); };
    const m = r.shadowMap, draw = m.render; m.render = (L, S, cam) => { draw.call(m, L, S, cam); if (!this.due || S !== W.scene || !m.autoUpdate) return; this.due = false; const a = this.land(); for (const o of a) o.castShadow = true; p.children = a; s.needsUpdate = true; draw.call(m, [l], p, cam); for (const o of a) o.castShadow = false; p.children = []; };
  }
  land() { const a = []; for (const g of this.W.chunks.values()) if (g.children[0]?.isMesh) a.push(g.children[0]); const f = this.W.farM; if (f) { f.customDepthMaterial = this.d; a.push(f); } return a; }
  tick(dt, P) { // P: the car on the map
    const W = this.W, l = this.l; if (!W.sun.castShadow) { l.castShadow = false; return; } this.t += dt; const k = [W.ox, W.oy, W.now].join(), late = W.chunks.size + ',' + W.turfN + !!W.farM; if (W.farM !== this.f) { this.f = W.farM; this.due = true; }
    if (k !== this.k || this.at.distanceTo(P) > 500 || late !== this.late && this.t > 1.5) { this.k = k; this.late = late; this.t = 0; this.at.set(P.x, P.y); this.due = true; l.target.position.set(P.x - W.ox, P.z || 0, -(P.y - W.oy)); l.position.copy(l.target.position).addScaledVector(W.sd, 12000); l.updateMatrixWorld(); l.target.updateMatrixWorld(); }
    if (this.n++ % 12 === 0) { // is the car itself in the shade of a mountain?
      let lit = 1; const d = W.sd, f = Math.hypot(d.x, d.z), G = this.G; for (let s = 60; s < 4800 && lit > 0; s *= 1.16) { const h = G.height(P.x + d.x / f * s, P.y - d.z / f * s), y = P.z + 1.5 + d.y / f * s; lit = Math.min(lit, Math.max(0, Math.min(1, (y - h) / (6 + s * .01) + .5))); } this.go = lit; }
    W.lit += ((this.go ?? 1) - W.lit) * Math.min(1, dt * 3);
  }
}
