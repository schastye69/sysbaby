// Поза того, кого держат. Одна и та же для всех: по ней лапы находят тело, тело находит лапы, а глаза - своё место.
import * as THREE from '../vendor/three.min.js';
import { Spring, cl, ss, wrap } from './motion.js';
import { LEAF, LOCK, UNDER, leafAt, way } from './cover.js';
const V = THREE.Vector3, Q = THREE.Quaternion, E = new THREE.Euler(), mix = (a, b, t) => a + (b - a) * t, q0 = new Q(), PI = Math.PI;

// точка, за которую держат, в осях тела от его середины (x влево, y к голове, z вперёд)
const AT = { head: () => [0, 0.7, 0.02], chest: () => [0, 0.32, 0], back: () => [0, 0.34, -0.04], arm: (s) => [s * 0.44, 0.8, 0.1], waist: () => [0, 0.06, 0], leg: (s) => [s * 0.1, -0.8, 0], drag: (s) => [s * 0.1, -0.8, 0] };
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
  const w = H.w, fight = S.f += ((h.live ? Math.max(h.fight, h.tug > 0.3 ? 1 : 0) : 0.75) - S.f) * k(7), low = h.k === 'drag' || h.k === 'leg', hd = h.k === 'head', bt = h.bite || 0, n = (f, p) => Math.sin(t * f + p) * Math.sin(t * f * 0.41 + p * 1.7);
  // ноги и руки отстают от качания: тело ушло, они догоняют
  S.lx += (-h.vr * 0.16 - S.lx) * k(6); S.lz += (h.vp * 0.16 - S.lz) * k(6); const kick = 0.25 + fight * 0.75, f1 = 7.2;
  v.pivot.position.set(0, 0, 0); v.pivot.rotation.set(0, 0, 0); b.hips.position.set(0, 0.925, 0); b.hips.rotation.set(0, n(2.1, 1) * 0.08 * kick, 0);
  const arch = h.k === 'waist' ? 0.34 : h.k === 'back' ? -0.16 : h.k === 'leg' ? -0.12 : h.k === 'drag' ? (h.flip > 0 ? -0.3 : 0.22) : hd ? 0.1 : -0.05; b.spine.rotation.set(arch * w + S.lz * 0.25 + n(5.1, 2) * 0.1 * kick, n(4.3, 0) * 0.16 * kick, S.lx * 0.25); b.chest.rotation.set(arch * 0.6 * w - bt * 0.25 + n(6.1, 5) * 0.08 * kick, n(3.7, 3) * 0.2 * kick, S.lx * 0.2);
  b.head.rotation.set(low ? mix(0.1, h.k === 'drag' ? (h.flip > 0 ? -0.8 : 0.75) : 0.4, w) : -bt * 0.5 + n(3.1, 4) * 0.12, n(2.9, 7) * 0.3 * (1 - bt), bt * 0.45 * h.side);
  if (hd) b.head.rotation.set(-0.22 + n(4.4, 4) * 0.05, n(3.3, 7) * 0.08, 0.1 * h.side);   // голову держат: шевелится всё, кроме неё
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, N = i ? 'R' : 'L', hold = low && s === h.side, c = Math.sin(t * f1 + i * PI + n(1.3, i)), up = Math.max(0, c);
    if (hold) { b['leg' + N].rotation.set(-0.05, 0, 0); b['shin' + N].rotation.set(0.06, 0, 0); b['foot' + N].rotation.set(0.75, 0, 0); }
    else if (low) { b['leg' + N].rotation.set(-0.75 - c * 0.55 * kick, 0, s * 0.22); b['shin' + N].rotation.set(1.25 + c * 0.6 * kick, 0, 0); b['foot' + N].rotation.set(0.35, 0, 0); }
    else { b['leg' + N].rotation.set(-0.2 - (hd ? 0.18 : 0) - S.lz - c * (hd ? 0.8 : 0.5) * kick * w, 0, s * 0.07 - S.lx); b['shin' + N].rotation.set(0.42 + up * 0.85 * kick * w + Math.max(0, S.lz) * 0.6, 0, 0); b['foot' + N].rotation.set(0.62, 0, 0); }
  }
  // грудь в осях тела, от неё тянутся руки
  const qH = b.hips.quaternion; v.pS.copy(b.spine.position).applyQuaternion(qH).add(b.hips.position); v.qS.copy(qH).multiply(b.spine.quaternion); v.pC.copy(b.chest.position).applyQuaternion(v.qS).add(v.pS); v.qC.copy(v.qS).multiply(b.chest.quaternion); v.pH.copy(b.head.position).applyQuaternion(v.qC).add(v.pC);
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, T = Tg[i], j = n(9.3, i * 3) * 0.05 * kick, mineArm = s === h.side; let K = 'fist';
    if (h.k === 'chest') { T.set(s * (0.235 - 0.05 * fight), 1.2 + j + 0.2 * fight, 0.27 + 0.1 * fight + n(6.7, i) * 0.03); if (bt > 0.05) { T.set(s * 0.13, 1.5 + j, 0.36 - bt * 0.08); K = 'push'; } }
    else if (hd) { const g1 = (t * 1.1 + i * 0.5) % 1, slip = g1 < 0.18 ? Math.sin(g1 / 0.18 * PI) : 0; T.set(s * (0.075 + 0.1 * slip) + h.side * 0.02, 1.71 + j * 0.6 - 0.12 * slip, 0.2 + 0.06 * slip); K = slip > 0.4 ? 'open' : 'fist'; }   // вцепились в запястье над лицом и раз за разом срываются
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
export const gaze = (h, H) => (h.k === 'head' ? [-0.12, 0] : h.k === 'chest' ? [-0.3, 0] : h.k === 'back' ? [0.3, 0] : h.k === 'arm' ? [-0.2, 0.75 * h.side] : h.k === 'waist' ? [-0.02, 0] : h.k === 'leg' ? [H.flip > 0 ? 0.62 : 0.2, 0] : [H.flip > 0 ? -0.95 : 0.95, 0]);

// ---------------------------------------------------------------- укрытия
// Крышка ящика, в котором сидит тот, чьими глазами смотрим: где ящик, в какую сторону она открывается и на какой угол. Пишет nook.js, читают руки
export const LID = { on: false, h: null, who: null, x: 0, z: 0, side: 0, ang: 0, w: 0, ph: null }, HL = 0.435;
// Угол крышки в долях движения. Внутрь: подняли за край, толкнули, она откинулась и качнулась, потом её тянут за собой. Наружу: выжали ладонями, дальше она падает сама
const OPEN = { in: [[0, 0], [0.07, 0], [0.16, 0.22], [0.28, 0.66], [0.36, 1.2], [0.42, 1.52], [0.47, 1.43], [0.53, 1.48], [0.66, 1.47], [0.74, 1.2], [0.8, 0.85], [0.86, 0.5], [0.92, 0.2], [0.97, 0], [1, 0]], out: [[0, 0], [0.06, 0], [0.24, 0.72], [0.34, 1.1], [0.42, 1.25], [0.58, 1.25], [1, 1.25]] }, FALL = 0.58;
// Куда при этом смотрит голова: доля, наклон взгляда, крен. Взгляд ведут за руками, а не отнимают: в конце он возвращается к пальцу игрока
const HEAD = { in: [[0, -0.3, 0], [0.06, -0.8, 0], [0.16, -0.78, 0], [0.28, -0.42, 0], [0.36, -0.3, 0], [0.5, -0.62, 0.09], [0.62, -0.4, -0.05], [0.72, 0.12, 0], [0.8, 0.32, 0], [0.9, 0.28, 0], [1, 0, 0]], out: [[0, 0, 0], [0.08, 0.5, 0], [0.2, 0.5, 0], [0.34, -0.45, 0], [0.42, -0.72, 0], [0.5, -0.74, -0.08], [0.64, -0.7, 0.05], [0.78, -0.35, 0], [1, -0.05, 0]] };
export function crateHead(h, pitch, C) { const s = cl(h.t / h.T, 0, 1), T = HEAD[h.ph], w = h.ph === 'in' ? ss(0, 0.06, s) * (1 - ss(0.86, 1, s)) * 0.85 : ss(0, 0.08, s) * (1 - ss(0.8, 1, s)) * 0.8; C.pitch = (way(T, s, 1) - pitch) * w; C.roll = way(T, s, 2); C.y = 0; return C; }
// Чья крышка сейчас живая: своя, а если сам не в ящике - того, кто лезет ближе всех. Угол считается до рук, чтобы они лежали на ней, а не догоняли её
export function lidStep(list, me, yaw, dt) {
  const L = LID, q4 = (a) => Math.round(a / (PI / 2)) * PI / 2, k = (s) => 1 - Math.exp(-dt * s); let g = me?.hid?.k === 'crate' ? me : null; if (!g) { let bs = 18; for (const o of list) { const h = o.hid; if (o === me || h?.k !== 'crate' || o.state !== 'free' || (h.ph === 'on' && h.peek < 0.02 && !(L.h === h && L.ang > 0.01))) continue; const d = me ? Math.hypot(o.x - me.x, o.z - me.z) : 0; if (d < bs) { bs = d; g = o; } } }
  if (g) {
    const h = g.hid, s = cl(h.t / h.T, 0, 1); if (L.h !== h) { if (Math.abs(L.x - h.c.x) + Math.abs(L.z - h.c.z) > 0.1) L.ang = L.w = 0; L.h = h; L.who = g; L.ph = null; } L.on = true; L.x = h.c.x; L.z = h.c.z;
    if (h.ph === 'on') { if (L.ang < 0.04) L.side = q4(g === me ? yaw : g.in.look ?? g.yaw); L.ang += (h.peek * 0.62 - L.ang) * k(12); L.w = 0; }
    else { if (L.ph !== h.ph && L.ang < 0.1) L.side = Math.atan2(h.n[0], h.n[1]); if (h.ph === 'out' && s > FALL) drop(L, dt); else { const a = way(OPEN[h.ph], s); L.ang = h.ph === 'out' && s < 0.4 ? Math.max(a, L.ang) : a; L.w = 0; } } L.ph = h.ph; return;
  }
  if (!L.on) return; const o = L.who, r = o?.grip, pull = !!r && r.from === 'hide' && r.cover === 'crate' && r.ph === 'pull'; L.h = null;   // человека выдёргивают: крышка распахнута в сторону чудовища; вылез сам - она падает
  if (pull) { if (L.ang < 0.2 && Math.hypot(o.x - L.x, o.z - L.z) > 0.05) L.side = q4(Math.atan2(o.x - L.x, o.z - L.z)); L.ang += (1.25 - L.ang) * k(18); L.w = 0; } else { drop(L, dt); if (L.ang <= 0 && !L.w) { L.on = false; L.who = null; } }
}
// доски падают под своим весом и один раз подпрыгивают
function drop(L, dt) { L.w -= 15 * Math.cos(L.ang) * dt; L.ang += L.w * dt; if (L.ang <= 0) { L.ang = 0; L.w = L.w < -1.2 ? -L.w * 0.16 : 0; } }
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
  const h = g.hid, c = h.c, b = v.b, R = v.root, t = v.t, k = (s) => 1 - Math.exp(-dt * s), boat = h.k === 'boat', flat = boat || h.k === 'low', fl = flat ? 0 : 0.28, on = h.ph === 'on';
  // тело лежит вдоль длинной стороны верстака или вдоль киля, но от взгляда не отстаёт больше, чем гнётся шея: иначе в кадр лезет собственное плечо
  const w = c.x1 - c.x0, dp = c.z1 - c.z0, ax = boat ? (c.yaw || 0) + PI / 2 : w > dp ? PI / 2 : 0, dev = S.neck > 1 ? 0.02 : boat ? 0.15 : cl((Math.min(w, dp) / 2 - 0.3) * 0.9, 0.15, 1.1);   // со стороны видно ноги: они не должны торчать из-под верстака
  if (S.fresh) { const e = Math.abs(wrap(yaw - ax)); S.dir = Math.abs(e - PI / 2) < 0.6 && !boat ? ((ex - c.x) * Math.sin(ax) + (ez - c.z) * Math.cos(ax) >= 0 ? 0 : PI) : e > PI / 2 ? PI : 0;   /* лез поперёк - ляжет ногами туда, где длиннее */ S.sy = ax + S.dir + cl(wrap(yaw - ax - S.dir), -dev, dev); } else if (Math.abs(wrap(yaw - ax - S.dir)) > PI / 2 + 0.25) S.dir = PI - S.dir;
  S.sy += cl(wrap(yaw - cl(wrap(yaw - ax - S.dir - cl(wrap(yaw - ax - S.dir), -dev, dev)), -S.neck, S.neck) - S.sy) * k(7), -4.5 * dt, 4.5 * dt); // лезет или вылезает: чем выше глаза, тем круче стоит тело, и смотрит оно туда же, куда лицо; лежащий вытянут вдоль досок
  const s0 = on ? 0 : cl(h.t / h.T, 0, 1), u1 = on ? 0 : ss(flat ? 0.3 : 0.6, 1.55, ey), Y = S.sy + wrap(yaw - S.sy) * ss(0, 0.7, u1), hy = wrap(yaw - Y);
  // ход: одно подтягивание на каждые 0,42 м, как считает игра; на каждом подтягивании тянет другая рука
  const vx = (g.x - g.px) * 60, vz = (g.z - g.pz) * 60, sp = Math.hypot(vx, vz), go = on && sp > 0.04, u = cl((h.crawl || 0) / STRIDE, 0, 1); if (u < S.u - 0.3) { S.par ^= 1; S.n++; } S.u = u; S.mv += ((go ? 1 : 0) - S.mv) * k(go ? 12 : 5); S.idle = go ? 0 : S.idle + dt;
  const pull = Math.sin(PI * u) * S.mv, ps = S.par ? -1 : 1, rho = S.roll.to(-ps * 0.11 * pull, dt), br = Math.sin(t * (h.hush ? 0 : 2.4 + h.fear * 2)) * (h.hush ? 0 : 0.01 + 0.012 * h.fear);
  // шея запрокинута, грудь приподнята ровно настолько, чтобы глаза были на своей высоте, а таз лежал на досках
  const E0 = ey - fl - HIPY; let A = cl(0.95 + pitch * 0.5, 0.55, 1.25); if (E0 < 0.135 * Math.sin(A) - 0.1 * Math.cos(A)) A = Math.asin(cl(E0 / 0.168, -0.9, 1)) + 0.6375; const r = E0 - (0.135 * Math.sin(A) - 0.1 * Math.cos(A)); let a1 = cl(r / 0.7, 0, 0.5); a1 = cl(a1 + (r - 0.19 * Math.sin(a1) - 0.23 * Math.sin(2.2 * a1)) / 0.7, 0, 0.6) * (1 - u1); const a2 = a1 * 1.2 + br;
  qR.setFromEuler(E.set(PI / 2 * (1 - u1), Y, 0, 'YXZ')).multiply(q0.setFromAxisAngle(YA, rho)); qI.copy(qR).invert(); R.quaternion.copy(qR); v.pivot.position.set(0, 0, 0); v.pivot.rotation.set(0, 0, 0);
  b.hips.position.set(0, 0.925, 0); b.hips.rotation.set(0, 0, ps * 0.05 * pull); b.spine.rotation.set(-a1, -rho * 0.4, -cl(hy, -1, 1) * 0.1 - ps * 0.07 * pull); b.chest.rotation.set(-a2, -rho * 0.5, -cl(hy, -1, 1) * 0.14 + 0.2 * (S.hd[0].fw - S.hd[1].fw));
  const qH = b.hips.quaternion; v.pS.copy(b.spine.position).applyQuaternion(qH).add(b.hips.position); v.qS.copy(qH).multiply(b.spine.quaternion); v.pC.copy(b.chest.position).applyQuaternion(v.qS).add(v.pS); v.qC.copy(v.qS).multiply(b.chest.quaternion); v.pH.copy(b.head.position).applyQuaternion(v.qC).add(v.pC);
  // голова смотрит туда же, куда глаза, насколько гнётся шея; от неё всё тело встаёт на место
  qW.setFromEuler(E.set(mix(PI / 2 - A, cl(-pitch, -0.7, 1), u1), Y + cl(hy, -1.3, 1.3), -rho * 0.5, 'YXZ')); b.head.quaternion.copy(q0.copy(qR).multiply(v.qC).invert().multiply(qW)); R.position.copy(v.pH).applyQuaternion(qR).add(jv.copy(EYE).applyQuaternion(qW)).negate(); R.position.x += ex; R.position.y += ey; R.position.z += ez;
  v.y = fl; v.hy = v.yaw = Y; up.set(0, 1, 0).applyQuaternion(qI); const lim = fl + 0.055 - R.position.y;
  // ноги: та, что напротив тянущей руки, толкается, другая подтягивает колено вбок
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, n = N1(i), f = (S.lg[i] += ((0.06 + 0.94 * S.mv * (S.par === i ? ss(0.05, 0.9, u) : 1 - ss(0.05, 0.9, u))) - S.lg[i]) * k(9)); tg.set(s * (0.11 + 0.27 * f), 0.925 - 0.8 + 0.37 * f, 0.03); jv.set(s, 0.25 + 0.3 * f, 0.1 - 0.25 * f);
    if (u1 > 0.01) { const w = ss(0.05, 0.55, u1), q = 0.5 * (1 - u1); ov.copy(b.hips.position).applyQuaternion(qR).add(R.position); dv.set(ov.x - Math.sin(Y) * (q - (i ? 0.16 * q : 0)) + Math.cos(Y) * s * 0.11, 0.075, ov.z - Math.cos(Y) * (q - (i ? 0.16 * q : 0)) - Math.sin(Y) * s * 0.11).sub(R.position).applyQuaternion(qI); tg.lerp(dv, w); jv.lerp(dv.set(s * 0.2, 0, 1), w); } v.legs[i].reach(b.hips.position, qH, tg, jv); b['foot' + n].rotation.set(0.95 - 0.3 * f, 0, 0); }
  // руки
  const fx = Math.sin(Y), fz = Math.cos(Y), lx = fz, lz = -fx, mdx = go ? vx / sp : fx, mdz = go ? vz / sp : fz, lead = go ? Math.min(1, sp / 0.3) : 0, wy = fl + 0.03, lkx = Math.sin(yaw), lkz = Math.cos(yaw); v.hush = (v.hush || 0) + ((h.hush ? 1 : 0) - (v.hush || 0)) * k(7); const HP = v.hp ||= [part(), part()], tr = h.fear * Math.sin(t * 41) * 0.0016;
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
    if (h.ph === 'out') {   // наружу: ладони на пол перед укрытием, отжался, встал
      const w = ss(0.03, 0.2, s0) * (1 - ss(0.6, 0.8, s0)), W = ss(0.62, 0.92, s0), nx = h.n[0], nz = h.n[1], sd = nx * fx + nz * fz < 0 ? -s : s; if (w > 0.01) { P.p.lerp(tg.set(h.b[0] - nx * (i ? 0.14 : 0.24) + nz * sd * 0.2, 0.035, h.b[2] - nz * (i ? 0.14 : 0.24) - nx * sd * 0.2), w); P.f.lerp(tg.set(nx * 0.9 + nz * sd * 0.35, 0, nz * 0.9 - nx * sd * 0.35), w); P.n.lerp(tg.set(0, -1, 0), w); if (w > 0.4) P.K = 'flat'; }
      if (W > 0.01) { P.p.lerp(tg.set(ex + fx * 0.03 + lx * s * 0.2, Math.max(ey - 0.78, 0.3), ez + fz * 0.03 + lz * s * 0.2), W); P.f.lerp(tg.set(fx * 0.2, -1, fz * 0.2), W); P.n.lerp(tg.set(-lx * s, 0, -lz * s), W); if (W > 0.4) P.K = 'limp'; }
    }
    P.p.y += tr; P.f.normalize(); P.n.normalize(); tg.copy(P.p).sub(R.position).applyQuaternion(qI); elbow(v.arms[i], jv, tg, s, lim, 0.8, ov); if (u1 > 0) ov.lerp(dv.set(s * 0.85, -0.6, -0.5), u1); P.pole[0] = ov.x; P.pole[1] = ov.y; P.pole[2] = ov.z; v.arms[i].reach(v.pC, v.qC, tg, ov, 1); b['hand' + n].rotation.set(-0.25, 0, 0);
  }
  // голове достаётся крен на тянущую руку и толчок, когда ладонь ложится на доски
  const C = S.cam; C.roll = -rho * 0.55; C.y = cl(S.dip.to(0, dt), -0.02, 0.012) + 0.008 * pull; C.pitch = -0.02 * pull;
}
// Тело в укрытии: под верстаком и под лодкой человек лежит, в ящике и в сене сидит, подтянув колени. Глаза в точке ex,ey,ez, взгляд yaw и pitch
export function stow(v, g, a, dt, yaw, ex, ey, ez, pitch = 0, seen = false) {
  const h = g.hid, S = v.st ||= newStow(); v.t += dt; S.fresh = S.h !== h; S.h = h; S.neck = seen ? 1.5 : 0.8; v.fresh = true; v.root.visible = true; v.vel.x = v.vel.z = 0; Object.assign(v.p, { act: 0, thr: 0, air: 0, sn: 0 });
  if (h.k === 'lock') upright(v, g, dt, yaw, ex, ey, ez, pitch); else if (UNDER(h.k) || h.k === 'boat') prone(v, g, dt, yaw, pitch, ex, ey, ez, S); else sit(v, g, dt, yaw, ex, ey, ez, pitch);
}
// наклон тела вперёд и дорога каждой стопы: доля, расстояние от середины ящика, высота, вбок, носок вниз. Правая идёт первой
const LEAN = { in: [[0, 0], [0.08, 0.4], [0.28, 0.3], [0.5, 0.85], [0.66, 0.35], [0.8, 0], [1, 0]], out: [[0, 0], [0.24, 0.1], [0.5, 0.8], [0.66, 0.35], [0.85, 0.1], [1, 0]] }, STEPS = {
  in: [[[0, 0.84, 0.075, 0.1, 0], [0.1, 0.8, 0.075, 0.1, 0], [0.44, 0.8, 0.075, 0.1, 0.3], [0.51, 0.78, 0.2, 0.12, 1.2], [0.58, 0.62, 0.95, 0.24, 1], [0.64, 0.42, 1.1, 0.24, 0.6], [0.7, 0.2, 0.7, 0.18, 0.2], [0.76, 0.1, 0.1, 0.13, 0], [1, 0.1, 0.1, 0.13, 0]],
    [[0, 0.8, 0.075, 0.1, 0], [0.34, 0.78, 0.075, 0.1, 0.4], [0.42, 0.66, 0.85, 0.22, 0.9], [0.49, 0.4, 1.12, 0.26, 0.5], [0.55, 0.14, 0.8, 0.2, 0.2], [0.62, 0.02, 0.1, 0.14, 0], [1, 0.02, 0.1, 0.14, 0]]],
  out: [[[0, 0.1, 0.1, 0.13, 0], [0.46, 0.04, 0.1, 0.13, 0.5], [0.54, 0.1, 0.55, 0.18, 1], [0.6, 0.36, 1.08, 0.24, 0.8], [0.67, 0.64, 0.75, 0.2, 0.3], [0.75, 0.86, 0.075, 0.12, 0], [1, 0.98, 0.075, 0.1, 0]],
    [[0, 0.02, 0.1, 0.14, 0], [0.33, 0.02, 0.1, 0.14, 0.4], [0.4, 0.14, 0.75, 0.2, 0.7], [0.47, 0.44, 1.12, 0.26, 0.4], [0.54, 0.72, 0.65, 0.2, 0.1], [0.61, 0.82, 0.075, 0.13, 0], [0.8, 0.84, 0.075, 0.12, 0.3], [1, 1, 0.075, 0.1, 0]]],
};
function sit(v, g, dt, yaw, ex, ey, ez, pitch) {
  const h = g.hid, b = v.b, R = v.root, t = v.t, prone = false, d = ss(1.55, 0.85, ey), k = (s) => 1 - Math.exp(-dt * s); if (v.sy === undefined || h !== v.sh) { v.sh = h; v.sy = yaw; } const s0 = cl(h.t / h.T, 0, 1), io = h.ph !== 'on', inn = h.ph === 'in', crate = h.k === 'crate' && LID.on && LID.h === h, climb = crate && io;
  if (climb) v.sy += wrap(Math.atan2(h.n[0], h.n[1]) + (inn ? PI : 0) - v.sy) * k(10); const dy = wrap(yaw - v.sy), over = Math.abs(dy) - 0.5; if (over > 0 && !climb) v.sy += Math.sign(dy) * over * k(7); const lean = climb ? way(LEAN[h.ph], s0) : 0;
  const br = Math.sin(t * (h.hush ? 0 : 2.4 + h.fear * 2)) * (h.hush ? 0 : 0.012 + 0.012 * h.fear), tr = h.fear * Math.sin(t * 41) * 0.0016; v.hy = v.yaw = v.sy; qR.setFromEuler(E.set(0.12 * d + lean * 0.5, v.sy, 0, 'YXZ')); R.quaternion.copy(qR);
  v.pivot.position.set(0, 0, 0); v.pivot.rotation.set(0, 0, 0); b.hips.position.set(0, 0.925, 0); b.hips.rotation.set(0, 0, 0); b.spine.rotation.set(0.3 * d + lean * 0.3, 0, 0); b.chest.rotation.set(0.2 * d + lean * 0.2 + br, 0, 0);
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, N = N1(i); b['leg' + N].rotation.set(-2.15 * d, 0, s * 0.2); b['shin' + N].rotation.set(2.45 * d, 0, 0); b['foot' + N].rotation.set(0, 0, 0); }
  const qH = b.hips.quaternion; v.pS.copy(b.spine.position).applyQuaternion(qH).add(b.hips.position); v.qS.copy(qH).multiply(b.spine.quaternion); v.pC.copy(b.chest.position).applyQuaternion(v.qS).add(v.pS); v.qC.copy(v.qS).multiply(b.chest.quaternion); v.pH.copy(b.head.position).applyQuaternion(v.qC).add(v.pC);
  // голова смотрит туда же, куда глаза, и тело садится под неё: плечи и грудь остаются позади глаз, как у живого, а не вылезают в кадр
  qW.setFromEuler(E.set(cl(-pitch, -0.7, 1.15), v.sy + cl(dy, -1.2, 1.2), 0, 'YXZ')); b.head.quaternion.copy(q0.copy(qR).multiply(v.qC).invert().multiply(qW)); R.position.copy(v.pH).applyQuaternion(qR).add(jv.copy(EYE).applyQuaternion(qW)).negate(); R.position.x += ex; R.position.y += ey; R.position.z += ez; v.y = R.position.y;
  // руки: на коленях, на краю, когда выглядывает, и на рту, когда не дышит
  const sy = Math.sin(v.sy), cy = Math.cos(v.sy), look = [Math.sin(yaw), Math.cos(yaw)], pk = h.peek || 0; v.hush = (v.hush || 0) + ((h.hush ? 1 : 0) - (v.hush || 0)) * k(7); const HP = v.hp ||= [part(), part()];
  // ящик. Оси: dx,dz - от петель к краю крышки, rx,rz - вдоль края; fl - с какой стороны при этом левая рука
  const A = climb ? Math.atan2(h.n[0], h.n[1]) : LID.side, dx = Math.sin(A), dz = Math.cos(A), rx = dz, rz = -dx, fl = cy * rx - sy * rz < 0 ? -1 : 1, an = LID.ang, ca = Math.cos(an), sa = Math.sin(an), sg = inn ? -1 : 1;
  if (climb) {   // ноги: одна переступает через стенку, за ней другая; в ящике они подбираются под сидящего
    const wl = inn ? 1 - ss(0.76, 0.92, s0) : ss(0.08, 0.3, s0); if (wl > 0.01) { up.set(0, 1, 0); qI.copy(qR).invert(); for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, T = STEPS[h.ph][i], n = N1(i), D = way(T, s0, 1), l = way(T, s0, 3) * s * fl; tg.set(LID.x + dx * D + rx * l, way(T, s0, 2), LID.z + dz * D + rz * l).sub(R.position).applyQuaternion(qI); jv.set(s * 0.25, 0.25, 1); v.legs[i].reach(b.hips.position, qH, tg, jv, wl); b['foot' + n].rotation.x = 0.35 * lean * wl + 0.5 * way(T, s0, 4) * wl; } }
  }
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, P = HP[i], L = (f, l, y) => P.p.set(ex + sy * f + cy * l * s, y, ez + cy * f - sy * l * s), hu = i ? v.hush : 0;
    P.pole = P.pl ||= [0, 0, 0]; P.pole[0] = s * 0.85; P.pole[1] = -0.75; P.pole[2] = -0.25; L(0.27, 0.15, ey - 0.3 + br); if (d > 0.01) { const N = N1(i); tg.copy(b['shin' + N].position).applyQuaternion(b['leg' + N].quaternion).add(b['leg' + N].position).add(b.hips.position).applyQuaternion(qR).add(R.position); tg.x += -sy * 0.05 + cy * s * 0.015; tg.y += 0.065; tg.z += -cy * 0.05 - sy * s * 0.015; P.p.lerp(tg, d); } P.K = 'limp'; P.f.set(sy - cy * 0.4 * s, -0.5, cy + sy * 0.4 * s); P.n.set(-sy * 0.4, -1, -cy * 0.4);
    if (crate) {
      // put: точка касания (от середины к краю, вдоль края, высота), куда смотрят пальцы и ладонь, сколько от неё до запястья
      const put = (w, D, l, y, fd, fl2, fy, nd, ny, back, K) => { if (w < 0.01) return; const m = 1 / Math.hypot(fd, fl2, fy), F1 = fd * m, F2 = fl2 * m, F3 = fy * m; pole.set(dx * F1 + rx * F2, F3, dz * F1 + rz * F2); tg.set(LID.x + dx * (D - nd * 0.03) + rx * l, y - ny * 0.03, LID.z + dz * (D - nd * 0.03) + rz * l).addScaledVector(pole, -back); P.p.lerp(tg, w); P.f.lerp(pole, w); P.n.lerp(pole.set(dx * nd, ny, dz * nd), w); if (w > 0.4) P.K = K; }, side = s * fl, lid = (r) => -HL + r * ca, lidy = (r) => 0.955 + r * sa;
      if (io) { P.p.set(ex + sy * 0.02 + cy * 0.2 * s, Math.max(ey - 0.78, 0.4), ez + cy * 0.02 - sy * 0.2 * s).lerp(tg.copy(ov.set(ex + sy * 0.27 + cy * 0.15 * s, ey - 0.3, ez + cy * 0.27 - sy * 0.15 * s)), d); if (d > 0.5) { const N = N1(i); tg.copy(b['shin' + N].position).applyQuaternion(b['leg' + N].quaternion).add(b['leg' + N].position).add(b.hips.position).applyQuaternion(qR).add(R.position); tg.y += 0.065; P.p.lerp(tg, ss(0.7, 1, d)); } }
      if (inn) {
        put(ss(0, 0.075, s0) * (1 - ss(0.3, 0.37, s0)), lid(0.83), side * 0.17, lidy(0.83) - 0.034, -Math.cos(an / 2), 0, -Math.sin(an / 2), -Math.sin(an / 2), Math.cos(an / 2), 0.1, 'hook');   // пальцы под краем, ладонью вверх
        put(ss(0.31, 0.38, s0) * (1 - ss(0.44, 0.52, s0)), 0.43, side * 0.2, 0.955, -1, 0, -0.25, 0, -1, 0.055, 'rim');   // обе на ближней стенке
        put(ss(0.43, 0.52, s0) * (1 - (i ? ss(0.6, 0.68, s0) : ss(0.74, 0.84, s0))), mix(0.24, 0.06, ss(0.5, 0.7, s0)), side * 0.43, 0.955, -0.55, side * 0.85, -0.2, 0, -1, 0.05, 'rim');   // и дальше на боковых: на них опускается тело
        if (i) { const r = mix(0.6, 0.4, ss(0.3, 1.4, an)); put(ss(0.6, 0.69, s0) * (1 - ss(0.97, 1, s0)), lid(r), side * 0.27, lidy(r) - 0.03, 0.2 * ca, side, 0.2 * sa, -sa, ca, 0.07, 'fist'); }   // правая тянет крышку за брус
      } else if (io) {
        put(ss(0, 0.06, s0) * (1 - ss(0.3, 0.37, s0)), lid(0.56), side * 0.18, lidy(0.56) - 0.012, -0.8, side * 0.25, 0.3, -sa, ca, 0.06, 'flat');   // ладони снизу в доски
        put(ss(0.32, 0.4, s0) * (1 - (i ? ss(0.66, 0.76, s0) : ss(0.58, 0.68, s0))), 0.43, side * 0.22, 0.955, 1, 0, -0.25, 0, -1, 0.055, 'rim');
      } else {   // выглядывает: правая держит крышку снизу, пальцы левой легли на край стенки
        if (i) put(ss(0.02, 0.2, pk), lid(0.7), side * 0.2, lidy(0.7) - 0.012, 0.7 * ca, side * 0.5, 0.7 * sa + 0.2, -sa, ca, 0.06, 'flat'); else put(ss(0.4, 0.75, pk), 0.44, side * 0.2, 0.955, 1, 0, -0.2, 0, -1, 0.05, 'rim');
      }
    } else if (io) {   // сено раздвигают: кисти сходятся перед лицом, входят в солому и разводят её в стороны
      const e = inn ? s0 : s0 * 1.5, w = ss(0, 0.14, e) * (1 - ss(0.72, 0.98, e)), o = ss(0.24, 0.62, e), fw = mix(0.4, 0.3, o); pole.set(ex + sy * fw + cy * s * mix(0.07, 0.34, o), ey - 0.14 + 0.05 * o, ez + cy * fw - sy * s * mix(0.07, 0.34, o)); P.p.lerp(pole, w); P.f.lerp(pole.set(sy + cy * s * 0.5 * o, 0.12, cy - sy * s * 0.5 * o), w); P.n.lerp(pole.set(cy * s, -0.1, -sy * s), w); if (w > 0.4) P.K = 'flat';
    } else if (pk > 0.05) { pole.set(ex + look[0] * 0.3 + look[1] * 0.16 * s, ey - 0.13, ez + look[1] * 0.3 - look[0] * 0.16 * s); P.p.lerp(pole, pk); P.f.lerp(pole.set(look[0] + look[1] * 0.5 * s, 0.25, look[1] - look[0] * 0.5 * s), pk); P.n.lerp(pole.set(look[1] * s, -0.2, -look[0] * s), pk); }
    if (hu > 0.02) { P.p.lerp(pole.set(ex + look[0] * 0.17 - look[1] * 0.05, ey - 0.15, ez + look[1] * 0.17 + look[0] * 0.05), hu); P.f.lerp(pole.set(look[1] * 0.9 + look[0] * 0.2, 0.25, -look[0] * 0.9 + look[1] * 0.2), hu); P.n.lerp(pole.set(-look[0], 0, -look[1]), hu); if (hu > 0.4) P.K = 'limp'; }
    P.p.y += tr; P.f.normalize(); P.n.normalize();
  }
}
// Стоит в шкафу. Распахнул створку правой, шагнул через порожек, развернулся и притянул её за собой; внутри голова пригнута, ладонь лежит на двери
const step = () => ({ p: new V(), a: new V(), s: 1 });
function upright(v, g, dt, yaw, ex, ey, ez, pitch) {
  const h = g.hid, b = v.b, R = v.root, t = v.t, k = (s) => 1 - Math.exp(-dt * s), s0 = cl(h.t / h.T, 0, 1), on = h.ph === 'on', inn = h.ph === 'in', A = Math.atan2(h.n[0], h.n[1]), tn = on ? 1 : h.ph === 'out' ? 1 : way(LOCK.in, s0, 4), fl = on ? 0.07 : way(LOCK[h.ph], s0, 3), pk = h.peek || 0; if (v.su !== h) { v.su = h; v.sy = inn ? yaw : A; v.ft = null; }
  const to = A + PI * (1 - tn) + (on ? cl(wrap(yaw - A), -0.5, 0.5) * 0.6 : 0); v.sy += wrap(to - v.sy) * k(tn > 0 && tn < 1 ? 16 : 9); const dy = wrap(yaw - v.sy), low = cl((1.6 + fl - ey) / 0.17, 0, 1.2), br = Math.sin(t * (h.hush ? 0 : 2.4 + h.fear * 2)) * (h.hush ? 0 : 0.014 + 0.014 * h.fear), tr = h.fear * Math.sin(t * 41) * 0.0016;
  v.hy = v.yaw = v.sy; qR.setFromEuler(E.set(0.05 * low, v.sy, 0, 'YXZ')); R.quaternion.copy(qR); v.pivot.position.set(0, 0, 0); v.pivot.rotation.set(0, 0, 0); b.hips.position.set(0, 0.925, 0); b.hips.rotation.set(-0.1 * low, 0, 0); b.spine.rotation.set(0.2 * low, cl(dy, -0.6, 0.6) * 0.2, 0); b.chest.rotation.set(0.24 * low + br, cl(dy, -0.6, 0.6) * 0.25, 0);
  const qH = b.hips.quaternion; v.pS.copy(b.spine.position).applyQuaternion(qH).add(b.hips.position); v.qS.copy(qH).multiply(b.spine.quaternion); v.pC.copy(b.chest.position).applyQuaternion(v.qS).add(v.pS); v.qC.copy(v.qS).multiply(b.chest.quaternion); v.pH.copy(b.head.position).applyQuaternion(v.qC).add(v.pC);
  qW.setFromEuler(E.set(cl(-pitch, -0.7, 1), v.sy + cl(dy, -1.2, 1.2), 0, 'YXZ')); b.head.quaternion.copy(q0.copy(qR).multiply(v.qC).invert().multiply(qW)); R.position.copy(v.pH).applyQuaternion(qR).add(jv.copy(EYE).applyQuaternion(qW)).negate(); R.position.x += ex; R.position.y += ey; R.position.z += ez; v.y = R.position.y; qI.copy(qR).invert();
  // стопы стоят, пока таз не уйдёт от них на полшага
  const sy = Math.sin(v.sy), cy = Math.cos(v.sy); ov.copy(b.hips.position).applyQuaternion(qR).add(R.position); const F = v.ft ||= [step(), step()].map((q, i) => { const s = i ? -1 : 1; q.p.set(ov.x + cy * 0.1 * s, fl, ov.z - sy * 0.1 * s); return q; });
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, q = F[i], o = F[1 - i], wx = ov.x + cy * 0.105 * s + sy * (i ? 0.05 : -0.05), wz = ov.z - sy * 0.105 * s + cy * (i ? 0.05 : -0.05), d = Math.hypot(wx - q.p.x, wz - q.p.z); if (q.s >= 1 && o.s >= 0.65 && d > (on ? 0.14 : 0.2)) { q.s = 0; q.a.copy(q.p); } let up = 0; if (q.s < 1) { q.s = Math.min(1, q.s + dt / 0.27); const e = q.s * q.s * (3 - 2 * q.s); q.p.set(mix(q.a.x, wx, e), 0, mix(q.a.z, wz, e)); up = Math.sin(PI * q.s); } const ins = (q.p.x - h.c.x) * h.n[0] + (q.p.z - h.c.z) * h.n[1] < 0.4 ? 0.09 : 0; q.y = (q.y ?? ins) + (ins - (q.y ?? ins)) * k(18);
    tg.set(q.p.x, q.y + 0.075 + 0.13 * up, q.p.z).sub(R.position).applyQuaternion(qI); jv.set(s * 0.12, 0.1, 1); v.legs[i].reach(b.hips.position, qH, tg, jv); b['foot' + N1(i)].rotation.x = 0.12 * low + 0.4 * up; }
  // створка: hx,hz - петля, ex1 - вдоль неё, mx - наружу
  const an = leafAt(h), H = LEAF, ca = Math.cos(A), sa = Math.sin(A), hx = h.c.x + ca * H.u + sa * H.v, hz = h.c.z - sa * H.u + ca * H.v, e1 = Math.cos(A - an), e2 = -Math.sin(A - an), m1 = Math.sin(A - an), m2 = Math.cos(A - an), look = [Math.sin(yaw), Math.cos(yaw)]; v.hush = (v.hush || 0) + ((h.hush ? 1 : 0) - (v.hush || 0)) * k(7); const HP = v.hp ||= [part(), part()];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, P = HP[i], hu = i ? v.hush : 0; P.pole = P.pl ||= [0, 0, 0]; P.pole[0] = s * 0.7; P.pole[1] = -0.8; P.pole[2] = -0.4;
    P.p.set(ex + sy * 0.03 + cy * 0.21 * s, ey - 0.8, ez + cy * 0.03 - sy * 0.21 * s); P.K = 'limp'; P.f.set(sy * 0.25, -1, cy * 0.25); P.n.set(-cy * s, 0, sy * s);
    // r - от петли, y - высота, o - с какой стороны створки (1 снаружи), fr, fy - куда пальцы: вдоль створки и вверх
    const put = (w, r, y, o, fr, fy, back, K) => { if (w < 0.01) return; const m = 1 / Math.hypot(fr, fy), fx = e1 * fr * m, fh = fy * m, fz = e2 * fr * m; tg.set(hx + e1 * r + m1 * (o * 0.03 + 0.008) - fx * back, y - fh * back, hz + e2 * r + m2 * (o * 0.03 + 0.008) - fz * back); P.p.lerp(tg, w); P.f.lerp(pole.set(fx, fh, fz), w); P.n.lerp(pole.set(-m1 * o, 0, -m2 * o), w); if (w > 0.4) P.K = K; };
    if (inn) { if (i) { put(ss(0, 0.05, s0) * (1 - ss(0.2, 0.3, s0)), 0.84, 1.08, 1.9, -0.25, 1, 0.07, 'hook'); put(ss(0.62, 0.74, s0), mix(0.46, 0.62, ss(0.74, 0.96, s0)), 1.14, -1, 1, 0.25, 0.08, s0 < 0.96 ? 'rim' : 'flat'); } else put(ss(0.3, 0.4, s0) * (1 - ss(0.52, 0.62, s0)), 0.9, 1.2, -1, 0.5, 0.8, 0.07, 'rim'); }
    else if (on) { if (!i) { put(1, mix(0.66, 0.84, ss(0, 0.4, pk)), 1.12 + br * 0.4, -1, mix(0.15, 0.55, pk), 1, 0.09, 'flat'); } else put((1 - ss(0.1, 0.5, pk)) * (1 - hu), 0.3, 1.06 + br * 0.4, -1, -0.2, 1, 0.09, 'flat'); }
    else put((1 - ss(0.26, 0.42, s0)) * (i ? 0.9 : 1), i ? 0.4 : 0.78, i ? 1.06 : 1.14, -1, i ? -0.2 : 0.2, 1, 0.09, 'flat');
    if (hu > 0.02) { P.p.lerp(pole.set(ex + look[0] * 0.17 - look[1] * 0.05, ey - 0.15, ez + look[1] * 0.17 + look[0] * 0.05), hu); P.f.lerp(pole.set(look[1] * 0.9 + look[0] * 0.2, 0.25, -look[0] * 0.9 + look[1] * 0.2), hu); P.n.lerp(pole.set(-look[0], 0, -look[1]), hu); if (hu > 0.4) P.K = 'limp'; }
    P.p.y += tr; P.f.normalize(); P.n.normalize();
  }
}
const N1 = (i) => (i ? 'R' : 'L');
