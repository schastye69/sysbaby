// Усадьба 300 x 300 м для «Заражения». В центре та самая оранжерея, но ворота выломаны, вокруг посёлок
// садовников, ельник, старые теплицы, замёрзший пруд, кладбище и лесопилка. Клетка = 1 метр.
import { T, R as ROOM, DOME, GATES, rng, rules, index, buildMap } from './map.js';

export const EW = 300, EH = 300;
export const AT = { x: 98, z: 110 };           // угол оранжереи на большой карте
export const GATES_AT = GATES.map(([a, b, c, d]) => [((a + c) / 2 | 0) + AT.x, ((b + d) / 2 | 0) + AT.z]);   // ворота оранжереи
export const CORE = [AT.x + 3, AT.z + 3, AT.x + 100, AT.z + 76];
export const Z = { YARD: 11, HOUSE: 12, HOT: 13, ICE: 14, BARN: 15 };   // комнаты усадьбы, номера идут после комнат оранжереи
export const ICE = { x: 252, z: 148, rx: 29, rz: 23 };
export const AREAS = [
  ['Посёлок', 14, 14, 96, 98], ['Молодой ельник', 110, 12, 190, 96], ['Старые теплицы', 204, 12, 288, 98], ['Замёрзший пруд', 214, 112, 290, 186],
  ['Чёрный лес', 204, 198, 290, 290], ['Поле с пугалами', 106, 204, 194, 290], ['Лесопилка', 12, 204, 96, 290], ['Кладбище', 10, 108, 92, 194],
];

export function buildEstate() {
  const W = EW, H = EH, n = W * H, I = (x, z) => z * W + x, core = buildMap(true), r = rng(20260), rr = (a, b) => a + (b - a) * r();
  const type = new Uint8Array(n).fill(T.FLOOR), region = new Uint8Array(n).fill(Z.YARD), top = new Float32Array(n), sight = new Float32Array(n), grass = new Uint8Array(n), arc = new Uint8Array(n), glass = new Uint8Array(n);
  const discs = [], lamps = [], valves = [], jars = [], houses = [], firs = [], props = [], busy = new Uint8Array(n);
  const inb = (x, z) => x >= 0 && z >= 0 && x < W && z < H;

  // ---------- оранжерея ----------
  for (let z = 0; z < core.H; z++) for (let x = 0; x < core.W; x++) {
    const i = z * core.W + x, j = I(x + AT.x, z + AT.z); if (core.type[i] === T.VOID) continue;
    type[j] = core.type[i]; region[j] = core.region[i]; top[j] = core.top[i]; sight[j] = core.sight[i]; grass[j] = core.grass[i]; arc[j] = core.arc[i]; glass[j] = core.glass[i]; busy[j] = 1;
  }
  for (const d of core.discs) discs.push({ ...d, x: d.x + AT.x, z: d.z + AT.z, in: true });
  for (const l of core.lamps) lamps.push({ ...l, x: l.x + AT.x, z: l.z + AT.z });
  for (const v of core.valves) valves.push({ ...v, x: v.x + AT.x, z: v.z + AT.z, box: [v.box[0] + AT.x, v.box[1] + AT.z, v.box[2] + AT.x, v.box[3] + AT.z] });
  for (const j of core.jars) jars.push({ ...j, x: j.x + AT.x, z: j.z + AT.z });
  // щели между корпусами и глухие дворики: туда чудовище не пролезет, а человек бы застрял. Там кусты и сугробы
  { const seen = new Uint8Array(n), wide = (x, z) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (busy[I(x + a, z + b)]) return false; return true; }, q = [I(AT.x, AT.z)]; seen[q[0]] = 1;
    while (q.length) { const i = q.pop(), x = i % W, z = (i / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = z + b, j = I(X, Y); if (X < AT.x || Y < AT.z || X >= AT.x + core.W || Y >= AT.z + core.H || seen[j] || !wide(X, Y)) continue; seen[j] = 1; q.push(j); } }
    const open = (x, z) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (seen[I(x + a, z + b)]) return true; return false; };
    for (let z = AT.z; z < AT.z + core.H; z++) for (let x = AT.x; x < AT.x + core.W; x++) { const i = I(x, z); if (busy[i] || open(x, z)) continue; type[i] = T.HEDGE; top[i] = sight[i] = 3; busy[i] = 1; } }

  const free = (x, z, d) => { for (let b = Math.floor(z - d); b <= z + d; b++) for (let a = Math.floor(x - d); a <= x + d; a++) if (!inb(a, b) || busy[I(a, b)]) return false; return true; };
  const keep = (x0, z0, x1, z1) => { for (let z = Math.floor(z0); z < z1; z++) for (let x = Math.floor(x0); x < x1; x++) if (inb(x, z)) busy[I(x, z)] = 1; };
  const rect = (x0, z0, x1, z1, ty, h, s = h, reg = 0) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = I(x, z); type[i] = ty; top[i] = h; sight[i] = s; busy[i] = 1; if (reg) region[i] = reg; } };
  const disc = (kind, x, z, rad, h, s = h, o = {}) => { const d = { kind, x, z, r: rad, top: h, sight: s, ...o }; discs.push(d); keep(x - rad, z - rad, x + rad, z + rad); return d; };
  const weeds = (cx, cz, rx, rz) => { for (let z = Math.floor(cz - rz); z <= cz + rz; z++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { if (!inb(x, z)) continue; const i = I(x, z); if (type[i] === T.FLOOR && region[i] === Z.YARD && !busy[i] && ((x + 0.5 - cx) / rx) ** 2 + ((z + 0.5 - cz) / rz) ** 2 < 1) { grass[i] = 1; busy[i] = 1; } } };
  const lamp = (x, z, y = 0) => { lamps.push({ id: lamps.length, x, z, y }); disc('lamp', x, z, 0.55, y + 3, y + 1); };
  const jar = (x, z, y = 0) => jars.push({ id: jars.length, x, z, y });
  // сруб или теплица: стены в клетку, проломы [сторона, от, ширина]. В пролом шириной 3 пройдёт и чудовище, в один метр - только человек, окно перепрыгивают
  const hut = (kind, x0, z0, x1, z1, gaps, rise = 3) => {
    const reg = { house: Z.HOUSE, hot: Z.HOT, barn: Z.BARN }[kind], g = kind === 'hot', eave = kind === 'barn' ? 4.4 : g ? 3.4 : 3; rect(x0, z0, x1, z1, T.FLOOR, 0, 0, reg);
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (x === x0 || z === z0 || x === x1 - 1 || z === z1 - 1) { const i = I(x, z); type[i] = T.WALL; top[i] = 9; sight[i] = g ? 0.6 : 9; glass[i] = g ? 1 : 0; }
    const doors = []; for (const [side, at, w, sill = 0] of gaps) for (let k = 0; k < w; k++) { const [x, z] = side === 'n' ? [x0 + at + k, z0] : side === 's' ? [x0 + at + k, z1 - 1] : side === 'w' ? [x0, z0 + at + k] : [x1 - 1, z0 + at + k], i = I(x, z); type[i] = sill ? T.SILL : T.FLOOR; top[i] = sill; sight[i] = sill; glass[i] = 0; if (!k) doors.push({ side, at, w, sill }); }
    // перед входом не должно ничего вырасти
    for (const [side, at, w] of gaps) { const m = at + w / 2, [x, z] = side === 'n' ? [x0 + m, z0 - 2] : side === 's' ? [x0 + m, z1 + 2] : side === 'w' ? [x0 - 2, z0 + m] : [x1 + 2, z0 + m]; keep(x - 2, z - 2, x + 2, z + 2); }
    keep(x0 - 1, z0 - 1, x1 + 1, z1 + 1);
    // печь в глухом углу и стол у другой стены: за ними можно встать, а проход к дверям свободен
    if (kind === 'house') { const near = (x, z, d) => gaps.some(([side, at, w]) => { const m = at + w / 2, [a, b] = side === 'n' ? [x0 + m, z0 + 0.5] : side === 's' ? [x0 + m, z1 - 0.5] : side === 'w' ? [x0 + 0.5, z0 + m] : [x1 - 0.5, z0 + m]; return Math.hypot(a - x, b - z) < d + w / 2; }), C = [[x0 + 1, z0 + 1], [x1 - 3, z0 + 1], [x0 + 1, z1 - 3], [x1 - 3, z1 - 3]].filter(([x, z]) => !near(x + 1, z + 1, 2.2)); if (C.length) { const [x, z] = C[0]; rect(x, z, x + 2, z + 2, T.STOVE, 2, 1.9, reg); } if (C.length > 1) { const [x, z] = C[C.length - 1]; rect(x, z + (z === z0 + 1 ? 0 : 1), x + 2, z + (z === z0 + 1 ? 1 : 2), T.TABLE, 0.85, 0, reg); } }
    houses.push({ kind, x0, z0, x1, z1, eave, rise, doors });
  };
  const box = (x, z, w, d, h, ty = T.CRATE) => { rect(x, z, x + w, z + d, ty, h); };
  const prop = (kind, x, z, yaw = 0, o = {}) => props.push({ kind, x, z, yaw, ...o });
  const fence = (x0, z0, x1, z1, skip = []) => { const dx = Math.sign(x1 - x0), dz = Math.sign(z1 - z0), L = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)); for (let k = 0; k <= L; k++) { const x = x0 + dx * k, z = z0 + dz * k, i = I(x, z); if (skip.some(([a, b]) => k >= a && k < b) || busy[i]) continue; type[i] = T.FENCE; top[i] = 1.1; sight[i] = 0.5; busy[i] = 1; region[i] = dx ? Z.YARD : Z.YARD; } };
  // костёр: вокруг него начинает ночь одна из восьми групп
  const camps = [], camp = (x, z) => { camps.push({ x, z }); keep(x - 6, z - 6, x + 6, z + 6); disc('fire', x, z, 0.75, 0.5, 0.4); };

  // ---------- посёлок ----------
  hut('house', 20, 20, 32, 30, [['s', 4, 3], ['e', 4, 1, 0.95], ['w', 3, 1]]); hut('house', 42, 18, 55, 28, [['s', 5, 3], ['w', 4, 1, 0.95], ['n', 9, 1, 0.95]]); hut('house', 66, 20, 77, 31, [['w', 4, 3], ['s', 5, 1], ['e', 5, 1, 0.95]]);
  hut('house', 18, 44, 28, 56, [['e', 4, 3], ['n', 4, 1, 0.95], ['w', 8, 1]]); hut('barn', 44, 44, 60, 56, [['n', 6, 4], ['s', 6, 4], ['e', 8, 1, 0.95]], 4); hut('house', 74, 46, 86, 56, [['w', 4, 3], ['s', 8, 1, 0.95], ['n', 3, 1]]);
  hut('house', 22, 72, 34, 82, [['n', 5, 3], ['e', 6, 1, 0.95], ['s', 3, 1]]); hut('house', 48, 72, 60, 83, [['n', 4, 3], ['w', 6, 1, 0.95], ['e', 3, 1]]); hut('house', 74, 70, 85, 81, [['n', 4, 3], ['s', 4, 1], ['w', 6, 1, 0.95]]);
  camp(37, 37); camp(66, 64); lamp(33, 60); lamp(62, 38); lamp(41, 88);
  disc('well', 48, 36, 1.3, 1.05, 0.9); disc('well', 68, 88, 1.3, 1.05, 0.9);
  for (const [x, z, w, d, h] of [[34, 22, 1, 4, 1], [57, 20, 2, 1, 1], [64, 34, 1, 1, 1], [30, 47, 1, 3, 1], [62, 47, 1, 3, 2], [88, 50, 1, 2, 1], [36, 75, 1, 4, 1], [62, 76, 2, 1, 1], [87, 74, 1, 3, 1]]) box(x, z, w, d, h);
  fence(16, 34, 34, 34, [[8, 12]]); fence(80, 34, 96, 34, [[6, 10]]); fence(16, 64, 30, 64, [[5, 9]]); fence(64, 60, 64, 58); fence(90, 60, 90, 78, [[7, 11]]);
  for (const [x, z, a] of [[40, 46, 0], [36, 66, 1.2], [70, 40, 0.6]]) prop('line', x, z, a); prop('sled', 58, 34, 0.7); prop('sled', 30, 66, 2.1);

  // ---------- молодой ельник: ряды посадок ----------
  hut('house', 144, 44, 157, 54, [['s', 5, 3], ['n', 3, 1, 0.95], ['e', 6, 1]]); camp(150, 66); lamp(128, 40); lamp(172, 72); disc('tower', 176, 30, 1.5, 9, 9);
  box(141, 47, 1, 4, 1); box(159, 46, 2, 1, 1);
  for (let z = 17; z < 96; z += 4.6) for (let x = 111; x < 190; x += 4.4) if (r() < 0.8) { const a = x + rr(-0.5, 0.5), b = z + rr(-0.6, 0.6); if (free(a, b, 1.6)) { disc('fir', a, b, 0.32, 9, 9); firs.push([a, b, rr(3.4, 6.4), 0]); } }

  // ---------- старые теплицы ----------
  hut('hot', 210, 22, 223, 66, [['n', 5, 3], ['s', 5, 3], ['e', 20, 3], ['w', 9, 1], ['w', 33, 1]], 2.6); hut('hot', 231, 22, 244, 66, [['n', 5, 3], ['s', 5, 3], ['w', 28, 3], ['e', 12, 3], ['e', 36, 1]], 2.6); hut('hot', 252, 22, 265, 66, [['n', 5, 3], ['s', 5, 3], ['w', 18, 3], ['e', 30, 1], ['w', 38, 1]], 2.6);
  for (const x of [210, 231, 252]) for (const z of [28, 36, 45, 54]) { if (r() < 0.85) rect(x + 2, z, x + 4, z + 5, T.TABLE, 0.9, 1.05); if (r() < 0.85) rect(x + 9, z, x + 11, z + 5, T.TABLE, 0.9, 1.05); }
  hut('barn', 270, 74, 284, 86, [['w', 4, 4], ['n', 5, 1], ['s', 8, 3]], 4); camp(238, 80); lamp(227, 44); lamp(248, 90); lamp(276, 40); disc('tank', 215, 80, 2.6, 9, 4.6);
  for (const [x, z, w, d, h] of [[226, 28, 1, 3, 1], [247, 56, 1, 2, 2], [268, 50, 2, 1, 1], [222, 74, 2, 1, 1], [262, 78, 1, 3, 1]]) box(x, z, w, d, h);

  // ---------- замёрзший пруд ----------
  for (let z = ICE.z - ICE.rz | 0; z <= ICE.z + ICE.rz; z++) for (let x = ICE.x - ICE.rx | 0; x <= ICE.x + ICE.rx; x++) { const d = ((x + 0.5 - ICE.x) / ICE.rx) ** 2 + ((z + 0.5 - ICE.z) / ICE.rz) ** 2; if (d < 1) { region[I(x, z)] = Z.ICE; busy[I(x, z)] = 1; } }
  hut('house', 212, 118, 222, 129, [['e', 4, 3], ['s', 3, 1, 0.95], ['w', 4, 1]]); camp(216, 143); lamp(228, 176); lamp(284, 122); disc('boat', 240, 140, 1.5, 0.8, 0.6, { yaw: 0.6 }); disc('boat', 262, 158, 1.5, 0.8, 0.6, { yaw: 2.2 }); disc('boat', 224, 156, 1.5, 0.8, 0.6, { yaw: 1.3 });
  for (let k = 0; k < 15; k++) { const a = k / 15 * 6.283 + rr(-0.12, 0.12); if (k % 5 === 2) continue; weeds(ICE.x + Math.cos(a) * (ICE.rx + 3.4), ICE.z + Math.sin(a) * (ICE.rz + 3.4), rr(2.6, 4.2), rr(2.2, 3.4)); }

  // ---------- чёрный лес ----------
  hut('house', 240, 238, 252, 250, [['w', 4, 3], ['s', 5, 3], ['n', 5, 1, 0.95]], 5); camp(232, 226); lamp(260, 262); lamp(214, 262); lamp(272, 214);
  for (let k = 0; k < 9; k++) { const x = 254 + (k % 3) * 4, z = 236 + ((k / 3) | 0) * 4.4; if (free(x, z, 0.8)) disc('grave', x, z, 0.45, 1.0, 0.9, { yaw: rr(-0.2, 0.2) }); }

  // ---------- поле с пугалами ----------
  hut('barn', 142, 250, 158, 263, [['n', 6, 4], ['s', 6, 4], ['w', 5, 1, 0.95]], 4.4); camp(150, 226); lamp(122, 236); lamp(182, 258);
  for (let k = 0; k < 17; k++) { const x = rr(110, 190), z = rr(208, 286); if (free(x, z, 3)) disc('scare', x, z, 0.3, 9, 9, { yaw: rr(-3.1, 3.1) }); }
  for (let k = 0; k < 13; k++) { const x = rr(110, 190), z = rr(208, 286); if (free(x, z, 3.4)) disc('hay', x, z, 1.7, 2.3, 2.2); }
  for (let k = 0; k < 24; k++) weeds(rr(110, 190), rr(208, 286), rr(4, 8), rr(1.6, 2.6));
  fence(104, 202, 104, 290, [[14, 19], [44, 49], [70, 75]]); fence(196, 202, 196, 290, [[20, 25], [52, 57], [78, 82]]);

  // ---------- лесопилка ----------
  hut('barn', 40, 234, 62, 248, [['n', 4, 4], ['s', 13, 4], ['e', 5, 3], ['w', 6, 1]], 4); hut('house', 74, 262, 85, 272, [['w', 3, 3], ['n', 6, 1, 0.95], ['e', 5, 1]]); hut('house', 20, 262, 32, 272, [['e', 3, 3], ['s', 5, 1, 0.95], ['n', 6, 1]]);
  camp(50, 220); lamp(30, 250); lamp(68, 240); lamp(54, 270);
  for (const [x, z, w, d, h] of [[20, 216, 8, 2, 2], [20, 222, 8, 2, 1], [70, 214, 8, 2, 1], [70, 220, 8, 2, 2], [22, 236, 2, 8, 1], [28, 234, 2, 7, 2], [44, 256, 7, 2, 1], [58, 256, 6, 2, 2], [74, 246, 2, 7, 2], [80, 246, 2, 7, 1], [44, 280, 8, 2, 2], [46, 240, 6, 2, 1]]) rect(x, z, x + w, z + d, T.LOGS, h);
  prop('sled', 66, 252, 1); prop('sled', 38, 226, 2.4);

  // ---------- кладбище ----------
  hut('house', 48, 142, 60, 155, [['s', 4, 3], ['w', 6, 1], ['n', 5, 1, 0.95]], 6); camp(38, 166); lamp(26, 130); lamp(74, 178); lamp(78, 126);
  for (let z = 116; z < 190; z += 6.2) for (let x = 16; x < 88; x += 5) if (r() < 0.66) { const a = x + rr(-0.7, 0.7), b = z + rr(-0.7, 0.7); if (free(a, b, 1)) disc('grave', a, b, 0.45, 1.0, 0.9, { yaw: rr(-0.25, 0.25) }); }
  fence(12, 110, 90, 110, [[10, 15], [38, 43], [64, 69]]); fence(12, 192, 90, 192, [[14, 19], [46, 51], [66, 71]]); fence(91, 110, 91, 192, [[12, 17], [38, 44], [64, 69]]); fence(11, 110, 11, 192, [[30, 35], [58, 63]]);

  // ---------- двор вокруг оранжереи ----------
  lamp(150, 102); lamp(90, 148); lamp(208, 160); lamp(150, 198);
  for (const [x, z] of [[108, 104], [128, 103], [172, 104], [192, 103], [108, 196], [128, 197], [172, 196], [192, 197], [93, 124], [93, 170], [206, 124], [207, 176]]) rect(x, z, x + (z > 105 && z < 195 ? 1 : 6), z + (z > 105 && z < 195 ? 7 : 1), T.HEDGE, 3);

  // каменная ограда усадьбы
  for (let k = 0; k < W; k++) for (const [x, z] of [[k, 0], [k, 1], [k, H - 1], [k, H - 2], [0, k], [1, k], [W - 1, k], [W - 2, k]]) { const i = I(x, z); type[i] = T.WALL; top[i] = sight[i] = 9; busy[i] = 1; }

  // ---------- природа ----------
  const inside = (x, z, a) => x > a[1] && z > a[2] && x < a[3] && z < a[4], grid = new Map(), tooNear = (x, z, d) => { const gx = x / 5 | 0, gz = z / 5 | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) for (const q of grid.get((gz + b) * 99 + gx + a) || []) if (Math.hypot(q[0] - x, q[1] - z) < d) return true; return false; }, mark = (x, z) => { const k = (z / 5 | 0) * 99 + (x / 5 | 0); (grid.get(k) || grid.set(k, []).get(k)).push([x, z]); };
  for (const f of firs) mark(f[0], f[1]);
  const fir = (x, z, gap, h) => { if (x < 3 || z < 3 || x > W - 3 || z > H - 3 || !free(x, z, 1.1) || tooNear(x, z, gap)) return; const rad = 0.3 + h * 0.012; disc('fir', x, z, rad, 9, 9); firs.push([x, z, h, r() < 0.2 ? 1 : 0]); mark(x, z); };
  for (let k = 0; k < 9000; k++) { const x = rr(204, 292), z = rr(198, 292); fir(x, z, 3.5, rr(8, 16)); }
  for (let k = 0; k < 9000; k++) { const x = rr(3, 297), z = rr(3, 297), e = Math.min(x, z, W - x, H - z); if (e < 13 && r() < 1.2 - e / 13) fir(x, z, 3.4, rr(9, 17)); }
  for (let k = 0; k < 900; k++) { const x = rr(12, 288), z = rr(12, 288); if (inside(x, z, AREAS[5]) || inside(x, z, AREAS[2]) || r() < 0.3) continue; fir(x, z, 7, rr(6, 14)); }
  for (let k = 0; k < 130; k++) { const x = rr(14, 286), z = rr(14, 286); if (free(x, z, 2.6)) { const q = rr(0.9, 2.3); disc('rock', x, z, q, 0.5 + q * 0.42); } }
  for (let k = 0; k < 230; k++) weeds(rr(12, 288), rr(12, 288), rr(2, 4.6), rr(1.8, 3.8));
  for (let k = 0; k < 60; k++) { const x = rr(14, 280) | 0, z = rr(14, 280) | 0, a = r() < 0.5; if (free(x + (a ? 3 : 0.5), z + (a ? 0.5 : 3), 3.6)) rect(x, z, x + (a ? 5 + r() * 3 | 0 : 1), z + (a ? 1 : 5 + r() * 3 | 0), T.HEDGE, 3); }

  // соль: в домах и у ламп по всей усадьбе
  for (const h of houses) { const x = h.x0 + 1.6 + r() * (h.x1 - h.x0 - 3.2), z = h.z0 + 1.6 + r() * (h.z1 - h.z0 - 3.2), i = I(x | 0, z | 0); if (type[i] === T.FLOOR) jar(x, z); }
  for (const l of lamps.slice(core.lamps.length)) jar(l.x + 1.6, l.z + (r() < 0.5 ? 1.2 : -1.2));

  const M = { W, H, big: true, core, dome: { ...DOME, x: DOME.x + AT.x, z: DOME.z + AT.z }, pond: { ...core.pond, x: core.pond.x + AT.x, z: core.pond.z + AT.z }, type, region, top, sight, grass, arc, glass, discs, lamps, valves, jars, houses, firs, props, camps, buckets: index(discs, W, H), water: (x, z) => core.water(x - AT.x, z - AT.z), spawnG: [], spawnM: { x: AT.x + 52, z: AT.z + 28.6, y: 0 } };
  M.ice = (x, z) => ((x - ICE.x) / ICE.rx) ** 2 + ((z - ICE.z) / ICE.rz) ** 2 < 1;
  // насколько далеко от оранжереи: по этому числу наступает мороз
  M.depth = (x, z) => Math.hypot(Math.max(CORE[0] - x, x - CORE[2], 0), Math.max(CORE[1] - z, z - CORE[3], 0));
  return rules(M);
}
