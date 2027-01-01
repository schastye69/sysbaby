// Мёртвое тело. Пока человек падает, он ещё держится мышцами и падает так, как его уронили; дальше мышц нет: только тяжесть, суставы, трение и то, обо что он ударился.
// Двадцать точек - суставы и концы тела. Между ними кости постоянной длины и пределы, дальше которых сустав не гнётся. Стены, кровати и пол держат каждую точку отдельно.
import * as THREE from '../vendor/three.min.js';
const V = THREE.Vector3, Q = THREE.Quaternion, hyp = Math.hypot, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// [кость, точка в её осях или null, толщина тела в этом месте]
const P = [['hips', null, 0.11], ['chest', null, 0.12], ['head', null, 0.07], ['head', [0, 0.2, 0.01], 0.1], ['armL', null, 0.075], ['foreL', null, 0.06], ['handL', null, 0.045], ['handL', [0.045, -0.12, 0.02], 0.05], ['armR', null, 0.075], ['foreR', null, 0.06], ['handR', null, 0.045], ['handR', [-0.045, -0.12, 0.02], 0.05], ['legL', null, 0.1], ['shinL', null, 0.075], ['footL', null, 0.06], ['footL', [0.004, -0.045, 0.16], 0.05], ['legR', null, 0.1], ['shinR', null, 0.075], ['footR', null, 0.06], ['footR', [-0.004, -0.045, 0.16], 0.05]], N = P.length;
const PELVIS = 0, CHEST = 1, NECK = 2, CROWN = 3, AL = 4, AR = 8, LL = 12, LR = 16;
// жёсткие связи и пределы: [a, b, ближе скольки нельзя, дальше скольки нельзя] в долях длины в покое
const RODS = [[0, 12], [0, 16], [12, 16], [1, 2], [1, 4], [1, 8], [4, 8], [2, 4], [2, 8], [2, 3], [4, 5], [5, 6], [6, 7], [8, 9], [9, 10], [10, 11], [12, 13], [13, 14], [14, 15], [16, 17], [17, 18], [18, 19]];
const SPAN = [[0, 1, 0.86, 1.02], [0, 2, 0.72, 1.02], [1, 3, 0.8, 1.02], [3, 4, 0.72, 1.35], [3, 8, 0.72, 1.35], [4, 12, 0.76, 1.1], [8, 16, 0.76, 1.1], [4, 16, 0.78, 1.1], [8, 12, 0.78, 1.1]], BEND = [[4, 5, 6, 0.42], [8, 9, 10, 0.42], [12, 13, 14, 0.4], [16, 17, 18, 0.4], [13, 14, 15, 0.72], [17, 18, 19, 0.72], [5, 6, 7, 0.75], [9, 10, 11, 0.75]];
const REST = { hips: [0, 0.95, 0], chest: [0, 1.27, 0], head: [0, 1.5, 0.01], armL: [0.175, 1.42, 0], foreL: [0.345, 1.2, -0.01], handL: [0.485, 0.99, 0.03], armR: [-0.175, 1.42, 0], foreR: [-0.345, 1.2, -0.01], handR: [-0.485, 0.99, 0.03], legL: [0.095, 0.92, 0], shinL: [0.105, 0.5, 0.012], footL: [0.11, 0.09, -0.015], legR: [-0.095, 0.92, 0], shinR: [-0.105, 0.5, 0.012], footR: [-0.11, 0.09, -0.015] };
const at = P.map(([n, o]) => REST[n].map((v, i) => v + (o ? o[i] : 0))), gap = (a, b) => hyp(at[a][0] - at[b][0], at[a][1] - at[b][1], at[a][2] - at[b][2]), ROD = RODS.map(([a, b]) => [a, b, gap(a, b)]), LIM = [...SPAN.map(([a, b, lo, hi]) => [a, b, gap(a, b) * lo, gap(a, b) * hi]), ...BEND.map(([a, m, b, k]) => [a, b, (gap(a, m) + gap(m, b)) * k, 9])];
const LIMBS = [['armL', 5], ['foreL', 6], ['handL', 7], ['armR', 9], ['foreR', 10], ['handR', 11], ['legL', 13], ['shinL', 14], ['footL', 15], ['legR', 17], ['shinR', 18], ['footR', 19]], ALL = ['hips', 'spine', 'chest', 'head', ...LIMBS.map((l) => l[0])];
const KID = { armL: 'foreL', foreL: 'handL', armR: 'foreR', foreR: 'handR', legL: 'shinL', shinL: 'footL', legR: 'shinR', shinR: 'footR' }, UP = { head: 'chest', armL: 'chest', armR: 'chest', foreL: 'armL', handL: 'foreL', foreR: 'armR', handR: 'foreR', legL: 'hips', legR: 'hips', shinL: 'legL', footL: 'shinL', shinR: 'legR', footR: 'shinR' };
const a = new V(), b = new V(), c = new V(), d = new V(), q = new Q(), q1 = new Q(), m4 = new THREE.Matrix4(), W = {}, X = {}; for (const n of ALL) { W[n] = new Q(); X[n] = new V(); }
let map = null; export const ground = (M) => { map = M; }; const box = { x: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0 }, STEP = 1 / 120, MU = 0.5;

export class Limp {
  constructor() { this.p = new Float64Array(N * 3); this.o = new Float64Array(N * 3); this.t = new Float64Array(N * 3); this.press = new Float64Array(N); this.hips = new V(); this.loc = {}; for (const n of ALL) this.loc[n] = new Q(); this.on = this.free = this.still = false; this.calm = 0; this.hit = 0; this.pulse = 0; }
  reset() { this.on = this.free = this.still = false; this.calm = 0; this.hit = 0; }
  // где сейчас точки тела, стоящего в позе
  read(v, T) { v.root.updateMatrixWorld(true); for (let i = 0; i < N; i++) { const [n, o] = P[i], e = v.b[n].matrixWorld; if (o) a.set(o[0], o[1], o[2]).applyMatrix4(e); else a.setFromMatrixPosition(e); T[i * 3] = a.x; T[i * 3 + 1] = a.y; T[i * 3 + 2] = a.z; } }
  // поза уже поставлена мышцами (collapse). lie - сколько секунд он падает и лежит, hung - его уронили с высоты
  step(v, lie, dt, hung) {
    if (!map) return; if (this.still) return this.put(v); const t1 = hung ? 0.46 : 0.66, late = !this.on && lie > 0.9;
    if (!this.free) { this.read(v, this.t); if (!this.on) { this.on = true; this.p.set(this.t); this.o.set(this.t); } for (const n of ALL) this.loc[n].copy(v.b[n].quaternion); if (lie > t1 + 0.3) this.free = true; }
    if (dt <= 0 && !late) return this.put(v); let k = Math.min(8, Math.max(1, Math.round(dt / STEP))); if (late) k = 200; const h = late ? STEP : dt / k, pull = this.free ? 0 : (1 - ss(t1, t1 + 0.3, lie)) * 46, hold = late ? 0 : pull;
    if (this.free && lie < 5) { const s = Math.sin(lie * 3.7); if (s > 0.6 && this.was <= 0.6) { const e = 1 - lie / 5; for (const [i, f] of [[13, 0.9], [7, 1.1], [6, 0.8], [10, 0.7], [19, 0.8]]) this.o[i * 3 + 1] -= f * e * h; this.calm = 0; } this.was = s; }   // последние судороги
    let fast = 0; for (let i = 0; i < k; i++) fast = this.move(h, hold);
    if (this.free) { this.calm = fast < 0.05 ? this.calm + dt : 0; if ((this.calm > 0.5 && lie > 5) || lie > 9) this.still = true; } this.bones(v); this.hips.copy(v.b.hips.position);
  }
  put(v) { for (const n of ALL) v.b[n].quaternion.copy(this.loc[n]); v.b.hips.position.copy(this.hips); }
  move(h, pull) {
    const p = this.p, o = this.o, t = this.t, g = 9.81 * h * h, w = 1 - Math.exp(-pull * h), damp = Math.exp(-h * 0.8); let fast = 0;
    for (let i = 0; i < N * 3; i += 3) { let vx = (p[i] - o[i]) * damp, vy = (p[i + 1] - o[i + 1]) * damp, vz = (p[i + 2] - o[i + 2]) * damp; o[i] = p[i]; o[i + 1] = p[i + 1]; o[i + 2] = p[i + 2]; if (w > 0) { vx = vx * (1 - w) + (t[i] - p[i]) * w; vy = vy * (1 - w) + (t[i + 1] - p[i + 1]) * w; vz = vz * (1 - w) + (t[i + 2] - p[i + 2]) * w; } else vy -= g; const l = hyp(vx, vy, vz), s = l > 0.12 ? 0.12 / l : 1; p[i] += vx * s; p[i + 1] += vy * s; p[i + 2] += vz * s; }
    this.press.fill(0); for (let n = 0; n < 5; n++) {
      for (const [A, B, L] of ROD) { const i = A * 3, j = B * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], l = hyp(dx, dy, dz) || 1e-6, e = (l - L) / l / 2; p[i] += dx * e; p[i + 1] += dy * e; p[i + 2] += dz * e; p[j] -= dx * e; p[j + 1] -= dy * e; p[j + 2] -= dz * e; }
      for (const [A, B, lo, hi] of LIM) { const i = A * 3, j = B * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], l = hyp(dx, dy, dz) || 1e-6, L = l < lo ? lo : l > hi ? hi : 0; if (!L) continue; const e = (l - L) / l / 2; p[i] += dx * e; p[i + 1] += dy * e; p[i + 2] += dz * e; p[j] -= dx * e; p[j + 1] -= dy * e; p[j + 2] -= dz * e; }
      this.touch(n === 4);
    }
    for (let i = 0; i < N * 3; i += 3) fast = Math.max(fast, hyp(p[i] - o[i], p[i + 1] - o[i + 1], p[i + 2] - o[i + 2]) / h); return fast;
  }
  touch(last) {
    const p = this.p, o = this.o; for (let k = 0; k < N; k++) {
      const i = k * 3, r = P[k][2]; box.x = p[i]; box.z = p[i + 2]; if (map.collide(box, r, Math.max(0.02, p[i + 1] - r * 0.55))) { if (last) this.hit++; p[i] = box.x; p[i + 2] = box.z; }
      const y = map.ground(p[i], p[i + 2], 0.02, Math.max(o[i + 1], p[i + 1]) - r * 0.4) + r, e = y - p[i + 1]; if (e > 0) { this.press[k] += e; p[i + 1] = y; const dx = p[i] - o[i], dz = p[i + 2] - o[i + 2], l = hyp(dx, dz), f = Math.min(1, MU * this.press[k] / (l || 1e-9)); if (last) { p[i] -= dx * f; p[i + 2] -= dz * f; if (p[i + 1] - o[i + 1] > 0) o[i + 1] += (p[i + 1] - o[i + 1]) * 0.9; } }   // трение по Кулону; от удара об пол тело почти не отскакивает
    }
  }
  // кости становятся туда, где их точки. Кручение вокруг оси остаётся от позы
  frame(out, L, R, A, B) {
    const p = this.p; a.set(p[L * 3] - p[R * 3], p[L * 3 + 1] - p[R * 3 + 1], p[L * 3 + 2] - p[R * 3 + 2]).normalize(); b.set(p[B * 3] - p[A * 3], p[B * 3 + 1] - p[A * 3 + 1], p[B * 3 + 2] - p[A * 3 + 2]).normalize();
    const k = a.dot(b) / 2; c.copy(a); a.addScaledVector(b, -k).normalize(); b.addScaledVector(c, -k); b.addScaledVector(a, -a.dot(b)).normalize(); c.crossVectors(a, b); return out.setFromRotationMatrix(m4.makeBasis(a, b, c));
  }
  bones(v) {
    const B = v.b, p = this.p, piv = B.hips.parent; piv.updateWorldMatrix(true, false); piv.getWorldQuaternion(q1); const inv = q1.clone().invert(); this.frame(W.hips, LL, LR, PELVIS, CHEST); this.frame(W.chest, AL, AR, CHEST, NECK); W.spine.slerpQuaternions(W.hips, W.chest, 0.5);
    X.hips.set(p[0], p[1], p[2]); B.hips.position.copy(a.copy(X.hips).applyMatrix4(m4.copy(piv.matrixWorld).invert())); B.hips.quaternion.copy(inv).multiply(W.hips); const go = (n, u) => { X[n].copy(B[n].position).applyQuaternion(W[u]).add(X[u]); };
    go('spine', 'hips'); this.turn('spine', d.set(0, 0.19, 0), CHEST); B.spine.quaternion.copy(W.hips).invert().multiply(W.spine); go('chest', 'spine'); B.chest.quaternion.copy(W.spine).invert().multiply(W.chest); go('head', 'chest'); this.aim(B, 'head', 'chest', d.set(0, 0.2, 0.01), CROWN);
    for (const [n, i] of LIMBS) { const u = UP[n]; go(n, u); const o = P[i][1]; this.aim(B, n, u, KID[n] ? d.copy(B[KID[n]].position) : d.set(o[0], o[1], o[2]), i); }
    for (const n of ALL) this.loc[n].copy(B[n].quaternion);
  }
  turn(n, axis, i) { const p = this.p; a.copy(axis).applyQuaternion(W[n]).normalize(); b.set(p[i * 3] - X[n].x, p[i * 3 + 1] - X[n].y, p[i * 3 + 2] - X[n].z); if (b.lengthSq() > 1e-6) W[n].premultiply(q.setFromUnitVectors(a, b.normalize())); }
  aim(B, n, u, axis, i) { W[n].copy(W[u]).multiply(this.loc[n]); this.turn(n, axis, i); B[n].quaternion.copy(W[u]).invert().multiply(W[n]); }
}
