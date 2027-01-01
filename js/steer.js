// A steering wheel of its own for every car: rim, spokes, horn pad, buttons and the maker's badge in the middle.
import * as THREE from 'three';
import { canvas } from './models.js';
const mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, PI = Math.PI;
// r radius, t thickness of the rim, flat how much is cut at the bottom, rim its material, st stitch colour, hub [half width, half height, how round 2..6, narrower at the bottom], pad colour,
// sp spokes [angle in degrees, width at the hub, width at the rim, material, hole], btn the buttons, ring a bright line round the pad, badge
const D = { r: .185, t: .0155, flat: 0, rim: 'leather', hub: [.066, .054, 3.2, .16], sp: [[-2, .06, .04, 'hard'], [182, .06, .04, 'hard'], [270, .05, .036, 'silver']], btn: 'duo', badge: 'toyota' };
const side = (a, w = .06, x = .04, m = 'hard') => [[a, w, x, m], [180 - a, w, x, m]], leg = (a, w = .026, x = .022, m = 'silver') => [[270 - a, w, x, m], [270 + a, w, x, m]];
export const STEER = {
  alto: { r: .18, st: '#c8202a', hub: [.056, .056, 2.2, 0], sp: [...side(4, .05, .036), [270, .042, .03, 'gloss']], btn: 'none', badge: 'suzuki' },
  mehran: { r: .19, t: .0115, rim: 'plastic', hub: [.085, .034, 5, 0], sp: side(-8, .05, .03), btn: 'none', badge: 'suzuki', at: .8 },
  cultus: { r: .187, t: .0125, rim: 'plastic', hub: [.066, .056, 4, .34], sp: [...side(2, .064, .036), [270, .06, .04, 'hard']], btn: 'none', badge: 'suzuki' },
  wagonr: { r: .183, t: .0135, hub: [.072, .05, 3, .3], sp: [...side(6, .056, .036), [270, .044, .036, 'silver']], btn: 'one', badge: 'suzuki' },
  swift: { r: .18, flat: .12, hub: [.056, .054, 2.1, 0], sp: [...side(0, .054, .04), ...leg(13)], btn: 'duo', badge: 'suzuki', ring: 1 },
  bolan: { r: .2, t: .0115, rim: 'plastic', hub: [.05, .04, 3, 0], sp: [...side(-24, .032, .024)], btn: 'none', badge: 'suzuki', at: .8 },
  vitz: { r: .183, t: .0135, rim: 'plastic', hub: [.078, .056, 2.4, .1], sp: [...side(10, .05, .036), [270, .07, .05, 'hard']], btn: 'none' },
  yaris: { hub: [.064, .056, 2.5, .22], sp: [...side(0), ...leg(17, .02, .02)], btn: 'duo', ring: 1 },
  corolla: { r: .195, t: .0112, rim: 'plastic', hub: [.098, .036, 6, 0], sp: side(-12, .056, .03), btn: 'none', badge: 'TOYOTA' },
  grande: { hub: [.068, .056, 3, .2], sp: [...side(0, .064, .046), [270, .058, .04, 'silver', .026]], btn: 'oval' },
  corolla09: { hub: [.072, .056, 2.8, .2], sp: [...side(3, .056, .04), ...leg(16, .03, .024)], btn: 'one' },
  crown97: { rim: 'wood', hub: [.088, .056, 3.4, .12], sp: [...side(8, .05, .036), ...side(-30, .04, .03)], btn: 'none' },
  crown13: { rim: 'wood', hub: [.074, .058, 2.8, .22], sp: [...side(2, .06, .044, 'gloss'), [270, .056, .042, 'silver', .024]], btn: 'oval', ring: 1 },
  camry: { hub: [.07, .06, 2.6, .28], sp: [...side(4, .058, .05, 'gloss'), ...leg(10, .024, .03)], btn: 'oval', ring: 1 },
  markx: { rim: 'wood', hub: [.076, .058, 3.4, .1], sp: [...side(14, .042, .032), ...side(-34, .036, .03)], btn: 'none' },
  fortuner: { rim: 'wood', hub: [.068, .058, 2.8, .22], sp: [...side(0, .066, .05), [270, .06, .046, 'silver']], btn: 'oval' },
  prado: { r: .195, t: .0135, rim: 'plastic', hub: [.088, .05, 5, .05], sp: [...side(12, .036, .03), ...side(-32, .036, .03)], btn: 'none', badge: 'TOYOTA' },
  lc300: { r: .19, rim: 'wood', hub: [.07, .06, 2.4, .12], sp: [...side(6, .056, .05), ...side(-50, .034, .034, 'silver')], btn: 'oval', ring: 1 },
  revo: { r: .188, hub: [.066, .058, 3, .3], sp: [...side(-2, .062, .046), [270, .066, .05, 'silver', .034]], btn: 'duo' },
  hiace: { r: .198, t: .0135, rim: 'plastic', hub: [.074, .052, 3.4, .1], sp: [...side(10, .044, .034), ...side(-44, .034, .028)], btn: 'one' },
  supra: { r: .178, t: .0175, st: '#c8202a', hub: [.053, .053, 2.1, 0], sp: [...side(0, .052, .046), ...leg(9, .02, .02)], btn: 'duo', pdl: 1 },
  supra4: { r: .182, t: .0155, hub: [.06, .058, 2.2, 0], sp: [...side(8, .046, .034), [270, .046, .034, 'hard']], btn: 'none' },
  city: { hub: [.066, .056, 2.8, .34], sp: [...side(2, .06, .04), [270, .06, .046, 'gloss', .036]], btn: 'duo', badge: 'honda' },
  civic: { r: .18, st: '#c8202a', hub: [.054, .052, 2.2, .06], sp: [...side(0, .052, .044), ...leg(15, .022, .018, 'gloss')], btn: 'round', badge: 'honda', pdl: 1 },
  typer: { r: .178, t: .0172, flat: .1, rim: 'red', st: '#ff4a52', hub: [.054, .052, 2.2, .06], sp: [...side(0, .052, .044), ...leg(15, .022, .018)], btn: 'round', badge: 'hondar', mark: 1 },
  r34: { r: .18, t: .017, st: '#8d949c', hub: [.056, .056, 2.2, 0], sp: [...side(12, .046, .036), [270, .046, .036, 'hard']], btn: 'none', badge: 'GT-R' },
  haval: { r: .184, flat: .1, hub: [.074, .044, 3.4, .2], sp: [...side(0, .056, .05, 'gloss'), [270, .07, .06, 'silver', .05]], btn: 'oval', badge: 'HAVAL' },
  sportage: { r: .182, flat: .09, hub: [.066, .054, 2.8, .3], sp: [...side(-4, .062, .046), ...leg(12, .024, .024)], btn: 'duo', badge: 'KIA' },
  tucson: { r: .184, hub: [.07, .048, 3, .12], sp: [...side(12, .036, .034, 'silver'), ...side(-32, .034, .034, 'silver')], btn: 'one', badge: 'hyundai' },
  rs6: { r: .18, t: .017, flat: .13, st: '#b9bec4', hub: [.062, .05, 3.4, .42], sp: [...side(2, .054, .042), [270, .056, .044, 'silver', .038]], btn: 'round', badge: 'audi', pdl: 1, ring: 1 },
  mustang: { r: .186, t: .016, hub: [.058, .058, 2, 0], sp: [[14, .05, .04, 'silver', .02], [166, .05, .04, 'silver', .02], [270, .05, .04, 'silver', .02]], btn: 'duo', badge: 'pony', ring: 1 },
  p911: { r: .18, t: .0162, hub: [.05, .05, 2, 0], sp: [[7, .014, .014, 'silver'], [-7, .014, .014, 'silver'], [173, .014, .014, 'silver'], [187, .014, .014, 'silver'], ...leg(6, .014, .014)], btn: 'dial', badge: 'crest', pdl: 1 },
  gt3: { r: .172, t: .018, race: 1, rim: 'suede', st: '#e8c81c', hub: [.092, .062, 5, .1], pad: 'carbon', sp: side(0, .09, .07, 'carbon'), btn: 'race', badge: 'star', pdl: 1 },
  agera: { r: .176, t: .0175, flat: .12, rim: 'suede', st: '#d8ae26', hub: [.05, .05, 2.2, 0], pad: 'carbon', sp: [...side(4, .05, .042, 'carbon'), ...leg(12, .02, .02)], btn: 'duo', badge: 'AGERA', pdl: 1 },
  hellcat: { r: .188, t: .0178, flat: .13, hub: [.064, .052, 2.8, .3], sp: [...side(0, .058, .046), [270, .056, .046, 'silver', .034]], btn: 'duo', badge: 'SRT', pdl: 1 },
  r35: { r: .181, t: .0168, st: '#a33a2a', hub: [.064, .054, 2.6, .24], sp: [...side(4, .054, .042), [270, .056, .044, 'gloss', .032]], btn: 'duo', badge: 'GT-R', pdl: 1 },
  evo2: { r: .19, t: .0148, hub: [.084, .05, 4.4, .06], sp: [...side(10, .044, .034), ...side(-34, .038, .03)], btn: 'none', badge: 'star' },
  sec: { r: .194, t: .0145, hub: [.09, .052, 4.6, .05], sp: [...side(8, .046, .036), ...side(-36, .04, .03)], btn: 'none', badge: 'star' },
  m3gtr: { r: .174, t: .0175, rim: 'suede', st: '#2a5bd0', hub: [.05, .05, 2, 0], pad: 'carbon', sp: [...side(6, .034, .03, 'silver'), [270, .034, .03, 'silver']], btn: 'none', badge: 'GTR', pdl: 1 },
  contgt3: { r: .172, t: .018, race: 1, rim: 'suede', st: '#3fae62', hub: [.092, .062, 5, .1], pad: 'carbon', sp: side(0, .09, .07, 'carbon'), btn: 'race', badge: 'B', pdl: 1 },
  spur: { r: .188, t: .0165, hub: [.062, .058, 2.2, .1], sp: [...side(4, .052, .042, 'gloss'), ...leg(13, .024, .024)], btn: 'round', badge: 'B', ring: 1, pdl: 1 },
  bus: { r: .235, t: .0155, rim: 'plastic', hub: [.07, .056, 2.6, 0], sp: [...side(20, .036, .026), ...side(-38, .036, .026)], btn: 'one', badge: 'horn' },
  movers: { r: .235, t: .0155, rim: 'plastic', hub: [.07, .056, 2.6, 0], sp: [...side(20, .036, .026), ...side(-38, .036, .026)], btn: 'one', badge: 'horn' },
  truck: { r: .24, t: .0145, rim: 'wrap', hub: [.052, .052, 2, 0], sp: [...side(20, .026, .02, 'silver'), [270, .026, .02, 'silver']], btn: 'none', badge: 'rose' }
};
export const steer = id => ({ ...D, ...STEER[id] });

/* ---------- badges ---------- */
const chrome = (x, y0 = 30, y1 = 226) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#ffffff'); g.addColorStop(.42, '#cfd6dc'); g.addColorStop(.52, '#8b949c'); g.addColorStop(.62, '#e3e8ec'); g.addColorStop(1, '#a4acb3'); return g; };
const ell = (x, a, b, w, y = 128) => { x.lineWidth = w; x.beginPath(); x.ellipse(128, y, a, b, 0, 0, 7); x.stroke(); }, poly = (x, L) => { x.beginPath(); L.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); };
const ART = {
  toyota(x) { ell(x, 112, 76, 17); ell(x, 34, 68, 14); ell(x, 70, 27, 14, 88); },
  suzuki(x) { poly(x, [[128, 22], [222, 88], [170, 124], [128, 94], [92, 119], [222, 166], [128, 234], [34, 168], [86, 132], [128, 162], [164, 137], [34, 90]]); x.fill(); },
  honda(x) { x.lineWidth = 15; x.beginPath(); x.moveTo(44, 48); x.quadraticCurveTo(128, 34, 212, 48); x.quadraticCurveTo(222, 50, 220, 64); x.lineTo(196, 198); x.quadraticCurveTo(192, 212, 178, 213); x.quadraticCurveTo(128, 218, 78, 213); x.quadraticCurveTo(64, 212, 60, 198); x.lineTo(36, 64); x.quadraticCurveTo(34, 50, 44, 48); x.closePath(); x.stroke(); poly(x, [[62, 60], [92, 58], [97, 106], [159, 106], [164, 58], [194, 60], [172, 196], [150, 198], [152, 138], [104, 138], [106, 198], [84, 196]]); x.fill(); },
  hyundai(x) { ell(x, 114, 70, 14); x.beginPath(); x.moveTo(88, 72); x.quadraticCurveTo(76, 130, 62, 176); x.lineTo(92, 184); x.quadraticCurveTo(102, 160, 106, 146); x.quadraticCurveTo(132, 128, 152, 138); x.quadraticCurveTo(146, 166, 142, 188); x.lineTo(172, 182); x.quadraticCurveTo(184, 126, 196, 82); x.lineTo(166, 72); x.quadraticCurveTo(158, 92, 154, 108); x.quadraticCurveTo(128, 128, 108, 116); x.quadraticCurveTo(114, 92, 118, 68); x.closePath(); x.fill(); },
  audi(x) { for (const a of [47, 101, 155, 209]) { x.lineWidth = 10; x.beginPath(); x.arc(a, 128, 36, 0, 7); x.stroke(); } },
  star(x) { x.lineWidth = 12; x.beginPath(); x.arc(128, 128, 102, 0, 7); x.stroke(); const L = []; for (let i = 0; i < 6; i++) { const a = -PI / 2 + i * PI / 3, r = i % 2 ? 17 : 100; L.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); } poly(x, L); x.fill(); },
  pony(x) { // a horse at full gallop
    x.beginPath(); x.moveTo(18, 96); x.bezierCurveTo(30, 84, 42, 78, 54, 76); x.lineTo(60, 66); x.lineTo(66, 76); x.bezierCurveTo(84, 84, 92, 98, 112, 102); x.bezierCurveTo(140, 104, 160, 94, 184, 100); x.bezierCurveTo(206, 100, 226, 92, 244, 74); x.bezierCurveTo(240, 102, 222, 114, 202, 116); x.bezierCurveTo(204, 130, 212, 136, 224, 146); x.lineTo(246, 174); x.lineTo(236, 180); x.lineTo(210, 156); x.bezierCurveTo(192, 150, 180, 144, 172, 136); x.bezierCurveTo(176, 156, 186, 164, 204, 186); x.lineTo(194, 192); x.lineTo(164, 166); x.bezierCurveTo(156, 154, 152, 144, 148, 138); x.bezierCurveTo(132, 146, 116, 146, 104, 142); x.bezierCurveTo(92, 154, 78, 156, 62, 154); x.lineTo(44, 176); x.lineTo(34, 170); x.lineTo(54, 142); x.bezierCurveTo(66, 140, 74, 138, 80, 132); x.bezierCurveTo(62, 134, 48, 130, 38, 132); x.lineTo(16, 148); x.lineTo(9, 139); x.lineTo(32, 119); x.bezierCurveTo(48, 118, 58, 118, 68, 116); x.bezierCurveTo(62, 106, 56, 102, 48, 101); x.bezierCurveTo(38, 105, 30, 109, 22, 107); x.closePath(); x.fill(); },
  horn(x) { x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 100, 0, 7); x.stroke(); x.beginPath(); x.moveTo(74, 112); x.lineTo(112, 112); x.lineTo(176, 78); x.lineTo(176, 178); x.lineTo(112, 144); x.lineTo(74, 144); x.closePath(); x.fill(); }
};
function badge(kind) {
  return canvas(256, 256, x => { x.clearRect(0, 0, 256, 256); x.lineJoin = 'round';
    if (kind === 'crest') { const s = () => { x.beginPath(); x.moveTo(42, 40); x.quadraticCurveTo(128, 14, 214, 40); x.quadraticCurveTo(218, 150, 188, 190); x.quadraticCurveTo(160, 226, 128, 244); x.quadraticCurveTo(96, 226, 68, 190); x.quadraticCurveTo(38, 150, 42, 40); x.closePath(); }; s(); x.save(); x.clip(); x.fillStyle = '#d9b13a'; x.fillRect(0, 0, 256, 256); for (const [a, b] of [[128, 66], [30, 148]]) for (let i = 0; i < 3; i++) { x.fillStyle = i % 2 ? '#151416' : '#b3141f'; x.fillRect(a, b + i * 28, 98, 16); } x.fillStyle = '#d9b13a'; x.fillRect(84, 92, 88, 98); x.strokeStyle = '#6b4e10'; x.lineWidth = 5; x.strokeRect(86, 94, 84, 92); x.fillStyle = '#151416'; x.beginPath(); x.moveTo(108, 176); x.bezierCurveTo(112, 150, 100, 140, 112, 120); x.lineTo(120, 104); x.lineTo(146, 118); x.lineTo(140, 128); x.lineTo(130, 126); x.bezierCurveTo(144, 140, 150, 152, 144, 176); x.closePath(); x.fill(); x.font = '700 24px Overpass,sans-serif'; x.textAlign = 'center'; x.fillText('PORSCHE', 128, 58); x.restore(); s(); x.strokeStyle = '#8f6a14'; x.lineWidth = 8; x.stroke(); return; }
    if (kind === 'rose') { for (const [n, r, w, c] of [[10, 78, 34, '#c2183a'], [10, 56, 26, '#e0b21c'], [8, 34, 20, '#1f7a4a']]) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; x.fillStyle = c; x.beginPath(); x.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, w, w * .62, a, 0, 7); x.fill(); } x.fillStyle = '#f1f2f2'; x.beginPath(); x.arc(128, 128, 20, 0, 7); x.fill(); return; }
    const red = kind === 'hondar'; if (red) { x.fillStyle = '#b3101c'; poly(x, [[42, 50], [214, 50], [190, 208], [66, 208]]); x.fill(); } const k = red ? 'honda' : kind, f = ART[k], go = () => { if (f) return f(x); const w = { KIA: 214, HAVAL: 236, TOYOTA: 236, 'GT-R': 210, GTR: 200, SRT: 200, AGERA: 236, B: 110 }[k] || 200; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 150; x.font = `800 ${s}px Overpass,sans-serif`; s *= w / x.measureText(k).width; x.font = `800 ${s}px Overpass,sans-serif`; x.fillText(k, 128, 134); };
    x.save(); x.translate(0, 5); x.fillStyle = x.strokeStyle = 'rgba(0,0,0,.75)'; go(); x.restore(); x.fillStyle = x.strokeStyle = chrome(x, f ? 30 : 90, f ? 226 : 170); go(); if (k === 'GT-R') { x.fillStyle = '#d3222c'; x.fillRect(119, 118, 1, 1); } });
}

/* ---------- the wheel ---------- */
const slab = (f, na, nb) => { // closed skin from a function of (u, v), v goes round
  const p = [], uv = [], I = []; for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { p.push(...f(i / na, j / nb)); uv.push(i / na, j / nb); } for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const a = i * (nb + 1) + j, b = a + nb + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
export function wheel(id, WP, Wm, L, { rbox, tube }) {
  const S = steer(id), std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, side: THREE.DoubleSide, ...o }), mat = { hard: L.hard, silver: L.silver, gloss: L.gloss, carbon: std('#ffffff', { map: L.maps.carbon, roughness: .3 }), wood: std('#ffffff', { map: L.maps.wood, roughness: .22 }), leather: L.rim, plastic: L.hard, suede: std('#1b1c1e', { map: L.maps.cloth, roughness: 1 }), red: std('#a3121d', { roughness: .85, bumpMap: L.maps.grain, bumpScale: .9 }), wrap: std('#1f7a4a', { roughness: .45 }) };
  const r0 = S.r, rr = a => { if (S.race) { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return r0 * Math.min(1.02, .72 / Math.max(.001, (c ** 7 * .16 + s ** 7) ** (1 / 7))) * .98; } return r0 * (1 - S.flat * Math.max(0, Math.min(1, (-Math.sin(a) - .72) / .28))); };
  // the rim, in pieces where it changes material
  const piece = (a0, a1, m, k = 1, n = 96, rep = 14) => { const g = slab((u, v) => { const a = mix(a0, a1, u), q = v * 2 * PI, e = .002, R = rr(a), t = S.t * k * (1 + (S.rim === 'leather' || S.race ? .1 * Math.exp(-(((Math.abs(Math.abs(a - PI / 2 - 2 * PI * Math.round((a - PI / 2) / 2 / PI)) - 1.15)) / .16) ** 2)) : 0)), w = R + Math.cos(q) * t; return [Math.cos(a) * w, Math.sin(a) * w, Math.sin(q) * t * .94 + (e && 0)]; }, Math.round(n * Math.abs(a1 - a0) / 6.283) + 2, 14); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rep * Math.abs(a1 - a0) / 6.283, uv.getY(i) * 1.4); WP.add(m, g); };
  if (S.rim === 'wood') { piece(.62, PI - .62, mat.wood, 1, 96, 5); piece(PI + .75, 2 * PI - .75, mat.wood, 1, 96, 5); piece(-.75, .62, mat.leather, 1.03); piece(PI - .62, PI + .75, mat.leather, 1.03); for (const a of [.62, PI - .62, PI + .75, -.75]) piece(a - .012, a + .012, mat.silver, 1.07); }
  else if (S.race) { piece(-.98, .98, mat.suede); piece(PI - .98, PI + .98, mat.suede); for (const a of [.98, PI - .98]) { const g = new THREE.SphereGeometry(S.t, 16, 12); g.translate(Math.cos(a) * rr(a), Math.sin(a) * rr(a), 0); WP.add(mat.suede, g); } piece(PI + .98, 2 * PI - .98, mat.carbon, .62); }
  else if (S.rim === 'wrap') { const c = ['#c2183a', '#e0b21c', '#1f7a4a', '#f1f2f2'].map(c => std(c, { roughness: .5 })), n = 48; piece(0, 2 * PI, c[0]); for (let i = 0; i < n; i++) piece(i / n * 2 * PI, (i + .5) / n * 2 * PI, c[1 + i % 3], 1.05, 200); }
  else piece(0, 2 * PI, mat[S.rim]);
  if (S.mark) piece(PI / 2 - .055, PI / 2 + .055, std('#c8202a'), 1.05);
  if (S.st) { const m = std(S.st, { roughness: .8 }); for (let i = 0; i < 132; i++) { const a = i / 132 * 2 * PI; if (S.race && Math.abs(Math.cos(a)) < .56) continue; const R = rr(a) - S.t * .8, c = Math.cos(a), s = Math.sin(a), g = new THREE.BoxGeometry(.0013, .0052, .0011); g.rotateZ(a + (i % 2 ? .35 : -.35)); g.translate(c * R, s * R, S.t * .62); WP.add(m, g); } }
  // spokes, some with an opening
  for (const [deg, w0, w1, mn, hole] of S.sp) { const a = deg * PI / 180, c = Math.cos(a), s = Math.sin(a), R0 = Math.min(S.hub[0], S.hub[1]) * .72, R1 = rr(a) - S.t * .5, one = (o0, o1, i0, i1) => WP.add(mat[mn], slab((u, v) => { const r = mix(R0, R1, u), k = sm(0, 1, u), fl = .014 * sm(.78, 1, u), a0 = mix(o0, i0, k) - (o0 < 0 ? fl : 0), a1 = mix(o1, i1, k) + (o1 > 0 ? fl : 0), q = v * 2 * PI, x = (a0 + a1) / 2 + Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** .5 * (a1 - a0) / 2, z = Math.sin(q) * .0065 + mix(.012, 0, u); return [c * r - s * x, s * r + c * x, z]; }, 16, 16));
    if (!hole) one(-w0 / 2, w0 / 2, -w1 / 2, w1 / 2); else { const h = hole / 2; one(-w0 / 2, -h, -w1 / 2, -h * .9); one(h, w0 / 2, h * .9, w1 / 2); } }
  // horn pad with a nearly flat face
  const [hw, hh, pw, nar] = S.hub, body = (k, z0, d) => { const g = new THREE.SphereGeometry(1, 36, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = Math.max(1e-4, Math.hypot(x, y)), q = h / ((Math.abs(x) ** pw + Math.abs(y) ** pw) ** (1 / pw) || 1), f = Math.min(1, h) ** .55; const X = x / h * f * q, Y = y / h * f * q; p.setXYZ(i, X * hw * k * (1 - nar * Math.max(0, -Y)), Y * hh * k, z0 + Math.sign(z) * Math.abs(z) ** .7 * d); } g.computeVertexNormals(); const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, p.getX(i) * 11, p.getY(i) * 11); return g; };
  WP.add(S.pad === 'carbon' ? mat.carbon : S.rim === 'plastic' ? L.hard : L.dash, body(1, .008, .019)); if (S.ring) WP.add(L.silver, body(1.06, .008, .0125)); const zf = .0272;
  // buttons
  const at = (x, y, z, g, m) => { g.translate(x, y, z); WP.add(m, g); }, k = (r0 * .9 + hw) / 2;
  for (const s of [-1, 1]) {
    if (S.btn === 'duo') { at(s * k, 0, .014, rbox(.034, .036, .01, .004, 4), L.gloss); for (const d of [-.01, .01]) at(s * k, d, .0195, rbox(.02, .002, .002, .001, 1), L.silver); }
    if (S.btn === 'one' && s < 0) { at(-k, 0, .014, rbox(.028, .034, .01, .004, 4), L.gloss); for (const d of [-.009, 0, .009]) at(-k, d, .0195, rbox(.014, .002, .002, .001, 1), L.silver); }
    if (S.btn === 'oval') { const g = new THREE.CylinderGeometry(.017, .017, .008, 28); g.rotateX(PI / 2); g.scale(.95, 1.15, 1); at(s * k, .002, .0135, g, L.silver); const h = new THREE.CylinderGeometry(.0135, .0135, .01, 28); h.rotateX(PI / 2); h.scale(.95, 1.15, 1); at(s * k, .002, .0142, h, L.gloss); at(s * k, .002, .02, rbox(.008, .008, .002, .001, 1), L.silver); }
    if (S.btn === 'round') { for (const [x, y, r] of [[-.004, .011, .0075], [.006, -.01, .0075]]) { const g = new THREE.CylinderGeometry(r, r, .01, 24); g.rotateX(PI / 2); at(s * (k + x), y, .0145, g, L.gloss); const h = new THREE.TorusGeometry(r, .0009, 6, 28); at(s * (k + x), y, .0196, h, L.silver); } }
    if (S.btn === 'dial' && s > 0) { const g = new THREE.CylinderGeometry(.0145, .0155, .016, 28); g.rotateX(PI / 2); at(.056, -.066, .018, g, L.silver); at(.056, -.066, .0265, rbox(.004, .02, .002, .001, 1), L.red); }
    if (S.btn === 'race') { const c = ['#c8202a', '#e8c81c', '#2f7fd0', '#22a35a', '#f1f2f2', '#e06a10']; for (let i = 0; i < 4; i++) { const g = new THREE.CylinderGeometry(.0068, .0075, .009, 20); g.rotateX(PI / 2); at(s * (.036 + (i % 2) * .034), i < 2 ? .036 : -.034, zf + .003, g, std(c[(i + (s > 0 ? 3 : 0)) % 6], { roughness: .4 })); } }
    if (S.pdl) at(s * (r0 * .62), .034, -.022, rbox(.055, .038, .004, .002, 3), mat.carbon);
  }
  const bs = (S.at || 1) * { toyota: .058, TOYOTA: .086, suzuki: .052, honda: .046, hondar: .046, hyundai: .062, audi: .076, star: .058, pony: .068, crest: .056, KIA: .064, HAVAL: .082, 'GT-R': .062, horn: .05, rose: .092, GTR: .062, SRT: .062, AGERA: .07, B: .062 }[S.badge] || .06, t = new THREE.CanvasTexture(badge(S.badge)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = std('#ffffff', { map: t, transparent: true, roughness: .3, metalness: .15, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 }); m.userData.own = 1; const q = new THREE.Mesh(new THREE.PlaneGeometry(bs, bs), m); q.position.set(0, 0, zf + .0006); Wm.add(q); return S;
}
