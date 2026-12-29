// Your own person: what can be chosen, and the short code that friends receive.
export const SKINS = ['#fff0e6', '#f3e2d6', '#dcc6b6', '#cdb3a1', '#a98d7a'], HAIRS = ['#120e0c', '#3a2417', '#6b3f1f', '#7a7672', '#d8d4cc'],
  CLOTH = ['#f1f1ec', '#cfc6b0', '#8fa3ad', '#4d6a86', '#1f3a5f', '#26282c', '#5b6b4a', '#1f5a46', '#7a3b2e', '#6d5a7a', '#b98a3e', '#8a1f2b'], VESTS = ['', '#1d1f23', '#4a3526', '#6b6e72', '#2c3b2a', '#5a1420', '#c9b48a', '#c9df1c'], SHOES = ['#4a2f1f', '#1d1917', '#8a5a34', '#ece9e2', '#a11d25'];
// [key, name, what each choice is called or its colour]
export const PARTS = [
  ['f', 'Face', ['Face 1', 'Face 2', 'Face 3', 'Face 4']], ['s', 'Skin', SKINS], ['b', 'Beard', ['None', 'Short', 'Medium', 'Long']], ['m', 'Moustache', ['No', 'Yes']], ['h', 'Hair', HAIRS],
  ['c', 'Shalwar kameez', CLOTH], ['p', 'Shalwar', ['Same', ...CLOTH.slice(0, 6)]], ['v', 'Waistcoat', VESTS], ['k', 'Cap', ['None', 'Pakol', 'White topi', 'Cap']], ['q', 'Cap colour', ['#a98e6b', '#f6f4ec', '#6b5a48', '#26282c', '#16264e', '#8a1f2b', '#1f5a46']], ['z', 'Shoes', SHOES], ['w', 'Body', ['Slim', 'Normal', 'Strong', 'Heavy']], ['t', 'Height', ['Short', 'Normal', 'Tall']]
];
export const DEF = { f: 0, s: 1, b: 1, m: 1, h: 0, c: 3, p: 0, v: 1, k: 1, q: 0, z: 0, w: 1, t: 1 };
export const tidy = o => { const r = {}; for (const [k, , L] of PARTS) { const v = Math.floor(Number(o?.[k])); r[k] = v >= 0 && v < L.length ? v : DEF[k]; } return r; };
export const code = o => PARTS.map(([k]) => (o[k] || 0).toString(36)).join(''), read = s => tidy(typeof s === 'string' ? Object.fromEntries(PARTS.map(([k], i) => [k, parseInt(s[i], 36)])) : {});
export function who(o) { const c = CLOTH[o.c], hat = [null, 'pakol', 'topi', 'cap'][o.k]; return { face: o.f, skin: SKINS[o.s], hair: HAIRS[o.h], beard: o.b, mou: o.m, c, pant: o.p ? CLOTH[o.p - 1] : null, vest: VESTS[o.v] || null, hat: hat ? [hat, PARTS[9][2][o.q]] : null, shoe: SHOES[o.z], fat: [0, .012, .022, .055][o.w], tall: [.95, 1, 1.05][o.t], turn: 0, nod: 0, flip: false, pose: 'stand' }; }
