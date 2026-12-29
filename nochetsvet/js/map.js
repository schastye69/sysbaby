// Карта оранжереи. Клетка = 1 метр. Прямоугольное живёт в клетках, круглое - в дисках.
export const W = 104, H = 80;
export const T = { VOID: 0, FLOOR: 1, WALL: 2, BED: 3, HEDGE: 4, CRATE: 5, TABLE: 6, STEP: 7, SHELF: 8, SILL: 9, FENCE: 10, LOGS: 11, STOVE: 12, LOCK: 13 };
export const R = { NONE: 0, FERN: 1, ORCHID: 2, DESERT: 3, POND: 4, MAZE: 5, SHED: 6, BOILER: 7, NURSERY: 8, DOME: 9, PASS: 10 };
export const ROOM_NAMES = ['', 'Папоротники', 'Орхидеи', 'Пустыня', 'Пруд', 'Лабиринт', 'Сарай', 'Котельная', 'Рассада', 'Купол', 'Переход'];
export const DOME = { x: 52, z: 38, r: 17 };
export const POND = { x: 17, z: 40, rx: 9, rz: 6.5 };

// Ворота оранжереи в большой усадьбе: прямоугольники в стенах
export const GATES = [[3, 14, 4, 17], [17, 3, 20, 4], [51, 3, 54, 4], [99, 14, 100, 17], [99, 68, 100, 71], [51, 75, 54, 76], [85, 75, 88, 76], [3, 62, 4, 65], [3, 38, 4, 41]];

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// gates - те же комнаты, но с выломанными воротами: так оранжерея стоит посреди большой усадьбы
export function buildMap(gates) {
  const n = W * H;
  const type = new Uint8Array(n), region = new Uint8Array(n);
  const top = new Float32Array(n), sight = new Float32Array(n);
  const grass = new Uint8Array(n), arc = new Uint8Array(n), glass = new Uint8Array(n);
  const discs = [], lamps = [], valves = [], jars = [], deco = [];
  const I = (x, z) => z * W + x;
  const inb = (x, z) => x >= 0 && z >= 0 && x < W && z < H;

  // --- полы ---
  const carve = (x0, z0, x1, z1, r) => {
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      const i = I(x, z);
      if (type[i] === T.VOID) { type[i] = T.FLOOR; region[i] = r; }
    }
  };
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++)
    if (Math.hypot(x + 0.5 - DOME.x, z + 0.5 - DOME.z) < DOME.r) { type[I(x, z)] = T.FLOOR; region[I(x, z)] = R.DOME; }
  carve(4, 4, 34, 26, R.FERN);
  carve(38, 4, 66, 17, R.ORCHID);
  carve(70, 4, 99, 28, R.DESERT);
  carve(4, 30, 30, 50, R.POND);
  carve(4, 54, 31, 73, R.MAZE);
  carve(38, 60, 66, 75, R.SHED);
  carve(70, 50, 99, 75, R.BOILER);
  carve(73, 32, 99, 46, R.NURSERY);
  for (const p of [
    [34, 8, 38, 13], [66, 8, 70, 13], [49, 17, 55, 24], [34, 19, 46, 24], [58, 19, 70, 24],
    [13, 26, 18, 30], [30, 35, 37, 41], [67, 35, 73, 41], [84, 28, 89, 32], [84, 46, 89, 50],
    [12, 50, 19, 54], [31, 65, 38, 70], [66, 65, 70, 70], [49, 52, 55, 60],
    [28, 50, 45, 54], [59, 50, 70, 55],
  ]) carve(...p, R.PASS);

  // --- стены: любая пустота рядом с полом ---
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const i = I(x, z);
    if (type[i] !== T.VOID) continue;
    let near = 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!inb(x + dx, z + dz)) continue;
      const j = I(x + dx, z + dz);
      if (type[j] !== T.VOID && type[j] !== T.WALL) near = Math.max(near, region[j]);
    }
    if (!near) continue;
    type[i] = T.WALL; top[i] = 9; region[i] = near;
    const d = Math.hypot(x + 0.5 - DOME.x, z + 0.5 - DOME.z);
    if (d < DOME.r + 1.6) { arc[i] = 1; region[i] = R.DOME; }
    const brick = region[i] === R.SHED || region[i] === R.BOILER;
    glass[i] = brick ? 0 : 1;
    sight[i] = brick ? 9 : 0.9;   // сквозь стекло видно
  }

  if (gates) for (const [x0, z0, x1, z1] of GATES) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = I(x, z); type[i] = T.FLOOR; region[i] = R.PASS; top[i] = sight[i] = glass[i] = 0; }

  const rect = (x0, z0, x1, z1, ty, h, s = h) => {
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      const i = I(x, z); type[i] = ty; top[i] = h; sight[i] = s;
    }
  };
  const disc = (kind, x, z, r, h, s = h, extra = {}) => { const d = { kind, x, z, r, top: h, sight: s, ...extra }; discs.push(d); return d; };
  const weeds = (cx, cz, rx, rz) => {
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const i = I(x, z);
      if (type[i] === T.FLOOR && ((x + 0.5 - cx) / rx) ** 2 + ((z + 0.5 - cz) / rz) ** 2 < 1) grass[i] = 1;
    }
  };
  const lamp = (x, z, y = 0) => {
    lamps.push({ id: lamps.length, x, z, y });
    disc('lamp', x, z, 0.55, y + 3, y + 1.0);
  };
  const jar = (x, z, y = 0) => jars.push({ id: jars.length, x, z, y });
  const valve = (x, z, box) => valves.push({ id: valves.length, x, z, box });

  // Папоротники
  rect(8, 8, 15, 12, T.BED, 0.8, 1.25); rect(21, 8, 28, 12, T.BED, 0.8, 1.25);
  rect(8, 18, 15, 22, T.BED, 0.8, 1.25); rect(21, 18, 28, 22, T.BED, 0.8, 1.25);
  for (const [x, z] of [[10, 10], [24.5, 10], [12.5, 20], [26, 20]]) disc('palm', x, z, 0.45, 9, 9);
  weeds(6, 24, 3.5, 2.6); weeds(31.5, 6, 3, 2.6); weeds(18, 6, 3, 2); weeds(31, 24, 3, 2);
  lamp(18, 15); jar(6, 6); jar(31, 15);

  // Орхидеи: столы, через которые удобно перемахивать
  rect(41, 7, 49, 9, T.TABLE, 0.9, 1.15); rect(55, 7, 63, 9, T.TABLE, 0.9, 1.15);
  rect(41, 12, 49, 14, T.TABLE, 0.9, 1.15); rect(55, 12, 63, 14, T.TABLE, 0.9, 1.15);
  lamp(52, 9); jar(39.5, 5.5);

  // Пустыня: валуны, терраса, кактусы
  disc('rock', 77, 11, 2.6, 1.1); disc('rock', 79.6, 12.4, 1.7, 0.9);
  disc('rock', 88, 19, 3.3, 1.1); disc('rock', 88.4, 18.6, 1.7, 2.1); disc('rock', 91.4, 21, 1.6, 0.8);
  for (const [x, z] of [[73.5, 7], [83, 7], [84, 14], [75, 20], [81, 24], [95.5, 14.5], [94, 25], [78.5, 17.5]]) disc('cactus', x, z, 0.5, 9, 3.2);
  rect(92, 4, 99, 10, T.STEP, 1.4);
  for (let k = 0; k < 4; k++) rect(88 + k, 5, 89 + k, 9, T.STEP, 0.35 * (k + 1));
  lamp(95.5, 7, 1.4); jar(72, 26); jar(97, 27);

  // Пруд
  disc('isle', 17, 40, 2.9, 0.3, 0.3);
  for (const x of [9.6, 12.1, 21.9, 24.4]) disc('stone', x, 40 + ((x * 7) % 1 - 0.5) * 0.8, 0.95, 0.25, 0.25);
  lamp(17, 40, 0.3); weeds(6, 32.5, 3, 2.6); weeds(27.5, 47.5, 3.2, 3); weeds(27, 32, 3, 2); weeds(6.5, 47.5, 3.2, 2.6);
  disc('palm', 6.5, 40, 0.45, 9, 9); disc('palm', 22, 48.2, 0.45, 9, 9); disc('palm', 21, 31.8, 0.45, 9, 9); jar(28, 31.5);

  // Лабиринт: коридоры в 3 метра и лазы в метр, куда цветок не пролезет
  {
    const r = rng(77), cw = 7, ch = 5, cell = (x, z) => z * cw + x;
    const par = Array.from({ length: cw * ch }, (_, i) => i);
    const find = (a) => (par[a] === a ? a : (par[a] = find(par[a])));
    for (let z = 54; z < 73; z++) for (let x = 4; x < 31; x++)
      if ((x - 4) % 4 === 3 || (z - 54) % 4 === 3) rect(x, z, x + 1, z + 1, T.HEDGE, 3, 3);
    const edges = [];
    for (let z = 0; z < ch; z++) for (let x = 0; x < cw; x++) {
      if (x < cw - 1) edges.push([x, z, 1, 0]);
      if (z < ch - 1) edges.push([x, z, 0, 1]);
    }
    edges.sort(() => 0).forEach((e) => (e.k = r()));
    edges.sort((a, b) => a.k - b.k);
    for (const [x, z, dx, dz] of edges) {
      const a = find(cell(x, z)), b = find(cell(x + dx, z + dz));
      const plaza = (x === 3 && z === 2) || (x + dx === 3 && z + dz === 2);
      const x0 = 4 + x * 4, z0 = 54 + z * 4;
      if (a !== b || r() < 0.3 || plaza) {
        par[a] = b;
        if (dx) rect(x0 + 3, z0, x0 + 4, z0 + 3, T.FLOOR, 0); else rect(x0, z0 + 3, x0 + 3, z0 + 4, T.FLOOR, 0);
      } else if (r() < 0.6) {
        if (dx) rect(x0 + 3, z0 + 1, x0 + 4, z0 + 2, T.FLOOR, 0); else rect(x0 + 1, z0 + 3, x0 + 2, z0 + 4, T.FLOOR, 0);
      }
    }
    lamp(17.5, 63.5); jar(5.5, 71.5); jar(29.5, 55.5);
  }

  // Сарай: старт садовников
  rect(42, 62, 43, 68, T.SHELF, 2.5); rect(61, 62, 62, 68, T.SHELF, 2.5);
  rect(46, 71, 51, 73, T.TABLE, 0.9); rect(54, 71, 59, 73, T.TABLE, 0.9);
  rect(39, 72, 41, 74, T.CRATE, 1); rect(39, 73, 40, 74, T.CRATE, 2); rect(63, 61, 65, 63, T.CRATE, 1);
  rect(57, 62, 58, 64, T.CRATE, 1); rect(46, 63, 47, 64, T.CRATE, 1); jar(44.5, 61.5); jar(64, 73.5);

  // Котельная: площадка с двумя лестницами
  rect(83, 57, 96, 67, T.STEP, 1.4);
  for (let k = 0; k < 4; k++) { rect(79 + k, 60, 80 + k, 64, T.STEP, 0.35 * (k + 1)); rect(87, 70 - k, 91, 71 - k, T.STEP, 0.35 * (k + 1)); }
  for (const [x, z] of [[75, 58], [75, 72], [93, 53]]) disc('boiler', x, z, 1.8, 9, 4);
  rect(97, 72, 99, 75, T.CRATE, 1); rect(71, 64, 73, 66, T.CRATE, 1); rect(80, 73, 83, 75, T.CRATE, 1);
  lamp(90, 62, 1.4); jar(98, 51.5); jar(72, 74);

  // Рассада
  for (const z of [34, 38, 42]) { rect(76, z, 83, z + 2, T.TABLE, 0.9, 1.05); rect(90, z, 97, z + 2, T.TABLE, 0.9, 1.05); }
  jar(86.5, 39);

  // Купол: ступенчатый холм и старое дерево
  disc('tier', DOME.x, DOME.z, 8, 0.35); disc('tier', DOME.x, DOME.z, 6.8, 0.7); disc('tier', DOME.x, DOME.z, 5.6, 1.05);
  disc('tree', DOME.x, DOME.z, 2.3, 9, 9);
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; disc('column', DOME.x + Math.cos(a) * 14, DOME.z + Math.sin(a) * 14, 0.42, 9, 9); }
  for (let k = 0; k < 4; k++) { const a = (k + 0.5) * Math.PI / 2; weeds(DOME.x + Math.cos(a) * 11.4, DOME.z + Math.sin(a) * 11.4, 3.1, 3.1); }
  jar(52, 45.3, 0.35);

  valve(48.6, 21, [49, 18, 55, 21.5]); valve(33, 34.6, [31, 35, 35, 41]);
  valve(70, 34.6, [69, 35, 73, 41]); valve(55.4, 57, [49, 55, 55, 59]);
  // вентили висят на стене и ничего не перекрывают
  for (const v of valves) v.y = 1.1;

  const buckets = index(discs, W, H);

  const water = (x, z) => ((x - POND.x) / POND.rx) ** 2 + ((z - POND.z) / POND.rz) ** 2 < 1;

  const M = { W, H, dome: DOME, pond: POND, type, region, top, sight, grass, arc, glass, discs, lamps, valves, jars, buckets, water,
    spawnG: [], spawnM: { x: 52, z: 28.6, y: 0 } };
  for (let k = 0; k < 8; k++) M.spawnG.push({ x: 48.5 + (k % 4) * 2.2, z: 65.5 + (k >> 2) * 2.4 });

  return rules(M);
}

// Какие круглые вещи задевают клетку
export function index(discs, W, H) {
  const b = new Array(W * H);
  for (const d of discs) for (let z = Math.floor(d.z - d.r - 1); z <= d.z + d.r + 1; z++) for (let x = Math.floor(d.x - d.r - 1); x <= d.x + d.r + 1; x++) if (x >= 0 && z >= 0 && x < W && z < H) (b[z * W + x] ||= []).push(d);
  return b;
}

// Что умеет любая карта: опора под ногами, стены, обзор
export function rules(M) {
  const { W, H, dome: DOME, type, region, top, sight, grass, arc, buckets, gate } = M, I = (x, z) => z * W + x, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < H;
  M.grassAt = (x, z) => { x |= 0; z |= 0; return inb(x, z) && grass[I(x, z)] === 1; };
  M.regionAt = (x, z) => { x |= 0; z |= 0; return inb(x, z) ? region[I(x, z)] : 0; };

  // Стоит ли в этой точке что-то непрозрачное: кирпич, цоколь, мебель, ствол
  M.solidAt = (x, y, z) => { if (!inb(x | 0, z | 0)) return true; const i = I(x | 0, z | 0); if (sight[i] > y) return true; for (const d of buckets[i] || []) if (d.sight > y && (d.x - x) ** 2 + (d.z - z) ** 2 < d.r * d.r) return true; return false; };

  // Высота опоры под кругом радиуса rad, не выше limit
  M.ground = (x, z, rad, limit) => {
    let g = 0;
    for (let tz = Math.floor(z - rad); tz <= Math.floor(z + rad); tz++) for (let tx = Math.floor(x - rad); tx <= Math.floor(x + rad); tx++) {
      if (!inb(tx, tz)) continue;
      const h = top[I(tx, tz)];
      if (h > g && h <= limit) {
        const nx = Math.max(tx, Math.min(x, tx + 1)) - x, nz = Math.max(tz, Math.min(z, tz + 1)) - z;
        if (nx * nx + nz * nz <= rad * rad) g = h;
      }
    }
    const b = inb(x | 0, z | 0) && buckets[I(x | 0, z | 0)];
    if (b) for (const d of b) if (d.top > g && d.top <= limit && Math.hypot(x - d.x, z - d.z) < d.r + rad * 0.6) g = d.top;
    return g;
  };

  // Выталкивание круга из всего, что выше y + step
  M.collide = (p, rad, limit) => {
    let hit = false;
    for (let it = 0; it < 2; it++) {
      let skipArc = false;
      const ddx = p.x - DOME.x, ddz = p.z - DOME.z, dd = Math.hypot(ddx, ddz);
      if (dd < DOME.r + 0.9 && dd > DOME.r - rad - 1) {
        const ox = Math.floor(DOME.x + ddx / dd * (DOME.r + 0.6)), oz = Math.floor(DOME.z + ddz / dd * (DOME.r + 0.6));
        if (inb(ox, oz) && arc[I(ox, oz)]) {
          skipArc = true;
          const lim = DOME.r + 0.05 - rad;
          if (dd > lim) { p.x = DOME.x + ddx / dd * lim; p.z = DOME.z + ddz / dd * lim; hit = true; }
        }
      }
      for (let tz = Math.floor(p.z - rad); tz <= Math.floor(p.z + rad); tz++) for (let tx = Math.floor(p.x - rad); tx <= Math.floor(p.x + rad); tx++) {
        if (!inb(tx, tz)) continue;
        const i = I(tx, tz);
        if (type[i] !== T.VOID && top[i] <= limit) continue;
        if (skipArc && arc[i]) continue;
        const cx = Math.max(tx, Math.min(p.x, tx + 1)), cz = Math.max(tz, Math.min(p.z, tz + 1));
        let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
        if (d2 >= rad * rad) continue;
        hit = true;
        if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (rad - d) / d; p.x += dx * k; p.z += dz * k; }
        else {
          const l = p.x - tx, r = tx + 1 - p.x, u = p.z - tz, b = tz + 1 - p.z, m = Math.min(l, r, u, b);
          if (m === l) p.x = tx - rad; else if (m === r) p.x = tx + 1 + rad; else if (m === u) p.z = tz - rad; else p.z = tz + 1 + rad;
        }
      }
      const b = inb(p.x | 0, p.z | 0) && buckets[I(p.x | 0, p.z | 0)];
      if (b) for (const d of b) {
        if (d.top <= limit) continue;
        const dx = p.x - d.x, dz = p.z - d.z, q = Math.hypot(dx, dz), need = d.r + rad;
        if (q < need) { hit = true; const k = need / (q || 1e-6); p.x = d.x + dx * k; p.z = d.z + dz * k; }
      }
    }
    return hit;
  };

  // Что закрывает обзор на высоте y
  M.opaque = (x, z, y) => {
    const tx = x | 0, tz = z | 0;
    if (!inb(tx, tz)) return true;
    const i = I(tx, tz);
    if (sight[i] > y || (gate && gate[i] && y > gate[i].y)) return true;   // под опущенной шторой видно только ниже её края
    const b = buckets[i];
    if (b) for (const d of b) { const q = (x - d.x) ** 2 + (z - d.z) ** 2; if ((d.sight > y && q < d.r * d.r) || (d.cr && y > d.cy && q < d.cr * d.cr)) return true; }   // cr, cy - крона: низкую ель взглядом не пробить
    return false;
  };
  // Дотянется ли рука: стекло прозрачно для взгляда, но не для руки
  M.arm = (x0, y0, z0, x1, y1, z1) => {
    const d = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.ceil(d / 0.15));
    for (let s = 1; s < k; s++) {
      const t = s / k, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t, tx = x | 0, tz = z | 0; if (!inb(tx, tz)) return false; const i = I(tx, tz); if (gate && gate[i] && y > gate[i].y) return false;
      if ((type[i] === T.VOID || top[i] > y) && !(arc[i] && Math.hypot(x - DOME.x, z - DOME.z) < DOME.r + 0.05)) return false;
      const b = buckets[i]; if (b) for (const q of b) if (q.top > y && (x - q.x) ** 2 + (z - q.z) ** 2 < q.r * q.r) return false;
    }
    return true;
  };
  M.los = (x0, y0, z0, x1, y1, z1, steam) => {
    const d = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.ceil(d / 0.4));
    for (let s = 1; s < k; s++) {
      const t = s / k, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      if (M.opaque(x, z, y0 + (y1 - y0) * t)) return false;
      if (steam) for (const v of steam) if (v.steam > 0 && x > v.box[0] && x < v.box[2] && z > v.box[1] && z < v.box[3]) return false;
    }
    return true;
  };
  return M;
}
