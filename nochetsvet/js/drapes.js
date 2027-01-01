// Как выглядят шторы между койками. Форму даёт расчёт ткани (cloth.js), здесь только картинка: все шторы и рельсы - один вызов отрисовки.
import * as THREE from '../vendor/three.min.js';
import { cleanMaterial } from './clean.js';
import { surf } from './gfx.js';
import { CLOTH, Cloth } from './cloth.js';
import { CEIL } from './hospital.js';
const { nu: NU, nv: NV } = CLOTH, MU = (NU - 1) * 2 + 1, hyp = Math.hypot, DT = 1 / 60, CW = 128, CH = 112, COLS = 5, KEEP = 15;

export class Drapes {
  constructor(scene, M, clean) {
    const L = (this.L = (M.cloths || []).map((c) => new Cloth(c))), n = L.length; this.t = 0; this.ink = 0; this.sound = null; if (!n) return; const rows = Math.ceil(n / COLS);
    const cv = (this.cv = document.createElement('canvas')); cv.width = CW * COLS; cv.height = CH * rows; this.g = cv.getContext('2d'); const map = (this.map = new THREE.CanvasTexture(cv)); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; map.flipY = false;
    const P = [], N = [], C = [], U = [], X = [], box = (a, b, w, h) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hyp(...d), g = new THREE.BoxGeometry(w, h, l); g.lookAt(new THREE.Vector3(...d)); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); const s = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < 24; i++) { C.push(0.8, 0.83, 0.84); U.push(0.5 / cv.width, 0.5 / cv.height); } for (const i of g.index.array) X.push(s + i); };
    L.forEach((o, k) => {
      const s = P.length / 3, cx = k % COLS, cy = (k / COLS) | 0; for (let j = 0; j < NV; j++) for (let i = 0; i < MU; i++) { P.push(0, 0, 0); N.push(0, 1, 0); const e = 1 - 0.1 * (j === 0); C.push(0.74 * e, 0.9 * e, 0.91 * e); U.push((cx + 0.02 + 0.96 * i / (MU - 1)) / COLS, (cy + 0.02 + 0.96 * j / (NV - 1)) / rows); if (i < MU - 1 && j < NV - 1) { const a = s + j * MU + i; X.push(a, a + MU, a + 1, a + 1, a + MU, a + MU + 1); } } o.at = s;
    });
    for (const { c } of L) { const y = CLOTH.rail, e = [c.x0 + c.ux * 2.18, y, c.z0 + c.uz * 2.18]; box([c.x0, y, c.z0], e, 0.026, 0.034); box([e[0], y, e[2]], [e[0], CEIL, e[2]], 0.016, 0.016); }
    const g = (this.geo = new THREE.BufferGeometry()), A = (k, v, w) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, w)); A('position', P, 3); A('normal', N, 3); A('color', C, 3); A('uv', U, 2); g.setIndex(X); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    const m = clean ? cleanMaterial({ map, ro: 0.95, rgb: true, two: true }) : surf(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, color: 0x9a968a }), {}); this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.userData.mine = true; scene.add(this.m); this.reset();
  }
  reset() {
    if (!this.m) return; this.g.fillStyle = '#fff'; this.g.fillRect(0, 0, this.cv.width, this.cv.height); this.map.needsUpdate = true; for (let i = 0; i < this.L.length; i++) { const at = this.L[i].at, c = new Cloth(this.L[i].c); c.at = at; c.wake(); for (let k = 0; k < 240 && !c.rest; k++) c.step(DT, []); c.rest = true; c.o.set(c.p); this.L[i] = c; this.shape(c); } this.up(0, this.L.length);
  }
  // точек на экране вдвое больше, чем в расчёте: между ними гладкая кривая
  shape(o) {
    const p = o.p, P = this.geo.attributes.position.array, N = this.geo.attributes.normal.array, at = o.at * 3; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = (j * NU + i) * 3, q = at + (j * MU + i * 2) * 3; for (let e = 0; e < 3; e++) { P[q + e] = p[a + e]; if (i < NU - 1) { const l = p[a + e - (i ? 3 : 0)], r = p[a + e + (i < NU - 2 ? 6 : 3)]; P[q + 3 + e] = (9 * (p[a + e] + p[a + 3 + e]) - l - r) / 16; } } }
    for (let j = 0; j < NV; j++) for (let i = 0; i < MU; i++) { const q = at + (j * MU + i) * 3, l = q - (i ? 3 : 0), r = q + (i < MU - 1 ? 3 : 0), u = q - (j ? MU * 3 : 0), d = q + (j < NV - 1 ? MU * 3 : 0), ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[d] - P[u], by = P[d + 1] - P[u + 1], bz = P[d + 2] - P[u + 2], x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax, s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); N[q] = x * s; N[q + 1] = y * s; N[q + 2] = z * s; }
  }
  up(a, b) { const { position: p, normal: n } = this.geo.attributes, s = this.L[a].at * 3, c = (b - a) * MU * NV * 3; p.addUpdateRange(s, c); n.addUpdateRange(s, c); p.needsUpdate = n.needsUpdate = true; }

  // капля на ткани: пятно в той точке, куда она прилетела. Пропитывает насквозь, поэтому видна с обеих сторон
  blot(k, u, y, r, run = 0, a = 1) {
    const g = this.g, c = this.L[k].c, x = (k % COLS + 0.02 + 0.96 * u / c.len) * CW, v = (((k / COLS) | 0) + 0.02 + 0.96 * (CLOTH.top - y) / (CLOTH.top - CLOTH.hem)) * CH, sx = r / c.len * 0.96 * CW, sy = r / (CLOTH.top - CLOTH.hem) * 0.96 * CH; g.save(); g.beginPath(); g.rect((k % COLS) * CW, ((k / COLS) | 0) * CH, CW, CH); g.clip(); g.globalAlpha = a; g.fillStyle = '#a80204'; g.beginPath(); g.ellipse(x, v, Math.max(0.55, sx), Math.max(0.55, sy), 0, 0, 6.3); g.fill(); if (run) { const l = run / (CLOTH.top - CLOTH.hem) * CH; g.beginPath(); g.moveTo(x - 1, v); g.lineTo(x + 1, v); g.lineTo(x + 0.55, v + l); g.lineTo(x - 0.55, v + l); g.fill(); g.beginPath(); g.ellipse(x, v + l, 0.95, 1.5, 0, 0, 6.3); g.fill(); } g.restore(); this.ink = 1;
  }
  // брызги из раны: капли летят по своим дугам, и на ткань попадают те, чей путь её пересёк
  blood(x, y, z, k = 1, dir = null) {
    if (!this.m) return; this.L.forEach((o, i) => {
      const c = o.c, w = (x - c.x0) * c.nx + (z - c.z0) * c.nz, u0 = (x - c.x0) * c.ux + (z - c.z0) * c.uz; if (Math.abs(w) > 2.2 || u0 < -1.5 || u0 > c.len + 1.5) return;
      for (let n = 0; n < 150 * k; n++) { const a = dir === null || n % 3 === 0 ? Math.random() * 6.283 : dir + (Math.random() + Math.random() - 1) * 0.9, v = 1.2 + Math.random() * 4.6, e = Math.random() * 1.3 - 0.35, vx = Math.sin(a) * v * Math.cos(e), vz = Math.cos(a) * v * Math.cos(e), vn = vx * c.nx + vz * c.nz, t = -w / vn; if (!(t > 0 && t < 0.8)) continue; const u = u0 + (vx * c.ux + vz * c.uz) * t, h = y + 1.35 * (y < 0.6) + Math.sin(e) * v * t - 4.9 * t * t; if (u < 0 || u > c.len || h < CLOTH.hem || h > CLOTH.top) continue; const r = 0.006 + Math.random() ** 3 * 0.05; this.blot(i, u, h, r, r > 0.03 ? 0.08 + Math.random() * 0.4 : 0); }
    });
  }
  update(S, cam, dt, a, near) {
    if (!this.m) return; let any = false, loud = null; this.t = Math.min(this.t + dt, DT * 3); const B = (this.B ||= []); let n = 0;
    const add = (g, r, h) => { const b = (B[n++] ||= {}); b.x = g.px + (g.x - g.px) * a || g.x; b.z = g.pz + (g.z - g.pz) * a || g.z; b.y = g.y; b.r = r; b.h = h; b.vx = g.vx || 0; b.vz = g.vz || 0; b.g = g; };
    for (const g of S.g) if ((g.state === 'free' && g.hid?.ph !== 'on') || g.state === 'held') add(g, g.roll > 0 || g.flung ? 0.34 : 0.25, g.down > 0 ? 0.5 : g.roll > 0 || g.sneak ? 1.05 : 1.74); for (const m of S.mons) if (!m.hid && m.sleep <= 0) add(m, 0.5, 2.35 - 1 * (m.stoop || 0)); B.length = n;
    let k = 0; while (this.t >= DT && k++ < 3) { this.t -= DT; for (const o of this.L) { const [x, z] = o.mid, d = hyp(x - cam.x, z - cam.z); if (d > KEEP || (d > 5 && near && !near(x, z))) { if (!o.rest) { o.rest = true; o.o.set(o.p); } continue; } const was = o.rest; o.step(DT, B); if (!o.rest) { o.dirty = true; const v = o.drift * (1 + was); if (!(o.hush > S.t) && v > 0.35 && (!loud || v > loud.v)) loud = { o, x, y: 1.5, z, v }; } } }
    for (let i = 0; i < this.L.length; i++) {
      const o = this.L[i], c = o.c, d = hyp(o.mid[0] - cam.x, o.mid[1] - cam.z); if (d < KEEP + 12) any = true; if (o.dirty) { o.dirty = false; this.shape(o); this.up(i, i + 1); }
      // раненый задел штору плечом или рукой: на ней остаётся его кровь
      if (!o.rest) for (const b of B) { const g = b.g; if (!(g.hurt > 0) || g.smear > S.t) continue; const w = (b.x - c.x0) * c.nx + (b.z - c.z0) * c.nz, u = (b.x - c.x0) * c.ux + (b.z - c.z0) * c.uz; if (Math.abs(w) < b.r + 0.07 && u > 0 && u < c.len) { g.smear = S.t + 0.12; this.blot(i, u, Math.min(1.3, b.h * 0.7) + Math.sin(u * 23) * 0.09, 0.022 + 0.014 * Math.sin(u * 41) ** 2, 0.05 + 0.2 * Math.sin(u * 17) ** 2, 0.9); } }
    }
    if (loud) loud.o.hush = S.t + 0.55; this.sound = loud; this.m.visible = any; if (this.ink && (this.wait = (this.wait || 0) - dt) <= 0) { this.ink = 0; this.wait = 0.25; this.map.needsUpdate = true; }
  }
  dispose() { if (!this.m) return; this.m.removeFromParent(); this.geo.dispose(); this.m.material.dispose(); this.map.dispose(); }
}
