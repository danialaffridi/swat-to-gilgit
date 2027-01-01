// Engine sound for every vehicle, from long recordings of real engines that follow the revs, matched to its cylinder count, idle and redline.
// Traffic uses short loops, which also stand in if the long recordings cannot be used.
// If a recording cannot be loaded, the same engine is built pulse by pulse instead (engineLoop).

import { DONORS } from './parts.js';
// at crank angles (degrees of 720) and exhaust bank of each firing
const even = (n, bank = [0]) => Array.from({ length: n }, (_, i) => [720 / n * i, bank[i % bank.length]]);
const I3 = even(3), I4 = even(4), I6 = even(6), V6 = even(6, [0, 1]), V8 = even(8, [0, 1, 0, 0, 1, 0, 1, 1]), ONE = [[0, 0]], TWO = [[0, 0], [360, 0]];
// n label, f firing, cc, idle, red (rpm), pipe exhaust length m, mute silencer cut-off Hz, rough uneven cylinders, tick valve/injector noise,
// diesel, turbo whistle, grit, body [Hz, gain] resonances, box gearbox type and gears, horn [Hz...], lv loudness
const E = (n, f, cc, idle, red, o) => ({ n, f, cc, idle, red, pipe: 3.2, mute: 900, rough: .1, tick: .25, diesel: 0, turbo: 0, grit: 0, body: [[180, .5], [420, .3]], box: 'man', gears: 5, horn: [430, 540], lv: 1, split: .06, ...o });
export const ENGINES = {
  alto: E('660cc turbo, 3 cylinder', I3, 658, 950, 8500, { pipe: 2.5, mute: 1100, rough: .2, body: [[260, .6], [610, .35]], turbo: .3, horn: [460], lv: .9 }),
  mehran: E('800cc, 3 cylinder', I3, 796, 850, 6000, { pipe: 2.3, mute: 1500, rough: .38, tick: .55, body: [[210, .7], [760, .45]], gears: 4, horn: [400], lv: 1.05 }),
  cultus: E('1.0L, 4 cylinder', I4, 993, 850, 6500, { pipe: 2.7, mute: 950, rough: .2, body: [[190, .6], [520, .3]], horn: [420] }),
  wagonr: E('1.0L, 3 cylinder', I3, 998, 850, 6400, { pipe: 2.8, mute: 1050, rough: .24, tick: .32, body: [[170, .7], [470, .35]], horn: [440] }),
  swift: E('1.2L, 4 cylinder', I4, 1197, 750, 6500, { pipe: 2.9, mute: 1050, body: [[230, .5], [560, .35]], box: 'cvt', horn: [420, 500] }),
  vitz: E('1.0L, 3 cylinder', I3, 996, 900, 6300, { pipe: 2.8, mute: 780, rough: .16, body: [[200, .5], [440, .25]], box: 'cvt', horn: [410] , lv: .9 }),
  corolla: E('1.3L, 4 cylinder', I4, 1295, 750, 6200, { pipe: 3.5, mute: 760, rough: .06, body: [[160, .5], [380, .3]], horn: [400, 500] }),
  yaris: E('1.5L, 4 cylinder', I4, 1496, 720, 6400, { pipe: 3.3, mute: 820, rough: .07, body: [[185, .5], [430, .3]], box: 'cvt', horn: [420, 510], lv: .95 }),
  city: E('1.5L i-VTEC, 4 cylinder', I4, 1497, 700, 6900, { pipe: 3.1, mute: 1150, rough: .05, tick: .3, body: [[215, .5], [640, .4]], box: 'cvt', horn: [440, 550] }),
  civic: E('1.5L turbo, 4 cylinder', I4, 1498, 720, 6700, { pipe: 3.3, mute: 1300, rough: .05, turbo: .4, grit: .25, body: [[170, .6], [520, .45]], box: 'cvt', horn: [430, 540], lv: 1.05 }),
  markx: E('2.5L turbo, inline 6', I6, 2492, 700, 7000, { pipe: 3.6, mute: 1500, rough: .05, tick: .15, grit: .2, turbo: .7, pop: .5, body: [[150, .6], [390, .5], [900, .2]], gears: 5, horn: [390, 490], lv: 1.05 }),
  grande: E('1.8L, 4 cylinder', I4, 1798, 700, 6500, { pipe: 3.4, mute: 900, rough: .05, body: [[170, .5], [400, .3]], box: 'cvt', horn: [410, 510] }),
  corolla09: E('1.8L, 4 cylinder', I4, 1798, 680, 6400, { pipe: 3.4, mute: 950, rough: .05, body: [[165, .5], [420, .3]], box: 'auto', gears: 4, horn: [405, 505] }),
  crown97: E('3.0L, inline 6', I6, 2997, 650, 6300, { pipe: 3.6, mute: 1050, rough: .04, body: [[130, .6], [340, .4]], box: 'auto', gears: 5, horn: [380, 480], lv: 1.05 }),
  crown13: E('2.5L hybrid, 4 cylinder', I4, 2493, 700, 6400, { pipe: 3.6, mute: 800, rough: .04, body: [[150, .5], [380, .3]], box: 'cvt', horn: [385, 485], lv: .95 }),
  camry: E('2.5L, 4 cylinder', I4, 2487, 680, 6600, { pipe: 3.5, mute: 1000, rough: .05, body: [[150, .6], [400, .35]], box: 'auto', gears: 8, horn: [400, 500], lv: 1.05 }),
  haval: E('2.0L turbo, 4 cylinder', I4, 1998, 720, 6200, { pipe: 3.5, mute: 950, rough: .07, turbo: .5, body: [[140, .6], [390, .3]], box: 'auto', gears: 7, horn: [390, 490], lv: 1.05 }),
  typer: E('2.0L VTEC turbo, 4 cylinder', I4, 1996, 800, 7000, { pipe: 3.0, mute: 2200, rough: .06, turbo: .9, grit: .6, pop: .9, body: [[180, .7], [560, .6]], gears: 6, horn: [430, 540], lv: 1.25 }),
  r34: E('2.6L twin turbo, inline 6 (RB26)', I6, 2568, 850, 8000, { pipe: 3.0, mute: 3000, rough: .06, turbo: 1, grit: .9, pop: .9, body: [[150, .8], [500, .8], [1300, .4]], gears: 6, horn: [410, 510], lv: 1.35 }),
  p911: E('3.7L twin turbo, flat 6', V6, 3745, 780, 7200, { pipe: 2.6, mute: 3000, rough: .08, turbo: .8, grit: .9, pop: 1, body: [[160, .8], [520, .8], [1200, .4]], box: 'auto', gears: 8, horn: [440, 550], lv: 1.35 }),
  rs6: E('4.0L twin turbo V8', V8, 3996, 650, 6800, { pipe: 3.6, mute: 2300, split: .16, rough: .1, turbo: .8, grit: .8, pop: 1, body: [[95, 1], [280, .7], [700, .3]], box: 'auto', gears: 8, horn: [400, 500], lv: 1.35 }),
  mustang: E('5.0L V8', V8, 4951, 700, 7000, { pipe: 3.3, mute: 2600, split: .24, rough: .14, grit: .9, pop: .8, body: [[85, 1], [240, .8], [620, .4]], gears: 6, horn: [370, 470], lv: 1.4 }),
  gt3: E('6.2L race V8', V8, 6208, 1100, 7600, { pipe: 1.8, mute: 4200, split: .2, rough: .14, grit: 1, pop: 1, body: [[110, 1], [330, .9], [900, .6]], box: 'auto', gears: 6, horn: [420, 520], lv: 1.45 }),
  sportage: E('2.0L, 4 cylinder', I4, 1999, 700, 6500, { pipe: 3.4, mute: 850, rough: .07, body: [[150, .6], [400, .3]], box: 'auto', gears: 6, horn: [410, 510] }),
  tucson: E('2.0L, 4 cylinder', I4, 1999, 700, 6600, { pipe: 3.4, mute: 900, rough: .06, body: [[155, .6], [410, .3]], box: 'auto', gears: 6, horn: [420, 520] }),
  fortuner: E('2.8L turbo diesel', I4, 2755, 750, 4400, { pipe: 3.9, mute: 900, rough: .14, tick: .3, diesel: .8, turbo: .5, body: [[110, .8], [310, .4]], box: 'auto', gears: 6, horn: [370, 460], lv: 1.1 }),
  prado: E('2.4L, 4 cylinder', I4, 2366, 700, 5600, { pipe: 3.9, mute: 800, rough: .1, tick: .25, body: [[120, .8], [330, .35]], horn: [370, 470], lv: 1.05 }),
  lc300: E('4.6L V8', V8, 4608, 620, 6000, { pipe: 4.2, split: .16, mute: 1150, rough: .1, tick: .12, grit: .3, body: [[85, .9], [240, .6], [560, .2]], box: 'auto', gears: 6, horn: [350, 440], lv: 1.2 }),
  revo: E('2.8L turbo diesel', I4, 2755, 780, 4400, { pipe: 4.3, mute: 1050, rough: .18, tick: .35, diesel: 1, turbo: .6, body: [[120, .8], [350, .5]], box: 'auto', gears: 6, horn: [380, 470], lv: 1.15 }),
  supra: E('3.0L turbo, inline 6', I6, 2998, 700, 6800, { pipe: 3.4, mute: 2300, rough: .04, tick: .1, turbo: .7, grit: .7, pop: 1, body: [[130, .8], [410, .7], [1050, .35]], box: 'auto', gears: 8, horn: [420, 520], lv: 1.25 }),
  supra4: E('2JZ 3.0L twin turbo, inline 6', I6, 2997, 750, 7200, { pipe: 3.0, mute: 3000, rough: .07, tick: .15, turbo: 1, grit: 1, pop: .6, body: [[150, .8], [500, .8], [1300, .45]], gears: 6, horn: [410, 510], lv: 1.3 }),
  agera: E('5.0L twin turbo V8', V8, 5065, 850, 8250, { pipe: 2.2, mute: 3900, split: .2, rough: .1, turbo: .9, grit: 1, pop: 1, body: [[110, 1], [340, .9], [950, .5]], box: 'auto', gears: 7, horn: [440, 550], lv: 1.45 }),
  hellcat: E('6.2L supercharged V8', V8, 6166, 720, 6200, { pipe: 3.2, mute: 2900, split: .24, rough: .15, grit: 1, pop: .9, body: [[80, 1], [230, .9], [600, .4]], box: 'auto', gears: 8, horn: [370, 470], lv: 1.45 }),
  r35: E('3.8L twin turbo V6', V6, 3799, 800, 7100, { pipe: 2.8, mute: 3000, rough: .07, turbo: 1, grit: .9, pop: 1, body: [[140, .8], [460, .8], [1200, .4]], box: 'auto', gears: 6, horn: [410, 510], lv: 1.4 }),
  evo2: E('2.5L 16-valve, 4 cylinder', I4, 2463, 850, 7700, { pipe: 2.9, mute: 2100, rough: .09, tick: .25, grit: .6, pop: .4, body: [[170, .7], [520, .6]], gears: 5, horn: [400, 500], lv: 1.2 }),
  sec: E('6.0L V8', V8, 5953, 620, 5900, { pipe: 3.9, split: .18, mute: 1900, rough: .11, grit: .6, body: [[85, 1], [240, .7], [580, .3]], box: 'auto', gears: 4, horn: [380, 480], lv: 1.3 }),
  m3gtr: E('4.0L race V8', V8, 3997, 1000, 8000, { pipe: 1.9, mute: 4200, split: .12, rough: .09, grit: 1, pop: 1, body: [[130, .9], [420, 1], [1100, .7]], gears: 6, horn: [420, 530], lv: 1.45 }),
  contgt3: E('4.0L twin turbo race V8', V8, 3993, 950, 7200, { pipe: 2, mute: 3800, split: .2, rough: .12, turbo: .7, grit: 1, pop: 1, body: [[100, 1], [310, .9], [820, .5]], box: 'auto', gears: 6, horn: [390, 490], lv: 1.45 }),
  spur: E('6.0L twin turbo W12', V8, 5950, 600, 6200, { pipe: 4, mute: 1500, split: .08, rough: .04, turbo: .5, grit: .3, pop: .2, body: [[95, .8], [270, .6], [640, .25]], box: 'auto', gears: 8, horn: [350, 440], lv: 1.15 }),
  h2r: E('998cc supercharged, 4 cylinder', I4, 998, 1300, 14000, { pipe: 1.1, mute: 5200, rough: .07, tick: .2, turbo: 1, grit: 1, pop: .9, body: [[260, .8], [820, .9], [1900, .6]], gears: 6, horn: [520], lv: 1.35 }),
  bolan: E('800cc, 3 cylinder', I3, 796, 880, 5800, { pipe: 1.9, mute: 1800, rough: .42, tick: .7, body: [[240, .7], [880, .5]], gears: 4, horn: [390], lv: 1.1 }),
  hiace: E('3.0L turbo diesel', I4, 2982, 750, 4300, { pipe: 4.0, mute: 1000, rough: .2, tick: .4, diesel: 1.1, turbo: .35, body: [[100, .9], [290, .5]], horn: [360, 450], lv: 1.15 }),
  truck: E('7.7L diesel, inline 6', I6, 7684, 550, 2900, { pipe: 3.0, mute: 1300, rough: .22, tick: .4, diesel: 1.5, turbo: .7, grit: .4, body: [[75, 1], [210, .7], [480, .3]], gears: 6, tune: [[311, 0], [392, .14], [466, .28], [392, .42], [523, .56]], lv: 1.35 }),
  bus: E('7.7L diesel, inline 6', I6, 7684, 580, 2800, { pipe: 4.5, mute: 1000, rough: .16, tick: .35, diesel: 1.3, turbo: .8, body: [[80, 1], [230, .6]], gears: 6, tune: [[392, 0], [311, .2], [392, .4]], lv: 1.3 }),
  movers: E('7.7L diesel, inline 6', I6, 7684, 580, 2800, { pipe: 4.5, mute: 1000, rough: .16, tick: .35, diesel: 1.3, turbo: .8, body: [[80, 1], [230, .6]], gears: 6, tune: [[392, 0], [311, .2], [392, .4]], lv: 1.3 }),
  rick: E('200cc two-stroke, 1 cylinder', TWO, 200, 950, 3900, { pipe: .9, mute: 2600, rough: .3, tick: .5, body: [[330, .8], [1100, .5]], gears: 4, horn: [620], lv: .9 }),
  bike: E('125cc, 1 cylinder', ONE, 124, 1500, 8500, { pipe: .8, mute: 3000, rough: .25, tick: .4, body: [[420, .7], [1500, .5]], gears: 4, horn: [680], lv: .7 }),
};

// The character of each engine, over what its recording gives:
// pure 0..1 how much one clean note (an inline six) instead of the beat of separate cylinders; pat loudness of each cylinder in firing order, lag its timing;
// hunt how much the idle wanders; knock [Hz, level, how much it goes away with the revs] of a diesel, or of loose tappets; up, dn how fast the revs rise and fall;
// wh [Hz, Hz more at full boost, level] whistle of the factory turbo; spool its speed; cam [share of the revs, dB] where the second cam comes in;
// hyb drives off on its battery; sh [shake at idle, rock when the pedal moves], in millimetres and tenths of a degree
const BASE = { pure: 0, pat: null, lag: null, hunt: 1, knock: null, up: 1, dn: 1, wh: null, spool: 1.6, cam: null, hyb: 0, sh: [.5, .5] };
const VIBE = {
  alto: { pat: [1.08, .92, 1], hunt: .8, wh: [5200, 3600, .012], spool: 2.6, up: 1.1, sh: [.9, .4] },
  mehran: { pat: [1.16, .78, 1.06], lag: [0, .03, -.02], hunt: 2.6, knock: [3100, .05, .35], up: .95, sh: [2, .8] },
  bolan: { pat: [1.22, .74, 1.02], lag: [0, .04, -.03], hunt: 3.2, knock: [2500, .075, .3], up: .85, sh: [2.6, .9] },
  wagonr: { pat: [1.08, .92, 1], hunt: 1, knock: [4300, .02, .4], sh: [1.3, .5] },
  vitz: { pure: .3, pat: [1.05, .95, 1], hunt: .7, sh: [1, .4] },
  cultus: { pat: [1.05, .95, 1.03, .97], hunt: 1.2, knock: [3900, .018, .4], sh: [.8, .5] },
  swift: { pure: .2, hunt: .7, up: 1.15, dn: 1.1, sh: [.5, .5] },
  corolla: { pure: .5, hunt: .5, sh: [.4, .4] }, yaris: { pure: .5, hunt: .5, sh: [.4, .4] }, grande: { pure: .6, hunt: .4, sh: [.3, .4] }, corolla09: { pure: .3, hunt: .7, sh: [.5, .5] },
  city: { hunt: .5, up: 1.2, dn: 1.15, cam: [.66, 5], sh: [.4, .5] },
  civic: { hunt: .5, wh: [4300, 4200, .018], spool: 2.2, up: 1.1, sh: [.4, .6] },
  typer: { hunt: .8, up: 1.35, dn: 1.35, cam: [.56, 6], wh: [3500, 5200, .03], spool: 2, sh: [.9, 1.1] },
  crown97: { pure: 1, hunt: .25, up: .85, dn: .8, sh: [.15, .5] }, markx: { pure: .8, hunt: .4, wh: [3400, 4800, .03], spool: 1.7, sh: [.3, .7] },
  crown13: { pure: .6, hunt: .3, hyb: 1, sh: [.3, .3] }, camry: { pure: .5, hunt: .4, sh: [.4, .5] },
  haval: { pure: .2, hunt: .6, wh: [3000, 3600, .022], spool: 1.5, sh: [.5, .5] }, sportage: { pure: .3, hunt: .6, sh: [.5, .5] }, tucson: { pure: .45, hunt: .5, sh: [.4, .5] }, prado: { pat: [1.06, .94, 1.04, .96], hunt: .9, up: .8, dn: .8, sh: [1, .8] },
  supra: { pure: .75, hunt: .5, wh: [3200, 4600, .03], spool: 2.3, up: 1.2, sh: [.6, 1.1] },
  supra4: { pure: .85, pat: [1.06, .94], hunt: 1.4, wh: [2500, 6800, .06], spool: 1.05, up: 1.15, dn: 1.1, sh: [1, 1.5] },
  r34: { pure: .4, pat: [1.16, .84], lag: [.02, -.02], hunt: 1.6, wh: [3000, 6200, .05], spool: 1.35, up: 1.25, dn: 1.2, sh: [1.1, 1.4] },
  p911: { pat: [1.06, .94, 1.08, .92, 1.03, .97], hunt: .8, wh: [4200, 5000, .025], spool: 2.2, up: 1.4, dn: 1.45, sh: [.9, 1] },
  rs6: { pat: [1.12, .92, 1.1, .88, 1.06, .92, 1.12, .88], hunt: .8, wh: [3000, 4200, .025], spool: 2, up: 1.1, sh: [1, 1.2] },
  mustang: { pat: [1.18, .9, 1.16, .74, 1.08, .86, 1.2, .8], lag: [0, .02, 0, -.02, .02, 0, -.02, 0], hunt: 2.2, up: 1.05, sh: [2.2, 2] },
  gt3: { pat: [1.22, .88, 1.2, .68, 1.1, .82, 1.24, .74], lag: [0, .04, 0, -.04, .03, 0, -.03, 0], hunt: 3.2, up: 1.5, dn: 1.6, sh: [3, 1.8] },
  agera: { pat: [1.14, .9, 1.12, .84, 1.06, .9, 1.14, .84], hunt: 1.6, wh: [3600, 6400, .05], spool: 1.9, up: 1.5, dn: 1.55, sh: [1.4, 1.4] },
  hellcat: { pat: [1.18, .88, 1.16, .72, 1.08, .84, 1.2, .78], lag: [0, .02, 0, -.02, .02, 0, -.02, 0], hunt: 2, wh: [1300, 5600, .085], spool: 7, up: 1.05, sh: [2.3, 2.2] },
  r35: { pat: [1.1, .9, 1.06, .94, 1.04, .96], hunt: 1, wh: [3200, 5800, .05], spool: 1.6, up: 1.3, dn: 1.3, sh: [1, 1.3] },
  evo2: { pat: [1.06, .94, 1.04, .96], hunt: 1, cam: [.6, 4], up: 1.25, dn: 1.2, sh: [.9, .8] },
  sec: { pure: .15, pat: [1.1, .93, 1.08, .86, 1.04, .93, 1.1, .88], hunt: .9, up: .9, dn: .85, sh: [1, 1.5] },
  m3gtr: { pure: .25, pat: [1.1, .92, 1.08, .88, 1.05, .93, 1.1, .88], hunt: 2.4, up: 1.6, dn: 1.7, sh: [2.2, 1.5] },
  contgt3: { pat: [1.18, .9, 1.16, .76, 1.08, .86, 1.2, .8], hunt: 2.6, wh: [2900, 4200, .03], spool: 2, up: 1.4, dn: 1.5, sh: [2.6, 1.8] },
  spur: { pure: .75, hunt: .25, wh: [2800, 3400, .015], spool: 1.9, up: .95, dn: .9, sh: [.2, .8] },
  h2r: { pure: .2, hunt: 1.4, wh: [3800, 7600, .075], spool: 7, up: 1.9, dn: 1.9, sh: [1.5, .5] },
  lc300: { pure: .4, pat: [1.06, .94, 1.05, .9, 1.02, .96, 1.06, .92], hunt: .4, up: .8, dn: .75, sh: [.4, 1] },
  fortuner: { pat: [1.06, .94, 1.04, .96], knock: [1700, .1, .75], hunt: .6, wh: [2700, 4800, .03], spool: 1.4, up: .8, dn: .7, sh: [1.6, 1] },
  revo: { pat: [1.08, .9, 1.06, .96], knock: [1500, .13, .7], hunt: .8, wh: [2500, 5200, .04], spool: 1.4, up: .8, dn: .7, sh: [2, 1.2] },
  hiace: { pat: [1.12, .86, 1.08, .94], knock: [1250, .17, .6], hunt: 1.2, wh: [2300, 3800, .02], spool: 1.2, up: .7, dn: .65, sh: [2.6, 1.1] },
  truck: { pat: [1.1, .9, 1.08, .92, 1.05, .95], knock: [900, .22, .55], hunt: 1, wh: [1700, 4300, .07], spool: .9, up: .45, dn: .42, sh: [3.6, 1.4] },
  bus: { pat: [1.06, .94, 1.04, .96], knock: [1050, .15, .6], hunt: .7, wh: [1500, 3600, .06], spool: .8, up: .42, dn: .4, sh: [2.8, 1.1] },
  movers: { pat: [1.06, .94, 1.04, .96], knock: [1050, .15, .6], hunt: .7, wh: [1500, 3600, .06], spool: .8, up: .42, dn: .4, sh: [2.8, 1.1] },
  rick: { knock: [2700, .06, .3], hunt: 3, up: 1.1, dn: 1.2, sh: [3.4, 1] }, bike: { knock: [3800, .035, .3], hunt: 2.2, up: 1.5, dn: 1.5, sh: [1.2, .4] },
};
export const vibe = (id, stage = 0) => fitted(id, stage).v;

const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const RATE = 24000;
// One seamless loop at a steady engine speed. load 1 = foot down, 0 = coasting. Returns { d: samples, rpm: exact speed }.
export function engineLoop(id, rpm, load, dur = 1.1) {
  const e = ENGINES[id], rnd = mulberry(id.length * 977 + e.cc * 31 + Math.round(rpm) * 7 + load), cyc = Math.max(4, Math.round(dur * rpm / 120)), n = Math.round(cyc * 120 / rpm * RATE), T = n / cyc, x = new Float32Array(n), hiss = new Float32Array(n), knock = new Float32Array(n);
  const vol = Math.cbrt(e.cc / e.f.length / 400), hz = rpm / 120 * e.f.length, tau = Math.min(.0034 * vol, .42 / hz) * RATE, rise = Math.max(2, tau * (e.diesel ? .07 : .13)), gains = e.f.map(() => 1 - e.rough * rnd()), header = (.0009 + .0012 * vol) * RATE;
  const put = (buf, at, len, fn) => { const a = Math.floor(at), fr = at - a; for (let k = 0; k < len; k++) buf[(((a + k) % n) + n) % n] += fn(k + 1 - fr); };
  for (let c = 0; c < cyc; c++) e.f.forEach(([deg, bank], i) => {
    const slow = 1 / (1 + rpm / 2200), jit = (rnd() - .5) * T * .012 * (.4 + e.rough * 3) * slow * (load ? 1 : 1.8), at = (c + deg / 720) * T + jit + bank * Math.min(header * e.split, T / e.f.length * e.split * .4) + i % 3 * header * .3 * e.rough, g = gains[i] * (bank ? 1 - e.split * .5 : 1) * (1 + (rnd() - .5) * (e.rough * .5 + .03) * (.4 + slow)) * (load ? 1 : .45 + (rnd() < .06 ? .3 : 0));
    put(x, at, Math.ceil(tau * 6), k => g * (1 - Math.exp(-k / rise)) * (Math.exp(-k / tau) - .32 * Math.exp(-k / (tau * 2.6)) * Math.sin(k / tau)));
    put(hiss, at, Math.ceil(tau * 5), k => g * Math.exp(-k / (tau * 1.7)));
    if (e.diesel) { const a = e.diesel * (.6 + .7 * rnd()) * (load ? 1 : .8), w1 = 6.283 * (1150 + 250 * rnd()) / RATE, w2 = 6.283 * (2500 + 500 * rnd()) / RATE; put(knock, at - tau * .3, 260, k => a * (Math.sin(w1 * k) * Math.exp(-k / 46) + .7 * Math.sin(w2 * k) * Math.exp(-k / 26))); }
    if (e.tick) { const w = 6.283 * (3300 + 900 * (i % 2)) / RATE, a = e.tick * (.5 + .5 * rnd()); for (const o of [.23, .61]) put(knock, at + o * T / e.f.length, 90, k => .35 * a * Math.sin(w * k) * Math.exp(-k / 14)); }
  });
  // pipe (open end reflects upside down), silencer, body resonances; run twice so that the loop joins without a click
  const L = Math.max(8, Math.round(2 * e.pipe / 480 * RATE)), y = new Float32Array(n), a1 = 1 - Math.exp(-6.283 * e.mute * (load ? 1 : .62) * (1 + .5 * rpm / e.red) / RATE), res = e.body.map(([f, g]) => { const r = Math.exp(-Math.PI * f * .32 / RATE); return { a: 2 * r * Math.cos(6.283 * f / RATE), b: -r * r, k: (1 - r) * 2, g, p: 0, q: 0 }; }); let l1 = 0, l2 = 0, lp = 0, dc = 0, px = 0, nz = 0; const dl = new Float32Array(L);
  for (let pass = 0, h = 0; pass < 3; pass++) for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1; nz += (w - nz) * .45; const inp = x[i] + hiss[i] * nz * (load ? .2 : .1); lp += (dl[h] - lp) * .38; const p = inp - .46 * lp; dl[h] = p; h = (h + 1) % L; l1 += (p - l1) * a1; l2 += (l1 - l2) * a1; let o = l2 + (p - l1) * .05; for (const r of res) { const v = l1 * r.k + r.a * r.p + r.b * r.q; r.q = r.p; r.p = v; o += v * r.g; } dc = o - px + .9965 * dc; px = o; y[i] = dc; }
  let sum = 0; for (let i = 0; i < n; i++) sum += y[i] * y[i]; let k = 1 / (Math.sqrt(sum / n) || 1); const gr = e.grit * (load ? 1 : .4); let kn = 0; for (let i = 0; i < n; i++) kn += knock[i] * knock[i]; const kk = (e.diesel ? .34 * Math.min(1.2, e.diesel) : .1 + e.tick * .12) / (Math.sqrt(kn / n) || 1) * (e.diesel ? 1 - .35 * rpm / e.red : .5 + .5 * rpm / e.red);
  let pk = 0; for (let i = 0; i < n; i++) { let v = y[i] * k; if (gr) v = v * (1 - gr * .5) + Math.tanh(v * 2.2 + .25) * gr * .5; y[i] = v + knock[i] * kk; pk = Math.max(pk, Math.abs(y[i])); }
  sum = 0; for (let i = 0; i < n; i++) sum += y[i] * y[i]; k = Math.min(.2 / Math.sqrt(sum / n), .95 / pk); for (let i = 0; i < n; i++) y[i] *= k;
  // hide the join: blend the last 6 ms into what comes before the first sample
  const m = 144; for (let i = 0; i < m; i++) { const t = (i + 1) / m; y[n - m + i] = y[n - m + i] * (1 - t * t) + t * t * (y[0] + (y[0] - y[1]) * (m - i)* .02); }
  return { d: y, rpm: cyc * 120 * RATE / n };
}
const made = new Map(); const loop = (id, rpm, load) => { const k = id + rpm + load; let b = made.get(k); if (!b) made.set(k, b = engineLoop(id, rpm, load)); return b; };
export const steps = id => { const e = ENGINES[id]; return [e.idle, e.idle + (e.red - e.idle) * .22, e.idle + (e.red - e.idle) * .55, e.red]; };

// gearbox: engine speed from road speed, pedal and gear. In manual the driver picks the gear, and pull() says how well the engine pulls in it.
const torque = x => x > 1 ? 0 : x < .12 ? .45 : Math.min(1, .5 + 1.35 * x - 1.05 * x * x + .12);
export class Gearbox {
  constructor(id, vmax, stage = 0, set = {}) { this.id = id; const e0 = fitted(id, stage).e; this.v = fitted(id, stage).v; this.off = 0; this.e = set.n ? { ...e0, gears: set.n, box: e0.box === 'cvt' ? 'auto' : e0.box } : e0; const n = this.n = this.e.box === 'cvt' ? 6 : this.e.gears, first = Math.min(vmax * .7, Math.max(id === 'rick' ? 4 : Math.min(8.5, vmax * .5), vmax * (n > 6 ? .15 : n < 4 ? .3 : .19)) * (set.f || 1)); this.top = Array.from({ length: n }, (_, i) => first * Math.pow(vmax * 1.03 / first, Math.pow(i / (n - 1), .86))); this.vmax = vmax; this.g = 1; this.rpm = this.e.idle; this.wait = 0; this.cut = 0; this.shifted = 0; this.manual = false; }
  // +1 / -1; false when the box refuses
  shift(d, v) { const g = this.g + d; if (g < 1 || g > this.n) return false; if (d < 0 && v > this.top[g - 1] * 1.03) return false; this.g = g; this.cut = (this.e.gears > 6 ? .08 : .16) * this.quick; this.shifted = 1; return true; }
  pull(v) { if (!this.manual) return 1; const f = g => torque(v / this.top[g - 1]) / this.top[g - 1]; let best = 0; for (let g = 1; g <= this.n; g++) best = Math.max(best, f(g)); const slow = Math.min(1, .16 + v / this.top[this.g - 1] * 2.6); return this.cut > 0 ? 0 : best ? f(this.g) / best * (this.g > 1 ? slow : 1) : 0; }
  get limit() { return this.manual && this.rpm > this.e.red * .985; }
  step(v, thr, dt, neutral) {
    const e = this.e; let want; this.wait -= dt; this.cut = Math.max(0, this.cut - dt);
    if (this.manual) { const r = v / this.top[this.g - 1]; want = r * e.red; if (this.g <= 2) want = Math.max(want, e.idle + (e.red - e.idle) * .28 * thr); if (r >= .995 && thr > .1) want = e.red * (.955 + .045 * Math.sin((this.lm = (this.lm || 0) + dt * 75))); if (this.cut > 0 && this.shifted) want = Math.min(e.red, want); }
    else { // it changes gear by itself. Boxes with many gears jump over some, so that each pull is long enough to hear; a CVT steps in the same way
      const T = this.top, n = this.n, lim = k => e.idle + (e.red - e.idle) * k, at = g => v * e.red / T[g - 1], up = lim(.3 + .64 * thr), hard = thr > .5;
      if (this.wait <= 0) {
        if (this.g < n && at(this.g) > up) { let g = this.g + 1; while (g < n && T[g - 1] / T[this.g - 1] < 1.28 && at(g + 1) > lim(hard ? .4 : .12)) g++; this.g = g; this.wait = .7; this.cut = (e.box === 'man' ? .28 : .13) * this.quick; this.shifted = 1; }
        else if (this.g > 1 && at(this.g) < lim(.1 + .32 * thr)) { let g = this.g - 1; while (g > 1 && at(g) < lim(.1 + .32 * thr) && at(g - 1) < up * .9) g--; if (at(g) < up * .94) { this.g = g; this.wait = .5; this.cut = .1; } }
      }
      // off the pedal, a modern box lets the engine drop into its long cruising gear
      const long = (e.box === 'cvt' || e.gears > 5) && this.g > 2 && thr < .3 ? .7 : 1; this.od += (long - this.od) * Math.min(1, dt * (long < 1 ? 1.1 : 6)); want = at(this.g) * this.od; if (this.g === 1) want = Math.max(want, lim((e.box === 'cvt' ? .38 : .3) * thr));
    }
    if (neutral) want = e.idle + (e.red - e.idle) * thr * .8; want = Math.min(e.red, Math.max(e.idle, want)); const rate = (this.manual ? 14 : want > this.rpm ? 5.5 : 7) * (want > this.rpm ? this.v.up : this.v.dn) * dt; this.rpm += (want - this.rpm) * Math.min(1, rate); this.load += ((this.cut > 0 ? 0 : thr) - (this.load ||= 0)) * Math.min(1, dt * 9); // what is heard while a gear goes in: an automatic hardly lets go, a clutch lets go for a moment, and the engine never falls silent
    this.heard += ((this.cut > 0 && thr > .15 ? thr * (e.box === 'man' ? .5 : .8) : thr) - this.heard) * Math.min(1, dt * 13); if (this.v.hyb) { this.ev = neutral || thr > .5 || v > 13 && thr > .12 || v > 24 ? 1.6 : (this.ev || 0) - dt; this.off = this.ev > 0 ? 0 : 1; } return this.rpm;
  }
  load = 0; od = 1; heard = 0; quick = 1;
}

/* ---------- recordings ---------- */
const raw = new Map(), get = f => { let p = raw.get(f); if (!p) { p = fetch(`data/snd/${f}.json`).then(r => { if (!r.ok) throw new Error(f); return r.json(); }); p.catch(() => raw.delete(f)); raw.set(f, p); } return p; };
const LUT = Float32Array.from({ length: 256 }, (_, b) => { const m = (b - 128) / 127; return Math.sign(m) * (256 ** Math.abs(m) - 1) / 255; });
// one packed loop to an audio buffer; the ends are blended so that it repeats without a click
function unpack(c, d, rate, smooth = 0) { const s = atob(d), n = s.length, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = LUT[s.charCodeAt(i)]; if (smooth) for (let i = 0; i < smooth; i++) { const t = i / smooth; x[i] *= t; x[n - 1 - i] *= t; } const b = c.createBuffer(1, n, rate); b.copyToChannel(x, 0); return b; }
const SAME = { tucson: 'sportage', haval: 'sportage', grande: 'corolla', corolla09: 'corolla', crown97: 'markx', crown13: 'city', camry: 'city' }; // four quiet 4-cylinder engines share a recording
const banks = new Map(); export function bank(c, id) { const f = SAME[id] || id; let p = banks.get(f); if (!p) { p = get(f).then(q => q.loops.map(l => ({ f: l.f, b: unpack(c, l.d, q.rate) }))); p.catch(() => banks.delete(f)); banks.set(f, p); } return p; }
export const river = c => get('river').then(q => unpack(c, q.loops[0].d, q.rate));
// firing pulses per second at this engine speed, laid over the range that was recorded
function place(e, L, rpm) { const hz = r => r / 120 * e.f.length, lo = hz(e.idle), hi = hz(e.red), a = Math.max(lo, L[0].f * .78), b = Math.min(hi, L[L.length - 1].f * 1.42), t = Math.log(hz(rpm) / lo) / Math.log(hi / lo); return a * (Math.max(a * 1.6, b) / a) ** Math.min(1.02, Math.max(0, t)); }

// spare engine, if the long recordings cannot be used: neighbouring loops cross-fade as the engine speeds up; lifting off closes the filter
class Loops {
  constructor(c, out, id) {
    this.c = c; this.id = id; this.e = ENGINES[id]; this.out = c.createGain(); this.out.gain.value = 0; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = .4; this.lp.frequency.value = 900; this.low = c.createBiquadFilter(); this.low.type = 'lowshelf'; this.low.frequency.value = 160; this.low.gain.value = 3; this.lp.connect(this.low).connect(this.out); this.out.connect(out); this.L = []; this.src = []; this.boost = 0; this.ph = 0;
    bank(c, id).then(L => { if (this.dead) return; for (const l of L) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = l.b; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.lp); s.start(0, Math.random() * l.b.duration); this.L.push({ s, g, f: l.f }); this.src.push(s); } this.ok = 1; }).catch(() => { if (!this.dead) this.synth(); });
  }
  synth() { const c = this.c; for (const rpm of steps(this.id)) { const { d, rpm: exact } = loop(this.id, rpm, 1), b = c.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.lp); s.start(); this.L.push({ s, g, f: exact / 120 * this.e.f.length }); this.src.push(s); } }
  set(rpm, load, gain, dt = .03) {
    const t = this.c.currentTime, S = this.L, n = S.length, e = this.e, r = (rpm - e.idle) / (e.red - e.idle); if (n) {
      this.ph += dt; const wob = 1 + (1 - Math.min(1, r * 6)) * .012 * (Math.sin(this.ph * 7.3) + Math.sin(this.ph * 17.1) * .6), F = place(e, S, rpm) * wob; let k = 0; while (k < n - 2 && F > S[k + 1].f) k++; const f = n < 2 ? 0 : Math.min(1, Math.max(0, Math.log(F / S[k].f) / Math.log(S[k + 1].f / S[k].f)));
      S.forEach((q, j) => { const a = j === k ? Math.cos(f * 1.5708) : j === k + 1 ? Math.sin(f * 1.5708) : 0; q.g.gain.setTargetAtTime(a, t, .035); if (a > 0) q.s.playbackRate.setTargetAtTime(Math.min(1.7, Math.max(.6, F / q.f)), t, .025); });
      this.lp.frequency.setTargetAtTime(Math.min(15000, (700 + 1500 * r) * (1 + load * (5 + 6 * r))), t, .05);
    }
    this.boost += (load * Math.min(1, r * 1.7) - this.boost) * Math.min(1, dt * (load > .3 ? 1.6 : 6));
    this.out.gain.setTargetAtTime(gain * e.lv * (.5 + .45 * r + .4 * load), t, .05);
  }
  stop() { this.dead = 1; const t = this.c.currentTime; this.out.gain.setTargetAtTime(0, t, .04); for (const s of this.src) s.stop(t + .3); setTimeout(() => this.out.disconnect(), 500); }
}

// Long recordings of real engines (data/eng), played by engine-core.js so that every firing follows the revs.
// Per vehicle: [recording, size of the sound (over 1 = smaller engine), drive under load, loudness, dB at each of BAND]
const BAND = [70, 150, 380, 900, 2000, 4200];
const REAL = {
  alto: ['inside', 1.16, .5, 1.90, [8.3, -1.3, -5.5, -3.4, -3.9, 0.1]],
  mehran: ['three', 1.12, .7, 1.72, [-11, -9.5, -3.4, 8.1, 13, 10.1]],
  bolan: ['three', 1.02, 1.1, 1.59, [-6.9, -6.2, -5.5, 8.6, 11.6, 12.8]],
  wagonr: ['three', .97, .3, 2.06, [-7.5, -4.5, -5.2, 7.9, 11.6, 12.2]],
  vitz: ['inside', 1.03, .2, 2.17, [13, -2.2, -4.6, -7, -3.7, -5.4]],
  cultus: ['civic', 1.08, .4, 1.97, [-0.3, -6.7, 3, -2.8, 2.4, -1]],
  swift: ['camry', 1.12, .4, 2.19, [7.5, 4.3, -3.2, -6.6, -7.6, -7.4]],
  city: ['civic', .99, .6, 1.74, [0.4, -9.7, 4.6, -4.8, 1.5, 2.9]],
  corolla: ['omega', 1.06, .3, 1.69, [11.4, -7.3, 6.3, 4.6, -1, 2.8]],
  grande: ['camry', .98, .3, 1.88, [13, 5.6, -4.6, -8.7, -10, -9.2]],
  yaris: ['camry', 1.05, .3, 1.96, [10.3, 4.5, -3.5, -7, -8.3, -6.8]],
  corolla09: ['camry', 1.02, .35, 2.02, [10.1, 4.6, -3.4, -7, -7.6, -7.1]],
  crown97: ['jz', 0.92, .35, 1.18, [13, 13, -3.2, -4.5, -9.6, -11]],
  crown13: ['camry', .92, .25, 1.86, [13, 5.2, -4.9, -8.2, -8.5, -8.3]],
  camry: ['camry', .9, .4, 2.01, [13, 4.5, -4.3, -7.6, -7.5, -8]],
  civic: ['tfsi', 1.06, .8, 1.60, [-10.2, 2.9, 3.3, -1, -4.2, -2.7]],
  typer: ['cos', 1, 2, 1.34, [6.2, -1.6, -1.3, 1.6, 0.6, 3.3]],
  haval: ['tfsi', 0.92, .5, 1.42, [-2.2, 4.8, 1.9, -2.9, -3.2, -2.6]],
  sportage: ['omega', .95, .3, 1.98, [8.1, -7.4, 4.6, 5.3, -2.1, 1.6]],
  tucson: ['omega', 1, .3, 1.81, [6.4, -6.6, 4, 5.4, -3.1, -1]],
  prado: ['camry', .84, .4, 2.27, [13, -2, -1, -8.3, -6.5, -6.5]],
  markx: ['six', 1.05, .8, 1.73, [-1.9, 5.9, -0.2, -2.5, -1.9, 2.8]],
  supra: ['six', 0.95, 1.6, 2.56, [-5.4, 3.3, -0.5, -1.6, -1.9, 7.1]],
  supra4: ['jz', 1, 2.4, 1.52, [4, 7.1, -0.9, 0.1, -2.6, -1.5]],
  r34: ['sky', 1.03, 2.4, 1.92, [-11, -3.9, -5.2, 7.4, 6, 11.9]],
  p911: ['flat6', 1.12, 2, 1.75, [0.5, 3.5, -9.3, 1.4, 9.6, 11.4]],
  lc300: ['v8', .92, .5, 1.91, [13, 8.7, -8.5, 0.9, -1, -6.2]],
  rs6: ['bav', .97, 1.6, 2.52, [4.9, 3.5, -9.3, 0.5, 5.2, 6.8]],
  mustang: ['muscle', .9, 2.2, 2.47, [11.7, 5.4, -8.2, 1.4, -0.7, -3.8]],
  gt3: ['charger', 1.1, 3, 2.60, [6.1, 0.4, -10.5, 6, 8.3, 6.6]],
  agera: ['bav', 1.12, 2.5, 2.60, [4.5, 2.5, -8.5, 1.5, 7, 8]],
  hellcat: ['charger', .93, 2.4, 2.55, [9, 3, -8.5, 3, 3, 1]],
  r35: ['flat6', .97, 2.2, 1.85, [3, 4, -8, 1, 7, 8]],
  evo2: ['cos', .94, 1.8, 1.45, [6.5, 0, -1.5, 1, 0, 1.5]],
  sec: ['v8', .88, 1.6, 2.05, [12, 8, -7, 1, 1, -3]],
  m3gtr: ['bav', 1.2, 2.8, 2.55, [3, 2, -8, 3, 8, 9]],
  contgt3: ['bav', 1, 2.8, 2.60, [7, 4, -9, 2, 6.5, 7.5]],
  spur: ['v8', .97, .8, 2, [10, 6, -7, -1, -2, -6]],
  h2r: ['cos', 1.5, 2.8, 1.5, [0, -2, -2, 3, 5, 6]],
  fortuner: ['hilux', 1.03, .6, 1.72, [13, -1.8, 1, 0.6, -5, -5]],
  revo: ['hilux', 0.97, .9, 1.78, [13, -2.9, 2.7, -0.5, -4.6, -4.9]],
  hiace: ['van', 0.93, .8, 1.33, [13, -0.2, 0.4, -1.5, -4.1, -5.5]],
  truck: ['heavy', .9, 1.4, 2.11, [7.1, -2.2, 6.1, -2, -1.8, -7.7]],
  bus: ['heavy', 1, .9, 1.87, [5.5, -0.4, 7, -2.2, -3.2, -8.4]],
  movers: ['heavy', 1, .9, 1.87, [5.5, -0.4, 7, -2.2, -3.2, -8.4]],
  rick: ['rick', 1.05, 1.6, 1.17, [10.2, -2.6, 2.4, -2.4, -2.8, 1.6]],
  bike: ['bike', 1.05, .9, 1.37, [-4.5, -10.1, -0.7, 5.9, 5.9, 3.8]],
};
// A better engine sounds like a better engine. Per vehicle, the engine that goes in at stage 1, 2 and 3 ('' = its own engine, tuned harder)
const SMALL = ['city', 'typer', 'supra4'], FOUR = ['civic', 'typer', 'supra4'], SWAP = { alto: SMALL, mehran: SMALL, bolan: SMALL, wagonr: SMALL, vitz: SMALL, cultus: FOUR, swift: FOUR, city: FOUR, corolla: FOUR, grande: FOUR, corolla09: FOUR, crown13: FOUR, yaris: FOUR, camry: FOUR, haval: FOUR, sportage: FOUR, tucson: FOUR, civic: ['', 'typer', 'supra4'], typer: ['', 'r34', 'supra4'], prado: ['civic', 'lc300', 'mustang'], fortuner: ['', 'lc300', 'mustang'], revo: ['', 'lc300', 'mustang'], hiace: ['', 'lc300', 'rs6'], lc300: ['', 'rs6', 'mustang'], evo2: ['', 'typer', 'supra4'], sec: ['', 'rs6', 'mustang'], spur: ['', 'rs6', 'gt3'] };
const fits = new Map(); export function fitted(id, k = 0) { // the engine under the bonnet: its data, its recording and its name
  const key = id + k; let q = fits.get(key); if (q) return q; const own = ENGINES[id], far = k > 3, d = far ? DONORS[k - 4] : k ? SWAP[id]?.[k - 1] || id : id, D = ENGINES[d], R = REAL[d], self = d === id, up = self ? far ? 0 : k : far ? .5 : k * .4;
  const e = self && !k ? own : { ...D, box: own.box, gears: own.gears, horn: own.horn, tune: own.tune, n: self ? own.n + ['', ', tuned', ', big cams', ', race engine'][k] : D.n, rough: D.rough + (self && !far ? .05 * k : 0), pop: Math.min(1, (D.pop || 0) + (own.diesel && self || D.diesel ? 0 : far ? .15 : .14 * k)) };
  const v = { ...BASE, ...VIBE[d], ...(self && !k ? {} : { hyb: 0 }) }; q = { key, e, d, v, name: e.n, r: [R[0], R[1] * [1, .97, .92, .87][self && !far ? k : 0], R[2] + up * .9, R[3] * (k ? self ? 1 + .06 * (far ? 0 : k) : far ? 1.12 : (own.diesel ? 1.42 : d === 'city' ? 1.4 : 1.1) + .05 * k : 1), R[4].map((g, i) => Math.max(-9, Math.min(13, g + up * [1.6, 1.4, .3, .7, 1.1, 1.1][i])))] }; fits.set(key, q); return q;
}
const reels = new Map(); function reel(c, f) {
  let p = reels.get(f); if (p) return p; p = (async () => {
    const r = await fetch(`data/eng/${f}.json`); if (!r.ok) throw new Error(f); const q = await r.json(), s = atob(q.d), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i);
    const x = (await c.decodeAudioData(u.buffer)).getChannelData(0), k = c.sampleRate / q.rate; let at = 0, top = 0; for (let i = 0; i < q.lead * k * 1.2; i++) { const v = Math.abs(x[i]); if (v > top) { top = v; at = i; } if (i > (q.lead - 200) * k && top > .4) break; } // the click at the start shows how late this browser's decoder is
    const late = at - q.click * k + q.lead * k; return { x, n: q.n, m: q.m.map(l => { let t = 0; return l.map(v => (t += v) * k + late); }) };
  })(); p.catch(() => reels.delete(f)); if (reels.size > 3) reels.delete(reels.keys().next().value); reels.set(f, p); return p;
}
// the player runs beside the page as a worklet; where that is not allowed it runs inside the page
const ready = new WeakMap(); function player(c) {
  let p = ready.get(c); if (!p) ready.set(c, p = c.audioWorklet ? c.audioWorklet.addModule(new URL('./engine-core.js', import.meta.url).href).then(() => 1, () => 0) : Promise.resolve(0));
  return p.then(async ok => {
    if (ok) try { const w = new AudioWorkletNode(c, 'real-engine', { numberOfInputs: 0, outputChannelCount: [1] }); return { node: w, tell: d => w.port.postMessage(d), end: () => { w.port.postMessage({ end: 1 }); w.disconnect(); } }; } catch { /* use the page */ }
    const { Core } = await import('./engine-core.js'), core = new Core(c.sampleRate), w = c.createScriptProcessor(1024, 1, 1); w.onaudioprocess = e => core.render(e.outputBuffer.getChannelData(0)); return { node: w, tell: d => core.tell(d), end: () => { w.onaudioprocess = null; w.disconnect(); } };
  });
}
const CURVE = Float32Array.from({ length: 1025 }, (_, i) => { const v = (i / 512 - 1) * 4; return (Math.tanh(v + .12 * v * v / (1 + v * v)) - 0) * .5; });
const CAP = Float32Array.from({ length: 2049 }, (_, i) => { const v = i / 1024 - 1, a = Math.abs(v); return Math.sign(v) * (a < .55 ? a : .55 + .3 * Math.tanh((a - .55) / .3)); }); // never harsh, however loud
// the car body and the road around it: short echoes, different left and right, so that the engine is not a dry sound in the middle of the head
const rooms = new WeakMap(); function room(c) {
  let b = rooms.get(c); if (b) return b; const R = c.sampleRate, n = R * .11 | 0; b = c.createBuffer(2, n, R); let e = 0; const ch = [0, 1].map(k => { const rnd = mulberry(77 + k * 913), x = new Float32Array(n); for (let i = 0; i < 11; i++) { const at = (.0021 + .024 * rnd() ** 1.4) * R | 0; x[at] += (rnd() < .5 ? -1 : 1) * Math.exp(-at / R * 45) * 3.4; } for (let i = R * .008 | 0; i < n; i++) x[i] += (rnd() * 2 - 1) * Math.exp(-i / R * 42) * .22; let l = 0, h = 0; for (let i = 0; i < n; i++) { l += (x[i] - l) * .36; h += (l - h) * .016; x[i] = l - h; e += x[i] * x[i]; } return x; });
  ch.forEach((x, k) => { for (let i = 0; i < n; i++) x[i] /= Math.sqrt(e / 2); b.copyToChannel(x, k); }); rooms.set(c, b); return b;
}
export class Engine {
  constructor(c, out, id, stage = 0) {
    const fit = fitted(id, stage); this.key = fit.key; this.c = c; this.id = id; const e = this.e = fit.e, [fam, size, drive, vol, tone] = fit.r; this.drive = drive; this.vol = vol; this.boost = 0; this.ph = 0; this.f = e.idle / 120 * e.f.length;
    const v = this.v = fit.v; this.run = 1; const eq = (type, f, g, q = .7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = g; b.Q.value = q; return b; };
    this.out = c.createGain(); this.out.gain.value = 0; this.pre = c.createGain(); const sh = c.createWaveShaper(); sh.curve = CURVE; sh.oversample = '2x'; this.post = c.createGain(); const cap = this.cap = c.createWaveShaper(); cap.curve = CAP; this.lp = eq('lowpass', 1200, 0, .5); this.pull = eq('peaking', 240, 0, .8); this.cam = eq('peaking', 1250, 0, .7);
    this.pre.gain.value = .25; this.post.gain.value = 2; const line = [eq('highpass', 34, 0), ...BAND.map((f, i) => eq(i < 5 ? 'peaking' : 'highshelf', f, tone[i], 1)), this.pre, sh, this.post, this.pull, this.cam, this.lp, this.out, cap]; for (let i = 1; i < line.length; i++) line[i - 1].connect(line[i]);
    const dry = this.dry = c.createGain(), wet = this.wet = c.createGain(), air = c.createConvolver(); air.normalize = false; air.buffer = room(c); dry.gain.value = .74; wet.gain.value = .27; // a changed silencer: more of everything the factory one holds back
    this.pg = c.createGain(); this.pd = c.createWaveShaper(); this.pl = eq('peaking', 170, 0, .9); this.ph1 = eq('highshelf', 1300, 0); cap.connect(this.pl).connect(this.ph1).connect(this.pd).connect(this.pg); this.pg.connect(dry).connect(out); this.pg.connect(air).connect(wet).connect(out); this.pipe(Engine.level, Engine.valve);
    const sing = type => { const o = c.createOscillator(), g = c.createGain(); o.type = type; g.gain.value = 0; o.connect(g).connect(out); o.start(); return { o, g }; }; this.sings = []; if (v.wh) this.sings.push(this.wh = sing('sine')); if (v.hyb) this.sings.push(this.mo = sing('sine'), this.mo2 = sing('triangle')); this.own = 1;
    Promise.all([player(c), reel(c, fam)]).then(([p, bank]) => { if (this.dead) return p.end(); this.p = p; p.tell({ bank, N: e.f.length, s: size, rough: .02 + e.rough * .3, pat: v.pat, lag: v.lag, pure: v.pure, knock: v.knock, top: e.red / 120 * e.f.length, l: 0, f: this.f, now: 1 }); p.node.connect(line[0]); this.ok = 1; }).catch(() => { if (!this.dead) { this.spare = new Loops(c, out, fit.d); this.ok = 1; } });
  }
  // a silencer: [open, dB down low, dB up high, loudness, grit]. valve = shut until the pedal is well down
  pipe(q, valve) { if (!this.pg) return; q ||= [1, 0, -1.5, .92, 1]; this.q = q; this.valve = valve; this.open = q[0]; this.pl.gain.value = q[1]; this.ph1.gain.value = q[2]; this.pg.gain.value = q[3]; const d = q[4]; this.pd.curve = d > 1 ? Float32Array.from({ length: 1025 }, (_, i) => { const v = (i / 512 - 1) * d; return Math.tanh(v) * .92 / Math.tanh(d); }) : null; }
  set(rpm, load, gain, dt = .03, off = 0, v = 0) {
    if (this.spare) { this.spare.set(rpm, load, gain, dt); this.boost = this.spare.boost; return; }
    const t = this.c.currentTime, e = this.e, r = Math.max(0, (rpm - e.idle) / (e.red - e.idle)), V = this.v; this.ph += dt; const wob = 1 + (1 - Math.min(1, r * 6)) * .011 * V.hunt * (Math.sin(this.ph * 7.3) * .6 + Math.sin(this.ph * 17.1) * .5 + Math.sin(this.ph * 2.9) * .7);
    this.f = rpm / 120 * e.f.length * wob; this.p?.tell({ f: this.f, l: load }); if (V.cam) this.cam.gain.setTargetAtTime(V.cam[1] * Math.min(1, Math.max(0, (r - V.cam[0]) * 14)) * (.35 + .65 * load), t, .04);
    this.run += ((off ? 0 : 1) - this.run) * Math.min(1, dt * (off ? 5 : 9));
    const k = 1 + this.drive * load * (.45 + .55 * r); this.pre.gain.setTargetAtTime(.25 * k, t, .03); this.post.gain.setTargetAtTime(2 / k ** .72, t, .03); this.pull.gain.setTargetAtTime(4 * load - 1.5, t, .05); this.lp.frequency.setTargetAtTime(Math.min(15000, (1250 + 1650 * r) * (1 + load * (3.5 + 5 * r)) * (this.open || 1)), t, .05);
    if (this.valve) { const k = this.vk = (this.vk || 0) + ((load > .55 || r > .7 ? 1 : 0) - (this.vk || 0)) * Math.min(1, dt * 7), q = this.q; this.open = .8 + (q[0] - .8) * k; this.pl.gain.setTargetAtTime(q[1] * k, t, .04); this.ph1.gain.setTargetAtTime(-5 + (q[2] + 5) * k, t, .04); }
    this.boost += (load * Math.min(1, r * 1.7) - this.boost) * Math.min(1, dt * (load > .3 ? V.spool : 6)); if (this.wh) { const b = this.boost; this.wh.o.frequency.setTargetAtTime(V.wh[0] + V.wh[1] * b * (.7 + .3 * r), t, .06); this.wh.g.gain.setTargetAtTime(this.own * V.wh[2] * b * b * gain * 1.4, t, .06); }
    if (this.mo) { const q = gain * Math.min(1, v / 3) * (.35 + .65 * load) * (1 - .6 * this.run); this.mo.o.frequency.setTargetAtTime(180 + v * 62, t, .05); this.mo2.o.frequency.setTargetAtTime(90 + v * 23, t, .05); this.mo.g.gain.setTargetAtTime(q * .035, t, .08); this.mo2.g.gain.setTargetAtTime(q * .03, t, .08); }
    this.out.gain.setTargetAtTime(this.ok ? this.run * gain * this.vol * (.5 * (1 + .2 * V.sh[0] * Math.max(0, 1 - r * 4)) + .36 * r + load * (.26 + .36 * r)) : 0, t, .05);
  }
  stop() { this.dead = 1; this.spare?.stop(); const t = this.c.currentTime; for (const q of this.sings) { q.g.gain.setTargetAtTime(0, t, .04); q.o.stop(t + .4); } this.out.gain.setTargetAtTime(0, t, .04); setTimeout(() => { this.p?.end(); this.cap.disconnect(); this.dry.disconnect(); this.wet.disconnect(); }, 500); }
}

// a passing vehicle: one recording, bent by its speed towards or away from us
export class Passing {
  constructor(c, out) { this.c = c; this.g = c.createGain(); this.g.gain.value = 0; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 5000; this.p = c.createStereoPanner ? c.createStereoPanner() : null; this.lp.connect(this.g); if (this.p) this.g.connect(this.p).connect(out); else this.g.connect(out); }
  use(id) { if (this.id === id) return; this.id = id; const c = this.c, t = c.currentTime; if (this.s) { this.s.stop(t); this.s.disconnect(); this.s = null; } this.g.gain.setValueAtTime(0, t); bank(c, id).then(L => { if (this.id !== id || this.s) return; const l = L[Math.min(1, L.length - 1)]; this.s = c.createBufferSource(); this.s.buffer = l.b; this.s.loop = true; this.s.connect(this.lp); this.s.start(0, Math.random() * l.b.duration); }).catch(() => { }); }
  set(gain, rate, pan) { const t = this.c.currentTime; this.g.gain.setTargetAtTime(gain * (ENGINES[this.id]?.lv || 1), t, .06); if (this.s) this.s.playbackRate.setTargetAtTime(rate, t, .06); if (this.p) this.p.pan.setTargetAtTime(pan, t, .06); }
}

/* ---------- horns: real ones, each at its own pitch. The truck plays a tune written for this game on a real air horn ---------- */
const HORN = { alto: ['small', 1], mehran: ['small', .9], cultus: ['small', .96], wagonr: ['small', 1.06], swift: ['nissan', 1.05], vitz: ['toyota', 1.1], corolla: ['toyota', .94], yaris: ['toyota', 1.04], city: ['honda', 1.03], civic: ['honda', 1.1], markx: ['nissan', .95], sportage: ['nissan', 1], tucson: ['nissan', 1.09], grande: ['toyota', .98], camry: ['toyota', .88], corolla09: ['toyota', 1.01], crown97: ['toyota', .9], crown13: ['toyota', .85], haval: ['nissan', .97], typer: ['honda', 1.14], r34: ['nissan', 1.08], p911: ['nissan', 1.17], rs6: ['nissan', .92], mustang: ['jeep', 1.12], agera: ['nissan', 1.2], hellcat: ['jeep', 1.05], r35: ['nissan', 1.04], evo2: ['nissan', .9], sec: ['nissan', .86], m3gtr: ['honda', 1.06], contgt3: ['honda', .88], spur: ['nissan', .82], h2r: ['small', 1.35], gt3: ['honda', .9], fortuner: ['jeep', .92], prado: ['jeep', 1], lc300: ['nissan', .84], revo: ['jeep', 1.08], supra: ['nissan', 1.13], supra4: ['honda', .94], bolan: ['small', .85], hiace: ['jeep', .85], bus: ['bus', 1], movers: ['bus', .94], rick: ['small', 1.3], bike: ['small', 1.5], truck: ['truck', 1] };
// beats and notes (half steps above the horn's own note); two pipes sound together
const TUNE = [[0, 0], [1, 4], [1.5, 7], [2, 9], [3, 7], [3.5, 4], [4, 5], [5, 9], [5.5, 7], [6, 4], [7, 2], [7.5, 4], [8, 0], [9, -3], [9.5, 0], [10, 2], [11, 4], [11.5, 2], [12, 0], [13, 7], [13.5, 4], [14, 0]], BEAT = .19, BARS = 16;
const horns = new Map(); export function hornBuffer(c, id) {
  const [k, p] = HORN[id] || HORN.alto; let q = horns.get(k); if (!q) { q = get('horns').then(async h => { const b = unpack(c, h.horns[k], h.rate); if (k !== 'truck') return b;
    const len = BARS * BEAT, O = new OfflineAudioContext(1, Math.ceil(len * 32000), 32000), pipe = O.createBuffer(1, b.length, h.rate); pipe.copyToChannel(b.getChannelData(0), 0); TUNE.forEach(([at, n], i) => { const t = at * BEAT, e = Math.min(BARS, TUNE[i + 1]?.[0] ?? BARS) * BEAT - .025; for (const [d, a] of [[0, .62], [n === 4 || n === 9 || n === -3 ? -4 : -3, .4]]) { const s = O.createBufferSource(), g = O.createGain(); s.buffer = pipe; s.loop = true; s.playbackRate.value = 2 ** ((n + d) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .018); g.gain.setValueAtTime(a, Math.max(t + .02, e - .03)); g.gain.linearRampToValueAtTime(0, e); s.connect(g).connect(O.destination); s.start(t); s.stop(e + .01); } }); return O.startRendering(); }); q.catch(() => horns.delete(k)); horns.set(k, q); }
  return q.then(b => ({ b, p }));
}
