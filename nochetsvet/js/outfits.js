// Ещё два костюма. Кости те же, меняется только форма поверх них.
import { smin, cap, ell, n3 } from './sculpt.js';
const { abs, max, min, sin, hypot, atan2, exp } = Math;

const boots = (ax, y, z, r = 0.072) => { let b = smin(cap(ax, y, z, [0.105, 0.38, 0.006], [0.11, 0.1, -0.012], r, r * 0.82), ell(ax, y, z, [0.113, 0.055, 0.042], [r * 0.78, 0.06, 0.138]), 0.05); b = max(b, 0.002 - y); return min(b, max(ell(ax, y, z, [0.113, 0.03, 0.042], [r * 0.88, 0.05, 0.148]), y - 0.024, 0.002 - y)); };
const fingers = (ax, y, z, f = 1) => { let h = smin(ell(ax, y, z, [0.512, 0.935, 0.034], [0.037 * f, 0.053 * f, 0.046 * f]), cap(ax, y, z, [0.485, 0.99, 0.028], [0.505, 0.95, 0.032], 0.042 * f, 0.037 * f), 0.03); for (let i = 0; i < 4; i++) { const q = (i - 1.5) * 0.022 * f; h = smin(h, min(cap(ax, y, z, [0.525, 0.905, 0.036 + q], [0.54, 0.868, 0.045 + q], 0.0145 * f, 0.013 * f), cap(ax, y, z, [0.54, 0.868, 0.045 + q], [0.53, 0.838, 0.052 + q], 0.013 * f, 0.011 * f)), 0.012); } return smin(h, cap(ax, y, z, [0.498, 0.93, 0.062], [0.492, 0.885, 0.088], 0.017 * f, 0.0135 * f), 0.014); };
const pick = (p) => { let k = '', m = 1e9; for (const q in p) if (p[q] < m) { m = p[q]; k = q; } return k; };
const grime = (x, y, z) => [0.74 + 0.38 * n3(x * 6, y * 6, z * 6) + 0.2 * n3(x * 24, y * 24, z * 24), max(0, 1 - (y - 0.02) / 0.6) * (0.55 + 0.45 * n3(x * 9, y * 7, z * 9))];

// Ночная смена: стёганый ватник, ушанка, лицо замотано, вместо глаз тёмные стёкла
export function winter() {
  const parts = (x, y, z) => {
    const ax = abs(x), an = atan2(z, x), low = max(0, min(1, (1.02 - y) / 0.4));
    let coat = smin(ell(x, y, z, [0, 1.28, -0.01], [0.225, 0.22, 0.165]), ell(x, y, z, [0, 1.04, 0], [0.205, 0.2, 0.162]), 0.12);
    coat = smin(coat, cap(ax, y, z, [0.06, 1.445, -0.01], [0.185, 1.405, -0.005], 0.075, 0.095), 0.07);
    const rw = 0.196 + low * 0.052, rd = 0.156 + low * 0.045, k = hypot(x / rw, z / rd); let skirt = max((k - 1) * min(rw, rd) * 0.85, y - 1.02, 0.66 + sin(an * 3) * 0.012 - y); if (z > 0) skirt = max(skirt, 0.009 + (y - 0.95) * 0.06 - ax); skirt = max(skirt, -((k - 0.8) * min(rw, rd)) - max(0, y - 0.76) * 3); coat = smin(coat, skirt, 0.05);
    // стёжка: валики вертикально на корпусе, поперёк на рукавах
    const quilt = -abs(sin(an * 10 + n3(x * 4, y * 2, z * 4) * 0.6)) * 0.013 + 0.008; coat += ax < 0.24 ? quilt : 0;
    let arm = smin(cap(ax, y, z, [0.182, 1.4, -0.005], [0.345, 1.2, -0.012], 0.094, 0.079), cap(ax, y, z, [0.345, 1.2, -0.012], [0.47, 1.01, 0.024], 0.077, 0.069), 0.03); const s = (ax - 0.18) * 0.66 - (y - 1.4) * 0.75; arm += -abs(sin(s * 44)) * 0.01 + 0.006; coat = smin(coat, arm, 0.04) + n3(x * 10, y * 10, z * 10) * 0.006;
    const belt = max(abs(y - 1.03 + sin(an * 2) * 0.007) - 0.026, (hypot(x / 0.222, z / 0.182) - 1) * 0.18, -(hypot(x / 0.185, z / 0.145) - 1) * 0.15), buckle = max(abs(x) - 0.034, abs(y - 1.03) - 0.032, abs(z - 0.183) - 0.011);
    // воротник, шарф в три витка, свисающий конец
    const collar = max(abs(hypot(x / 1.1, z + 0.015) - 0.135) - 0.035, abs(y - 1.475 - z * -0.18) - 0.05) + n3(x * 30, y * 30, z * 30) * 0.013; let scarf = 1; for (let i = 0; i < 4; i++) { const yy = 1.515 + i * 0.034 + sin(an * 2 + i * 1.7) * 0.01, r = 0.115 - i * 0.004; scarf = smin(scarf, hypot(hypot(x / 1.02, z - 0.012) - r + 0.012, (y - yy) * 0.95) - 0.027, 0.012); } scarf = smin(scarf, cap(x, y, z, [0.07, 1.49, 0.13], [0.1, 1.17, 0.178], 0.04, 0.046) * 0.9, 0.02) + sin(y * 160 + an * 20) * 0.0022;
    const face = ell(x, y, z, [0, 1.64, 0.005], [0.088, 0.115, 0.105]);
    // очки: два стекла в толстой оправе и ремень
    const gx = ax - 0.041, gy = y - 1.668, rimD = hypot(gx, gy), rim = max(abs(rimD - 0.038) - 0.0085, abs(z - 0.112) - 0.026), lens = hypot(max(rimD - 0.026, 0), z - 0.112) - 0.013, strap = max(abs(gy) - 0.013, abs(hypot(x / 0.92, (z - 0.004) / 1.06) - 0.106) - 0.007, 0.05 - z);
    // ушанка: мех крупными прядями
    const fur = n3(x * 34, y * 22, z * 34) * 0.007 + n3(x * 70, y * 40, z * 70) * 0.006; let hat = smin(max(ell(x, y, z, [0, 1.735, -0.01], [0.13, 0.115, 0.135]), 1.715 - y), max(abs(hypot(x, z + 0.006) - 0.122) - 0.026, abs(y - 1.735) - 0.043) + fur, 0.02); const flap = max(ell(ax, y, z, [0.118, 1.62, -0.01], [0.035, 0.125, 0.072]), y - 1.74) + fur; hat = smin(hat, flap, 0.02); hat = smin(hat, ell(x, y, z, [0, 1.64, -0.115], [0.095, 0.1, 0.035]) + fur, 0.02); const peak = ell(x, y, z, [0, 1.765, 0.115], [0.092, 0.05, 0.03]) + fur; hat = min(hat, peak);
    const leg = cap(ax, y, z, [0.097, 0.9, 0], [0.108, 0.36, 0.006], 0.098, 0.082) + sin(y * 34 + sin(an * 2)) * 0.004, felt = boots(ax, y, z, 0.082), hand = smin(ell(ax, y, z, [0.518, 0.915, 0.038], [0.047, 0.085, 0.054]), cap(ax, y, z, [0.5, 0.94, 0.07], [0.49, 0.89, 0.098], 0.024, 0.02), 0.02), cuff = max(cap(ax, y, z, [0.466, 1.018, 0.023], [0.49, 0.98, 0.028], 0.072, 0.07), -cap(ax, y, z, [0.466, 1.018, 0.023], [0.52, 0.93, 0.03], 0.05, 0.05)) + fur * 0.6;
    const pack = hypot(max(abs(x) - 0.12, 0), max(abs(y - 1.25) - 0.13, 0), max(abs(z + 0.23) - 0.045, 0)) - 0.035 + n3(x * 9, y * 9, z * 9) * 0.008, bstr = max(abs(ax - 0.125) - 0.017, coat - 0.012, y - 1.5, 1.08 - y);
    return { coat, belt, buckle, collar, scarf, face, rim, lens, strap, hat, leg, felt, hand, cuff, pack, bstr };
  };
  const f = (x, y, z) => { const p = parts(x, y, z); let d = smin(p.coat, p.collar, 0.015); for (const k of ['belt', 'buckle', 'scarf', 'face', 'rim', 'lens', 'strap', 'hat', 'leg', 'felt', 'hand', 'cuff', 'pack', 'bstr']) if (p[k] < d) d = p[k]; return d; };
  const paint = (x, y, z) => { const k = pick(parts(x, y, z)), [d, m] = grime(x, y, z), frost = max(0, n3(x * 12, y * 12, z * 12) - 0.25) * (y > 1.35 ? 0.16 : 0.05);
    if (k === 'face') return [0, 0, 0, 1, 0, 0]; if (k === 'lens') return [0.002, 0.003, 0.004, 0.13, 0, 0]; if (k === 'buckle') return [0.075 * d, 0.055 * d, 0.032 * d, 0.45, 0, 0]; if (k === 'rim') return [0.2 * d, 0.14 * d, 0.075 * d, 0.3, 0, 0]; if (k === 'strap' || k === 'belt' || k === 'bstr') return [0.04 * d, 0.026 * d, 0.017 * d, 0.55, 0, 0];
    if (k === 'coat') { const w = max(0.05, d * (1 - m * 0.7)); return [w * 0.6 + frost * 0.2, w * 0.6 + frost * 0.22, w * 0.6 + frost * 0.25, 0.92, 1, 0]; } if (k === 'scarf') return [0.13 * d + frost * 0.3, 0.032 * d + frost * 0.32, 0.026 * d + frost * 0.35, 0.96, 0, 0]; if (k === 'hat' || k === 'collar' || k === 'cuff') return [0.05 * d + frost * 0.32, 0.038 * d + frost * 0.34, 0.03 * d + frost * 0.37, 0.98, 0, 0];
    if (k === 'felt') return [0.055 * d, 0.052 * d, 0.05 * d, 0.97, 0, 0]; if (k === 'pack') return [0.052 * d, 0.055 * d, 0.036 * d, 0.92, 0, 0]; return [0.038 * d, 0.034 * d, 0.032 * d, 0.95, 0, 0]; };
  return { f, paint };
}

// Пасечник: холщовый балахон, широкая шляпа и сетка, за которой никого не видно
export function bee() {
  const parts = (x, y, z) => {
    const ax = abs(x), an = atan2(z, x), low = max(0, min(1, (1.0 - y) / 0.55));
    let coat = smin(ell(x, y, z, [0, 1.29, -0.01], [0.205, 0.21, 0.142]), ell(x, y, z, [0, 1.03, 0], [0.18, 0.21, 0.138]), 0.12); coat = smin(coat, cap(ax, y, z, [0.06, 1.45, -0.01], [0.178, 1.41, -0.005], 0.066, 0.084), 0.07);
    const fold = sin(an * 7 + n3(x * 4, y * 1.4, z * 4) * 4) * 0.55 + sin(an * 15 + y * 4 + n3(x * 7, y * 3, z * 7) * 2) * 0.28, rw = 0.172 + low * 0.075 + fold * (0.006 + low * 0.016), rd = 0.136 + low * 0.072 + fold * (0.006 + low * 0.015), k = hypot(x / rw, z / rd); let skirt = max((k - 1) * min(rw, rd) * 0.8, y - 1.0, 0.5 + sin(an * 5) * 0.014 - y); skirt = max(skirt, -((k - 0.85) * min(rw, rd)) - max(0, y - 0.62) * 3); coat = smin(coat, skirt, 0.05);
    const cr = sin((y + ax * 0.6) * 60 + n3(x * 8, y * 8, z * 8) * 3) * 0.006 * exp(-((ax - 0.36) ** 2) * 60) + n3(x * 9, y * 9, z * 9) * 0.009; coat = smin(coat, smin(cap(ax, y, z, [0.18, 1.405, -0.005], [0.345, 1.2, -0.012], 0.086, 0.074), cap(ax, y, z, [0.345, 1.2, -0.012], [0.45, 1.045, 0.02], 0.075, 0.074), 0.03) + cr, 0.045) + sin(y * 26 + sin(an * 3) * 2) * 0.0035;
    const rope = min(...[0, 1].map((i) => hypot(hypot(x / 1.24, z) - 0.15, y - 1.03 - i * 0.02 - sin(an * 2 + i) * 0.006) - 0.0105)) + sin(an * 60) * 0.0016, tail = cap(x, y, z, [0.05, 1.03, 0.15], [0.085, 0.72, 0.2], 0.0105, 0.009);
    // краги до локтя
    const glove = min(fingers(ax, y, z, 1.12), cap(ax, y, z, [0.375, 1.158, -0.004], [0.49, 0.98, 0.028], 0.079, 0.05) + sin((y - ax * 0.7) * 52 + n3(x * 9, y * 9, z * 9) * 3) * 0.004);
    // шляпа: поля провисли, тулья смята
    const r = hypot(x * 0.96, z + 0.006), droop = 1.752 - r * r * 0.46 + sin(an * 2 + 0.6) * 0.016 * (r / 0.3) + sin(an * 5) * 0.005, brim = max(abs(y - droop) - 0.0075, r - 0.305 - sin(an * 9) * 0.004), crown = max(ell(x, y, z, [0.006, 1.775, -0.008], [0.122, 0.13, 0.135]), 1.74 - y) + n3(x * 9, y * 9, z * 9) * 0.01, hat = smin(brim, crown, 0.02), band = max(abs(y - 1.785) - 0.017, crown - 0.007);
    // сетка: падает с полей и собрана шнурком на груди
    const q = max(0, min(1, (y - 1.4) / 0.3)), vr = 0.15 + 0.135 * q ** 0.75 + sin(an * 13 + y * 8) * 0.007 * (1 - q * 0.6), veil = max(abs(hypot(x * 0.97, (z + 0.002) * 1.03) - vr) - 0.0075, y - 1.72 + r * r * 0.4, 1.385 + sin(an * 4) * 0.01 - y), cord = hypot(hypot(x, z) - 0.163, y - 1.425) - 0.0095, face = smin(ell(x, y, z, [0, 1.635, 0], [0.088, 0.12, 0.1]), cap(x, y, z, [0, 1.42, 0], [0, 1.56, 0], 0.07, 0.056), 0.03);
    const leg = cap(ax, y, z, [0.093, 0.9, 0], [0.105, 0.4, 0.008], 0.092, 0.074) + sin(y * 30) * 0.003, boot = boots(ax, y, z);
    // дымарь на поясе
    const can = max(hypot(x + 0.225, z - 0.02) - 0.048, abs(y - 0.88) - 0.075), spout = cap(x, y, z, [-0.225, 0.95, 0.02], [-0.25, 1.01, 0.075], 0.038, 0.014), bel = hypot(max(abs(x + 0.225) - 0.036, 0), max(abs(y - 0.88) - 0.06, 0), max(abs(z + 0.06) - 0.018, 0)) - 0.009;
    return { coat, rope, tail, glove, hat, band, veil, cord, face, leg, boot, can, spout, bel };
  };
  const f = (x, y, z) => { const p = parts(x, y, z); let d = 9; for (const k in p) if (p[k] < d) d = p[k]; return d; };
  const paint = (x, y, z) => { const k = pick(parts(x, y, z)), [d, m] = grime(x, y, z), stain = max(0, n3(x * 4, y * 4 + 3, z * 4)) * 0.5;
    if (k === 'face') return [0, 0, 0, 1, 0, 0]; if (k === 'veil') return [0.007, 0.007, 0.008, 0.98, 0, 1]; if (k === 'coat') { const w = max(0.04, d * (1 - m * 0.8) * (1 - stain)); return [w * 0.72, w * 0.68, w * 0.6, 0.95, 1, 0]; } if (k === 'hat') return [0.2 * d * (1 - stain), 0.155 * d * (1 - stain), 0.09 * d * (1 - stain), 0.95, 0, 0]; if (k === 'band' || k === 'cord') return [0.02, 0.018, 0.016, 0.8, 0, 0]; if (k === 'rope' || k === 'tail') return [0.15 * d, 0.115 * d, 0.07 * d, 0.95, 0, 0]; if (k === 'glove') return [0.105 * d, 0.066 * d, 0.036 * d, 0.6, 0, 0]; if (k === 'can' || k === 'spout') return [0.13 * d, 0.12 * d, 0.105 * d, 0.3, 0, 0]; if (k === 'bel') return [0.06 * d, 0.03 * d, 0.02 * d, 0.7, 0, 0]; if (k === 'boot') return [0.024 + m * 0.03, 0.022 + m * 0.02, 0.02, 0.35 + m * 0.5, 0, 0]; return [0.05 * d, 0.045 * d, 0.038 * d, 0.95, 0, 0]; };
  return { f, paint };
}
