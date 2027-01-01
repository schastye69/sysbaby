// Мелкая фактура своего тела: высота в метрах над грубой формой и цвет. Считается один раз при запекании, в игру не попадает.
import { n3 } from '../js/sculpt.js';
import { ss, mix, cl } from '../js/motion.js';
import { LINES, finger, sleeve, ARM, legAt, BOOT, HEM } from '../js/ownshape.js';
const { max, min, abs, hypot, sin, cos, exp, atan2, PI, floor } = Math, G = (x, w) => exp(-((x / w) ** 2)), TAU = PI * 2;
const fbm = (x, y, z) => n3(x, y, z) * 0.6 + n3(x * 2.1 + 5, y * 2.1, z * 2.1) * 0.28 + n3(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.12;
const vein = (x, y, z, p = 6) => (1 - min(1, abs(n3(x, y, z)) * 1.6)) ** p;   // узкие извилистые линии
// строчка: вдоль l, поперёк d; нить лежит стежками в канавке. o.t - доля нити
const stitch = (l, d, o, step = 0.0026, w = 0.00055, k = 1) => { if (abs(d) > w * 6) return 0; const f = l / step - floor(l / step) - 0.5, a = hypot(max(0, abs(f) * step - step * 0.26), d + f * w * 0.5); const t = ss(w * 0.75, w * 0.35, a); if (t > (o.t || 0)) o.t = t; return (t * w * 0.95 - G(d, w * 1.7) * w * 0.62 - (abs(f) > 0.42 ? G(d, w * 0.7) * w * 0.5 : 0)) * k; };
const seam = (d, w = 0.0009, a = 0.0007) => a * G(d, w) - a * 0.5 * G(abs(d) - w * 2.5, w);

// ---- перчатка
const O = {};
export function gloveDetail(kind) {
  const wool = kind === 'winter', S = { t: 0 };
  const at = (x, y, z) => { let best = -1, bd = 1.9, q0; for (let i = 0; i < 5; i++) { const L = LINES[i], q = finger(i, x, y, z, 1, O), r = (q.q + L.r) / L.r; if (q.s > -0.012 && r < bd) { bd = r; best = i; q0 = [q.s, q.th]; } } return best < 0 ? null : [best, ...q0]; };
  const leather = (x, y, z, k) => { const w = n3(x * 60, y * 60, z * 60) * 0.35; return (-0.00034 * vein(x * 95 + w, y * 60 + w, z * 95, 5) - 0.0002 * vein(x * 230 + w * 2, y * 170, z * 230 + w, 4)) * k + n3(x * 130, y * 130, z * 130) * 0.00012; };
  const h = (x, y, z) => {
    S.t = 0; let H = 0; const f = at(x, y, z), back = ss(-0.004, 0.006, x), a = atan2(z, x);
    if (f) {
      const [i, s, th] = f, L = LINES[i], on = ss(-0.008, 0.004, s), ct = cos(th), R = L.r, j = [L.l[0], L.l[0] + L.l[1]];
      if (!wool) for (const e of L.th ? [1.35, -1.9] : [0.98, -0.98]) { const e1 = e * (1 - 0.35 * ss(L.len - 0.01, L.len + 0.004, s)), d = (th - e1) * R; H += on * ss(L.len + 0.007, L.len + 0.003, s) * (seam(d, 0.00075, 0.0008) + stitch(s, d - 0.0021 * Math.sign(-e), S, 0.0023, 0.00042) + 0.00016 * sin(s * TAU / 0.0032 + n3(s * 200, i, 0) * 2) * G(abs(d) - 0.0035, 0.003)); }
      for (let k = 0; k < 2; k++) { const q = s - j[k], w = n3(th * 2.2 + i * 7, s * 160, k) * 0.0012; if (abs(q) < 0.016) { const up = ss(-0.1, 0.6, ct), dn = ss(0.1, -0.6, ct); H -= up * (0.0004 * (G(q + w, 0.0008) + G(q + w * 1.4 - 0.0027, 0.0007) * 0.8 + G(q + w - 0.0053, 0.0007) * 0.55 + G(q - w + 0.0026, 0.0007) * 0.75 + G(q + w + 0.005, 0.0006) * 0.45)); H -= dn * (0.0009 * G(q + w, 0.0011) + 0.00045 * G(q - w * 1.5 - 0.0034, 0.0009) + 0.0004 * G(q + w * 1.5 + 0.0035, 0.0009)); H += 0.00035 * up * G(q - 0.0008, 0.006); } }
      H -= ss(0.1, -0.6, ct) * 0.0006 * G(s - 0.0035 + n3(th * 3, i, 0) * 0.001, 0.0011) * (L.th ? 0 : 1);
    } else {
      // три выпуклые строчки на тыльной стороне
      if (!wool && x > -0.002) for (const [z0, z1] of [[0.0205, 0.0125], [-0.0006, -0.001], [-0.0215, -0.0135]]) { const t = ss(-0.078, -0.03, y), d = z - mix(z0, z1, t), on = ss(-0.083, -0.078, y) * ss(-0.026, -0.031, y); H += on * back * (seam(d, 0.0009, 0.001) + (on > 0.5 ? stitch(y, d - 0.0022, S, 0.0025, 0.00045) + stitch(y, d + 0.0022, S, 0.0025, 0.00045) : 0)); }
      // ладонь: складки у большого пальца и поперёк
      if (x < 0.002) { const p = ss(0.002, -0.006, x); H -= p * (0.0009 * G(hypot(y + 0.03, z - 0.034) - 0.036 + n3(y * 50, z * 50, 0) * 0.0025, 0.0014) + 0.0007 * G(y + 0.066 + z * 0.24 + n3(z * 60, 2, 0) * 0.0025, 0.0012) + 0.0006 * G(y + 0.05 - z * 0.3 + n3(z * 55, 5, 0) * 0.003, 0.0012)); }
      H -= 0.0006 * G(y - 0.004, 0.014) * vein(x * 40, y * 170 + sin(a * 2) * 1.5, z * 40, 3);
    }
    if (kind === 'rain') {   // резинка и ремешок с кнопкой, подгиб краёв
      const wr = G(y - 0.012, 0.007); H += wr * 0.00075 * sin(a * 26 + n3(a * 3, y * 90, 0) * 1.6) * (1 - back * 0.55); if (x > -0.004) { const d = abs(y - 0.0135) - 0.0082, on = ss(0.0205, 0.0195, abs(z + 0.001)); H += on * (ss(0.0005, -0.0005, d) * 0.0016 + (on > 0.5 ? stitch(z, abs(y - 0.0135) - 0.0062, S, 0.0025, 0.00045) : 0)); const r = hypot(y - 0.0135, z - 0.008); H += ss(0.0062, 0.0056, r) * 0.0011 + ss(0.0052, 0.001, r) * 0.0006 - G(r - 0.0042, 0.0005) * 0.0005; }
      H += ss(0.0515, 0.0525, y) * 0.0007 + stitch(a * 0.034, y - 0.0505, S, 0.0027, 0.0005);
    }
    if (kind === 'bee') { H -= G(y - 0.003, 0.003) * 0.0006; H += 0.0007 * G(y - 0.004, 0.0022) + stitch(a * 0.033, y - 0.0085, S, 0.0029, 0.00055) + ss(0.0715, 0.0725, y) * 0.0009 + stitch(a * 0.042, y - 0.069, S, 0.0029, 0.0005) + stitch(a * 0.042, y - 0.0655, S, 0.0029, 0.0005); if (y > 0.008) H += 0.0009 * fbm(a * 3, y * 70, 1); }
    if (wool) {   // резинка манжеты вязаная, кожаные накладки на ладони и подушечках
      const rib = ss(-0.012, -0.004, y); H += rib * 0.0011 * (abs(sin(a * 19)) ** 0.6 - 0.55); const kn = (1 - rib) * ss(-0.002, 0.004, x); H += kn * 0.00035 * n3(x * 260, y * 260, z * 260);
      const pt = patch(x, y, z, f); H += ss(-0.0006, 0.0006, pt) * 0.0009 + (f ? 0 : stitch(y + z, pt - 0.0022, S, 0.003, 0.0005)); H += leather(x, y, z, pt > 0 ? 1 : 0);
    } else H += leather(x, y, z, kind === 'bee' && y > 0.006 ? 0.3 : 1);
    return H;
  };
  const patch = (x, y, z, f) => (f ? (cos(f[2] - (f[0] === 4 ? 0.4 : 0)) < -0.1 ? 0.004 * ss(0.0, 0.004, -cos(f[2]) * 0.01) : -0.004) : min(0.011 - 0.02 - x + 0.006, -0.012 - y + 0.004, 0.035 - abs(z)));
  const paint = (x, y, z, c) => {
    h(x, y, z); const f = at(x, y, z), t = S.t, a = atan2(z, x), n = fbm(x * 55, y * 55, z * 55), tip = f ? ss(LINES[f[0]].len - 0.026, LINES[f[0]].len, f[1]) : 0, palm = ss(0.004, -0.008, x), kn = f ? 0 : ss(-0.066, -0.08, y) * ss(0.004, 0.01, x);
    const wear = cl(c.edge * 0.9 + tip * 0.35 + kn * 0.45 + palm * 0.12 + n * 0.3 - 0.12, 0, 1), dirt = cl(palm * 0.28 + tip * 0.45 + n3(x * 38, y * 38, z * 38) * 0.55 + (1 - c.cav) * 0.5, 0, 1); let C, r, m = 0.5;
    if (wool) { const p = patch(x, y, z, f) > 0; if (p) { C = [0.05, 0.03, 0.019].map((q, i) => mix(q, [0.13, 0.085, 0.052][i], wear)); r = 0.66 - wear * 0.12; } else { const q = 0.8 + 0.35 * n; C = [0.058 * q, 0.056 * q, 0.053 * q]; r = 0.96; m = 0; } }
    else if (kind === 'bee') { const cv = y > 0.006; C = cv ? [0.2, 0.17, 0.125].map((q) => q * (0.85 + 0.3 * n)) : [0.066, 0.054, 0.036].map((q, i) => mix(q, [0.17, 0.14, 0.098][i], wear)); r = cv ? 0.92 : 0.7 - wear * 0.1; m = cv ? 0 : 0.5; }
    else { C = [0.031, 0.022, 0.0165].map((q, i) => mix(q, [0.112, 0.078, 0.053][i], wear * 0.85)); r = 0.6 - wear * 0.1 + dirt * 0.12; if (x > 0) { const d = hypot(y - 0.0135, z - 0.008); if (d < 0.006) { C = [0.3, 0.26, 0.18].map((q) => q * (0.7 + 0.5 * n)); r = 0.38; m = 1; } } }
    const soil = [0.028, 0.021, 0.015]; if (m < 0.9) C = C.map((q, i) => mix(q, soil[i], dirt * 0.62)); r = min(1, r + dirt * 0.15); if (t > 0) { const th = wool ? [0.03, 0.022, 0.016] : kind === 'bee' ? [0.3, 0.25, 0.17] : [0.12, 0.088, 0.055]; C = C.map((q, i) => mix(q, th[i] * (1 - dirt * 0.45), t * 0.9)); r = mix(r, 0.85, t); } void a;
    return [...C, r, m];
  };
  return { h, paint };
}

// ---- рукав
const Q = {};
export function sleeveDetail(kind) {
  const S = { t: 0 }, { L, l1 } = ARM, w = kind === 'winter';
  const tab = (s, u) => max(abs(s - L + 0.052) - 0.0115, abs(u - 0.004) - 0.052 - (0.0115 - abs(s - L + 0.052)) * (u > 0 ? 0.6 : 0)), mend = (s, u) => max(abs(s - l1 - 0.085 + u * 0.12) - 0.03, abs(u + 0.012 + (s - l1 - 0.085) * 0.1) - 0.024 - 0.0012 * n3(s * 300, 1, 0));
  const h = (x, y, z) => {
    const q = sleeve(x, y, z, Q), { s, th } = q, u = th * 0.05; S.t = 0; S.m = 0; let H = 0; const el = G(s - l1 - 0.015, 0.075), cf = G(s - L + 0.095, 0.05), k = 0.55 + el * 0.9 + cf * 0.8;
    // заломы: мягкие и острые, косо закрученные вокруг руки
    const a = s * 1.0 + u * 0.32 + 0.008 * n3(x * 14, y * 14, z * 14), b = u - s * 0.2; H += k * (0.0014 * n3(a * 46, b * 15, 1) + 0.0008 * n3(a * 98 + 7, b * 34, 2) - 0.0011 * vein(a * 52 + 3, b * 13, 4, 5) - 0.0005 * vein(a * 110, b * 40, 6, 5));
    if (w) { const c = (s - 0.012) / 0.047 - floor((s - 0.012) / 0.047), d = min(c, 1 - c) * 0.047; const e = ((s - 0.012) / 0.047 - 0.5) - Math.round((s - 0.012) / 0.047 - 0.5); const l = abs(e) * 0.047; H += stitch(u, l, S, 0.0042, 0.0007) - 0.0016 * G(l, 0.0035) + 0.0011 * sin(u * TAU / 0.013 + n3(u * 90, s * 30, 0) * 3) * G(l - 0.004, 0.006); void d; }
    // швы: внутренний и задний, двойная строчка
    for (const t0 of [2.35, -2.1]) { let d = (th - t0) * 0.05; if (d > PI * 0.05) d -= TAU * 0.05; if (d < -PI * 0.05) d += TAU * 0.05; H += ss(-0.0007, 0.0007, d) * ss(0.0105, 0.0085, d) * 0.0007 + stitch(s, d - 0.0018, S, 0.003, 0.0005) + stitch(s, d - 0.0078, S, 0.003, 0.0005) + 0.00045 * sin(s * TAU / 0.0115 + n3(s * 60, t0, 0) * 2.5) * G(d - 0.004, 0.01); }
    H += ss(L - 0.0275, L - 0.0265, s) * 0.0008 + stitch(u, s - L + 0.0245, S, 0.003, 0.0005) + stitch(u, s - L + 0.0062, S, 0.003, 0.0005) + 0.0004 * sin(u * TAU / 0.014 + 1) * G(s - L + 0.028, 0.008);
    if (!w) { const d = tab(s, u); H += ss(0.0005, -0.0005, d) * 0.0021 + stitch(abs(s - L + 0.052) > 0.0085 ? u : s, d + 0.0026, S, 0.003, 0.0005) - G(d - 0.0012, 0.0011) * 0.0006; const r = hypot(s - L + 0.052, u - 0.04); if (r < 0.011) { H += ss(0.0082, 0.0074, r) * 0.0023 - ss(0.0056, 0.004, r) * 0.0007; let hole = 1; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) hole = min(hole, hypot(s - L + 0.052 - i * 0.0013, u - 0.04 - j * 0.0013)); H -= ss(0.00085, 0.0005, hole) * 0.0012; if (abs(abs(s - L + 0.052) - 0.0013) < 0.0004 && abs(u - 0.04) < 0.0014) { H += 0.0006; S.t = 1; } S.m = r < 0.0082 ? 1 : 0; } }
    // заплата, пришитая от руки
    if (kind !== 'winter') { const d = mend(s, u); H += ss(0.0006, -0.0006, d) * 0.0011 - G(d - 0.001, 0.0012) * 0.0004; const l = abs(s - l1 - 0.085 + u * 0.12) - 0.03 > abs(u + 0.012 + (s - l1 - 0.085) * 0.1) - 0.024 ? u : s, f = l / 0.0068 - floor(l / 0.0068), o = hypot((f - 0.5 - 0.1 * n3(floor(l / 0.0068) * 3, 2, 1)) * 0.0068, max(0, abs(d + 0.0003) - 0.003)), t = ss(0.0009, 0.0005, o); H += t * 0.0008 - 0.0009 * G(o, 0.0017) * (1 - t); if (t > S.t) S.t = t; }
    return H + (w ? n3(x * 300, y * 300, z * 300) * 0.0002 : 0);
  };
  const paint = (x, y, z, c) => {
    h(x, y, z); const { s, th } = sleeve(x, y, z, Q), u = th * 0.05, n = fbm(x * 16, y * 16, z * 16), n2 = fbm(x * 70, y * 70, z * 70), base = { rain: [0.05, 0.051, 0.034], winter: [0.052, 0.058, 0.043], bee: [0.32, 0.285, 0.215] }[kind], hi = { rain: [0.13, 0.125, 0.088], winter: [0.115, 0.118, 0.092], bee: [0.46, 0.42, 0.33] }[kind];
    const wear = cl(c.edge * 1.1 + n2 * 0.35 - 0.05 + ss(L - 0.012, L, s) * 0.35, 0, 1), dirt = cl(ss(L - 0.16, L, s) * 0.42 + n * 0.75 + (1 - c.cav) * 0.65 - 0.1, 0, 1); let C = base.map((q, i) => mix(q * (0.86 + 0.32 * n2), hi[i], wear * 0.62)), r = { rain: 0.56 - 0.12 * n + wear * 0.18, winter: 0.93, bee: 0.93 }[kind], m = 0;
    if (kind !== 'winter' && mend(s, u) < 0) { C = kind === 'rain' ? [0.034, 0.03, 0.026] : [0.17, 0.15, 0.12]; C = C.map((q) => q * (0.85 + 0.4 * n2)); r = 0.92; }
    C = C.map((q, i) => mix(q, [0.03, 0.023, 0.016][i] * (kind === 'bee' ? 2.3 : 1), dirt * 0.6)); r = min(1, r + dirt * 0.22); if (S.m) { C = [0.045, 0.034, 0.026].map((q) => q * (1 + wear)); r = 0.36; m = 0.5; } if (S.t > 0) C = C.map((q, i) => mix(q, (kind === 'bee' ? [0.38, 0.33, 0.25] : [0.16, 0.14, 0.095])[i] * (1 - dirt * 0.5), S.t * 0.8)); return [...C, r, m];
  };
  return { h, paint };
}

// ---- нога: штанина и сапог
export function legDetail(kind) {
  const S = { t: 0 }, B = BOOT[kind], felt = kind === 'winter';
  const isBoot = (x, y, z) => { if (y < B - 0.024) return true; const c = legAt(y); return y < B + 0.004 && hypot(x - c[0], z - c[1]) < 0.0625 + (felt ? 0.005 : 0.003); };
  const knee = (y, u) => max(abs(y - 0.53) - 0.085, abs(u) - 0.052);
  const h = (x, y, z) => {
    S.t = 0; S.k = 0; S.e = 0; let H = 0; const c = legAt(y), th = atan2(x - c[0], z - c[1]), u = th * 0.07;
    if (!isBoot(x, y, z)) {
      const kn = G(y - 0.5, 0.1), st = G(y - B - 0.05, 0.06), k = 0.6 + kn * 0.8 + st * 1.1, a = y + u * 0.3 * sin(y * 11) + 0.01 * n3(x * 11, y * 11, z * 11), b = u + y * 0.12; H += k * (0.0021 * n3(a * 34, b * 12, 1) + 0.0011 * n3(a * 76 + 7, b * 28, 2) - 0.0017 * vein(a * 40 + 3, b * 10, 4, 5) - 0.0007 * vein(a * 88, b * 32, 6, 5));
      for (const t0 of [1.62, -1.55]) { const d = (th - t0) * 0.07; H += ss(-0.0008, 0.0008, d) * ss(0.012, 0.0095, d) * 0.0008 + stitch(y, d - 0.002, S, 0.0034, 0.0006) + stitch(y, d - 0.0088, S, 0.0034, 0.0006) + 0.0006 * sin(y * TAU / 0.013 + n3(y * 60, t0, 0) * 2.5) * G(d - 0.005, 0.012); }
      const d = knee(y, u); H += ss(0.0008, -0.0008, d) * 0.0012 - G(d - 0.0012, 0.0014) * 0.0006 + stitch(abs(y - 0.53) - 0.085 > abs(u) - 0.052 ? u : y, d + 0.0032, S, 0.0034, 0.0006) + stitch(abs(y - 0.53) - 0.085 > abs(u) - 0.052 ? u : y, d + 0.0085, S, 0.0034, 0.0006);
      return H;
    }
    const X = x - 0.114, top = y > 0.03; if (!top) { const e = atan2(X * 2.4, z - 0.05), l = e * 0.11; H += -0.0011 * G(y - 0.0285, 0.0013) - 0.0008 * G(y - 0.017, 0.0011) + 0.0012 * (sin(l * TAU / 0.009) > 0.55 ? 1 : 0) * ss(0.016, 0.0145, y); return H; }
    if (felt) { H += 0.0022 * fbm(x * 40, y * 40, z * 40) + 0.0008 * n3(x * 160, y * 160, z * 160) - 0.003 * G(y - 0.13 - z * 0.3 + 0.006 * n3(x * 30, 1, z * 30), 0.007) - 0.0024 * G(y - 0.165 + 0.006 * n3(x * 30, 4, z * 30), 0.007); const d = abs(y - 0.052 - 0.006 * sin(z * 30)); H += (y < 0.052 + 0.006 * sin(z * 30) ? 0.0016 : 0) + stitch(z + X, d - 0.004, S, 0.006, 0.0009); return H; }
    // кожа: заломы на подъёме и голенище, носок, ранты, шнуровка
    const w = n3(x * 40, y * 40, z * 40) * 0.006; H += -0.0016 * ss(0.05, 0.075, z) * ss(0.125, 0.1, z) * (G(z - 0.082 + w + abs(X) * 0.25, 0.0022) + 0.75 * G(z - 0.094 + w * 1.3 + abs(X) * 0.3, 0.002) + 0.6 * G(z - 0.071 + w * 0.8 + abs(X) * 0.2, 0.0018)) - 0.0018 * (G(y - 0.128 + w, 0.0035) + 0.8 * G(y - 0.146 - w, 0.003) + 0.5 * G(y - 0.17 + w * 1.5, 0.003)) * ss(-0.9, 0.2, abs(th) - 1.1) - 0.0006 * vein(x * 45, y * 45, z * 45, 5);
    const cp = z - 0.128 + X * X * 6; H += ss(-0.0008, 0.0008, cp) * 0.0012 + stitch(X, cp + 0.0022 - 0.0044, S, 0.003, 0.0006) + stitch(X, cp - 0.0062, S, 0.003, 0.0006); const el = atan2(X * 2.4, z - 0.05) * 0.11; H += 0.0014 * G(y - 0.034, 0.0022) + stitch(el, y - 0.0375, S, 0.0042, 0.0008);
    // шнуровка: по подъёму вверх, крест-накрест
    const l = y < 0.115 ? (0.105 - z) * 1.05 + 0 : 0.062 + (y - 0.115), c1 = z > 0 && abs(X) < 0.045 && l > -0.004 && y < B - 0.03; if (c1) { const wd = 0.0175, flap = abs(X) - wd - 0.0045; H += ss(-0.0008, 0.0008, flap) * 0.0016 + stitch(l, flap - 0.0032, S, 0.0032, 0.0006) - 0.0015 * ss(0.0008, -0.0008, flap) ; const p = 0.0165, i = Math.round(l / p), ey = hypot(l - i * p, abs(X) - wd - 0.0095 + 0.0045); H += G(ey - 0.0032, 0.0011) * 0.0011 - ss(0.0024, 0.0018, ey) * 0.0014; if (ey < 0.0045) S.e = 1; let lace = 1; for (let k = -1; k <= 1; k++) { const l0 = (i + k) * p, t = (X + wd + 0.005) / (2 * wd + 0.01); if (t > -0.02 && t < 1.02) { lace = min(lace, abs(l - l0 - t * p) * 0.9, abs(l - l0 - (1 - t) * p) * 0.9); } } const lc = ss(0.0026, 0.0014, lace); H += lc * 0.0031 + lc * 0.0004 * sin((l + X * 1.5) * TAU / 0.0021); S.k = lc; }
    const pl = th + PI < 0.2 || PI - th < 0.2; if (pl && y > B - 0.07) H += 0.0016 * ss(0.0068, 0.0058, abs(abs(th) - PI) * 0.057); return H;
  };
  const paint = (x, y, z, c) => {
    h(x, y, z); const n = fbm(x * 14, y * 14, z * 14), n2 = fbm(x * 60, y * 60, z * 60), boot = isBoot(x, y, z), mud = cl(ss(0.24, 0.02, y + n * 0.1) * (0.75 + n2 * 0.6) + (1 - c.cav) * 0.35 * ss(0.6, 0.1, y), 0, 1), wear = cl(c.edge * 1.1 + n2 * 0.3 - 0.05, 0, 1); let C, r, m = 0;
    if (!boot) { const base = { rain: [0.032, 0.034, 0.038], winter: [0.04, 0.036, 0.03], bee: [0.12, 0.105, 0.078] }[kind], hi = base.map((q) => q * 2.5), pk = knee(y, atan2(x - legAt(y)[0], z - legAt(y)[1]) * 0.07) < 0 ? 0.8 : 1; C = base.map((q, i) => mix(q * (0.86 + 0.32 * n2) * pk, hi[i], cl(wear * 0.55 + G(y - 0.53, 0.06) * 0.14 * (z > legAt(y)[1] ? 1 : 0), 0, 1))); r = 0.93; if (S.t > 0) C = C.map((q, i) => mix(q, [0.16, 0.12, 0.07][i], S.t * 0.75)); }
    else if (y <= 0.03) { C = [0.018, 0.017, 0.016]; r = 0.8; }
    else if (felt) { C = y < 0.052 + 0.006 * sin(z * 30) ? [0.022, 0.021, 0.021] : [0.07, 0.066, 0.061].map((q) => q * (0.75 + 0.5 * n2)); r = 0.96; }
    else { C = [0.03, 0.0185, 0.012].map((q, i) => mix(q, [0.12, 0.074, 0.043][i], wear * 0.85)); r = 0.5 + n2 * 0.12; m = 0.5; if (S.e) { C = [0.16, 0.13, 0.085]; r = 0.42; m = 1; } if (S.k > 0.3) { C = [0.05, 0.043, 0.034].map((q) => q * (0.8 + wear)); r = 0.92; m = 0; } if (S.t > 0) C = C.map((q, i) => mix(q, [0.15, 0.115, 0.07][i], S.t * 0.7)); }
    C = C.map((q, i) => mix(q, [0.052, 0.038, 0.026][i], mud * 0.72)); return [...C, min(1, r + mud * 0.4), m * (mud > 0.7 ? 0.6 : 1)];
  };
  return { h, paint };
}

// ---- куртка: планка с пуговицами, пояс с пряжкой, карманы, полы
export function coatDetail(kind) {
  const S = { t: 0 }, hem = HEM[kind], w = kind === 'winter', bee = kind === 'bee';
  const pocket = (u, y) => max(abs(y - 1.235 - abs(abs(u) - 0.085) * 0.16) - 0.026, abs(abs(u) - 0.085) - 0.044);
  const h = (x, y, z) => {
    S.t = 0; S.m = 0; S.b = 0; let H = 0; const th = atan2(x, z + 0.01), u = th * 0.15, wa = G(y - 1.09, 0.07), k = 0.7 + wa * 1.2, a = y + 0.09 * u * sin(y * 7) + 0.014 * n3(x * 8, y * 8, z * 8), b = u; const belt = abs(y - 1.035 + sin(th * 2) * 0.004) - (bee ? 0.013 : 0.022);
    if (belt < 0) { S.b = 1; if (bee) { H += 0.003 * sin((u + y * 0.9) * TAU / 0.012); return H; } H += stitch(u, abs(belt) - 0.0035, S, 0.0036, 0.0007) - 0.0006 * vein(x * 60, y * 60, z * 60, 5); const bx = max(abs(u) - 0.032, abs(y - 1.031) - 0.0205), fr = abs(bx + 0.004) - 0.0036; if (bx < 0.001) { H += ss(0.0006, -0.0006, fr) * 0.004; if (fr < 0) S.m = 1; const pin = max(abs(y - 1.031) - 0.0023, abs(u + 0.004) - 0.03); if (pin < 0) { H += 0.0042; S.m = 1; } } return H; }
    H += k * (0.0024 * n3(a * 26, b * 9, 1) + 0.0013 * n3(a * 60 + 7, b * 22, 2) - 0.002 * vein(a * 30 + 3, b * 8, 4, 5) - 0.0008 * vein(a * 70, b * 26, 6, 5)) * (y < 1 ? 0.45 : 1); if (y < 1) { H += 0.002 * n3(u * 42, y * 7, 9) - 0.0016 * vein(u * 40, y * 8, 11, 5); }
    if (y > 1.05) { const d = u - 0.022; H += ss(0.0008, -0.0008, d) * ss(-0.05, -0.046, d) * 0.0016 - G(d - 0.0012, 0.0016) * 0.0009 + stitch(y, d + 0.0035, S, 0.0036, 0.0007) + stitch(y, d + 0.04, S, 0.0036, 0.0007); for (let i = 0; i < 5; i++) { const r = hypot(y - 1.11 - i * 0.077, u - 0.002); if (r < 0.018) { H += ss(0.0115, 0.0105, r) * 0.0034 - ss(0.0075, 0.0055, r) * 0.0012 - G(r - 0.0135, 0.002) * 0.0008; if (r < 0.0115) S.m = 2; } }
      const p = pocket(u, y); if (!w) { H += ss(0.0008, -0.0008, p) * 0.0022 - G(p - 0.0014, 0.0018) * 0.001 + stitch(abs(y - 1.235) > 0.022 ? u : y, p + 0.0034, S, 0.0036, 0.0007); } else { const e = abs(sin(th * 9)); H += stitch(y, (th * 9 / PI - Math.round(th * 9 / PI)) * 0.05, S, 0.005, 0.0009) - 0.0012 * (1 - e) ** 6 + 0.0014 * sin(y * TAU / 0.016 + n3(y * 60, th * 5, 0) * 3) * (1 - e) ** 2; } }
    H += ss(hem + 0.027, hem + 0.025, y) * 0.0009 + stitch(u, y - hem - 0.021, S, 0.0036, 0.0007); return H;
  };
  const paint = (x, y, z, c) => {
    h(x, y, z); const n = fbm(x * 9, y * 9, z * 9), n2 = fbm(x * 45, y * 45, z * 45), base = { rain: [0.05, 0.051, 0.034], winter: [0.052, 0.058, 0.043], bee: [0.32, 0.285, 0.215] }[kind], hi = { rain: [0.13, 0.125, 0.088], winter: [0.115, 0.118, 0.092], bee: [0.46, 0.42, 0.33] }[kind], wear = cl(c.edge * 1.1 + n2 * 0.35 - 0.05, 0, 1), dirt = cl(ss(0.85, 0.45, y) * 0.45 + n * 0.75 + (1 - c.cav) * 0.6 - 0.1, 0, 1); let C = base.map((q, i) => mix(q * (0.86 + 0.32 * n2), hi[i], wear * 0.6)), r = { rain: 0.56 - 0.12 * n + wear * 0.18, winter: 0.93, bee: 0.93 }[kind], m = 0;
    if (S.b) { C = bee ? [0.22, 0.17, 0.1].map((q) => q * (0.75 + 0.5 * n2)) : [0.032, 0.02, 0.013].map((q, i) => mix(q, [0.12, 0.074, 0.043][i], wear)); r = bee ? 0.95 : 0.52; m = bee ? 0 : 0.5; } C = C.map((q, i) => mix(q, [0.03, 0.023, 0.016][i] * (bee ? 2.2 : 1), dirt * 0.6)); r = min(1, r + dirt * 0.2); if (S.m === 1) { C = [0.24, 0.2, 0.14].map((q) => q * (0.7 + 0.5 * n2)); r = 0.4; m = 1; } if (S.m === 2) { C = [0.045, 0.034, 0.026].map((q) => q * (1 + wear)); r = 0.36; m = 0.5; } if (S.t > 0) C = C.map((q, i) => mix(q, (bee ? [0.38, 0.33, 0.25] : [0.16, 0.14, 0.095])[i] * (1 - dirt * 0.5), S.t * 0.75)); return [...C, r, m];
  };
  return { h, paint };
}
// ---- фонарик: старый, крашеный, краска слезла на гранях до латуни
export function torchDetail() {
  const h = (x, y, z) => {
    const th = atan2(x, y), u = th * 0.0138, r = hypot(x, y); if (z > 0.079 || z < -0.071) return z < 0 ? -0.0006 * G(r - 0.009, 0.0008) : 0; let H = -0.00012 * ss(0.62, 0.8, n3(x * 900, y * 900, z * 60)); if (y > 0.0148 && abs(x) < 0.006 && abs(z - 0.02) < 0.01) return H + 0.0005 * (sin(z * TAU / 0.0022) > 0 ? 1 : 0);
    if (z > -0.052 && z < 0.008) { const n = 26, a = th * n / TAU, b = z / (TAU * 0.0138 / n); const p = abs(a + b - Math.round(a + b)), q = abs(a - b - Math.round(a - b)); H += 0.0009 * (ss(0.05, 0.3, p) * ss(0.05, 0.3, q) - 0.5); }
    for (const e of [-0.0555, -0.0585, 0.0105, 0.0135, 0.0305]) H -= 0.0007 * G(z - e, 0.0006); if (z > 0.053 && z < 0.074) { const f = (z - 0.053) / 0.0042; H += 0.0011 * ss(0.12, 0.3, abs(f - Math.round(f))) - 0.0005; if (abs(sin(th * 4)) > 0.985) H -= 0.0008; } void u; return H;
  };
  const paint = (x, y, z, c) => { const n = fbm(x * 90, y * 90, z * 90), n2 = n3(x * 40, y * 40, z * 40), btn = y > 0.0148 && abs(x) < 0.006 && abs(z - 0.02) < 0.01; if (btn) return [0.075, 0.012, 0.009, 0.7, 0.3]; const sc = n3(x * 900, y * 900, z * 60), w = cl(ss(0.5, 0.85, c.edge * 0.8 + n * 0.3 + n2 * 0.2) + ss(0.62, 0.8, sc) * ss(0.0, 0.4, n) * 0.7 + ss(0.066, 0.076, z) * 0.35, 0, 1), d = (1 - c.cav) * 0.7 + max(0, n2) * 0.35; const C = [0.046, 0.05, 0.043].map((q, i) => mix(mix(q, [0.36, 0.31, 0.22][i], w), [0.02, 0.016, 0.012][i], cl(d, 0, 1) * 0.7)); return [...C, cl(0.42 + n * 0.14 - w * 0.08 + d * 0.3, 0.25, 1), 1]; };
  return { h, paint };
}
// ---- химзащита: прорезиненная ткань, сварные швы, проклеенные манжеты, литые перчатки и сапоги. Цвета здесь ровные: настоящий даёт игра, у каждого из пяти костюмов свой
const RUB = [0.5, 0.5, 0.5], tapeH = (s, u, on) => on * (0.0011 + 0.0005 * n3(s * 60, u * 22, 3) - 0.0009 * vein(s * 70 + n3(u * 30, s * 20, 1), u * 34, 2, 7) + 0.00012 * sin(u * TAU / 0.0014) * 0.5);
const folds = (a, b, k) => k * (0.0019 * n3(a * 30, b * 10, 1) + 0.0011 * n3(a * 66 + 7, b * 26, 2) - 0.0017 * vein(a * 36 + 3, b * 9, 4, 6) - 0.0007 * vein(a * 92, b * 36, 6, 5));
const weave = (x, y, z) => 0.00006 * (n3(x * 420, y * 420, z * 420));
const cloth = (n, n2, c, dirt, wear) => { let C = [0.5, 0.5, 0.5].map((q) => q * (0.9 + 0.16 * n2 + 0.1 * wear)); C = C.map((q, i) => mix(q, [0.16, 0.135, 0.105][i], dirt * 0.55)); return [...C, min(1, 0.4 + 0.1 * n + dirt * 0.3 + wear * 0.06), 0]; };
export function hazGlove() {
  const at = (x, y, z) => { let best = -1, bd = 1.9, q0; for (let i = 0; i < 5; i++) { const L = LINES[i], q = finger(i, x, y, z, 1, O), r = (q.q + L.r) / L.r; if (q.s > -0.012 && r < bd) { bd = r; best = i; q0 = [q.s, q.th]; } } return best < 0 ? null : [best, ...q0]; };
  const h = (x, y, z) => {
    let H = 0; const f = at(x, y, z), a = atan2(z, x); if (f) { const [i, s, th] = f, L = LINES[i], ct = cos(th), j = [L.l[0], L.l[0] + L.l[1]], dn = ss(0.2, -0.5, ct), up = ss(-0.1, 0.6, ct);
      for (let k = 0; k < 2; k++) { const q = s - j[k], w = n3(th * 2.2 + i * 7, s * 160, k) * 0.0012; if (abs(q) < 0.016) H -= dn * (0.0009 * G(q + w, 0.0013) + 0.0005 * G(q - w * 1.5 - 0.004, 0.001)) + up * 0.0003 * (G(q + w, 0.0011) + G(q - 0.0032 + w, 0.001)) - 0.0003 * up * G(q, 0.006); }
      // насечка на подушечках, чтобы не скользило
      if (ct < -0.1 && s > 0.006) { const u = th * L.r, p = 0.0023, g = hypot(s / p - Math.round(s / p), u / p - Math.round(u / p)); H += ss(0.1, 0.5, -ct) * 0.00038 * ss(0.42, 0.22, g); }
      H += ss(L.len - 0.001, L.len + 0.004, s) * 0.00025 * ss(0.5, 0.9, n3(x * 300, y * 300, z * 300)); }
    else { if (x < 0.002 && y < -0.012) { const p = ss(0.002, -0.006, x), q = 0.003, g = hypot((y + z * 0.5) / q - Math.round((y + z * 0.5) / q), z * 1.2 / q - Math.round(z * 1.2 / q)); H += p * 0.00042 * ss(0.42, 0.22, g) - p * (0.0011 * G(hypot(y + 0.03, z - 0.034) - 0.036, 0.0018) + 0.0008 * G(y + 0.06 + z * 0.1, 0.0016)); } H -= G(y - 0.006, 0.012) * (0.0008 * vein(a * 3, y * 120, 1, 4) - 0.0006 * n3(a * 4, y * 90, 2)); }
    H += 0.0012 * G(y - 0.077, 0.0022) + 0.0004 * G(y - 0.07, 0.0011) + 0.00008 * n3(x * 180, y * 180, z * 180) - 0.00022 * G(abs(a) - 1.57, 0.03) * ss(0.0, 0.02, y); return H; };
  const paint = (x, y, z, c) => { const f = at(x, y, z), n = fbm(x * 55, y * 55, z * 55), tip = f ? ss(LINES[f[0]].len - 0.026, LINES[f[0]].len, f[1]) : 0, palm = ss(0.004, -0.008, x), dust = cl(tip * 0.3 + palm * 0.2 + (1 - c.cav) * 0.5 + n * 0.45 - 0.1, 0, 1), k = 0.92 + 0.14 * n + c.edge * 0.22; return [...RUB.map((q, i) => mix(q * k, [0.62, 0.58, 0.5][i], dust * 0.2)), cl(0.34 + dust * 0.28 + n * 0.1, 0.2, 1), 0.5]; };
  return { h, paint };
}
export function hazSleeve() {
  const { L, l1 } = ARM, S = {}; const h = (x, y, z) => { const { s, th } = sleeve(x, y, z, Q), u = th * 0.05, el = G(s - l1 - 0.015, 0.075), cf = G(s - L + 0.11, 0.05), a = s + u * 0.32 + 0.008 * n3(x * 14, y * 14, z * 14), b = u - s * 0.2, tp = ss(L - 0.066, L - 0.0645, s); S.tp = tp; let d = (th - 2.35) * 0.05; if (d > PI * 0.05) d -= TAU * 0.05; if (d < -PI * 0.05) d += TAU * 0.05; const sm = ss(0.0095, 0.0088, abs(d));
    return folds(a, b, (0.6 + el * 0.95 + cf * 0.9) * (1 - tp * 0.75)) + sm * 0.0004 - 0.00035 * G(abs(d) - 0.0094, 0.0006) + 0.0006 * sm * sin(s * TAU / 0.019 + n3(s * 40, 1, 0) * 3) * 0.5 + tapeH(s, u, tp) + weave(x, y, z) - 0.0012 * G(s - L + 0.0655, 0.0012); };
  const paint = (x, y, z, c) => { h(x, y, z); const { s, th } = sleeve(x, y, z, Q), n = fbm(x * 16, y * 16, z * 16), n2 = fbm(x * 70, y * 70, z * 70), wear = cl(c.edge * 0.9 + n2 * 0.3, 0, 1), dirt = cl(ss(L - 0.2, L, s) * 0.3 + n * 0.75 + (1 - c.cav) * 0.6 - 0.2, 0, 1); if (S.tp > 0.5) { const k = 0.9 + 0.2 * n2 + wear * 0.2; void th; return [...[0.5, 0.5, 0.5].map((q, i) => mix(q * k, [0.15, 0.125, 0.1][i], dirt * 0.45)), cl(0.34 + 0.18 * n2 + dirt * 0.25, 0.2, 1), 1]; } return cloth(n, n2, c, dirt, wear); };
  return { h, paint };
}
export function hazLeg() {
  const B = BOOT.haz, isBoot = (x, y, z) => { if (y < B - 0.024) return true; const c = legAt(y); return y < B + 0.004 && hypot(x - c[0], z - c[1]) < 0.0705; };
  const h = (x, y, z) => { const c = legAt(y), th = atan2(x - c[0], z - c[1]), u = th * 0.07; if (!isBoot(x, y, z)) { const kn = G(y - 0.5, 0.1), st = G(y - B - 0.05, 0.06), a = y + u * 0.3 * sin(y * 11) + 0.01 * n3(x * 11, y * 11, z * 11), d = (th - 1.62) * 0.07, sm = ss(0.0095, 0.0088, abs(d)), dk = max(abs(y - 0.53) - 0.1, abs(u) - 0.062); return folds(a, u + y * 0.12, 0.7 + kn * 0.9 + st * 1.1) + sm * 0.0004 - 0.00035 * G(abs(d) - 0.0094, 0.0006) + ss(0.0008, -0.0008, dk) * 0.0013 - G(dk - 0.0012, 0.0012) * 0.0006 + weave(x, y, z); }
    const X = x - 0.114; if (y <= 0.03) { const l = atan2(X * 2.4, z - 0.05) * 0.11; return -0.0009 * G(y - 0.0285, 0.0012) + 0.0016 * (sin(l * TAU / 0.014) > 0.3 ? 1 : 0) * ss(0.018, 0.016, y); }
    const w = n3(x * 40, y * 40, z * 40) * 0.006; return -0.0014 * ss(0.05, 0.075, z) * ss(0.13, 0.1, z) * (G(z - 0.084 + w + abs(X) * 0.25, 0.0032) + 0.7 * G(z - 0.1 + w, 0.003)) - 0.0016 * (G(y - 0.13 + w, 0.005) + 0.7 * G(y - 0.155 - w, 0.0045)) + 0.0013 * (G(y - 0.045, 0.0018) + G(y - 0.053, 0.0018)) + 0.0011 * (G(y - B + 0.03, 0.002) + G(y - B + 0.04, 0.002)) + 0.0012 * ss(0.14, 0.145, z) * ss(0.065, 0.06, y) + 0.0001 * n3(x * 150, y * 150, z * 150) + 0.0008 * G(abs(th) - PI, 0.03); };
  const paint = (x, y, z, c) => { const n = fbm(x * 14, y * 14, z * 14), n2 = fbm(x * 60, y * 60, z * 60), low = cl(ss(0.2, 0.02, y + n * 0.1) * (0.35 + n2 * 0.5) + (1 - c.cav) * 0.3 * ss(0.6, 0.1, y), 0, 1), wear = cl(c.edge * 1.0 + n2 * 0.3 - 0.05, 0, 1); if (!isBoot(x, y, z)) return cloth(n, n2, c, cl(n * 0.6 + (1 - c.cav) * 0.5 + low * 0.5 - 0.15, 0, 1), wear); const k = (y <= 0.03 ? 0.5 : 0.94) + 0.14 * n2 + wear * 0.25; return [...RUB.map((q, i) => mix(q * k, [0.34, 0.3, 0.24][i], low * 0.5)), cl(0.3 + n2 * 0.12 + low * 0.35 + wear * 0.08, 0.2, 1), 0.5]; };
  return { h, paint };
}
export function hazCoat() {
  const S = {}; const h = (x, y, z) => { const th = atan2(x, z + 0.01), u = th * 0.15, wa = G(y - 1.02, 0.07), a = y + 0.09 * u * sin(y * 7) + 0.014 * n3(x * 8, y * 8, z * 8), zip = ss(0.0215, 0.0207, abs(u)); S.z = zip; let H = folds(a, u, (0.85 + wa * 1.3) * (1 - zip * 0.7)) + weave(x, y, z); if (z > 0) { H += zip * (0.0016 + 0.0004 * sin(y * TAU / 0.021 + n3(y * 40, 1, 0) * 3)) - 0.0011 * G(abs(u) - 0.0225, 0.0012); } for (const t0 of [1.75, -1.75]) { const d = (th - t0) * 0.15, sm = ss(0.0095, 0.0088, abs(d)); H += sm * 0.0004 - 0.00035 * G(abs(d) - 0.0094, 0.0006); } return H - 0.0013 * wa * (0.5 + 0.5 * sin(th * 24 + n3(th * 6, y * 20, 2) * 3)) * ss(0.03, 0.0, abs(y - 1.02)); };
  const paint = (x, y, z, c) => { h(x, y, z); const n = fbm(x * 9, y * 9, z * 9), n2 = fbm(x * 45, y * 45, z * 45), wear = cl(c.edge * 0.9 + n2 * 0.3, 0, 1); return cloth(n, n2, c, cl(ss(1.1, 0.85, y) * 0.2 + n * 0.65 + (1 - c.cav) * 0.55 - 0.2, 0, 1), wear); };
  return { h, paint };
}
const of = (haz, was) => (kind) => (kind === 'haz' ? haz() : was(kind));
export const DETAIL = { torch: torchDetail, glove: of(hazGlove, gloveDetail), sleeve: of(hazSleeve, sleeveDetail), leg: of(hazLeg, legDetail), coat: of(hazCoat, coatDetail) };
