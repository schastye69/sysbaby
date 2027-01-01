// Подвижная обстановка: капельницы, кресла-каталки, табуреты, вёдра, лотки и склянки. Та же механика твёрдого тела, что у вещей в руках (items.js), только масса больше и есть колёса.
// Человек и чудовище толкают их своим весом и получают отдачу. Задетое катится, валится, звенит, и чудовище это слышит. Куда откатилось и как упало, там и останется до конца ночи.
// Размеры в метрах, массы в килограммах. Начало координат тела - его центр масс.
import { KINDS, body, move, energy, heft, push, rot, ring, drum, quat } from './items.js';
const hyp = Math.hypot, cl = (v, a, b) => Math.max(a, Math.min(b, v));
export const MASS = { man: 75, beast: 145 };

const up = (L, y) => L.map(([a, b, c, ...o]) => [a, b - y, c, ...o]);
const casters = (n, r, k = 0) => ring(n, r, 0.032, k).map((p) => [...p, 0.032, 0.05]);   // ролик крутится куда угодно: трения мало в любую сторону
// pts - чем тело касается мира: [x, y, z, радиус, трение, колесо]. skin - объём для касаний с живыми и друг с другом: шары. ring - во сколько раз звонче резинового
Object.assign(KINDS, {
  // стойка капельницы: тяжёлая крестовина внизу и полкило раствора наверху, на высоте двух метров. Толкни в грудь - повалится
  drip: { long: true, m: 5.1, r: 0.012, e: 0.22, mu: 0.34, loud: 1, low: 0.466, drag: 0.25, ring: 6, I: [2.17, 0.15, 2.17], pts: up([...casters(5, 0.26), [0, 0.5, 0, 0.014], [0, 0.95, 0, 0.014], [0, 1.4, 0, 0.014], [-0.14, 1.89, 0, 0.01], [0.14, 1.89, 0, 0.01], [0.13, 1.53, 0, 0.045]], 0.466),
    skin: up([...ring(5, 0.2, 0.07).map((p) => [...p, 0.07]), [0, 0.1, 0, 0.1], ...[0.3, 0.52, 0.74, 0.96, 1.18, 1.4].map((y) => [0, y, 0, 0.035]), [0.1, 1.62, 0, 0.09], [0, 1.85, 0, 0.06]], 0.466) },
  // кресло: большие колёса катятся только вперёд и назад, поперёк скребут
  wheel: { long: true, m: 16.5, r: 0.014, e: 0.12, mu: 0.45, side: 0.72, axle: [1, 0, 0], loud: 1, low: 0.45, drag: 0.2, ring: 2.6, I: [1.35, 1.2, 0.95],
    pts: up([...[-0.31, 0.31].flatMap((x) => [[0, -1], [0.7071, -0.7071], [-0.7071, -0.7071], [1, 0], [-1, 0], [0, 1]].map(([a, b]) => [x, 0.305 + b * 0.291, -0.08 + a * 0.291, 0.014, 0.028, 1])), [-0.27, 0.07, 0.38, 0.068, 0.03], [0.27, 0.07, 0.38, 0.068, 0.03], [-0.26, 0.95, -0.42, 0.016], [0.26, 0.95, -0.42, 0.016], [-0.26, 0.68, 0.2, 0.014], [0.26, 0.68, 0.2, 0.014]], 0.45),
    skin: up([...[-0.27, 0, 0.27].flatMap((x) => [[x, 0.47, -0.14, 0.13], [x, 0.47, 0.12, 0.13], [x, 0.16, 0.3, 0.12]]), ...[-0.3, 0.3].flatMap((x) => [[x, 0.3, -0.3, 0.06], [x, 0.3, 0.1, 0.07], [x, 0.9, -0.38, 0.05], [x * 0.9, 0.66, 0.14, 0.05]]), [-0.13, 0.75, -0.27, 0.12], [0.13, 0.75, -0.27, 0.12]], 0.45) },
  // круглый табурет на пяти роликах
  stool: { long: true, m: 6.4, r: 0.018, e: 0.2, mu: 0.42, loud: 1, low: 0.315, drag: 0.25, ring: 5, I: [0.34, 0.15, 0.34], pts: up([...casters(5, 0.24, 0.5), ...ring(7, 0.165, 0.515).map((p) => [...p, 0.018]), ...ring(5, 0.165, 0.565, 0.5).map((p) => [...p, 0.018])], 0.315),
    skin: up([...ring(5, 0.17, 0.08, 0.5).map((p) => [...p, 0.07]), [0, 0.12, 0, 0.1], [0, 0.3, 0, 0.05], [0, 0.53, 0, 0.1], ...ring(5, 0.1, 0.53).map((p) => [...p, 0.08])], 0.315) },
  // стальное ведро с педалью: пустое, лёгкое, катится с грохотом
  bin: { long: true, m: 2.7, r: 0.006, e: 0.28, mu: 0.3, loud: 1, low: 0.205, drag: 0.3, ring: 7, I: drum(2.7, 0.12, 0.42), pts: up([...ring(8, 0.122, 0.006), ...ring(8, 0.124, 0.37, 0.5), ...ring(5, 0.07, 0.415)], 0.205), skin: up([[0, 0.12, 0, 0.12], [0, 0.22, 0, 0.125], [0, 0.32, 0, 0.12]], 0.205) },
  // стальной почкообразный лоток: на кафеле долго звенит и вертится
  dish: { m: 0.34, r: 0.003, e: 0.42, mu: 0.24, loud: 1, low: 0.02, drag: 0.05, ring: 9, I: [0.34 * 0.0032, 0.34 * 0.0062, 0.34 * 0.0032], pts: up([...ring(8, 0.07, 0.003), ...ring(10, 0.108, 0.038, 0.5)], 0.02), skin: up([[0, 0.02, 0, 0.1]], 0.02) },
  // монитор на подставке: верх тяжелее низа, столкни - ляжет лицом или уйдёт со стола вместе с проводом
  screen: { long: true, m: 4.6, r: 0.01, e: 0.14, mu: 0.5, loud: 1, low: 0.26, drag: 0.2, ring: 2.2, I: [0.085, 0.13, 0.19], pts: up([...ring(6, 0.1, 0.006).map((p) => [...p, 0.006]), ...[-0.27, 0, 0.27].flatMap((x) => [[x, 0.14, 0, 0.012], [x, 0.46, 0, 0.012]])], 0.26), skin: up([[0, 0.05, 0, 0.09], ...[-0.2, 0, 0.2].flatMap((x) => [[x, 0.22, 0, 0.08], [x, 0.38, 0, 0.08]])], 0.26) },
  // склянка с раствором: стекло, бьётся
  vial: { m: 0.58, r: 0.003, e: 0.2, mu: 0.4, loud: 1, low: 0.085, drag: 0.1, ring: 6, brk: 4.1, I: drum(0.58, 0.034, 0.17), pts: up([...ring(8, 0.032, 0.003), ...ring(8, 0.034, 0.12, 0.5), ...ring(5, 0.014, 0.172)], 0.085), skin: up([[0, 0.04, 0, 0.036], [0, 0.11, 0, 0.036]], 0.085) },
});
export const LOOSE = ['drip', 'wheel', 'stool', 'bin', 'dish', 'vial', 'screen'];
// foot - ниже этого нога предмет не цепляет, а переступает: крестовина стойки у самого пола
for (const k of LOOSE) { const K = KINDS[k]; K.foot = { drip: 0.34, stool: 0.24, wheel: 0.13, bin: 0.05 }[k] || 0; K.reach = Math.max(...K.skin.map(([x, y, z, r]) => hyp(x, y, z) + r)); K.flat = Math.max(...K.skin.map(([x, , z, r]) => hyp(x, z) + r)); }

// что где стоит в начале ночи. Тела свои у каждой ночи, место берётся из плана здания
export const stand = (map) => (map.loose || []).filter((o) => !o.clean || map.clean).map((o, id) => body(o.k, o.x, (o.y || 0) + KINDS[o.k].low, o.z, quat(0, 1, 0, o.yaw || 0), { id, rest: true, spin: 0, v0: 0, x0: o.x, z0: o.z }));

const a3 = [0, 0, 0], b3 = [0, 0, 0], hit = { pen: 0, nx: 0, ny: 0, nz: 0, rx: 0, ry: 0, rz: 0 };
// где живое тело (столбик радиуса R от y0 до y1) глубже всего вошло в предмет. want - на какой высоте давит: на бегу грудью и плечом, крадучись придерживает рукой у самой тяжести, чтобы не упало
function press(b, K, x, z, R, y0, y1, want) {
  hit.pen = 0; let best = -1e9; for (const s of K.skin) {
    rot(b.q, s, a3); const y = b.y + a3[1], r = s[3]; if (y + r < y0 || y - r > y1) continue; const dx = b.x + a3[0] - x, dz = b.z + a3[2] - z, d = hyp(dx, dz), pen = R + r - d; if (pen <= 0) continue;
    const v = pen - 0.06 * Math.abs(y - want); if (v <= best) continue; best = v; const q = d || 1e-6; hit.pen = pen; hit.nx = dx / q; hit.ny = 0; hit.nz = dz / q; hit.rx = a3[0] - hit.nx * r; hit.ry = cl(want - b.y, a3[1] - r * 0.7, a3[1] + r * 0.7); hit.rz = a3[2] - hit.nz * r;
  }
  return hit.pen > 0;
}
const wake = (b) => { if (b.rest) { b.rest = false; b.calm = b.age = 0; } };
const at = (b, r, o) => { o[0] = b.vx + b.wy * r[2] - b.wz * r[1]; o[1] = b.vy + b.wz * r[0] - b.wx * r[2]; o[2] = b.vz + b.wx * r[1] - b.wy * r[0]; return o; };

// Насколько далеко слышен удар. Энергия удара уходит в звон: вдвое быстрее - вдвое дальше
export const loudness = (K, energy) => cl(Math.sqrt(Math.max(0, energy)) * K.ring, 0, 24);
function clang(S, b, K, v, energy, id, side, soft = 1) {
  if (v < 0.5 || b.hitT > 0) return; b.hitT = 0.09; const r = loudness(K, energy) * soft; S.emit({ t: 'clang', k: b.k, x: b.x, y: b.y, z: b.z, v, r, id, side });
  if (r > 2.5 && id >= 100) S.din = { x: b.x, z: b.z, r, t: S.t };   // оно что-то задело: люди рядом это слышат
  if (r > 2.5 && !(id >= 100)) S.noise(b.x, b.z, r, id);   // свой грохот чудовище за добычу не принимает
}

// обмен толчками между двумя предметами: одно самое глубокое касание
const SMALL = { m: 0.45, I: [6e-4, 6e-4, 6e-4], skin: [[0, 0, 0, 0.05]], reach: 0.05, e: 0.3, mu: 0.4, ring: 1 };
function meet(S, a, A, b, B) {
  const X = a.x - b.x, Y = a.y - b.y, Z = a.z - b.z, far = A.reach + B.reach; if (X * X + Y * Y + Z * Z > far * far) return; let pen = 0, nx = 0, ny = 0, nz = 0, ra = null, rb = null;
  for (const s of A.skin) { rot(a.q, s, a3); const x = a.x + a3[0], y = a.y + a3[1], z = a.z + a3[2]; if (hyp(x - b.x, y - b.y, z - b.z) > B.reach + s[3]) continue; for (const t of B.skin) { rot(b.q, t, b3); const dx = x - b.x - b3[0], dy = y - b.y - b3[1], dz = z - b.z - b3[2], d = hyp(dx, dy, dz) || 1e-6, p = s[3] + t[3] - d; if (p > pen) { pen = p; nx = dx / d; ny = dy / d; nz = dz / d; ra = [a3[0] - nx * s[3], a3[1] - ny * s[3], a3[2] - nz * s[3]]; rb = [b3[0] + nx * t[3], b3[1] + ny * t[3], b3[2] + nz * t[3]]; } } }
  if (!ra) return; const u = at(a, ra, [0, 0, 0]), w = at(b, rb, [0, 0, 0]), vn = (u[0] - w[0]) * nx + (u[1] - w[1]) * ny + (u[2] - w[2]) * nz;
  if (vn < -0.02) {
    wake(a); wake(b); const k = 1 / (heft(A, a, ra, nx, ny, nz) + heft(B, b, rb, nx, ny, nz)), j = -(1 + (vn < -0.6 ? Math.min(A.e, B.e) : 0)) * vn * k; push(A, a, ra, nx, ny, nz, j); push(B, b, rb, nx, ny, nz, -j);
    at(a, ra, u); at(b, rb, w); let tx = u[0] - w[0], ty = u[1] - w[1], tz = u[2] - w[2]; const n = tx * nx + ty * ny + tz * nz; tx -= n * nx; ty -= n * ny; tz -= n * nz; const t = hyp(tx, ty, tz); if (t > 1e-3) { tx /= t; ty /= t; tz /= t; const f = Math.min(Math.min(A.mu, B.mu) * j, t / (heft(A, a, ra, tx, ty, tz) + heft(B, b, rb, tx, ty, tz))); push(A, a, ra, tx, ty, tz, -f); push(B, b, rb, tx, ty, tz, f); }
    const e = 0.5 * k * vn * vn; if (A.ring > 1 || B === SMALL) clang(S, a, A, -vn, e, a.by ?? -1, true); else clang(S, b, B, -vn, e, a.by ?? -1, true); b.by = a.by;
  }
  if (pen > 0.004) { const s = B.m / (A.m + B.m), q = Math.min(pen - 0.003, 0.05); if (!a.rest) { a.x += nx * q * s; a.y += Math.max(0, ny) * q * s; a.z += nz * q * s; } if (!b.rest) { b.x -= nx * q * (1 - s); b.y -= Math.min(0, ny) * q * (1 - s); b.z -= nz * q * (1 - s); } }
}

const who = [];
// Такт всей обстановки. Неподвижное почти ничего не стоит: одна проверка расстояния
export function stepLoose(S, dt) {
  const L = S.loose; if (!L || !L.length) return; const M = S.map; let n = 0;
  const add = (o, r, h, m, soft, want, e, R) => { const w = who[n++] ||= {}; w.o = o; w.r = r; w.h = h; w.m = m; w.soft = soft; w.want = want; w.e = e; w.R = R; };
  for (const g of S.g) if (g.state === 'free' && g.hid?.ph !== 'on') { const low = g.flung || g.down > 0, roll = g.roll > 0; add(g, 0.3, low ? 0.55 : roll || g.sneak ? 1.05 : 1.72, MASS.man, g.sneak && !low && !roll, low ? 0.3 : roll ? 0.55 : 1.05, 0.05, 0.38); }
  for (const m of S.mons) if (!m.hid && m.sleep <= 0) add(m, 0.72, 2.5, MASS.beast, false, 0.9, 0.1, 0.8);
  who.length = n;
  let dead = false;
  for (const b of L) {
    const K = KINDS[b.k], bx = b.x, bz = b.z; let on = false;
    for (let i = 0; i < n; i++) {
      const w = who[i], g = w.o, dx = bx - g.x, dz = bz - g.z; if (dx > 2.2 || dx < -2.2 || dz > 2.2 || dz < -2.2) continue; const R = w.r + K.reach + 0.05; if (dx * dx + dz * dz > R * R || b.y - K.reach > g.y + w.h || b.y + K.reach < g.y) continue;
      if (!press(b, K, g.x, g.z, w.r, g.y + K.foot, g.y + w.h, w.soft ? b.y + 0.04 : g.y + w.want)) continue;
      const { nx, nz } = hit, r = [hit.rx, hit.ry, hit.rz], u = at(b, r, [0, 0, 0]), vn = (u[0] - g.vx) * nx + (u[2] - g.vz) * nz; on = true;
      if (vn < -0.03) {
        wake(b); b.by = g.id; const k = 1 / (1 / w.m + heft(K, b, r, nx, 0, nz)), j = -(1 + w.e) * vn * k; push(K, b, r, nx, 0, nz, j); g.vx -= nx * j / w.m; g.vz -= nz * j / w.m;
        // одежда и кожа цепляют: вскользь предмет разворачивает
        at(b, r, u); let tx = u[0] - g.vx, tz = u[2] - g.vz; const n = tx * nx + tz * nz; tx -= n * nx; tz -= n * nz; const t = hyp(tx, tz); if (t > 0.01) { tx /= t; tz /= t; const f = Math.min(0.35 * j, t / (1 / w.m + heft(K, b, r, tx, 0, tz))); push(K, b, r, tx, 0, tz, -f); g.vx += tx * f / w.m; g.vz += tz * f / w.m; }
        // тело мягкое: звенит не удар об него, а то, что будет дальше
        if (vn < -0.9) { if (g.id === S.human || !(g.bumpT > S.t)) { g.bumpT = S.t + 0.25; S.emit({ t: 'bump', id: g.id, k: b.k, x: b.x, z: b.z, v: -vn, j }); } clang(S, b, K, -vn, 0.5 * k * vn * vn, g.id, true, w.soft ? 0.06 : 0.18); }
      } else if (hit.pen > 0.02) wake(b);
      // кто кого подвинул: лёгкое отъезжает, тяжёлое стоит
      if (!b.rest) { const s = K.m / (K.m + w.m), q = Math.min(hit.pen, 0.2); b.x += nx * q * (1 - s); b.z += nz * q * (1 - s); g.x -= nx * q * s; g.z -= nz * q * s; }
    }
    if (b.rest) continue;
    for (const c of L) if (c !== b && (c.rest || c.id > b.id) && !c.gone) meet(S, b, K, c, KINDS[c.k]);
    const v0 = energy(b), ox = b.x, oz = b.z, v = move(M, b, dt);
    if (K.axle) { rot(b.q, [0, 0, 1], a3); b.spin += ((b.x - ox) * a3[0] + (b.z - oz) * a3[2]) / 0.305; }
    if (b.k === 'screen') { if (!b.off && hyp(b.x - b.x0, b.z - b.z0) > 0.22) { b.off = S.t; S.emit({ t: 'unplug', id: b.by ?? -1, x: b.x, y: b.y, z: b.z }); } if (!b.dead && v > 2.4) { b.dead = true; S.emit({ t: 'crack', id: b.by ?? -1, x: b.x, y: b.y, z: b.z, v }); } }   // провод короткий: сдвинь - погаснет
    if (K.brk && v > K.brk) { b.gone = dead = true; S.emit({ t: 'crash', k: b.k, x: b.x, y: b.y, z: b.z, v }); S.noise(b.x, b.z, 15, b.by >= 0 && b.by < 100 ? b.by : -2); S.glass?.(b); continue; }
    // удар о пол и стены: в звон уходит та часть силы, что пришлась на удар, но не больше, чем было в самом предмете
    if (v > 0.75) clang(S, b, K, v, Math.min(v0, 0.5 * K.m * v * v) * 0.6, b.by ?? -1, Math.abs(b.hn) < 0.5);
    // предмету отступать некуда, за ним стена: значит, дальше не пройдёт и человек
    if (on && K.m > 1) for (const w of who) {
      const g = w.o; if (hyp(b.x - g.x, b.z - g.z) > w.r + K.reach || !press(b, K, g.x, g.z, w.r, g.y + K.foot, g.y + w.h, b.y)) continue; const { nx, nz, pen } = hit;
      g.x -= nx * pen; g.z -= nz * pen; M.collide(g, w.R, g.y + (w.m > 100 ? 1.3 : g.ground ? 0.38 : 0.12)); const n = g.vx * nx + g.vz * nz - Math.max(0, b.vx * nx + b.vz * nz); if (pen > 0.02 && n > 0.5 * hyp(g.vx, g.vz)) { g.vx -= nx * n; g.vz -= nz * n; }
    }
  }
  // брошенная банка, горшок и фонарик тоже сбивают то, во что попали
  for (const t of S.items) if (t.held < 0 && !t.rest && !t.gone) for (const b of L) { const K = KINDS[b.k], q = K.reach + 0.2; if (!b.gone && Math.abs(t.x - b.x) < q && Math.abs(t.z - b.z) < q) { const T = KINDS[t.k]; SMALL.m = T.m; SMALL.I = T.I; SMALL.mu = T.mu; meet(S, b, K, t, SMALL); } }
  if (dead) S.loose = L.filter((b) => !b.gone);
}

// Кто не бежит сломя голову, тот обходит. Чем сильнее страх и хуже глаз, тем позже человек замечает, что у него под ногами: отсюда и грохот в погоне
export function skirt(S, g, mx, mz, look) {
  const L = S.loose; if (!L || !L.length) return 0; let turn = 0, near = look;
  for (const b of L) { const K = KINDS[b.k]; if (K.m < 1 || b.y - K.low > g.y + 0.5) continue; const dx = b.x - g.x, dz = b.z - g.z, f = dx * mx + dz * mz; if (f < 0.1 || f > near) continue; const s = dx * mz - dz * mx, w = K.flat + 0.42; if (Math.abs(s) >= w) continue; near = f; turn = (s > 0 ? -1 : 1) * (1 - Math.abs(s) / w * 0.5) * (1 - f / look * 0.6); }
  return turn;
}
