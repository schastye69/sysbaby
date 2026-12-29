// Укрытия. Список не придуман заранее: карта сама говорит, куда влезет живой человек. У верстака есть нижняя полка, у ящика - нутро в метр,
// перевёрнутая лодка полая, в стог можно зарыться. Всё, что ниже или уже человека, укрытием не считается.
import { T } from './map.js';
const hyp = Math.hypot, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (x) => { x = cl(x); return x * x * (3 - 2 * x); };

// eye - где глаза, in/out - сколько лезть туда и обратно, loud - насколько это слышно, lid - закрыт ли человек со всех сторон
export const HIDES = {
  table: { eye: 0.49, lie: 0.3, in: 0.8, out: 0.62, loud: 3.5, lid: false, name: 'Под верстак' },
  crate: { eye: 0.66, lie: 0.05, in: 1.7, out: 1.15, loud: 9, lid: true, name: 'В ящик' },
  boat: { eye: 0.17, lie: 0.05, in: 1.25, out: 0.95, loud: 10, lid: true, name: 'Под лодку' },
  low: { eye: 0.2, lie: 0.02, in: 0.85, out: 0.66, loud: 3, lid: false, name: 'Под стол' },
  lock: { eye: 1.5, lie: 0.07, in: 1.35, out: 0.8, loud: 6, lid: true, name: 'В шкаф' },
  hay: { eye: 0.72, lie: 0.1, in: 1.1, out: 0.7, loud: 6, lid: true, name: 'В сено' },
};
// плавный путь через опорные точки: в строке доля движения и значения, j - которое из них
export function way(T, s, j = 1) {
  const n = T.length - 1; if (s <= T[0][0]) return T[0][j]; if (s >= T[n][0]) return T[n][j]; let i = 0; while (s > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], h = b[0] - a[0], u = (s - a[0]) / h, d = (b[j] - a[j]) / h;
  // наклон в точке: ноль на переломе, иначе среднее соседних - путь не выскакивает за опорные значения
  const tan = (k) => { if (k <= 0 || k >= n) return 0; const p = (T[k][j] - T[k - 1][j]) / (T[k][0] - T[k - 1][0]), q = (T[k + 1][j] - T[k][j]) / (T[k + 1][0] - T[k][0]); return p * q <= 0 ? 0 : 2 * p * q / (p + q); }, m0 = tan(i), m1 = tan(i + 1);
  return a[j] + u * h * m0 + u * u * h * (3 * d - 2 * m0 - m1) + u * u * u * h * (m0 + m1 - 2 * d);
}
// Ящик. Подойти вплотную, поднять крышку, перелезть через стенку, присесть и закрыть за собой. Доля, расстояние глаз от середины ящика, их высота, высота ног
export const CRATE = {
  in: [[0, 0.7, 1.6, 0], [0.08, 0.66, 1.5, 0], [0.16, 0.65, 1.48, 0], [0.28, 0.6, 1.5, 0], [0.38, 0.56, 1.5, 0.02], [0.5, 0.38, 1.6, 0.35], [0.62, 0.12, 1.42, 0.3], [0.7, 0.02, 1.3, 0.12], [0.78, 0, 1.14, 0.05], [0.86, 0, 0.92, 0.05], [0.94, 0, 0.74, 0.05], [1, 0, 0.66, 0.05]],
  out: [[0, 0, 0.66, 0.05], [0.1, 0, 0.7, 0.05], [0.24, 0, 1, 0.05], [0.36, 0.04, 1.38, 0.08], [0.5, 0.32, 1.6, 0.35], [0.62, 0.66, 1.58, 0.2], [0.74, 0.88, 1.5, 0], [0.87, 0.99, 1.56, 0], [1, 1.01, 1.6, 0]],
};
// Шкаф. Распахнуть створку, шагнуть внутрь, развернуться лицом к щелям и притянуть створку за собой. Четвёртое число - разворот: 0 лицом в шкаф, 1 наружу
export const LOCK = {
  in: [[0, 0.95, 1.6, 0, 0], [0.16, 1.02, 1.6, 0, 0], [0.34, 0.92, 1.6, 0, 0], [0.5, 0.5, 1.56, 0.04, 0.1], [0.66, 0.1, 1.5, 0.07, 0.45], [0.82, 0.02, 1.5, 0.07, 0.95], [1, 0, 1.5, 0.07, 1]],
  out: [[0, 0, 1.5, 0.07, 1], [0.2, 0.06, 1.5, 0.07, 1], [0.45, 0.4, 1.54, 0.05, 1], [0.75, 0.88, 1.6, 0, 1], [1, 1.02, 1.6, 0, 1]],
};
// Угол створки шкафа, пока человек лезет внутрь, сидит, выглядывает и выходит. По нему её рисуют и по нему же на неё ложится рука
const DOOR = { in: [[0, 0.012], [0.05, 0.012], [0.24, 1.72], [0.3, 1.78], [0.7, 1.75], [0.86, 0.9], [0.97, 0.012], [1, 0.012]], out: [[0, 0.012], [0.05, 0.02], [0.3, 1.5], [0.42, 1.78], [1, 1.72]] };
export const leafAt = (h) => (h.ph === 'on' ? 0.012 + h.peek * 0.34 : way(DOOR[h.ph], cl(h.t / h.T), 1));
export const LEAF = { u: -0.465, v: 0.34, w: 0.93 };   // петля в осях шкафа и ширина створки
// можно ли под этим лежать: сбоку закрыта только стойка, к ней подлезают со стороны стула
export const UNDER = (k) => k === 'table' || k === 'low';
const LOWS = { bed: 'Под кровать', gurney: 'Под каталку', bench: 'Под скамью' }, SIDE = [[0, -1], [0, 1], [-1, 0], [1, 0]];
export function covers(M, nav) {
  if (M.covers) return M.covers; const { W, H } = M, L = [], seen = new Uint8Array(W * H), ok = nav.small.ok, floor = (x, z) => x > 0 && z > 0 && x < W && z < H && ok[(z | 0) * W + (x | 0)] && M.top[(z | 0) * W + (x | 0)] < 0.05 && !M.water(x, z), add = (c) => { c.id = L.length; L.push(c); };
  if (M.props) for (const p of M.props) {
    if (p.k === 'lock') { const i = p.z0 * W + p.x0, [a, b] = SIDE[M.face[i]]; add({ k: 'lock', x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1, h: p.h, x: p.x0 + 0.5, z: p.z0 + 0.5, dir: [a, b], prop: p }); }
    else if (M.type[p.z0 * W + p.x0] === T.TABLE) add({ k: 'low', x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1, h: p.h, x: (p.x0 + p.x1) / 2, z: (p.z0 + p.z1) / 2, name: LOWS[p.k], blind: p.k === 'counter' ? SIDE['nswe'.indexOf(p.dir)] : null, prop: p });
  } else for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) {
    const i = z * W + x, t = M.type[i], h = M.top[i]; if (seen[i]) continue;
    if (t === T.TABLE) {   // просвет между нижней полкой и рамой: лёжа человек толщиной сантиметров тридцать
      const same = (a, b) => M.type[b * W + a] === t && M.top[b * W + a] === h && !seen[b * W + a]; let x1 = x + 1, z1 = z + 1; while (same(x1, z)) x1++; for (let g = true; g;) { for (let a = x; a < x1; a++) if (!same(a, z1)) g = false; if (g) z1++; } for (let b = z; b < z1; b++) for (let a = x; a < x1; a++) seen[b * W + a] = 1;
      if (h - 0.19 - 0.28 < 0.34 || Math.max(x1 - x, z1 - z) < 1.9) continue; add({ k: 'table', x0: x, z0: z, x1, z1, h, x: (x + x1) / 2, z: (z + z1) / 2 });
    } else if (t === T.CRATE && Math.abs(h - 1) < 0.01 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => floor(x + a + 0.5, z + b + 0.5))) add({ k: 'crate', x0: x, z0: z, x1: x + 1, z1: z + 1, h, x: x + 0.5, z: z + 0.5 });
  }
  for (const d of M.discs) if ((d.kind === 'boat' || (d.kind === 'hay' && d.r > 0.9 && d.top > 1)) && !d.in) add({ k: d.kind, x0: d.x - d.r, z0: d.z - d.r, x1: d.x + d.r, z1: d.z + d.r, h: d.top, r: d.r, x: d.x, z: d.z, yaw: d.yaw || 0, disc: d });
  // с какой стороны можно подойти: клетка пола у самого края
  const list = L.filter((c) => { c.at = []; if (c.r) { for (let k = 0; k < 12; k++) { const a = k * 0.5236, x = c.x + Math.sin(a) * (c.r + 0.45), z = c.z + Math.cos(a) * (c.r + 0.45); if (floor(x, z)) c.at.push({ x, z, nx: Math.sin(a), nz: Math.cos(a) }); } } else { for (let x = c.x0; x < c.x1; x++) { if (floor(x + 0.5, c.z0 - 0.5)) c.at.push({ x: x + 0.5, z: c.z0 - 0.45, nx: 0, nz: -1 }); if (floor(x + 0.5, c.z1 + 0.5)) c.at.push({ x: x + 0.5, z: c.z1 + 0.45, nx: 0, nz: 1 }); } for (let z = c.z0; z < c.z1; z++) { if (floor(c.x0 - 0.5, z + 0.5)) c.at.push({ x: c.x0 - 0.45, z: z + 0.5, nx: -1, nz: 0 }); if (floor(c.x1 + 0.5, z + 0.5)) c.at.push({ x: c.x1 + 0.45, z: z + 0.5, nx: 1, nz: 0 }); } } const only = c.dir, no = c.blind; if (only || no) c.at = c.at.filter((a) => (only ? a.nx === only[0] && a.nz === only[1] : !(a.nx === no[0] && a.nz === no[1]))); return c.at.length > 0; });
  // откуда до человека внутри дотянется чудовище. Места, куда оно не может ни подойти, ни достать, укрытием не считаются: сидеть там до утра было бы нечестно
  const B = nav.big, STEP = [1, -1, W, -W, W + 1, 1 - W, W - 1, -W - 1], far = new Uint8Array(W * H), Q = []; { const s = nav.nearest(B, M.spawnM.x, M.spawnM.z); far[s] = 1; Q.push(s); for (let q = 0; q < Q.length; q++) for (let k = 0; k < 8; k++) { const i = Q[q], j = i + STEP[k]; if (B.adj[i * 8 + k] >= 0 && !far[j]) { far[j] = 1; Q.push(j); } } }
  const good = list.filter((c) => { for (const a of c.at) { const o = room(c, a.x, a.z); let bs = 1e9; for (let z = (a.z | 0) - 2; z <= (a.z | 0) + 2; z++) for (let x = (a.x | 0) - 2; x <= (a.x | 0) + 2; x++) { if (x < 0 || z < 0 || x >= W || z >= H) continue; const i = z * W + x, q = { x: x + 0.5, z: z + 0.5 }; if (!far[i] || M.top[i] > 0.4 || !reach(M, c, a, q) || hyp(o.x - q.x, o.z - q.z) > 2.65) continue; const v = hyp(q.x - a.x - a.nx * 0.7, q.z - a.z - a.nz * 0.7); if (v < bs) { bs = v; a.s = q; } } } return c.at.some((a) => a.s); });
  good.forEach((c, i) => { c.id = i; }); M.shut = list.length - good.length; return (M.covers = good);
}
// с этого места рука чудовища достаёт до края у точки a
export const reach = (M, c, a, q) => { const d = hyp(a.x - q.x, a.z - q.z); return (d < 1.45 || (d < 2.35 && edge(c, q.x, q.z).d < 1.3 && M.los(q.x, 1.2, q.z, a.x, 0.6, a.z))) && M.arm(q.x, 1.3, q.z, a.x, 1.3, a.z); };
// ближайшая точка края
export const edge = (c, x, z) => { if (c.r) { const dx = x - c.x, dz = z - c.z, d = hyp(dx, dz) || 1; return { x: c.x + dx / d * c.r, z: c.z + dz / d * c.r, d: d - c.r }; } const X = cl(x, c.x0, c.x1), Z = cl(z, c.z0, c.z1); return { x: X, z: Z, d: hyp(x - X, z - Z) }; };
export const nearCovers = (S, x, z, r) => covers(S.map, S.nav).filter((c) => edge(c, x, z).d < r);
// где внутри лежит или сидит человек, который влез с этой стороны
const room = (c, x, z) => { if (c.k === 'hay') { const d = hyp(x - c.x, z - c.z) || 1; return { x: c.x + (x - c.x) / d * 0.95, z: c.z + (z - c.z) / d * 0.95 }; } if (!UNDER(c.k)) return { x: c.x, z: c.z }; const w = c.x1 - c.x0, d = c.z1 - c.z0, mx = w > d ? 0.95 : Math.min(0.5, w / 2), mz = w > d ? Math.min(0.5, d / 2) : 0.95; return { x: cl(x, c.x0 + mx, c.x1 - mx), z: cl(z, c.z0 + mz, c.z1 - mz) }; };
const exit = (c, x, z, yaw) => { let b = c.at[0], bs = 1e9; for (const a of c.at) { const s = hyp(a.x - x, a.z - z) - (yaw === undefined ? 0 : (Math.sin(yaw) * a.nx + Math.cos(yaw) * a.nz) * 0.9); if (s < bs) { bs = s; b = a; } } return b; };

// Укрытие, перед которым стоит и на которое смотрит человек
export function offer(S, g, yaw) {
  let b = null, bs = 1.05; const s = Math.sin(yaw), c = Math.cos(yaw); for (const q of covers(S.map, S.nav)) { if (Math.abs(q.x - g.x) > 6 || Math.abs(q.z - g.z) > 6) continue; const e = edge(q, g.x, g.z); if (e.d > 0.95 || g.y > 0.3) continue; if (q.dir ? (g.x - q.x) * q.dir[0] + (g.z - q.z) * q.dir[1] < 0.5 : q.blind && (g.x - e.x) * q.blind[0] + (g.z - e.z) * q.blind[1] > 0.05) continue; const u = UNDER(q.k), dx = (u ? e.x : q.x) - g.x, dz = (u ? e.z : q.z) - g.z, dot = (dx * s + dz * c) / (hyp(dx, dz) || 1); if (dot < 0.62) continue; const v = e.d + (1 - dot); if (v < bs) { bs = v; b = q; } } return b;
}
export function enter(S, g, c) {
  const K = HIDES[c.k], p = room(c, g.x, g.z), e = edge(c, g.x, g.z); g.hid = { c, k: c.k, ph: 'in', t: 0, T: K.in, a: [g.x, g.y, g.z], b: [p.x, K.lie, p.z], out: Math.atan2(g.x - e.x, g.z - e.z), eye: 1.6, peek: 0, air: 1, gasp: 0, puff: 1.2, hush: false, crawl: 0, near: 99, fear: 0 }; if (c.k === 'crate' || c.k === 'lock') { const q = exit(c, g.x, g.z); g.hid.n = [q.nx, q.nz]; }
  g.vx = g.vy = g.vz = 0; g.roll = 0; g.acting = 0; g.grab = null; g.sneak = false; S.noise(g.x, g.z, K.loud, g.id); S.emit({ t: 'hide', k: c.k, id: g.id, x: g.x, y: 0.4, z: g.z, room: S.map.regionAt(g.x, g.z) });
}
export function leave(S, g, yaw, fast) {
  const h = g.hid, K = HIDES[h.k], a = exit(h.c, g.x, g.z, yaw); h.ph = 'out'; h.t = 0; h.T = K.out * (fast ? 0.75 : 1); h.a = [g.x, g.y, g.z]; h.b = [a.x + a.nx * 0.06, 0, a.z + a.nz * 0.06]; h.n = [a.nx, a.nz]; h.peek = 0; S.noise(g.x, g.z, K.loud * (fast ? 1.6 : 1), g.id); S.emit({ t: 'unhide', k: h.k, id: g.id, x: g.x, y: 0.4, z: g.z, fast, room: S.map.regionAt(g.x, g.z) });
}
// без промедления: человек падает или превращается прямо там, где сидел
export function evict(S, g) { const h = g.hid; if (!h) return; const a = exit(h.c, g.x, g.z); g.hid = null; g.x = a.x + a.nx * 0.06; g.z = a.z + a.nz * 0.06; g.y = 0; }

// Такт человека в укрытии: влезает, лежит, ползает, выглядывает, держит дыхание, вылезает
export function stepHide(S, g, dt) {
  const h = g.hid, c = h.c, K = HIDES[h.k], I = g.in, M = S.map; h.t += dt; g.vx = g.vz = g.vy = 0; g.ground = true; g.focus = null; g.acting = 0; g.sprinting = false; const near = Math.min(...S.mons.filter((m) => !m.hid && m.sleep <= 0).map((m) => hyp(m.x - g.x, m.z - g.z)), 99); h.near = near;
  if (h.ph !== 'on') {
    const s = cl(h.t / h.T), k = ss(s), up = h.ph === 'in' ? 1 - s : s; g.x = h.a[0] + (h.b[0] - h.a[0]) * k; g.z = h.a[2] + (h.b[2] - h.a[2]) * k;
    g.y = h.a[1] + (h.b[1] - h.a[1]) * k; const lo = K.eye; h.eye = up > 0.5 ? lo + (1.6 - lo) * ss((up - 0.35) / 0.65) : K.eye + (lo - K.eye) * ss(up / 0.5) + (up > 0 ? (1.6 - lo) * ss((up - 0.35) / 0.65) : 0); h.eye = Math.max(K.eye, h.eye); g.sneak = true;
    if (h.k === 'crate' || h.k === 'lock') { const W = (h.k === 'lock' ? LOCK : CRATE)[h.ph], d = way(W, s, 1), w = h.ph === 'in' ? ss(s / 0.13) : ss(s / 0.1); g.x = h.a[0] + (c.x + h.n[0] * d - h.a[0]) * w; g.z = h.a[2] + (c.z + h.n[1] * d - h.a[2]) * w; h.eye = way(W, s, 2); g.y = h.a[1] * (1 - w) + way(W, s, 3) * w; if (h.k === 'lock') { h.turn = way(W, s, 4); if (h.ph === 'out') h.turn = 1; } }
    if (s >= 1) { if (h.ph === 'out') { g.hid = null; g.y = 0; g.sneak = false; return; } h.ph = 'on'; h.t = 0; h.eye = K.eye; } return;
  }
  g.sneak = true; const f = I.look ?? I.yaw, sy = Math.sin(f), cy = Math.cos(f); let mx = I.mx, mz = I.mz; const ml = Math.min(1, hyp(mx, mz));
  // выйти можно всегда: кнопкой или рывком
  if (h.t > 0.25 && (I.tap || I.jump || I.roll)) return leave(S, g, f, I.jump || I.roll);
  h.peek += ((!K.lid ? 0 : ml > 0.35 && mx * sy + mz * cy > 0.2 ? 1 : 0) - h.peek) * Math.min(1, dt * 3.2); h.eye = K.eye + h.peek * (h.k === 'crate' ? 0.46 : h.k === 'hay' ? 0.5 : h.k === 'lock' ? 0.02 : 0.12); if (h.peek > 0.5 && !h.lift) { h.lift = true; S.emit({ t: 'lid', k: h.k, id: g.id, x: g.x, y: c.h, z: g.z }); S.noise(g.x, g.z, 3, g.id); } if (h.peek < 0.15) h.lift = false;
  if (!K.lid && ml > 0.2) { const pl = Math.sin(Math.PI * h.crawl / 0.42), sp = 0.55 * (0.55 + 1.26818 * pl * pl) * dt, p = room(c, g.x + mx * sp, g.z + mz * sp),   // рывок и пауза: тело идёт, пока рука тянет; в среднем те же 0,55 м/с
    d = hyp(p.x - g.x, p.z - g.z); g.x = p.x; g.z = p.z; h.crawl += d; if (h.crawl > 0.42) { h.crawl = 0; S.noise(g.x, g.z, h.hush ? 2 : 3.6, g.id); S.emit({ t: 'creep', id: g.id, x: g.x, y: 0.3, z: g.z, k: h.k }); } }
  // дыхание: пока держишь - тихо, но воздуха хватает секунд на девять
  h.hush = !!I.sneak && h.gasp <= 0 && h.air > 0; h.gasp = Math.max(0, h.gasp - dt); h.air = cl(h.air + (h.hush ? -dt / 9 : dt / 5));
  if (h.hush && h.air <= 0) { h.gasp = 3; h.hush = false; S.noise(g.x, g.z, 8, g.id); S.emit({ t: 'gasp', id: g.id, x: g.x, y: 0.5, z: g.z }); }
  h.fear = cl(1.25 - near / 11); if (!h.hush) { h.puff -= dt * (1 + h.fear); if (h.puff <= 0) { h.puff = 2.1; if (near < 14) S.emit({ t: 'puff', id: g.id, x: g.x, y: 0.5, z: g.z, v: h.fear }); if (near < 5) S.noise(g.x, g.z, 1.6 + 2.8 * h.fear, g.id); } }
  if (I.light && g.torch) { g.torch.on = !g.torch.on; S.emit({ t: 'click', id: g.id, on: g.torch.on, x: g.x, y: 0.5, z: g.z }); }
}

// Укрытие под рукой у чудовища: стоит вплотную и смотрит на него. Только что проверенные не предлагает
export function lair(S, m, yaw) {
  let b = null, bs = 1e9; const s = Math.sin(yaw), c = Math.cos(yaw); for (const q of covers(S.map, S.nav)) {
    if (Math.abs(q.x - m.x) > 7 || Math.abs(q.z - m.z) > 7 || S.t - (m.looked?.[q.id] ?? -99) < 7) continue;
    for (const a of q.at) { const x = a.x - a.nx * 0.75, z = a.z - a.nz * 0.75, dx = x - m.x, dz = z - m.z, d = hyp(dx, dz) || 1, dot = (dx * s + dz * c) / d; if (dot < 0.45 || !reach(S.map, q, a, m)) continue; const v = d - dot * 1.5; if (v < bs) { bs = v; b = { k: 'lair', c: q, a, x, z }; } }
  } return b;
}

// Видно ли того, кто спрятался. eye - на какой высоте глаза чудовища: пригнулось - видит под столом
export function spied(S, m, g) {
  const h = g.hid, c = h.c, M = S.map, e = edge(c, m.x, m.z), d = hyp(g.x - m.x, g.z - m.z), eye = m.y + 2.6 - 1.9 * (m.stoop || 0), lit = S.lamps.some((l) => l.lit && hyp(l.x - g.x, l.z - g.z) < 6), on = g.torch?.on, see = (y) => M.los(m.x, eye, m.z, e.x + (m.x - e.x) / (e.d || 1) * 0.1, y, e.z + (m.z - e.z) / (e.d || 1) * 0.1, S.valves);
  if (e.d < 0.05) return false; if (h.peek > 0.55) return d < (on ? 26 : lit ? 18 : 9) && see(h.k === 'lock' ? 1.4 : c.h + 0.12);
  if (HIDES[h.k].lid) return !!on && d < 9 && see(0.7);   // свет пробивается сквозь щели
  const at = eye + (0.45 - eye) * (d - (hyp(g.x - e.x, g.z - e.z))) / (d || 1); return at < c.h - (c.k === 'low' ? 0.12 : 0.19) && d < (on ? 20 : lit ? 12 : 2.6) && see(c.k === 'low' ? 0.35 : 0.5);
}
