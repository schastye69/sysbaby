// Своё тело вблизи: перчатка, рукав, куртка, нога с сапогом. Здесь грубая форма, кости и развёртка.
// Мелочи (швы, строчку, заломы, потёртости) печёт в текстуры tools/bake.mjs по этой же форме.
import * as THREE from '../vendor/three.min.js';
import { smin, cap, ell, net } from './sculpt.js';
import { ss, mix, cl } from './motion.js';

const { max, min, abs, hypot, sin, cos, exp, atan2, PI } = Math, G = (x, w) => exp(-((x / w) ** 2));
export const ATLAS = { h: [1024, 1024], b: [1536, 1440], p: [512, 512] };

// ---------- кисть левая, в своих осях: пальцы вниз (-y), ладонь к телу (-x), большой палец вперёд (+z). Правая - зеркало
export const FAN = [0.2, 0.05, -0.1, -0.27];
const FING = [[0.0315, -0.087, [0.041, 0.025, 0.021], 0.0089], [0.0104, -0.093, [0.045, 0.029, 0.022], 0.0092], [-0.0112, -0.09, [0.042, 0.027, 0.021], 0.0089], [-0.0322, -0.081, [0.033, 0.02, 0.019], 0.0079]];
const nrm = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const line = (o, d, l) => { const P = [o]; for (const q of l) { const e = P[P.length - 1]; P.push([e[0] + d[0] * q, e[1] + d[1] * q, e[2] + d[2] * q]); } return P; };
export const LINES = FING.map(([z, y, l, r], i) => { const d = [0, -cos(FAN[i]), sin(FAN[i])]; return { P: line([0.001, y, z], d, l), d, l, r, ref: [1, 0, 0] }; });
{ const d = nrm([-0.3, -0.66, 0.69]), l = [0.044, 0.035, 0.027], x0 = [0.42, 0.35, 0.84], k = -dot(x0, d); LINES.push({ P: line([-0.008, -0.02, 0.026], d, l), d, l, r: 0.0122, th: true, ref: nrm([x0[0] + d[0] * k, x0[1] + d[1] * k, x0[2] + d[2] * k]) }); }
for (const L of LINES) { L.len = L.l[0] + L.l[1] + L.l[2]; L.side = crs(L.d, L.ref); }
export const FAT = { rain: 1.0, winter: 1.1, bee: 1.05, haz: 1.07 };
const prof = (L, s) => { const j1 = G(s - L.l[0], 0.0065), j2 = G(s - L.l[0] - L.l[1], 0.0055), t = s / L.len; return L.th ? mix(0.0152, 0.0112, min(1, t * 1.25)) + 0.0006 * j1 + 0.0007 * j2 : L.r * (1.05 - 0.15 * t) + 0.0005 * j1 + 0.0004 * j2; };
// палец i: вдоль оси s, вокруг оси th (0 - тыльная сторона), расстояние до поверхности q
export function finger(i, x, y, z, fat, o) { const L = LINES[i], a = L.P[0], px = x - a[0], py = y - a[1], pz = z - a[2], s = px * L.d[0] + py * L.d[1] + pz * L.d[2], c = cl(s, 0, L.len), ex = px - L.d[0] * c, ey = py - L.d[1] * c, ez = pz - L.d[2] * c; o.s = s; o.q = hypot(ex, ey, ez) - prof(L, c) * fat; o.th = atan2(px * L.side[0] + py * L.side[1] + pz * L.side[2], px * L.ref[0] + py * L.ref[1] + pz * L.ref[2]); return o; }
const O = { s: 0, q: 0, th: 0 };
function gloveLow(kind) {
  const fat = FAT[kind];
  return (x, y, z) => {
    const e = cl((y + 0.09) / 0.09, 0, 1), hw = mix(0.0405, 0.0275, e) * (0.9 + fat * 0.1);
    let d = hypot(max(abs(x - 0.001) - 0.0062 * fat, 0), max(abs(y + 0.044) - 0.041, 0), max(abs(z) - hw + 0.011, 0)) - 0.0102 * fat;
    d = smin(d, ell(x, y, z, [-0.013, -0.04, 0.021], [0.0155, 0.034, 0.0175]), 0.012); d = smin(d, ell(x, y, z, [-0.011, -0.05, -0.024], [0.0135, 0.035, 0.0145]), 0.012);
    d = smin(d, (hypot(x / 0.0205, z / 0.0275) - 1) * 0.0215 + max(0, abs(y - 0.02) - 0.05) * 2, 0.018);
    let f = 1; for (let i = 0; i < 4; i++) { const q = finger(i, x, y, z, fat, O).q; if (q < f) f = q; if (q < 0.03) { const P = LINES[i].P[0]; d = smin(d, ell(x, y, z, [0.0072, P[1] + 0.005, P[2]], [0.0088, 0.0125, 0.0086]), 0.008); d += 0.0011 * G(z - P[2] * (0.55 + 0.45 * cl(-y / 0.09, 0, 1)) - 0.0105, 0.0035) * (x > 0 ? 1 : 0) * ss(0, 0.045, -y); } }
    d = smin(d, f, 0.007); d = smin(d, finger(4, x, y, z, fat, O).q, 0.013);
    const a = atan2(z, x);
    if (kind === 'rain') { const r = hypot(x / 0.9, z / 1.12), R = 0.0298 + cl(y + 0.005, 0, 0.1) * 0.075 + sin(a * 5 + y * 60) * 0.0009; d = smin(d, max(abs(r - R) - 0.002, abs(y - 0.028) - 0.034), 0.005); }
    if (kind === 'winter') { const r = hypot(x / 0.92, z / 1.1); d = smin(d, max(abs(r - 0.0325 - 0.0012 * sin(y * 90)) - 0.0042, abs(y - 0.026) - 0.036), 0.005); }
    if (kind === 'bee') { const r = hypot(x / 0.9, z / 1.14), R = 0.0315 + max(0, y) * 0.12 + sin(a * 4 + 1 + y * 30) * 0.0014; d = smin(d, max(abs(r - R) - 0.002, abs(y - 0.036) - 0.046), 0.005); }
    if (kind === 'haz') { const r = hypot(x / 0.9, z / 1.14), R = 0.0312 + max(0, y) * 0.1 + sin(a * 3 + 1 + y * 24) * 0.0007; d = smin(d, max(r - R - 0.0017, abs(y - 0.034) - 0.046), 0.006); }   // крага уходит под проклеенный рукав
    return d;
  };
}
// на какую кость и с каким весом: кожа держится за фаланги, на сгибах плавно переходит с одной на другую
function gloveSkin(x, y, z) {
  let best = -1, bd = 1e9, bs = 0; LINES.forEach((L, k) => { const q = cap(x, y, z, L.P[0], L.P[3], 0, 0) / L.r, s = finger(k, x, y, z, 1, O).s; if (s > (L.th ? 0.004 : -0.012) && q < (L.th ? 2 : 2.6) && q < bd) { bd = q; best = k; bs = s; } });
  if (best < 0) { const w = ss(-0.012, 0.022, y); return [[0, 1 - w], [16, w]]; } const L = LINES[best], b = 1 + best * 3, a0 = L.th ? ss(0.004, 0.026, bs) * (1 - ss(1.25, 2, bd)) : ss(-0.011, 0.007, bs), a1 = ss(L.l[0] - 0.008, L.l[0] + 0.008, bs), a2 = ss(L.l[0] + L.l[1] - 0.007, L.l[0] + L.l[1] + 0.007, bs);
  return [[0, 1 - a0], [b, a0 * (1 - a1)], [b + 1, a0 * a1 * (1 - a2)], [b + 2, a0 * a1 * a2]];
}
const RF = 0.0095, RT = 0.0128, RP = 0.0345;   // приведённые радиусы: по ним угол становится шириной
const glove = (kind) => ({
  key: 'glove', atlas: 'h', f: gloveLow(kind), lo: [-0.064, -0.205, -0.075], hi: [0.05, kind === 'bee' || kind === 'haz' ? 0.09 : 0.07, 0.118], cell: 0.0032, bones: 'hand', skin: gloveSkin,
  chart(x, y, z, nx, ny, nz) { let best = 5, bd = 1.75; for (let i = 0; i < 5; i++) { const L = LINES[i], q = finger(i, x, y, z, 1, O), r = (q.q + L.r) / L.r; if (q.s > (L.th ? 0.012 : -0.004) && r < bd) { bd = r; best = i; } } if (best === 5 && y > 0.0 && x * nx + z * nz < 0) best = 6; return best; },
  uv(id, x, y, z, o) { if (id < 5) { const L = LINES[id], q = finger(id, x, y, z, 1, O), R = L.th ? RT : RF; o.u = q.th * R; o.per = 2 * PI * R; const rho = q.q + prof(L, cl(q.s, 0, L.len)); if (q.s <= L.len) o.v = q.s; else { const dz = q.s - L.len, rr = Math.sqrt(max(0, rho * rho - dz * dz)); o.v = L.len + atan2(dz, rr) * R; } } else { const r = hypot(x / 0.55, z); o.u = atan2(z, x / 0.55) * RP; o.per = 2 * PI * RP; o.v = y + (y > 0.045 ? max(0, 0.05 - r) * 0.5 : 0); } return o; },
  rect: [[...Array(4)].map((_, i) => ({ x: 8 + i * 214, y: 8, w: 206, h: 366, k: 3200, v0: -0.006 })), { x: 8 + 4 * 214, y: 8, w: 152, h: 366, k: 1700, v0: -0.004, kv: 2700 }, { x: 8, y: 384, w: 780, h: 630, k: 3420, v0: -0.106 }, { x: 798, y: 384, w: 218, h: 400, k: 920, v0: -0.03, kv: 2900 }].flat(),
});

// ---------- тело: оси и точки те же, что у костей в gardener.js
const SH = [0.175, 1.42, 0], EL = [0.345, 1.2, -0.01], WR = [0.485, 0.99, 0.03]; const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => hypot(...a);
export const ARM = { l1: len(sub(EL, SH)), l2: len(sub(WR, EL)) }; ARM.L = ARM.l1 + ARM.l2; const D1 = nrm(sub(EL, SH)), D2 = nrm(sub(WR, EL)), perp = (d) => { const r = [0.82, 0.57, 0], k = -dot(r, d); return nrm([r[0] + d[0] * k, r[1] + d[1] * k, r[2] + d[2] * k]); }, R1 = perp(D1), R2 = perp(D2), S1 = crs(D1, R1), S2 = crs(D2, R2);
// рукав: вдоль руки s (0 плечо, ARM.L запястье), вокруг th (0 - наружу и вверх), r - от оси
export function sleeve(x, y, z, o) { const t = cl((x - EL[0]) * (D1[0] + D2[0]) + (y - EL[1]) * (D1[1] + D2[1]) + (z - EL[2]) * (D1[2] + D2[2]), -1, 1) > 0, A = t ? EL : SH, d = t ? D2 : D1, r = t ? R2 : R1, q = t ? S2 : S1, px = x - A[0], py = y - A[1], pz = z - A[2], s = px * d[0] + py * d[1] + pz * d[2], a = px * r[0] + py * r[1] + pz * r[2], b = px * q[0] + py * q[1] + pz * q[2]; o.s = s + (t ? ARM.l1 : 0); o.r = hypot(a, b); o.th = atan2(b, a); return o; }
export const SLV = { rain: [0.066, 0.057, 0.0465, 0.0475], winter: [0.078, 0.069, 0.056, 0.053], bee: [0.07, 0.061, 0.05, 0.05], haz: [0.078, 0.07, 0.056, 0.0425] };
const sleeveR = (kind, s, th) => {
  const [a, b, c, d] = SLV[kind], { l1, L } = ARM; let r = s < l1 ? mix(a, b, ss(0, l1, s)) : s < L - 0.06 ? mix(b, c, ss(l1, L - 0.06, s)) : mix(c, d, ss(L - 0.06, L, s));
  if (kind === 'winter') r += abs(cos((s - 0.012) * PI / 0.047)) * 0.0055 - 0.003;
  else { const e = G(s - l1 - 0.012, 0.07), w = G(s - L + 0.105, 0.045); r += (kind === 'haz' ? 1.5 : 1) * e * 0.0042 * sin((s + 0.013 * sin(th * 2 + 0.7)) * 2 * PI / 0.034) * (0.6 + 0.4 * cos(th - 2.6)) + w * 0.0034 * sin((s + 0.008 * sin(th * 2 - 0.4) + 0.004 * sin(th * 3)) * 2 * PI / 0.025) + 0.0016 * sin(th * 3 + s * 26); }
  return r;
};
const OS = { s: 0, th: 0, r: 0 };
const sleeveLow = (kind) => (x, y, z) => { const q = sleeve(x, y, z, OS), R = sleeveR(kind, q.s, q.th); let d = max((q.r - R) * 0.92, q.s - ARM.L + 0.003, -q.s - 0.05); if (q.s > ARM.L - 0.075) d = max(d, R - 0.0088 - q.r); return d; };
const sleevePart = (kind) => ({
  key: 'sleeve', atlas: 'b', f: sleeveLow(kind), lo: [0.09, 0.93, -0.13], hi: [0.56, 1.51, 0.15], cell: 0.0066, bones: 'body',
  skin(x, y, z) { const q = sleeve(x, y, z, OS), e = ss(ARM.l1 - 0.045, ARM.l1 + 0.045, q.s), h = ss(ARM.L - 0.03, ARM.L, q.s) * 0.3, c = 1 - ss(-0.02, 0.05, q.s); return [['chest', c], ['armL', (1 - e) * (1 - c)], ['foreL', e * (1 - h)], ['handL', e * h]]; },
  chart(x, y, z, nx, ny, nz) { const q = sleeve(x, y, z, OS), px = nx * D2[0] + ny * D2[1] + nz * D2[2], rad = nx * R2[0] + ny * R2[1] + nz * R2[2], sid = nx * S2[0] + ny * S2[1] + nz * S2[2]; return q.s > ARM.L - 0.09 && rad * cos(q.th) + sid * sin(q.th) < -0.15 && px < 0.8 ? 1 : 0; },
  uv(id, x, y, z, o) { const q = sleeve(x, y, z, OS); o.u = q.th * 0.05; o.per = 2 * PI * 0.05; o.v = id ? q.s : (q.s < 0.27 ? (q.s - 0.27) * 0.42 : q.s - 0.27) + (q.s > ARM.L - 0.006 ? max(0, 0.05 - q.r) : 0); return o; },
  rect: [{ x: 8, y: 8, w: 612, h: 832, k: 1860, v0: -0.137, kv: 1990 }, { x: 1290, y: 8, w: 238, h: 190, k: 720, v0: ARM.L - 0.095, kv: 1900 }],
});
// нога: v - высота, th - вокруг оси ноги (0 - вперёд, плюс - наружу)
const HP = [0.095, 0.92, 0], KN = [0.105, 0.5, 0.012], AN = [0.11, 0.09, -0.015]; export const legAt = (y) => (y > KN[1] ? [mix(KN[0], HP[0], (y - KN[1]) / 0.42), mix(KN[2], HP[2], (y - KN[1]) / 0.42)] : [mix(AN[0], KN[0], (y - AN[1]) / 0.41), mix(AN[2], KN[2], (y - AN[1]) / 0.41)]);
export const BOOT = { rain: 0.345, winter: 0.33, bee: 0.3, haz: 0.37 };
export function shoe(x, y, z) {   // союзка: носок выше подошвы, подъём, пятка
  const X = x - 0.112 - 0.012 * ss(0.02, 0.16, z) + (z > 0.08 ? (z - 0.08) * 0.1 : 0), w = z < 0 ? mix(0.034, 0.039, ss(-0.08, 0, z)) : mix(0.039, 0.0475, ss(0, 0.09, z)) * (1 - 0.18 * ss(0.12, 0.19, z)), top = z < 0.03 ? 0.105 : mix(0.105, 0.062, ss(0.03, 0.125, z)) - 0.012 * ss(0.14, 0.19, z);
  const cz = z - 0.05, L = 0.128, over = max(0, abs(cz) - L + w), k = hypot(X, over) / w; const body = max((k - 1) * w * 0.9, y - top + 0.02 * k ** 3 * (z > 0 ? 1 : 0.4) + (hypot(X / w, 0) ** 2) * 0.012); return body; }
const legLow = (kind) => {
  const B = BOOT[kind], wide = { rain: 0, winter: 0.007, bee: 0.004, haz: 0.009 }[kind];
  return (x, y, z) => {
    const [cx, cz] = legAt(y), X = x - cx, Z = z - cz, r = hypot(X, Z), th = atan2(X, Z);
    // штанина: колено, гармошка над голенищем
    let R = (y > 0.5 ? mix(0.069, 0.089, ss(0.5, 0.92, y)) : mix(0.0655, 0.069, ss(B, 0.5, y))) + wide; const st = G(y - B - 0.05, 0.05), kn = G(y - 0.5, 0.075);
    R += st * (0.007 + 0.0055 * sin((y + 0.012 * sin(th * 2 + 1)) * 2 * PI / 0.043)) + kn * 0.0036 * sin((y + 0.014 * sin(th + 0.4)) * 2 * PI / 0.046) * (0.7 - 0.3 * cos(th)) + 0.0028 * sin(th * 3 + y * 9) + 0.002 * sin(th * 5 - y * 17);
    const leg = max((r - R) * 0.9, B - 0.022 + 0.004 * sin(th * 2) - y, y - 0.95);
    // голенище и нога сапога
    const sh = max((hypot(X / (1 + 0.04 * ss(0.3, 0.1, y)), Z / (1.06 + 0.1 * ss(0.22, 0.1, y))) - mix(0.046, 0.0565, ss(0.1, B - 0.04, y)) - wide * 0.7) * 0.92, y - B, 0.06 - y); let b = smin(sh, max(shoe(x, y, z), 0.026 - y), 0.03);
    const sole = max(shoe(x, 0.03, z) - 0.0055, y - 0.03, 0.001 - y, z > -0.012 && z < 0.036 ? 0.0085 - y : -1); b = min(b, sole); b = min(b, max(abs(hypot(X, Z / 1.06) - 0.057 - wide * 0.7) - 0.0042, abs(y - B + 0.006) - 0.008)); return min(leg, b);
  };
};
const legPart = (kind) => ({
  key: 'leg', atlas: 'b', f: legLow(kind), lo: [-0.02, -0.012, -0.13], hi: [0.225, 0.97, 0.21], cell: 0.0088, bones: 'body',
  skin(x, y, z) { const k = ss(0.445, 0.555, y), a = 1 - ss(0.085, 0.15, y - max(0, z - 0.03) * 0.5), h = ss(0.86, 0.95, y) * 0.5; return [['hips', h], ['legL', k * (1 - h)], ['shinL', (1 - k) * (1 - a)], ['footL', (1 - k) * a]]; },
  chart(x, y, z, nx, ny) { if (ny < -0.85 && y < 0.02) return 2; const c = legAt(y), z1 = z - c[1]; return y < 0.075 || (z1 > 0.045 && y < 0.135) ? 1 : ny > 0.93 && y > 0.9 ? 2 : 0; },
  uv(id, x, y, z, o) {
    if (id === 0) { const c = legAt(y); o.u = atan2(x - c[0], z - c[1]) * 0.072; o.per = 2 * PI * 0.072; o.v = 0.96 - y; return o; }
    if (id === 1) { const a = z > 0.125 ? z - 0.125 : z < -0.035 ? z + 0.035 : 0, X = x - 0.116, Y = y - 0.025, r = hypot(X, Y); o.u = atan2(X, Y) * 0.056; o.per = 2 * PI * 0.056; o.v = (a ? (a > 0 ? 0.125 + atan2(a, r) * 0.06 : -0.035 - atan2(-a, r) * 0.05) : z); return o; }
    o.u = x; o.per = 0; o.v = z; return o; },
  rect: [{ x: 8, y: 850, w: 520, h: 582, k: 1080, v0: -0.004, kv: 655 }, { x: 540, y: 936, w: 490, h: 496, k: 1330, v0: -0.12, kv: 1450 }, { x: 1290, y: 210, w: 100, h: 160, k: 380, v0: -0.14, kv: 440, u0: -0.02 }],
});
// куртка: спереди распахнута ниже пояса, чтобы видеть ноги; рукава и ноги отдельно
export const HEM = { rain: 0.47, winter: 0.66, bee: 0.53, haz: 0.86 };
const coatR = (kind, y) => ({ rain: [mix(0.158, 0.186, ss(1.05, 1.3, y)), mix(0.112, 0.122, ss(1.05, 1.28, y))], winter: [mix(0.184, 0.208, ss(1.05, 1.28, y)), mix(0.138, 0.142, ss(1.05, 1.28, y))], bee: [mix(0.166, 0.19, ss(1.05, 1.3, y)), mix(0.122, 0.128, ss(1.05, 1.28, y))], haz: [mix(0.18, 0.2, ss(1.05, 1.3, y)), mix(0.136, 0.138, ss(1.05, 1.28, y))] }[kind]);
const coatLow = (kind) => {
  const hem = HEM[kind], wid = { rain: 0.085, winter: 0.045, bee: 0.075, haz: 0.012 }[kind];
  return (x, y, z) => {
    const ax = abs(x), th = atan2(x, z + 0.01), [rx, rz] = coatR(kind, y); let k = hypot(x / rx, (z + 0.01) / rz), d = (k - 1) * min(rx, rz) * 0.9; d = max(d, 1.0 - y); d = smin(d, cap(ax, y, z, [0.05, 1.44, -0.012], [0.172, 1.415, -0.004], kind === 'winter' ? 0.075 : 0.062, SLV[kind][0] + 0.004), 0.06);
    if (kind === 'winter') d += 0.004 - abs(sin(th * 9)) * 0.0075; else d += sin((y + 0.02 * sin(th * 2)) * 74) * 0.0026 * G(y - 1.12, 0.07) + sin(th * 7 + y * 12) * 0.0022;
    d = max(d, y - 1.462); if (kind === 'haz') {   // комбинезон цельный: пол нет, от пояса ткань сразу переходит в штанины
      const t = cl((1.05 - y) / 0.2, 0, 1), k2 = hypot(x / mix(coatR(kind, 1.05)[0], 0.186, t), (z + 0.012) / mix(coatR(kind, 1.05)[1], 0.118, t)), b = max((k2 - 1) * 0.115, y - 1.08, hem - y) + sin(th * 6 + y * 15) * 0.0024 + sin((y + 0.018 * sin(th * 2)) * 80) * 0.0022 * G(y - 1.0, 0.06); return smin(d, b, 0.03); }
    // полы: колокол с разрезом спереди и складками
    const low = cl((1.03 - y) / (1.03 - hem), 0, 1), f = sin(th * 8 + sin(y * 9) * 0.8) * (0.004 + low * 0.013), Rx = coatR(kind, 1.03)[0] + 0.004 + wid * low ** 0.8 + f, Rz = coatR(kind, 1.03)[1] + 0.004 + wid * 1.05 * low ** 0.8 + f; const kk = hypot(x / Rx, (z + 0.01) / Rz), m = min(Rx, Rz); let sk = max((kk - 1) * m * 0.85, (1 - kk) * m * 0.85 - 0.0155, y - 1.05, hem + sin(th * 3) * 0.008 - y); sk = max(sk, (mix(0.2, 0.74, low ** 0.7) - abs(th)) * 0.12);
    d = smin(d, sk, 0.018); const bl = max(abs(y - 1.035 + sin(th * 2) * 0.004) - (kind === 'bee' ? 0.012 : 0.021), (hypot(x / (coatR(kind, 1.035)[0] + 0.013), (z + 0.01) / (coatR(kind, 1.035)[1] + 0.013)) - 1) * 0.12, y - 1.2); return min(d, bl);
  };
};
const coatPart = (kind) => ({
  key: 'coat', atlas: 'b', f: coatLow(kind), lo: [-0.33, HEM[kind] - 0.03, -0.31], hi: [0.33, 1.49, 0.29], cell: 0.0118, bones: 'body',
  skin(x, y, z) { const c = ss(1.1, 1.3, y), s = ss(0.98, 1.1, y) * (1 - c), lo = 1 - ss(0.6, 1.0, y), side = cl(x / 0.07, -1, 1), w = 0.62 * lo * (z > -0.05 ? 1 : 0.55); return [['chest', c], ['spine', s], ['hips', max(0, 1 - c - s - w)], [side > 0 ? 'legL' : 'legR', w * (0.5 + 0.5 * abs(side))], [side > 0 ? 'legR' : 'legL', w * (0.5 - 0.5 * abs(side))]]; },
  chart(x, y, z, nx, ny, nz) { if (ny > 0.75 && y > 1.38) return 2; return y < 1.03 && nx * x + nz * (z + 0.01) < -0.01 ? 1 : 0; },
  uv(id, x, y, z, o) { if (id === 2) { o.u = x; o.v = z; o.per = 0; return o; } o.u = atan2(x, z + 0.01) * 0.15; o.per = 2 * PI * 0.15; o.v = 1.47 - y; return o; },
  rect: [{ x: 632, y: 8, w: 648, h: 660, k: 660, v0: -0.005, kv: 640 }, { x: 632, y: 678, w: 330, h: 250, k: 330, v0: 0.4, kv: 400 }, { x: 972, y: 678, w: 330, h: 250, k: 580, v0: -0.2, kv: 560, u0: -0.28 }],
});
// ---------- фонарик: вдоль z, стекло спереди
const torch = {
  key: 'torch', atlas: 'p', lo: [-0.028, -0.028, -0.08], hi: [0.028, 0.028, 0.086], cell: 0.0019, bones: 'hand', skin: () => [[0, 1]],
  f(x, y, z) { const r = hypot(x, y), R = z < -0.058 ? 0.0148 : z < 0.032 ? 0.0136 : z < 0.052 ? mix(0.0136, 0.0222, ss(0.032, 0.052, z)) : 0.0226 + 0.0006 * G(z - 0.077, 0.003); let d = max(r - R, abs(z - 0.004) - 0.076); d = max(d, -max(r - 0.0194, 0.0744 - z)); return min(d, max(hypot(max(abs(x) - 0.0028, 0), max(abs(z - 0.02) - 0.0068, 0)) - 0.0018, abs(y - 0.0145) - 0.0028)); },
  chart: (x, y, z, nx, ny, nz) => (nz > 0.75 ? 1 : nz < -0.75 ? 2 : 0),
  uv(id, x, y, z, o) { if (id) { o.u = x; o.v = y; o.per = 0; return o; } o.u = atan2(x, y) * 0.0165; o.per = 2 * PI * 0.0165; o.v = z; return o; },
  rect: [{ x: 8, y: 8, w: 330, h: 494, k: 3000, v0: -0.0785 }, { x: 348, y: 8, w: 156, h: 156, k: 3000, u0: -0.026, v0: -0.026 }, { x: 348, y: 176, w: 156, h: 156, k: 3000, u0: -0.026, v0: -0.026 }],
};
export const PARTS = (kind) => (kind === 'props' ? [torch] : [glove(kind), sleevePart(kind), legPart(kind), coatPart(kind)]);

// Сетка, прижатая к форме, с развёрткой, касательными и костями. Одинаковая в игре и при запекании
const BODY = ['hips', 'spine', 'chest', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'];
export function build(p) {
  const { P, I } = net(p.f, p.lo, p.hi, p.cell), n = P.length / 3, N = new Float32Array(n * 3), e = p.cell * 0.22, f = p.f;
  for (let i = 0; i < n; i++) { let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a, b, c; const g = () => { a = f(x + e, y, z) - f(x - e, y, z); b = f(x, y + e, z) - f(x, y - e, z); c = f(x, y, z + e) - f(x, y, z - e); const l = hypot(a, b, c) || 1; a /= l; b /= l; c /= l; }; g(); for (let k = 0; k < 2; k++) { const d = cl(f(x, y, z), -p.cell * 0.4, p.cell * 0.4); x -= a * d; y -= b * d; z -= c * d; } g(); P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; N[i * 3] = a; N[i * 3 + 1] = b; N[i * 3 + 2] = c; }
  const [W, H] = ATLAS[p.atlas], key = new Map(), src = [], uv = [], tag = [], J = new Uint32Array(I.length), o = { u: 0, v: 0, per: 0 };
  for (let t = 0; t < I.length; t += 3) {
    const v3 = [I[t], I[t + 1], I[t + 2]], c = [0, 1, 2].map((k) => (P[v3[0] * 3 + k] + P[v3[1] * 3 + k] + P[v3[2] * 3 + k]) / 3), m = [0, 1, 2].map((k) => (N[v3[0] * 3 + k] + N[v3[1] * 3 + k] + N[v3[2] * 3 + k]) / 3), id = p.chart(...c, ...m), r = p.rect[id]; p.uv(id, ...c, o); const u0 = o.u;
    for (let k = 0; k < 3; k++) { const q = v3[k]; p.uv(id, P[q * 3], P[q * 3 + 1], P[q * 3 + 2], o); let u = o.u, w = 0; if (o.per) { while (u - u0 > o.per / 2) { u -= o.per; w--; } while (u - u0 < -o.per / 2) { u += o.per; w++; } } const K = (q * 16 + id) * 4 + (w + 1); let j = key.get(K); if (j === undefined) { j = src.length; key.set(K, j); src.push(q); tag.push(id * 4 + w + 1); uv.push((r.x + (o.per ? r.w / 2 + u * r.k : (u - (r.u0 || 0)) * r.k)) / W, (r.y + (o.v - r.v0) * (r.kv || r.k)) / H); } J[t + k] = j; }
  }
  const M = src.length, own = tag.slice(), pos = new Float32Array(M * 3), nor = new Float32Array(M * 3), T = new Float32Array(M * 3), B = new Float32Array(M * 3), tan = new Float32Array(M * 4), si = new Uint8Array(M * 4), sw = new Float32Array(M * 4), aK = new Float32Array(M * 2);
  for (let i = 0; i < M; i++) { const q = src[i], R = p.rect[tag[i] >> 2]; aK[i * 2] = W / R.k; aK[i * 2 + 1] = H / (R.kv || R.k); for (let k = 0; k < 3; k++) { pos[i * 3 + k] = P[q * 3 + k]; nor[i * 3 + k] = N[q * 3 + k]; } p.skin(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]).filter((s) => s[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([j, w], k, all) => { let s = 0; for (const z of all) s += z[1]; si[i * 4 + k] = p.bones === 'hand' ? j : BODY.indexOf(j); sw[i * 4 + k] = w / s; }); }
  for (let t = 0; t < J.length; t += 3) { const [a, b, c] = [J[t], J[t + 1], J[t + 2]], x1 = uv[b * 2] - uv[a * 2], x2 = uv[c * 2] - uv[a * 2], y1 = uv[b * 2 + 1] - uv[a * 2 + 1], y2 = uv[c * 2 + 1] - uv[a * 2 + 1], r = x1 * y2 - x2 * y1; if (abs(r) < 1e-12) continue; const s = Math.sign(r); for (let k = 0; k < 3; k++) { const e1 = pos[b * 3 + k] - pos[a * 3 + k], e2 = pos[c * 3 + k] - pos[a * 3 + k], tt = (e1 * y2 - e2 * y1) * s, bb = (e2 * x1 - e1 * x2) * s; for (const q of [a, b, c]) { T[q * 3 + k] += tt; B[q * 3 + k] += bb; } } }
  for (let i = 0; i < M; i++) { const nn = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]; let tt = [T[i * 3], T[i * 3 + 1], T[i * 3 + 2]]; const k = dot(nn, tt); tt = tt.map((q, j) => q - nn[j] * k); const l = len(tt); tt = l > 1e-9 ? tt.map((q) => q / l) : nrm(crs(nn, [0.31, 0.77, 0.55])); const w = dot(crs(nn, tt), [B[i * 3], B[i * 3 + 1], B[i * 3 + 2]]) < 0 ? -1 : 1; tan.set([...tt, w], i * 4); }
  // стыки развёртки прореживаются одинаково с обеих сторон, иначе вдоль них открываются щели
  { const by = new Map(), cls = new Map(); src.forEach((q, i) => { const l = by.get(q); if (l) l.push(tag[i]); else by.set(q, [tag[i]]); }); src.forEach((q, i) => { const l = by.get(q); if (l.length < 2) return; const k = [...l].sort().join(), c = cls.get(k) || (cls.set(k, cls.size + 1), cls.size); own[i] = tag[i] + 32 * c; }); }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['tangent', tan, 4], ['uv', new Float32Array(uv), 2], ['skinWeight', sw, 4], ['aK', aK, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, s)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setIndex(new THREE.BufferAttribute(M > 65535 ? J : new Uint16Array(J), 1)); g.userData.tag = own; return g;
}
export function flip(g0) {   // зеркало: левое становится правым
  const g = g0.clone(); for (const k of ['position', 'normal', 'tangent']) { const a = g.attributes[k]; for (let i = 0; i < a.count; i++) { a.setX(i, -a.getX(i)); if (k === 'tangent') a.setW(i, -a.getW(i)); } } const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const q = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = q; } g.userData = { tag: g0.userData.tag }; return g;
}
