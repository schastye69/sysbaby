// Усадьба вокруг оранжереи: снег с тропами, ельник, срубы, теплицы, сараи, пруд, кладбище, костры.
// Рисуется по тем же клеткам, по которым ходят люди и чудовища, поэтому картинка и правила не расходятся.
import * as THREE from '../vendor/three.min.js';
import { T, rng } from './map.js';
import { AT, GATES_AT, Z, ICE } from './estate.js';
import { U } from './gfx.js';
import { Batch, buildWorld, boulder, trunk, ridge, fittings, stock, plant } from './world.js';
import { puffTexture } from './scenery.js';
import { bare } from './stage.js';

const CH = 20, up = 2.2;                       // выше этой отметки проёмы в один метр закрыты
const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const soft = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };

export async function buildLand(gfx, M, tex, atlas, lf, nap) {
  const { W, H } = M, I = (x, z) => z * W + x, R = rng(9191), { mats } = stock(gfx, tex, atlas), core = M.core;
  const inCore = (x, z) => { const a = x - AT.x, b = z - AT.z; return a >= 0 && b >= 0 && a < core.W && b < core.H && core.type[b * core.W + a] !== T.VOID; };
  const out = (x, z) => !inCore(x, z), ty = (x, z) => (x < 0 || z < 0 || x >= W || z >= H ? T.WALL : M.type[I(x, z)]);
  const wv = buildWorld(gfx, core, tex, atlas, lf, bare, { ...AT, map: M }); await nap(0.4);

  // ---------- тропы: от каждого костра, двери и лампы к оранжерее. Где ходили, там снег сбит до земли ----------
  const trod = new Float32Array((W + 1) * (H + 1)), press = (x, z, r, k) => { for (let j = Math.max(0, Math.ceil(z - r)); j <= Math.min(H, z + r); j++) for (let i = Math.max(0, Math.ceil(x - r)); i <= Math.min(W, x + r); i++) { const d = Math.hypot(i - x, j - z) / r; if (d < 1) { const q = j * (W + 1) + i; trod[q] = Math.max(trod[q], k * (1 - d * d)); } } };
  {
    const far = new Int32Array(W * H).fill(-1), q = [], can = (x, z) => x > 1 && z > 1 && x < W - 2 && z < H - 2 && M.top[I(x, z)] < 0.1 && !(M.buckets[I(x, z)] || []).some((d) => d.top > 0.3 && Math.hypot(d.x - x - 0.5, d.z - z - 0.5) < d.r + 0.7);
    for (const [x, z] of GATES_AT) if (can(x, z)) { far[I(x, z)] = 0; q.push(I(x, z)); }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % W, z = (i / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = I(x + a, z + b); if (far[j] < 0 && can(x + a, z + b)) { far[j] = far[i] + 1; q.push(j); } } }
    const walk = (x, z) => {
      x |= 0; z |= 0; if (far[I(x, z)] < 0) { let ok = false; for (let r = 1; r < 5 && !ok; r++) for (let b = -r; b <= r && !ok; b++) for (let a = -r; a <= r; a++) if (far[I(x + a, z + b)] >= 0) { x += a; z += b; ok = true; break; } if (!ok) return; }
      const p = [[x, z]]; while (far[I(x, z)] > 0 && p.length < 400) { let bx = x, bz = z, bd = far[I(x, z)]; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const f = far[I(x + a, z + b)]; if (f >= 0 && f < bd) { bd = f; bx = x + a; bz = z + b; } } if (bx === x && bz === z) break; x = bx; z = bz; p.push([x, z]); }
      for (let i = 0; i < p.length; i++) { let sx = 0, sz = 0, n = 0; for (let k = Math.max(0, i - 5); k <= Math.min(p.length - 1, i + 5); k++) { sx += p[k][0]; sz += p[k][1]; n++; } press(sx / n + 0.5 + (soft(i * 0.13, x) - 0.5) * 1.2, sz / n + 0.5, 1.7, 0.72); }
    };
    for (const c of M.camps) { walk(c.x + 3, c.z); press(c.x, c.z, 5.6, 0.75); press(c.x, c.z, 2.1, 1.6); }
    for (const h of M.houses) for (const d of h.doors) if (!d.sill && d.w > 2) { const m = d.at + d.w / 2, [x, z] = d.side === 'n' ? [h.x0 + m, h.z0 - 1.5] : d.side === 's' ? [h.x0 + m, h.z1 + 1.5] : d.side === 'w' ? [h.x0 - 1.5, h.z0 + m] : [h.x1 + 1.5, h.z0 + m]; walk(x, z); press(x, z, 2.6, 0.8); }
    for (const l of M.lamps) if (out(l.x | 0, l.z | 0)) press(l.x, l.z, 2.6, 0.6);
  }

  // ---------- земля: сетка в метр, у стен и стволов надуло сугробы ----------
  const hi = new Float32Array((W + 1) * (H + 1)); {
    const wall = (x, z) => { const t = ty(x, z); return (t === T.WALL || t === T.HEDGE || t === T.LOGS || t === T.CRATE) && M.top[I(Math.min(W - 1, Math.max(0, x)), Math.min(H - 1, Math.max(0, z)))] > 0.9; }, room = (x, z) => { if (x < 0 || z < 0 || x >= W || z >= H) return false; const r = M.region[I(x, z)]; return !wall(x, z) && (r === Z.HOUSE || r === Z.HOT || r === Z.BARN || r === Z.ICE || inCore(x, z)); };
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
      let h = 0, no = false; for (let b = -2; b < 2; b++) for (let a = -2; a < 2; a++) { const x = i + a, z = j + b, near = a > -2 && a < 1 && b > -2 && b < 1; if (near && room(x, z)) no = true; if (wall(x, z)) h = Math.max(h, near ? 0.34 : 0.09); }
      const q = j * (W + 1) + i; hi[q] = no ? 0 : (h * (0.45 + 0.9 * soft(i * 0.37, j * 0.37)) + 0.035 * soft(i * 0.21 + 9, j * 0.21)) * Math.max(0, 1 - trod[q]);
    }
    for (const [x, z] of M.firs) for (let j = Math.floor(z); j <= z + 1; j++) for (let i = Math.floor(x); i <= x + 1; i++) hi[j * (W + 1) + i] = Math.max(hi[j * (W + 1) + i], 0.13);
  }
  // высота снега в любой точке: на него ложатся брошенные вещи
  M.skin = (x, z) => { const i = Math.min(W - 1, Math.max(0, x | 0)), j = Math.min(H - 1, Math.max(0, z | 0)), a = x - i, b = z - j, q = j * (W + 1) + i, A = hi[q], X = hi[q + 1], Z2 = hi[q + W + 1]; return a + b < 1 ? A + (X - A) * a + (Z2 - A) * b : hi[q + W + 2] + (Z2 - hi[q + W + 2]) * (1 - a) + (X - hi[q + W + 2]) * (1 - b); };
  const B = new Batch(), kinds = { drift: [], ice: [], soil: [], wood: [] };
  for (let cz = 0; cz < H; cz += CH) for (let cx = 0; cx < W; cx += CH) {
    const p = [], n = [], u = [], c = [], ix = { drift: [], ice: [], soil: [] }, L = CH + 1, at = (i, j) => hi[Math.min(H, Math.max(0, j)) * (W + 1) + Math.min(W, Math.max(0, i))];
    for (let j = cz; j <= cz + CH; j++) for (let i = cx; i <= cx + CH; i++) {
      const y = at(i, j), nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1), l = Math.hypot(nx, 2, nz), ice = M.ice(i, j), q = j * (W + 1) + i;
      const cover = ice ? 0.1 + 0.85 * soft(i * 0.16, j * 0.16) ** 2 * 1.7 : 1.08 - trod[q] * (0.55 + 0.5 * soft(i * 0.6, j * 0.6));
      p.push(i, y, j); n.push(nx / l, 2 / l, nz / l); u.push(i * 0.36, j * 0.36); c.push(ice ? 1 : 1 - 0.75 * Math.max(0, trod[q] - 0.9), Math.max(0, cover), 0);
    }
    for (let z = cz; z < cz + CH; z++) for (let x = cx; x < cx + CH; x++) { if (inCore(x, z)) continue; const r = M.region[I(x, z)]; if (r === Z.HOUSE) continue; const k = (z - cz) * L + x - cx; ix[r === Z.ICE ? 'ice' : r === Z.HOT || r === Z.BARN ? 'soil' : 'drift'].push(k, k + L, k + 1, k + 1, k + L, k + L + 1); }
    for (const k in ix) {
      if (!ix[k].length) continue; const g = new THREE.BufferGeometry(), cover = k === 'soil' ? c.map((v, i) => (i % 3 === 1 ? 0.12 : v)) : c;
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cover, 3)); g.setIndex(ix[k]);
      const m = new THREE.Mesh(g, mats[k]); m.matrixAutoUpdate = false; m.userData.cull = 'wall'; gfx.world.add(m);
    }
  }
  B.snow = () => 1; for (const [x0, z0, x1, z1] of [[-60, -60, W + 60, 0], [-60, H, W + 60, H + 60], [-60, 0, 0, H], [W, 0, W + 60, H]]) for (let z = z0; z < z1; z += CH) for (let x = x0; x < x1; x += CH) B.quad('drift', [x, 0, Math.min(z1, z + CH)], [Math.min(x1, x + CH), 0, Math.min(z1, z + CH)], [Math.min(x1, x + CH), 0, z], [x, 0, z], 0.36); B.snow = null;
  await nap(0.5);

  // ---------- кирпичики ----------
  const cap = (x0, z0, x1, z1, y, h = 0.16, e = 0.06) => {   // снежная шапка: верх неровный, края оплывают
    const nx = Math.max(1, Math.round((x1 - x0) / 0.9)), nz = Math.max(1, Math.round((z1 - z0) / 0.9)), X = (i) => x0 - e + (x1 - x0 + 2 * e) * i / nx, Zz = (j) => z0 - e + (z1 - z0 + 2 * e) * j / nz, Y = (i, j) => y + h * (i === 0 || j === 0 || i === nx || j === nz ? 0.5 : 1) * (0.55 + 0.8 * soft(X(i) * 1.1, Zz(j) * 1.1)); B.snow = () => 1;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) B.quad('drift', [X(i), Y(i, j + 1), Zz(j + 1)], [X(i + 1), Y(i + 1, j + 1), Zz(j + 1)], [X(i + 1), Y(i + 1, j), Zz(j)], [X(i), Y(i, j), Zz(j)], 0.36);
    for (let i = 0; i < nx; i++) { B.quad('drift', [X(i), y - 0.02, Zz(nz)], [X(i + 1), y - 0.02, Zz(nz)], [X(i + 1), Y(i + 1, nz), Zz(nz)], [X(i), Y(i, nz), Zz(nz)]); B.quad('drift', [X(i + 1), y - 0.02, Zz(0)], [X(i), y - 0.02, Zz(0)], [X(i), Y(i, 0), Zz(0)], [X(i + 1), Y(i + 1, 0), Zz(0)]); }
    for (let j = 0; j < nz; j++) { B.quad('drift', [X(nx), y - 0.02, Zz(j + 1)], [X(nx), y - 0.02, Zz(j)], [X(nx), Y(nx, j), Zz(j)], [X(nx), Y(nx, j + 1), Zz(j + 1)]); B.quad('drift', [X(0), y - 0.02, Zz(j)], [X(0), y - 0.02, Zz(j + 1)], [X(0), Y(0, j + 1), Zz(j + 1)], [X(0), Y(0, j), Zz(j)]); } B.snow = null;
  };
  // доска: волокно всегда вдоль неё, у каждой свой кусок рисунка
  const plank = (a, b, w, h = w, col = 1) => {
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length(), u = Math.abs(D.y) > L * 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), s = new THREE.Vector3().crossVectors(D, u).normalize().multiplyScalar(w / 2), t = new THREE.Vector3().crossVectors(s, D).normalize().multiplyScalar(h / 2), P = (e, i, j) => { const v = A.clone().addScaledVector(D, e).addScaledVector(s, i).addScaledVector(t, j); return [v.x, v.y, v.z]; }, o = hash(a[0], a[2], a[1]) * 7, v = (hash(a[2], b[0]) * 5 | 0) * 0.2 + 0.03;
    for (const [i, j, k, l, q] of [[-1, -1, 1, -1, w], [1, -1, 1, 1, h], [1, 1, -1, 1, w], [-1, 1, -1, -1, h]]) { const e = Math.min(0.14, q * 0.4); B.quad('wood', P(0, k, l), P(0, i, j), P(1, i, j), P(1, k, l), 1, col, [[o, v + e], [o, v], [o + L * 0.42, v], [o + L * 0.42, v + e]]); }
    B.quad('wood', P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1), 1, col * 0.8);
  };
  // бревно вдоль оси: снаружи и внутри по три грани, торцы открыты только там, где стена кончается
  const log = (ax, m, a, b, y, w = 0.4, h = 0.3) => {
    const P = (o, s, yy) => (ax ? [m + s, yy, o] : [o, yy, m + s]), k = 0.72 + 0.4 * hash(m, y, a), n = Math.max(1, Math.ceil((b - a) / 6)), v = hash(y, m) * 5, q = 0.28, F = [[w - 0.06, y], [w + 0.07, y + h * 0.27], [w + 0.07, y + h * 0.73], [w - 0.06, y + h]];
    for (let i = 0; i < n; i++) { const o = a + (b - a) * i / n, e = a + (b - a) * (i + 1) / n; for (const s of [1, -1]) for (let j = 0; j < 3; j++) { const [s0, y0] = F[j], [s1, y1] = F[j + 1], A = P(o, s * s0, y0), C = P(e, s * s0, y0), D = P(e, s * s1, y1), E = P(o, s * s1, y1), uv = [[o * q, v + j * 0.07], [e * q, v + j * 0.07], [e * q, v + j * 0.07 + 0.07], [o * q, v + j * 0.07 + 0.07]], col = k * [0.45, 1, 0.75][j]; if ((s > 0) !== !!ax) B.quad('wood', A, C, D, E, 1, col, uv); else B.quad('wood', C, A, E, D, 1, col, [uv[1], uv[0], uv[3], uv[2]]); } }
    for (const [o, s] of [[a, -1], [b, 1]]) { const c = [P(o, -w, y + 0.02), P(o, w, y + 0.02), P(o, w, y + h - 0.02), P(o, -w, y + h - 0.02)]; if ((s > 0) !== !!ax) c.reverse(); B.quad('wood', ...c, 0.9, k * 0.8); }
  };
  // крыша: доски, стропила, снежное одеяло с рваным краем, фронтоны; hole - сколько из сотни кусков провалилось
  const roof = (x0, z0, x1, z1, eave, rise, hole, front = true) => {
    const X = x1 - x0 >= z1 - z0, a0 = (X ? x0 : z0) - 0.45, a1 = (X ? x1 : z1) + 0.45, b0 = X ? z0 : x0, b1 = X ? z1 : x1, m = (b0 + b1) / 2, hw = (b1 - b0) / 2, P = (a, b, y) => (X ? [a, y, b] : [b, y, a]), n = Math.max(2, Math.round((a1 - a0) / 1.6)), s = 3, ov = 0.5, yy = (d) => eave + rise * (1 - d / hw);
    const q = (mat, a, b, c, d, f, col = 1, sc = 0.32) => (f ? B.quad(mat, a, b, c, d, sc, col) : B.quad(mat, b, a, d, c, sc, col));
    for (let k = 0; k <= n; k += 2) { const a = a0 + 0.45 + (a1 - a0 - 0.9) * k / n; for (const e of [-1, 1]) plank(P(a, m + e * (hw + ov), yy(hw + ov) - 0.1), P(a, m, eave + rise - 0.1), 0.13, 0.17, 0.7); if (k % 4 === 0) plank(P(a, b0 + 0.2, eave - 0.05), P(a, b1 - 0.2, eave - 0.05), 0.2, 0.22, 0.7); }
    plank(P(a0, m, eave + rise - 0.02), P(a1, m, eave + rise - 0.02), 0.2, 0.16, 0.8);
    for (const e of [-1, 1]) for (let k = 0; k < n; k++) for (let j = 0; j < s; j++) {
      if (hash(k + x0, j * 7 + z0, e) * 100 < hole) continue; const a = a0 + (a1 - a0) * k / n, c = a0 + (a1 - a0) * (k + 1) / n, d0 = (hw + ov) * (1 - j / s), d1 = (hw + ov) * (1 - (j + 1) / s), f = (e > 0) === X, v = 0.62 + 0.4 * hash(k, j, x0 + e);
      const A = P(a, m + e * d0, yy(d0)), C = P(c, m + e * d0, yy(d0)), D = P(c, m + e * d1, yy(d1)), E = P(a, m + e * d1, yy(d1)); q('wood', A, C, D, E, f, v); q('wood', A, C, D, E, !f, v * 0.8);
      const th = (o, d) => 0.05 + 0.24 * soft(o * 0.8 + x0, d * 0.9 + e * 5) * (d > hw + ov - 0.05 ? 0.75 : 1), up1 = (r, o, d) => [r[0], r[1] + th(o, d), r[2]], A1 = up1(A, a, d0), C1 = up1(C, c, d0), D1 = up1(D, c, d1), E1 = up1(E, a, d1); B.snow = () => 1; q('drift', A1, C1, D1, E1, f);
      if (!j) q('drift', A, C, C1, A1, f); if (k === 0) q('drift', E, A, A1, E1, f); if (k === n - 1) q('drift', C, D, D1, C1, f); B.snow = null;
    }
    if (front) for (const [a, s1] of [[(X ? x0 : z0) + 0.35, -1], [(X ? x1 : z1) - 0.35, 1]]) for (const s2 of [s1, -s1]) for (let k = 0; k < 8; k++) { const o0 = b0 + (b1 - b0) * k / 8, o1 = b0 + (b1 - b0) * (k + 1) / 8, h0 = yy(Math.abs(o0 - m)) - 0.12, h1 = yy(Math.abs(o1 - m)) - 0.12, aa = a + s2 * 0.05; if (hash(k, a, 3) < 0.1) continue; q('wood', P(aa, o0, eave - 0.05), P(aa, o1, eave - 0.05), P(aa, o1, h1), P(aa, o0, h0), (s2 > 0) !== X, 0.55 + 0.35 * hash(k, a), 0.42); }
  };
  // участки стены между проломами: [начало, конец, что это]
  const runs = (h, side) => { const hor = side === 'n' || side === 's', L = hor ? h.x1 - h.x0 : h.z1 - h.z0, o = hor ? h.x0 : h.z0, D = h.doors.filter((d) => d.side === side).sort((a, b) => a.at - b.at), r = []; let p = 0; for (const d of D) { if (d.at > p) r.push([o + p, o + d.at, null]); r.push([o + d.at, o + d.at + d.w, d]); p = d.at + d.w; } if (p < L) r.push([o + p, o + L, null]); return { r, ax: !hor, m: { n: h.z0, s: h.z1 - 1, w: h.x0, e: h.x1 - 1 }[side] + 0.5, lo: o, hi: o + L }; };

  // ---------- дома ----------
  const lit = [], bins = new Map(), put = (k, x, y, z, s = 1, yaw = R() * 6.283, tint = 1) => { const key = `${k}|${(x / CH) | 0}|${(z / CH) | 0}`; let b = bins.get(key); if (!b) bins.set(key, (b = { k, a: [] })); b.a.push([x, y, z, s, yaw, tint]); };
  for (const h of M.houses) {
    const { kind, x0, z0, x1, z1, eave, rise } = h, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    if (kind === 'house') {
      for (const s of ['n', 's', 'w', 'e']) {
        const { r, ax, m, lo, hi: end } = runs(h, s), out1 = ax ? 0.02 : 0.2;
        for (const [a, b, d] of r) for (let k = 0; k < eave / 0.3 - 0.01; k++) {
          const y = k * 0.3; if (d && (d.sill ? y >= 0.89 && y < 2.05 : y < (d.w > 1 ? 2.65 : 2.05))) continue;
          const A = a === lo ? a - (k % 2 ? 0.22 : out1) + (ax ? 0.1 : 0) : a, C = b === end ? b + (k % 2 ? 0.22 : out1) - (ax ? 0.1 : 0) : b; log(ax, m, A, C, y);
        }
        for (const [a, b, d] of r) if (d) {   // косяки, подоконник, перекрестье выбитого окна
          const y0 = d.sill ? 0.9 : 0, y1 = d.w > 1 ? 2.7 : 2.1, bar = (o, e, ya, yb, w = 0.5) => (ax ? B.box('wood', m - w, ya, o, m + w, yb, e, 0.6, 0.9) : B.box('wood', o, ya, m - w, e, yb, m + w, 0.6, 0.9)); bar(a, a + 0.09, y0, y1); bar(b - 0.09, b, y0, y1); bar(a, b, y1 - 0.09, y1); if (d.sill) { bar(a, b, 0.88, 0.95, 0.56); bar((a + b) / 2 - 0.02, (a + b) / 2 + 0.02, 1.6, y1, 0.03); }
        }
      }
      B.quad('wood', [x0 + 0.1, 0.012, z1 - 0.1], [x1 - 0.1, 0.012, z1 - 0.1], [x1 - 0.1, 0.012, z0 + 0.1], [x0 + 0.1, 0.012, z0 + 0.1], 0.42, 0.75);
      roof(x0, z0, x1, z1, eave, rise, 7); if (R() < 0.62) lit.push([mx + (R() - 0.5) * 2, mz + (R() - 0.5) * 2, 2.45]);
      { const X = x1 - x0 >= z1 - z0, px = X ? x0 + (x1 - x0) * 0.3 : mx + 1.2, pz = X ? mz + 1.2 : z0 + (z1 - z0) * 0.3; B.box('brick', px - 0.45, eave + rise * 0.35, pz - 0.45, px + 0.45, eave + rise + 0.75, pz + 0.45, 0.42, 0.8, 'b'); cap(px - 0.45, pz - 0.45, px + 0.45, pz + 0.45, eave + rise + 0.75, 0.2); }
    } else if (kind === 'barn') {
      for (const s of ['n', 's', 'w', 'e']) { const { r, ax, m, lo, hi: end } = runs(h, s); for (const [a, b, d] of r) {
        const bx = (o, e, ya, yb, w, col) => (ax ? B.box('wood', m - w, ya, o, m + w, yb, e, 0.42, col, 'b') : B.box('wood', o, ya, m - w, e, yb, m + w, 0.42, col, 'b'));
        const boards = (o, ya, yb, w, col) => { for (let k = 0; k < 4; k++) { const p = o + k * 0.25, g = 0.012, cc = col * (0.75 + 0.5 * hash(p, m, 5)), yt = yb, lo1 = ya + (ya ? 0.16 * hash(p, 1) - 0.08 : 0), v = (hash(p, m) * 5 | 0) * 0.2 + 0.03, u0 = hash(p, 8) * 6; for (const s of [1, -1]) { const ww = w + 0.03 * hash(p, s, m), Q = ax ? [[m + s * ww, lo1, p + g], [m + s * ww, lo1, p + 0.25 - g], [m + s * ww, yt, p + 0.25 - g], [m + s * ww, yt, p + g]] : [[p + g, lo1, m + s * ww], [p + 0.25 - g, lo1, m + s * ww], [p + 0.25 - g, yt, m + s * ww], [p + g, yt, m + s * ww]], U1 = [[u0, v], [u0, v + 0.11], [u0 + (yt - lo1) * 0.42, v + 0.11], [u0 + (yt - lo1) * 0.42, v]]; if ((s > 0) === !!ax) { Q.reverse(); U1.reverse(); } B.quad('wood', ...Q, 1, cc, U1); } } bx(o, o + 1, ya + 0.1, yb, w - 0.05, 0.12); };
        for (let o = a; o < b - 0.01; o += 1) { const v = 0.62 + 0.25 * hash(o, m); if (!d) boards(o, 0, eave, 0.38, v); else if (d.sill) { boards(o, 0, 0.93, 0.38, v); boards(o, 2.1, eave, 0.38, v); } else boards(o, d.w > 1 ? 3.3 : up, eave, 0.38, v); }
        for (const o of [a, b]) if (d || o === lo || o === end) bx(o - 0.13, o + 0.13, 0, eave, 0.46, 0.65); if (!d && b - a > 3) bx(a, b, 1.55, 1.75, 0.45, 0.6); } }
      roof(x0, z0, x1, z1, eave, rise, 16); if (R() < 0.5) lit.push([mx, mz, 3.2]);
      for (let k = 0; k < 26; k++) put('dead', x0 + 1.5 + R() * (x1 - x0 - 3), 0, z0 + 1.5 + R() * (z1 - z0 - 3), 0.8 + R() * 0.7, undefined, 1.2);
    } else {
      for (const s of ['n', 's', 'w', 'e']) { const { r, ax, m } = runs(h, s); for (const [a, b, d] of r) {
        const bx = (mat, o, e, ya, yb, w, col = 1, sc = 0.5) => (ax ? B.box(mat, m - w, ya, o, m + w, yb, e, sc, col, 'b') : B.box(mat, o, ya, m - w, e, yb, m + w, sc, col, 'b')), pane = (o, e, ya, yb) => { if (hash(o, m, ya) < 0.24) return; if (ax) B.quad('glass', [m, ya, o], [m, ya, e], [m, yb, e], [m, yb, o]); else B.quad('glass', [o, ya, m], [e, ya, m], [e, yb, m], [o, yb, m]); };
        if (!d) { bx('brick', a, b, 0, 0.58, 0.36, 0.85, 0.42); bx('stone', a, b, 0.58, 0.66, 0.42, 0.9); for (let o = a; o < b - 0.01; o += 1) { pane(o, o + 1, 0.66, 1.95); pane(o, o + 1, 2, 3.3); } bx('iron', a, b, 1.95, 2, 0.03); for (let o = a; o <= b + 0.01; o += 2) bx('iron', o - 0.05, o + 0.05, 0.66, 3.3, 0.05); } else { for (const o of [a, b]) bx('iron', o - 0.07, o + 0.07, 0, 3.3, 0.07); if (d.w > 1) for (let o = a; o < b; o++) pane(o, o + 1, 2.75, 3.3); bx('iron', a, b, d.w > 1 ? 2.7 : up, (d.w > 1 ? 2.7 : up) + 0.08, 0.05); } bx('iron', a, b, 3.3, 3.45, 0.08); } }
      ridge(B, x0 + 0.5, z0 + 0.5, x1 - 0.5, z1 - 0.5, eave, rise, false);
      for (let k = 0; k < (x1 - x0) * (z1 - z0) * 0.5; k++) { const x = x0 + 1 + R() * (x1 - x0 - 2), z = z0 + 1 + R() * (z1 - z0 - 2), t = ty(x | 0, z | 0); if (t === T.FLOOR) put(R() < 0.7 ? 'dead' : 'stalk', x, 0, z, 0.35 + R() * 0.5); else if (t === T.TABLE) put(R() < 0.5 ? 'dead' : 'seed', x, 0.9, z, 0.5 + R() * 0.4); }
      lit.push([mx, z0 + 9, 2.7]);
    }
  }
  await nap(0.6);
  fittings(B, M, R, (x, z) => out(x, z));

  // ---------- ограда усадьбы: дикий камень, местами осевший ----------
  for (let k = 0; k < W; k += 4) for (const s of [0, 1, 2, 3]) { const h = 2.5 + soft(k * 0.09, s * 9) * 0.9, [x0, z0, x1, z1] = [[k, 0.3, k + 4, 1.9], [k, H - 1.9, k + 4, H - 0.3], [0.3, k, 1.9, k + 4], [W - 1.9, k, W - 0.3, k + 4]][s]; B.box('stone', x0, 0, z0, x1, h, z1, 0.4, 0.55 + 0.2 * hash(k, s), 'b'); cap(x0, z0, x1, z1, h, 0.26, 0.05); }

  // ---------- клетки: изгородь, заборы, штабеля ----------
  const seen = new Uint8Array(W * H), HB = new Batch(), kin = (x, z) => { const t = ty(x, z); return t === T.FENCE || t === T.WALL; };
  const bark = new Map(), pole = (r, L) => { const k = `${r.toFixed(2)}|${L}`; if (!bark.has(k)) bark.set(k, new THREE.CylinderGeometry(r, r * 1.08, L, 9, 1)); return bark.get(k); };
  for (let z = 2; z < H - 2; z++) for (let x = 2; x < W - 2; x++) {
    const i = I(x, z), t = M.type[i]; if (seen[i] || !out(x, z)) continue;
    if (t === T.HEDGE) { let e = x + 1; while (e < W - 2 && ty(e, z) === T.HEDGE && out(e, z) && e % CH) e++; for (let a = x; a < e; a++) { seen[I(a, z)] = 1; put('hedge', a + 0.5, 0, z + 0.5, 1, undefined, 0.75 + R() * 0.3); } HB.box('bark', x + 0.12, 0, z + 0.12, e - 0.12, 2.75, z + 0.88, 0.7, 0.3, 'b'); cap(x, z, e, z + 1, 2.72, 0.3, 0.05); }
    if (t === T.FENCE) {
      const hor = kin(x - 1, z) || kin(x + 1, z), P = (o, s, y) => (hor ? [x + o, y, z + 0.5 + s] : [x + 0.5 + s, y, z + o]); for (const y of [0.42, 0.92]) plank(P(0, 0.05, y + (hash(x, z) - 0.5) * 0.06), P(1, 0.05, y + (hash(x + 1, z + 1) - 0.5) * 0.06), 0.05, 0.09, 0.7);
      for (let k = 0; k < 4; k++) if (hash(x, z, k) > 0.12) { const o = 0.13 + k * 0.25, tilt = (hash(x, k, z) - 0.5) * 0.12, h = 1.1 + hash(z, x, k) * 0.22; plank(P(o, 0, -0.05), P(o + tilt, 0, h), 0.11, 0.03, 0.55 + 0.4 * hash(k, x, z)); } if ((hor ? x : z) % 3 === 0) { plank(P(0, 0.08, -0.05), P(0, 0.08, 1.38), 0.13, 0.13, 0.6); }
    }
    if (t === T.STOVE) {   // печь: побелка в саже, устье, труба до крыши
      for (let b = z; b < z + 2; b++) for (let a = x; a < x + 2; a++) seen[I(a, b)] = 1; B.box('brick', x + 0.08, 0, z + 0.08, x + 1.92, 1.15, z + 1.92, 0.42, 1.35, 'b'); B.box('brick', x + 0.02, 1.15, z + 0.02, x + 1.98, 1.27, z + 1.98, 0.42, 1.1); B.box('brick', x + 0.3, 1.27, z + 0.3, x + 1.7, 2, z + 1.7, 0.42, 1.35, 'b'); B.box('brick', x + 0.7, 2, z + 0.7, x + 1.3, 4.3, z + 1.3, 0.42, 0.95, 'tb');
      const ux = ty(x - 1, z) === T.WALL ? 1 : -1, fx = ux > 0 ? x + 1.93 : x + 0.07, q = (y0, y1, z0, z1, c, m2 = 'dark', o = 0.004) => { const Q = [[fx + ux * o, y0, z1], [fx + ux * o, y0, z0], [fx + ux * o, y1, z0], [fx + ux * o, y1, z1]]; if (ux < 0) Q.reverse(); B.quad(m2, ...Q, 0.42, c); }; q(0.42, 0.95, z + 0.62, z + 1.38, 1); q(0.1, 0.32, z + 0.75, z + 1.25, 1); B.box('iron', Math.min(fx, fx + ux * 0.3), 0.36, z + 0.55, Math.max(fx, fx + ux * 0.3), 0.41, z + 1.45, 1, 0.8);
    }
    if (t === T.LOGS) {
      const h = M.top[i]; let x1 = x + 1, z1 = z + 1; while (ty(x1, z) === T.LOGS && M.top[I(x1, z)] === h) x1++; for (let ok = true; ok;) { for (let a = x; a < x1; a++) if (ty(a, z1) !== T.LOGS) ok = false; if (ok) z1++; } for (let b = z; b < z1; b++) for (let a = x; a < x1; a++) seen[I(a, b)] = 1;
      const hor = x1 - x > z1 - z, L = hor ? x1 - x : z1 - z, r = 0.25, n = 4; for (let l = 0; l < (h > 1 ? 5 : 2); l++) for (let k = 0; k < n - (l & 1); k++) { const g = pole(r * (0.86 + 0.14 * hash(x, l, k)), L).clone().rotateZ(Math.PI / 2); g.translate((hash(k, l, z) - 0.5) * 0.4, 0, 0); if (!hor) g.rotateY(Math.PI / 2); const o = 0.26 + (l & 1) * 0.25 + k * 0.5, y = r + l * 0.42, last = l === (h > 1 ? 4 : 1); B.geo('bark', g, hor ? (x + x1) / 2 : x + o, y, hor ? z + o : (z + z1) / 2, 0.8 + 0.4 * hash(k, l, x), 2, last ? 1 : 0.35); }
    }
  }
  HB.flush(gfx.world, mats); HB.cast(gfx.sh);

  // ---------- круглое ----------
  const turn = (g, yaw) => g.rotateY(yaw);
  for (const d of M.discs) {
    if (d.in) continue; const { x, z, r } = d, s = Math.floor(x * 17 + z * 31), yaw = d.yaw || 0;
    if (d.kind === 'rock') B.geo('stone', boulder(r, d.top, s, r > 1.5 ? 3 : 2), x, 0, z, 0.9, 1, 1.2);
    if (d.kind === 'fire') { for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; B.geo('stone', boulder(0.17 + 0.07 * hash(k, s), 0.2, s + k, 1), x + Math.cos(a) * 0.72, 0, z + Math.sin(a) * 0.72, 0.5); } for (let k = 0; k < 6; k++) { const a = k * 1.047 + hash(k, s); B.beam('bark', [x + Math.cos(a) * 0.55, 0.05, z + Math.sin(a) * 0.55], [x - Math.cos(a) * 0.08, 0.5, z - Math.sin(a) * 0.08], 0.12, 0.12, 0.22); }
      for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.6, g = pole(0.22, 2).clone().rotateZ(Math.PI / 2).rotateY(-a - 1.571); B.geo('bark', g, x + Math.cos(a) * 4.6, 0.2, z + Math.sin(a) * 4.6, 0.9, 2, 0.8); } }
    if (d.kind === 'well') { for (let k = 0; k < 4; k++) for (const q of [-1, 1]) { plank([x - 1.15, 0.13 + k * 0.25, z + q * 0.95], [x + 1.15, 0.13 + k * 0.25, z + q * 0.95], 0.22, 0.24, 0.6 + 0.2 * hash(k, q)); plank([x + q * 0.95, 0.13 + k * 0.25, z - 1.15], [x + q * 0.95, 0.13 + k * 0.25, z + 1.15], 0.22, 0.24, 0.6 + 0.2 * hash(q, k)); } B.quad('dark', [x - 0.85, 0.5, z + 0.85], [x + 0.85, 0.5, z + 0.85], [x + 0.85, 0.5, z - 0.85], [x - 0.85, 0.5, z - 0.85]); for (const q of [-1, 1]) plank([x + q * 0.95, 0.9, z], [x + q * 0.95, 2.5, z], 0.14, 0.14, 0.7); B.beam('bark', [x - 1.1, 1.75, z], [x + 1.25, 1.75, z], 0.2, 0.2, 0.8); roof(x - 1.1, z - 0.8, x + 1.1, z + 0.8, 2.35, 0.7, 0, false); }
    if (d.kind === 'tower') { B.geo('brick', new THREE.CylinderGeometry(r * 0.96, r, 6.6, 26, 3), x, 3.3, z, 0.85, 4); B.geo('wood', new THREE.CylinderGeometry(2.1, 1.95, 3, 22, 1), x, 8.1, z, 0.7, 4); for (const y of [6.9, 8, 9.2]) B.geo('iron', new THREE.TorusGeometry(2.08, 0.05, 6, 26).rotateX(Math.PI / 2), x, y, z); B.geo('wood', new THREE.ConeGeometry(2.5, 1.3, 22), x, 10.2, z, 0.8, 3, 1.4); }
    if (d.kind === 'tank') { B.geo('iron', new THREE.CylinderGeometry(r * 0.97, r * 0.97, 4.4, 34), x, 2.2, z, 0.75, 4); B.geo('iron', new THREE.SphereGeometry(r * 0.97, 30, 8, 0, 7, 0, 1.571).scale(1, 0.3, 1), x, 4.4, z, 0.8, 3); for (const y of [0.4, 1.6, 2.9, 4.1]) B.geo('iron', new THREE.TorusGeometry(r * 0.985, 0.06, 6, 36).rotateX(Math.PI / 2), x, y, z, 0.6); }
    if (d.kind === 'boat') { B.geo('wood', turn(new THREE.SphereGeometry(1, 18, 7, 0, 6.2832, 0, 1.571).scale(1.75, 0.72, 0.72), yaw), x, 0, z, 0.75, 3, 1.1); plank([x - Math.cos(yaw) * 0.75, 0.7, z + Math.sin(yaw) * 0.75], [x + Math.cos(yaw) * 0.75, 0.7, z - Math.sin(yaw) * 0.75], 0.07, 0.09, 0.6); }
    if (d.kind === 'grave') {
      const c = Math.cos(yaw), q = Math.sin(yaw), t = (hash(s, 1) - 0.5) * 0.24, P = (a, y, b = 0) => [x + c * a + q * b + t * y, y, z - q * a + c * b + t * y * 0.5]; B.geo('drift', turn(new THREE.SphereGeometry(1, 12, 5, 0, 6.2832, 0, 1.571).scale(0.55, 0.26, 1.1), yaw), x + q * 1.05, -0.02, z + c * 1.05, 1, 1, 1.6);
      if (hash(s, 2) < 0.72) { plank(P(0, -0.1), P(0, 1.5), 0.13, 0.09, 0.6); plank(P(-0.45, 1.12), P(0.45, 1.12), 0.09, 0.12, 0.65); if (hash(s, 4) < 0.5) { plank(P(-0.5, 1.2), P(0, 1.62), 0.16, 0.03, 0.5); plank(P(0.5, 1.2), P(0, 1.62), 0.16, 0.03, 0.5); } } else { B.geo('stone', turn(new THREE.BoxGeometry(0.78, 1, 0.16), yaw), x, 0.45, z, 0.7, 0.6, 1); B.geo('stone', turn(new THREE.CylinderGeometry(0.39, 0.39, 0.16, 16, 1, false, 1.571, 3.1416).rotateX(Math.PI / 2), yaw), x, 0.95, z, 0.7, 0.6, 1); }
    }
    if (d.kind === 'scare') scare(B, plank, x, z, yaw, s, put);
    if (d.kind === 'hay') { const g = new THREE.LatheGeometry([[1.55, 0], [1.72, 0.5], [1.66, 1.1], [1.3, 1.75], [0.7, 2.2], [0.02, 2.36]].map((p) => new THREE.Vector2(...p)), 28), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)), w = 1 + 0.07 * Math.sin(a * 3 + s) + 0.05 * Math.sin(a * 7 + p.getY(k) * 3); p.setX(k, p.getX(k) * w); p.setZ(k, p.getZ(k) * w); } g.computeVertexNormals(); B.geo('straw', g, x, 0, z, 0.9, 5, 1.25); plank([x, 2, z], [x + 0.1, 3, z], 0.08, 0.08, 0.6); for (let k = 0; k < 14; k++) { const a = R() * 6.283; put('stalk', x + Math.cos(a) * 1.62, 0, z + Math.sin(a) * 1.62, 0.3 + R() * 0.2, undefined, 0.9); } }
  }
  // верёвка с задубевшим бельём и брошенные санки
  for (const p of M.props) {
    const c = Math.cos(p.yaw), q = Math.sin(p.yaw), P = (a, y, b = 0) => [p.x + c * a + q * b, y, p.z - q * a + c * b];
    if (p.kind === 'line') { for (const e of [-3, 3]) plank(P(e, -0.1), P(e * 1.03, 2.35), 0.1, 0.1, 0.6); B.beam('iron', P(-3.05, 2.25), P(3.05, 2.25), 0.012); for (let k = 0; k < 4; k++) { const a = -2.5 + k * 1.25 + R() * 0.2, w = 0.75 + R() * 0.35, h = 0.8 + R() * 0.7, t = (R() - 0.5) * 0.5; for (const f of [0, 1]) { const Q = [P(a, 2.24 - h, t), P(a + w, 2.24 - h, t * 0.6), P(a + w, 2.24, 0), P(a, 2.24, 0)]; if (f) Q.reverse(); B.quad('cloth', ...Q, 0.5, 0.9); } } }
    else { for (const e of [-0.28, 0.28]) { plank(P(-0.6, 0.06, e), P(0.55, 0.06, e), 0.05, 0.06, 0.7); plank(P(0.55, 0.06, e), P(0.8, 0.3, e), 0.05, 0.05, 0.7); for (const a of [-0.45, 0.3]) plank(P(a, 0.06, e), P(a, 0.3, e), 0.045, 0.045, 0.7); } for (let k = 0; k < 4; k++) plank(P(-0.65, 0.32, -0.24 + k * 0.16), P(0.6, 0.32, -0.24 + k * 0.16), 0.13, 0.025, 0.75); }
  }

  // ---------- ели: ствол в общей куче, лапы инстансами, для луны редкие звёзды вместо хвои ----------
  const shade = new Map(), star = (x, z, y, r, a0) => { const k = `${(x / CH) | 0}|${(z / CH) | 0}`; let q = shade.get(k); if (!q) shade.set(k, (q = [])); for (let i = 0; i < 6; i++) { const a = a0 + i * 1.0472; q.push(x, y + r * 0.22, z, x + Math.cos(a) * r, y, z + Math.sin(a) * r, x + Math.cos(a + 0.62) * r * 0.42, y + 0.1, z + Math.sin(a + 0.62) * r * 0.42); } };
  const fir = (x, z, h, bareTree) => {
    const r = 0.13 + h * 0.013, s = h / 10, g = new THREE.CylinderGeometry(r * 0.25, r * 1.25, h * 0.94, 7, 1, true); B.geo('bark', g, x, h * 0.47 - 0.1, z, 0.5, 1.6, 0);
    const n = bareTree ? 15 : 5; for (let k = 0; k < n; k++) { const a = hash(k, x, z) * 6.283, y = bareTree ? Math.max(2, h * (0.14 + 0.055 * k)) : 2.05 + k * 0.3 * s, L = (bareTree ? 1.9 * (1 - k / n) + 0.35 : 0.8 + 0.7 * hash(x, k)) * s; B.beam('bark', [x, y, z], [x + Math.cos(a) * L, y - 0.18 * L + (bareTree ? 0.1 : 0), z + Math.sin(a) * L], 0.045 * s + 0.012, 0.045 * s + 0.012, 0.4); }
    if (bareTree) return; put('fir', x, 0, z, s, hash(x, z) * 6.283, 0.72 + 0.4 * hash(z, x)); for (let k = 0; k < 5; k++) { const t = k / 4; star(x, z, (2 + t * 7.2) * s, (2.5 * (1 - t) ** 0.8 + 0.3) * s, k * 0.7 + x); }
  };
  for (const [x, z, h, k] of M.firs) fir(x, z, h, k);
  for (let k = 0; k < 330; k++) { const a = R() * (W + 30) - 15, b = 4 + R() * 24, [x, z] = [[a, -b], [a, H + b], [-b, a], [W + b, a]][k & 3]; fir(x, z, 10 + R() * 8, R() < 0.12); }
  for (const q of shade.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.computeBoundingSphere(); gfx.sh.add(g, false); }
  await nap(0.75);

  // ---------- сухая трава, камыш, мелкий сор из-под снега ----------
  for (let z = 2; z < H - 2; z++) for (let x = 2; x < W - 2; x++) { const i = I(x, z); if (M.grass[i] && out(x, z)) { const wet = M.ice(ICE.x + (x - ICE.x) * 0.72, ICE.z + (z - ICE.z) * 0.72); for (let k = 0; k < 4; k++) put(wet && k ? 'reed' : 'stalk', x + R(), -0.05, z + R(), wet ? 0.74 + R() * 0.4 : 0.95 + R() * 0.5, undefined, 0.8 + R() * 0.5); } else if (M.type[i] === T.FLOOR && M.region[i] === Z.YARD && R() < 0.045 && trod[z * (W + 1) + x] < 0.3) put(R() < 0.75 ? 'stalk' : 'dead', x + R(), -0.08, z + R(), 0.3 + R() * 0.5, undefined, 0.8 + R() * 0.4); }
  B.flush(gfx.world, mats); B.cast(gfx.sh); plant(gfx, gfx.world, bins, stock(gfx, tex, atlas), R); await nap(0.9);

  // ---------- керосинки, забытые в домах ----------
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 10, 8).scale(1, 1.35, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), lit.length), cage = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.13, 0.3, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0x151310, roughness: 0.7, metalness: 0.7, side: THREE.DoubleSide, wireframe: true }), lit.length), m4 = new THREE.Matrix4(), col = new THREE.Color();
  lit.forEach(([x, z, y], i) => { lf.add(x, z, 9, 1.25, 0.6, 0.2); m4.makeTranslation(x, y, z); bulb.setMatrixAt(i, m4); cage.setMatrixAt(i, m4); bulb.setColorAt(i, col.setRGB(6, 2.6, 0.8)); }); bulb.userData.mine = cage.userData.mine = true; bulb.frustumCulled = cage.frustumCulled = false; gfx.world.add(bulb, cage);
  return wv;
}

// Пугало: жердь, перекладина, рваная шинель, мешок вместо головы
function scare(B, plank, x, z, yaw, s, put) {
  const c = Math.cos(yaw), q = Math.sin(yaw), t = (hash(s, 5) - 0.5) * 0.2, P = (a, y, b = 0) => [x + c * a + q * b + t * y, y, z - q * a + c * b], arm = 0.75 + hash(s, 6) * 0.15, dr = (hash(s, 7) - 0.5) * 0.5;
  plank(P(0, -0.1), P(0, 2), 0.08, 0.08, 0.6); plank(P(-arm, 1.5 + dr * 0.3), P(arm, 1.5 - dr * 0.3), 0.06, 0.06, 0.6);
  for (const b of [-0.13, 0.13]) for (let k = 0; k < 5; k++) { const a0 = -0.36 + k * 0.144, a1 = a0 + 0.144, h = 0.5 + 0.35 * hash(s, k, b), f = b > 0, w = 1.25, Q = [P(a0 * w, h, b * 1.6), P(a1 * w, h + 0.1 * (hash(k, s) - 0.5), b * 1.6), P(a1, 1.58, b * 0.6), P(a0, 1.58, b * 0.6)]; for (const e of [f, !f]) B.quad('cloth', ...(e ? Q : [Q[1], Q[0], Q[3], Q[2]]), 0.6, 0.34); }
  for (const e of [-1, 1]) for (const b of [-0.09, 0.09]) for (const f of [1, 0]) { const Q = [P(e * 0.34, 1.2, b), P(e * (arm - 0.05), 1.16 - e * dr * 0.3, b * 0.7), P(e * (arm - 0.05), 1.56 - e * dr * 0.3, b * 0.4), P(e * 0.3, 1.58, b * 0.5)]; if (f) Q.reverse(); B.quad('cloth', ...Q, 0.6, 0.3); }
  B.geo('cloth', new THREE.SphereGeometry(0.17, 12, 9).scale(1, 1.25, 1).translate(0, 0, 0), ...P(0.02, 1.86), 0.62, 1); B.geo('bark', new THREE.ConeGeometry(0.17, 0.26, 12), ...P(0, 2.12), 0.5, 1, 0.8); B.geo('bark', new THREE.CylinderGeometry(0.33, 0.35, 0.03, 16), ...P(0, 2), 0.5, 1, 0.8);
  for (const e of [-1, 1]) put('dead', ...P(e * arm, 1.42), 0.5, undefined, 1.3);
}

// Костёр: языки огня собраны из бегущего шума, рядом с погасшим остаётся только дым
export function fireViews(scene, M) {
  const g = new THREE.PlaneGeometry(1.5, 2, 1, 1).translate(0, 0.95, 0), life = [];
  return M.camps.map((c, i) => {
    const k = { value: 1 }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uPf: { value: puffTexture() }, uTime: U.uTime, uK: k, uS: { value: i * 0.37 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; vec3 o=modelMatrix[3].xyz, d=normalize(vec3(cameraPosition.x-o.x,0.,cameraPosition.z-o.z)); vec3 p=o+vec3(d.z,0.,-d.x)*position.x+vec3(0.,position.y,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: 'uniform sampler2D uPf; uniform float uTime,uK,uS; varying vec2 v; void main(){ vec2 p=vec2((v.x-.5)*2.,v.y); float n=texture2D(uPf,vec2(p.x*.16+uS,p.y*.3-uTime*.62)).r*.65+texture2D(uPf,vec2(p.x*.42-uS,p.y*.62-uTime*1.15)).r*.35; float w=mix(.62,.06,pow(p.y,.8)), e=abs(p.x+(n-.5)*.9*p.y)/w, f=smoothstep(1.,.15,e+(1.-n)*1.15*p.y*1.5-.12)*smoothstep(1.,.55,p.y)*smoothstep(0.,.06,p.y); f*=uK; if(f<.004) discard; vec3 c=mix(vec3(2.6,.42,.05),vec3(7.,3.4,.95),smoothstep(.35,.95,f*(1.15-p.y))); gl_FragColor=vec4(c*f,1.); }' }));
    m.position.set(c.x, 0.08, c.z); m.renderOrder = 6; m.userData.mine = true; scene.add(m); life.push(k); let v = 1;
    return { c, level: () => v, near: (on) => { m.visible = on && v > 0.02; }, update(lit, dt, t) { v += ((lit ? 0.86 + 0.14 * Math.sin(t * 11.3 + i) * Math.sin(t * 6.1 + i * 2) : 0) - v) * (1 - Math.exp(-dt * (lit ? 14 : 1.4))); k.value = v; } };
  });
}
