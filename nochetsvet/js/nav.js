// Поиск пути по клеткам. Садовники прыгают, цветок перелезает, но в узкие лазы не проходит.
import { T } from './map.js';

const SQ = Math.SQRT2;
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];

export function buildNav(M) {
  const { W, H } = M, N = W * H;
  const cellTop = new Float32Array(N);
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const i = z * W + x;
    let h = M.type[i] === T.VOID ? 9 : M.top[i];
    for (const d of M.buckets[i] || []) if (d.top > h && Math.hypot(x + 0.5 - d.x, z + 0.5 - d.z) < d.r + 0.25) h = d.top;
    cellTop[i] = h;
  }
  const fit = (rad, climb) => {
    const ok = new Uint8Array(N);
    for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) {
      const i = z * W + x;
      if (cellTop[i] > 2.6 || M.type[i] === T.SHELF) continue;
      const p = { x: x + 0.5, z: z + 0.5 };
      M.collide(p, rad, cellTop[i] + climb);
      ok[i] = Math.hypot(p.x - x - 0.5, p.z - z - 0.5) < 0.22 ? 1 : 0;
    }
    return ok;
  };
  const small = { ok: fit(0.38, 1.25), up: 1.25, free: 0.38, cost: 1.1 };
  const big = { ok: fit(0.8, 1.3), up: 1.3, free: 0.38, cost: 2.6 };

  const g = new Float32Array(N), from = new Int32Array(N), mark = new Uint32Array(N), shut = new Uint32Array(N);
  const hk = new Float32Array(N * 8), hv = new Int32Array(N * 8);
  let stamp = 0;

  const nearest = (K, x, z) => {
    const cx = Math.floor(x), cz = Math.floor(z);
    let best = -1, bd = 1e9;
    for (let r = 0; r < 7; r++) {
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const X = cx + dx, Z = cz + dz;
        if (X < 0 || Z < 0 || X >= W || Z >= H || !K.ok[Z * W + X]) continue;
        const d = Math.hypot(X + 0.5 - x, Z + 0.5 - z);
        if (d < bd) { bd = d; best = Z * W + X; }
      }
      if (best >= 0) return best;
    }
    return best;
  };

  const move = (K, i, x, z, k) => {
    const X = x + DX[k], Z = z + DZ[k], j = Z * W + X;
    if (X < 0 || Z < 0 || X >= W || Z >= H || !K.ok[j]) return -1;
    const rise = cellTop[j] - cellTop[i];
    if (rise > K.up) return -1;
    if (k > 3) {
      const a = z * W + X, b = Z * W + x;
      if (!K.ok[a] || !K.ok[b] || cellTop[a] > cellTop[i] + K.free || cellTop[b] > cellTop[i] + K.free) return -1;
    }
    return (k > 3 ? SQ : 1) + (rise > K.free ? K.cost : 0);
  };

  // Все переходы между клетками считаются один раз: 8 соседей на клетку, -1 - прохода нет
  const STEP = [1, -1, W, -W, W + 1, 1 - W, W - 1, -W - 1];
  const table = (K) => { const t = (K.adj = new Float64Array(N * 8).fill(-1)); for (let i = 0; i < N; i++) if (K.ok[i]) for (let k = 0, x = i % W, z = (i / W) | 0; k < 8; k++) t[i * 8 + k] = move(K, i, x, z, k); };
  table(small); table(big);
  const dang = new Float64Array(N);

  // danger: функция добавочной цены клетки
  // over - идти и сквозь опущенные шторы: danger сам назначит им цену
  function path(K, x0, z0, x1, z1, danger, over) {
    const s = nearest(K, x0, z0), e = nearest(K, x1, z1);
    if (s < 0 || e < 0) return null;
    stamp++;
    let n = 0;
    const ex = e % W, ez = (e / W) | 0;
    const heur = (x, z) => { const a = Math.abs(x - ex), b = Math.abs(z - ez); return a > b ? a + (SQ - 1) * b : b + (SQ - 1) * a; };
    const push = (k, v) => {
      let c = n++;
      while (c > 0) { const p = (c - 1) >> 1; if (hk[p] <= k) break; hk[c] = hk[p]; hv[c] = hv[p]; c = p; }
      hk[c] = k; hv[c] = v;
    };
    const pop = () => {
      const v = hv[0], k = hk[--n], w = hv[n];
      let c = 0;
      for (;;) { let m = 2 * c + 1; if (m >= n) break; if (m + 1 < n && hk[m + 1] < hk[m]) m++; if (hk[m] >= k) break; hk[c] = hk[m]; hv[c] = hv[m]; c = m; }
      hk[c] = k; hv[c] = w;
      return v;
    };
    g[s] = 0; from[s] = -1; mark[s] = stamp; push(heur(s % W, (s / W) | 0), s);
    while (n) {
      const i = pop();
      if (i === e) {
        const out = [];
        for (let c = e; c >= 0; c = from[c]) out.push({ x: (c % W) + 0.5, z: ((c / W) | 0) + 0.5, y: cellTop[c] });
        return out.reverse();
      }
      if (shut[i] === stamp) continue;
      shut[i] = stamp;
      const x = i % W, z = (i / W) | 0, A = (over && K.all) || K.adj, a0 = i * 8, gi = g[i];
      for (let k = 0; k < 8; k++) {
        const c = A[a0 + k]; if (c < 0) continue;
        const j = i + STEP[k], seen = mark[j] === stamp;
        if (danger && !seen) dang[j] = danger(x + DX[k] + 0.5, z + DZ[k] + 0.5);
        const t = gi + c + (danger ? dang[j] : 0);
        if (seen && t >= g[j]) continue;
        g[j] = t; mark[j] = stamp; from[j] = i;
        if (n < hk.length - 1) push(t + heur(x + DX[k], z + DZ[k]), j);
      }
    }
    return null;
  }

  // Поле расстояний от точки; more - ещё точки, тогда расстояние считается до ближайшей; max - дальше не считать
  const q = new Int32Array(N);
  function field(K, x, z, out, more, max = 999) {
    out.fill(999);
    const s = nearest(K, x, z);
    if (s < 0) return out;
    let a = 0, b = 0; q[b++] = s; out[s] = 0;
    if (more) for (const p of more) { const i = nearest(K, p.x, p.z); if (i >= 0 && out[i]) { out[i] = 0; q[b++] = i; } }
    while (a < b) {
      const i = q[a++], A = K.adj, a0 = i * 8, o = out[i]; if (o > max) continue;
      for (let k = 0; k < 8; k++) {
        if (A[a0 + k] < 0) continue;
        const j = i + STEP[k]; if (out[j] < 999) continue;
        out[j] = o + (k > 3 ? 1.3 : 1); q[b++] = j;
      }
    }
    return out;
  }

  // Можно ли пройти напрямую без подъёмов
  const tall = (K, j, base) => !K.ok[j] || cellTop[j] > base + 0.3;
  function straight(K, a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.3), base = cellTop[(a.z | 0) * W + (a.x | 0)];
    for (let s = 1; s <= n; s++) {
      const x = a.x + (b.x - a.x) * s / n, z = a.z + (b.z - a.z) * s / n, i = (z | 0) * W + (x | 0);
      if (!K.ok[i] || Math.abs(cellTop[i] - base) > 0.05) return false;
      const r = (z | 0) * W, c = x | 0; if (tall(K, r + ((x + 0.42) | 0), base) || tall(K, r + ((x - 0.42) | 0), base) || tall(K, ((z + 0.42) | 0) * W + c, base) || tall(K, ((z - 0.42) | 0) * W + c, base)) return false;
    }
    return true;
  }

  // Отрезаем карманы, из которых не выйти: иначе бот выберет их целью и застрянет
  for (const K of [small, big]) {
    const f = field(K, M.spawnM.x, M.spawnM.z, new Float32Array(N));
    for (let i = 0; i < N; i++) if (f[i] >= 999) K.ok[i] = 0;
    table(K);
  }

  // Штора опущена - клетки проёма закрыты для обоих, поднята - всё как было
  let gate = null; if (M.doors) {
    for (const K of [small, big]) { K.all = K.adj.slice(); K.was = K.ok.slice(); }
    const L = M.doors.map((d) => { const c = [], hit = new Set(); for (let z = d.z0; z < d.z1; z++) for (let x = d.x0; x < d.x1; x++) { c.push(z * W + x); hit.add(z * W + x); } const e = []; for (const i of c) for (const s of [0, ...STEP]) for (let k = 0; k < 8; k++) { const a = i + s, x = a % W, z = (a / W) | 0, j = a + STEP[k]; if (hit.has(a) || hit.has(j) || (k > 3 && (hit.has(z * W + x + DX[k]) || hit.has((z + DZ[k]) * W + x)))) e.push(a * 8 + k); } return { c, e }; });
    gate = (d, shut) => { if (!!d.barred === shut) return; d.barred = shut; for (const K of [small, big]) { for (const i of L[d.id].c) K.ok[i] = shut ? 0 : K.was[i]; for (const q of L[d.id].e) K.adj[q] = shut ? -1 : K.all[q]; } };
  }

  const spots = [];
  for (let z = 2; z < H - 2; z += 4) for (let x = 2; x < W - 2; x += 4) {
    const i = nearest(big, x + 0.5, z + 0.5);
    if (i < 0) continue;
    const s = { i, x: (i % W) + 0.5, z: ((i / W) | 0) + 0.5 };
    if (Math.hypot(s.x - x, s.z - z) < 2.5 && cellTop[i] < 1.5) spots.push(s);
  }
  const hides = [];
  for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) {
    const i = z * W + x;
    if (M.grass[i] && M.grass[i - 1] && M.grass[i + 1] && M.grass[i - W] && M.grass[i + W] && small.ok[i]) hides.push({ i, x: x + 0.5, z: z + 0.5 });
  }
  return { nearest, cellTop, small, big, path, field, straight, nearest, spots, hides, gate };
}
