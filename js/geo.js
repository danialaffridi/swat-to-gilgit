// Shared world model: the real route, elevation, rivers and buildings.
// Loaded by the page and by the terrain worker (both run the same code).
// World axes here: x = east, y = north, metres. h = elevation above sea level.
const T_MW = 0, T_HWY = 1, T_MTN = 2, T_KKH = 3, T_NEW = 4, T_GRAVEL = 5, T_CITY = 6, T_JEEP = 7;
const F_BRIDGE = 2, F_TUNNEL = 4, F_UNPAVED = 8;
const CH = 640;                       // terrain chunk size
const OPP = 17;                       // motorway: opposite carriageway offset

async function inflate(b64) {
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
  const st = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Int16Array(await new Response(st).arrayBuffer());
}
function unGrid(d, w, h, k) {
  const o = new Float32Array(w * h); let first = 0;
  for (let j = 0; j < h; j++) {
    let v = first += d[j * w]; o[j * w] = v * k;
    for (let i = 1; i < w; i++) { v += d[j * w + i]; o[j * w + i] = v * k; }
  }
  return o;
}
function unCurve(a0, a1, e, k) {
  const o = new Float64Array(e.length + 2); let a = a0, b = a1; o[0] = a * k; o[1] = b * k;
  for (let i = 0; i < e.length; i++) { const c = 2 * b - a + e[i]; a = b; b = c; o[i + 2] = c * k; }
  return o;
}
const sstep = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
function hash(i, j) { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
const lut = (K, s) => { for (let i = 1; i < K.length; i++) if (s < K[i][0]) return mix(K[i - 1][1], K[i][1], (s - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; };
// dryness along the route: green Swat, forest at Shangla, desert gorge at Chilas
const DRY = [[0, .5], [60, .45], [82, .35], [120, .22], [150, .08], [212, .15], [250, .32], [285, .6], [330, .82], [400, 1], [470, 1], [500, .95], [546, .86], [556, .8], [580, .88], [606, .62], [622, .45], [641, .34], [650, .6], [662, .7], [674, .5], [691, .78]];

// places to stop beside the road, on the left: [route index, kind (1 petrol pump, 2 chai dhaba), name, second name]
// hidden places (kind 4): where, and [half length, depth of the flat ground, depth of the gravel yard, solid parts]
const SPOTS = { chakdara: [8486, 32, 50, 13.5, [[-25, -2.2, 14, 49], [2.2, 25, 14, 49]]], shingardar: [10514, 26, 39, 11, [[-11, 13, 11.8, 36]]], ghalegay: [10714, 24, 13, 11.5, [[-15, 19, 11.8, 30]]], rajagira: [11322, 28, 36, 10.5, [[-23, 23, 10.6, 40]]], shangla: [17384, 24, 13, 9, [[-8, 8, 9.6, 30]]], dasu: [27760, 28, 18, 9, [[-8, 12, 9.4, 30]]],
  gorge: [30950, 22, 13, 13, [[-22, 22, 12, 16]]], shatial: [34508, 26, 19, 10, [[-18, 14, 10.8, 20]]], chilas: [41084, 27, 43, 12, [[-22, -1.6, 12.6, 44], [1.6, 22, 12.6, 44]]], tatta: [45722, 25, 19, 7.5, [[-12.5, 11.5, 7.8, 30]]], nanga: [48080, 22, 14, 14, [[-22, 22, 13, 17]]], three: [50052, 24, 19, 19, [[-6.2, 6.2, 6.8, 19.2]]],
  palai: [7620, 30, 27, 11.5, [[.2, 6.6, 7.8, 10.7], [7.5, 11, 9.3, 10], [-28, 28, 13.9, 26]]], bazira: [10156, 30, 35, 9.5, [[-27, -2.4, 9.4, 13.4], [2.4, 27, 9.4, 13.4], [-15, -2, 15, 33], [2, 15, 15, 33], [17, 26, 19, 28]]], fizagat: [12377, 32, 30, 9.5, [[-31, -2.4, 10, 10.9], [2.4, 31, 10, 10.9], [-31, 31, 28.8, 31]]], top: [16432, 22, 17, 12, [[-4.2, -2.4, 11.8, 13.4], [2.4, 4.2, 11.8, 13.4], [-19, -5, 13.1, 14], [5, 19, 13.1, 14], [10.6, 14.6, 8.5, 9.3], [-8.2, -6.6, 8.2, 9.8]]], samar: [31296, 28, 19, 9, [[-21.9, -14.1, 4.3, 6.9], [-7.6, 5, 11, 14.2], [5, 27, 17, 20]]],
  dam: [36472, 24, 14, 14, [[-24, 24, 13.2, 17]]], jeeps: [47003, 30, 22, 13, [[-10.5, 3, 5.8, 10.8], [9.2, 17.8, 13.4, 18.6]]], fruit: [53149, 25, 17, 9, [[-16.7, 16.5, 7.7, 11.2]]],
  raka: [61300, 28, 22, 12, [[-21, -9, 13.4, 19.6]]], baltit: [64021, 32, 50, 13, [[-24, -3, 14, 48], [3, 24, 14, 48]]], attabad: [66851, 30, 34, 17, [[-29, -3.2, 31.6, 33.6], [3.2, 29, 31.6, 33.6], [10.6, 19.6, 20.4, 25.6]]], hussaini: [67786, 24, 15, 11, []], cones: [68418, 24, 15, 12, [[-22, 22, 12.6, 15]]] };
const STOPS = [[1176, 1, 'MARKHOR PETROLEUM', 'Dobian Tuck Shop', 'Dobian Rest Area'], [3008, 1, 'KARAKORAM FUELS', 'Bakhshali Tuck Shop', 'Bakhshali Rest Area'], [5530, 1, 'INDUS PETROLEUM', 'Katlang Tuck Shop', 'Katlang Rest Area'], [7346, 1, 'MARKHOR PETROLEUM', 'Palai Tuck Shop', 'Palai Rest Area'], [8406, 1, 'KARAKORAM FUELS', 'Chakdara Tuck Shop'], [10448, 1, 'MARKHOR PETROLEUM', 'Barikot Tuck Shop'], [11084, 2, 'SWAT RIVER CHAI DHABA', 'River view'], [11910, 1, 'INDUS PETROLEUM', 'Mingora Tuck Shop'], [13890, 2, 'PEACH GARDEN DHABA', 'Swat valley view'], [14700, 1, 'KARAKORAM FUELS', 'Khwazakhela Tuck Shop'], [15486, 2, 'PINE TREE CHAI DHABA', 'Forest view'], [16508, 2, 'SHANGLA TOP CHAI DHABA', 'Mountain pass, 2,137 m'], [17854, 1, 'MARKHOR PETROLEUM', 'Alpuri Tuck Shop'], [18892, 2, 'PAHARI CHAI DHABA', 'Valley view'], [20628, 1, 'INDUS PETROLEUM', 'Besham Tuck Shop'], [22234, 2, 'ABASIN CHAI DHABA', 'Indus river view'], [24202, 1, 'KARAKORAM FUELS', 'Pattan Tuck Shop'], [25758, 2, 'KOHISTAN CHAI DHABA', 'Gorge view'], [28278, 1, 'MARKHOR PETROLEUM', 'Dasu Tuck Shop'], [30008, 2, 'SILK ROUTE CHAI DHABA', 'Gorge view'], [32740, 1, 'INDUS PETROLEUM', 'Sazin Tuck Shop'], [33682, 2, 'TRUCK STOP CHAI DHABA', 'Mountain view'], [35550, 1, 'KARAKORAM FUELS', 'Highway Tuck Shop'], [38704, 1, 'MARKHOR PETROLEUM', 'Highway Tuck Shop'], [39735, 2, 'DIAMER CHAI DHABA', 'Indus valley view'], [41264, 1, 'INDUS PETROLEUM', 'Chilas Tuck Shop'], [43344, 1, 'KARAKORAM FUELS', 'Highway Tuck Shop'], [45804, 2, 'NANGA PARBAT CHAI DHABA', 'Nanga Parbat side'], [46808, 1, 'MARKHOR PETROLEUM', 'Raikot Tuck Shop'], [48488, 2, 'APRICOT CHAI DHABA', 'Mountain view'], [49374, 2, 'THREE RANGES CHAI DHABA', 'Himalaya, Karakoram, Hindukush'], [50454, 1, 'INDUS PETROLEUM', 'Jaglot Tuck Shop'], [51622, 1, 'KARAKORAM FUELS', 'Highway Tuck Shop'], [52892, 2, 'GILGIT GATE CHAI DHABA', 'Mountain view'], [53840, 1, 'MARKHOR PETROLEUM', 'Gilgit Tuck Shop'], [55490, 1, 'INDUS PETROLEUM', 'Sultanabad Tuck Shop'], [58384, 2, 'RIVER BEND CHAI DHABA', 'Hunza River view'], [59561, 1, 'KARAKORAM FUELS', 'Chalt Tuck Shop'], [62743, 2, 'CHERRY GARDEN CHAI DHABA', 'Hunza valley view'], [63612, 1, 'MARKHOR PETROLEUM', 'Aliabad Tuck Shop'], [67238, 1, 'KARAKORAM FUELS', 'Gulmit Tuck Shop'], [68720, 1, 'INDUS PETROLEUM', 'Passu Tuck Shop'],
  // 3 = hotel: a yard with rooms, what one night costs at the end
  [12146, 3, 'SWAT VALLEY HOTEL', 'Garden and river air', '', 2500], [16186, 3, 'SHANGLA SNOW HOTEL', 'Warm rooms in the snow', '', 3000], [21970, 3, 'BESHAM RIVER HOTEL', 'Beside the Indus', '', 2000], [28096, 3, 'KOHISTAN HOTEL', 'Dasu, mountain rooms', '', 1800], [41664, 3, 'CHILAS DESERT HOTEL', 'Halfway on the KKH', '', 2200], [47694, 3, 'NANGA PARBAT HOTEL', 'Below the 8,126 m peak', '', 2800], [53400, 3, 'GILGIT VALLEY HOTEL', 'Rest before the road to Hunza', '', 3500], [64265, 3, 'HUNZA VALLEY HOTEL', 'Karimabad, below Ultar Sar', '', 4500]];

// bus stands (kind 6): where, and the name of the place
const STANDS = [[195, 'Karnal Sher Khan'], [1449, 'Dobian'], [2775, 'Bakhshali'], [4103, 'Sawal Dher'], [5025, 'Katlang'], [6071, 'Babuzai'], [7780, 'Palai'], [8145, 'Chakdara'], [8602, 'Thana'], [10247, 'Barikot'], [11004, 'Ghalegay'], [11412, 'Udigram'], [12008, 'Mingora'], [12908, 'Manglawar'], [13259, 'Charbagh'], [14543, 'Khwazakhela'], [16300, 'Shangla Top'], [17606, 'Alpuri'], [19067, 'Karora'], [20836, 'Besham'], [22818, 'Dubair'], [24616, 'Pattan'], [28152, 'Dasu'], [29825, 'Barseen'], [31381, 'Samar Nala'], [32853, 'Sazin'], [34706, 'Shatial'], [36952, 'Basha'], [39205, 'Thor'], [40436, 'Hodar'], [41399, 'Chilas'], [43032, 'Gini'], [44050, 'Gonar Farm'], [45654, 'Tatta Pani'], [46780, 'Raikot Bridge'], [48436, 'Bunji'], [49854, 'Jaglot'], [51593, 'Pari'], [53001, 'Minawar'], [54493, 'Gilgit'], [55242, 'Danyor'], [57164, 'Nomal'], [59462, 'Chalt'], [60384, 'Sikandarabad'], [61136, 'Ghulmet'], [62252, 'Murtazaabad'], [63671, 'Aliabad'], [63989, 'Karimabad'], [66653, 'Attabad Lake'], [67301, 'Gulmit'], [67960, 'Hussaini'], [68691, 'Passu']];

// ribs down a slope: stripes along (ax, ay) inside soft round cells that melt into each other. Gives height -1..1 and its slope per cell
const GU = [0, 0, 0];
function gully(x, y, ax, ay) {
  const ix = Math.floor(x), iy = Math.floor(y); let v = 0, u = 0, w = 0, t = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const qx = x - ix - i - .2 - .6 * hash(ix + i, iy + j), qy = y - iy - j - .2 - .6 * hash(iy + j + 57, ix + i); let k = 1 - (qx * qx + qy * qy) * .55; if (k <= 0) continue; k *= k * k; const m = (qx * ax + qy * ay) * 6.283, s = -Math.sin(m) * k; v += Math.cos(m) * k; u += s * ax; w += s * ay; t += k; }
  t = t || 1; GU[0] = v / t; GU[1] = u / t; GU[2] = w / t; return GU;
}

class Geo {
  // fairy = the jeep track to Fairy Meadows. It is kept behind the main road in the same lists, from index J0 on
  static async load(route, roads, fairy) {
    const g = new Geo(), r = route;
    g.x = unCurve(r.x[0], r.x[1], await inflate(r.x[2]), .1);
    g.y = unCurve(r.y[0], r.y[1], await inflate(r.y[2]), .1);
    g.z = unCurve(r.z[0], r.z[1], await inflate(r.z[2]), .05);
    g.f = await inflate(r.f); g.n = g.main = g.J0 = r.n; g.jat = -9999; if (fairy) g.addTrack(fairy); g.gx0 = r.gx0; g.gy0 = r.gy0;
    g.far = { ...r.far, h: unGrid(await inflate(r.far.h), r.far.nx, r.far.ny, 1) };
    g.tiles = new Map(); g.bld = new Map(); g.lt = null; g.lk = 0; g.secs = new Set();
    g.init(); g.addRoads(roads || []); return g;
  }
  addTrack(t) {
    const J = this.J0 = Math.ceil((this.main + 8) / 16) * 16, n = this.n = J + t.n; this.jat = t.at; this.jft = J + t.ft; const F = new Int16Array(n); F.set(this.f); this.f = F; for (const [a, b] of [[320, 324], [795, 798], [1368, 1372]]) for (let k = a; k <= b; k++) F[J + k] = F_BRIDGE; // log bridges over the gullies
    for (const k of ['x', 'y', 'z']) { const a = new Float64Array(n); a.set(this[k]); for (let i = this.main; i < n; i++) a[i] = t[k][Math.max(0, i - J)]; this[k] = a; }
  }
  jeep(i) { return i >= this.main; }
  // the same place counted on the main road: the whole jeep track belongs to its turning
  mi(i) { return i >= this.main ? this.jat : i; }
  init() {
    const n = this.n; this.rt = new Uint8Array(n); this.hw = new Float32Array(n); const w = new Float32Array(n);
    const W = [5.75, 4.3, 3.4, 3.6, 4.3, 3.5, 5.2];
    for (let i = 0; i < n; i++) {
      const km = i / 100; let t; if (i >= this.main) { this.rt[i] = T_JEEP; continue; }
      if (this.f[i] & 1) t = T_MW;
      else if (km < 145.6) t = (km > 116.5 && km < 123) ? T_CITY : T_HWY;
      else if (km < 209.5) t = T_MTN;
      else if (km < 469) t = T_KKH;
      else t = km > 541 && km < 553 || km > 635.3 && km < 638.6 ? T_CITY : T_NEW;
      w[i] = W[t];
      // worn stretches of the un-rebuilt KKH; the long gravel run at Tatta Pani comes from the map data
      if (this.f[i] & F_UNPAVED) t = T_GRAVEL;
      else if ((t === T_KKH && hash(i / 9 | 0, 77) < .13) || (t === T_MTN && hash(i / 6 | 0, 78) < .05)) if (!(this.f[i] & 6)) t = T_GRAVEL;
      this.rt[i] = t;
    }
    for (let i = 0; i < n; i++) { let a = 0, c = 0; for (let k = -4; k <= 4; k++) { const j = i + k; if (j >= 0 && j < this.main) { a += w[j]; c++; } } this.hw[i] = a / c; }
    for (let i = this.main; i < n; i++) { const k = i - this.J0; this.hw[i] = 1.95 + 4.6 * (1 - sstep(3, 11, k)) + 3.6 * sstep(-26, -18, i - n) + .5 * noise(k / 7, 3) + (hash(Math.floor(k / 22), 41) < .5 ? 1.3 * sstep(2.5, 0, Math.abs(k % 22 - 11)) : 0); } // a wide mouth at the highway, passing places, a yard at the top
    // half length, depth, and what is solid there: [from, to along the road, from, to away from the edge]
    this.stops = STOPS.map(([i, k, n, m, rest, cost]) => ({ i, k, n, m, rest, cost, px: rest ? 42 : 0, hl: rest ? 76 : k === 1 ? 36 : k === 3 ? 30 : 28, D: rest ? 40 : k === 1 ? 27 : k === 3 ? 28 : 19, box: rest ? [[35.8, 48.2, 7.9, 9.1], [35.8, 48.2, 13.9, 15.1], [28, 55, 21, 27], [-44, 4, 28.5, 39], [-70, -57, 28.5, 39], [9, 21, 31, 38], [-45, 14, 5.6, 11.4], ...[-37.5, -28.5, -19.5, -10.5, -4.5].map(u => [u - 1, u + 1, 21, 25.8])] : k === 1 ? [[-6.2, 6.2, 7.9, 9.1], [-6.2, 6.2, 13.9, 15.1], [-14, 13, 21, 27]] : k === 3 ? [[-19, 11, 16, 27], [15, 17, 17.5, 22.3], [18.6, 20.6, 17.5, 22.3], [-26, -23.2, 11.6, 14.4]] : [[-19, -4, 12.6, 18.4], [15, 24.2, 13, 15.8]] }));
    for (const id in SPOTS) { const [i, hl, D, pk, box] = SPOTS[id]; this.stops.push({ i, k: 4, id, n: id, hl, D, pk, px: 0, box }); }
    for (const [i, n] of STANDS) this.stops.push({ i, k: 6, n, hl: 24, D: 9.4, px: 0, box: [[-7.2, 7.2, 8, 8.7], [-6.9, -6.5, 5.6, 6], [6.5, 6.9, 5.6, 6], [10.6, 13.4, 6.6, 8.8]] });
    this.bz = new Uint8Array(n); this.sp = new Uint8Array(n); this.stops.forEach((s, q) => { for (let i = s.i - s.hl / 10 - 3 | 0; i <= s.i + s.hl / 10 + 4; i++) this.sp[i] = q + 1; });
    PASS[0] = this.x[16430]; PASS[1] = this.y[16430]; this.hash = new Map();
    for (let i = 0; i < n - 1; i++) { if (i >= this.main - 1 && i < this.J0) continue; const k = this.key(Math.floor(this.x[i] / 64), Math.floor(this.y[i] / 64)); let a = this.hash.get(k); if (!a) this.hash.set(k, a = []); a.push(i); }
    // coarse dryness grid
    const F = this.far, D = this.dry = { s: 6000, nx: Math.ceil(F.nx * F.s / 6000) + 1, ny: Math.ceil(F.ny * F.s / 6000) + 1 };
    D.v = new Float32Array(D.nx * D.ny);
    for (let j = 0; j < D.ny; j++) for (let i = 0; i < D.nx; i++) {
      const X = F.x0 + i * D.s, Y = F.y0 + j * D.s; let a = 0, b = 0;
      for (let k = 0; k < this.main; k += 100) { const q = (this.x[k] - X) ** 2 + (this.y[k] - Y) ** 2 + 1e6, w2 = 1 / (q * q); a += w2 * lut(DRY, k / 100); b += w2; }
      D.v[j * D.nx + i] = a / b;
    }
  }
  // the paved yard of a pump or dhaba: metres from a point (route place s, sideways lat) to it, 0 on it
  yard(s, lat) { const i = Math.round(s), q = this.sp[i]; if (!q) return 99; const p = this.stops[q - 1], u = Math.abs(s - p.i) * 10 - p.hl, l = -lat - this.hw[i]; return Math.max(0, Math.hypot(Math.max(0, u), Math.max(0, l - p.D, -l))); }
  // houses near the road stand in straight rows along it, wall to wall like a real bazaar, in place of the loose spots on the map
  rows(L) {
    const out = [], C = [[[], []], [[], []]], PI = Math.PI;
    for (const b of L) {
      if (!this.nearest(b[0] / 2, b[1] / 2, 64)) { out.push(b); continue; } const i = Math.round(this.ns), hw = this.hw[i], d = this.nd - hw; { const q = this.sp[i], y = this.yard(this.ns, this.nlat); if (y < 14 || q && this.nlat < 0 && this.stops[q - 1].k > 1 && y < 60) continue; } if (this.f[i] & 7 || d > 40) { out.push(b); continue; }
      let a = b[4] * PI / 180 - Math.atan2(this.y[i + 1] - this.y[i], this.x[i + 1] - this.x[i]); const along = Math.abs(Math.cos(a)) > .707, m = b[5] % 10 === 1; C[this.nlat > 0 ? 1 : 0][0].push({ s: this.ns * 10, b, w: Math.max(m ? 12 : 7, Math.min(20, (along ? b[2] : b[3]) / 2)), d: Math.max(m ? 11 : 7, Math.min(13, (along ? b[3] : b[2]) / 2)) });
    }
    for (const q of [0, 1]) for (const r of [0, 1]) {
      const A = C[q][r].sort((a, b) => a.s - b.s), sd = q ? 1 : -1; let cur = -1e9, run = 0, put = [];
      const free = (c, w, d) => { const o = this.at(c / 10), i = Math.round(c / 10), l0 = o.hw + (r ? 24 : 5.5); if (o.f & 7 || i < 3 || i > this.n - 6 || this.yard(c / 10, sd * -9e3) < 9 || this.sp[i] && sd < 0) return null; for (const [u, v] of [[-w / 2, l0], [w / 2, l0], [-w / 2, l0 + d], [w / 2, l0 + d], [0, l0 + d / 2]]) { const x = o.x + o.dx * u + o.dy * sd * v, y = o.y + o.dy * u - o.dx * sd * v; if (this.nearest(x, y) && this.nd < this.hw[Math.round(this.ns)] + 4) return null; if (this.near2(x, y) && this.ed < 2.5) return null; this.water(x, y); if (this.wl > -900 && this.wd < 5) return null; if (Math.abs(this.dem(x, y) - o.z) > (r ? 12 : 9)) return null; } const l = sd * (l0 + d / 2); return [o.x + o.dy * l, o.y - o.dx * l, Math.atan2(o.dy, o.dx)]; };
      for (const h of A) {
        let a = Math.max(cur + .25, h.s - h.w / 2); if (a - cur < 15) a = cur + .25; if (run > 75) { a = Math.max(a, cur + 5); run = 0; } if (a - h.s > 34) { if (!r) C[q][1].push(h); continue; }
        let p = null; for (let t = 0; t < 5 && !p; t++) { p = free(a + h.w / 2, h.w, h.d); if (!p) a += 4; } if (!p) continue;
        if (a - cur > 6) { put.forEach(e => e[7] = put.length); put = []; run = 0; } run += h.w; cur = a + h.w; if (!r) for (let i = a / 10 - .8 | 0; i <= cur / 10 + .8; i++) this.bz[i] |= q ? 2 : 1;
        const e = [p[0] * 2, p[1] * 2, h.w * 2, h.d * 2, p[2] * 180 / PI, h.b[5], r ? 2 : 1, 0]; put.push(e); out.push(e);
      }
      put.forEach(e => e[7] = put.length);
    }
    return out;
  }
  // interchange ramps, overpasses and side roads: [half width, isRamp, near from, near to, dx dy dz ..., bridge points]
  addRoads(L) { // the motorway runs without interchanges: its ramps, crossings and side roads are left out
    L = L.filter(r => r[2] > 8300 && r[2] < 14650 && !r[1]); // in the mountains there is one road only
    this.ex = L.map(r => { const n = r[4].length / 3, e = { hw: r[0], link: r[1], i0: r[2], i1: r[3], n, x: new Float64Array(n), y: new Float64Array(n), z: new Float64Array(n), b: new Uint8Array(n) }; let a = 0, b = 0, c = 0; for (let k = 0; k < n; k++) { e.x[k] = (a += r[4][k * 3]) / 10; e.y[k] = (b += r[4][k * 3 + 1]) / 10; e.z[k] = (c += r[4][k * 3 + 2]) / 10; } for (const k of r[5]) e.b[k] = 1; return e; });
    this.eh = new Map(); this.ex.forEach((e, q) => { for (let k = 0; k < e.n - 1; k++) { const c = this.key(Math.floor(e.x[k] / 64), Math.floor(e.y[k] / 64)); let a = this.eh.get(c); if (!a) this.eh.set(c, a = []); a.push(q, k); } });
  }
  // nearest extra road by distance to its edge; zr = only levels within 4.5 m of this height; solid = skip bridges
  // is there a barrier on this side (s = -1 left, 1 right) of the road here? 1 none, 2 steel rail, 3 painted wall. It follows the real land: a drop, the river, the outside of a sharp bend
  bar(i, s) {
    const n = this.main; if (i < 8 || i > n - 9 || s > 0 && Math.abs(i - this.jat + 3) < 9) return 1; this.bc ||= [new Uint8Array(n), new Uint8Array(n), new Uint8Array(n), new Uint8Array(n)]; const C = this.bc[s > 0 ? 1 : 0]; if (C[i]) return C[i]; if (s < 0 && this.yard(i, -this.hw[i]) < 9) return C[i] = 1;
    const R = this.bc[s > 0 ? 3 : 2], raw = j => { if (R[j]) return R[j]; const o = this.at(j), P = l => [o.x + o.dy * l * s, o.y - o.dx * l * s]; if (!this.tile(Math.floor((o.x - this.gx0) / 40), Math.floor((o.y - this.gy0) / 40))) return 0; if (o.f & 7) return R[j] = 1; const a = P(o.hw + 9), b = P(o.hw + 17), f1 = o.z - this.height(a[0], a[1]), f2 = o.z - this.height(b[0], b[1]), f = Math.max(f1, f2 * .62); this.water(b[0], b[1]); const river = this.wl > -900 && this.wd < 12 && f2 > 1.2;
      const p = this.at(j - 3), q = this.at(j + 3), bend = (p.dx * q.dy - p.dy * q.dx) * s, city = o.t === T_CITY; return R[j] = f > (city ? 4 : 2.3) || river || bend > .3 && f > .9 ? f > 7 ? 3 : 2 : 1; };
    let c = 0, near = 0, deep = 0; for (let k = -7; k <= 7; k++) { const r = raw(i + k); if (!r) return 1; if (r > 1) { c++; if (Math.abs(k) < 4) near = 1; if (r > 2 && Math.abs(k) < 4) deep = 1; } }
    const o = this.at(i), l = s * (o.hw + 1), X = o.x + o.dy * l, Y = o.y - o.dx * l; if (o.f & 7 || o.f & F_UNPAVED || !near || c < 4 && !deep || this.near2(X, Y, o.z) && this.ed < 1.4 || this.near2(X + o.dy * l, Y - o.dx * l, o.z) && this.ed < .9) return C[i] = 1;
    const km = i / 100; return C[i] = km < 145.6 || km > 469 ? 2 : hash(i / 160 | 0, km < 209.5 ? 611 : 612) < .36 ? 2 : 3;
  }
  // ramps: a rail wherever the ramp stands above the land, open where it meets another road
  rails(e) {
    if (e.rl) return e.rl; const n = e.n, r = e.rl = new Uint8Array(n * 2); if (!e.link) return r;
    for (let k = 1; k < n - 1; k++) { const dx = e.x[k + 1] - e.x[k - 1], dy = e.y[k + 1] - e.y[k - 1], L = Math.hypot(dx, dy) || 1; for (const s of [-1, 1]) { const f = l => [e.x[k] + dy / L * s * l, e.y[k] - dx / L * s * l], a = f(e.hw + 7), b = f(e.hw + .6), c = f(e.hw + 4); if (e.b[k]) { r[k * 2 + (s > 0)] = 2; continue; } if (e.z[k] - this.height(a[0], a[1]) < 1.3) continue;
      let clear = true; for (const p of [b, c]) { this.nearest(p[0], p[1]); const i = Math.round(this.ns), w = this.hw[i] + 1.6, mw = this.f[i] & 1; if (Math.abs(this.nz - e.z[k]) < 4 && (Math.abs(this.nlat) < w || mw && Math.abs(this.nlat - OPP) < w)) clear = false; if (this.near2(p[0], p[1], e.z[k], false, e) && this.ed < 1.4) clear = false; } if (clear) r[k * 2 + (s > 0)] = 1; } }
    for (let k = 1; k < n - 1; k++) for (const s of [0, 1]) if (r[k * 2 + s] === 1 && !r[k * 2 - 2 + s] && !r[k * 2 + 2 + s]) r[k * 2 + s] = 0; return r;
  }
  railHit(x, y, z, side) {
    if (!this.near2(x, y, z)) return null; const e = this.ee, k = this.ek; if (!e.link) return null; const r = this.rails(e), dx = e.x[k + 1] - e.x[k], dy = e.y[k + 1] - e.y[k], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, lat = (x - e.x[k]) * uy - (y - e.y[k]) * ux, s = lat > 0 ? 1 : -1, j = s > 0 ? 1 : 0; if (!r[k * 2 + j] || !r[k * 2 + 2 + j]) return null;
    const over = Math.abs(lat) - (e.hw + .5 - side); return over > 0 && over < 1.5 ? { x: ux, y: uy, nx: -uy * s, ny: ux * s, over } : null;
  }
  near2(x, y, zr, solid, skip) {
    this.ed = 1e6; const cx = Math.floor(x / 64), cy = Math.floor(y / 64);
    for (let a = cx - 1; a <= cx + 1; a++) for (let b = cy - 1; b <= cy + 1; b++) { const L = this.eh.get(this.key(a, b)); if (!L) continue;
      for (let q = 0; q < L.length; q += 2) { const e = this.ex[L[q]], k = L[q + 1]; if (e === skip) continue; if (solid && (e.b[k] || e.b[k + 1])) continue; const dx = e.x[k + 1] - e.x[k], dy = e.y[k + 1] - e.y[k]; let t = ((x - e.x[k]) * dx + (y - e.y[k]) * dy) / (dx * dx + dy * dy || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(x - e.x[k] - dx * t, y - e.y[k] - dy * t) - e.hw; if (d >= this.ed) continue; const z = mix(e.z[k], e.z[k + 1], t); if (zr !== undefined && Math.abs(z - zr) > 4.5) continue; this.ed = d; this.ee = e; this.ek = k; this.ez = z; this.eb = e.b[k]; } }
    return this.ed < 1e5;
  }
  key(i, j) { return (i + 8192) * 16384 + j + 8192; }
  async addSec(id, rows) {
    if (this.secs.has(id)) return; 
    const open = await Promise.all(rows.map(r => r.k ? Promise.all([inflate(r.h), ...(r.l ? [inflate(r.l), inflate(r.d)] : [])]) : null)); if (this.secs.has(id)) return; // all at once: one after the other took one picture each on a slow computer
    for (const [n, r] of rows.entries()) {
      if (r.k) {
        const [h, l, d] = open[n], t = { h: unGrid(h, 33, 33, .25) };
        if (l) { t.l = unGrid(l, 33, 33, .25); t.d = unGrid(d, 33, 33, 1); }
        this.tiles.set(this.key(r.k[0], r.k[1]), t);
      } else for (const b of this.rows(r.b)) {
        const k = this.key(Math.floor(b[0] / 2 / CH), Math.floor(b[1] / 2 / CH)); let a = this.bld.get(k); if (!a) this.bld.set(k, a = []); a.push(b);
      }
    }
    this.lk = -1; this.secs.add(id);
  }
  dryAt(x, y) { // above the bare gorge at Raikot the trees begin, and the meadow is green
    const d = this.dry0(x, y); if (this.J0 === this.main) return d; const m = 1 - sstep(3500, 8500, Math.hypot(x - 117400, Math.max(0, y - 39000, 32500 - y))); if (m <= 0) return d;
    return mix(d, lut([[0, 1], [1700, .97], [2250, .8], [2600, .42], [2950, .16], [3300, .1], [3700, .3], [9000, .6]], this.dem(x, y)), m);
  }
  dry0(x, y) {
    const D = this.dry, u = (x - this.far.x0) / D.s, v = (y - this.far.y0) / D.s; const i = Math.max(0, Math.min(D.nx - 2, u | 0)), j = Math.max(0, Math.min(D.ny - 2, v | 0)), k = j * D.nx + i;
    return mix(mix(D.v[k], D.v[k + 1], u - i), mix(D.v[k + D.nx], D.v[k + D.nx + 1], u - i), v - j);
  }
  farH(x, y) {
    const F = this.far, u = (x - F.x0) / F.s, v = (y - F.y0) / F.s;
    const i = Math.max(0, Math.min(F.nx - 2, Math.floor(u))), j = Math.max(0, Math.min(F.ny - 2, Math.floor(v))), k = j * F.nx + i, a = Math.min(1, Math.max(0, u - i)), b = Math.min(1, Math.max(0, v - j));
    return mix(mix(F.h[k], F.h[k + 1], a), mix(F.h[k + F.nx], F.h[k + F.nx + 1], a), b);
  }
  tile(i, j) { const k = this.key(i >> 5, j >> 5); if (k !== this.lk) { this.lk = k; this.lt = this.tiles.get(k); } return this.lt; }
  cell(i, j) { const t = this.tile(i, j); return t ? t.h[(j & 31) * 33 + (i & 31)] : this.farH(this.gx0 + i * 40, this.gy0 + j * 40); }
  dem(x, y) {
    const u = (x - this.gx0) / 40, v = (y - this.gy0) / 40, i = Math.round(u), j = Math.round(v), f = u - i, g = v - j;
    const a = .5 * (.5 - f) ** 2, b = .75 - f * f, c = .5 * (.5 + f) ** 2, p = .5 * (.5 - g) ** 2, q = .75 - g * g, r = .5 * (.5 + g) ** 2;
    return p * (a * this.cell(i - 1, j - 1) + b * this.cell(i, j - 1) + c * this.cell(i + 1, j - 1)) + q * (a * this.cell(i - 1, j) + b * this.cell(i, j) + c * this.cell(i + 1, j)) + r * (a * this.cell(i - 1, j + 1) + b * this.cell(i, j + 1) + c * this.cell(i + 1, j + 1));
  }
  // river: sets this.wd (signed distance to the bank) and this.wl (water level)
  water(x, y) {
    const u = (x - this.gx0) / 40, v = (y - this.gy0) / 40, i = Math.floor(u), j = Math.floor(v), t = this.tile(i, j);
    if (!t || !t.l) { this.wd = 60; this.wl = -999; return; }
    const k = (j & 31) * 33 + (i & 31), a = u - i, b = v - j;
    this.wd = mix(mix(t.d[k], t.d[k + 1], a), mix(t.d[k + 33], t.d[k + 34], a), b);
    this.wl = mix(mix(t.l[k], t.l[k + 1], a), mix(t.l[k + 33], t.l[k + 34], a), b);
  }
  // Attabad Lake: still, deep blue-green water at one level
  lake(x, y, z) { return Math.abs(z - 2425) < .8 && x > 138200 && x < 144200 && y > 132500 && y < 144200; }
  // running water at this spot: distance to the bank (0 = over the water) and level; null when there is none
  stream(x, y) { this.water(x, y); return this.wl > -900 && this.wd < 45 ? { d: Math.max(0, this.wd), z: this.wl } : null; }
  // nearest road point. Sets nd (distance), ns (index, fractional), nlat (signed, right +), nz; and second branch md, mz for hairpins
  nearest(x, y, R = 64) {
    const cx = Math.floor(x / 64), cy = Math.floor(y / 64), q = Math.ceil(R / 64); let bd = 1e12, bi = -1, bt = 0, sd = 1e12, si = -1, st = 0;
    const X = this.x, Y = this.y;
    for (let a = cx - q; a <= cx + q; a++) for (let b = cy - q; b <= cy + q; b++) {
      const L = this.hash.get(this.key(a, b)); if (!L) continue;
      for (const i of L) {
        const dx = X[i + 1] - X[i], dy = Y[i + 1] - Y[i]; let t = ((x - X[i]) * dx + (y - Y[i]) * dy) / (dx * dx + dy * dy); t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = x - X[i] - dx * t, ey = y - Y[i] - dy * t, d = ex * ex + ey * ey;
        if (d < bd) { if (bi >= 0 && Math.abs(i - bi) > 5) { sd = bd; si = bi; st = bt; } bd = d; bi = i; bt = t; }
        else if (d < sd && Math.abs(i - bi) > 5) { sd = d; si = i; st = t; }
      }
    }
    if (bi < 0) { this.nd = 1e6; this.ns = -1; return false; }
    if (si >= 0 && Math.abs(si - bi) <= 5) si = -1;
    const dx = X[bi + 1] - X[bi], dy = Y[bi + 1] - Y[bi];
    this.nd = Math.sqrt(bd); this.ns = bi + bt; this.nlat = ((x - X[bi]) * dy - (y - Y[bi]) * dx) / Math.hypot(dx, dy); this.nz = mix(this.z[bi], this.z[bi + 1], bt);
    this.md = si >= 0 ? Math.sqrt(sd) : 1e6; this.mz = si >= 0 ? mix(this.z[si], this.z[si + 1], st) : 0; this.mj = si;
    return true;
  }
  // how strongly the road is cut into the mountain here, 0 to 1: s = 1 right, 0 left; up = rock wall above the road, else the drop below it
  cliff(i, s, up) {
    const q = (s ? 1 : 0) + (up ? 2 : 0), C = (this.cc ||= [0, 1, 2, 3].map(() => new Float32Array(this.main).fill(-1)))[q], v = C[i]; if (v >= 0) return v; const R = (this.cr ||= [0, 1, 2, 3].map(() => new Float32Array(this.main).fill(-1)))[q], D = s ? 1 : -1;
    const raw = j => { if (R[j] >= 0) return R[j]; if (this.f[j] & 7 || this.sp[j] || this.bz[j] || this.rt[j] === T_CITY || Math.abs(j - this.jat) < 40) return R[j] = 0; const o = this.at(j), d = this.farH(o.x + o.dy * D * 70, o.y - o.dx * D * 70) - o.z, k = sstep(16550, 16900, j) * (j < 30000 ? 1 : mix(1, .55, sstep(30000, 31000, j))) * (1 - sstep(45600, 46400, j)); return R[j] = k * (up ? sstep(6, 26, d) : sstep(6, 26, -d)); };
    let a = 0; for (let k = -5; k <= 5; k++) { let m = 1; for (let t = -4; t <= 4; t++) m = Math.min(m, raw(Math.max(2, Math.min(this.main - 4, i + k + t)))); a += m; } return C[i] = a / 11;
  }
  // full terrain height. sink lowers the ground under the road for coarse meshes
  height(x, y, sink = 0) {
    let h = this.dem(x, y);
    const gx = (this.dem(x + 24, y) - h) / 24, gy = (this.dem(x, y + 24) - h) / 24, sl = Math.min(1.2, Math.abs(gx) + Math.abs(gy));
    const near = this.nearest(x, y); let nd = near ? this.nd : 1e6; const ns = this.ns, nlat = this.nlat;
    const am = sl * sstep(4, 60, nd);
    if (am > .02) { // water has cut the slopes into ribs and gullies that run downhill, small ones branching off big ones; bands of hard rock stand out as ledges
      const l = Math.hypot(gx, gy) || 1, k = 1.35 * sstep(.12, .5, l), a = gully(x / 118, y / 118, -gy / l * k, gx / l * k), g1 = gx + a[1] * .5, g2 = gy + a[2] * .5, h1 = a[0], l2 = Math.hypot(g1, g2) || 1, b = gully(x / 43 + 7, y / 43, -g2 / l2 * k, g1 / l2 * k), hb = b[0], c = gully(x / 17, y / 17 + 3, -g2 / l2 * k, g1 / l2 * k)[0];
      const crag = sstep(.5, .95, sl); h += am * (h1 * 15 + hb * 6.5 + (noise(x / 71 + 9, y / 71) - .5) * 14) + sl * sstep(8, 30, nd) * (c * 1.9 + (noise(x / 7, y / 7) - .5) * 2.2);
      if (crag > 0) { const w = 17 + 9 * noise(x / 300, y / 300 + 5), t = (h + (noise(x / 90, y / 90) - .5) * 30) / w, q = t - Math.floor(t); h += (sstep(.3, .75, q) - q) * w * .42 * crag * sstep(14, 60, nd) * sstep(.35, .6, noise(x / 160 + 3, y / 160)); }
    }
    this.water(x, y); const wd = this.wd, wl = this.wl; this.shore = wd;
    if (wd < 34 && wl > -900) { h = mix(h, wl + 1.2 + Math.max(0, wd) * .12, 1 - sstep(4, 34, wd)); if (wd < 3) h = Math.min(h, wl + 1.2 - Math.min(5, (3 - wd) * .45)); }
    if (near && nd > 5 && nd < 62 && ns > 16500 && ns < 46500) { // rock walls and drops beside the mountain road
      const i = Math.round(ns), s = nlat > 0 ? 1 : 0, e = nd - this.hw[i], u = this.cliff(i, s, 1), w = this.cliff(i, s, 0), t = (1 - sstep(34, 57, e)) * sstep(24, 58, this.md) * sstep(16, 40, wl > -900 ? wd : 99); if (t > 0 && u + w > 0) h += t * (u * sstep(5, 15, e) * (5 + 17 * noise(x / 46, y / 46) + 5 * noise(x / 13, y / 13)) - w * sstep(4, 17, e) * (3 + 9 * noise(x / 40 + 9, y / 40)));
    }
    this.rd = nd; this.tun = 0; let me = 99;
    if (near && nd < 62) {
      const i = Math.round(ns), f = this.f[i], hw = this.hw[i], mw = f & 1;
      let e = mw ? Math.abs(nlat - OPP / 2) - OPP / 2 - hw : nd - hw; if (mw) nd = Math.min(nd, Math.max(0, e + hw));
      if (f & F_BRIDGE) { if (e < 12) h = Math.min(h, this.nz - 5 - sink); }
      else if (f & F_TUNNEL) { this.tun = e < 5 ? 1 : 0; h = Math.max(h, this.nz + mix(11, 0, sstep(14, 45, e))); }
      else {
        if (this.sp[i]) e = Math.min(e, this.yard(ns, nlat)); let tz = this.nz, cap = 1e9; const u = Math.max(.3, e - 2.4);
        if (this.md < 62 && !(this.f[this.mj] & 6)) { const v = Math.max(.3, this.md - this.hw[this.mj] - 2.4), a = 1 / (u * u), b = 1 / (v * v); tz = (tz * a + this.mz * b) / (a + b); if (i >= this.main || this.mj >= this.main) cap = Math.max(this.nz, this.mz) + Math.min(u, v) * .7; }
        const up = h > tz, jp = i >= this.main, bl = jp ? Math.max(5, Math.min(26, Math.abs(h - tz) * (up ? .42 : .5))) : mw ? 26 : up ? 13 : 17, t = jp ? sstep(1.6 + sink * 3, 1.6 + bl + sink * 3, e) : sstep(2.4 + sink * 3, 2.4 + bl + sink * 3, e);
        h = mix(tz - (jp ? .12 : .32) - sink, h, t) + (up ? t * (1 - t) * (h - tz) * .5 * noise(x / 6, y / 6) : 0); if (h > cap) h = cap + (h - cap) * .12;
      }
      this.rd = Math.max(0, e); if (e > 1 && e < 21 && !mw && this.bz[i] & (nlat > 0 ? 2 : 1)) this.rd = Math.min(e, 2.2); if (!(f & F_BRIDGE)) me = f & F_TUNNEL ? 0 : e;
    }
    if (me > 1.2 && this.near2(x, y, undefined, true) && this.ed < 24) { const d = this.ed; h = mix(h, this.ez - .35 - sink, (1 - sstep(2 + sink * 3, 15 + sink * 3, d)) * sstep(1.2, 4, me)); this.rd = Math.min(this.rd, Math.max(0, d)); }
    return h;
  }
  // smooth position on the centre line at index s (10 m steps)
  at(s, o = {}) {
    s = s < this.main ? Math.max(1, Math.min(this.main - 3.001, s)) : Math.max(this.J0 + 1, Math.min(this.n - 3.001, s)); const i = Math.floor(s), t = s - i, t2 = t * t, t3 = t2 * t;
    const a = .5 * (-t + 2 * t2 - t3), b = .5 * (2 - 5 * t2 + 3 * t3), c = .5 * (t + 4 * t2 - 3 * t3), d = .5 * (t3 - t2);
    const a1 = .5 * (-1 + 4 * t - 3 * t2), b1 = .5 * (-10 * t + 9 * t2), c1 = .5 * (1 + 8 * t - 9 * t2), d1 = .5 * (3 * t2 - 2 * t);
    const { x, y, z } = this;
    o.x = a * x[i - 1] + b * x[i] + c * x[i + 1] + d * x[i + 2]; o.y = a * y[i - 1] + b * y[i] + c * y[i + 1] + d * y[i + 2]; o.z = mix(z[i], z[i + 1], t);
    let dx = a1 * x[i - 1] + b1 * x[i] + c1 * x[i + 1] + d1 * x[i + 2], dy = a1 * y[i - 1] + b1 * y[i] + c1 * y[i + 1] + d1 * y[i + 2]; const l = Math.hypot(dx, dy);
    o.dx = dx / l; o.dy = dy / l; o.g = (z[i + 1] - z[i]) / 10; o.hw = mix(this.hw[i], this.hw[i + 1], t); o.i = i; o.f = this.f[i]; o.t = this.rt[i];
    return o;                                     // right-hand side vector = (dy, -dx)
  }
}

/* ---------- colours and plants ---------- */
const LIN = new Uint8Array(256); for (let i = 0; i < 256; i++) LIN[i] = Math.round(255 * Math.pow(i / 255, 2.2));
const mixc = (o, c, t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; o[0] += (c[0] - o[0]) * t; o[1] += (c[1] - o[1]) * t; o[2] += (c[2] - o[2]) * t; };
const FIELD = [[112, 126, 72], [98, 116, 66], [146, 144, 88], [168, 150, 100], [128, 114, 82], [106, 124, 74], [138, 140, 84]];
function forest(x, y, h, dry) {
  const p = noise(x / 210 + 40, y / 210) * .6 + noise(x / 60, y / 60 + 7) * .4;
  const wet = (1 - sstep(.15, .5, dry)) * sstep(1350, 1750, h) * (1 - sstep(3250, 3550, h)) * sstep(.25, .45, p);
  const high = sstep(.3, .6, dry) * sstep(2500, 2900, h) * (1 - sstep(3500, 3800, h)) * sstep(.45, .6, p) * .8;
  return Math.max(wet, high);
}
const PASS = [0, 0]; // where Shangla Top is: snow lies there in winter, not down in the valleys
const MIX = [0, 0, 0, 0]; // how much grass, rock, snow and river pebbles paint() found; the rest is bare earth
// mustard in flower: some of the flat fields of the valley are yellow in spring
const mustard = (x, y) => { const u = x * .94 + y * .34, v = y * .94 - x * .34; return hash(Math.floor(u / 46) + 31, Math.floor(v / 74) - 17) < .24; };
function paint(o, x, y, h, sl, dry, shore, rd) {
  const a = noise(x / 130, y / 130), b = noise(x / 21, y / 21);
  o[0] = 118; o[1] = 126; o[2] = 72; mixc(o, [134, 122, 82], a * .9);
  const d = sstep(.3, .85, dry); mixc(o, [150, 136, 116], d); if (d > 0) mixc(o, [118, 107, 95], d * a * .8);
  if (sl < .1 && h < 1700 && rd > 7 && shore > 25) {
    const u = x * .94 + y * .34, v = y * .94 - x * .34, k = hash(Math.floor(u / 46), Math.floor(v / 74)); const t = (1 - sstep(.05, .1, sl)) * (1 - sstep(.55, .8, dry));
    mixc(o, FIELD[k * 7 | 0], t); if (h < 1250 && mustard(x, y)) mixc(o, [214, 184, 44], t * .85); if ((u / 46 - Math.floor(u / 46)) < .12) mixc(o, [92, 98, 54], t * .7);
  }
  mixc(o, [50, 70, 40], forest(x, y, h, dry) * .85);
  const rk = sstep(.55, 1.05, sl + (b - .5) * .3); mixc(o, dry > .5 ? (a > .5 ? [112, 101, 90] : [94, 88, 84]) : [110, 106, 94], rk * .85);
  if (rd < 12 && sl > .4) mixc(o, [142, 124, 102], .5);
  mixc(o, [112, 104, 96], sstep(3300, 4000, h) * .8);
  const hi = sstep(4150, 4700, h + (a - .5) * 700) * (1 - sstep(1.3, 2.2, sl) * .75), pass = dry < .5 && (x - PASS[0]) ** 2 + (y - PASS[1]) ** 2 < 6.4e7 ? sstep(1960, 2180, h + (a - .5) * 260 + (b - .5) * 120) * sstep(.42, .62, noise(x / 34 + 3, y / 34) * .65 + b * .35) * (1 - sstep(.5, .9, sl)) * (1 - sstep(2500, 2900, h) * .5) : 0, sn = Math.max(hi, pass * (rd < 1.5 ? 0 : 1)); // old snow lies in patches on the cold pass, and stays all year on the high peaks
  mixc(o, [240, 244, 250], sn);
  if (shore < 22) mixc(o, [170, 164, 150], 1 - sstep(6, 22, shore));
  if (rd < 5) mixc(o, [146, 132, 110], .75 * (1 - sstep(2, 5, rd)));
  const pb = shore < 22 ? 1 - sstep(6, 22, shore) : 0, bare = Math.max(d * .92, rd < 5 ? 1 - sstep(1.5, 4.5, rd) : 0, sstep(3000, 3600, h)); MIX[2] = sn; MIX[3] = pb * (1 - sn); MIX[1] = rk * (1 - sn) * (1 - pb); MIX[0] = (1 - bare) * (1 - rk) * (1 - sn) * (1 - pb);
  const v = .9 + b * .2; o[0] *= v; o[1] *= v; o[2] *= v;
}

/* ---------- chunk builder (runs in the worker) ---------- */
const CELLS = [128, 56, 24];
// pieces of land with the narrow jeep track in them get a finer mesh
function cells(g, ci, cj, lod) { if (lod || g.J0 === g.main) return CELLS[lod]; g.jc ||= (() => { const S = new Set(); for (let i = g.J0; i < g.n; i++) for (const a of [-20, 20]) for (const b of [-20, 20]) S.add(Math.floor((g.x[i] + a) / CH) + ',' + Math.floor((g.y[i] + b) / CH)); return S; })(); return g.jc.has(ci + ',' + cj) ? 180 : 128; }
// the land is a net of triangles, so between two points it can rise over the road: every corner that would do so is pushed down
function clearRoad(g, H, w, st, x0, y0, low) {
  const X1 = x0 + (w - 2) * st, Y1 = y0 + (w - 2) * st, cut = new Map(), top = (x, y, z) => { const u = (x - x0) / st + 1, v = (y - y0) / st + 1, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > w - 2 || j > w - 2) return; const a = u - i, b = v - j, A = j * w + i, E = A + w + 1, q = a > b ? A + 1 : A + w, h = a > b ? H[A] + a * (H[q] - H[A]) + b * (H[E] - H[q]) : H[A] + b * (H[q] - H[A]) + a * (H[E] - H[q]), d = h - z; if (d > 0) for (const k of [A, q, E]) if (!(cut.get(k) >= d)) cut.set(k, d); };
  for (let i = 2; i < g.n - 3; i++) {
    const X = g.x[i], Y = g.y[i]; if (X < x0 - 40 || X > X1 + 40 || Y < y0 - 40 || Y > Y1 + 40 || i >= g.main - 3 && i < g.J0 + 1 || (g.f[i] | g.f[i + 1]) & 4) continue;
    const jp = i >= g.main, side = jp ? .5 : 1.5; for (let t = 0; t < 1; t += .25) { const o = g.at(i + t), a = o.hw + side, r = o.f & 1 ? OPP + a : a, z = o.z - (jp ? .04 : .1) - low, n = Math.ceil((a + r) / 1.2); for (let k = 0; k <= n; k++) { const l = -a + (a + r) * k / n; top(o.x + o.dy * l, o.y - o.dx * l, z); } }
  }
  for (const [k, d] of cut) H[k] -= d;
}
function buildChunk(g, ci, cj, lod, dens) {
  const n = cells(g, ci, cj, lod), st = CH / n, x0 = ci * CH, y0 = cj * CH, w = n + 3, H = new Float32Array(w * w), RD = new Float32Array(w * w), SH = new Float32Array(w * w), TU = new Uint8Array(w * w), sink = [0, 1.6, 4][lod];
  let anyT = 0, wet = 0;
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const k = j * w + i; H[k] = g.height(x0 + (i - 1) * st, y0 + (j - 1) * st, sink); RD[k] = g.rd; SH[k] = g.shore; if (g.tun) { TU[k] = 1; anyT = 1; } if (g.shore < 40) wet = 1; }
  clearRoad(g, H, w, st, x0, y0, [0, .4, 1.2][lod]);
  const m = n + 1, V = m * m + 4 * m, pos = new Float32Array(V * 3), nr = new Int8Array(V * 4), col = new Uint8Array(V * 4), sp = new Uint8Array(V * 4), c = [0, 0, 0]; let p = 0;
  const put = (i, j, drop) => {
    const k = (j + 1) * w + i + 1, gx = (H[k + 1] - H[k - 1]) / (2 * st), gy = (H[k + w] - H[k - w]) / (2 * st), l = Math.hypot(gx, gy, 1), x = i * st, y = j * st;
    pos[p * 3] = x; pos[p * 3 + 1] = H[k] - drop; pos[p * 3 + 2] = -y; nr[p * 4] = -gx / l * 127; nr[p * 4 + 1] = 127 / l; nr[p * 4 + 2] = gy / l * 127;
    paint(c, x0 + x, y0 + y, H[k], Math.hypot(gx, gy), g.dryAt(x0 + x, y0 + y), SH[k], RD[k]);
    for (let q = 0; q < 3; q++) col[p * 4 + q] = LIN[Math.max(0, Math.min(255, c[q] | 0))]; col[p * 4 + 3] = 255; for (let q = 0; q < 4; q++) sp[p * 4 + q] = MIX[q] * 255; p++;
  };
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) put(i, j, 0);
  const dr = 14 + lod * 14; for (let i = 0; i < m; i++) put(i, 0, dr); for (let i = 0; i < m; i++) put(i, n, dr); for (let j = 0; j < m; j++) put(0, j, dr); for (let j = 0; j < m; j++) put(n, j, dr);
  const out = { ci, cj, lod, pos, nr, col, sp, trees: {} };
  if (anyT) { // cut the ground where the tunnel bore meets the surface
    const base = gridIndex(n), keep = []; const hole = (v) => { if (v >= m * m) return false; const i = v % m, j = v / m | 0; return TU[(j + 1) * w + i + 1]; };
    for (let q = 0; q < base.length; q += 3) {
      const A = base[q], B = base[q + 1], C = base[q + 2], a = hole(A), b = hole(B), d = hole(C);
      if (a || b || d) { const cx = (pos[A * 3] + pos[B * 3] + pos[C * 3]) / 3 + x0, cy = -(pos[A * 3 + 2] + pos[B * 3 + 2] + pos[C * 3 + 2]) / 3 + y0; g.nearest(cx, cy); const i = Math.round(g.ns); if (!(g.f[Math.max(0, i - 2)] & 4) || !(g.f[Math.min(g.n - 1, i + 2)] & 4)) continue; }
      keep.push(A, B, C);
    }
    out.index = new Uint32Array(keep);
  }
  else if (n !== CELLS[lod]) out.index = new Uint32Array(gridIndex(n));
  if (wet) {
    const N = 16, s = CH / N, wp = new Float32Array((N + 1) * (N + 1) * 3), id = [], sd = []; let any = 0;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { g.water(x0 + i * s, y0 + j * s); const k = j * (N + 1) + i; wp[k * 3] = i * s; wp[k * 3 + 1] = g.wl > -900 ? g.wl : -50; wp[k * 3 + 2] = -j * s; sd[k] = g.wl > -900 ? g.wd : 99; }
    // which way the river runs: downhill along the water level, looked at over a wider stretch
    const fl = new Float32Array((N + 1) * (N + 1) * 4); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i; if (sd[k] > 60) { fl[k * 4 + 2] = 60; continue; } const X = x0 + i * s, Y = y0 + j * s; let fx = 0, fy = 0; const L0 = wp[k * 3 + 1]; for (const [r, w] of [[60, 1], [140, .7]]) for (let q = 0; q < 8; q++) { const a = q * .7854, cx = Math.cos(a), cy = Math.sin(a); g.water(X + cx * r, Y + cy * r); if (g.wl < -900 || g.wd > 12) continue; const dz = L0 - g.wl; fx += cx * dz / r * w; fy += cy * dz / r * w; } const v = Math.hypot(fx, fy); fl[k * 4] = v ? fx / v : 0; fl[k * 4 + 1] = v ? fy / v : 1; fl[k * 4 + 2] = sd[k]; if (g.lake(X, Y, L0)) { fl[k * 4] = .2; fl[k * 4 + 1] = .12; fl[k * 4 + 3] = 1; continue; } const f = Math.min(1, v / 8 * 60); fl[k * 4] *= .45 + f; fl[k * 4 + 1] *= .45 + f; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c2 = a + N + 1, d = c2 + 1; if (Math.min(sd[a], sd[b], sd[c2], sd[d]) < 6 && Math.max(sd[a], sd[b], sd[c2], sd[d]) < 98) { id.push(a, b, d, a, d, c2); any = 1; } }
    if (any) out.water = { fl, pos: wp, index: new Uint16Array(id) };
  }
  if (lod < 2) {
    const T = { pine: [], leaf: [], poplar: [], acacia: [], bloom: [], flower: [], bush: [], rock: [], grass: [] }, sp = lod ? 13 : 8.5, q = Math.floor(CH / sp), G = (x, y) => { const u = x / st + 1, v = y / st + 1, i = u | 0, j = v | 0, k = j * w + i; return mix(mix(H[k], H[k + 1], u - i), mix(H[k + w], H[k + w + 1], u - i), v - j); };
    for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) {
      const r = hash(ci * 997 + i, cj * 991 + j), r2 = hash(ci * 997 + i + 5000, cj * 991 + j), r3 = hash(ci * 997 + i, cj * 991 + j + 5000), x = (i + r2) * sp, y = (j + r3) * sp, k = Math.round(y / st + 1) * w + Math.round(x / st + 1);
      if (RD[k] < 5 || SH[k] < 8 || TU[k]) continue; if (r > dens) continue; const rr = r / dens, X = x0 + x, Y = y0 + y;
      const h = G(x, y), sl = Math.hypot(H[k + 1] - H[k - 1], H[k + w] - H[k - w]) / (2 * st), dry = g.dryAt(X, Y); let ty = null, s = .7 + r2 * .7;
      const fo = forest(X, Y, h, dry);
      if (rr < fo * .9 && sl < 1.4) ty = 'pine';
      else if (h < 1750 && dry < .7 && sl < .8) { const cl = noise(X / 45, Y / 45); if (sl < .5 && h > 420 && noise(X / 75 + 9, Y / 75) > .6 && rr < .4 * (1 - dry)) { ty = 'bloom'; s *= .85; } else if (rr < .1 * (1 - dry) + (cl > .66 ? .22 : 0) * (1 - dry)) ty = r3 > .7 ? 'poplar' : r3 > .4 || h > 1200 ? 'leaf' : 'acacia'; else if (!lod && rr > .8 && rr < .8 + .12 * (.3 + sl)) ty = 'bush'; }
      else if (dry >= .7 && sl < .35 && h < 1800 && noise(X / 160, Y / 160) > .62 && rr < .3) ty = r3 > .6 ? 'bloom' : r3 > .35 ? 'poplar' : r3 > .2 ? 'leaf' : 'acacia';
      if (!ty && !lod) { if (rr > .94 - sl * .06 && (sl > .35 || dry > .6)) { const a = Math.floor(y / st + 1) * w + Math.floor(x / st + 1), v = [H[a], H[a + 1], H[a + w], H[a + w + 1]]; if (Math.max(...v) - Math.min(...v) < st * 1.05) { ty = 'rock'; s = .3 + r2 * r2 * 2.6; } } else if (dry > .4 && rr > .85 && rr < .88 && sl < .8) ty = 'bush'; }
      if (ty) T[ty].push(x, h - (ty === 'rock' ? (.2 + Math.min(1.2, sl) * .75) * s + Math.min(1.2, sl) * .35 : .3), -y, s, r2 * 6.28);
    }
    if (!lod && dens > .3) { // real grass near the road: places sorted in 16 m squares, coloured like the ground there
      const S = dens > .6 ? 1.02 : 1.3, M = Math.floor(CH / S), B = Array.from({ length: 1600 }, () => []); let tot = 0; for (let j = 0; j < M; j++) { const v0 = Math.round((j + .5) * S / st + 1) * w; for (let i = 0; i < M; i++) {
        const k = v0 + Math.round((i + .5) * S / st + 1), rd = RD[k]; if (rd > 34 || SH[k] < 9 || TU[k]) continue; const r = hash(ci * 1511 + i, cj * 1523 + j), r2 = hash(i + 311, j * 3 + ci), x = (i + r2) * S, y = (j + hash(j + 97, i * 3 + cj)) * S; if (x > CH - 1 || y > CH - 1) continue;
        const vi = Math.min(m - 1, Math.round(x / st)), vj = Math.min(m - 1, Math.round(y / st)), V = (vj * m + vi) * 4, gr = sp[V] / 255, X = x0 + x, Y = y0 + y, cl = noise(X / 5.3 + 7, Y / 5.3), c2 = noise(X / 27, Y / 27 + 3), sn = sp[V + 2] / 255; const pr = (gr * sstep(.18, .62, cl * .6 + c2 * .5) + .11 * sstep(.52, .75, cl)) * (1 - sn) * (1 - sstep(20, 34, rd) * .75) * (1 - sp[V + 3] / 255); if (r > pr) continue;
        if (rd < 12) { g.height(X, Y, sink); if (g.rd < 1.1 || g.tun || r > pr * sstep(1.1, 3.2, g.rd)) continue; } const h = G(x, y), sl = Math.abs(H[k + 1] - H[k - 1]) + Math.abs(H[k + w] - H[k - w]); if (sl / (2 * st) > 1.15) continue; const mu = rd > 7 && gr > .4 && h < 1250 && mustard(X, Y), dry = 1 - gr, kd = mu && r2 < .8 ? 3 : dry > .55 || r2 > .9 ? 2 : r2 > .62 && cl > .5 ? 1 : 0, q = Math.floor(y / 16) * 40 + Math.floor(x / 16), z = .92 + hash(i, j + 5) * .22, f = [1, 1, 1]; if (kd === 2) { f[0] = 1.25; f[1] = 1.12; f[2] = .85; } if (mu) { f[0] = .55; f[1] = .72; f[2] = 1.1; }
        B[q].push(x, h - .03, -y, .55 + r2 * .5 + cl * .35, Math.min(255, col[V] * z * f[0]), Math.min(255, col[V + 1] * z * f[1]), Math.min(255, col[V + 2] * f[2]), kd * 85); tot++; } }
      if (tot) { const P = new Float32Array(tot * 4), C = new Uint8Array(tot * 4), at = new Uint32Array(1601); let n = 0; for (let q = 0; q < 1600; q++) { at[q] = n; const L = B[q]; for (let e = 0; e < L.length; e += 8, n++) for (let v = 0; v < 4; v++) { P[n * 4 + v] = L[e + v]; C[n * 4 + v] = L[e + 4 + v]; } } at[1600] = n; out.turf = { p: P, c: C, at }; }
    }
    else if (!lod) for (let j = 0; j < 160; j++) for (let i = 0; i < 160; i++) { // tufts along the road
      const k = Math.round(j * 4 / st + 1) * w + Math.round(i * 4 / st + 1); if (RD[k] < 1.5 || RD[k] > 42 || SH[k] < 10 || TU[k]) continue; const r = hash(ci * 1009 + i, cj * 1013 + j); if (r > dens * (1.15 - RD[k] / 50)) continue; const x = (i + hash(i, j + ci)) * 4, y = (j + hash(j, i + cj)) * 4; if (x > CH - 1 || y > CH - 1) continue; const dry = g.dryAt(x0 + x, y0 + y); if (hash(i + 77, j) < dry * 1.05 - .12) continue; (RD[k] > 5 && hash(i, j + 91) < .16 || RD[k] > 7 && dry < .5 && mustard(x0 + x, y0 + y) && G(x, y) < 1250 ? T.flower : T.grass).push(x, G(x, y) - .04, -y, .6 + r * .8, r * 40);
    }
    for (const k in T) if (T[k].length) out.trees[k] = new Float32Array(T[k]);
    const B = g.bld.get(g.key(ci, cj)); if (B) out.bld = houses(g, B, x0, y0, lod, dens);
  }
  return out;
}
// house paint seen in the towns, bare cement, and mud of the villages
const PAINT = [[238, 228, 204], [246, 240, 226], [232, 210, 170], [226, 196, 172], [206, 218, 200], [198, 212, 220], [222, 214, 200], [240, 222, 180], [214, 190, 170], [230, 230, 226]];
const MUD = [[196, 164, 124], [182, 150, 114], [206, 178, 140]];
// shop names by what the shop sells (0 any, 1 grocer, 2 chemist, 3 cloth, 4 tea and food, 5 tyres), first for Swat, then for the Karakoram side
const NAMES = [[[6, 8, 11, 5, 13, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27], [0, 14, 15, 10, 18], [2, 16], [1, 12, 19, 26], [3, 7, 24, 13], [4]], [[8, 9, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 42, 43], [28, 31, 35, 38, 0], [29, 2], [34, 37, 41, 1], [3, 7, 39], [40, 4]]];
const pickOf = (k, km, h) => { const a = NAMES[km < 165 ? 0 : 1][k]; return a[h * a.length | 0]; }, sgl = n => n < 12 ? 27 + (n >> 2) : 29 + (n >> 2);
function houses(g, B, x0, y0, lod, dens) {
  // every face carries a picture number in its colour's fourth value: 0-9 walls and roofs, 10-15 windows, 16-18 doors, 19-26 shops, 27-29 signs
  const men = [], P = [], U = [], Q = [], K = [], C = [], N = [], white = [255, 255, 255];
  const face = (a, b, z0, z1, l, c, u0, u1, v0, v1, k, q) => { // upright a->b
    const nx = b[1] - a[1], ny = a[0] - b[0], L = Math.hypot(nx, ny) || 1, X = nx / L * 127, Z = -ny / L * 127;
    for (const e of [0, 1, 2, 0, 2, 3]) { const r = e === 1 || e === 2, t = e > 1, p = r ? b : a; P.push(p[0], t ? z1 : z0, -p[1]); U.push(r ? u1 : u0, t ? v1 : v0); C.push(c[0], c[1], c[2], l); N.push(X, 0, Z, 0); if (k) { Q.push(r ? q[1] : q[0], t ? q[2] : 0); K.push(k[0], k[1], k[2], k[3]); } else { Q.push(0, 0); K.push(0, 0, 0, GL); } }
  };
  let GL = 0; // how much light of a shop falls on what is being built, 0-255
  const flat = (p, z, l, c, dn) => { for (const k of dn ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { P.push(p[k][0], z, -p[k][1]); U.push((p[k][0] + x0) / 3 % 64, p[k][1] / 3 + 40); C.push(c[0], c[1], c[2], l); N.push(0, dn ? -127 : 127, 0, 0); Q.push(0, 0); K.push(0, 0, 0, dn ? 0 : GL); } };
  const tri = (a, b, c, l, col, nx, ny, nz, uv) => { const s = 127 / (Math.hypot(nx, ny, nz) || 1); [a, b, c].forEach((p, i) => { P.push(p[0], p[1], p[2]); U.push(uv ? uv[i][0] : p[0] / 3, uv ? uv[i][1] : p[1] / 3 + 40); C.push(col[0], col[1], col[2], l); N.push(nx * s, ny * s, nz * s, 0); Q.push(0, 0); K.push(0, 0, 0, GL); }); };
  const tube = (m, z0, z1, R, l, c, n = 8, R2 = R, cap = true) => { for (let i = 0; i < n; i++) { const w = 6.28319 / n, f = (i, R) => [m[0] + Math.cos(i * w) * R, m[1] + Math.sin(i * w) * R], A = f(i, R), G = f(i + 1, R), A2 = f(i, R2), G2 = f(i + 1, R2), nx = Math.cos((i + .5) * w), ny = Math.sin((i + .5) * w); tri([A[0], z0, -A[1]], [G[0], z0, -G[1]], [G2[0], z1, -G2[1]], l, c, nx, 0, -ny); tri([A[0], z0, -A[1]], [G2[0], z1, -G2[1]], [A2[0], z1, -A2[1]], l, c, nx, 0, -ny); if (cap) tri([A2[0], z1, -A2[1]], [G2[0], z1, -G2[1]], [m[0], z1, -m[1]], l, c, 0, 1, 0); } };
  const ball = (m, z, R, c) => { for (let i = 0; i < 5; i++) { const f = (i, r, h) => [m[0] + Math.cos(i * 1.2566) * r * R, z + h * R, -m[1] - Math.sin(i * 1.2566) * r * R], a = (i + .5) * 1.2566, nx = Math.cos(a), nz = -Math.sin(a); tri(f(i, 1, 0), f(i + 1, 1, 0), f(i + 1, .72, .7), 31, c, nx, .35, nz); tri(f(i, 1, 0), f(i + 1, .72, .7), f(i, .72, .7), 31, c, nx, .35, nz); tri(f(i, .72, .7), f(i + 1, .72, .7), [m[0], z + R, -m[1]], 31, c, nx * .4, 1, nz * .4); } };
  const lin = c => c.map(v => LIN[Math.max(0, Math.min(255, v | 0))]), dim = (c, k) => c.map(v => v * k);
  for (const b of B) {
    const x = b[0] / 2 - x0, y = b[1] / 2 - y0, w = b[2] / 4, d = b[3] / 4, a = b[4] * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), k = b[5] % 10, fl = b[5] / 10 | 0, r = hash(b[0], b[1]), r2 = hash(b[1], b[0]), r3 = hash(b[0] + 7, b[1] + 3), r4 = hash(b[0] + 19, b[1] - 5);
    const pt = (u, v) => [x + u * co - v * si, y + u * si + v * co], p = [pt(-w, -d), pt(w, -d), pt(w, d), pt(-w, d)];
    let lo = 1e9, hi = -1e9; for (const q of p) { const h = g.height(x0 + q[0], y0 + q[1]); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (hi - lo > 9) continue;
    g.nearest(x0 + x, y0 + y, 128); const dr = g.nd, ni = Math.round(g.ns), km = g.ns / 100, town = (km > 95 && km < 136) || (km > 541 && km < 554) || (km > 634 && km < 645) || (km > 672 && km < 675) || (km > 144 && km < 147) || (km > 207 && km < 211) || (km > 281 && km < 284), rx = g.x[ni] - x0 - x, ry = g.y[ni] - y0 - y;
    if (hi - lo > 5.5 && ni > 16500 && ni < 46400) continue; const base = hi + .1, area = w * d * 4, F = fl || (b[6] === 1 && b[7] > 2 && !town ? 1 + (r > .6) : 0) || (town && area > 60 ? 1 + (r * 2.6 | 0) : area > 160 && r > .7 ? 2 : 1), hh = F * 3.2, top = base + hh, shop = k === 0 && (b[6] ? b[6] === 1 && (b[7] > 2 || town) : dr < 24 && area < 500 && (town || r2 > .45)), dry = g.dryAt(x0 + x, y0 + y), near = !lod && dr < (dens < .4 ? 60 : 150), fine = near && area < 900;
    const old = !town && !shop && b[6] !== 1 && F < 3 && r2 > .5, tin = !town && dry < .4 && r2 > .45 && k === 0 && area < 260, br = .82 + r4 * .28;

    // front: the wall that looks at the road
    let fr = 0, bd = -1e9; for (let e = 0; e < 4; e++) { const A = p[e], G = p[(e + 1) % 4], L = Math.hypot(G[0] - A[0], G[1] - A[1]) || 1, m = ((G[1] - A[1]) * rx - (G[0] - A[0]) * ry) / L; if (m > bd) { bd = m; fr = e; } }
    // what the walls are made of: painted plaster, bare cement, brick, blocks, stone or mud
    let wall, tint, side, stint;
    if (old) { wall = side = dry > .3 && r3 > .35 || r3 > .7 ? 5 : r3 > .2 ? 1 : 2; tint = stint = lin(wall === 1 ? MUD[r * 3 | 0] : dim(white, br * .95)); }
    else { wall = k === 1 ? 31 : r3 < .2 ? 0 : r3 < .5 ? 43 : r3 < .62 ? 31 : r3 < .77 ? 1 : r3 < .82 ? 8 : r3 < .92 ? 3 : 2; const c = wall === 3 || wall === 2 ? dim([235, 226, 218], br) : wall === 1 || wall === 8 ? dim(r > .5 ? [226, 218, 204] : PAINT[r * 20 | 0], br) : dim(PAINT[r * 10 | 0], .86 + r4 * .16); tint = lin(c); side = k === 1 ? 31 : r4 < .3 ? 3 : r4 < .5 ? 4 : r4 < .68 ? 1 : wall; stint = side === wall ? tint : lin(dim([232, 226, 216], br)); }
    const win = old ? (r > .5 ? 13 : 10) : [10, 11, 12, 14, 12, 11][r2 * 6 | 0], ww = win === 12 || win === 11 ? 142 : 112, wh = 108, seed = (r * 60 | 0) * 64, ct = lin(dim([232, 228, 220], br));
    const on = (e, s0, s1, o0, o1) => { const A = p[e], G = p[(e + 1) % 4], L = Math.hypot(G[0] - A[0], G[1] - A[1]) || 1, ux = (G[0] - A[0]) / L, uy = (G[1] - A[1]) / L, f = (s, o) => [A[0] + ux * s + uy * o, A[1] + uy * s - ux * o]; return [f(s0, o1), f(s1, o1), f(s1, o0), f(s0, o0)]; };
    const slab = (q, z0, z1, l, c, open) => { for (let e = 0; e < (open ? 4 : 4); e++) { if (open && e === 2) continue; const A = q[e], G = q[(e + 1) % 4], L = Math.hypot(G[0] - A[0], G[1] - A[1]); face(A, G, z0, z1, l, c, 0, L / 3, z0 / 3 % 8, z0 / 3 % 8 + (z1 - z0) / 3); } flat(q, z1, l, c); flat(q, z0, l, dim(c, .55), true); };
    const box = (e, s0, s1, o0, o1, z0, z1, l, c) => slab(on(e, s0, s1, o0, o1), z0, z1, l, c), mid = (e, s, o) => on(e, s, s, o, o)[0], fd = bd - (g.w ? 0 : 0), plat = shop && near && fd > 7.6 ? Math.min(1.9, fd - 6.4) : 0;
    // the raised step before the shops, the cloth shade over it and what the shopkeeper puts outside
    const goods = (e, q, cw, S, h, h2) => {
      const s0 = q * cw, s1 = s0 + cw, open = S > 21, W = lin(dim([255, 246, 232], .8 + h2 * .25)), rnd = i => hash(b[0] + q * 31 + i * 7, b[1] - i * 11), Z = base + .012;
      GL = open ? 150 : 0; box(e, s0, s1, 0, plat, lo - 1.5, Z - .1, r > .55 ? 5 : 6, r > .55 ? lin([205, 198, 188]) : ct); box(e, s0, s1, 0, plat + .05, Z - .1, Z, 6, ct); if (open) { const m = mid(e, s0 + cw / 2, plat + .3), dz = Z - g.height(x0 + m[0], y0 + m[1]), ns = dz > .3 && dz < 1.3 ? Math.ceil(dz / .24) - 1 : 0; for (let i = 0; i < ns; i++) if (plat + (i + 1) * .28 < fd - 5.6) box(e, s0 + cw * .27, s1 - cw * .27, 0, plat + .05 + (i + 1) * .28, lo - 1.5, Z - (i + 1) * dz / (ns + 1), 6, ct); }
      GL = open ? 190 : 0; const put = (s, o, z, w, d, h, l, c) => box(e, s0 + s - w / 2, s0 + s + w / 2, o - d / 2, o + d / 2, Z + z, Z + z + h, l, c), at = (s, o) => mid(e, s0 + s, o);
      if (h2 > .42 && (open || rnd(9) > .6)) { // shade cloth, faded, on two bamboo poles
        const T = [[178, 44, 38], [40, 96, 150], [44, 122, 78], [214, 160, 60], [206, 200, 186], [96, 62, 44]][rnd(1) * 6 | 0], T2 = rnd(2) > .55 ? [224, 216, 198] : T, k = 9, D = plat * .92, zf = 2.14 + rnd(3) * .12, zb = 2.5, G0 = GL; GL = 40;
        for (let i = 0; i < k; i++) { const a = s0 + .08 + (cw - .16) * i / k, c = s0 + .08 + (cw - .16) * (i + 1) / k, cc = lin(dim(i % 2 ? T2 : T, .82 + rnd(20 + i) * .12)), sg = i => Math.sin(Math.PI * i / k) * .07 + (i % 3 ? 0 : .02), P0 = mid(e, a, .24), P1 = mid(e, c, .24), P2 = mid(e, c, D), P3 = mid(e, a, D), v = (p, z) => [p[0], z, -p[1]], N0 = [P3[0] - P0[0], 0, -(P3[1] - P0[1])], z3 = base + zf - sg(i), z2 = base + zf - sg(i + 1);
          tri(v(P0, base + zb), v(P1, base + zb), v(P2, z2), 31, cc, N0[0] * .2, 1, N0[2] * .2); tri(v(P0, base + zb), v(P2, z2), v(P3, z3), 31, cc, N0[0] * .2, 1, N0[2] * .2); tri(v(P3, z3), v(P2, z2), v(P2, z2 - .2), 31, cc, N0[0], .1, N0[2]); tri(v(P3, z3), v(P2, z2 - .2), v(P3, z3 - .17), 31, cc, N0[0], .1, N0[2]); }
        for (const s of [.12, cw - .12]) tube(at(s, D - .02), base - .1, base + zf + .03, .028, 31, lin([176, 146, 98]), 6); GL = G0;
      }
      const wood = lin([216, 190, 150]), CO = [[222, 60, 40], [236, 140, 30], [220, 190, 60], [96, 150, 50], [150, 40, 60], [240, 200, 120]];
      const crate = (s, o, z, c, tl) => { put(s, o, z, .5, .38, .035, 42, wood); for (const d of [-.18, .18]) for (const y of [.02, .13]) put(s, o + d, z + y, .5, .018, .085, 42, wood); for (const d of [-.245, .245]) put(s + d, o, z, .02, .38, .23, 42, wood); if (c) { put(s, o, z + .03, .46, .34, .15, 31, lin(dim(c, .5))); for (let i = 0; i < 12; i++) ball(at(s - .17 + (i % 4) * .113 + (i > 7 ? .03 : 0), o - .115 + (i / 4 | 0) * .115), Z + z + .165, .062, lin(dim(c, .8 + rnd(40 + i) * .4))); } };
      if (S === 22) {
        const n = 2 + (h2 * 3 | 0), off = rnd(4) > .5 ? .42 : cw - .42 - (n - 1) * .56; for (let i = 0; i < n; i++) { crate(off + i * .56, .62, 0, 0); crate(off + i * .56, .62, .24, CO[(rnd(5) * 6 + i) % 6 | 0]); if (plat > 1.4) crate(off + i * .56, 1.1, 0, CO[(rnd(6) * 6 + i * 2) % 6 | 0]); }
        const fs = off < 1 ? cw - .5 : .5; if (rnd(7) > .35) { const fc = lin([[166, 36, 38], [44, 78, 134], [196, 200, 202]][rnd(8) * 3 | 0]); put(fs, .42, .06, .62, .55, 1.75, 31, fc); const f = on(e, s0 + fs - .27, s0 + fs + .27, 0, .705); face(f[0], f[1], Z + .24, Z + 1.5, 23, white, .3, .7, .05, .92); } else for (let i = 0; i < 3; i++) tube(at(fs - .2 + i * .27, .45 + (i & 1) * .2), Z, Z + .5, .16, 31, lin([206, 190, 160]), 7, .11);
      } else if (S === 24) { // rolls of cloth standing up, and a rail with clothes
        for (let i = 0; i < 7; i++) tube(at(.35 + i * .17, .4 + (i % 2) * .09), Z, Z + 1.05 + rnd(i) * .3, .066, 31, lin([[150, 62, 66], [78, 104, 124], [190, 164, 104], [92, 84, 112], [200, 196, 184], [84, 116, 100]][rnd(i + 30) * 6 | 0]), 7);
        const a = Math.max(1.6, cw - 1.75), c = cw - .12, m = Math.max(1, Math.round((c - a) / .52)); box(e, s0 + a, s0 + c, .62, .65, base + 2.02, base + 2.05, 31, lin([120, 120, 120])); for (const s of [a, c]) box(e, s0 + s - .015, s0 + s + .015, .62, .65, Z, base + 2.05, 31, lin([120, 120, 120]));
        for (let i = 0; i < m; i++) { const s = a + (i + .5) * (c - a) / m, cc = lin([[222, 218, 206], [120, 150, 170], [96, 74, 60], [160, 60, 70], [66, 84, 68], [196, 180, 140], [40, 44, 60]][rnd(i + 50) * 7 | 0]), v = (u, z, o = .64) => { const p = mid(e, s0 + s + u, o); return [p[0], base + z, -p[1]]; }, o = mid(e, 0, 1), o0 = mid(e, 0, 0), nx = o[0] - o0[0], nz = -(o[1] - o0[1]), F4 = (a, b, c, d, k, u) => { tri(a, b, c, 31, dim(cc, k), nx + u * nz, 0, nz - u * nx); tri(a, c, d, 31, dim(cc, k), nx + u * nz, 0, nz - u * nx); }; // a shirt on a hanger: body in two folds, two sleeves
          const zb = .98 + rnd(i + 60) * .1; F4(v(-.2, zb, .72), v(0, zb, .66), v(0, 1.94), v(-.17, 1.9), 1, .5); F4(v(0, zb, .66), v(.2, zb, .72), v(.17, 1.9), v(0, 1.94), .9, -.5); F4(v(-.27, 1.42, .68), v(-.17, 1.4, .68), v(-.13, 1.86), v(-.19, 1.9), .85, .7); F4(v(.17, 1.4, .68), v(.27, 1.42, .68), v(.19, 1.9), v(.13, 1.86), .85, -.7); }
      } else if (S === 25) { // tea hotel: tables, benches, a big pan on a brick stove
        for (const s of cw > 3 ? [.75, cw - .8] : [cw * .5]) { put(s, .85, .68, .95, .6, .045, 42, wood); for (const [u, v] of [[-.42, -.25], [.42, -.25], [-.42, .25], [.42, .25]]) put(s + u, .85 + v, 0, .045, .045, .68, 42, wood); for (const v of [-.5, .5]) { put(s, .85 + v, .4, .95, .24, .04, 42, wood); for (const u of [-.4, .4]) put(s + u, .85 + v, 0, .04, .2, .4, 42, wood); } for (let i = 0; i < 3; i++) tube(at(s - .25 + i * .24, .8 + (i % 2) * .12), Z + .725, Z + .8, .034, 31, lin(i ? [236, 232, 224] : [60, 100, 170]), 6, .04); }
        const s = cw * .5, m = at(s, .45); if (cw > 3) { put(s, .45, 0, .55, .5, .72, 3, lin([230, 220, 210])); tube(m, Z + .72, Z + .84, .16, 31, lin([46, 46, 48]), 10, .33); tube(m, Z + .8, Z + .812, .28, 31, lin([150, 74, 24]), 10); }
      } else if (S === 26) { // stacks of tyres, an air tank
        const bl = lin([38, 38, 40]); for (const [s, n] of [[.5, 5], [1.12, 3], [cw - .5, 4]]) for (let i = 0; i < n; i++) { const m = at(s + (rnd(i + s * 9) - .5) * .05, .55); tube(m, Z + i * .2, Z + i * .2 + .1, .27, 31, bl, 11, .31, false); tube(m, Z + i * .2 + .1, Z + i * .2 + .19, .31, 31, bl, 11, .25, i === n - 1); } tube(at(1.9, .5), Z, Z + .95, .19, 31, lin([170, 50, 36]), 10);
      } else if (S === 23) { put(.4, .5, 0, .5, .4, .55, 42, wood); put(.4, .5, .55, .44, .34, .34, 31, lin([196, 170, 130])); }
      else if (rnd(12) > .5) { for (let i = 0; i < 3; i++) put(.5 + i * .34, .42, 0, .3, .32, .3 + rnd(i) * .3, 31, lin([190, 160, 118])); }
      GL = 0;
      // who is here: the shopkeeper, guests at the tables, men who look or talk. [x, height, z, where he looks, what he does, a number of his own]
      { const o0 = mid(e, 0, 0), o1 = mid(e, 0, 1), oa = Math.atan2(o1[1] - o0[1], o1[0] - o0[0]), who = (s, o, a, w, i) => { const m = at(s, o); men.push(m[0], Z, -m[1], oa + a, w, rnd(70 + i)); };
        if (S === 25) { for (const s of cw > 3 ? [.75, cw - .8] : [cw * .5]) { if (rnd(s * 9 + 60) > .14) who(s - .2, .85 - .5, .1, 1, 1 + s); if (rnd(s * 9 + 61) > .24) who(s + .22, .85 + .5, 3.14 - .1, 1, 2 + s); if (rnd(s * 9 + 62) > .38) who(s + .28, .85 - .5, -.1, 1, 3 + s); } if (rnd(66) > .2) who(cw * .5 + .1, .02, 0, 2, 4); }
        else if (open) { if (rnd(63) > .2) who(cw * .5, .3, (rnd(64) - .5) * .8, S === 22 && rnd(67) > .5 ? 2 : 3, 5); if (rnd(65) > .34 && plat > 1.2) { who(cw * .42, 1.45, 3.14 + (rnd(68) - .5) * .7, 3, 6); if (rnd(69) > .4) who(cw * .42 + .62, 1.5, 2.6, 4, 7); } else if (rnd(72) > .4 && plat > 1.2) { who(cw * .22, plat - .55, (rnd(73) - .5) * 1.6, 4, 10); if (rnd(74) > .45) who(cw * .22 + .75, plat - .5, 2.7, 4, 11); } }
        else if (rnd(63) > .5) { who(cw * .4, .95, 1.4, 4, 8); who(cw * .4 + .85, .95, -1.6, 4, 9); } }
    };
    for (let e = 0; e < 4; e++) {
      const A = p[e], G = p[(e + 1) % 4], L = Math.hypot(A[0] - G[0], A[1] - G[1]), n = Math.max(1, Math.round(L / 3.4)), cw = L / n, isF = e === fr, l = isF ? wall : side, c = isF ? tint : stint;
      face(A, G, lo - 1.5, base, 5, lin([205, 198, 188]), 0, L / 3, 0, (base - lo + 1.5) / 3);
      const blind = !isF && !old && (side === 3 || side === 4) && r2 > .35, kk = [blind ? 0 : win, ww * 3.4 / cw, wh, isF && !shop || e === (fr + 2) % 4 && shop ? 1 + (n >> 1) : 0];
      if (isF && shop) {
        for (let q = 0; q < n; q++) {
          const s = on(e, q * cw, (q + 1) * cw, 0, 0), h = hash(b[0] + q * 13, b[1] - q * 7), h2 = hash(b[1] + q * 5, b[0]), S = h < .3 ? 19 + (h * 10 | 0) : [22, 22, 23, 24, 25, 26, 22][(h - .3) / .7 * 7 | 0], sg = pickOf(S < 22 ? 0 : S - 21, km, h2);
          face(s[0], s[1], base, base + 2.55, S, white, 0, 1, 0, 1);
          face(s[0], s[1], base + 2.55, base + 3.2, l, c, 0, cw / 3, .8, 1.05);
          const o = on(e, q * cw + .06, (q + 1) * cw - .06, 0, .22), v = 1 - (sg % 4) / 4; if (plat) goods(e, q, cw, S, h, h2); if (near) { slab(o, base + 2.52, base + 3.34, 30, lin([120, 120, 120]), true); const f = on(e, q * cw + .06, (q + 1) * cw - .06, 0, .25); face(f[0], f[1], base + 2.52, base + 3.34, sgl(sg), white, 0, 1, v - .25, v); } else face(o[0], o[1], base + 2.52, base + 3.34, sgl(sg), white, 0, 1, v - .25, v);
        }
        if (F > 1) face(A, G, base + 3.2, top, l, c, 0, L / 3, 3.2 / 3, hh / 3, [win, ww * 3.4 / cw, wh, 0], [seed, seed + n, F - 1]);
      } else face(A, G, base, top, l, c, 0, L / 3, 0, hh / 3, kk, [seed, seed + n, F]);
      if (!old && !tin) { // concrete bands at every floor, and the roof edge
        if (near) for (let q = 1; q <= F; q++) slab(on(e, -.05, L + .05, 0, q === F ? .45 : .09), base + q * 3.2 - (q === F ? .16 : .3), base + q * 3.2 + (q === F ? .02 : 0), 6, ct, true);
        face(A, G, top, top + .85, l, c, 0, L / 3, hh / 3, hh / 3 + .28); const I = on(e, .15, L - .15, -.15, -.15); face(I[1], I[0], top, top + .85, 1, ct, 0, L / 3, 0, .28); flat(on(e, 0, L, -.15, .02), top + .86, 6, ct);
      }
      if (isF && shop && L > 8.5 && !tin && (F > 1 || r3 > .55)) { // the name of the building, high on the front
        const nm = 44 + (r * 97 % 1 * 8 | 0), v = 1 - (nm % 4) / 4, W2 = Math.min(L * .36, 4.2), H2 = W2 / 2, z = top + .3, f = on(e, L / 2 - W2, L / 2 + W2, 0, .42), q = on(e, L / 2 - W2, L / 2 + W2, .1, .4); if (near) slab(q, z, z + H2, 30, lin([110, 110, 110]), true); face(f[0], f[1], z, z + H2, sgl(nm), white, 0, 1, v - .25, v);
      }
      if (fine && !old && !blind && k !== 1) for (let f = isF && shop ? 1 : 0; f < F; f++) for (let q = 0; q < n; q++) { // shade over the window
        const m = (q + .5) * cw, W2 = ww / 255 * 1.7 + .22; if (kk[3] === q + 1 && f === 0) { slab(on(e, m - .9, m + .9, 0, .8), base + 2.4, base + 2.5, 6, ct, true); continue; }
        if (isF && F > 1 && f > 0 && r4 > .4) continue; slab(on(e, m - W2, m + W2, 0, .5), base + f * 3.2 + 2.42, base + f * 3.2 + 2.5, 6, ct, true);
      }
      if (near && old && wall === 5) for (let z = .75; z < hh - .2; z += .82) box(e, -.05, L + .05, -.1, .035, base + z, base + z + .1, 42, lin([190, 170, 146])); // timber laid in the stone
      if (near && old && isF && hh < 7) { // veranda with wooden posts
        const D = 1.75, m = Math.max(2, Math.round(L / 2.1)), wc = lin(r > .5 ? [196, 172, 140] : [150, 124, 98]); box(e, -.1, L + .1, 0, D, lo - 1.5, base + .02, 5, lin([205, 198, 188]));
        for (let f = 0; f < F; f++) { const z = base + f * 3.2; for (let i = 0; i <= m; i++) { const s = .12 + (L - .24) * i / m; box(e, s - .075, s + .075, D - .2, D - .05, z, z + 2.78, 42, wc); box(e, s - .11, s + .11, D - .235, D - .015, z, z + .28, 42, wc); box(e, s - .3, s + .3, D - .19, D - .06, z + 2.62, z + 2.8, 42, wc); }
          box(e, -.1, L + .1, D - .22, D - .03, z + 2.8, z + 2.98, 42, wc); for (let s = .2; s < L; s += .62) box(e, s, s + .1, 0, D + .22, z + 2.98, z + 3.08, 42, wc); box(e, -.2, L + .2, 0, D + .2, z + 3.08, z + (f === F - 1 ? 3.34 : 3.2), f === F - 1 ? 1 : 42, f === F - 1 ? lin([150, 126, 98]) : wc);
          if (f) { box(e, 0, L, D - .14, D - .1, z + .86, z + .94, 42, wc); for (let s = .1; s < L; s += .16) box(e, s, s + .035, D - .135, D - .105, z, z + .86, 42, wc); } }
      }
      if (near && !old && !tin && k !== 1) { // rain pipe, air conditioner, wires in a plastic pipe
        if (r3 > .35 && (isF || e % 2)) box(e, L - .32, L - .21, 0, .11, base + (isF && shop ? 3.4 : .2), top + .3, 31, lin(r > .5 ? [196, 192, 184] : [130, 92, 72]));
        if (F > 1 && !blind) for (let q = 0; q < n; q++) if (hash(b[0] + q * 17 + e, b[1] + 3) > .72) { const f = 1 + (q % (F - 1)), s = (q + .5) * cw + 1.02, z = base + f * 3.2 + .28, wc = lin([214, 212, 204]); if (s > L - .5 || isF && r4 > .4) continue; box(e, s - .4, s + .4, .06, .38, z, z + .55, 31, wc); const m = on(e, s - .1, s - .1, .39, .39)[0], F2 = on(e, s + .9, s + .9, .39, .39)[0], dx = F2[0] - m[0], dy = F2[1] - m[1], G3 = on(e, s, s, 2, 2)[0], nx = G3[0] - m[0], nz = -(G3[1] - m[1]); for (let i = 0; i < 10; i++) { const P2 = i => [m[0] + dx * Math.cos(i * .6283) * .21, z + .28 + Math.sin(i * .6283) * .21, -(m[1] + dy * Math.cos(i * .6283) * .21)]; tri(P2(i), P2(i + 1), [m[0], z + .28, -m[1]], 31, lin([52, 54, 56]), nx, 0, nz); } }
      }
      if (near && isF && F > 1 && !old && r4 > .4 && L < 40) for (let f = 1; f < F; f++) { // balcony along the front
        const z = base + f * 3.2, q = on(e, .1, L - .1, 0, 1.25), rl = on(e, .1, L - .1, 1.17, 1.25), pc = r > .5 ? [6, ct] : [30, lin([170, 170, 170])];
        slab(q, z - .16, z + .02, 6, ct, true); if (r2 > .5) { slab(rl, z, z + .95, pc[0], pc[1]); } else { slab(on(e, .1, L - .1, 1.19, 1.24), z + .9, z + .96, 30, lin([90, 90, 90])); slab(on(e, .1, L - .1, 1.2, 1.23), z + .48, z + .51, 30, lin([90, 90, 90])); for (let s = .1; s < L; s += .85) slab(on(e, s, s + .04, 1.2, 1.24), z, z + .9, 30, lin([90, 90, 90]), true); }
        for (let s = 0; s <= n; s++) { const m = Math.min(L - .32, Math.max(.1, s * cw - .11)); slab(on(e, m, m + .22, 1.02, 1.24), z, z + 3.05, 6, ct); }
      }
    }
    if (tin) { // pitched tin roof
      const o = .55, z = top, q = [pt(-w - o, -d - o), pt(w + o, -d - o), pt(w + o, d + o), pt(-w - o, d + o)], long = w > d, r1 = long ? pt(-w - o, 0) : pt(0, -d - o), r3b = long ? pt(w + o, 0) : pt(0, d + o), rh = Math.min(w, d) * .62, rc = lin(r > .72 ? [226, 120, 100] : r > .5 ? [150, 190, 170] : [236, 232, 228]), LL = (long ? w : d) * 2 / 3, SS = Math.min(w, d) * 1.2 / 3;
      const V3 = (p, z) => [p[0], z, -p[1]], R1 = V3(r1, z + rh), R3 = V3(r3b, z + rh), q3 = q.map(p => V3(p, z - .2));
      const f = long ? [[0, 1, R3, R1], [2, 3, R1, R3]] : [[1, 2, R3, R1], [3, 0, R1, R3]];
      for (const [i, j, m, l] of f) { const n = long ? pt(0, i ? 1 : -1) : pt(i === 1 ? 1 : -1, 0), nx = (n[0] - x) * 60, nz = -(n[1] - y) * 60; tri(q3[i], q3[j], m, 7, rc, nx, 105, nz, [[0, 0], [LL, 0], [LL, SS]]); tri(q3[i], m, l, 7, rc, nx, 105, nz, [[0, 0], [LL, SS], [0, SS]]); }
      const e = long ? [[p[3], p[0], r1], [p[1], p[2], r3b]] : [[p[0], p[1], r1], [p[2], p[3], r3b]]; for (const [i, j, m] of e) { const nx = j[1] - i[1], ny = i[0] - j[0], M = [(i[0] + j[0]) / 2, z + rh * .97, -(i[1] + j[1]) / 2]; tri(V3(i, z), V3(j, z), M, wall, tint, nx, 0, -ny); }
    } else {
      flat(p, top + (old ? .25 : .03), old ? 1 : 6, lin(old ? [178, 156, 126] : dim([214, 208, 198], br)));
      if (old) for (let e = 0; e < 4; e++) { const L = Math.hypot(p[e][0] - p[(e + 1) % 4][0], p[e][1] - p[(e + 1) % 4][1]); if (near) slab(on(e, -.35, L + .35, -.1, .38), top + .02, top + .26, 1, lin([150, 126, 98])); else face(p[e], p[(e + 1) % 4], top, top + .26, 1, lin([150, 126, 98]), 0, L / 3, 0, .1); }
      if (!old && area > 46 && lod < 2 && k !== 1) {
        if (r2 > .35) { const q = [pt(w * .25, d * .2), pt(w - .3, d * .2), pt(w - .3, d - .3), pt(w * .25, d - .3)]; for (let e = 0; e < 4; e++) { const L = Math.hypot(q[e][0] - q[(e + 1) % 4][0], q[e][1] - q[(e + 1) % 4][1]); face(q[e], q[(e + 1) % 4], top, top + 2.5, side, stint, 0, L / 3, 0, .8); } flat(q, top + 2.5, 6, ct); if (near) slab(q.map(v => [v[0] + (v[0] - (q[0][0] + q[2][0]) / 2) * .1, v[1] + (v[1] - (q[0][1] + q[2][1]) / 2) * .1]), top + 2.5, top + 2.64, 6, ct); }
        if (near && r > .3) { const m = pt(-w * .55, -d * .5), R = .62, tc = lin(r3 > .5 ? [58, 92, 150] : [52, 54, 56]), z = top + .5; slab([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(v => [m[0] + v[0] * .6, m[1] + v[1] * .6]), top, z, 4, ct); for (let i = 0; i < 10; i++) { const f = i => [m[0] + Math.cos(i * .6283) * R, m[1] + Math.sin(i * .6283) * R], A = f(i), G = f(i + 1); face(A, G, z, z + 1.25, 0, tc, 0, .2, .4, .8); tri([A[0], z + 1.25, -A[1]], [G[0], z + 1.25, -G[1]], [m[0], z + 1.5, -m[1]], 0, tc, Math.cos((i + .5) * .6283) * 40, 110, -Math.sin((i + .5) * .6283) * 40); } }
        if (near && r > .45 && r2 < .8) { const a = pt(-w * .8, d * .1), c = pt(w * .15, d * .1), l2 = Math.hypot(c[0] - a[0], c[1] - a[1]), m = l2 / .75 | 0; for (const q of [a, c]) tube(q, top, top + 1.9, .03, 31, lin([120, 120, 120]), 5); for (let i = 0; i < m; i++) { const f = t => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], A = f((i + .1) / m), G = f((i + .86) / m), h = hash(b[0] + i * 9, b[1]); if (h > .2) face(A, G, top + 1.8 - (.55 + h * .75), top + 1.82, 31, lin([[200, 60, 70], [236, 232, 222], [70, 120, 170], [226, 180, 80], [80, 140, 110], [150, 90, 140]][h * 97 % 6 | 0]), 0, .3, 0, .4); } }
        if (near && r3 < .5) { const m = pt(w * .1, -d * .6), z = top + .95; tube(m, top, z, .03, 31, lin([130, 130, 130]), 5); for (let i = 0; i < 12; i++) { const f = i => [m[0] + Math.cos(i * .5236) * .55, z + .35 + Math.sin(i * .5236) * .42, -m[1] + Math.sin(i * .5236) * .38]; tri(f(i), f(i + 1), [m[0], z + .08, -m[1] + .16], 31, lin([186, 186, 182]), .1, .8, -.6); } }
        if (near && r4 > .55) for (let i = 0; i < 4; i++) { const m = pt((i % 3 ? 1 : -1) * (w - .3), (i > 1 ? 1 : -1) * (d - .3)); for (const [u, v] of [[-.1, -.1], [.1, .1], [-.1, .1]]) slab([[0, 0], [.03, 0], [.03, .03], [0, .03]].map(s => [m[0] + u + s[0], m[1] + v + s[1]]), top, top + 1.7 + u * 3, 30, lin([110, 60, 40]), true); slab([[-.17, -.17], [.17, -.17], [.17, .17], [-.17, .17]].map(v => [m[0] + v[0], m[1] + v[1]]), top, top + 1.15, 6, ct); }
      }
    }
    if (k === 1) { // minarets and dome cap
      const z = top, wc = lin([240, 240, 234]), gc = lin([70, 140, 104]);
      for (const [u, v] of [[-w, -d], [w, -d]]) for (const [s, z0, z1] of [[.9, base, z + 6], [1.25, z + 6, z + 6.35], [.65, z + 6.35, z + 9]]) { const q = [pt(u - s, v - s), pt(u + s, v - s), pt(u + s, v + s), pt(u - s, v + s)]; slab(q, z0, z1, 31, wc); if (z1 > z + 8) { const m = pt(u, v); for (let e = 0; e < 4; e++) { const A = q[e], G = q[(e + 1) % 4]; tri([A[0], z1, -A[1]], [G[0], z1, -G[1]], [m[0], z1 + 2.4, -m[1]], 0, gc, G[1] - A[1], 1, G[0] - A[0]); } } }
      const R = Math.min(w, d) * .55; for (let i = 0; i < 14; i++) for (let j = 0; j < 5; j++) { const f = (i, j) => { const A = i * .4488, E = j * .3142, q = pt(Math.cos(A) * Math.cos(E) * R, Math.sin(A) * Math.cos(E) * R); return [q[0], z + Math.sin(E) * R * 1.15, -q[1]]; }, A = (i + .5) * .4488 + a, E = (j + .5) * .3142, n = [Math.cos(A) * Math.cos(E), Math.sin(E), -Math.sin(A) * Math.cos(E)]; tri(f(i, j), f(i + 1, j), f(i + 1, j + 1), 0, gc, ...n); tri(f(i, j), f(i + 1, j + 1), f(i, j + 1), 0, gc, ...n); }
    }
  }
  return P.length ? { pos: new Float32Array(P), uv: new Float32Array(U), wq: new Float32Array(Q), wk: new Uint8Array(K), col: new Uint8Array(C), nr: new Int8Array(N), men } : null;
}
function gridIndex(n) {
  const m = n + 1, a = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * m + i; a.push(k, k + 1, k + m + 1, k, k + m + 1, k + m); }
  const sk = (b, f, flip) => { for (let i = 0; i < n; i++) { const p = f(i), q = f(i + 1), r = b + i, s = b + i + 1; flip ? a.push(p, q, r, q, s, r) : a.push(p, r, q, q, r, s); } };
  const B = m * m; sk(B, i => i, false); sk(B + m, i => n * m + i, true); sk(B + 2 * m, i => i * m, true); sk(B + 3 * m, i => i * m + n, false);
  return a;
}
// real heights every 128 m around the road, for sharp mountain shapes
const HL = { s: 128, n: 161, T: 20480, m: new Map() };
async function loadHills(j) { for (const k in j) HL.m.set(k, unGrid(await inflate(j[k]), HL.n, HL.n, 2)); }
function hillH(g, x, y) {
  const F = g.far, a = (x - F.x0) / HL.T, b = (y - F.y0) / HL.T, i = Math.floor(a), j = Math.floor(b), t = HL.m.get(i + '_' + j); if (!t) return g.farH(x, y);
  const u = (a - i) * 160, v = (b - j) * 160, p = Math.min(159, u | 0), q = Math.min(159, v | 0), k = q * 161 + p; return mix(mix(t[k], t[k + 1], u - p), mix(t[k + 161], t[k + 162], u - p), v - q);
}
// far land: fine steps near the car, wider ones towards the horizon, all in one sheet
let FA = null; function farAxis() { if (FA) return FA; const o = [0]; let d = 100, x = 0; while (x < 51000) { if (x > 9000) d = Math.min(520, d * 1.035); x += d; o.push(x); } return FA = Float32Array.from([...o.slice(1).reverse().map(v => -v), ...o]); }
function buildFar(g, cx, cy) {
  const F = g.far, A = farAxis(), m = A.length, X0 = F.x0 + Math.round((cx - F.x0) / 400) * 400, Y0 = F.y0 + Math.round((cy - F.y0) / 400) * 400, x1 = F.x0 + (F.nx - 1) * F.s, y1 = F.y0 + (F.ny - 1) * F.s, pos = new Float32Array(m * m * 3), nr = new Int8Array(m * m * 4), col = new Uint8Array(m * m * 4), sp = new Uint8Array(m * m * 4), c = [0, 0, 0], H = new Float32Array(m * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) H[j * m + i] = hillH(g, Math.max(F.x0, Math.min(x1, X0 + A[i])), Math.max(F.y0, Math.min(y1, Y0 + A[j])));
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const k = j * m + i, h = H[k], a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1), d = Math.max(0, j - 1), e = Math.min(m - 1, j + 1), gx = (H[j * m + b] - H[j * m + a]) / (A[b] - A[a]), gy = (H[e * m + i] - H[d * m + i]) / (A[e] - A[d]), l = Math.hypot(gx, gy, .9), x = X0 + A[i], y = Y0 + A[j];
    pos[k * 3] = A[i]; pos[k * 3 + 1] = h - 12; pos[k * 3 + 2] = -A[j]; nr[k * 4] = -gx / l * 127; nr[k * 4 + 1] = .9 / l * 127; nr[k * 4 + 2] = gy / l * 127;
    paint(c, x, y, h, Math.hypot(gx, gy), g.dryAt(x, y), 60, 60); for (let q = 0; q < 3; q++) col[k * 4 + q] = LIN[Math.max(0, Math.min(255, c[q] | 0))]; col[k * 4 + 3] = 255; for (let q = 0; q < 4; q++) sp[k * 4 + q] = MIX[q] * 255;
  }
  return { x: X0, y: Y0, m, pos, nr, col, sp };
}
function geoWorker() {
  let g, chain = Promise.resolve();
  onmessage = e => { chain = chain.then(async () => {
    const m = e.data;
    if (m.t === 'init') { g = await Geo.load(m.route, m.roads, m.fairy); postMessage({ t: 'ready' }); }
    if (m.t === 'hills') { await loadHills(m.j); postMessage({ t: 'hills' }); }
    if (m.t === 'sec') { await g.addSec(m.id, m.rows); postMessage({ t: 'sec', id: m.id }); }
    if (m.t === 'chunk') { const c = buildChunk(g, m.ci, m.cj, m.lod, m.dens), tr = [c.pos.buffer, c.nr.buffer, c.col.buffer, c.sp.buffer]; for (const k in c.trees) tr.push(c.trees[k].buffer); if (c.turf) tr.push(c.turf.p.buffer, c.turf.c.buffer, c.turf.at.buffer); postMessage({ t: 'chunk', id: m.id, c }, tr); }
    if (m.t === 'far') { const c = buildFar(g, m.x, m.y); postMessage({ t: 'far', c }, [c.pos.buffer, c.nr.buffer, c.col.buffer, c.sp.buffer]); }
  }).catch(err => postMessage({ t: 'err', m: String(err && err.stack) })); };
}
// These names are used by the module scripts as globals.
if (typeof window !== 'undefined') Object.assign(window, { Geo, CH, OPP, T_MW, T_HWY, T_MTN, T_KKH, T_NEW, T_GRAVEL, T_CITY, F_BRIDGE, F_TUNNEL, F_UNPAVED, hash, gridIndex, CELLS, sstep, mix });
