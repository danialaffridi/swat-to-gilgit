// How a car feels: the pedal, grip of the driven wheels, weight that moves about, and drifting.
// K = the figures of the car (cars.js, with its parts on), D = the state of the car on the road
import { GRIP } from './cars.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, near = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));

// 1 for a Civic, .72 for an Alto, 1.4 for a Land Cruiser, 2.7 for a truck
export const heft = K => Math.sqrt((K.kg || 1300) / 1300);
// share of the weight on the wheels that pull. Wider than in real life, so that strong cars stay quick
const DRIVE = { RWD: .96, FWD: .86, AWD: 1.5, '4x4': 1.5 };
export const hold = (K, surf = 1) => 9.4 * (GRIP[K.g] || .9) * (K.mg || 1) * (DRIVE[K.dr] || .9) * surf;
// pull in m/s2 at a speed: strong in the low gears, weaker as the gears get longer
export const shove = (K, v) => K.acc * (1.34 - .52 * Math.min(1, v / (.5 * K.vmax)));
// seconds to reach a speed
export function reach(K, w) { let v = 0, t = 0; const lim = hold(K); while (v < w && t < 90) { v += Math.min(lim, shove(K, v)) * (1 - (v / K.vmax) ** 2) * .02; t += .02; } return t; }

// the gas pedal: a small engine answers at once, a truck takes its time
export function pedal(D, K, thr, dt) { D.tp = thr > (D.tp || 0) ? Math.min(thr, (D.tp || 0) + dt * 8 / heft(K) ** 1.3) : Math.max(thr, (D.tp || 0) - dt * 14); return D.tp; }
// more pull than the driven tyres can hold: they spin. Gives the pull that reaches the road
export function spin(D, K, want, surf, v, dt) { const lim = hold(K, surf), over = want > 0 && v > -.5 ? want / lim - 1 : 0; D.ws = near(D.ws || 0, v < 24 ? clamp(over * 4 + (over > 0 ? .25 : 0), 0, 1) : 0, over > 0 ? 12 : 5, dt); return over > 0 ? lim * (1 - .06 * D.ws) : want; }

// how the body moves on its springs: it dives, squats and leans, goes a little too far and comes back. Tall soft cars more, sports cars less
export function body(D, K, a, lat, dt) {
  const q = heft(K), soft = (K.g === 3 || K.g === 5 ? .6 : K.g === 2 ? 1.2 : 1) * clamp((K.H || 1.45) / 1.45, .85, 1.5), f = clamp(10.5 / q ** .8, 3.6, 12) * (K.g === 3 ? 1.25 : 1), step = (x, v, t, z) => { v += (f * f * (t - x) - 2 * z * f * v) * dt; return [x + v * dt, v]; };
  if (K.g === 5) { D.bl = (D.bl || 0) + (-Math.atan(lat / 9.8) * .95 - (D.bl || 0)) * Math.min(1, dt * 7); lat = 0; } // a bike leans into the bend
  [D.sq, D.sqv] = step(D.sq || 0, D.sqv || 0, clamp(-a * .0062 * soft, -.085, .075), .42); [D.ln, D.lnv] = step(D.ln || 0, D.lnv || 0, clamp(lat * .0085 * soft, -.11, .11), .46);
}

// drifting. A pull on the handbrake in a bend breaks the rear tyres loose; gas and steering keep the slide going.
// Steer into the bend for a bigger angle, the other way to straighten up; off the gas the car comes back by itself.
const ANGLE = { RWD: .56, AWD: .44, '4x4': .4, FWD: .3 };
export function drift(D, K, o) { // o: thr, brk, tgt (1 left, -1 right), hb, gl (grip), bend (how fast the road turns here), dt, a
  const { thr, tgt, hb, gl, dt } = o, v = D.v, q = heft(K), able = K.kg < 4000 && K.g !== undefined && K.L > 3, b = -Math.atan2(D.vl || 0, v);
  if (!D.df) { if (able && hb && v > 7.5 && (tgt || Math.abs(D.w || 0) > .25) && D.air < .1) { D.df = tgt || Math.sign(D.w); D.dt = 0; } else return false; }
  if (v < 5.5 || D.air > .15 || D.auto) { D.df = 0; return false; }
  D.dt += dt; if (tgt && tgt !== D.df && Math.abs(b) < .1 && D.dt > .25) { if (hb || thr) { D.df = tgt; D.dt = 0; } else { D.df = 0; return false; } } // swing over to the other side
  D.tn = tgt ? 0 : (D.tn || 0) + dt; const s = D.df, into = tgt * s, live = hb || thr > .2 && !o.brk, fwd = K.dr === 'FWD' && !hb ? Math.exp(-Math.max(0, D.dt - .5) * .9) : 1;
  let want = !live ? 0 : Math.max(0, (ANGLE[K.dr] || .4) * (into > 0 ? 1.22 : into < 0 ? .12 : .85 * Math.exp(-Math.max(0, D.tn - .25) * 1.5)) * fwd + (hb ? .1 : 0)) * clamp((v - 4) / 7, 0, 1); if (!live) { if (Math.abs(b) < .09) { D.df = 0; D.dr = .3; return false; } } else if (!hb && Math.abs(b) < .07 && D.dt > .7 && want < .12) { D.df = 0; D.dr = .3; return false; }
  // the nose turns against the way the car really goes; the path bends with the grip that is left
  const rate = (want > Math.abs(b) ? 3.6 : 3.2) / q ** .7, near0 = o.road ? clamp(-D.lat * s / Math.max(2, D.hw - K.W * .7), -1.2, 1.2) : 0, // 1 = at the inner edge of the bend, -1 = at the outer edge
    push = o.road ? (into > 0 ? .3 * (1 - near0) + .05 : into < 0 ? -.3 * (1 + near0) : -.26 * near0) : into > 0 ? .8 : into < 0 ? -.05 : .34, turn = clamp(push * gl / v * s + (o.bend || 0) * (into < 0 ? .6 : 1), -.95 * gl / v, .95 * gl / v), db = (want * s - b) * rate; D.cv = near(D.cv ?? D.w - 0, turn, 6, dt); let nb = b + db * dt; nb = clamp(nb, -.85, .85);
  D.w = D.cv + (nb - b) / dt; D.h += D.w * dt; D.vl = -Math.tan(nb) * v; if (tgt || Math.abs(nb) > .12) D.st = near(D.st, clamp(-nb * .8 + tgt * .1, -.56, .56), 9, dt); // the front wheels look where the car goes
  // sliding tyres eat speed, strong engines win it back
  const drag = gl * Math.sin(Math.abs(nb)) * (hb ? .55 : .5), net = o.a * (o.a > 0 ? .45 : .5) - drag; D.v += (net - o.a) * dt; D.v = Math.max(3, D.v);
  D.sk = clamp(Math.abs(nb) * 2.6, .25, 1); return true;
}
