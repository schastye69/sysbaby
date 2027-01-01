// Движения, которые занимают всё тело: прыжок с кувырком, полёт из лапы, падение и подъём, смерть.
// Каждое описано опорными точками, а между ними тело ведут те же кости, что и в беге.
import * as THREE from '../vendor/three.min.js';
import { cl, mix, ss, wrap } from './motion.js';
import { way } from './cover.js';
const PI = Math.PI, V = THREE.Vector3, Q = THREE.Quaternion, E = new THREE.Euler(), q1 = new Q(), q2 = new Q(), v1 = new V(), X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), HIP = new V(0, 0.93, 0);
const BONES = ['hips', 'spine', 'chest', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'];
// повернуть тело вокруг таза: an - вперёд, dir - куда, hc - на какой высоте таз, roll - вбок
function turn(v, an, dir, hc, roll = 0) { const P = v.pivot; P.quaternion.setFromAxisAngle(Y, dir).multiply(q1.setFromAxisAngle(X, an)); if (roll) P.quaternion.multiply(q1.setFromAxisAngle(Z, roll)); P.position.copy(HIP).applyQuaternion(P.quaternion).negate(); P.position.y += hc; }

// Прыжок рыбкой и кувырок через плечо. Доля пути, поворот тела, высота таза, собранность, вытянутость
const DIVE = [[0, 0, 0.93, 0, 0], [0.07, 0.42, 0.84, 0.3, 0.25], [0.2, 1.2, 0.78, 0, 1], [0.38, 1.62, 0.64, 0, 1], [0.5, 2.05, 0.56, 0.2, 0.75], [0.6, 2.95, 0.4, 0.95, 0.1], [0.74, 4.5, 0.33, 1, 0], [0.87, 5.6, 0.45, 0.85, 0], [1, 6.2832, 0.9, 0.1, 0]];
export function dive(v, r, dir, t) {
  const b = v.b, an = way(DIVE, r, 1), hc = way(DIVE, r, 2), tk = way(DIVE, r, 3), st = way(DIVE, r, 4), sh = Math.sin(cl((r - 0.5) / 0.42, 0, 1) * PI), land = ss(0.42, 0.5, r) * (1 - ss(0.56, 0.66, r)), fl = Math.sin(t * 19) * 0.06 * st;
  turn(v, an, dir, hc, sh * 0.42); b.hips.position.set(0, 0.93, 0); b.hips.rotation.set(0.2 * tk, 0, 0); b.spine.rotation.set(0.75 * tk - 0.1 * st, 0.14 * sh, 0); b.chest.rotation.set(0.68 * tk - 0.16 * st, 0.18 * sh, 0); b.head.rotation.set(0.75 * tk - 0.55 * st, 0.4 * sh, 0);
  for (let i = 0; i < 2; i++) {
    const n = i ? 'R' : 'L', g = i ? -1 : 1, lag = i ? 0.86 : 1; b['leg' + n].rotation.set(-2.2 * tk * lag + (i ? 0.34 : 0.08) * st + fl * g, 0, g * (0.08 + 0.05 * st)); b['shin' + n].rotation.set(2.3 * tk * (i ? 0.92 : 1) + (i ? 0.75 : 0.28) * st, 0, 0); b['foot' + n].rotation.set(0.45 * tk + 0.85 * st, 0, 0);
    b['arm' + n].rotation.set(-1.0 * tk - 2.72 * st - 0.9 * land * (1 - st), 0, g * (-0.42 * tk - 0.2 * st)); b['fore' + n].rotation.set(-1.75 * tk * (1 - land) - 0.18 * st - 0.5 * land, 0, 0); b['hand' + n].rotation.set(-0.15 * st - 1.05 * land, 0, 0);
  }
}

// Летит из лапы спиной вперёд, лежит, поднимается. Возвращает, насколько тело сейчас не своё (0..1)
// Тело падает как стойка, которую толкнули: угол разгоняет тяжесть, таз опускается не быстрее свободного падения. Спружинить ему нечем
const fresh = () => ({ av: 0, hv: 0, down: false, w: 0, an: 0, hc: 0.93, yaw: 0, back: true, id: -1, q: Object.fromEntries(BONES.map((n) => [n, new Q()])), P: Object.fromEntries(BONES.map((n) => [n, [0, 0, 0]])) });
export function floored(v, g, dt, t) {
  const on = g.flung || g.down > 0, O = v.ov ||= fresh(); if (!on && O.w <= 0) return 0; const b = v.b, k = (s) => 1 - Math.exp(-dt * s), P = O.P, n = (f, p) => Math.sin(t * f + p) * Math.sin(t * f * 0.43 + p * 1.9), S = (q, x, y, z) => { const p = P[q]; p[0] = x; p[1] = y; p[2] = z; };
  if (on && O.w <= 0) { O.an = 0; O.hc = 0.93; O.yaw = v.hy; for (const q of BONES) O.q[q].copy(b[q].quaternion); } O.w = on ? Math.min(1, O.w + dt * 12) : g.roll > 0 ? 0 : Math.max(0, O.w - dt * 5); if (O.w <= 0) return 0; let an, hc, sp = 14;
  if (g.flung) {   // руки и ноги отстают от тела, которое швырнули за голову
    const f = g.flung.t; O.back = true; O.id = -2; O.yaw += wrap(g.yaw - O.yaw) * k(20); an = -0.35 - Math.min(1.15, f * 3.1); hc = mix(0.98, 0.72, ss(0, 0.5, f)); S('hips', 0.1, 0, n(9, 0) * 0.15); S('spine', 0.34, n(7, 1) * 0.2, 0); S('chest', 0.26, n(8, 2) * 0.25, 0); S('head', 0.5, n(6, 3) * 0.3, 0);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, N = i ? 'R' : 'L'; S('arm' + N, -1.75 + n(13, i * 3) * 0.6, 0, s * (0.35 + 0.35 * n(11, i))); S('fore' + N, -0.55 + n(15, i) * 0.4, 0, 0); S('hand' + N, 0.4, 0, 0); S('leg' + N, -0.95 + (i ? 0.45 : 0) + n(10, i * 2) * 0.4, 0, s * 0.22); S('shin' + N, 0.75 + (i ? 0.5 : 0) + n(12, i) * 0.35, 0, 0); S('foot' + N, 0.4, 0, 0); }
  } else if (g.down > 0) {
    if (O.id !== g.downAt) { O.id = g.downAt; O.back = O.id === undefined || Math.cos(wrap(g.fell - O.yaw)) < 0.35; O.to = g.fell + (O.back ? PI : 0); O.t = 0; O.s = Math.random() < 0.5 ? 1 : -1; O.down = false; O.hv = 0; O.av = cl(Math.hypot(g.vx || 0, g.vz || 0) * 0.55, 1.1, 3.2); }
    O.t += dt; O.yaw += wrap(O.to - O.yaw) * k(10); const p = 1 - g.down / g.downT, u = O.down ? ss(0.6, 1, p) : 0, lay = 1 - u, bump = Math.sin(PI * Math.min(1, u * 1.05)), hit = O.down ? Math.max(0, 1 - (O.t - O.at) * 2.6) : 0, wr = (0.35 + 0.65 * ss(0.15, 0.5, p)) * lay, s0 = O.s; sp = O.down ? 9 : 7;
    if (O.back) {   // на спине: воздух выбило, перекатывается на локоть, садится и встаёт
      an = -PI / 2 * lay * (1 - 0.1 * bump) - 0.05; hc = mix(0.93, 0.15, ss(0, 0.85, lay)) - 0.2 * bump * (1 - lay); S('hips', 0.1 * lay + 0.25 * bump, 0, n(2.3, 0) * 0.07 * wr); S('spine', 0.12 + 0.85 * bump + n(3.1, 1) * 0.12 * wr, s0 * 0.35 * bump, 0.1 * s0 * lay); S('chest', 0.05 + 0.5 * bump + hit * 0.3, s0 * 0.35 * bump, 0); S('head', 0.18 * lay + 0.35 * bump - hit * 0.5, n(1.7, 2) * 0.55 * lay, 0.12 * s0 * lay);
      for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, N = i ? 'R' : 'L', a = s === s0; S('arm' + N, a ? 0.85 * bump - 0.1 * lay : mix(-0.35, -0.9, wr) + n(2.7, i) * 0.2 * lay, 0, s * mix(-0.35, a ? 0.35 : -0.25, lay)); S('fore' + N, a ? -0.35 - 0.3 * wr : -0.5 - 1.05 * wr, 0, a ? 0 : -s * 0.4 * wr); S('hand' + N, -0.4 * bump, 0, 0); S('leg' + N, -0.12 * lay - 1.75 * bump - (a ? 0.75 * wr + n(2.1, 3) * 0.2 * lay : 0) - hit * 0.6, 0, s * (0.14 + 0.08 * lay)); S('shin' + N, 0.18 * lay + 2.05 * bump + (a ? 1.25 * wr : 0) + hit * 0.7, 0, 0); S('foot' + N, 0.5 * lay, 0, 0); }
    } else {   // ничком: ладони под грудь, отжался, подтянул колено
      an = PI / 2 * lay * (1 - 0.2 * bump) + 0.35 * bump; hc = mix(0.93, 0.135, ss(0, 0.8, lay)) - 0.12 * bump; S('hips', -0.05 * lay, 0, n(2.3, 0) * 0.06 * wr); S('spine', -0.08 * lay - 0.12 * wr + 0.4 * bump, 0, 0.12 * s0 * lay); S('chest', -0.12 * lay - 0.18 * wr + 0.2 * bump, 0, 0); S('head', -0.3 * lay - 0.25 * wr + hit * 0.4, s0 * 0.75 * lay * (1 - wr * 0.7), 0);
      for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, N = i ? 'R' : 'L', a = s === s0; S('arm' + N, mix(-0.2, a ? -2.3 : -1.0, lay) - 0.35 * bump + n(2.6, i) * 0.12 * lay, 0, s * mix(-0.4, a ? 0.1 : 0.35, lay)); S('fore' + N, -0.4 - (a ? 0.75 : 1.5) * wr, 0, 0); S('hand' + N, -0.9 * wr, 0, 0); S('leg' + N, -(a ? 1.7 : 1.1) * bump - (a ? 0.35 * wr : 0), 0, s * (0.12 + (a ? 0.25 * wr : 0))); S('shin' + N, 0.12 * lay + (a ? 2 : 1.5) * bump + (a ? 0.6 * wr : 0), 0, 0); S('foot' + N, 0.95 * lay, 0, 0); }
    }
  } else { an = O.back ? -0.1 : 0.15; hc = 0.93; for (const q of BONES) { const e = b[q].rotation; S(q, e.x, e.y, e.z); } }
  if (g.down > 0 && !g.flung && !O.down) {
    const s = O.back ? -1 : 1; O.av += (13.5 * Math.sin(Math.min(1.57, Math.abs(O.an) + 0.12))) * dt; O.an += s * O.av * dt; const y = mix(0.93, 0.15, 1 - Math.cos(Math.min(1.57, Math.abs(O.an)))); O.hv -= 9.81 * dt; O.hc = Math.max(0.14, Math.max(O.hc + O.hv * dt, Math.min(O.hc, y)));
    if (O.an * s >= 1.5 && O.hc < 0.19 || O.t > 0.9) { O.down = true; O.at = O.t; O.an = cl(O.an, -1.62, 1.62); O.av = 0; }
    O.an = cl(O.an, -1.62, 1.62);
  } else { O.an += (an - O.an) * k(sp); O.hc += (hc - O.hc) * k(sp + 2); } const w = ss(0, 1, O.w);
  for (const q of BONES) { const p = P[q]; O.q[q].slerp(q2.setFromEuler(E.set(p[0], p[1], p[2], b[q].rotation.order)), k(sp)); b[q].quaternion.slerp(O.q[q], w); }
  v.root.rotation.y = v.hy + wrap(O.yaw - v.hy) * w; b.hips.position.lerp(v1.copy(HIP), w); turn(v, O.an * w, 0, mix(b.hips.position.y, O.hc, w)); return w;
}

// ---------------------------------------------------------------- смерть
// Как лежит: на боку, на спине, ничком. Углы костей: таз, хребет, грудь, голова, руки и ноги (L - та сторона, что внизу), hy, hz - где таз
const LIES = {
  side: { hy: 0.15, hz: 0.18, hips: [0.62, 0.25, -1.32], spine: [0.3, 0.1, 0.16], chest: [0.24, 0.22, 0.2], head: [0.05, 0.3, -0.32], legL: [-1.05, 0, 0.12], shinL: [1.5, 0, 0], footL: [0.3, 0, 0], legR: [-0.42, 0, -0.08], shinR: [0.8, 0, 0], footR: [0.4, 0, 0], armL: [-0.95, 0, -0.75], foreL: [-1.05, 0, 0], handL: [-0.35, 0, 0], armR: [-1.5, 0, 0.55], foreR: [-0.35, 0, 0], handR: [0.3, 0, 0] },
  back: { hy: 0.135, hz: -0.2, hips: [-1.5, 0.12, 0.05], spine: [-0.06, 0.12, 0.1], chest: [-0.04, 0.12, 0.1], head: [0.05, 0.75, 0.2], legL: [-0.62, 0, 0.42], shinL: [1.2, 0, 0], footL: [0.35, 0, 0.2], legR: [-0.04, 0, -0.17], shinR: [0.1, 0, 0], footR: [0.55, 0, -0.3], armL: [-0.08, 0, 0.62], foreL: [-0.75, 0, 0.3], handL: [0.35, 0, 0], armR: [0.06, 0, 0.05], foreR: [-0.3, 0, -0.15], handR: [0.45, 0, 0] },
  front: { hy: 0.125, hz: 0.3, hips: [1.53, -0.08, -0.05], spine: [0.02, 0.05, 0.12], chest: [0, 0.1, 0.12], head: [-0.12, 1.05, 0.1], legL: [-0.12, 0, 0.36], shinL: [0.16, 0, 0], footL: [1.0, 0, 0], legR: [0.02, 0, -0.1], shinR: [0.06, 0, 0], footR: [1.05, 0, 0], armL: [-2.5, 0, 0.18], foreL: [-0.85, 0, 0], handL: [0.1, 0, 0], armR: [0.12, 0, 0.1], foreR: [-0.12, 0, -0.2], handR: [0.2, 0, 0] },
};
// рана всегда на виду: откушенный бок и плечо сверху, без головы - на спине или ничком
export const lies = (m) => { if (!m) return ['side', 1]; const e = (m.seed * 7919) % 1, up = m.side > 0 ? -1 : 1; return m.k === 'head' ? [e < 0.45 ? 'back' : e < 0.75 ? 'front' : 'side', m.side] : m.k === 'leg' ? [e < 0.55 ? 'back' : 'side', e < 0.55 ? -m.side : up] : m.k === 'half' ? [e < 0.6 ? 'back' : 'side', up] : m.k === 'arm' ? [e < 0.5 ? 'side' : 'back', up] : [e < 0.7 ? 'side' : 'back', up]; };
// Подгибаются колени, тело складывается и валится, голова ударяется последней. Дальше оно ещё несколько секунд вздрагивает
export function collapse(v, t, m, hung) {
  const [name, f] = lies(m); let T = LIES[name]; const b = v.b, q = hung ? 0.6 : 1, k1 = ss(0, 0.34 * q, t) ** 1.5, k2 = cl((t - 0.24 * q) / (0.42 * q), 0, 1) ** 2, hit = Math.max(0, t - 0.66 * q), bn = Math.exp(-hit * 9) * Math.sin(hit * 26) * 0.05 * (hit > 0 ? 1 : 0), w = (v.fw = Math.min(1, t / 0.12)), jk = t < 5 ? Math.max(0, Math.sin(t * 3.7) - 0.55) * (1 - t / 5) * k2 : 0, sw = (n) => (f > 0 ? n : n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n);
  const S = (n, a, x1 = 0) => { const o = sw(n), p = T[n], lay = n === 'hips' ? k2 + bn : k2; E.set(mix(a * k1, p[0], lay) + x1, p[1] * k2 * f, p[2] * lay * f, b[o].rotation.order); b[o].quaternion.slerp(q2.setFromEuler(E), w); };
  if (m && m.k === 'arm') T = { ...T, armR: [0, 0, 0], foreR: [0, 0, 0] };   // руки нет: то, что осталось у плеча, не тянется за пустой костью
  if (m && m.k === 'side') T = name === 'side' ? { ...T, armR: [-2.2, 0, 1], foreR: [-0.3, 0, 0], spine: [0.18, -0.25, 0.1], chest: [0.1, -0.3, 0.05] } : { ...T, armR: [-3.1, 0, 0.7], foreR: [-0.7, 0, 0] };   // рука закинута и не закрывает рану
  v1.set(0.05 * k2 * f, mix(0.93, mix(0.5, T.hy, k2), k1) + Math.abs(bn) * 0.3, mix(0, 0.12, k1) * (1 - k2) + T.hz * k2); b.hips.position.lerp(v1, w); const nod = mix(0, 0.45, ss(0.5, 0.75, t) * (1 - ss(0.75, 1.1, t)));
  S('hips', 0.12, jk * 0.05); S('spine', 0.42, -jk * 0.12); S('chest', 0.34, -jk * 0.1); S('head', 0.55, nod * (name === 'back' ? -0.6 : 0.5)); S('legL', -0.5, -jk * 0.25); S('shinL', 1.75, jk * 0.5); S('footL', 0.7); S('legR', -0.2, jk * 0.12 * Math.sin(t * 31)); S('shinR', 1.6); S('footR', 0.75); S('armL', 0.2, jk * 0.2 * Math.sin(t * 27)); S('foreL', -0.4); S('handL', -0.35, jk * 0.8); S('armR', 0.15); S('foreR', -0.5, -jk * 0.4); S('handR', 0);
  if (!hung && k2 > 0.02) settle(v, k2);
}
// Ничто не уходит под пол: сустав, который оказался ниже своей толщины, поднимается вместе с тем, что за ним
const CH = [['legL', 'shinL', 0.085], ['shinL', 'footL', 0.075], ['legR', 'shinR', 0.085], ['shinR', 'footR', 0.075], ['armL', 'foreL', 0.075], ['foreL', 'handL', 0.055], ['armR', 'foreR', 0.075], ['foreR', 'handR', 0.055]], TIP = [['footL', 0.004, -0.045, 0.15, 0.045], ['footR', -0.004, -0.045, 0.15, 0.045], ['handL', 0.04, -0.12, 0.02, 0.035], ['handR', -0.04, -0.12, 0.02, 0.035]];
const a0 = new V(), a1 = new V(), a2 = new V(), qp = new Q(), qr = new Q();
function lift(b, y, w) {   // повернуть кость b так, чтобы точка a1 поднялась до высоты y
  a2.copy(a1).sub(a0); const L = a2.length(), h = Math.hypot(a2.x, a2.z), up = Math.min(L * 0.98, y - a0.y); if (up <= a2.y || L < 1e-4) return; a1.copy(a2).divideScalar(L); const f = Math.sqrt(Math.max(1e-6, L * L - up * up)) / Math.max(1e-4, h); a2.set(a2.x * f, up, a2.z * f).divideScalar(L);
  qr.identity().slerp(q2.setFromUnitVectors(a1, a2), w); b.parent.getWorldQuaternion(qp); b.quaternion.premultiply(q2.copy(qp).invert().multiply(qr).multiply(qp)); b.updateWorldMatrix(false, true);
}
function settle(v, w) {
  v.root.updateMatrixWorld(true); const f = v.root.position.y, B = v.b;
  for (const [n, c, r] of CH) { a0.setFromMatrixPosition(B[n].matrixWorld); a1.setFromMatrixPosition(B[c].matrixWorld); if (a1.y < f + r) lift(B[n], f + r, w); }
  for (const [n, x, y, z, r] of TIP) { a0.setFromMatrixPosition(B[n].matrixWorld); a1.set(x, y, z).applyMatrix4(B[n].matrixWorld); if (a1.y < f + r) lift(B[n], f + r, w); }
}
