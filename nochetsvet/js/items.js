// Вещи: у каждой есть место, масса, форма и вращение. Лежат, падают, катятся, стукаются, берутся в руку и летят обратно в мир. Сами не исчезают никогда.
// Тело - набор шариков, жёстко связанных между собой. Мир отвечает каждому шарику: полом, стеной, краем стола, стволом. Отсюда и вращение, и то, что фонарик катится, а банка встаёт на дно.
import { T, R as ROOM, DOME, rng } from './map.js';
const hyp = Math.hypot, cl = (v, a, b) => Math.max(a, Math.min(b, v)), GR = 9.81, SUB = 4, OUT = [ROOM.NONE, 11, 14], TALL = 2.7, SOFT = [ROOM.NONE, 11];

export const ring = (n, r, y, k = 0) => Array.from({ length: n }, (_, i) => [Math.cos((i + k) * 6.2832 / n) * r, y, Math.sin((i + k) * 6.2832 / n) * r]);
export const drum = (m, r, h) => { const a = m * (3 * r * r + h * h) / 12; return [a, m * r * r / 2, a]; };
// hand: 0 левая, 1 правая. e - упругость, mu - трение, brk - с какой скорости удара бьётся, loud - насколько громче прочих, low - на сколько центр выше опоры, когда вещь стоит или лежит
export const KINDS = {
  torch: { name: 'Фонарик', hand: 0, m: 0.34, r: 0.0185, e: 0.3, mu: 0.42, loud: 1.15, low: 0.0185, I: [0.34 * 0.0021, 0.34 * 0.0021, 0.34 * 0.00036], pts: [[0, 0, -0.072], [0, 0, -0.024], [0, 0, 0.024], [0, 0, 0.06]] },
  salt: { name: 'Соль', hand: 1, m: 0.46, r: 0, e: 0.16, mu: 0.5, loud: 1, low: 0.045, brk: 6.2, I: drum(0.46, 0.034, 0.13), pts: [...ring(8, 0.034, -0.045), ...ring(8, 0.034, 0.024, 0.5), ...ring(6, 0.021, 0.066)] },
  pot: { name: 'Горшок', hand: 1, m: 0.62, r: 0, e: 0.14, mu: 0.55, loud: 1.3, low: 0.058, brk: 5.8, I: drum(0.62, 0.05, 0.115), pts: [...ring(8, 0.041, -0.058), ...ring(8, 0.053, 0.016, 0.5), ...ring(9, 0.066, 0.055)] },
};

// ---- повороты
const qmul = (o, a, b) => { const [x, y, z, w] = a, [X, Y, Z, W] = b; o[0] = w * X + x * W + y * Z - z * Y; o[1] = w * Y - x * Z + y * W + z * X; o[2] = w * Z + x * Y - y * X + z * W; o[3] = w * W - x * X - y * Y - z * Z; return o; };
export const rot = (q, v, o) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); o[0] = v[0] + w * a + y * c - z * b; o[1] = v[1] + w * b + z * a - x * c; o[2] = v[2] + w * c + x * b - y * a; return o; };
const back = (q, v, o) => { const [x, y, z, w] = q, a = 2 * (z * v[1] - y * v[2]), b = 2 * (x * v[2] - z * v[0]), c = 2 * (y * v[0] - x * v[1]); o[0] = v[0] + w * a - (y * c - z * b); o[1] = v[1] + w * b - (z * a - x * c); o[2] = v[2] + w * c - (x * b - y * a); return o; };
export const quat = (ax, ay, az, a) => { const s = Math.sin(a / 2), l = hyp(ax, ay, az) || 1; return [ax / l * s, ay / l * s, az / l * s, Math.cos(a / 2)]; };
// поворот, при котором ось z вещи смотрит туда же, куда взгляд
export const facing = (yaw, pitch = 0) => qmul([0, 0, 0, 1], quat(0, 1, 0, yaw), quat(1, 0, 0, -pitch));

export const body = (k, x, y, z, q = [0, 0, 0, 1], o = {}) => ({ k, x, y, z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, q, on: false, held: -1, rest: false, calm: 0, age: 0, hitT: 0, sx: x, sy: y, sz: z, ...o });

// ---- мир под вещью
const roof = (M, x, z) => { if (M.roof) return M.roof(x, z); const r = M.regionAt(x, z); return OUT.includes(r) ? 99 : r === 12 ? 2.9 : r === 13 ? 3.3 : r === 15 ? 4.3 : r === ROOM.DOME ? 9 : 4.6; };
// тонкое: забор, могильная плита. Клетка целиком занята только для ходьбы, а вещь должна упасть рядом, а не повиснуть в воздухе
const slab = (M, tx, tz) => { const at = (x, z) => { const t = M.type[z * M.W + x]; return t === T.FENCE || t === T.WALL; }; return at(tx - 1, tz) || at(tx + 1, tz) ? 0 : 1; };
const BALL = { lamp: 0.13, grave: 0.3, scare: 0.12, fire: 0.6, boat: 0.75 };
const C = [];   // касания этого подшага: [номер шарика, nx, ny, nz, глубина]
// дно пруда уходит вниз от берега полого
const base = (M, x, z) => { if (!M.water(x, z)) return M.skin ? M.skin(x, z) : 0; const o = M.pond, k = ((x - o.x) / o.rx) ** 2 + ((z - o.z) / o.rz) ** 2; return -0.28 * Math.min(1, (1 - k) * 3.5); };

// long - вещь длинная или высокая: её точка может лечь на стол, хотя середина ниже столешницы
function touch(M, b, i, x, y, z, r, long) {
  const W = M.W, g = base(M, x, z); if (y - r < g) C.push([i, 0, 1, 0, g - y + r]);
  const top = roof(M, x, z); if (y + r > top && b.y < top) C.push([i, 0, -1, 0, y + r - top]);
  const dx = x - M.dome.x, dz = z - M.dome.z, dd = hyp(dx, dz), lim = M.dome.r + 0.05, R = Math.max(r, 0.002);
  for (let tz = Math.floor(z - R); tz <= Math.floor(z + R); tz++) for (let tx = Math.floor(x - R); tx <= Math.floor(x + R); tx++) {
    const out = tx < 0 || tz < 0 || tx >= W || tz >= M.H, k = tz * W + tx, ty = out ? T.VOID : M.type[k], h = ty === T.VOID ? 9 : M.top[k]; if (h <= 0 || y - r >= h) continue;
    if (!out && M.arc[k]) { if (dd < lim) { if (dd + r > lim) C.push([i, -dx / dd, 0, -dz / dd, dd + r - lim]); continue; } if (hyp(b.x - M.dome.x, b.z - M.dome.z) < lim) { C.push([i, -dx / dd, 0, -dz / dd, dd + r - lim]); continue; } }
    let x0 = tx, x1 = tx + 1, z0 = tz, z1 = tz + 1; if (ty === T.FENCE) { if (slab(M, tx, tz)) { x0 = tx + 0.44; x1 = tx + 0.56; } else { z0 = tz + 0.44; z1 = tz + 0.56; } }
    if (x < x0 - r || x > x1 + r || z < z0 - r || z > z1 + r) continue;
    const up = h - y + r, low = h < TALL; if (b.y > h - 0.004 && low && (!long || up < 0.08 || (b.x > x0 && b.x < x1 && b.z > z0 && b.z < z1))) { C.push([i, 0, 1, 0, up]); continue; }
    // с какой стороны вещь подошла, туда её и вернёт. Стык двух соседних клеток стеной не считается
    const solid = (a, c) => { if (a < 0 || c < 0 || a >= W || c >= M.H) return true; const q = c * W + a; return M.type[q] === T.VOID || (M.type[q] !== T.FENCE && M.top[q] > (long ? y : b.y)); };
    let sx = b.x < x0 ? x0 - b.x : b.x > x1 ? b.x - x1 : -1, sz = b.z < z0 ? z0 - b.z : b.z > z1 ? b.z - z1 : -1; if (sx > 0 && ty !== T.FENCE && solid(tx + (b.x < x0 ? -1 : 1), tz)) sx = -1; if (sz > 0 && ty !== T.FENCE && solid(tx, tz + (b.z < z0 ? -1 : 1))) sz = -1; if (sx < 0 && sz < 0) { if (long && low && b.y > h - 0.004) C.push([i, 0, 1, 0, up]); continue; }
    if (long && low) { const side = sx > sz ? (b.x < x0 ? x + r - x0 : x1 - x + r) : b.z < z0 ? z + r - z0 : z1 - z + r; if (up < Math.min(side, 0.06)) { C.push([i, 0, 1, 0, up]); continue; } }
    if (sx > sz) { const s = b.x < x0 ? -1 : 1; C.push([i, s, 0, 0, s < 0 ? x + r - x0 : x1 - x + r]); } else { const s = b.z < z0 ? -1 : 1; C.push([i, 0, 0, s, s < 0 ? z + r - z0 : z1 - z + r]); }
  }
  // опущенная штора: вещь ударяется о полотно и отскакивает на ту сторону, с которой прилетела
  const D = M.gate?.[(z | 0) * W + (x | 0)]; if (D && D.y < y) { const X = D.ax === 'x', a = X ? z - D.z : x - D.x, s = (X ? b.z - D.z : b.x - D.x) < 0 ? -1 : 1, q = 0.05 + r - a * s; if (q > 0 && q < 0.6) C.push([i, X ? 0 : s, 0, X ? s : 0, q]); }
  const L = x > 0 && z > 0 && x < W && z < M.H ? M.buckets[(z | 0) * W + (x | 0)] : null;
  if (L) for (const d of L) {
    const h = d.kind === 'lamp' ? 99 : d.top, q = BALL[d.kind] ?? d.r; if (y - r >= h) continue; let ax = x - d.x, az = z - d.z, l = hyp(ax, az); if (l >= q + r) continue;
    if ((b.y > h - 0.004 || (long && h - y + r < Math.min(0.06, q + r - l))) && h < TALL) { C.push([i, 0, 1, 0, h - y + r]); continue; } if (l < 1e-4) { ax = 1; az = 0; l = 1; } C.push([i, ax / l, 0, az / l, q + r - l]);
  }
}
// можно ли вещи здесь висеть: её середина не внутри стены, стола или ствола
export function free(M, x, y, z) {
  if (x < 0.02 || z < 0.02 || x > M.W - 0.02 || z > M.H - 0.02) return false; const k = (z | 0) * M.W + (x | 0), ty = M.type[k], dd = hyp(x - M.dome.x, z - M.dome.z); if (y < base(M, x, z) - 0.01) return false;
  if (M.arc[k] && dd < M.dome.r + 0.05) return true; if (ty === T.VOID) return false;
  if (M.top[k] > Math.max(0, y)) { if (ty !== T.FENCE) return false; const s = slab(M, x | 0, z | 0), c = s ? x % 1 : z % 1; if (Math.abs(c - 0.5) < 0.06) return false; }
  for (const d of M.buckets[k] || []) { const h = d.kind === 'lamp' ? 99 : d.top; if (h > y && hyp(x - d.x, z - d.z) < (BALL[d.kind] ?? d.r)) return false; }
  return true;
}

const p = [0, 0, 0], u = [0, 0, 0], v = [0, 0, 0], P = [], A = [0, 0, 0], W3 = [0, 0, 0];
// сколько весит точка тела, если толкать её вдоль n
export const heft = (K, b, r, nx, ny, nz) => { u[0] = r[1] * nz - r[2] * ny; u[1] = r[2] * nx - r[0] * nz; u[2] = r[0] * ny - r[1] * nx; back(b.q, u, v); v[0] /= K.I[0]; v[1] /= K.I[1]; v[2] /= K.I[2]; rot(b.q, v, p); return 1 / K.m + (p[1] * r[2] - p[2] * r[1]) * nx + (p[2] * r[0] - p[0] * r[2]) * ny + (p[0] * r[1] - p[1] * r[0]) * nz; };
export const push = (K, b, r, nx, ny, nz, j) => { b.vx += nx * j / K.m; b.vy += ny * j / K.m; b.vz += nz * j / K.m; u[0] = (r[1] * nz - r[2] * ny) * j; u[1] = (r[2] * nx - r[0] * nz) * j; u[2] = (r[0] * ny - r[1] * nx) * j; back(b.q, u, v); v[0] /= K.I[0]; v[1] /= K.I[1]; v[2] /= K.I[2]; rot(b.q, v, p); b.wx += p[0]; b.wy += p[1]; b.wz += p[2]; };

// сила движения тела, Дж
export const energy = (b) => { const K = KINDS[b.k]; u[0] = b.wx; u[1] = b.wy; u[2] = b.wz; back(b.q, u, v); return 0.5 * (K.m * (b.vx * b.vx + b.vy * b.vy + b.vz * b.vz) + K.I[0] * v[0] * v[0] + K.I[1] * v[1] * v[1] + K.I[2] * v[2] * v[2]); };
// Один такт тела. Возвращает силу самого крепкого удара, м/с
export function move(M, b, dt) {
  const K = KINDS[b.k], h = dt / SUB; let bang = 0, grip = false; b.age += dt; b.hitT = Math.max(0, b.hitT - dt);
  for (let s = 0; s < SUB; s++) {
    const wet = b.y < -0.02 && M.water(b.x, b.z), soft = !wet && SOFT.includes(M.regionAt(b.x, b.z)) && b.y < 0.6; b.vy -= GR * (wet ? 0.45 : 1) * h; if (wet) { const k = Math.exp(-5 * h); b.vx *= k; b.vy *= k; b.vz *= k; b.wx *= k; b.wy *= k; b.wz *= k; }
    C.length = 0; K.pts.forEach((o, i) => { const r = P[i] ||= [0, 0, 0]; rot(b.q, o, r); touch(M, b, i, b.x + r[0], b.y + r[1], b.z + r[2], o[3] ?? K.r, K.long); });
    if (K.axle && C.length) rot(b.q, K.axle, A);
    // скорость точки до удара нужна для отскока: в мягкий снег вещь падает и остаётся лежать
    const V = C.map(([i, nx, ny, nz]) => { const a = P[i], o = K.pts[i], pr = o[3] ?? K.r, r = [a[0] - nx * pr, a[1] - ny * pr, a[2] - nz * pr], n = (b.vx + b.wy * r[2] - b.wz * r[1]) * nx + (b.vy + b.wz * r[0] - b.wx * r[2]) * ny + (b.vz + b.wx * r[1] - b.wy * r[0]) * nz;
      // колесо: вдоль хода катится почти даром, поперёк скребёт резиной
      let roll = null; if (o[5]) { const d = A[0] * nx + A[1] * ny + A[2] * nz; if (Math.abs(d) < 0.7) { let lx = A[0] - d * nx, ly = A[1] - d * ny, lz = A[2] - d * nz; const l = hyp(lx, ly, lz); lx /= l; ly /= l; lz /= l; roll = [ly * nz - lz * ny, lz * nx - lx * nz, lx * ny - ly * nx, lx, ly, lz, 0, 0]; } }
      return { r, n, j: 0, mu: soft ? 0.85 : o[4] ?? K.mu, roll, fx: 0, fy: 0, fz: 0, to: n < -0.6 ? -n * (soft ? 0.02 : K.e) : 0, w: 1 / heft(K, b, r, nx, ny, nz) }; });
    for (let it = 0; it < 5; it++) for (let c = 0; c < C.length; c++) {
      const [, nx, ny, nz] = C[c], q = V[c], r = q.r; let x = b.vx + b.wy * r[2] - b.wz * r[1], y = b.vy + b.wz * r[0] - b.wx * r[2], z = b.vz + b.wx * r[1] - b.wy * r[0]; const n = x * nx + y * ny + z * nz, was = q.j; q.j = Math.max(0, was + (q.to - n) * q.w); if (q.j !== was) push(K, b, r, nx, ny, nz, q.j - was);
      x = b.vx + b.wy * r[2] - b.wz * r[1]; y = b.vy + b.wz * r[0] - b.wx * r[2]; z = b.vz + b.wx * r[1] - b.wy * r[0]; const m = x * nx + y * ny + z * nz; x -= m * nx; y -= m * ny; z -= m * nz;
      // трение по Кулону: сколько прижато, столько и держит, сколько бы раз ни пересчитывали
      const R = q.roll; if (R) { for (let e = 0; e < 6; e += 3) { const t = x * R[e] + y * R[e + 1] + z * R[e + 2], k = e ? 7 : 6, lim = (e ? K.side : q.mu) * q.j, f = Math.max(-lim, Math.min(lim, R[k] - t / heft(K, b, r, R[e], R[e + 1], R[e + 2]))); if (f !== R[k]) { push(K, b, r, R[e], R[e + 1], R[e + 2], f - R[k]); R[k] = f; } } continue; }
      const t = hyp(x, y, z); if (t < 1e-4 && !q.fx && !q.fy && !q.fz) continue; let gx = q.fx, gy = q.fy, gz = q.fz; if (t > 1e-4) { const k = 1 / heft(K, b, r, x / t, y / t, z / t); gx -= x * k; gy -= y * k; gz -= z * k; } const g = hyp(gx, gy, gz), lim = q.mu * q.j; if (g > lim) { const k = lim / g; gx *= k; gy *= k; gz *= k; } push(K, b, r, gx - q.fx, gy - q.fy, gz - q.fz, 1); q.fx = gx; q.fy = gy; q.fz = gz;
    }
    let deep = 0, dn = null; for (let c = 0; c < C.length; c++) { if (-V[c].n > bang) { bang = -V[c].n; b.hn = C[c][2]; } if (C[c][4] > deep) { deep = C[c][4]; dn = C[c]; } }
    // тело не должно ни тонуть в опоре, ни проходить сквозь неё
    let ex = 0, ey = 0, ez = 0; for (const [, nx, ny, nz, d] of C) { const e = Math.max(0, d - 0.0015) - (ex * nx + ey * ny + ez * nz); if (e > 0) { ex += nx * e; ey += ny * e; ez += nz * e; } } const el = hyp(ex, ey, ez), em = K.long ? 0.022 : 0.12, ek = el > em ? em / el : 1;
    b.x += ex * ek + b.vx * h; b.y += ey * ek + b.vy * h; b.z += ez * ek + b.vz * h;
    if (C.length) { grip = true; const k = Math.exp(-(soft ? 9 : 1.5) * h), kv = Math.exp(-(soft ? 5 : K.drag ?? 0.35) * h); b.wx *= k; b.wy *= k; b.wz *= k; b.vx *= kv; b.vz *= kv; }
    const w = hyp(b.wx, b.wy, b.wz); if (w > 38) { b.wx *= 38 / w; b.wy *= 38 / w; b.wz *= 38 / w; } if (w > 1e-5) {
      // сохраняется момент импульса, а не угловая скорость: длинная вещь, заваливаясь, раскручивается медленнее
      W3[0] = b.wx; W3[1] = b.wy; W3[2] = b.wz; back(b.q, W3, v); const was = K.I[0] * v[0] * v[0] + K.I[1] * v[1] * v[1] + K.I[2] * v[2] * v[2]; v[0] *= K.I[0]; v[1] *= K.I[1]; v[2] *= K.I[2]; rot(b.q, v, W3);
      const q = qmul([0, 0, 0, 1], quat(b.wx, b.wy, b.wz, Math.min(w, 38) * h), b.q), l = hyp(...q); b.q = q.map((e) => e / l);
      back(b.q, W3, v); const now = v[0] * v[0] / K.I[0] + v[1] * v[1] / K.I[1] + v[2] * v[2] / K.I[2], f = now > was ? Math.sqrt(was / now) : 1; v[0] *= f / K.I[0]; v[1] *= f / K.I[1]; v[2] *= f / K.I[2]; rot(b.q, v, W3); b.wx = W3[0]; b.wy = W3[1]; b.wz = W3[2];
    }
    if (free(M, b.x, b.y, b.z)) { b.sx = b.x; b.sy = b.y; b.sz = b.z; } else { b.x = b.sx; b.y = b.sy; b.z = b.sz; b.vx *= -0.2; b.vy *= 0.2; b.vz *= -0.2; }
  }
  const e = hyp(b.vx, b.vy, b.vz) + hyp(b.wx, b.wy, b.wz) * 0.05; b.calm = grip && e < (b.age > 6 ? 0.4 : 0.13) ? b.calm + dt : 0;
  if (b.calm > 0.3) { b.rest = true; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; } return bang;
}

// ---- где вещи ждут хозяина. Стол или ящик, к которому можно подойти, и пол у стены
export function shelves(M, nav) {
  if (M.shelves) return M.shelves; const { W, H } = M, L = [], ok = nav.small.ok, near = (x, z) => ok[z * W + x] && M.top[z * W + x] < 0.05 && !M.water(x + 0.5, z + 0.5);
  for (let z = 2; z < H - 2; z++) for (let x = 2; x < W - 2; x++) {
    const i = z * W + x, t = M.type[i], h = M.top[i], reg = M.region[i];
    if ((t === T.CRATE || t === T.TABLE || t === T.LOGS) && h > 0.6 && h < 1.15) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (near(x + a, z + b)) { L.push({ x: x + 0.5 + a * 0.24, y: h, z: z + 0.5 + b * 0.24, up: true, reg: M.region[(z + b) * W + x + a], log: t === T.LOGS }); break; } }
    else if (near(x, z) && !OUT.includes(reg) && !M.grass[i]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (z + b) * W + x + a; if (M.type[j] === T.WALL && !M.arc[j]) { L.push({ x: x + 0.5 + a * 0.3, y: 0, z: z + 0.5 + b * 0.3, up: false, reg }); break; } }
  }
  return (M.shelves = L);
}
// Раскладка на ночь. Фонариков мало, и где они сегодня, не знает никто; один рано или поздно попадётся каждому, кто ищет
export function scatter(S, seed) {
  const M = S.map, R = rng(seed ^ 0x51ab7c), L = shelves(M, S.nav), me = S.g[0], got = [], any = (F) => { const Q = L.filter(F); return Q.length ? Q[(R() * Q.length) | 0] : null; }, far = (s, d, k) => got.every((o) => (k && o.k !== k) || hyp(o.x - s.x, o.z - s.z) > d);
  const put = (k, s, on = false) => { if (!s) return null; const K = KINDS[k], a = R() * 6.283, q = k === 'torch' ? facing(a) : quat(0, 1, 0, a), it = body(k, s.x + (R() - 0.5) * 0.16, s.y + K.low + (s.y || !M.skin ? 0 : M.skin(s.x, s.z)), s.z + (R() - 0.5) * 0.16, q, { on, rest: true, home: true }); got.push(it); S.items.push(it); return it; };
  const from = (c, a, b) => (s) => { const d = hyp(s.x - c.x, s.z - c.z); return d > a && d < b; };
  if (S.big) { for (const c of S.camps) { const i = (s) => far(s, 14, 'torch'); put('torch', any((s) => from(c, 9, 24)(s) && i(s)) || any((s) => from(c, 7, 44)(s) && i(s)), R() < 0.4); } for (let n = 0; n < 7; n++) put('torch', any((s) => s.reg < 11 && far(s, 22, 'torch')), n < 2); for (let n = 0; n < 26; n++) put('pot', any((s) => s.reg !== 15 && !s.log && far(s, 9))); }
  else { put('torch', any((s) => from(me, 12, 24)(s) && s.reg !== ROOM.MAZE), true); put('torch', any((s) => from(me, 5, 18)(s) && far(s, 9, 'torch'))); for (let n = 0; n < 3; n++) put('torch', any((s) => far(s, 24, 'torch')), n === 0 && R() < 0.5); put('pot', any((s) => from(me, 3, 12)(s) && far(s, 2))); for (let n = 0; n < 9; n++) put('pot', any((s) => far(s, 9))); }
}

// ---- руки
export const inHand = (g, k) => (KINDS[k].hand ? g.hold : g.torch);
// на что человек смотрит и до чего дотянется
export function seek(S, g, I) {
  const M = S.map, ey = g.y + (g.sneak ? 0.98 : 1.6), ya = I.look ?? I.yaw, pi = I.lookP ?? I.pitch, cp = Math.cos(pi), fx = Math.sin(ya) * cp, fy = Math.sin(pi), fz = Math.cos(ya) * cp; let best = null, bs = 1e9;
  const look = (o, k) => {
    if (KINDS[k].hand ? g.hold : g.torch) return; const y = o.y + (o.q ? 0 : 0.05), dx = o.x - g.x, dy = y - ey, dz = o.z - g.z, h = hyp(dx, dz); if (h > 1.75) return; const d = hyp(dx, dy, dz); if (d > 2.4) return; const dot = (dx * fx + dy * fy + dz * fz) / d; if (dot < 0.82) return;
    for (let t = 0.2; t < 0.9; t += 0.12) if (M.solidAt(g.x + dx * t, ey + dy * t, g.z + dz * t)) return; const s = (1 - dot) * 5 + d * 0.12; if (s < bs) { bs = s; best = { k: 'item', o, kind: k, dot }; }
  };
  for (const o of S.items) if (o.held < 0) look(o, o.k); for (const j of S.jars) if (j.on) look(j, 'salt'); return best;
}
// вещь уходит в руку
export function take(S, g, f) {
  const o = f.o; let it = o; if (f.kind === 'salt' && !o.q) { if (!o.on) return null; o.on = false; o.t = S.respawn; it = body('salt', o.x, o.y + 0.05, o.z); S.items.push(it); } else if (o.held >= 0) return null;
  it.held = g.id; it.rest = false; it.home = false; if (KINDS[it.k].hand) { g.hold = it; g.jar = it.k === 'salt' ? 1 : 0; } else g.torch = it; return it;
}
// вещь уходит из руки. speed - как сильно бросили, 0 - просто разжал пальцы
export function drop(S, g, it, speed, yaw = g.yaw, pitch = 0) {
  // смотрит под ноги - не бросает, а ставит: нагнулся и отпустил у самого пола
  const set = speed > 0 && speed < 6 && pitch < -0.62, M = S.map, K = KINDS[it.k], s = Math.sin(yaw), c = Math.cos(yaw), sd = K.hand ? 1 : -1, ey = g.y + (set ? 0.34 : g.sneak ? 0.72 : g.state === 'free' ? 1.28 : 0.6), R = S.Ri; if (set) speed = 0.5; let x = g.x, z = g.z;
  for (let t = 0.2; t <= 1; t += 0.2) { const X = g.x + (s * 0.42 - c * 0.2 * sd) * t, Z = g.z + (c * 0.42 + s * 0.2 * sd) * t; if (!free(M, X + s * 0.06, ey, Z + c * 0.06)) break; x = X; z = Z; }
  const cp = Math.cos(pitch); Object.assign(it, body(it.k, x, ey, z, it.k === 'torch' ? facing(yaw + (R() - 0.5) * 0.3, pitch) : set ? quat(0, 1, 0, yaw) : quat(s, 0.2, c, (R() - 0.5) * 0.5), { on: it.on })); it.vx = s * cp * speed + g.vx * 0.7; it.vz = c * cp * speed + g.vz * 0.7; if (set) it.vx = it.vz = 0; it.vy = set ? 0 : Math.sin(pitch) * speed + (speed ? 1.3 : 0.2) + Math.max(0, g.vy) * 0.5;
  const w = set ? 0 : speed ? 5 + R() * 7 : 1.5; it.wx = -c * w * (R() < 0.5 ? 1 : -0.6) + (set ? 0 : (R() - 0.5) * 3); it.wz = s * w + (set ? 0 : (R() - 0.5) * 3); it.wy = set ? 0 : (R() - 0.5) * (speed ? 9 : 3); it.by = g.id;
  if (g.torch === it) g.torch = null; if (g.hold === it) { g.hold = null; g.jar = 0; } S.emit({ t: 'drop', id: g.id, k: it.k, x, y: ey, z, v: set ? 0 : speed }); return it;
}
export const spill = (S, g) => { if (g.torch) drop(S, g, g.torch, 0.9, g.yaw + S.Ri() * 6.283); if (g.hold) drop(S, g, g.hold, 0.6, g.yaw + S.Ri() * 6.283); else if (g.jar > 0) { const it = body('salt', g.x, g.y + 1, g.z); S.items.push(it); drop(S, g, it, 0.6, g.yaw + S.Ri() * 6.283); } g.jar = 0; g.grab = null; };

// Такт всех вещей: движутся только те, что не лежат
export function stepItems(S, dt) {
  const M = S.map, men = [...S.g.filter((g) => g.state === 'free').map((g) => [g, 0.27, 1.75]), ...S.mons.filter((m) => !m.hid).map((m) => [m, 0.55, 2.6])];
  for (const b of S.items) {
    if (b.held >= 0) continue;
    if (b.rest) {   // задели ногой: лёгкая вещь отлетает
      if (S.t < (b.kickT || 0)) continue; for (const [g, r] of men) { const v = hyp(g.vx, g.vz); if (v < 3.2 || Math.abs(g.y - b.y) > 0.35 || !g.ground) continue; const dx = b.x - g.x, dz = b.z - g.z; if (hyp(dx, dz) > r) continue; b.rest = false; b.calm = b.age = 0; b.kickT = S.t + 0.8; const k = 0.42 + S.Ri() * 0.25; b.vx = g.vx * k + (S.Ri() - 0.5); b.vz = g.vz * k + (S.Ri() - 0.5); b.vy = 0.5 + S.Ri() * 0.7; b.wx = (S.Ri() - 0.5) * 12; b.wy = (S.Ri() - 0.5) * 12; b.wz = (S.Ri() - 0.5) * 12; S.emit({ t: 'kick', id: g.id, k: b.k, x: b.x, y: b.y, z: b.z }); S.noise(b.x, b.z, 9, g.id); break; }
      if (b.rest) continue;
    }
    const wet = M.water(b.x, b.z) && b.y > -0.02, vy = b.vy; let v = move(M, b, dt); const K = KINDS[b.k];
    // о живого вещь тоже ударяется
    if (b.age > 0.12 && hyp(b.vx, b.vz) > 2.5) for (const [g, r, h] of men) { if (g.id === b.by && b.age < 0.5) continue; const dx = b.x - g.x, dz = b.z - g.z, d = hyp(dx, dz) || 0.01; if (d < r && b.y > g.y && b.y < g.y + h && b.vx * dx + b.vz * dz < 0) { const n = (b.vx * dx + b.vz * dz) / d; b.vx -= 1.25 * n * dx / d; b.vz -= 1.25 * n * dz / d; v = Math.max(v, -n * 0.9); if (g.brain && g.heat !== undefined) { g.struck = S.t; g.struckBy = b.by; } break; } }
    if (wet && b.y <= -0.02) S.emit({ t: 'plop', x: b.x, y: 0, z: b.z, v: -vy });
    if (K.brk && v > K.brk && !(b.y < 0.6 && SOFT.includes(M.regionAt(b.x, b.z)) && v < K.brk * 2.2)) { b.gone = true; S.emit({ t: 'crash', k: b.k, x: b.x, y: b.y, z: b.z, v }); S.noise(b.x, b.z, 26, -2, true); if (b.k === 'salt') S.burst(b); shards(S, b); continue; }
    if (v > 0.75 && b.hitT <= 0) { b.hitT = 0.07; S.emit({ t: 'knock', k: b.k, x: b.x, y: b.y, z: b.z, v, room: M.regionAt(b.x, b.z), side: Math.abs(b.hn) < 0.5, wood: b.y > 0.3, water: b.y < -0.02 }); if (v > 1.6) S.noise(b.x, b.z, Math.min(19, 5 + v * 2.6) * K.loud, -2, true); }
  }
  if (S.items.some((b) => b.gone)) S.items = S.items.filter((b) => !b.gone);
}
// разбитое остаётся на полу осколками
export function shards(S, b) { const R = S.Ri, n = b.k === 'pot' ? 7 : 6, y = S.map.ground(b.x, b.z, 0.05, b.y + 0.3); for (let i = 0; i < n; i++) { const a = R() * 6.283, d = 0.05 + R() * R() * 0.75, x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d, h = S.map.ground(x, z, 0.02, y + 0.3); S.shards.push({ k: b.k, x, z, y: h + 0.004 + (h < 0.05 && S.map.skin ? S.map.skin(x, z) : 0), a: R() * 6.283, s: 0.6 + R() * 0.8, i: R() }); } if (S.shards.length > 160) S.shards.splice(0, S.shards.length - 160); S.shardN = (S.shardN || 0) + 1; }
