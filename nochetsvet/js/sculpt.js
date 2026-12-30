// Лепка: форма задаётся полем расстояний, сетка снимается методом surface nets.
import * as THREE from '../vendor/three.min.js';

export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const cap = (x, y, z, a, b, r0, r1) => {   // капсула с разными радиусами
  const px = x - a[0], py = y - a[1], pz = z - a[2], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  let t = (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (r0 + (r1 - r0) * t);
};
export const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.hypot(a, b, d); return (k - 1) * Math.min(r[0], r[1], r[2]) * (k < 1 ? 1 : 0.9); };

const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function n3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
}

// Сама сетка: точки и треугольники на поверхности f = 0
export function net(f, lo, hi, cell) {
  const nx = Math.ceil((hi[0] - lo[0]) / cell) + 1, ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1;
  const v = new Float32Array(nx * ny * nz), id = (i, j, k) => (k * ny + j) * nx + i;
  // грубый проход: далёкие от поверхности блоки не считаем подробно
  const S = 4, far = cell * S * 1.9;
  for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
    const c = f(lo[0] + (i + 1.5) * cell, lo[1] + (j + 1.5) * cell, lo[2] + (k + 1.5) * cell), skip = Math.abs(c) > far;
    for (let kk = k; kk < Math.min(nz, k + S); kk++) for (let jj = j; jj < Math.min(ny, j + S); jj++) for (let ii = i; ii < Math.min(nx, i + S); ii++) v[id(ii, jj, kk)] = skip ? c : f(lo[0] + ii * cell, lo[1] + jj * cell, lo[2] + kk * cell);
  }
  const vi = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; const c = [];
    for (let q = 0; q < 8; q++) { const d = v[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; c.push(d); if (d < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) {
      if (((m >> a) & 1) === ((m >> b) & 1)) continue;
      const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++;
    }
    vi[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / n) * cell, lo[1] + (j + y / n) * cell, lo[2] + (k + z / n) * cell);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = v[id(i, j, k)] < 0;
    if (a !== v[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], !a);
    if (a !== v[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], !a);
    if (a !== v[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], !a);
  }
  return { P, I };
}
// f(x,y,z) -> расстояние; paint(x,y,z,n) -> {цвет, данные}; возвращает geometry
export const sculpt = (...a) => keep(() => carve(...a));
function carve(f, lo, hi, cell, paint) {
  const { P, I } = net(f, lo, hi, cell);
  const N = [], C = [], D = [], UV = [], e = cell * 0.5;
  for (let q = 0; q < P.length; q += 3) {
    const x = P[q], y = P[q + 1], z = P[q + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    N.push(a, b, c); const s = paint(x, y, z, a, b, c); let ao = 0; for (const [h, w] of [[0.022, 0.5], [0.055, 0.32], [0.12, 0.18]]) ao += w * Math.max(0, Math.min(1, f(x + a * h, y + b * h, z + c * h) / h)); ao = 0.12 + 0.88 * ao ** 1.3; C.push(s[0] * ao, s[1] * ao, s[2] * ao); D.push(s[3] ?? 0.6, s[4] ?? 0, s[5] ?? 0);
    UV.push((Math.abs(a) > Math.abs(c) ? z : x) * 1.6, y * 1.6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  return easy(g, cell);
}

// Облегчённые сетки. Вершины остаются на месте, меняется только список треугольников: соседние вершины одной стороны
// стягиваются к одной. Поэтому переход между наборами графики стоит миллисекунды и не требует второй модели.
const ALL = []; let level = 0;
// Стая одинаковых чудовищ. Первое лепится целиком, и форма запоминает всё тяжёлое, что построил его конструктор: сетки, картинки, списки.
// Остальные проходят тот же конструктор, но берут готовое по порядку. Вершины на видеокарте общие, а сетка у них на ступень проще (lite)
const TAPE = {}; let tape = null, at = 0, thin = false;
export function mould(key, make, lite = false) { tape = TAPE[key] ||= { full: [], lite: [] }; at = 0; thin = lite; try { return make(); } finally { tape = null; } }
export function keep(make) {
  if (!tape) return make(); const T = tape, i = at++;
  if (thin && i < T.full.length) return (T.lite[i] ??= T.full[i]?.isBufferGeometry ? twin(T.full[i]) : T.full[i]);
  if (i >= T.full.length) { tape = null; T.full[i] = make(); tape = T; } return T.full[i];
}
function twin(g) {
  const t = g.isInstancedBufferGeometry ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(), o = ALL.find((q) => q.g === g); for (const k in g.attributes) t.setAttribute(k, g.attributes[k]);
  t.setIndex(g.index); if (g.isInstancedBufferGeometry) t.instanceCount = g.instanceCount; t.userData.full = g; if (o) { const q = { g: t, ix: o.ix, make: o.make, up: 1 }; ALL.push(q); apply(q); } return t;
}
export const NEAR = { m: 13 };   // ближе этого человек рисуется подробной сеткой; задаёт набор графики
const FOLD = [0, 1.75, 2.7, 4.19];
export function easy(g, cell) { ALL.push({ g, ix: [g.index], make: (n) => fold(g, cell * FOLD[n]) }); return g; }
// сетка «ряды на кольца» (щупальца, лапы): прореживается по рядам, форму ей даёт видеокарта
export function easyGrid(g, tubes) {
  ALL.push({ g, ix: [g.index], make: (n) => {
    const I = []; for (const [b, seg, rad] of n > 2 && tubes.length > 100 ? tubes.filter((_, i) => i % 2) : tubes) {   // волосы дальних чудовищ вдвое реже
      const s = Math.max(4, Math.round(seg / [0, 1.6, 2.2, 3.1][n])), r = Math.min(rad, Math.max(3, Math.round(rad / [0, 1.35, 1.9, 2.3][n]))), at = (i, j) => b + Math.round(i * seg / s) * (rad + 1) + Math.round(j * rad / r);
      for (let i = 0; i < s; i++) for (let j = 0; j < r; j++) { const q = at(i, j), w = at(i + 1, j), e = at(i, j + 1), z = at(i + 1, j + 1); I.push(q, w, e, e, w, z); }
    } return I;
  } }); return g;
}
// своя сетка, которая сама знает, как себя проредить
export function lods(g, make, own) { ALL.push({ g, ix: [g.index], make, own }); return g; }
function apply(o) { const n = level + (o.own ? mine : o.up || 0); if (!o.ix[n]) { const I = o.make(n); o.ix[n] = new (o.g.attributes.position.count > 65535 ? THREE.Uint32BufferAttribute : THREE.Uint16BufferAttribute)(I, 1); } o.g.setIndex(o.ix[n]); }
// вызывается и после постройки новых фигур: сами они рождаются подробными
// own - насколько проще своё тело и перчатки: на них смотрят в упор, но складки там держит рельеф, а не сетка
let mine = 0; export function detail(n = level, own = mine) { level = n; mine = own; for (const o of ALL) apply(o); }
export function fold(g, c, src = ALL.find((o) => o.g === g).ix[0].array) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, tag = g.userData.tag, n = P.length / 3, cl = new Map(), key = new Array(n), best = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], d = N[i * 3 + 2], A = Math.abs(a), B = Math.abs(b), D = Math.abs(d), side = A > B && A > D ? (a > 0 ? 0 : 1) : B > D ? (b > 0 ? 2 : 3) : d > 0 ? 4 : 5;
    const k = key[i] = (((Math.floor(x / c) + 512) * 1024 + Math.floor(y / c) + 512) * 1024 + Math.floor(z / c) + 512) * 6 + side + (tag ? tag[i] * 6442450944 : 0); let q = cl.get(k); if (!q) cl.set(k, q = [0, 0, 0, 0, -1, 1e9]); q[0] += x; q[1] += y; q[2] += z; q[3]++;
  }
  for (let i = 0; i < n; i++) { const q = cl.get(key[i]), e = (P[i * 3] - q[0] / q[3]) ** 2 + (P[i * 3 + 1] - q[1] / q[3]) ** 2 + (P[i * 3 + 2] - q[2] / q[3]) ** 2; if (e < q[5]) { q[5] = e; q[4] = i; } }
  for (let i = 0; i < n; i++) best[i] = cl.get(key[i])[4];
  const I = []; for (let i = 0; i < src.length; i += 3) { const a = best[src[i]], b = best[src[i + 1]], d = best[src[i + 2]]; if (a !== b && b !== d && d !== a) I.push(a, b, d); }
  return I;
}
