// Хват: чудовище держит человека телом, а не роликом. Схваченный висит на пружине у лапы, качается от каждого шага, бьётся о столы и стены
// и может вырваться. Как держит, чем тянется и чем бьёт, решает строение каждого чудовища.
import { GARDENER as G, RULES, GRAB as Z } from './config.js';
import { release } from './hurl.js';
import { drop } from './items.js';
const hyp = Math.hypot, PI = Math.PI, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, t) => a + (b - a) * t;

// front, side, back - чем берёт того, кто стоит лицом, боком, спиной; run - того, кто убегает; hide - как тащит из укрытия; next - во что перехватывает перед укусом
// H - на какой высоте держит середину тела, D - как далеко от себя, force - сила лап, haul - доля шага с ношей, maw - где пасть: вперёд и вверх, bite - чем кончается
export const BODY = {
  root: { H: 1.42, D: 0.98, force: 1.04, haul: 0.8, maw: [0.5, 2.3], bite: 'engulf', front: 'chest', side: 'arm', back: 'back', run: 'drag', hide: 'drag', next: { drag: 'chest', arm: 'chest', back: 'back' } },
  glass: { H: 1.3, D: 1.02, force: 0.86, haul: 0.92, maw: [0.45, 2.4], bite: 'stab', front: 'chest', side: 'arm', back: 'back', run: 'back', hide: 'arm', next: { arm: 'chest', back: 'chest' } },
  moth: { H: 1.4, D: 0.76, force: 0.94, haul: 1.02, maw: [0.52, 2.3], bite: 'sting', front: 'chest', side: 'chest', back: 'back', run: 'back', hide: 'arm', next: { arm: 'chest', back: 'back' } },
  child: { H: 1.46, D: 1.02, force: 0.95, haul: 0.88, maw: [0.3, 1.75], bite: 'jaw', front: 'waist', side: 'arm', back: 'waist', run: 'leg', hide: 'leg', next: { leg: 'waist', arm: 'waist', waist: 'waist' } },
};
// w - собственная частота качания, weak - куда хват слабее всего (x - вбок, z - вперёд и назад), arms - прижаты ли руки, p - наклон тела в покое, yaw - куда лицом относительно чудовища
export const GRIPS = {
  chest: { w: 5.4, weak: 'z', arms: true, p: 0, yaw: PI, limbs: 2, y: 0 },
  back: { w: 5.2, weak: 'z', arms: true, p: 0.16, yaw: 0, limbs: 2, y: 0 },
  arm: { w: 4.9, weak: 'x', arms: false, p: 0.05, yaw: PI * 0.72, limbs: 1, y: -0.06 },
  waist: { w: 5, weak: 'x', arms: false, p: 0.42, yaw: PI, limbs: 1, y: 0.1 },
  leg: { w: 4, weak: 'x', arms: false, p: PI * 0.93, yaw: PI, limbs: 1, y: 0.02 },
  drag: { w: 4.4, weak: 'x', arms: false, p: -PI * 0.46, yaw: PI, limbs: 1, y: 0 },
  head: { w: 4.3, weak: 'x', arms: false, p: 0, yaw: PI, limbs: 1, y: 0.06 },   // за голову одной лапой, лицом к себе: из этого хвата не вырваться
};
// Что откусит. Пять мест: голова, рука с плечом, нога, бок, голова вместе с плечом и рукой. Мешок с пятью жребиями перемешан: подряд одно и то же не выпадет.
// lift - насколько поднять тело, чтобы это место оказалось у пасти
export const MAUL = { head: { lift: -0.04 }, arm: { lift: 0.1 }, leg: { lift: 0.5 }, side: { lift: 0.24 }, half: { lift: 0.02 } };
export function maul(S) {
  const B = (S.mauls ||= []), r = S.Ri || S.R; if (!B.length) { B.push(...Object.keys(MAUL)); for (let i = B.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [B[i], B[j]] = [B[j], B[i]]; } if (B[B.length - 1] === S.mauled) B.unshift(B.pop()); }
  return { k: (S.mauled = B.pop()), side: r() < 0.5 ? 1 : -1, seed: r() };
}
const LIE = 0.24;   // высота середины тела, когда его волокут по полу

const K0 = { drag: -PI * 0.46, leg: -PI * 0.5, arm: 0.9 };   // как лежит тот, кого тянут из укрытия: ногами или руками вперёд
export const anat = (S) => BODY[S.body] || BODY.root;
export const held = (g) => g.state === 'held';

// Каким хватом брать: всё решают положение человека и то, куда он бежит
export function choose(S, m, g, from) {
  const B = anat(S), dx = g.x - m.x, dz = g.z - m.z, a = Math.atan2(dx, dz), v = hyp(g.vx, g.vz), away = v > 2.5 && (g.vx * dx + g.vz * dz) / v / (hyp(dx, dz) || 1) > 0.45, face = Math.cos(wrap(g.yaw - a - PI));   // 1 - смотрит на чудовище
  if (from === 'hide') return B.hide; if (away) return B.run; return face > 0.5 ? B.front : face < -0.5 ? B.back : B.side;
}

export function seize(S, m, g, from) {
  const B = anat(S), low = g.down > 0, k = from === 'head' ? 'head' : choose(S, m, g, low ? 'hide' : from), live = !g.bot, D = S.diff, r = S.R, near = live || !m.bot || S.g.some((o) => !o.bot && hyp(o.x - g.x, o.z - g.z) < 26), dx = g.x - m.x, dz = g.z - m.z, side = k === 'head' && m.reachS ? m.reachS : dx * Math.cos(m.yaw) - dz * Math.sin(m.yaw) >= 0 ? 1 : -1;
  const h = m.grab = g.grip = { m: m.id, g: g.id, k, side, from: from || '', ph: from === 'hide' ? 'pull' : 'seize', t: 0, pt: 0, c: [g.x, g.y + (g.hid ? 0.3 : 0.95), g.z], v: [g.vx, g.vy, g.vz], yaw: g.yaw, p: 0, r: 0, vp: 0, vr: 0, sx: 0, sz: 0, lift: 0, slip: 0, slack: 0, snag: 0, fight: 0, fx: 0, fz: 0, tug: 0, fend: 0, bite: 0, shone: false, tight: 0,
    str: B.force * (0.88 + 0.26 * r()) * (1 + 0.16 * (g.grabs || 0)) * (g.hurt ? 1.12 : 1) * (live ? D.grip ?? 1 : 1.25), live, near,
    stay: live ? (2.3 + r() * 2.3) * (D.stay ?? 1) : near ? 0.35 + r() * 1.1 : 0.05, wind: live ? 0.85 : near ? 0.42 : 0.3, shift: 0, flip: from === 'hide' ? -1 : 1, px: g.x, py: g.y + 0.95, pz: g.z, pyaw: g.yaw, pp: 0, pr: 0 };
  if (g.hid) { const c = g.hid.c; let b = c.at[0], bs = 1e9; for (const a of c.at) { const d = hyp(a.x - m.x, a.z - m.z) + hyp(a.x - g.x, a.z - g.z) * 0.6; if (d < bs) { bs = d; b = a; } } h.from0 = h.c.slice(); h.exit = [b.x + b.nx * 0.1, b.z + b.nz * 0.1]; h.T = 0.6; h.p = K0[k] ?? 0; h.cling = 0; h.cover = c.k; h.box = c.k === 'lock' ? c.prop : null; if (g.torch?.on && r() < 0.5) g.torch.on = false; }
  if (low) { h.stay = 0.12; h.wind = 0.55; h.c[1] = g.y + 0.3; h.p = K0[k] ?? 0; h.done = true; g.down = 0; }   // лежачего добивает сразу
  h.shift = k === 'head' || low ? 0 : live && B.next[k] && B.next[k] !== k ? h.stay * (0.4 + 0.25 * r()) : near && B.next[k] && B.next[k] !== k && r() < 0.35 ? 0.01 : 0;   // вдали от игрока перехвата никто не видит: он только отнимал у чудовища секунду
  if (live && m.bot && !S.pilot) g.stamina = Math.max(g.stamina, RULES.live.grit);   // страх придаёт сил: в лапах всегда есть чем бороться
  g.grabs = (g.grabs || 0) + 1; g.state = 'held'; g.hid = null; g.roll = 0; g.acting = 0; g.sneak = false; g.grab = null; g.stat.held = (g.stat.held || 0) + 1; m.lunge = m.wind = m.rec = 0; m.close = null; m.vx *= 0.35; m.vz *= 0.35;
  if (S.gear && live && from !== 'hide' && from !== 'head') { if (g.torch && S.Ri() < (GRIPS[k].arms ? 0.45 : 0.25)) drop(S, g, g.torch, 3.2, g.yaw + S.Ri() - 0.5, 0.35); }
  S.emit({ t: 'seize', id: g.id, m: m.id, k, x: g.x, y: g.y, z: g.z }); S.noise(g.x, g.z, 14, g.id); return h;
}

// Отпустить: how - 'free' вырвался, 'toss' бросило, 'drop' уронило. Тело остаётся там, где висело, и никогда не внутри стены
export function letGo(S, m, how, v = null) {
  const h = m.grab; if (!h) return; const g = S.g[h.g], M = S.map; m.grab = null; g.grip = null; const o = { x: h.c[0], z: h.c[2] }; g.y = Math.max(M.ground(o.x, o.z, 0.2, h.c[1] + 0.2), h.c[1] - 0.95); for (let i = 0; i < 6; i++) if (!M.collide(o, G.r, g.y + G.step)) break;
  g.x = o.x; g.z = o.z; g.yaw = h.yaw; g.ground = false; if (g.state === 'held') g.state = 'free'; else { g.y = M.ground(o.x, o.z, 0.24, g.y + 0.4); g.vx = g.vy = g.vz = 0; g.hang = h.c[1]; S.emit({ t: how === 'drop' ? 'letgo' : how, id: g.id, m: m.id, x: g.x, y: g.y, z: g.z }); return; } g.vx = v ? v[0] : h.v[0] * 0.5; g.vy = v ? v[1] : 0; g.vz = v ? v[2] : h.v[2] * 0.5; g.roll = 0; g.daze = how === 'toss' ? 0.75 : how === 'drop' ? 0.5 : 0.12; g.dazeF = how; if (how === 'drop' && h.live && m.bot && !S.pilot) g.imm = Math.max(g.imm, RULES.live.drop);
  if (how === 'free') { g.imm = Math.max(g.imm, 1.5); g.boost = 1.7; g.stamina = Math.max(g.stamina, 34); g.tired = false; g.stat.escapes = (g.stat.escapes || 0) + 1; m.rec = 0; m.eat = 0; m.numb = 1.15; m.cd = Math.max(m.cd, 1.6); if (S.big && !g.bot && m.bot && !S.pilot) { S.calm = S.t + RULES.live.rest; (m.brain.spare ||= {})[g.id] = S.t + S.diff.live.spare; } }
  S.emit({ t: how === 'free' ? 'slipped' : how === 'drop' ? 'letgo' : how, id: g.id, m: m.id, x: g.x, y: g.y, z: g.z });
}

// Сколько ноша отнимает у шага
export const haul = (S, m) => { const h = m.grab; if (!h) return 1; return h.k === 'head' ? (h.ph === 'hurl' ? 0.25 : h.ph === 'seize' ? 0.5 : Z.haul) * (1 - 0.6 * h.snag) : (h.ph === 'pull' ? 0 : h.ph === 'seize' ? 0.25 : h.ph === 'bite' ? 0.12 : h.ph === 'shift' ? 0.45 : h.ph === 'shake' ? 0.2 : 1) * anat(S).haul * (1 - 0.75 * h.snag) * (h.post ? 0.4 : 1); };
const phase = (S, h, p) => { h.ph = p; h.pt = 0; };
const gape = (S, m, g, h) => { phase(S, h, 'bite'); if (S.kill && !S.kill.plague) h.maul ||= maul(S); S.emit({ t: 'maw', id: g.id, m: m.id, k: h.maul?.k, x: m.x, y: m.y + anat(S).maw[1], z: m.z }); };

// Один такт хвата. bite(S, m, g, h) решает, чем кончился укус: раной, заражением или смертью
export function stepGrip(S, m, dt, bite) {
  const h = m.grab, g = S.g[h.g], B = anat(S), M = S.map, I = g.in, live = h.live; let K = GRIPS[h.k]; h.t += dt; h.pt += dt; h.px = h.c[0]; h.py = h.c[1]; h.pz = h.c[2]; h.pyaw = h.yaw; h.pp = h.p; h.pr = h.r;
  if (m.stun > 0) return letGo(S, m, 'drop');
  // ---- тянет из укрытия: тело ползёт по полу к краю, а человек цепляется за что может
  if (h.ph === 'pull') {
    const a = h.from0, k = ss(0, 1, h.pt / h.T); h.v = [(a[0] + (h.exit[0] - a[0]) * k - h.c[0]) / dt, 0, (a[2] + (h.exit[1] - a[2]) * k - h.c[2]) / dt]; h.c[0] += h.v[0] * dt; h.c[2] += h.v[2] * dt; h.c[1] = mix(a[1], LIE, k); const f = Math.atan2(h.exit[0] - a[0], h.exit[1] - a[2]) + (h.k === 'arm' ? 0 : PI); h.yaw += wrap(f - h.yaw) * Math.min(1, dt * 9); h.r = Math.sin(h.t * 9) * 0.12; g.arms = 1; h.tug = Math.max(0, h.tug - dt);
    if (live && I.tug) { I.tug = false; if (h.tug <= 0 && h.cling < 2 && g.stamina > 12 && k < 0.8) { h.tug = 0.5; h.cling++; g.stamina -= 14; h.pt = Math.max(0, h.pt - 0.34); h.slip += 0.14; h.T += 0.06; S.emit({ t: 'cling', id: g.id, m: m.id, x: h.c[0], y: h.c[1], z: h.c[2] }); } }
    if (live && S.gear && I.throw && g.hold?.k === 'salt') { I.throw = false; S.smack(m, g, g.hold); }
    if (h.pt >= h.T) { phase(S, h, 'seize'); h.t = 0; h.vp = h.vr = h.sx = h.sz = 0; h.pb = h.p; } I.light = I.throw = false; I.put = 0; g.x = h.c[0]; g.z = h.c[2]; g.y = 0; g.vx = h.v[0]; g.vz = h.v[2]; g.vy = 0; g.yaw = h.yaw; return;
  }
  const head = h.k === 'head', wa = h.wa = head && h.ph === 'hurl' ? h.side * (h.pt < Z.heave * 0.7 ? 1.15 * ss(0, 0.7, h.pt / Z.heave) : 1.15 - 1.5 * ss(0.7, 1, h.pt / Z.heave)) : 0, sy = Math.sin(m.yaw + wa), cy = Math.cos(m.yaw + wa), up = ss(0, head ? 0.35 : 0.6, h.t), lying = h.k === 'drag', fl = M.ground(h.c[0], h.c[2], 0.2, lying ? h.c[1] + 0.25 : Math.max(m.y + 0.36, h.c[1] - 0.82)), shut = !M.arm(m.x, m.y + 1.25, m.z, h.c[0], lying ? m.y + 1.25 : Math.max(h.c[1], m.y + 1), h.c[2]);
  // между лапой и ношей угол стены: прижимает к себе, а того, кого волок, поднимает на руки
  const vm = hyp(m.vx, m.vz), soon = !shut && vm > 1.5 && !lying && !M.arm(m.x + m.vx * 0.2, m.y + 1.25, m.z + m.vz * 0.2, h.c[0] + h.v[0] * 0.2, Math.max(h.c[1], m.y + 1), h.c[2] + h.v[2] * 0.2);
  h.tuck = cl((h.tuck || 0) + (shut || soon ? dt * 9 : h.snag > 0.4 ? dt * 5 : -dt * 1.6)); h.post = shut; if (shut && lying) { h.shut = (h.shut || 0) + dt; if (h.shut > 0.12) { h.k = 'chest'; h.shift = 0; h.t = Math.min(h.t, 0.25); phase(S, h, 'shift'); K = GRIPS.chest; S.emit({ t: 'shift', id: g.id, m: m.id, x: h.c[0], y: h.c[1], z: h.c[2] }); } }

  // ---- борьба: раскачать себя и рвануться. Стик - куда тянет тело, рывок - кнопкой, и важно, когда
  let fx = 0, fz = 0, tug = false; const st = 0.45 + 0.55 * g.stamina / G.stamina;
  if (live) { const s = Math.sin(h.yaw), c = Math.cos(h.yaw); let mx = I.mx, mz = I.mz; const l = hyp(mx, mz); if (l > 1) { mx /= l; mz /= l; } fx = mx * c - mz * s; fz = mx * s + mz * c; tug = I.tug; I.tug = false; g.stamina = cl(g.stamina - dt * (3 + 8 * Math.min(1, l)), 0, G.stamina); }
  else { const w = K.w * 0.97, q = h.t * w + g.id * 2.1; fx = Math.sin(q) * (K.weak === 'x' ? 0.8 : 0.3); fz = Math.cos(q * 0.9) * (K.weak === 'z' ? 0.8 : 0.3); }
  h.fx = fx; h.fz = fz; h.fight += (Math.min(1, hyp(fx, fz)) - h.fight) * Math.min(1, dt * 6); h.tug = Math.max(0, h.tug - dt); h.slack = Math.max(0, h.slack - dt * 1.4); g.arms = !K.arms || h.slip > h.str * 0.38 ? 1 : 0;

  // ---- середина тела тянется за лапой, как груз на пружине
  const own = head && !m.bot && !S.pilot;   // у живого игрока схваченный за голову висит на вытянутой лапе: видно и его, и куда бросать
  const D = (lying ? 1.5 : B.D * (h.k === 'arm' ? 1.12 : 1) + (own ? 0.62 : 0)) * (1 - (lying ? 0.3 : 0.42) * h.tuck), off = (h.k === 'arm' ? 0.42 * h.side : head ? 0.34 * h.side : h.k === 'leg' || h.k === 'waist' ? 0.12 * h.side : 0) * (1 - h.tuck), near = h.ph === 'bite' ? ss(0.1, 0.9, h.pt / h.wind) * Math.min(0.22, B.D - 0.68) : 0, hop = h.k === 'leg' ? 0.02 : 0;
  h.raise = (h.raise || 0) + ((h.maul && h.ph === 'bite' ? MAUL[h.maul.k].lift : 0) - (h.raise || 0)) * Math.min(1, dt * 7);
  let tx, tz, ty = lying ? fl + LIE : m.y + mix(0.95, own ? Math.max(0.97, B.maw[1] - 0.95) + h.lift : B.H + K.y + hop + h.lift + h.raise, up);
  if (lying) { let ax = h.c[0] - m.x, az = h.c[2] - m.z, l = hyp(ax, az) || 1; const q = Math.min(l, D); tx = m.x + ax / l * q; tz = m.z + az / l * q; }   // волочится следом, куда тянут
  else { tx = m.x + sy * (D - near) + cy * off; tz = m.z + cy * (D - near) - sy * off; }
  const w = (lying ? 9 : 14) * (0.45 + 0.55 * up), z = lying ? 0.9 : 0.42, ox = h.v[0], oz = h.v[2]; const soft = (i, to) => { const a = (to - h.c[i]) * w * w - 2 * z * w * (h.v[i] - (i === 1 ? 0 : i ? m.vz : m.vx)); h.v[i] += a * dt; h.c[i] += h.v[i] * dt; }; soft(0, tx); soft(1, ty); soft(2, tz);
  // ---- столы, стены и стволы держат тело так же, как живого
  { const low = lying ? h.c[1] + 0.25 : h.c[1] - 0.72, o = { x: h.c[0], z: h.c[2] }, hit = M.collide(o, lying ? 0.26 : 0.3, Math.max(low, fl + 0.12)), px = o.x - h.c[0], pz = o.z - h.c[2], d = hyp(px, pz); if (hit && d > 1e-4) { const nx = px / d, nz = pz / d, vn = h.v[0] * nx + h.v[2] * nz; h.c[0] = o.x; h.c[2] = o.z; if (vn < 0) { h.v[0] -= nx * vn * 1.25; h.v[2] -= nz * vn * 1.25; if (vn < -1.7 && (h.knock || 0) < h.t) { h.knock = h.t + 0.45; h.slack = Math.min(1, h.slack + 0.35); const s = Math.sin(h.yaw), c = Math.cos(h.yaw); h.vr += (nx * c - nz * s) * -vn * 0.7; h.vp += (nx * s + nz * c) * -vn * 0.7; S.emit({ t: 'thud', id: g.id, m: m.id, x: h.c[0], y: h.c[1], z: h.c[2], v: -vn, room: M.regionAt(h.c[0], h.c[2]) }); } } }
    if (h.c[1] < fl + LIE) { h.c[1] = fl + LIE; h.v[1] = Math.max(0, h.v[1]); }
    const e = hyp(h.c[0] - tx, h.c[2] - tz); h.snag += (cl((e - 0.3) / 0.7) - h.snag) * Math.min(1, dt * 8); h.lift += ((h.snag > 0.35 && !lying ? 0.45 : 0) - h.lift) * Math.min(1, dt * 2.2);   // застрял - приподнимет повыше
    if (h.snag > 0.6 && !lying) { h.slip += dt * 0.25 * h.str; } const far = hyp(h.c[0] - m.x, h.c[2] - m.z); if (far > D + 1.25) return letGo(S, m, 'drop'); }
  // ---- качание: тело отстаёт от лапы, а человек раскачивает его сам
  { const s = Math.sin(h.yaw), c = Math.cos(h.yaw), ax = (h.v[0] - ox) / dt, az = (h.v[2] - oz) / dt, lx = ax * c - az * s, lz = ax * s + az * c, W = K.w * K.w, grab = h.ph === 'seize' ? 0.4 : h.ph === 'bite' ? 0.55 : 1, J = W * 0.27 * st * grab, zt = 0.13 + (h.ph === 'bite' ? 0.2 : 0) + (lying ? 0.3 : 0), F = cl(1 / 1, 0, 1) / 1.1;
    h.vr += (-W * h.sx - 2 * zt * K.w * h.vr + J * fx - cl(lx, -30, 30) * F * 0.55) * dt; h.vp += (-W * h.sz - 2 * zt * K.w * h.vp + J * fz - cl(lz, -30, 30) * F * 0.55) * dt; h.sx += h.vr * dt; h.sz += h.vp * dt; const A = hyp(h.sx, h.sz), top = 1.05; if (A > top) { h.sx *= top / A; h.sz *= top / A; h.vr *= 0.9; h.vp *= 0.9; }
    h.r += (h.sx * (lying ? 0.35 : 0.8) + (h.k === 'arm' ? 0.3 * h.side : 0) - h.r) * Math.min(1, dt * 20); const low = lying || h.k === 'leg', rest = low ? Math.abs(K.p) * h.flip * up : K.p; h.pb = h.pb === undefined ? 0 : h.pb + (rest - h.pb) * Math.min(1, dt * 7); h.p = h.pb + h.sz * (lying ? 0.2 : 0.8) * (h.k === 'leg' ? -1 : 1);
    const face = low ? (lying ? Math.atan2(h.c[0] - m.x, h.c[2] - m.z) : m.yaw) + (h.flip > 0 ? 0 : PI) : m.yaw + K.yaw * (h.k === 'arm' ? h.side : 1); h.yaw += wrap(face - h.yaw) * Math.min(1, dt * (h.ph === 'seize' ? 5 : 7)); }

  // ---- держит или нет
  const A = hyp(h.sx, h.sz) , amp = hyp(A, hyp(h.vr, h.vp) / K.w), al = amp > 0.01 ? (K.weak === 'x' ? hyp(h.sx, h.vr / K.w) : hyp(h.sz, h.vp / K.w)) / amp : 0, slack = h.ph === 'shift' ? 2.1 : h.ph === 'seize' ? 0.4 : h.ph === 'bite' ? 0.5 : h.ph === 'shake' ? 0.15 : 1 + h.slack; h.amp = amp; h.loose = slack;
  if (head) { if (live) { I.throw = I.light = false; I.put = 0; I.tug = false; } }
  else if (h.done);
  else if (live) {
    const eff = m.bot && !S.pilot && !g.bot ? S.big ? RULES.live.slipBig : RULES.live.slip : 1;
    h.slip += eff * Math.max(0, amp - 0.34) * (0.4 + 0.6 * al) * slack * st * 0.42 * dt * (h.fight > 0.2 ? 1 : 0.2); h.slip = Math.max(0, h.slip - dt * (h.fight > 0.2 ? 0.015 : 0.07));
    if (tug && h.tug <= 0) {   // рывок: в размахе и на слабине помогает, наугад только выматывает
      h.tug = 0.62; const late = h.ph === 'bite' && h.pt > h.wind * 0.42;
      if (late && g.arms && h.fend < 2 && g.stamina > 14) { h.fend++; g.stamina -= 22; const ok = S.R() < 0.86 - 0.34 * (h.fend - 1); if (ok) { phase(S, h, 'hold'); h.stay = 1.1 + S.R() * 1.2; h.shift = 0; h.slack = 0.8; h.bite = 0; m.numb = 0.35; h.vp += 2.2; S.emit({ t: 'fend', id: g.id, m: m.id, x: h.c[0], y: h.c[1] + 0.5, z: h.c[2] }); } }
      else { const good = amp > 0.5; g.stamina = Math.max(0, g.stamina - (good ? 9 : 13)); if (good) h.slip += eff * 0.17 * cl(amp, 0, 1) * (0.5 + 0.5 * al) * slack * st; else h.slip = Math.max(0, h.slip - 0.04); const q = good ? 1.7 : 0.7; h.vr += Math.sign(h.vr || fx || 1) * q * (K.weak === 'x' ? 1 : 0.3); h.vp += Math.sign(h.vp || fz || 1) * q * (K.weak === 'z' ? 1 : 0.3); S.emit({ t: 'tug', id: g.id, m: m.id, good, x: h.c[0], y: h.c[1], z: h.c[2] }); }
    }
    if (S.gear && g.arms) {   // свободная рука пускает в ход то, что держит
      if (I.throw && g.hold && h.ph !== 'seize') { I.throw = false; const it = g.hold; if (it.k === 'salt') { S.smack(m, g, it); return; } it.gone = true; g.hold = null; S.emit({ t: 'crash', k: it.k, x: m.x + sy * 0.4, y: m.y + B.maw[1], z: m.z + cy * 0.4, v: 7 }); h.slip += 0.42; h.slack = 1; m.numb = 0.5; if (h.ph === 'bite') { phase(S, h, 'hold'); h.stay = 1; } }
      if (I.light && g.torch) { g.torch.on = !g.torch.on; S.emit({ t: 'click', id: g.id, on: g.torch.on, x: g.x, y: g.y + 1.2, z: g.z }); if (g.torch.on && !h.shone && S.body !== 'moth') { h.shone = true; h.slack = Math.min(1.2, h.slack + 0.9); } }
    }
    I.throw = I.light = false; I.put = 0;
    if (h.slip >= h.str) return letGo(S, m, 'free', [sy * 3.4 + h.v[0] * 0.4, 2.2, cy * 3.4 + h.v[2] * 0.4]);
    if (h.slip > h.str * 0.72 && h.tight < 1 && h.ph === 'hold') { h.tight++; phase(S, h, 'shake'); S.emit({ t: 'shake', id: g.id, m: m.id, x: h.c[0], y: h.c[1], z: h.c[2] }); }   // чует, что добыча уходит: встряхивает и сжимает крепче
  } else if (h.near && h.ph === 'hold' && h.stay > 0.6 && S.R() < dt * 0.045) return letGo(S, m, 'free', [sy * 3, 2, cy * 3]);

  // ---- чего хочет чудовище
  const J = m.in, hand = !m.bot && !S.pilot;
  if (h.done && h.ph === 'hold') { if (h.pt > h.stay) { gape(S, m, g, h); } }
  else if (head) {
    if (h.ph === 'seize') { if (h.pt > 0.22) phase(S, h, 'hold'); } else if (h.ph === 'hold') { if ((hand ? J.grab || J.lunge : h.go) || h.pt > (m.bot && !S.pilot ? Z.lug : Z.hold)) { J.grab = J.lunge = false; phase(S, h, 'hurl'); S.emit({ t: 'heave', id: g.id, m: m.id, x: m.x, y: m.y + 2, z: m.z }); } } else if (h.pt >= Z.heave) return release(S, m);
  }
  else if (h.ph === 'seize') { if (h.pt > (hand ? 0.2 : h.live ? 0.42 : 0.3)) phase(S, h, 'hold'); }
  else if (h.ph === 'hold') {
    if (hand) { h.stay = Math.max(h.stay, 9); if (J.sense) { J.sense = false; phase(S, h, 'hold'); return toss(S, m, 8.2); } if (J.lunge || h.t > 7) { J.lunge = false; h.wind = 0.3; gape(S, m, g, h); } else if (h.t > 3.2 && S.R() < dt * 0.16) return letGo(S, m, 'free', [sy * 3, 2, cy * 3]); }
    else if (h.shift && h.pt > h.shift) { h.shift = 0; phase(S, h, 'shift'); S.emit({ t: 'shift', id: g.id, m: m.id, x: h.c[0], y: h.c[1], z: h.c[2] }); }
    else if (h.pt > h.stay) { gape(S, m, g, h); }
  } else if (h.ph === 'shift') { if (h.pt > (live ? 0.5 : 0.25)) { h.k = h.shut > 0.12 ? h.k : B.next[h.k] || h.k; h.shut = 0; h.stay = Math.max(0.7, h.stay * 0.5); phase(S, h, 'hold'); } else if (h.pt > 0.22 && !h.swap) { h.swap = true; } }
  else if (h.ph === 'shake') { const q = Math.sin(h.pt * 34) * 9; h.vr += q * dt * 5; h.vp += q * dt * 3; if (h.pt > 0.5) { h.slip *= 0.62; h.str *= 1.05; phase(S, h, 'hold'); h.stay = Math.max(0.6, h.stay * 0.5); } }
  else if (h.ph === 'bite') { h.bite = cl(h.pt / h.wind); if (h.pt >= h.wind) { const c = h.c.slice(); bite(S, m, g, h); if (hand) m.cd = Math.min(m.cd, 0.4); if (m.grab) { if (g.state === 'held') { g.state = 'free'; toss(S, m, hand ? 2.4 : live ? 5.2 : 3.6); } else letGo(S, m, 'drop', [sy * 0.8, 0, cy * 0.8]); } void c; } return; }
  h.bite = Math.max(0, h.bite - dt * 3);
  g.x = h.c[0]; g.z = h.c[2]; g.y = Math.max(fl, h.c[1] - 0.95); g.vx = h.v[0]; g.vz = h.v[2]; g.vy = 0; g.yaw = h.yaw;
}
// бросок: тело летит туда, где свободно
export function toss(S, m, v) {
  const h = m.grab, M = S.map, H = h.c[1]; let a = m.yaw, best = -1; for (const q of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const y = m.yaw + q; let d = 0.4; while (d < 5 && !M.solidAt(h.c[0] + Math.sin(y) * d, H, h.c[2] + Math.cos(y) * d) && !M.solidAt(h.c[0] + Math.sin(y) * d, 0.6, h.c[2] + Math.cos(y) * d)) d += 0.3; const s = d - Math.abs(q) * 0.8; if (s > best) { best = s; a = y; } }
  letGo(S, m, 'toss', [Math.sin(a) * v, 2.6, Math.cos(a) * v]);
}
