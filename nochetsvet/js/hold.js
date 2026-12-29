// Поза того, кого держат. Одна и та же для всех: по ней лапы находят тело, тело находит лапы, а глаза - своё место.
import * as THREE from '../vendor/three.min.js';
import { Spring, cl, ss, wrap } from './motion.js';
const V = THREE.Vector3, Q = THREE.Quaternion, E = new THREE.Euler(), mix = (a, b, t) => a + (b - a) * t, q0 = new Q(), PI = Math.PI;

// точка, за которую держат, в осях тела от его середины (x влево, y к голове, z вперёд)
const AT = { chest: () => [0, 0.32, 0], back: () => [0, 0.34, -0.04], arm: (s) => [s * 0.44, 0.8, 0.1], waist: () => [0, 0.06, 0], leg: (s) => [s * 0.1, -0.8, 0], drag: (s) => [s * 0.1, -0.8, 0] };
export const newHang = () => ({ g: new V(), o: new V(), c: new V(), q: new Q(), k: '', side: 1, w: 0, yaw: 0, p: 0, r: 0, swap: 0 });
// Где тело сейчас, a - доля такта. При перехвате точка плавно едет от старой к новой
export function hang(h, a, H) {
  const L = (p, q) => p + (q - p) * a, yaw = H.yaw = h.pyaw + wrap(h.yaw - h.pyaw) * a, p = H.p = L(h.pp, h.p), r = H.r = L(h.pr, h.r), rest = h.pb ?? p, A = AT[h.k](h.side); H.k = h.k; H.flip = h.flip; H.side = h.side; H.ph = h.ph; H.bite = h.bite;
  H.c.set(L(h.px, h.c[0]), L(h.py, h.c[1]), L(h.pz, h.c[2])); H.at = A; q0.setFromEuler(E.set(rest, yaw, 0, 'YXZ')); H.q.setFromEuler(E.set(p, yaw, r, 'YXZ')); H.g.set(...A).applyQuaternion(q0).add(H.c); H.o.set(A[0], A[1] + 0.95, A[2]).applyQuaternion(H.q).negate().add(H.g); H.w = ss(0, 0.2, h.t + (h.ph === 'pull' ? 0 : h.from ? 1 : 0)); return H;
}
// точка тела в мире: x влево, y от ступней, z вперёд
export const spotOf = (H, x, y, z, out) => out.set(x, y, z).applyQuaternion(H.q).add(H.o);
export const axisOf = (H, x, y, z, out) => out.set(x, y, z).applyQuaternion(H.q);

// Человек в чужих лапах. Кости считаются здесь, походка отключена
const Tg = [new V(), new V()], pole = new V();
export function dangle(v, g, a, dt) {
  const h = g.grip, H = hang(h, a, v.hang ||= newHang()), b = v.b, t = v.t, k = (s) => 1 - Math.exp(-dt * s), R = v.root, S = v.hs ||= { f: 0, lx: 0, lz: 0, pr: 0, pp: 0, tw: 0 }; R.position.copy(H.o); R.quaternion.copy(H.q); v.y = H.o.y; v.hy = v.yaw = H.yaw; v.fresh = true;
  const w = H.w, fight = S.f += ((h.live ? Math.max(h.fight, h.tug > 0.3 ? 1 : 0) : 0.75) - S.f) * k(7), low = h.k === 'drag' || h.k === 'leg', bt = h.bite || 0, n = (f, p) => Math.sin(t * f + p) * Math.sin(t * f * 0.41 + p * 1.7);
  // ноги и руки отстают от качания: тело ушло, они догоняют
  S.lx += (-h.vr * 0.16 - S.lx) * k(6); S.lz += (h.vp * 0.16 - S.lz) * k(6); const kick = 0.25 + fight * 0.75, f1 = 7.2;
  v.pivot.position.set(0, 0, 0); v.pivot.rotation.set(0, 0, 0); b.hips.position.set(0, 0.925, 0); b.hips.rotation.set(0, n(2.1, 1) * 0.08 * kick, 0);
  const arch = h.k === 'waist' ? 0.34 : h.k === 'back' ? -0.16 : h.k === 'leg' ? -0.12 : h.k === 'drag' ? (h.flip > 0 ? -0.3 : 0.22) : -0.05; b.spine.rotation.set(arch * w + S.lz * 0.25 + n(5.1, 2) * 0.1 * kick, n(4.3, 0) * 0.16 * kick, S.lx * 0.25); b.chest.rotation.set(arch * 0.6 * w - bt * 0.25 + n(6.1, 5) * 0.08 * kick, n(3.7, 3) * 0.2 * kick, S.lx * 0.2);
  b.head.rotation.set(low ? mix(0.1, h.k === 'drag' ? (h.flip > 0 ? -0.8 : 0.75) : 0.4, w) : -bt * 0.5 + n(3.1, 4) * 0.12, n(2.9, 7) * 0.3 * (1 - bt), bt * 0.45 * h.side);
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, N = i ? 'R' : 'L', hold = low && s === h.side, c = Math.sin(t * f1 + i * PI + n(1.3, i)), up = Math.max(0, c);
    if (hold) { b['leg' + N].rotation.set(-0.05, 0, 0); b['shin' + N].rotation.set(0.06, 0, 0); b['foot' + N].rotation.set(0.75, 0, 0); }
    else if (low) { b['leg' + N].rotation.set(-0.75 - c * 0.55 * kick, 0, s * 0.22); b['shin' + N].rotation.set(1.25 + c * 0.6 * kick, 0, 0); b['foot' + N].rotation.set(0.35, 0, 0); }
    else { b['leg' + N].rotation.set(-0.2 - S.lz - c * 0.5 * kick * w, 0, s * 0.07 - S.lx); b['shin' + N].rotation.set(0.42 + up * 0.85 * kick * w + Math.max(0, S.lz) * 0.6, 0, 0); b['foot' + N].rotation.set(0.62, 0, 0); }
  }
  // грудь в осях тела, от неё тянутся руки
  const qH = b.hips.quaternion; v.pS.copy(b.spine.position).applyQuaternion(qH).add(b.hips.position); v.qS.copy(qH).multiply(b.spine.quaternion); v.pC.copy(b.chest.position).applyQuaternion(v.qS).add(v.pS); v.qC.copy(v.qS).multiply(b.chest.quaternion); v.pH.copy(b.head.position).applyQuaternion(v.qC).add(v.pC);
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, T = Tg[i], j = n(9.3, i * 3) * 0.05 * kick, mineArm = s === h.side; let K = 'fist';
    if (h.k === 'chest') { T.set(s * (0.235 - 0.05 * fight), 1.2 + j + 0.2 * fight, 0.27 + 0.1 * fight + n(6.7, i) * 0.03); if (bt > 0.05) { T.set(s * 0.13, 1.5 + j, 0.36 - bt * 0.08); K = 'push'; } }
    else if (h.k === 'back') { T.set(s * 0.2, 1.24 + j, 0.2); }
    else if (h.k === 'arm') { if (mineArm) { T.set(s * 0.44, 1.76, 0.1); K = 'limp'; } else { T.set(-s * 0.12, 1.57 + j, 0.36); if (bt > 0.05) { T.set(s * 0.12, 1.5 + j, 0.4); K = 'push'; } } }
    else if (h.k === 'waist') { T.set(s * 0.15, 1.02 + j, 0.24); if (bt > 0.05) { T.set(s * 0.1, 1.55 + j, 0.38); K = 'push'; } }
    else if (h.k === 'leg') { T.set(s * (0.24 + n(3.3, i) * 0.08), 2.0 + j, 0.16 + n(4.1, i * 2) * 0.16); K = 'open'; if (bt > 0.05) { T.set(s * 0.14, 1.75, 0.34); K = 'push'; } }
    else { const q = (t * 1.5 + i * 0.5) % 1; T.set(s * 0.3, 1.52 + 0.42 * (q < 0.35 ? ss(0, 0.35, q) : 1 - ss(0.35, 1, q)), h.flip * (0.05 - (q < 0.35 ? 0.12 * Math.sin(q / 0.35 * PI) : -0.05))); K = 'claw'; }
    pole.set(s * 0.9, h.k === 'leg' || h.k === 'drag' ? 0.2 : -0.7, -0.35); v.arms[i].reach(v.pC, v.qC, T, pole, 1); if (K === 'limp') b['hand' + N1(i)].rotation.set(0.5, 0, 0); const P = (v.hp ||= [{ p: new V(), f: new V(), n: new V() }, { p: new V(), f: new V(), n: new V() }])[i]; P.K = K; P.pole = null; P.p.copy(T).applyQuaternion(H.q).add(H.o);
    // куда смотрят пальцы и ладонь: держится за лапу, упирается в морду, скребёт пол
    if (K === 'push') { P.f.set(0, 0.85, 0.5); P.n.set(0, -0.3, 1); } else if (K === 'claw') { P.f.set(0, 1, h.flip * 0.15); P.n.set(0, 0, h.flip); } else if (K === 'open') { P.f.set(s * 0.2, 1, 0.1); P.n.set(-s, 0, 0.3); } else if (K === 'limp') { P.f.set(0.1, 1, 0.2); P.n.set(-s, 0, 0.2); } else if (h.k === 'waist') { P.f.set(-s * 0.7, -0.5, 0.2); P.n.set(-s * 0.3, -0.2, -1); } else { P.f.set(-s * 0.15, 0.35, 0.9); P.n.set(-s, 0, 0); }
    P.f.applyQuaternion(H.q).normalize(); P.n.applyQuaternion(H.q).normalize();
  }
  Object.assign(v.p, { act: 0, thr: 0, air: 0, hurt: 0, sn: 0 }); return H;
}
// куда смотрит голова в каждом хвате, от оси тела: наклон вниз и поворот
export const gaze = (h, H) => (h.k === 'chest' ? [-0.3, 0] : h.k === 'back' ? [0.3, 0] : h.k === 'arm' ? [-0.2, 0.75 * h.side] : h.k === 'waist' ? [-0.02, 0] : h.k === 'leg' ? [H.flip > 0 ? 0.62 : 0.2, 0] : [H.flip > 0 ? -0.95 : 0.95, 0]);

// ---------------------------------------------------------------- укрытия
// Крышка ящика, в котором сидит тот, чьими глазами смотрим: где ящик, в какую сторону она открывается и на какой угол. Пишет nook.js, читают руки
export const LID = { on: false, x: 0, z: 0, side: 0, ang: 0 }, HL = 0.435;
// Тело в укрытии строится от глаз: камера стоит там, где сказала игра, а голова, грудь и таз ложатся под неё.
// Под верстаком и под лодкой человек лежит и ползёт по-пластунски: кисть ложится на доску и стоит на месте в мире, пока тело подтягивается через неё, потом идёт другая.
const HIPY = 0.105, STRIDE = 0.42, EYE = new V(0, 0.135, 0.1), YA = new V(0, 1, 0), sh = new V(), tg = new V(), up = new V(), jv = new V(), dv = new V(), ev = new V(), ov = new V(), qR = new Q(), qI = new Q(), qW = new Q();
const hand = () => ({ p: new V(), a: new V(), s: 1, up: false, u0: 0, n: -1, fw: 0, sync: false }), part = () => ({ p: new V(), f: new V(), n: new V(), pole: null, K: 'flat' });
const newStow = () => ({ h: null, fresh: true, sy: 0, dir: 0, par: 0, u: 0, n: 0, mv: 0, idle: 0, roll: new Spring(2.3, 0.7), dip: new Spring(3.4, 0.5), hd: [hand(), hand()], lg: [0, 0], cam: { roll: 0, y: 0, pitch: 0 } });
// куда локтю можно: вниз, пока он не упрётся в доски, дальше наружу и вверх. Всё в осях тела; lim - высота досок вдоль up
function elbow(L, J, W, s, lim, want, out) {
  dv.subVectors(W, J); const d = cl(dv.length(), 0.05, (L.l1 + L.l2) * 0.998); dv.normalize(); const ca = cl((L.l1 * L.l1 + d * d - L.l2 * L.l2) / (2 * L.l1 * d), -1, 1), r = L.l1 * Math.sqrt(1 - ca * ca), ud = up.dot(dv), m = Math.sqrt(Math.max(1e-4, 1 - ud * ud));
  ev.copy(up).addScaledVector(dv, -ud).multiplyScalar(-1 / m); ov.crossVectors(dv, ev); if (ov.x * s < 0) ov.negate(); const top = up.dot(J) + ud * L.l1 * ca, c = Math.min(want, cl((top - lim) / Math.max(1e-4, r * m), -1, 1)); return out.copy(ev).multiplyScalar(c).addScaledVector(ov, Math.sqrt(1 - c * c));
}
// точка на досках, куда можно положить ладонь: не за край полки, не в ножку, не сквозь борт лодки
function onto(c, boat, p) {
  if (boat) { const a = c.yaw || 0, ca = Math.cos(a), sa = Math.sin(a), x = p.x - c.x, z = p.z - c.z, u = (x * ca - z * sa) / 1.5, w = (x * sa + z * ca) / 0.56, q = Math.hypot(u, w); if (q > 1) { const U = u / q * 1.5, Wd = w / q * 0.56; p.x = c.x + U * ca + Wd * sa; p.z = c.z - U * sa + Wd * ca; } return; }
  const along = c.x1 - c.x0 > c.z1 - c.z0; p.x = cl(p.x, c.x0 + (along ? 0.16 : 0.24), c.x1 - (along ? 0.16 : 0.24)); p.z = cl(p.z, c.z0 + (along ? 0.24 : 0.16), c.z1 - (along ? 0.24 : 0.16));
}
function prone(v, g, dt, yaw, pitch, ex, ey, ez, S) {
  const h = g.hid, c = h.c, b = v.b, R = v.root, t = v.t, k = (s) => 1 - Math.exp(-dt * s), boat = h.k === 'boat', fl = boat ? 0 : 0.28, on = h.ph === 'on';
  // тело лежит вдоль длинной стороны верстака или вдоль киля, но от взгляда не отстаёт больше, чем гнётся шея: иначе в кадр лезет собственное плечо
  const w = c.x1 - c.x0, dp = c.z1 - c.z0, ax = boat ? (c.yaw || 0) + PI / 2 : w > dp ? PI / 2 : 0, dev = boat ? 0.15 : cl((Math.min(w, dp) / 2 - 0.3) * 0.9, 0.15, 1.1);
  if (S.fresh) { S.dir = Math.abs(wrap(yaw - ax)) > PI / 2 ? PI : 0; S.sy = ax + S.dir + cl(wrap(yaw - ax - S.dir), -dev, dev); } else if (Math.abs(wrap(yaw - ax - S.dir)) > PI / 2 + 0.25) S.dir = PI - S.dir;
  S.sy += cl(wrap(yaw - cl(wrap(yaw - ax - S.dir - cl(wrap(yaw - ax - S.dir), -dev, dev)), -0.8, 0.8) - S.sy) * k(7), -4.5 * dt, 4.5 * dt); const hy = wrap(yaw - S.sy);
  // ход: одно подтягивание на каждые 0,42 м, как считает игра; на каждом подтягивании тянет другая рука
  const vx = (g.x - g.px) * 60, vz = (g.z - g.pz) * 60, sp = Math.hypot(vx, vz), go = on && sp > 0.04, u = cl((h.crawl || 0) / STRIDE, 0, 1); if (u < S.u - 0.3) { S.par ^= 1; S.n++; } S.u = u; S.mv += ((go ? 1 : 0) - S.mv) * k(go ? 12 : 5); S.idle = go ? 0 : S.idle + dt;
  const pull = Math.sin(PI * u) * S.mv, ps = S.par ? -1 : 1, rho = S.roll.to(-ps * 0.11 * pull, dt), br = Math.sin(t * (h.hush ? 0 : 2.4 + h.fear * 2)) * (h.hush ? 0 : 0.01 + 0.012 * h.fear);
  // шея запрокинута, грудь приподнята ровно настолько, чтобы глаза были на своей высоте, а таз лежал на досках
  const E0 = ey - fl - HIPY; let A = cl(0.95 + pitch * 0.5, 0.55, 1.25); if (E0 < 0.135 * Math.sin(A) - 0.1 * Math.cos(A)) A = Math.asin(cl(E0 / 0.168, -0.9, 1)) + 0.6375; const r = E0 - (0.135 * Math.sin(A) - 0.1 * Math.cos(A)); let a1 = cl(r / 0.7, 0, 0.5); a1 = cl(a1 + (r - 0.19 * Math.sin(a1) - 0.23 * Math.sin(2.2 * a1)) / 0.7, 0, 0.6); const a2 = a1 * 1.2 + br;
  qR.setFromEuler(E.set(PI / 2, S.sy, 0, 'YXZ')).multiply(q0.setFromAxisAngle(YA, rho)); qI.copy(qR).invert(); R.quaternion.copy(qR); v.pivot.position.set(0, 0, 0); v.pivot.rotation.set(0, 0, 0);
  b.hips.position.set(0, 0.925, 0); b.hips.rotation.set(0, 0, ps * 0.05 * pull); b.spine.rotation.set(-a1, -rho * 0.4, -cl(hy, -1, 1) * 0.1 - ps * 0.07 * pull); b.chest.rotation.set(-a2, -rho * 0.5, -cl(hy, -1, 1) * 0.14 + 0.2 * (S.hd[0].fw - S.hd[1].fw));
  const qH = b.hips.quaternion; v.pS.copy(b.spine.position).applyQuaternion(qH).add(b.hips.position); v.qS.copy(qH).multiply(b.spine.quaternion); v.pC.copy(b.chest.position).applyQuaternion(v.qS).add(v.pS); v.qC.copy(v.qS).multiply(b.chest.quaternion); v.pH.copy(b.head.position).applyQuaternion(v.qC).add(v.pC);
  // голова смотрит туда же, куда глаза, насколько гнётся шея; от неё всё тело встаёт на место
  qW.setFromEuler(E.set(PI / 2 - A, S.sy + cl(hy, -1.3, 1.3), -rho * 0.5, 'YXZ')); b.head.quaternion.copy(q0.copy(qR).multiply(v.qC).invert().multiply(qW)); R.position.copy(v.pH).applyQuaternion(qR).add(jv.copy(EYE).applyQuaternion(qW)).negate(); R.position.x += ex; R.position.y += ey; R.position.z += ez;
  v.y = fl; v.hy = v.yaw = S.sy; up.set(0, 1, 0).applyQuaternion(qI); const lim = fl + 0.055 - R.position.y;
  // ноги: та, что напротив тянущей руки, толкается, другая подтягивает колено вбок
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, n = N1(i), f = (S.lg[i] += ((0.06 + 0.94 * S.mv * (S.par === i ? ss(0.05, 0.9, u) : 1 - ss(0.05, 0.9, u))) - S.lg[i]) * k(9)); tg.set(s * (0.11 + 0.27 * f), 0.925 - 0.8 + 0.37 * f, 0.03); jv.set(s, 0.25 + 0.3 * f, 0.1 - 0.25 * f); v.legs[i].reach(b.hips.position, qH, tg, jv); b['foot' + n].rotation.set(0.95 - 0.3 * f, 0, 0); }
  // руки
  const fx = Math.sin(S.sy), fz = Math.cos(S.sy), lx = fz, lz = -fx, mdx = go ? vx / sp : fx, mdz = go ? vz / sp : fz, lead = go ? Math.min(1, sp / 0.3) : 0, wy = fl + 0.03, lkx = Math.sin(yaw), lkz = Math.cos(yaw); v.hush = (v.hush || 0) + ((h.hush ? 1 : 0) - (v.hush || 0)) * k(7); const HP = v.hp ||= [part(), part()], tr = h.fear * Math.sin(t * 41) * 0.0016;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, D = S.hd[i], O = S.hd[1 - i], n = N1(i), Ab = b['arm' + n], P = HP[i]; P.pole = P.pl ||= [0, 0, 0]; Ab.position.copy(v.sh0[i]); Ab.position.y += D.fw * 0.07; jv.copy(Ab.position).applyQuaternion(v.qC).add(v.pC); sh.copy(jv).applyQuaternion(qR).add(R.position);
    // куда ляжет кисть: на ходу - вперёд по движению, в покое - перед плечом
    let rf = go ? 0.37 + (mdx * fx + mdz * fz) * 0.23 * lead : 0.45, rl = go ? -0.02 + (mdx * lx + mdz * lz) * s * 0.2 * lead : -0.03; rf = cl(rf, 0.1, 0.6); rl = cl(rl, -0.1, 0.3); tg.set(sh.x + fx * rf + lx * s * rl, 0, sh.z + fz * rf + lz * s * rl); onto(c, boat, tg); const tx = tg.x, tz = tg.z;
    if (S.fresh) { D.p.set(tx, wy, tz); D.up = false; D.s = 1; D.n = -1; }
    if (!D.up) {
      const px = D.p.x - sh.x, pz = D.p.z - sh.z, pf = px * fx + pz * fz, pl = (px * lx + pz * lz) * s, far = Math.hypot(px, pz), busy = O.up && O.s < 0.6, late = far > 0.66 || pf < 0.04 || pl < -0.16 || pl > 0.34, turn = go && S.par !== i && D.n !== S.n && u < 0.7, rest = !go && S.idle > 0.45 && Math.hypot(D.p.x - tx, D.p.z - tz) > 0.1;
      if ((turn || rest || late) && (!busy || far > 0.72)) { D.up = true; D.s = 0; D.a.copy(D.p); D.u0 = u; D.n = go ? S.n : -1; D.sync = turn; }
    }
    if (D.up) { D.s = Math.min(1, Math.max(D.s + dt / (D.sync ? 0.75 : 0.3), D.sync && go ? (u >= D.u0 ? (u - D.u0) / 0.8 : 1) : 0)); const e = D.s * D.s * (3 - 2 * D.s), arc = Math.sin(PI * D.s ** 0.8); D.p.set(mix(D.a.x, tx, e) + lx * s * 0.05 * arc, wy + 0.065 * arc, mix(D.a.z, tz, e) + lz * s * 0.05 * arc); if (D.s >= 1) { D.up = false; D.p.y = wy; S.dip.v -= 0.22 * S.mv; } }
    const px = D.p.x - sh.x, pz = D.p.z - sh.z, pf = px * fx + pz * fz, pd = Math.hypot(px, pz) || 1, lift = D.up ? Math.sin(PI * D.s) : 0; D.fw += (cl((pf - 0.3) / 0.3, 0, 1) - D.fw) * k(10);
    P.p.copy(D.p); P.K = D.up ? 'limp' : go && S.par === i ? 'claw' : 'flat'; P.f.set(fx * 0.8 + px / pd * 0.5 - lx * s * 0.28, 0.03 - 0.4 * lift, fz * 0.8 + pz / pd * 0.5 - lz * s * 0.28); P.n.set(-fx * 0.35 * lift, -1, -fz * 0.35 * lift);
    const hu = i ? v.hush * (1 - S.mv) : 0; if (hu > 0.02) { P.p.lerp(tg.set(ex + lkx * 0.17 - lkz * 0.05, ey - 0.15, ez + lkz * 0.17 + lkx * 0.05), hu); P.f.lerp(tg.set(lkz * 0.9 + lkx * 0.2, 0.25, -lkx * 0.9 + lkz * 0.2), hu); P.n.lerp(tg.set(-lkx, 0, -lkz), hu); if (hu > 0.4) P.K = 'limp'; }
    P.p.y += tr; P.f.normalize(); P.n.normalize(); tg.copy(P.p).sub(R.position).applyQuaternion(qI); elbow(v.arms[i], jv, tg, s, lim, 0.8, ov); P.pole[0] = ov.x; P.pole[1] = ov.y; P.pole[2] = ov.z; v.arms[i].reach(v.pC, v.qC, tg, ov, 1); b['hand' + n].rotation.set(-0.25, 0, 0);
  }
  // голове достаётся крен на тянущую руку и толчок, когда ладонь ложится на доски
  const C = S.cam; C.roll = -rho * 0.55; C.y = cl(S.dip.to(0, dt), -0.02, 0.012) + 0.008 * pull; C.pitch = -0.02 * pull;
}
// Тело в укрытии: под верстаком и под лодкой человек лежит, в ящике и в сене сидит, подтянув колени. Глаза в точке ex,ey,ez, взгляд yaw и pitch
export function stow(v, g, a, dt, yaw, ex, ey, ez, pitch = 0) {
  const h = g.hid, S = v.st ||= newStow(); v.t += dt; S.fresh = S.h !== h; S.h = h; v.fresh = true; v.root.visible = true; v.vel.x = v.vel.z = 0; Object.assign(v.p, { act: 0, thr: 0, air: 0, sn: 0 });
  if (h.k === 'table' || h.k === 'boat') prone(v, g, dt, yaw, pitch, ex, ey, ez, S); else sit(v, g, dt, yaw, ex, ey, ez, pitch);
}
function sit(v, g, dt, yaw, ex, ey, ez, pitch) {
  const h = g.hid, b = v.b, R = v.root, t = v.t, prone = false, d = ss(1.55, 0.85, ey), k = (s) => 1 - Math.exp(-dt * s); if (v.sy === undefined || h !== v.sh) { v.sh = h; v.sy = yaw; } const dy = wrap(yaw - v.sy), over = Math.abs(dy) - 0.5; if (over > 0) v.sy += Math.sign(dy) * over * k(7);
  const br = Math.sin(t * (h.hush ? 0 : 2.4 + h.fear * 2)) * (h.hush ? 0 : 0.012 + 0.012 * h.fear), tr = h.fear * Math.sin(t * 41) * 0.0016; v.hy = v.yaw = v.sy; qR.setFromEuler(E.set(0.12 * d, v.sy, 0, 'YXZ')); R.quaternion.copy(qR);
  v.pivot.position.set(0, 0, 0); v.pivot.rotation.set(0, 0, 0); b.hips.position.set(0, 0.925, 0); b.hips.rotation.set(0, 0, 0); b.spine.rotation.set(0.3 * d, 0, 0); b.chest.rotation.set(0.2 * d + br, 0, 0);
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, N = N1(i); b['leg' + N].rotation.set(-2.15 * d, 0, s * 0.2); b['shin' + N].rotation.set(2.45 * d, 0, 0); b['foot' + N].rotation.set(0, 0, 0); }
  const qH = b.hips.quaternion; v.pS.copy(b.spine.position).applyQuaternion(qH).add(b.hips.position); v.qS.copy(qH).multiply(b.spine.quaternion); v.pC.copy(b.chest.position).applyQuaternion(v.qS).add(v.pS); v.qC.copy(v.qS).multiply(b.chest.quaternion); v.pH.copy(b.head.position).applyQuaternion(v.qC).add(v.pC);
  // голова смотрит туда же, куда глаза, и тело садится под неё: плечи и грудь остаются позади глаз, как у живого, а не вылезают в кадр
  qW.setFromEuler(E.set(cl(-pitch, -0.7, 1.15), v.sy + cl(dy, -1.2, 1.2), 0, 'YXZ')); b.head.quaternion.copy(q0.copy(qR).multiply(v.qC).invert().multiply(qW)); R.position.copy(v.pH).applyQuaternion(qR).add(jv.copy(EYE).applyQuaternion(qW)).negate(); R.position.x += ex; R.position.y += ey; R.position.z += ez; v.y = R.position.y;
  // руки: на коленях, на краю, когда выглядывает, и на рту, когда не дышит
  const sy = Math.sin(v.sy), cy = Math.cos(v.sy), look = [Math.sin(yaw), Math.cos(yaw)], pk = h.peek || 0; v.hush = (v.hush || 0) + ((h.hush ? 1 : 0) - (v.hush || 0)) * k(7); const HP = v.hp ||= [part(), part()];
  // ящик: ладони на краю стенки, когда перелезает и выглядывает; правая берёт край крышки, откидывает её и опускает за собой
  const crate = h.k === 'crate' && LID.on, s0 = h.t / h.T, io = h.ph !== 'on', inn = h.ph === 'in', dx = Math.sin(LID.side), dz = Math.cos(LID.side), rx = dz, rz = -dx, fl = cy * rx - sy * rz < 0 ? -1 : 1, lat = cl((ex - LID.x) * rx + (ez - LID.z) * rz, -0.24, 0.24), ca = Math.cos(LID.ang), sa = Math.sin(LID.ang), sg = (ex - LID.x) * dx + (ez - LID.z) * dz < 0.44 ? 1 : -1;
  const rim = !crate ? 0 : io ? (inn ? 1 - ss(0.86, 1, s0) : ss(0, 0.2, s0)) : ss(0.05, 0.5, pk), lidw = crate && io ? cl(1 - ss(0.2, 0.34, s0) + ss(inn ? 0.6 : 0.68, inn ? 0.72 : 0.78, s0), 0, 1) * (inn ? 1 : ss(0, 0.12, s0)) : 0;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, P = HP[i], L = (f, l, y) => P.p.set(ex + sy * f + cy * l * s, y, ez + cy * f - sy * l * s), hu = i ? v.hush : 0;
    P.pole = P.pl ||= [0, 0, 0]; P.pole[0] = s * 0.85; P.pole[1] = -0.75; P.pole[2] = -0.25; L(0.27, 0.15, ey - 0.3 + br); if (d > 0.01) { const N = N1(i); tg.copy(b['shin' + N].position).applyQuaternion(b['leg' + N].quaternion).add(b['leg' + N].position).add(b.hips.position).applyQuaternion(qR).add(R.position); tg.x += -sy * 0.05 + cy * s * 0.015; tg.y += 0.065; tg.z += -cy * 0.05 - sy * s * 0.015; P.p.lerp(tg, d); } P.K = 'limp'; P.f.set(sy - cy * 0.4 * s, -0.5, cy + sy * 0.4 * s); P.n.set(-sy * 0.4, -1, -cy * 0.4);
    if (crate) {
      if (rim > 0.01) { const l = lat + fl * s * (io ? 0.19 : 0.27); P.p.lerp(pole.set(LID.x + dx * 0.455 + rx * l, 1.005, LID.z + dz * 0.455 + rz * l), rim); P.f.lerp(pole.set(dx * sg, -0.35, dz * sg), rim); P.n.lerp(pole.set(0, -1, 0), rim); if (rim > 0.4) P.K = 'fist'; P.pole[0] = s * (io ? 0.9 : 0.55); P.pole[1] = io ? -0.3 - 0.5 * (1 - rim) : -0.9; P.pole[2] = -0.3; }
      if (i && lidw > 0.01) { const e = HL * 2 - 0.03, l = lat + fl * s * 0.1; P.p.lerp(pole.set(LID.x + dx * (e * ca - HL) + rx * l, 0.955 + e * sa, LID.z + dz * (e * ca - HL) + rz * l), lidw); P.f.lerp(pole.set(dx * ca * sg, sa * sg + 0.15, dz * ca * sg), lidw); P.n.lerp(pole.set(-dx * sa, ca, -dz * sa), lidw); P.K = 'fist'; }
    } else if (pk > 0.05) { pole.set(ex + look[0] * 0.3 + look[1] * 0.16 * s, ey - 0.13, ez + look[1] * 0.3 - look[0] * 0.16 * s); P.p.lerp(pole, pk); P.f.lerp(pole.set(look[0] + look[1] * 0.5 * s, 0.25, look[1] - look[0] * 0.5 * s), pk); P.n.lerp(pole.set(look[1] * s, -0.2, -look[0] * s), pk); }
    if (hu > 0.02) { P.p.lerp(pole.set(ex + look[0] * 0.17 - look[1] * 0.05, ey - 0.15, ez + look[1] * 0.17 + look[0] * 0.05), hu); P.f.lerp(pole.set(look[1] * 0.9 + look[0] * 0.2, 0.25, -look[0] * 0.9 + look[1] * 0.2), hu); P.n.lerp(pole.set(-look[0], 0, -look[1]), hu); if (hu > 0.4) P.K = 'limp'; }
    P.p.y += tr; P.f.normalize(); P.n.normalize();
  }
}
const N1 = (i) => (i ? 'R' : 'L');
