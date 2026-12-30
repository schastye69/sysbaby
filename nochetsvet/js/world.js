// Геометрия оранжереи. Всё неподвижное слито по материалам и участкам 20x20 м, листва - инстансы.
import * as THREE from '../vendor/three.min.js';
import { W, H, T, R as ROOM, DOME, POND, rng } from './map.js';
import { surf, leafMaterial, worldMaterial, glassMaterial, U, MOON_DIR } from './gfx.js';
import { LEAF, leafUV } from './textures.js';
import { forest, FIR, puffTexture } from './scenery.js';
import { decay, makeMarks } from './decay.js';

const THIN = new Set(['grass', 'reed', 'stalk', 'fern', 'broad', 'vine', 'dead', 'ivy', 'seed']);
const CH = 20, CAST = new Set(['brick', 'wood', 'stone', 'bark', 'iron', 'cloth', 'root', 'straw']);
// Сетка, которую three рисует списком участков [начало в байтах, число вершин]. Годится только для своих шейдеров: встроенным three нужны матрицы участков.
// Один материал не должен служить и таким сеткам, и обычным: переключение между ними дорого
const ranged = (m, s, n) => Object.assign(m, { isBatchedMesh: true, _multiDrawStarts: Int32Array.from(s), _multiDrawCounts: Int32Array.from(n), _multiDrawCount: n.length, _multiDrawInstances: null, _colorsTexture: null, _matricesTexture: null, _indirectTexture: null });
export class Batch {
  constructor(ch = CH) { this.m = new Map(); this.ch = ch; }
  get(mat, x, z) { const k = `${mat}|${(x / this.ch) | 0}|${(z / this.ch) | 0}`; let b = this.m.get(k); if (!b) this.m.set(k, (b = { mat, p: [], n: [], u: [], c: [], i: [] })); return b; }
  // четырёхугольник с текстурой в метрах
  quad(mat, a, b, c, d, s = 0.5, col = 1, uvs) {
    const B = this.get(mat, a[0], a[2]), e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
    const i = B.p.length / 3, ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
    [a, b, c, d].forEach((q, k) => {
      B.p.push(...q); B.n.push(...n); B.c.push(col, this.snow ? this.snow(q) : 0, 0);
      if (uvs) B.u.push(...uvs[k]); else if (ay > ax && ay > az) B.u.push(q[0] * s, q[2] * s); else if (ax > az) B.u.push(q[2] * s, q[1] * s); else B.u.push(q[0] * s, q[1] * s);
    });
    B.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  box(mat, x0, y0, z0, x1, y1, z1, s = 0.5, col = 1, skip = '') {
    if (!skip.includes('t')) this.quad(mat, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], s, col);
    if (!skip.includes('b')) this.quad(mat, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], s, col);
    this.quad(mat, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], s, col); this.quad(mat, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], s, col);
    this.quad(mat, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], s, col); this.quad(mat, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], s, col);
  }
  // балка между двумя точками
  beam(mat, a, b, w, h = w, col = 1) {
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), up = Math.abs(D.y) > D.length() * 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const s = new THREE.Vector3().crossVectors(D, up).normalize().multiplyScalar(w / 2), t = new THREE.Vector3().crossVectors(s, D).normalize().multiplyScalar(h / 2);
    const P = (e, i, j) => { const v = A.clone().addScaledVector(D, e).addScaledVector(s, i).addScaledVector(t, j); return [v.x, v.y, v.z]; };
    for (const [i, j, k, l] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) this.quad(mat, P(0, k, l), P(0, i, j), P(1, i, j), P(1, k, l), 0.7, col);
  }
  geo(mat, g, x, y, z, col = 1, uvs = 1, sn = 0) {   // влить готовую геометрию; sn - сколько снега лежит на верхних гранях
    const B = this.get(mat, x, z), i0 = B.p.length / 3, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color;
    for (let i = 0; i < p.count; i++) { B.p.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); B.n.push(n.getX(i), n.getY(i), n.getZ(i)); B.u.push(u.getX(i) * uvs, u.getY(i) * uvs); const q = c ? c.getX(i) * col : col; B.c.push(q, sn ? Math.max(0, Math.min(1, (n.getY(i) - 0.25) * 1.7)) * sn : 0, 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) B.i.push(g.index.getX(i) + i0); else for (let i = 0; i < p.count; i++) B.i.push(i + i0);
  }
  // Для теней: все плотные куски участка одной геометрией из одних координат. Кровля отдельно, фонарику она не нужна
  cast(sh) {
    const g = new Map(); for (const [k, b] of this.m) { if (!CAST.has(b.mat)) continue; const c = k.slice(k.indexOf('|')); for (let i = 0; i < b.i.length; i += 3) { const y = Math.min(b.p[b.i[i] * 3 + 1], b.p[b.i[i + 1] * 3 + 1], b.p[b.i[i + 2] * 3 + 1]), key = c + (y > 4.2 ? 'r' : 'w'); let q = g.get(key); if (!q) g.set(key, (q = [])); for (let j = 0; j < 3; j++) { const v = b.i[i + j] * 3; q.push(b.p[v], b.p[v + 1], b.p[v + 2]); } } }
    for (const [k, q] of g) { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); o.computeBoundingSphere(); sh.add(o, k.endsWith('w')); }
  }
  // Всё одного материала - одна сетка и одна команда видеокарте: сама карта разрезана на участки (parts), и cull() каждый кадр называет ей только видимые, ближние раньше.
  // three умеет такой вызов для BatchedMesh; матрицы участкам не нужны, поэтому хватает обычной сетки с теми же полями
  whole(scene, mats) {
    const by = new Map(), rest = []; for (const b of this.m.values()) { if (!b.i.length) continue; if (!mats[b.mat].isShaderMaterial) { rest.push(b); continue; } const L = by.get(b.mat); if (L) L.push(b); else by.set(b.mat, [b]); }
    this.flush(scene, mats, rest);   // стёкла и прочее со встроенными шейдерами
    for (const [mat, L] of by) {
      let nv = 0, ni = 0; for (const b of L) { nv += b.p.length / 3; ni += b.i.length; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), UV = new Float32Array(nv * 2), C = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), parts = [], by4 = I.BYTES_PER_ELEMENT; let v = 0, k = 0;
      for (const b of L) { P.set(b.p, v * 3); N.set(b.n, v * 3); UV.set(b.u, v * 2); C.set(b.c, v * 3); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < b.p.length; i++) { const a = i % 3; if (b.p[i] < lo[a]) lo[a] = b.p[i]; if (b.p[i] > hi[a]) hi[a] = b.p[i]; } for (let i = 0; i < b.i.length; i++) I[k + i] = b.i[i] + v; parts.push({ s: k * by4, n: b.i.length, box: new THREE.Box3(new THREE.Vector3(...lo), new THREE.Vector3(...hi)), x: (lo[0] + hi[0]) / 2, z: (lo[2] + hi[2]) / 2, r: Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) / 2, d: 0 }); v += b.p.length / 3; k += b.i.length; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
      const m = new THREE.Mesh(g, mats[mat]); m.matrixAutoUpdate = m.frustumCulled = false; m.userData.cull = mat === 'mark' ? 'mark' : 'wall'; m.userData.parts = parts; if (mat === 'glass') m.renderOrder = 5; if (mat === 'mark') m.renderOrder = 1;
      scene.add(ranged(m, parts.map((q) => q.s), parts.map((q) => q.n)));
    }
  }
  flush(scene, mats, L = this.m.values()) {
    for (const b of L) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i);
      const m = new THREE.Mesh(g, mats[b.mat]); m.matrixAutoUpdate = false; m.userData.cull = b.mat === 'mark' ? 'mark' : 'wall'; if (b.mat === 'glass') m.renderOrder = 5; if (b.mat === 'mark') m.renderOrder = 1; scene.add(m);
    }
  }
}

// Валун: сфера, продавленная шумом
export function boulder(r, h, seed, fine = 5) {
  const g = new THREE.IcosahedronGeometry(1, fine), p = g.attributes.position, R = rng(seed), k = Array.from({ length: 9 }, () => [R() * 6 - 3, R() * 6 - 3, R() * 6 - 3, R() * 6]);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let d = 1; k.forEach((q, j) => (d += Math.sin(x * q[0] * (1 + j * 0.5) + y * q[1] * (1 + j * 0.4) + z * q[2] * (1 + j * 0.5) + q[3]) * 0.075 / (1 + j * 0.45)));
    const top = Math.max(-0.4, y * d) ; const fl = top > 0.72 ? 0.72 + (top - 0.72) * 0.25 : top;
    p.setXYZ(i, x * d * r * 1.06, fl / 0.78 * h, z * d * r * 1.06);
  }
  const u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 0.4 + p.getY(i) * 0.25, p.getZ(i) * 0.4 + p.getY(i) * 0.25);
  g.computeVertexNormals(); return g;
}
// Ствол: труба по кривой с наплывами
export function trunk(pts, r0, r1, seg = 24, rad = 12, lump = 0.12, seed = 1, twist = 0) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), P = [], N = [], UV = [], I = [], R = rng(seed), ph = R() * 9, L = c.getLength();
  const fr = c.computeFrenetFrames(seg, false);
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, o = c.getPointAt(t), r = r0 + (r1 - r0) * t;
    for (let j = 0; j <= rad; j++) {
      const a = j / rad * Math.PI * 2 + t * twist, k = 1 + lump * (Math.sin(a * 3 + ph + t * 5) * 0.6 + Math.sin(a * 5 + ph * 2 - t * 9) * 0.4), v = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
      P.push(o.x + v.x * r * k, o.y + v.y * r * k, o.z + v.z * r * k); N.push(v.x, v.y, v.z); UV.push(j / rad * Math.max(1, Math.round(r0 * 3)), t * L * 0.35);
      if (i < seg && j < rad) { const q = i * (rad + 1) + j; I.push(q, q + 1, q + rad + 1, q + 1, q + rad + 2, q + rad + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// ---- листва: карточки из атласа, изогнутые по дуге
export class Cards {
  constructor() { this.p = []; this.n = []; this.u = []; this.b = []; this.i = []; }
  add(cell, w, len, yaw, tilt, curl, seg = 3, ox = 0, oy = 0, oz = 0, bend = 1, roll = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), base = this.p.length / 3; let y = oy, d = 0, a = tilt;
    for (let s = 0; s <= seg; s++) {
      const t = s / seg, nx = Math.cos(a), ny = Math.sin(a);
      for (const e of [-1, 1]) {
        const cup = 0.0; this.p.push(ox + sy * d + cy * w / 2 * e * Math.cos(roll), y + cup + w / 2 * e * Math.sin(roll), oz + cy * d - sy * w / 2 * e * Math.cos(roll));
        this.n.push(-sy * ny * 0.6, Math.max(0.35, nx), -cy * ny * 0.6); this.u.push(...leafUV(cell, (e + 1) / 2, t)); this.b.push(bend * t * t + (bend > 1 ? 0.2 : 0));
      }
      if (s < seg) { const q = base + s * 2; this.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      y += Math.cos(a) * len / seg; d += Math.sin(a) * len / seg; a += curl / seg;
    }
    return this;
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('aBend', new THREE.Float32BufferAttribute(this.b, 1)); g.setIndex(this.i); return g; }
}

// Двускатная кровля: solid - доски, иначе железо и стекло
export function ridge(B, x0, z0, x1, z1, eave, rise, solid) {
    const alongX = x1 - x0 >= z1 - z0, a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, b0 = alongX ? z0 : x0, b1 = alongX ? z1 : x1, m = (b0 + b1) / 2, P = (a, b, y) => (alongX ? [a, y, b] : [b, y, a]);
    const n = Math.max(1, Math.round((a1 - a0) / 4)), mat = solid ? 'wood' : 'iron';
    for (let k = 0; k <= n; k++) {
      const a = a0 + (a1 - a0) * k / n; for (const [e] of [[b0], [b1]]) B.beam(mat, P(a, e, eave), P(a, m, eave + rise), solid ? 0.24 : 0.12, solid ? 0.3 : 0.2);
      B.beam(mat, P(a, b0, eave), P(a, b1, eave), solid ? 0.26 : 0.07, solid ? 0.3 : 0.09); B.beam(mat, P(a, m, eave), P(a, m, eave + rise), solid ? 0.2 : 0.06);
    }
    const s = solid ? 1 : 4;
    for (const e of [b0, b1]) {
      for (let k = 1; k < s; k++) { const t = k / s, b = e + (m - e) * t, y = eave + rise * t; B.beam('iron', P(a0, b, y), P(a1, b, y), 0.07); }
      for (let k = 0; k < n; k++) for (let j = 0; j < s; j++) {
        const a = a0 + (a1 - a0) * k / n, c = a0 + (a1 - a0) * (k + 1) / n, t0 = j / s, t1 = (j + 1) / s, q0 = e + (m - e) * t0, q1 = e + (m - e) * t1, y0 = eave + rise * t0, y1 = eave + rise * t1;
        if ((k * 31 + j * 17 + (a0 | 0) * 7 + (e | 0)) % (solid ? 9 : 14) === 3) continue;      // дыры в кровле
        if (solid) { B.quad('wood', P(a, q0, y0), P(c, q0, y0), P(c, q1, y1), P(a, q1, y1), 0.3, 0.7); B.quad('wood', P(c, q0, y0), P(a, q0, y0), P(a, q1, y1), P(c, q1, y1), 0.3, 0.7); }
        else B.quad('glass', P(a, q0, y0), P(c, q0, y0), P(c, q1, y1), P(a, q1, y1));
      }
    }
    B.beam(mat, P(a0, m, eave + rise), P(a1, m, eave + rise), solid ? 0.3 : 0.2);
}
// Грядки, столы, ящики, ступени, полки. own - какие клетки рисовать
export function fittings(B, M, R, own = () => true) {
  const { W, H } = M, I = (x, z) => z * W + x, ty = (x, z) => (x < 0 || z < 0 || x >= W || z >= H ? T.VOID : M.type[I(x, z)]);
  const seen = new Uint8Array(W * H);
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const i = I(x, z), t = M.type[i], h = M.top[i];
    if (seen[i] || !own(x, z) || ![T.BED, T.TABLE, T.CRATE, T.STEP, T.SHELF].includes(t)) continue;
    let x1 = x + 1, z1 = z + 1; const same = (a, b) => ty(a, b) === t && Math.abs(M.top[I(a, b)] - h) < 0.01 && !seen[I(a, b)];
    if (t !== T.CRATE) { while (same(x1, z)) x1++; for (let ok = true; ok;) { for (let a = x; a < x1; a++) if (!same(a, z1)) ok = false; if (ok) z1++; } }
    for (let b = z; b < z1; b++) for (let a = x; a < x1; a++) seen[I(a, b)] = 1;
    if (t === T.BED) {
      B.box('brick', x, 0, z, x1, h - 0.1, z + 0.28, 0.42, 1, 'b'); B.box('brick', x, 0, z1 - 0.28, x1, h - 0.1, z1, 0.42, 1, 'b'); B.box('brick', x, 0, z + 0.28, x + 0.28, h - 0.1, z1 - 0.28, 0.42, 1, 'b'); B.box('brick', x1 - 0.28, 0, z + 0.28, x1, h - 0.1, z1 - 0.28, 0.42, 1, 'b');
      for (const [a, b, c, d] of [[x - 0.05, z - 0.05, x1 + 0.05, z + 0.33], [x - 0.05, z1 - 0.33, x1 + 0.05, z1 + 0.05], [x - 0.05, z + 0.33, x + 0.33, z1 - 0.33], [x1 - 0.33, z + 0.33, x1 + 0.05, z1 - 0.33]]) B.box('stone', a, h - 0.1, b, c, h, d, 0.5);
      B.quad('soil', [x + 0.3, h - 0.09, z1 - 0.3], [x1 - 0.3, h - 0.09, z1 - 0.3], [x1 - 0.3, h - 0.09, z + 0.3], [x + 0.3, h - 0.09, z + 0.3], 0.4);
    } else if (t === T.TABLE) {
      B.box('wood', x, h - 0.07, z, x1, h, z1, 0.45); B.box('iron', x + 0.03, h - 0.19, z + 0.03, x1 - 0.03, h - 0.07, z1 - 0.03, 1);
      for (let a = x + 0.15; a < x1; a += (x1 - x - 0.3) / Math.max(1, Math.round((x1 - x) / 2.4)) - 0.001) for (const b of [z + 0.15, z1 - 0.15]) B.box('iron', a - 0.04, 0, b - 0.04, a + 0.04, h - 0.19, b + 0.04, 1, 1, 'tb');
      B.box('wood', x + 0.1, 0.24, z + 0.15, x1 - 0.1, 0.28, z1 - 0.15, 0.45, 0.6);
    } else if (t === T.CRATE) {
      const g = 0.05, r = 0.09; B.box('wood', x + g, 0.02, z + g, x1 - g, h - 0.02, z1 - g, 0.9, 0.75);
      for (let y = 0; y < h - 0.5; y += 1) for (const yy of [y, y + 1 - r]) { B.box('wood', x + 0.01, yy, z + 0.01, x1 - 0.01, yy + r, z + 0.06, 0.6); B.box('wood', x + 0.01, yy, z1 - 0.06, x1 - 0.01, yy + r, z1 - 0.01, 0.6); B.box('wood', x + 0.01, yy, z + 0.06, x + 0.06, yy + r, z1 - 0.06, 0.6); B.box('wood', x1 - 0.06, yy, z + 0.06, x1 - 0.01, yy + r, z1 - 0.06, 0.6); }
    } else if (t === T.STEP) B.box(M.region[i] === ROOM.BOILER ? 'iron' : 'stone', x, 0, z, x1, h, z1, 0.5, 1, 'b');
    else for (let y = 0.1; y < h; y += 0.6) { B.box('wood', x, y, z, x1, y + 0.05, z1, 0.5); for (let a = z + 0.2; a < z1 - 0.2; a += 0.33) if (R() < 0.6) { const r = 0.07 + R() * 0.07, k = 0.14 + R() * 0.24; B.geo(R() < 0.6 ? 'brick' : 'iron', new THREE.CylinderGeometry(r * 1.2, r, k, 9), x + 0.3 + R() * 0.4, y + 0.05 + k / 2, a, 0.8, 0.4); } }
  }
}
const leafGeos = () => {
  const geos = {
    fern: (() => { const c = new Cards(); for (let i = 0; i < 9; i++) c.add(LEAF.frond, 0.44, 1.15 + (i % 3) * 0.16, i * 0.698 + (i % 2) * 0.2, 0.34 + (i % 3) * 0.2, 1.5, 4, 0, 0, 0, 1); return c.build(); })(),
    broad: (() => { const c = new Cards(); for (let i = 0; i < 8; i++) c.add(LEAF.broad, 0.5, 1.1 + (i % 3) * 0.3, i * 0.9, 0.16 + (i % 3) * 0.18, 1.15, 4, 0, 0, 0, 0.9); return c.build(); })(),
    grass: (() => { const c = new Cards(); for (let i = 0; i < 4; i++) c.add(LEAF.grass, 0.95, 1.35, i * 0.785, 0.06, 0.4, 3, Math.sin(i * 2) * 0.14, -0.04, Math.cos(i * 2) * 0.14, 1.5); return c.build(); })(),
    reed: (() => { const c = new Cards(); for (let i = 0; i < 4; i++) c.add(LEAF.reed, 0.95, 1.7, i * 0.785, 0.04, 0.3, 3, 0, -0.05, 0, 1.4); return c.build(); })(),
    hedge: (() => { const c = new Cards(); const r = rng(5); for (let i = 0; i < 26; i++) { const a = r() * 6.283, y = r() * 2.75, s = 0.95; c.add(LEAF.hedge, s, s, a, r() * 0.7 - 0.1, 0.3, 1, Math.sin(a) * 0.4, y, Math.cos(a) * 0.4, 0.25); } for (let i = 0; i < 5; i++) c.add(LEAF.hedge, 1, 1, r() * 6, 1.4, 0.2, 1, r() * 0.6 - 0.5, 2.85 + r() * 0.2, r() * 0.6 - 0.5, 0.3); return c.build(); })(),
    palm: (() => { const c = new Cards(); for (let i = 0; i < 13; i++) c.add(LEAF.palm, 0.95, 2.9, i * 0.4833 * 1.3, 0.5 + (i % 4) * 0.28, 1.35, 5, 0, 0, 0, 0.7); return c.build(); })(),
    vine: (() => { const c = new Cards(); for (let i = 0; i < 3; i++) c.add(LEAF.vine, 0.9, 2.6, i * 1.05, 0, 0.05, 3, 0, -2.6, 0, 0.35); return c.build(); })(),
    orchid: (() => { const c = new Cards(); for (let i = 0; i < 3; i++) c.add(LEAF.orchid, 0.55, 0.78, i * 1.05, 0.05, 0.2, 2, 0, 0, 0, 0.5); return c.build(); })(),
    seed: (() => { const c = new Cards(); for (let i = 0; i < 3; i++) c.add(LEAF.seed, 0.95, 0.52, 0, 0.05, 0.2, 1, 0, 0, -0.32 + i * 0.32, 0.5); c.add(LEAF.seed, 0.9, 0.5, 1.57, 0.05, 0.2, 1, 0, 0, 0, 0.5); return c.build(); })(),
    dead: (() => { const c = new Cards(); c.add(LEAF.dead, 1.6, 1.6, 0, 1.52, 0.05, 1, 0, 0.025, -0.8, 0); return c.build(); })(),
    stalk: (() => { const c = new Cards(); for (const a of [0.3, 1.37, 2.4]) c.add(LEAF.stalk, 1.15, 1.35, a, 0.05, 0.12, 2, 0, 0, 0, 0.7); return c.build(); })(),
    // ель десяти метров: мутовки ветвей, книзу длиннее и ниже свисают
    fir: (() => { const c = new Cards(), r = rng(31); for (let i = 0; i < 14; i++) { const t = i / 13, y = 2.1 + t * 7.5, L = 2.5 * (1 - t) ** 0.8 + 0.34, n = i > 10 ? 4 : 6; for (let k = 0; k < n; k++) c.add(LEAF.fir, L * 0.78, L * (0.9 + r() * 0.25), (k + i * 0.41 + r() * 0.3) / n * 6.283, 1.32 + r() * 0.2 - t * 0.55, 0.62, 2, 0, y + r() * 0.25, 0, 0.35, (r() - 0.5) * 0.5); } for (const a of [0, 1.57]) c.add(LEAF.fir, 0.5, 1.1, a, 0, 0, 1, 0, 9.1, 0, 0.4); return c.build(); })(),
    ivy: (() => { const c = new Cards(); c.add(LEAF.ivy, 1.5, 2.7, 0, 0, 0, 2, 0, 0, 0, 0.12); return c.build(); })(),
  };
  return geos;
};
// Материалы, листва и мелкие картинки одни на обе карты
let kept = null;
export function stock(gfx, tex, atlas) {
  if (kept) return kept; const pbr = (k, o = {}) => worldMaterial({ map: tex[k].map, normalMap: tex[k].normalMap, orm: tex[k].orm, ...o });
  const mats = {
    tile: pbr('tile', { env: 1.3, wet: ['.5', '.68', '.6'], snow: 1 }), brick: pbr('brick'), soil: pbr('soil', { snow: 1 }), sand: pbr('sand'), wood: pbr('wood', { wet: ['.6', '.78', '.55'], snow: 1 }), stone: pbr('stone', { wet: ['.5', '.7', '.55'], snow: 1 }), bark: pbr('bark', { snow: 1 }), straw: pbr('bark', { snow: 1, dull: 1, tint: [2.1, 1.55, 0.8] }), root: pbr('bark', { dull: 1 }),
    iron: pbr('iron', { metal: 0.55 }),
    glass: glassMaterial(), cloth: pbr('crease', { tint: [0.95, 0.84, 0.6], dull: 1 }), mark: worldMaterial({ ...makeMarks(Math.min(2048, gfx.q.tex * 2 || 1024)), blend: 1 }),
    ice: pbr('stone', { wet: ['.02', '.3', '.34'], snow: 1, tint: [0.42, 0.56, 0.72], env: 1.6 }), drift: pbr('soil', { snow: 1, dull: 1 }),
    dark: new THREE.MeshBasicMaterial({ color: 0x010203 }),
    snow: surf(new THREE.MeshStandardMaterial({ color: 0xc3d2e6, roughness: 0.85 }), { uniforms: { uPf: { value: puffTexture() } }, fhead: 'uniform sampler2D uPf;\n',
      emit: '{ vec2 q=vWP.xz; float vd=length(vViewPosition), e=.04+vd*.006; vec2 w=vec2(q.x*.55+q.y*.2,q.y*1.5-q.x*.35); float a0=texture2D(uPf,w*.09).r+texture2D(uPf,q*.41).r*.4, ax=texture2D(uPf,(w+vec2(.55,-.35)*e)*.09).r+texture2D(uPf,(q+vec2(e,0.))*.41).r*.4, ay=texture2D(uPf,(w+vec2(.2,1.5)*e)*.09).r+texture2D(uPf,(q+vec2(0.,e))*.41).r*.4; vec3 dn=vec3(a0-ax,0.,a0-ay)/e*.34; if(vd<9.){ float g=1.-vd/9.; dn.xz+=(texture2D(uPf,q*3.1).r-texture2D(uPf,q*3.1+.13).r)*vec2(.5,-.4)*g; vec2 c=floor(q*150.); float r=fract(sin(dot(c,vec2(12.99,78.23)))*43758.5); totalEmissiveRadiance+=vec3(.55,.68,.9)*step(.9975,r)*g*pow(max(0.,dot(normalize(vViewPosition),normalize(normal+.6*(fract(vec3(r*91.,r*517.,r*317.))-.5)))),24.)*.8; } normal=normalize(normal+(viewMatrix*vec4(dn,0.)).xyz); diffuseColor.rgb*=.86+.22*a0; }' }),
  };
  return (kept = { mats, leafMat: leafMaterial(atlas), wood: leafMaterial(atlas, U.uWood), depthMat: new THREE.MeshDepthMaterial({ map: atlas, alphaTest: 0.42, side: THREE.DoubleSide }), geos: leafGeos() });
}

// Высота кровли над каждым метром карты: под крышей снег не идёт
function roofs(M, ox, oz) {
  const d = new Uint8Array(M.W * M.H); for (let z = 0; z < M.H; z++) for (let x = 0; x < M.W; x++) { const a = x + 0.5 - ox, b = z + 0.5 - oz, h = M.houses?.find((q) => x >= q.x0 && x < q.x1 && z >= q.z0 && z < q.z1); d[z * M.W + x] = Math.hypot(a - DOME.x, b - DOME.z) < 18 ? 204 : a > 3 && a < 100 && b > 3 && b < 76 && (!M.big || M.region[z * M.W + x] < 11) ? 121 : h ? (h.eave + h.rise) * 12.75 : 0; }
  const t = new THREE.DataTexture(d, M.W, M.H, THREE.RedFormat, THREE.UnsignedByteType); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
// Рассадить собранные кусты: на каждый участок и вид один вызов отрисовки
export function plant(gfx, all, bins, { geos, leafMat, depthMat, wood }, R) {
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  for (const { k, a } of bins.values()) {
    if (THIN.has(k)) for (let i = a.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; }   // вперемешку: густоту можно убавить, просто рисуя меньше
    const im = new THREE.InstancedMesh(geos[k], k === 'fir' ? wood : leafMat, a.length);
    a.forEach(([x, y, z, s, yaw, tint], i) => { m4.compose(new THREE.Vector3(x, y, z), qt.setFromAxisAngle(up, yaw), new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m4); im.setColorAt(i, col.setRGB(tint * (0.92 + R() * 0.2), tint, tint * 0.95)); });
    im.computeBoundingSphere(); im.userData.cull = k === 'fir' ? 'wood' : 'leaf'; im.renderOrder = 1; im.matrixAutoUpdate = false; all.add(im); if (k !== 'dead') gfx.sh.leaves(im, depthMat, k !== 'vine' && k !== 'ivy' && k !== 'palm' && k !== 'fir');
    if (THIN.has(k)) { im.userData.all = a.length; gfx.thin.push(im); }
  }
}

// at - где стоит оранжерея на большой карте: тогда вокруг неё уже всё построено и ни снега, ни дальнего леса ей не нужно
export function buildWorld(gfx, M, tex, atlas, lf0, bare = () => false, at = null) {
  const ox = at ? at.x : 0, oz = at ? at.z : 0, all = gfx.world, scene = new THREE.Group(), lf = at ? { add: (x, z, ...q) => lf0.add(x + ox, z + oz, ...q) } : lf0; scene.position.set(ox, 0, oz); all.add(scene);
  const R = rng(4242), I = (x, z) => z * W + x, ty = (x, z) => (x < 0 || z < 0 || x >= W || z >= H ? T.VOID : M.type[I(x, z)]);
  const { mats, leafMat, depthMat, geos } = stock(gfx, tex, atlas);
  const B = new Batch();
  // Намело сквозь выбитые стёкла и щели дверей: пятна снега на полу
  const drift = []; for (let k = 0; k < 400 && drift.length < 34; k++) { const x = 5 + R() * 93, z = 5 + R() * 69, i = I(x | 0, z | 0), r = M.region[i]; if (M.type[i] !== T.FLOOR || r === ROOM.SHED || r === ROOM.BOILER || r === ROOM.DESERT || M.water(x, z) || bare(x, z) || drift.some((d) => Math.hypot(d[0] - x, d[1] - z) < 7)) continue; drift.push([x, z, 1.6 + R() * 2.2]); }
  const snowAt = (x, z) => { let v = 0; for (const [a, b, r] of drift) { const d = Math.hypot(x - a, z - b) / r; if (d < 1.4) v = Math.max(v, 1 - d * d * 0.5); } return v; };

  // ---------- полы ----------
  B.snow = (q) => (q[1] === 0 ? snowAt(q[0], q[2]) : 0);
  const floorMat = (r) => ({ [ROOM.FERN]: 'soil', [ROOM.MAZE]: 'soil', [ROOM.DESERT]: 'sand', [ROOM.SHED]: 'wood', [ROOM.BOILER]: 'stone', [ROOM.POND]: 'stone' }[r] || 'tile');
  for (let z = 0; z < H; z += 1) for (let x = 0; x < W; x += 1) {
    const t = ty(x, z); if (t === T.VOID) continue;
    const m = floorMat(M.region[I(x, z)]); let e = x + 1; const cz = (x / CH) | 0;
    while (e < W && ((e / CH) | 0) === cz && ty(e, z) !== T.VOID && floorMat(M.region[I(e, z)]) === m && (m !== 'stone' || !M.water(e + 0.5, z + 0.5) === !M.water(x + 0.5, z + 0.5))) e++;
    if (m === 'stone' && M.water(x + 0.5, z + 0.5)) B.quad('soil', [x, -0.55, z + 1], [e, -0.55, z + 1], [e, -0.55, z], [x, -0.55, z], 0.4, 0.5);
    else for (let k = x; k < e;) { const st = m !== 'wood' && m !== 'sand' && drift.some((d) => d[0] + d[2] * 1.5 > k && d[0] - d[2] * 1.5 < k + 4 && Math.abs(d[1] - z - 0.5) < d[2] * 1.5 + 1) ? 1 : 4, n = Math.min(e, k + st); B.quad(m, [k, 0, z + 1], [n, 0, z + 1], [n, 0, z], [k, 0, z], m === 'tile' ? 0.42 : m === 'wood' ? 0.42 : 0.36); k = n; }
    x = e - 1;
  }

  B.snow = null;

  // ---------- стены ----------
  const hole = (x, z, h) => ((x * 73 + z * 151 + h * 37) % 100) < 7;     // выбитые стёкла
  const isW = (x, z) => ty(x, z) === T.WALL && !M.arc[I(x, z)];
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    if (!isW(x, z)) continue;
    const i = I(x, z), solid = !M.glass[i];
    if (solid) {
      if (x && isW(x - 1, z) && !M.glass[I(x - 1, z)] && x % CH) continue;
      let e = x + 1; while (e < W && isW(e, z) && !M.glass[I(e, z)] && e % CH) e++;
      B.box('brick', x, 0, z, e, 5.4, z + 1, 0.42, 0.9, 'b'); continue;
    }
    const L = isW(x - 1, z), Rr = isW(x + 1, z), Up = isW(x, z - 1), Dn = isW(x, z + 1), cx = x + 0.5, cz = z + 0.5, c = 0.8 + R() * 0.25;
    B.box('brick', x, 0, z, x + 1, 0.86, z + 1, 0.42, c, 'b'); B.box('stone', x - (L ? 0 : 0.06), 0.86, z - (Up ? 0 : 0.06), x + 1 + (Rr ? 0 : 0.06), 0.96, z + 1 + (Dn ? 0 : 0.06), 0.5, 0.9);
    const corner = (L || Rr) && (Up || Dn);
    B.box('iron', cx - (corner ? 0.11 : 0.045), 0.96, cz - (corner ? 0.11 : 0.045), cx + (corner ? 0.11 : 0.045), 5.1, cz + (corner ? 0.11 : 0.045), 1, 1, 'tb');
    // стёкла: целая клетка одним листом, половина - только у угла
    const pane = (x0, z0, x1, z1) => { for (const [k, y0, y1] of [[0, 0.96, 2.3], [1, 2.36, 3.65], [2, 3.71, 4.95]]) if (!hole(x, z, k)) B.quad('glass', [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]); };
    if (L || Rr) pane(L ? x : cx, cz, Rr ? x + 1 : cx, cz); if (Up || Dn) pane(cx, Up ? z : cz, cx, Dn ? z + 1 : cz);
  }
  // переплёт длинными брусками: стык в стык с соседней клеткой, вместо шести коробок на каждый метр
  const pane = (x, z) => isW(x, z) && M.glass[I(x, z)];
  for (const ax of [0, 1]) for (let q = 0; q < (ax ? W : H); q++) for (let p = 0, n = ax ? H : W; p < n; p++) {
    const at = (o) => (ax ? [q, o] : [o, q]); if (!pane(...at(p))) continue; let e = p; while (e + 1 < n && (e + 1) % CH && pane(...at(e + 1))) e++;
    const a = p + (isW(...at(p - 1)) ? 0 : 0.5), b = e + (isW(...at(e + 1)) ? 1 : 0.5), m = q + 0.5; p = e; if (b - a < 0.4) continue;
    for (const [y0, y1, h] of [[2.3, 2.36, 0.03], [3.65, 3.71, 0.03], [4.95, 5.2, 0.1]]) if (ax) B.box('iron', m - h, y0, a, m + h, y1, b, 1); else B.box('iron', a, y0, m - h, b, y1, m + h, 1);
  }

  // ---------- купол: гладкое кольцо и рёбра ----------
  {
    const N = 144, r0 = DOME.r + 0.05, r1 = r0 + 0.5, P = (a, r, y) => [DOME.x + Math.cos(a) * r, y, DOME.z + Math.sin(a) * r];
    const wall = (k) => { const a = (k + 0.5) / N * Math.PI * 2, x = Math.floor(DOME.x + Math.cos(a) * (DOME.r + 0.6)), z = Math.floor(DOME.z + Math.sin(a) * (DOME.r + 0.6)); return M.arc[I(x, z)]; };
    const prof = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI / 2; prof.push([r0 * Math.cos(t) * 0.985 + 0.25, 6 + 9.5 * Math.sin(t)]); }
    for (let k = 0; k < N; k++) {
      const a = k / N * Math.PI * 2, b = (k + 1) / N * Math.PI * 2, main = k % 9 === 0;
      if (wall(k)) {
        B.quad('brick', P(a, r0, 0), P(b, r0, 0), P(b, r0, 0.9), P(a, r0, 0.9), 0.42); B.quad('brick', P(b, r1, 0), P(a, r1, 0), P(a, r1, 0.9), P(b, r1, 0.9), 0.42); B.quad('stone', P(a, r0 - 0.06, 0.9), P(b, r0 - 0.06, 0.9), P(b, r1, 0.9), P(a, r1, 0.9), 0.5);
        for (const [y0, y1] of [[0.9, 2.6], [2.66, 4.3], [4.36, 6]]) if ((k * 17 + ((y0 * 10) | 0)) % 23) B.quad('glass', P(a, r0 + 0.2, y0), P(b, r0 + 0.2, y0), P(b, r0 + 0.2, y1), P(a, r0 + 0.2, y1));
        for (const y of [2.63, 4.33]) B.beam('iron', P(a, r0 + 0.2, y), P(b, r0 + 0.2, y), 0.06);
        if (!(k % 3)) B.beam('iron', P(a, r0 + 0.2, 0.9), P(a, r0 + 0.2, 6), main ? 0.2 : 0.08);
      } else { B.quad('glass', P(a, r0 + 0.2, 4.36), P(b, r0 + 0.2, 4.36), P(b, r0 + 0.2, 6), P(a, r0 + 0.2, 6)); B.beam('iron', P(a, r0 + 0.2, 4.33), P(b, r0 + 0.2, 4.33), 0.16); }
      B.beam('iron', P(a, r0 + 0.2, 6), P(b, r0 + 0.2, 6), 0.26);
      for (let i = 0; i < 12; i++) {
        const [ra, ya] = prof[i], [rb, yb] = prof[i + 1];
        if (main) B.beam('iron', P(a, ra, ya), P(a, rb, yb), 0.17, 0.26); else if (!(k % 3) && i < 9) B.beam('iron', P(a, ra, ya), P(a, rb, yb), 0.05);
        if (i % 2 === 0 && i && i < 11) B.beam('iron', P(a, ra, ya), P(b, ra, ya), 0.08);
        if (!(k % 3) && i < 11 && (k * 7 + i * 13) % 19) { const c = (k + 3) / N * Math.PI * 2; B.quad('glass', P(a, ra, ya), P(c, ra, ya), P(c, rb, yb), P(a, rb, yb)); }
      }
    }
  }

  // ---------- крыши ----------
  const gable = (...a) => ridge(B, ...a);
  gable(3.5, 3.5, 34.5, 26.5, 5.1, 4.2); gable(37.5, 3.5, 66.5, 17.5, 5.1, 3); gable(69.5, 3.5, 99.5, 28.5, 5.1, 4.4); gable(3.5, 29.5, 30.5, 50.5, 5.1, 4.2); gable(3.5, 53.5, 31.5, 73.5, 5.1, 3.6); gable(72.5, 31.5, 99.5, 46.5, 5.1, 3);
  gable(37.5, 59.5, 66.5, 75.5, 5.3, 3.4, true); gable(69.5, 49.5, 99.5, 75.5, 5.3, 4.2, true);
  for (const [a, b, c, d] of [[34, 7.5, 38, 13.5], [66, 7.5, 70, 13.5], [48.5, 17, 55.5, 22], [34, 18.5, 43, 24.5], [61, 18.5, 70, 24.5], [12.5, 26, 18.5, 30], [30, 34.5, 36, 41.5], [68, 34.5, 73, 41.5], [83.5, 28, 89.5, 32], [83.5, 46, 89.5, 50], [11.5, 50, 19.5, 54], [31, 64.5, 38, 70.5], [66, 64.5, 70, 70.5], [48.5, 54, 55.5, 60], [28, 49.5, 43, 54.5], [61, 49.5, 70, 55.5]]) gable(a, b, c, d, 4.6, 1.3);

  // ---------- кровати, столы, ящики ----------
  fittings(B, M, R);
  for (const [x, z] of [[42, 62], [61, 62]]) for (const a of [z, z + 2, z + 4, z + 5.93]) for (const b of [x, x + 0.93]) B.box('iron', b, 0, a, b + 0.07, 2.6, a + 0.07, 1);

  // ---------- круглое ----------
  for (const d of M.discs) {
    if (d.kind === 'rock') B.geo('stone', boulder(d.r, d.top, d.x * 17 + d.z), d.x, 0, d.z);
    if (d.kind === 'isle') B.geo('soil', new THREE.CylinderGeometry(d.r, d.r + 0.6, 0.95, 40).translate(0, -0.18, 0), d.x, 0, d.z, 1, 2);
    if (d.kind === 'stone') B.geo('stone', boulder(d.r * 0.92, 0.5, d.x * 9).translate(0, -0.25, 0), d.x, 0, d.z);
    if (d.kind === 'tier') B.geo('stone', new THREE.CylinderGeometry(d.r, d.r + 0.05, 0.35, 72, 1).translate(0, d.top - 0.175, 0), d.x, 0, d.z, 0.95, 5);
    if (d.kind === 'column') { B.geo('iron', new THREE.CylinderGeometry(0.17, 0.22, 11.5, 14), d.x, 5.7, d.z, 1, 1.4); B.geo('stone', new THREE.CylinderGeometry(0.36, 0.42, 0.8, 16), d.x, 0.4, d.z, 1, 1); B.geo('iron', new THREE.TorusGeometry(0.25, 0.05, 8, 18).rotateX(Math.PI / 2), d.x, 0.86, d.z); }
    if (d.kind === 'boiler') {
      B.geo('iron', new THREE.CylinderGeometry(d.r * 0.96, d.r, 3.3, 34), d.x, 1.75, d.z, 0.9, 3); B.geo('iron', new THREE.SphereGeometry(d.r * 0.96, 30, 12, 0, 7, 0, Math.PI / 2).scale(1, 0.5, 1), d.x, 3.4, d.z, 0.9, 2); B.geo('iron', new THREE.CylinderGeometry(0.28, 0.28, 5, 14), d.x + 0.4, 6, d.z);
      for (const y of [0.5, 1.7, 2.9]) B.geo('iron', new THREE.TorusGeometry(d.r, 0.07, 8, 40).rotateX(Math.PI / 2), d.x, y, d.z, 0.7);
    }
    if (d.kind === 'cactus') {
      const g = trunk([[0, -0.1, 0], [0.04, 1.4, 0], [0, 3 + (d.x % 1), 0]], 0.36, 0.22, 16, 18, 0.2, d.x); B.geo('bark', g, d.x, 0, d.z, 1.25);
      B.geo('bark', trunk([[0.2, 1.2, 0], [0.75, 1.3, 0.1], [0.85, 2.2, 0.1]], 0.17, 0.12, 12, 12, 0.2, 3), d.x, 0, d.z, 1.25); B.geo('bark', trunk([[-0.2, 1.7, 0], [-0.62, 1.85, -0.1], [-0.68, 2.6, -0.1]], 0.15, 0.1, 12, 12, 0.2, 5), d.x, 0, d.z, 1.25);
    }
    if (d.kind === 'palm') B.geo('bark', trunk([[0, -0.1, 0], [0.12, 2, 0.05], [-0.05, 4.4, 0.1], [0.15, 6.4, 0]], 0.36, 0.2, 26, 12, 0.1, d.x), d.x, 0, d.z);
  }
  // старое дерево купола: стволы свиты, корни расползаются по ступеням
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, c = (r, t) => [Math.cos(a + t) * r, Math.sin(a + t) * r]; const [x0, z0] = c(2.0, 0), [x1, z1] = c(1.45, 0.7), [x2, z2] = c(1.15, 1.5), [x3, z3] = c(1.7, 2.2), [x4, z4] = c(5.2, 2.6), [x5, z5] = c(8.6, 2.9); B.geo('bark', trunk([[x0, 0.7, z0], [x1, 2.6, z1], [x2, 5, z2], [x3, 7.6, z3], [x4, 10.4, z4], [x5, 11.2 + (k % 3) * 0.6, z5]], 0.95, 0.1, 32, 12, 0.2, k + 1, 3), DOME.x, 0, DOME.z); }
  for (let k = 0; k < 13; k++) { const a = k / 13 * 6.283 + 0.2, w = 0.3 + R() * 0.4, P = (r, o, y) => [Math.cos(a + o) * r, y, Math.sin(a + o) * r]; const far = 5.2 + R() * 3.6; B.geo('bark', trunk([P(1.7, 0, 1.9), P(2.9, w * 0.3, 1.22), P(4.4, w * 0.5, 1.03), P(5.75, w * 0.3, 0.86), P(far + 0.6, w, far > 7 ? 0.25 : 0.62), P(far + 1.6, w * 1.4, far > 7 ? -0.1 : 0.2)], 0.42, 0.07, 24, 7, 0.2, k + 30, 2), DOME.x, 0, DOME.z); }

  // борт пруда
  for (let k = 0; k < 84; k++) { const a = k / 84 * 6.283, b = (k + 1) / 84 * 6.283, P = (t, r, y) => [POND.x + Math.cos(t) * (POND.rx + r), y, POND.z + Math.sin(t) * (POND.rz + r)]; const c = 0.8 + R() * 0.3; B.quad('stone', P(b, -0.2, 0.12), P(a, -0.2, 0.12), P(a, 0.45, 0.1), P(b, 0.45, 0.1), 0.6, c); B.quad('stone', P(a, -0.2, -0.7), P(a, -0.2, 0.12), P(b, -0.2, 0.12), P(b, -0.2, -0.7), 0.6, c * 0.7); B.quad('stone', P(a, 0.45, -0.1), P(b, 0.45, -0.1), P(b, 0.45, 0.1), P(a, 0.45, 0.1), 0.6, c); }

  // трубы котельной и отопления вдоль стен
  for (const [a, b] of [[[70.4, 3.9, 50.4], [98.6, 3.9, 50.4]], [[70.4, 4.3, 50.6], [98.6, 4.3, 50.6]], [[98.5, 3.4, 50.4], [98.5, 3.4, 74.6]], [[4.3, 0.35, 4.3], [33.7, 0.35, 4.3]], [[4.3, 0.6, 4.3], [33.7, 0.6, 4.3]], [[73.3, 0.4, 45.7], [98.7, 0.4, 45.7]], [[38.3, 0.4, 4.3], [65.7, 0.4, 4.3]], [[38.3, 0.65, 4.3], [65.7, 0.65, 4.3]]]) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 5); for (let k = 0; k < n; k++) { const p = (t) => a.map((v, i) => v + (b[i] - v) * t); B.geo('iron', trunk([[0, 0, 0], ...[0.5, 1].map((t) => p((k + t) / n).map((v, i) => v - p(k / n)[i]))], 0.09, 0.09, 4, 10, 0, 1), ...p(k / n)); } }

  gfx.sh.off = at ? [ox, 0, oz] : null; decay(B, M, { trunk, drift, hole, bare, lf, scene, uTime: U.uTime, puff: puffTexture() });

  // снаружи: снег и чёрный лес. Над прудом снега нет, иначе он белеет сквозь воду и торчит у берега
  if (!at) { const a = POND.x - POND.rx - 1, b = POND.x + POND.rx + 1, c = POND.z - POND.rz - 1, d = POND.z + POND.rz + 1; for (const [x0, z0, x1, z1] of [[-90, -90, 194, c], [-90, d, 194, 170], [-90, c, a, d], [b, c, 194, d]]) B.quad('snow', [x0, -0.06, z1], [x1, -0.06, z1], [x1, -0.06, z0], [x0, -0.06, z0], 0.1, 1); }
  B.flush(scene, mats); B.cast(gfx.sh);
  const firs = forest(scene, U.uSky, R, gfx.r); firs.near.material.uniforms.uTime = U.uTime; firs.near.visible = !at; if (at) scene.remove(firs.near);

  // ---------- вода ----------
  const ripples = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0));
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2).scale(POND.rx, 1, POND.rz), surf(new THREE.MeshStandardMaterial({ color: 0x05100d, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.86, envMapIntensity: 1.7 }), {
    uniforms: { uRip: { value: ripples } }, fhead: 'uniform vec4 uRip[8]; float wv(vec2 p,float t){ return sin(p.x*1.7+t)*.5+sin(p.y*2.3-t*1.2+p.x)*.4+sin((p.x+p.y)*4.1+t*1.7)*.18+sin((p.x-p.y)*7.3-t*2.1)*.09; } float wh(vec2 p){ float h=wv(p,uTime*.8)*.02; for(int i=0;i<8;i++){ float a=uTime-uRip[i].z; float d=length(p-uRip[i].xy); h+=sin((d-a*2.1)*11.)*exp(-a*1.5)*exp(-abs(d-a*2.1)*2.4)*uRip[i].w*step(0.,a)*.05; } return h; }',
    color: '', emit: 'vec3 wn=normalize(vec3(wh(vWP.xz)-wh(vWP.xz+vec2(.03,0.)),.03,wh(vWP.xz)-wh(vWP.xz+vec2(0.,.03)))); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);' }));
  water.position.set(POND.x, 0.03, POND.z); water.renderOrder = 2; scene.add(water);

  // ---------- листва ----------
  const bins = new Map();
  const put = (k, x, y, z, s = 1, yaw = R() * 6.283, tint = 1) => { x += ox; z += oz; const key = `${k}|${(x / CH) | 0}|${(z / CH) | 0}`; let b = bins.get(key); if (!b) bins.set(key, (b = { k, a: [] })); b.a.push([x, y, z, s, yaw, tint]); };
  const D = 1;
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const i = I(x, z), t = M.type[i], r = M.region[i], h = M.top[i];
    if (t === T.HEDGE) { B; put('hedge', x + 0.5, 0, z + 0.5, 1, R() * 6.28, 0.8 + R() * 0.35); }
    if (t === T.BED) for (let k = 0; k < 1.7 * D + R() * 0.6; k++) { const px = x + 0.1 + R() * 0.8, pz = z + 0.1 + R() * 0.8; put(R() < 0.7 ? 'fern' : 'broad', px, h - 0.1, pz, 0.6 + R() * 0.62, undefined, 0.75 + R() * 0.5); }
    if (M.grass[i] && t === T.FLOOR) for (let k = 0; k < 4.2 * D; k++) put(r === ROOM.POND ? 'reed' : 'grass', x + R(), 0, z + R(), 0.78 + R() * 0.42, undefined, 0.75 + R() * 0.5);
    if (t === T.TABLE) { if (r === ROOM.ORCHID) { if (R() < 0.8) put('orchid', x + R(), h, z + R(), 0.8 + R() * 0.5); if (R() < 0.35) put('fern', x + R(), h, z + R(), 0.35 + R() * 0.2); } else if (r === ROOM.NURSERY && R() < 0.86) put('seed', x + 0.5, h, z + 0.5, 0.9 + R() * 0.3, R() < 0.5 ? 0 : 3.14); }
    if (t === T.FLOOR && !M.grass[i] && !M.water(x + 0.5, z + 0.5)) {
      if (R() < (r === ROOM.SHED || r === ROOM.BOILER ? 0.03 : 0.11)) put('dead', x + R(), 0, z + R(), 0.6 + R() * 0.6);
      let wall = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ty(x + a, z + b) === T.WALL) wall++;
      if (wall && r !== ROOM.SHED && r !== ROOM.BOILER && R() < 0.3 * D) put(R() < 0.6 ? 'fern' : 'grass', x + 0.2 + R() * 0.6, 0, z + 0.2 + R() * 0.6, 0.4 + R() * 0.45);
    }
    if (isW(x, z) && R() < 0.24) for (const [a, b, yw] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) if (ty(x + a, z + b) === T.FLOOR) { put('ivy', x + 0.5 + a * 0.56, R() * 0.2, z + 0.5 + b * 0.56, 0.8 + R() * 0.7, yw, 0.7 + R() * 0.4); break; }
  }
  for (const d of M.discs) { if (d.kind === 'palm') put('palm', d.x + 0.15, 6.35, d.z, 1.15 + R() * 0.3); if (d.kind === 'isle') for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; put('reed', d.x + Math.cos(a) * 2.5, 0.2, d.z + Math.sin(a) * 2.5, 0.6 + R() * 0.3); } }
  for (let k = 0; k < 230 * D; k++) { const x = 4 + R() * 95, z = 4 + R() * 71, i = I(x | 0, z | 0), r = M.region[i]; if (M.type[i] === T.VOID || M.type[i] === T.WALL || r === ROOM.BOILER || r === ROOM.SHED) continue; if (!bare(x, z)) { const y = r === ROOM.PASS ? 4.7 : 5.2 + R() * 1.2; put('vine', x, y, z, Math.min(0.7 + R() * 0.7, (y - 2.15) / 2.7)); } }
  for (let k = 0; k < 46; k++) { const a = R() * 6.283, r = 2.5 + R() * 6; if (!bare(DOME.x + Math.cos(a) * r, DOME.z + Math.sin(a) * r)) put('vine', DOME.x + Math.cos(a) * r, 8 + R() * 3, DOME.z + Math.sin(a) * r, 1.2 + R() * 1.2); }
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); gfx.sh.off = null; plant(gfx, all, bins, stock(gfx, tex, atlas), R); gfx.sh.off = at ? [ox, 0, oz] : null;
  // тёмная сердцевина изгороди, чтобы не просвечивала
  const HB = new Batch(); for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (ty(x, z) === T.HEDGE) HB.box('bark', x + 0.12, 0, z + 0.12, x + 0.88, 2.75, z + 0.88, 0.7, 0.3, 'b'); HB.flush(scene, mats); HB.cast(gfx.sh); gfx.sh.off = null;

  // ---------- постоянный свет: ржавые аварийные фонари ----------
  const spots = [[40, 61.5, 1], [64.2, 74, 1], [52, 60.7, 1], [71, 57, 1], [98, 67, 1], [86, 74.2, 1], [77, 33, 0], [96, 45, 0], [86, 33, 0], [36, 12.6, 0], [68, 8.6, 0], [15.5, 28, 0], [33.5, 40.6, 0], [71, 35.6, 0], [86.5, 30, 0], [36, 21.5, 0], [67, 21.5, 0], [34, 53.4, 0], [64, 53.4, 0], [5, 45, 0], [98, 14, 0], [5, 70, 0], [29.5, 63, 0], [34.5, 69.4, 1], [52, 18, 0]];
  const lampG = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), spots.length), cage = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.19, 0.13, 0.34, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0x151310, roughness: 0.7, metalness: 0.7, side: THREE.DoubleSide, wireframe: true }), spots.length);
  spots.forEach(([x, z, warm], i) => { const c = warm ? [1.5, 0.62, 0.22] : [0.22, 0.6, 0.62]; lf.add(x, z, warm ? 9 : 8, c[0] * 0.9, c[1] * 0.9, c[2] * 0.9); m4.makeTranslation(x, 2.7, z); lampG.setMatrixAt(i, m4); cage.setMatrixAt(i, m4); lampG.setColorAt(i, col.setRGB(c[0] * 4, c[1] * 4, c[2] * 4)); });
  scene.add(lampG, cage);

  // ---------- небо ----------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime, uDawn: U.uDawn, uMoon: { value: MOON_DIR }, uPf: { value: puffTexture() }, uFor: { value: firs.band }, uSky: U.uSky }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }', fragmentShader: `varying vec3 d; uniform sampler2D uFor; uniform vec3 uSky; uniform float uTime,uDawn; uniform vec3 uMoon; float h(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } uniform sampler2D uPf; float n(vec2 p){ return texture2D(uPf,p).r; }
    void main(){ vec3 v=normalize(d); float el=(asin(v.y)-(-0.105))/0.575; vec4 fo=el>0.&&el<1.?textureLod(uFor,vec2(atan(v.x,-v.z)*.159155+.125,el),0.):vec4(0.); float y=max(v.y,0.); vec3 night=mix(vec3(.030,.044,.062),vec3(.004,.007,.016),pow(y,.5)); float e=max(dot(v,normalize(vec3(.75,.08,.6))),0.); vec3 day=mix(vec3(.85,.36,.16),vec3(.10,.15,.28),pow(y,.45))+vec3(1.4,.5,.16)*pow(e,7.);
      float k=smoothstep(.35,1.,uDawn); vec3 c=mix(night,day,k*k); vec3 q=v/(v.y+.35); float cl=n(q.xz*.19+uTime*.0011)*.62+n(q.zx*.53-uTime*.0017)*.38; cl=smoothstep(.4,.78,cl);
      float m=dot(v,uMoon); vec3 mo=vec3(.8,.9,1.)*(smoothstep(.9988,.9992,m)*2.6*(.62+.45*n(v.xz*9.))+pow(max(m,0.),220.)*.5+pow(max(m,0.),14.)*.07); float s=step(.9983,h(floor(v*190.)))*step(.05,v.y); c+=(vec3(s)*.55*(.5+.5*sin(uTime*2.+v.x*90.))+mo)*(1.-cl*.85)*(1.-k); c=mix(c,c*.6+vec3(.03,.04,.055)*(1.+pow(max(m,0.),6.)*3.)*(1.-k)+vec3(.35,.14,.08)*k*k,cl*.8); float hz=.42+.5*exp(-max(v.y,0.)*9.); gl_FragColor=vec4(c*(1.-fo.a*(1.-hz))+fo.rgb*fo.rgb*uSky*(1.-hz),1.); }` }));
  sky.frustumCulled = false; sky.renderOrder = 2; scene.add(sky);

  // ---------- снег снаружи и пыльца внутри: целиком на видеокарте ----------
  const roof = roofs(at ? at.map : M, ox, oz);
  const pts = (n, frag, vert, size) => { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = R(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uC: { value: new THREE.Vector3() }, uRoof: { value: roof }, uLF: U.uLF, uMap: U.uMap, uPx: { value: 600 } }, vertexShader: `uniform float uTime,uPx; uniform vec3 uC; uniform sampler2D uRoof; uniform vec2 uMap; varying float a; varying vec2 w; void main(){ vec3 p=position; ${vert} w=p.xz; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(uPx*${size}/-v.z,1.,14.); a*=smoothstep(.4,1.6,-v.z); }`, fragmentShader: `uniform sampler2D uLF; uniform vec2 uMap; varying float a; varying vec2 w; void main(){ float d=length(gl_PointCoord-.5); ${frag} }` })); m.frustumCulled = false; m.renderOrder = 8; scene.add(m); return m; };
  const snow = pts(4200, 'gl_FragColor=vec4(vec3(.5,.6,.75)*smoothstep(.5,.1,d)*a*.55,1.);', 'vec3 s=vec3(90.,26.,90.); p=p*s; p.y-=uTime*(1.1+fract(position.x*7.)); p.x+=uTime*.6+sin(uTime*.8+position.z*40.)*.6; p=mod(p-uC,s)-s*.5+uC; p.y+=9.; a=1.; if(p.y<textureLod(uRoof,p.xz/uMap,0.).r*20.) a=0.;', 0.055);
  const dust = pts(1500, 'vec3 l=texture2D(uLF,w/uMap).rgb*1.3+vec3(.035,.045,.06); gl_FragColor=vec4(l*smoothstep(.5,.0,d)*a,1.);', 'vec3 s=vec3(22.,6.,22.); p=p*s; p+=vec3(sin(uTime*.21+position.y*30.),sin(uTime*.17+position.x*40.)*.5-uTime*.03,cos(uTime*.19+position.x*30.)); p=mod(p-uC,s)-s*.5+uC; a=.7*smoothstep(0.,.3,p.y);', 0.018);

  for (const o of [sky, snow, dust]) o.userData.mine = true; scene.userData.roof = roof; return { mats, water, ripples, sky, snow, dust, leafMat, spots: null };
}
