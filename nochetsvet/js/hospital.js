// Карта больницы. Два длинных коридора во всю длину, четыре поперечных, посередине вестибюль, вокруг два десятка разных комнат.
// В каждом проёме стальная штора: человек бьёт по кнопке на стене, и она падает сверху. Клетка = 1 метр, как и на остальных картах.
import { T, index, rules, rng } from './map.js';
import { hang } from './cloth.js';
import { cameras } from './cams.js';
import { zone } from './lock.js';
import { circuits } from './wires.js';

export const W = 100, H = 64, CEIL = 4.1, LINTEL = 2.95;
export const Q = { HALL: 20, LOBBY: 21, WARD: 22, ARCHIVE: 23, DRUGS: 24, DINING: 25, STAFF: 26, SURGERY: 27, XRAY: 28, COLD: 29, BATH: 30, CHAPEL: 31, STERILE: 32, CELLS: 33, BOILERS: 34, LAUNDRY: 35, KITCHEN: 36, ADMIT: 37 };
export const Q_NAMES = { 20: 'Коридор', 21: 'Вестибюль', 22: 'Палата', 23: 'Архив', 24: 'Аптека', 25: 'Столовая', 26: 'Пост охраны', 27: 'Операционная', 28: 'Рентген', 29: 'Морг', 30: 'Душевая', 31: 'Часовня', 32: 'Стерилизационная', 33: 'Изолятор', 34: 'Котельная', 35: 'Прачечная', 36: 'Кухня', 37: 'Приёмный покой' };
// стены в белой плитке, а не в краске
export const TILED = [Q.SURGERY, Q.COLD, Q.BATH, Q.STERILE, Q.KITCHEN, Q.LAUNDRY];
const DIR = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };

export function buildHospital() {
  const n = W * H, type = new Uint8Array(n), region = new Uint8Array(n), top = new Float32Array(n), sight = new Float32Array(n), grass = new Uint8Array(n), arc = new Uint8Array(n), glass = new Uint8Array(n), face = new Int8Array(n).fill(-1);
  const discs = [], lamps = [], jars = [], props = [], doors = [], rooms = [], gate = new Array(n).fill(null), windows = [];
  const I = (x, z) => z * W + x, R = rng(1907);
  const carve = (x0, z0, x1, z1, r) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = I(x, z); if (type[i] === T.VOID) { type[i] = T.FLOOR; region[i] = r; } } rooms.push({ x0, z0, x1, z1, r }); };
  const box = (x0, z0, x1, z1, ty, h, s = h) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = I(x, z); type[i] = ty; top[i] = h; sight[i] = s; } };
  const put = (k, x0, z0, x1, z1, ty, h, s, dir = 's', o = {}) => { box(x0, z0, x1, z1, ty, h, s); props.push({ k, x0, z0, x1, z1, h, dir, s: R(), ...o }); };
  const disc = (kind, x, z, r, h, s = h, o = {}) => { const d = { kind, x, z, r, top: h, sight: s, yaw: R() * 6.283, ...o }; discs.push(d); return d; };

  // ---------- коридоры и комнаты
  carve(4, 17, 96, 21, Q.HALL); carve(4, 43, 96, 47, Q.HALL);
  for (const x of [4, 24, 72, 92]) carve(x, 21, x + 4, 43, Q.HALL);
  carve(43, 22, 57, 42, Q.LOBBY);
  for (const [x0, x1, r] of [[4, 18, Q.WARD], [19, 33, Q.WARD], [34, 45, Q.BATH], [46, 58, Q.CHAPEL], [59, 72, Q.SURGERY], [73, 84, Q.STERILE], [85, 96, Q.CELLS]]) carve(x0, 4, x1, 16, r);
  for (const [x0, x1, r] of [[4, 17, Q.BOILERS], [18, 31, Q.LAUNDRY], [32, 44, Q.KITCHEN], [45, 57, Q.ADMIT], [58, 70, Q.WARD], [71, 84, Q.WARD], [85, 96, Q.COLD]]) carve(x0, 48, x1, 60, r);
  carve(9, 22, 23, 31, Q.ARCHIVE); carve(9, 32, 23, 42, Q.WARD); carve(29, 22, 42, 31, Q.DRUGS); carve(29, 32, 42, 42, Q.DINING);
  carve(58, 22, 71, 31, Q.STAFF); carve(58, 32, 71, 42, Q.WARD); carve(77, 22, 91, 31, Q.XRAY); carve(77, 32, 91, 42, Q.ADMIT);

  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const i = I(x, z); if (type[i] !== T.VOID) continue; let near = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= W || Z >= H) continue; const j = I(X, Z); if (type[j] === T.FLOOR) near = Math.max(near, region[j]); }
    if (near) { type[i] = T.WALL; top[i] = sight[i] = 9; region[i] = near; }
  }

  // ---------- проёмы. ax 'x' - проём тянется вдоль x в стене z = line, 'z' - наоборот. hall - штора поперёк всего коридора
  const door = (ax, a0, a1, line, hall) => {
    const X = ax === 'x', d = { id: doors.length, ax, x0: X ? a0 : line, z0: X ? line : a0, x1: X ? a1 : line + 1, z1: X ? line + 1 : a1, hall: !!hall };
    d.x = (d.x0 + d.x1) / 2; d.z = (d.z0 + d.z1) / 2; d.w = a1 - a0;
    for (let z = d.z0; z < d.z1; z++) for (let x = d.x0; x < d.x1; x++) { const i = I(x, z); type[i] = T.FLOOR; top[i] = sight[i] = 0; region[i] = Q.HALL; gate[i] = d; }
    doors.push(d); return d;
  };
  for (const x of [4, 24, 72, 92]) for (const z of [21, 42]) door('x', x, x + 4, z, true);
  for (const x of [30, 70]) for (const z of [17, 43]) door('z', z, z + 4, x, true);
  for (const z of [21, 42]) door('x', 48, 52, z);
  for (const x of [9, 24, 38, 50, 64, 77, 89]) door('x', x, x + 3, 16);
  for (const x of [8, 22, 36, 49, 62, 75, 88]) door('x', x, x + 3, 47);
  for (const [z, x] of [[7, 18], [8, 45], [6, 72]]) door('z', z, z + 3, x);
  for (const [z, x] of [[52, 17], [51, 44], [52, 70]]) door('z', z, z + 3, x);
  for (const x of [14, 33, 63, 82]) door('x', x, x + 3, 21);
  for (const x of [12, 35, 61, 84]) door('x', x, x + 3, 42);
  for (const [z, x] of [[25, 23], [35, 8], [25, 42], [35, 28], [25, 71], [36, 57], [25, 91], [35, 76]]) door('z', z, z + 3, x);
  // кнопки по обе стороны проёма и с обеих сторон стены. У коридорной шторы своей стены рядом нет - тогда на боковой
  const wall = (x, z) => type[I(x | 0, z | 0)] === T.WALL, floor = (x, z) => type[I(x | 0, z | 0)] === T.FLOOR && !gate[I(x | 0, z | 0)];
  const wire = () => { for (const d of doors) { const X = d.ax === 'x', a0 = X ? d.x0 : d.z0, a1 = X ? d.x1 : d.z1, l = X ? d.z0 : d.x0, P = (a, q, na, nq) => (X ? { x: a, z: q, nx: na, nz: nq } : { x: q, z: a, nx: nq, nz: na }), ok = (b) => wall(b.x - b.nx * 0.2, b.z - b.nz * 0.2) && floor(b.x + b.nx * 0.4, b.z + b.nz * 0.4); d.btn = [];
    for (const s of [-1, 1]) { const f = s < 0 ? l : l + 1; for (const e of [-1, 1]) { const c = e < 0 ? a0 : a1, b = P(c + e * 0.3, f, 0, s); if (ok(b)) d.btn.push(b); else { const w = P(c, f + s * 0.5, -e, 0); if (ok(w)) d.btn.push(w); } } } } };
  // пролом в стене: человек протиснется, чудовище нет
  const holes = []; for (const [x, z] of [[33, 12], [58, 13], [84, 12], [31, 56], [57, 55], [84, 51], [19, 31], [38, 31], [66, 31], [80, 31]]) { const i = I(x, z); type[i] = T.FLOOR; top[i] = sight[i] = 0; region[i] = Math.max(region[i - 1], region[i + 1]); holes.push({ x, z, ax: type[i - 1] === T.WALL ? 'x' : 'z' }); }
  // окна в наружных стенах: у каждой комнаты по два-три, за ними снег и луна
  for (const r of rooms) { if (r.r === Q.HALL || r.r === Q.BOILERS || r.r === Q.COLD) continue; const z = r.z0 === 4 ? 3 : r.z1 === 60 ? 60 : -1; if (z < 0) continue; const k = r.x1 - r.x0 > 12 ? 3 : 2; for (let a = 0; a < k; a++) windows.push({ x: Math.round(r.x0 + (r.x1 - r.x0) * (a + 0.5) / k) - 0.0, z, w: 1.7, dir: z === 3 ? 's' : 'n' }); }
  for (const z of [18, 45]) { windows.push({ x: 3, z: z + 0.5, w: 1.8, dir: 'e' }, { x: 96, z: z + 0.5, w: 1.8, dir: 'w' }); }

  // ---------- мебель
  const bed = (x, z, dir) => { const v = dir === 'n' || dir === 's'; put('bed', x, z, x + (v ? 1 : 2), z + (v ? 2 : 1), T.TABLE, 0.8, 1, dir); };
  const table = (k, x, z, w, d, dir = 's', h = 0.8, s = h + 0.05) => put(k, x, z, x + w, z + d, T.TABLE, h, s, dir);
  const solid = (k, x, z, w, d, dir, h, s = h, o) => put(k, x, z, x + w, z + d, T.BED, h, s, dir, o);
  const rack = (k, x, z, w, d, dir, h = 2.3) => put(k, x, z, x + w, z + d, T.SHELF, h, h, dir);
  const lock = (x, z, c, dir) => { const [a] = DIR[dir], run = a ? [0, 1] : [1, 0]; for (let q = 0; q < c; q++) { const X = x + run[0] * q, Z = z + run[1] * q; put('lock', X, Z, X + 1, Z + 1, T.LOCK, 2.1, 2.1, dir); face[I(X, Z)] = 'nswe'.indexOf(dir); } };
  const lamp = (x, z) => { lamps.push({ id: lamps.length, x, z, y: 0 }); disc('lamp', x, z, 0.5, 3, 1); };
  const jar = (x, z) => jars.push({ id: jars.length, x, z, y: 0 });
  // капельницы и кресла стоят не намертво: это тела с массой, их двигают и роняют (loose.js)
  const loose = [], drip = (x, z) => loose.push({ k: 'drip', x, z, yaw: R() * 6.283 }), chair = (x, z) => loose.push({ k: 'wheel', x, z, yaw: R() * 6.283 });

  // палаты: койки изголовьем к стене, шкафы у входа
  for (const x of [5, 8, 13, 16]) bed(x, 4, 'n'); bed(4, 13, 'w'); lock(13, 15, 3, 'n'); lock(17, 12, 2, 'w'); drip(7.2, 5.2); jar(4.6, 9.5);
  for (const x of [20, 23, 27, 30]) bed(x, 4, 'n'); bed(19, 9, 'w'); bed(19, 12, 'w'); lock(28, 15, 4, 'n'); table('desk', 25, 10, 2, 1); drip(29.4, 5.4); lamp(30.5, 9.5);
  for (const z of [33, 39]) bed(9, z, 'w'); bed(21, 33, 'e'); bed(21, 38, 'e'); bed(21, 40, 'e'); bed(13, 32, 'n'); lock(16, 41, 4, 'n'); chair(17.5, 36.6); jar(22.5, 36.5);
  for (const x of [59, 64, 68]) bed(x, 32, 'n'); bed(69, 36, 'e'); bed(69, 39, 'e'); lock(65, 41, 3, 'n'); lock(58, 40, 2, 'e'); table('desk', 62, 36, 2, 1); jar(70.4, 34.6);
  for (const x of [59, 62, 66, 69]) bed(x, 58, 's'); bed(58, 50, 'w'); lock(66, 48, 3, 's'); chair(60.6, 53.4); jar(69.4, 50.5);
  for (const x of [72, 75, 79, 82]) bed(x, 58, 's'); bed(82, 54, 'e'); lock(71, 48, 3, 's'); lock(79, 48, 3, 's'); lamp(77.5, 54); drip(74.4, 58.6);
  // душевая: перегородки, ванны
  for (const x of [36, 39, 42]) box(x, 4, x + 1, 7, T.WALL, 2.05, 2.05), props.push({ k: 'stall', x0: x, z0: 4, x1: x + 1, z1: 7, h: 2.05, dir: 's', s: R() }); solid('bath', 34, 13, 1, 2, 'w', 0.6); solid('bath', 42, 13, 1, 2, 'e', 0.6); table('bench', 37, 10, 3, 1, 's', 0.8); lock(43, 15, 1, 'n'); jar(34.6, 9.5);
  // часовня: скамьи рядами, проход посередине
  for (const z of [7, 9, 11]) { solid('pew', 47, z, 4, 1, 'n', 0.5); solid('pew', 53, z, 4, 1, 'n', 0.5); } solid('altar', 50, 4, 4, 1, 's', 1.05); lock(47, 15, 2, 'n'); lock(56, 15, 2, 'n'); lamp(55.5, 5.6); jar(47, 5);
  // операционная: стол под большой лампой, инструменты
  solid('op', 65, 8, 1, 2, 'n', 0.95); table('steel', 61, 5, 2, 1, 's', 0.9); table('steel', 68, 11, 1, 2, 'e', 0.9); rack('glass', 59, 4, 1, 4, 'e', 2.1); lock(59, 11, 3, 'e'); drip(66.8, 8); drip(64.3, 7.4); jar(70.8, 14.6);
  // стерилизационная: автоклавы
  disc('auto', 75, 5.6, 0.95, 1.7); disc('auto', 78.2, 5.6, 0.95, 1.7); table('steel', 80, 9, 3, 1, 's', 0.9); rack('glass', 83, 4, 1, 3, 'w', 2.1); lock(74, 15, 2, 'n'); jar(74.5, 10.5);
  // изолятор: три бокса с перегородками
  for (const x of [88, 92]) box(x, 4, x + 1, 10, T.WALL, 9, 9); bed(85, 5, 'w'); bed(90, 4, 'n'); bed(94, 5, 'e'); lock(86, 15, 2, 'n'); table('desk', 93, 13, 2, 1); lamp(88.5, 10.7); jar(95, 9.4);
  // архив: стеллажи с узкими проходами
  for (const x of [11, 14, 17]) rack('files', x, 25, 1, 5, 'e', 2.4); table('desk', 20, 23, 2, 1); lock(18, 22, 2, 's'); jar(20.5, 29.8); jar(9.6, 30.2);
  // аптека
  rack('glass', 37, 22, 4, 1, 's', 2.1); rack('glass', 29, 23, 1, 5, 'e', 2.1); table('counter', 33, 26, 5, 1, 's', 0.9); lock(38, 30, 3, 'n'); lock(30, 30, 3, 'n'); jar(36.5, 24);
  // столовая: длинные столы
  for (const z of [34, 37]) { table('long', 31, z, 4, 1); table('long', 37, z, 4, 1); } table('long', 31, 40, 3, 1); lock(39, 41, 3, 'n'); lamp(36, 40.2); jar(29.7, 33);
  // пост охраны: под стеной мониторов низкие шкафы с записью, пульт из двух столов, за ним диван и шкафчики смены
  solid('deck', 58, 22, 1, 6, 'e', 0.78); solid('post', 61, 24, 1, 2, 'e', 0.8, 0.8); solid('post', 61, 26, 1, 2, 'e', 0.8, 0.8); table('desk', 66, 25, 2, 1); solid('sofa', 63, 30, 3, 1, 'n', 0.45); lock(67, 22, 3, 's'); lock(58, 28, 3, 'e'); jar(69.6, 29.6);
  // рентген: аппарат, свинцовая ширма
  solid('xray', 83, 26, 1, 2, 'n', 0.9, 1.2); box(78, 27, 81, 28, T.WALL, 2.05, 2.05); props.push({ k: 'lead', x0: 78, z0: 27, x1: 81, z1: 28, h: 2.05, dir: 's', s: R() }); table('desk', 78, 29, 2, 1); lock(87, 22, 3, 's'); table('gurney', 88, 29, 2, 1, 'e', 0.9); jar(77.6, 23.6);
  // приёмный покой: каталки, скамьи
  table('gurney', 79, 34, 1, 2, 'n', 0.9); table('gurney', 82, 37, 2, 1, 'e', 0.9); solid('bench', 87, 32, 3, 1, 's', 0.46); lock(77, 39, 2, 'e'); lock(88, 41, 3, 'n'); lamp(86.5, 36.5); jar(90.4, 38.5);
  solid('bench', 45, 59, 3, 1, 'n', 0.46); solid('bench', 54, 59, 3, 1, 'n', 0.46); table('counter', 49, 53, 4, 1, 's', 0.95); lock(54, 48, 3, 's'); table('gurney', 46, 56, 1, 2, 'n', 0.9); chair(55.2, 53.4); jar(50.5, 55);
  // котельная
  disc('boiler', 8, 57, 1.7, 9, 4); disc('boiler', 13, 57, 1.7, 9, 4); solid('coal', 4, 53, 2, 2, 'e', 0.7); rack('tools', 12, 48, 3, 1, 's', 2); lock(15, 48, 2, 's'); lamp(11, 52); jar(5, 49);
  // прачечная: машины, тележки, столы для глажки
  for (const x of [19, 21, 23, 25]) solid('washer', x, 58, 1, 1, 'n', 1.15); table('long', 21, 53, 4, 1, 's', 0.9); solid('cart', 28, 51, 1, 2, 'e', 0.85); lock(27, 48, 4, 's'); jar(30.4, 59.3);
  // кухня: плита, разделочные столы
  solid('range', 35, 54, 3, 2, 's', 0.92, 1); table('steel', 40, 52, 3, 1, 's', 0.9); table('steel', 33, 50, 1, 3, 'e', 0.9); rack('pots', 38, 59, 5, 1, 'n', 2); lock(41, 48, 3, 's'); jar(33, 58.8);
  // морг: холодильные камеры во всю стену, столы
  rack('fridge', 87, 59, 8, 1, 'n', 2.3); table('slab', 88, 53, 1, 2, 'n', 0.9); table('slab', 92, 53, 1, 2, 'n', 0.9); lock(93, 48, 3, 's'); jar(94.8, 56.6);
  // вестибюль: стойка регистратуры, колонны, скамьи вдоль стен
  table('counter', 47, 25, 6, 1, 's', 1.05, 1.1); for (const x of [46.5, 53.5]) for (const z of [29, 37]) disc('column', x, z, 0.42, 9, 9); solid('bench', 43, 29, 1, 4, 'e', 0.46); solid('bench', 56, 29, 1, 4, 'w', 0.46); lock(43, 39, 3, 'e'); lock(56, 23, 3, 'w'); lamp(43.3, 23.3); jar(45.3, 22.8); jar(55.4, 40.8);
  // коридоры: каталки у стен, скамьи, шкаф у поста. Середина всегда свободна
  for (const [x, z] of [[20, 17], [46, 20], [86, 17], [20, 46], [55, 43], [80, 46]]) table('gurney', x, z, 2, 1, 'e', 0.9);
  for (const [x, z, c, d] of [[34, 17, 2, 's'], [59, 17, 2, 's'], [16, 43, 2, 's'], [40, 46, 2, 'n'], [66, 43, 2, 's'], [6, 17, 2, 's']]) lock(x, z, c, d);
  for (const [x, z] of [[27, 30], [72, 30], [7, 30], [92, 30]]) solid('bench', x, z, 1, 3, x % 4 ? 'w' : 'e', 0.46);
  chair(54.4, 18); chair(26, 44.4); chair(74.6, 24.4);

  // остальная подвижная мелочь: у неё свой счёт случайностей, чтобы план здания от неё не менялся
  const litter = () => {
    const q = rng(4217), open = (x, z, r = 0.3) => { for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const i = I((x + a) | 0, (z + b) | 0); if (type[i] !== T.FLOOR || top[i] > 0 || gate[i]) return false; } return !discs.some((d) => Math.hypot(d.x - x, d.z - z) < d.r + r + 0.25) && !loose.some((d) => !d.y && Math.hypot(d.x - x, d.z - z) < r + 0.62); };
    const clear = (x, z) => doors.every((d) => Math.hypot(Math.max(d.x0 - x, 0, x - d.x1), Math.max(d.z0 - z, 0, z - d.z1)) > 1.3) && holes.every((h) => Math.hypot(h.x + 0.5 - x, h.z + 0.5 - z) > 1.5), set = (k, x, z, r, yaw = q() * 6.283) => { if (!open(x, z, r) || !clear(x, z)) return false; loose.push({ k, x, z, yaw }); return true; };
    const fore = (p, u, v) => { const [a, b] = DIR[p.dir], cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, d = (a ? p.x1 - p.x0 : p.z1 - p.z0) / 2; return [cx + a * (d + v) - b * u, cz + b * (d + v) + a * u]; };   // перед мебелью, с лица
    for (const p of props) {
      const r = q(), s = q() < 0.5 ? -1 : 1;
      if (p.k === 'bed' && r < 0.55) { const [a, b] = DIR[p.dir], cx = (p.x0 + p.x1) / 2 + a * 0.55, cz = (p.z0 + p.z1) / 2 + b * 0.55; set('drip', cx - b * s * 0.86, cz + a * s * 0.86, 0.27) || set('drip', cx + b * s * 0.86, cz - a * s * 0.86, 0.27); }   // у изголовья
      if (p.k === 'desk' || p.k === 'post') set('stool', ...fore(p, -0.1 + r * 0.3, 0.42), 0.26);
      if (p.k === 'op') { const [x, z] = [p.x0 - 0.5, p.z1 - 0.6]; set('stool', x, z, 0.26); }
      if (p.k === 'steel' || p.k === 'counter') { const X = p.x1 - p.x0 > p.z1 - p.z0, n = Math.max(1, Math.round((X ? p.x1 - p.x0 : p.z1 - p.z0) * (p.k === 'steel' ? 1.5 : 0.7))); for (let i = 0; i < n; i++) { const t = (i + 0.3 + q() * 0.4) / n, w = 0.3 + q() * 0.34; loose.push({ k: q() < 0.45 ? 'dish' : 'vial', x: X ? p.x0 + t * (p.x1 - p.x0) : p.x0 + w, z: X ? p.z0 + w : p.z0 + t * (p.z1 - p.z0), y: p.h, yaw: q() * 6.283 }); } }
    }
    // мониторы на столах новой больницы: стоят, пока их не заденут
    const yaw = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }; for (const p of props) { if (p.k !== 'desk' && p.k !== 'counter') continue; const D = p.dir || 's', al = D === 's' || D === 'n', w = al ? p.x1 - p.x0 : p.z1 - p.z0, d = al ? p.z1 - p.z0 : p.x1 - p.x0, at = (u, v) => (D === 's' ? [p.x0 + u, p.z0 + v] : D === 'n' ? [p.x1 - u, p.z1 - v] : D === 'e' ? [p.x0 + v, p.z1 - u] : [p.x1 - v, p.z0 + u]), put = (u, v, a) => { const [x, z] = at(u, v); for (const o of loose) if (o.y && Math.hypot(o.x - x, o.z - z) < 0.42) { const s = Math.sign(al ? o.x - x : o.z - z) || 1; if (al) o.x = x + s * 0.44; else o.z = z + s * 0.44; } loose.push({ k: 'screen', x, z, y: p.k === 'desk' ? 0.8 : p.h, yaw: yaw[D] + a, clean: true }); }; if (p.k === 'desk') put(w * 0.45, d * 0.34, 0); else for (let u = 0.75; u < w - 0.4; u += 1.9) put(u, d * 0.55, Math.PI); }
    // по ведру в каждой комнате, у стены и не в проходе
    for (const o of rooms) { if (o.r === Q.COLD || o.r === Q.CHAPEL) continue; const hall = o.r === Q.HALL; for (let n = 0, m = 0; n < 60 && m < (hall && o.x1 - o.x0 > 20 ? 3 : 1); n++) { const e = (q() * 4) | 0, t = 0.08 + q() * 0.84, x = e < 2 ? o.x0 + t * (o.x1 - o.x0) : e === 2 ? o.x0 + 0.24 : o.x1 - 0.24, z = e > 1 ? o.z0 + t * (o.z1 - o.z0) : e === 0 ? o.z0 + 0.24 : o.z1 - 0.24; if (set('bin', x, z, 0.15)) m++; } }
  };

  // столик с ампулами в операционной: с него начинается ночь (draw9.js), а потом он просто стоит на пути
  const lot = { x: 62.6, z: 11.2 }; disc('lot', lot.x, lot.z, 0.48, 0.93, 0);

  litter();
  wire(); const buckets = index(discs, W, H);
  const M = { W, H, ward: true, dome: { x: -99, z: -99, r: 0.1 }, pond: { x: -99, z: -99, rx: 0.1, rz: 0.1 }, type, region, top, sight, grass, arc, glass, face, gate, doors, holes, windows, rooms, props, discs, loose, lamps, valves: [], jars, buckets, water: () => false, roof: () => CEIL,
    lot, start: { x: 50, z: 33 }, spawnG: [], spawnM: { x: 50, z: 33, y: 0 }, names: Q_NAMES };
  // сколько ночного неба доходит до места: у окна светлее, в глубине коридора почти ничего
  const room = (x, z) => rooms.find((r) => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1);
  M.dusk = (x, z) => { const r = room(x, z); let v = 0.36; for (const w of windows) { const wx = w.dir === 'e' ? w.x + 1 : w.x, wz = w.dir === 's' ? w.z + 1 : w.z; if (room(wx + (w.dir === 'e' ? 0.5 : w.dir === 'w' ? -0.5 : 0), wz + (w.dir === 's' ? 0.5 : w.dir === 'n' ? -0.5 : 0)) !== r) continue; v = Math.max(v, 0.36 + 0.7 * Math.max(0, 1 - Math.hypot(x - wx, z - wz) / 9)); } return v; };
  M.cloths = hang(M, [Q.WARD], DIR);
  M.slit = new Set(holes.map((h) => I(h.x, h.z))); zone(M);
  // номера палат: по ним и таблички над дверями, и имена камер
  { let n = 0; for (const d of doors) if (!d.hall) for (const s of [-1, 1]) { const at = (o) => { const e = (d.ax === 'x' ? d.z0 : d.x0) + 0.5 + o; return d.ax === 'x' ? [d.x, e] : [e, d.z]; }, r = room(...at(-s)); if (r?.r === Q.WARD && !r.no) r.no = ++n; } }
  // пост охраны: пульт, стена мониторов напротив и камеры по всему зданию
  M.post = { id: 0, x: 61.5, z: 26, x0: 61, z0: 24, x1: 62, z1: 28, yaw: -Math.PI / 2, wall: 58, prog: 0 }; M.cams = cameras(M);
  circuits(M, wall, (x, z) => { const i = I(x | 0, z | 0); return type[i] === T.FLOOR && !top[i] && !gate[i]; });
  for (let k = 0; k < 8; k++) M.spawnG.push({ x: 47 + (k % 4) * 2, z: 32 + (k >> 2) * 2.4 });
  return rules(M);
}
