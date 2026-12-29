// Поза того, кого держат. Одна и та же для всех: по ней лапы находят тело, тело находит лапы, а глаза - своё место.
import * as THREE from '../vendor/three.min.js';
import { ss, wrap } from './motion.js';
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

// Тело в укрытии: под верстаком и под лодкой человек лежит на локтях, в ящике и в сене сидит, подтянув колени
export function stow(v, g, a, dt, yaw, ex, ey, ez) {
  const h = g.hid, b = v.b, R = v.root, t = v.t += dt, prone = h.k === 'table' || h.k === 'boat', d = ss(1.55, prone ? 0.6 : 0.85, ey), k = (s) => 1 - Math.exp(-dt * s); if (v.sy === undefined || h !== v.sh) { v.sh = h; v.sy = yaw; } const dy = wrap(yaw - v.sy), over = Math.abs(dy) - 0.5; if (over > 0) v.sy += Math.sign(dy) * over * k(7);
  const br = Math.sin(t * (h.hush ? 0 : 2.4 + h.fear * 2)) * (h.hush ? 0 : 0.012 + 0.012 * h.fear), tr = h.fear * Math.sin(t * 41) * 0.0016; v.y = R.position.y; v.hy = v.yaw = v.sy; v.fresh = true; R.quaternion.setFromEuler(E.set(prone ? 1.38 * d : 0.12 * d, v.sy, 0, 'YXZ')); R.position.copy(pole.set(0, prone ? 1.6 : 1.56 + br, prone ? 0.11 - 0.25 * d + br : 0.11).applyQuaternion(R.quaternion)).negate(); R.position.x += ex; R.position.y += ey; R.position.z += ez; R.visible = true;
  v.pivot.position.set(0, 0, 0); v.pivot.rotation.set(0, 0, 0); b.hips.position.set(0, 0.925, 0); b.hips.rotation.set(0, 0, 0); b.spine.rotation.set(prone ? -0.2 * d : 0.3 * d, 0, 0); b.chest.rotation.set(prone ? -0.16 * d : 0.2 * d, 0, 0); b.head.rotation.set(prone ? -0.9 * d : -0.4 * d, 0, 0);
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, N = N1(i); b['leg' + N].rotation.set(prone ? 0 : -2.15 * d, 0, s * (prone ? 0.12 : 0.2)); b['shin' + N].rotation.set(prone ? 0.1 : 2.45 * d, 0, 0); b['foot' + N].rotation.set(prone ? 0.9 * d : 0, 0, 0); }
  const qH = b.hips.quaternion; v.pS.copy(b.spine.position).applyQuaternion(qH).add(b.hips.position); v.qS.copy(qH).multiply(b.spine.quaternion); v.pC.copy(b.chest.position).applyQuaternion(v.qS).add(v.pS); v.qC.copy(v.qS).multiply(b.chest.quaternion); v.pH.copy(b.head.position).applyQuaternion(v.qC).add(v.pC);
  // руки: на полу у лица, на краю, когда выглядывает, и на рту, когда не дышит
  const sy = Math.sin(v.sy), cy = Math.cos(v.sy), look = [Math.sin(yaw), Math.cos(yaw)], pk = h.peek || 0, fl = prone ? (h.k === 'table' ? 0.29 : 0.02) : 0; v.hush = (v.hush || 0) + ((h.hush ? 1 : 0) - (v.hush || 0)) * k(7);
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, P = (v.hp ||= [{ p: new V(), f: new V(), n: new V() }, { p: new V(), f: new V(), n: new V() }])[i], L = (f, l, y) => P.p.set(ex + sy * f + cy * l * s, y, ez + cy * f - sy * l * s), hu = i ? v.hush : 0;
    if (prone) { L(0.27 + i * 0.05, 0.15, Math.max(fl + 0.05, ey - 0.3)); P.pole = [s * 0.95, -0.25, 0.55]; P.K = 'flat'; P.f.set(sy - cy * 0.3 * s, 0.05, cy + sy * 0.3 * s); P.n.set(0, -1, 0); } else { P.pole = null; L(0.27, 0.15, ey - 0.3 + br); P.K = 'limp'; P.f.set(sy - cy * 0.4 * s, -0.5, cy + sy * 0.4 * s); P.n.set(-sy * 0.4, -1, -cy * 0.4); }
    if (pk > 0.05 && !prone) { q0.identity(); pole.set(ex + look[0] * 0.3 + look[1] * 0.17 * s, h.c.h + 0.02, ez + look[1] * 0.3 - look[0] * 0.17 * s); P.p.lerp(pole, pk); P.K = 'fist'; P.f.lerp(pole.set(look[0], 0.1, look[1]), pk); }
    if (hu > 0.02) { P.p.lerp(pole.set(ex + look[0] * 0.17 - look[1] * 0.05, ey - 0.15, ez + look[1] * 0.17 + look[0] * 0.05), hu); P.f.lerp(pole.set(look[1] * 0.9 + look[0] * 0.2, 0.25, -look[0] * 0.9 + look[1] * 0.2), hu); P.n.lerp(pole.set(-look[0], 0, -look[1]), hu); if (hu > 0.4) P.K = 'limp'; }
    P.p.y += tr; P.f.normalize(); P.n.normalize();
  }
}
const N1 = (i) => (i ? 'R' : 'L');
