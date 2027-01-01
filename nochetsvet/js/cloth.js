// Шторы между койками. Ткань считается по-настоящему: сетка точек с массой, нити не тянутся, воздух давит на неё по квадрату скорости.
// Качнуться штора может только от причины: её задело тело или мимо пробежали. Бегущий раздвигает воздух: перед ним давление выше, сбоку ниже, и ткань тянет ему вслед.
// В правилах ночи штора - просто плоскость, которая закрывает обзор всем одинаково: человеку, чудовищу и ботам.
const hyp = Math.hypot;
export const CLOTH = { top: 2.2, hem: 0.38, rail: 2.24, nu: 21, nv: 7, heft: 0.26, air: 1.2, cd: 1.15, swell: 0.45, leak: 0.5, wave: 0.055 };   // heft - килограммов в квадратном метре, air - плотность воздуха, swell - толщина слоя воздуха, который лёгкая ткань таскает за собой, leak - какая доля давления остаётся на ткани: остальное уходит под ней и над ней

// Закрыт ли луч шторой. Поверх неё и под ней видно
export function veiled(M, x0, y0, z0, x1, y1, z1) {
  const L = M.cloths; if (!L) return false; for (const c of L) {
    const a = (x0 - c.x0) * c.nx + (z0 - c.z0) * c.nz, b = (x1 - c.x0) * c.nx + (z1 - c.z0) * c.nz; if (a * b >= 0) continue; const t = a / (a - b), u = (x0 + (x1 - x0) * t - c.x0) * c.ux + (z0 + (z1 - z0) * t - c.z0) * c.uz; if (u < 0 || u > c.len) continue;
    const y = y0 + (y1 - y0) * t; if (y > CLOTH.hem && y < CLOTH.top) return true;
  } return false;
}

// Где висят. Вдоль койки, со свободной стороны; у одних задёрнуты до конца, у других собраны к изголовью
export function hang(M, rooms, DIR) {
  const { W } = M, L = [], free = (x, z) => { const i = (z | 0) * W + (x | 0); return !M.top[i] && !M.gate[i] && M.type[i] !== 0; };
  const beds = M.props.filter((p) => p.k === 'bed' && rooms.includes(M.region[(p.z0 | 0) * W + (p.x0 | 0)])); let n = 0;
  for (const p of beds) {
    const fx = -DIR[p.dir][0], fz = -DIR[p.dir][1], X = fx !== 0, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2; if (n++ % 5 > 2) continue;   // у каждой пятой пары коек штор нет
    for (const s of n % 2 ? [1, -1] : [-1, 1]) {
      const nx = X ? 0 : s, nz = X ? s : 0, px = cx - fx + nx * 0.6, pz = cz - fz + nz * 0.6, at = (u, o = 0) => [px + fx * u + nx * o, pz + fz * u + nz * o];
      let ok = true; for (let u = 0.2; u < 2.2 && ok; u += 0.3) ok = free(...at(u, 0.3)); if (!ok || M.lamps.some((l) => Math.abs((l.x - px) * nx + (l.z - pz) * nz) < 0.5 && (l.x - px) * fx + (l.z - pz) * fz < 2.4 && (l.x - px) * fx + (l.z - pz) * fz > -0.4)) continue;
      if (M.loose.some((o) => { const a = (o.x - px) * fx + (o.z - pz) * fz, b = Math.abs((o.x - px) * nx + (o.z - pz) * nz); return !o.y && a > -0.3 && a < 2.4 && b < (o.k === 'drip' ? 0.24 : 0.42); })) continue;
      if (L.some((c) => Math.abs((c.x0 - px) * nx + (c.z0 - pz) * nz) < 1.2 && Math.abs((c.x0 - px) * fx + (c.z0 - pz) * fz) < 2)) continue;
      const full = [1, 0.62, 1, 0.4, 0.86][n % 5]; L.push({ id: L.length, x0: px, z0: pz, ux: fx, uz: fz, nx, nz, len: 2.12 * full, full }); break;
    }
  } return L;
}

// Сама ткань: положение точек в метрах, x y z подряд. Каждая штора спит, пока её ничто не тронуло
export class Cloth {
  constructor(c) {
    const { nu, nv, top, hem, wave } = CLOTH; this.c = c; this.p = new Float32Array(nu * nv * 3); this.o = new Float32Array(nu * nv * 3); this.rest = true; this.calm = 0; this.drift = 0; const w = wave * (1 + (1 - c.full) * 0.9), g = (top - hem) / (nv - 1);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u = i / (nu - 1) * c.len, f = Math.sin(i * Math.PI / 2 + 0.6) * w * (0.75 + 0.25 * j / (nv - 1)), k = (j * nu + i) * 3; this.p[k] = c.x0 + c.ux * u + c.nx * f; this.p[k + 1] = top - j * g; this.p[k + 2] = c.z0 + c.uz * u + c.nz * f; } this.o.set(this.p);
    // нити: вдоль, поперёк и наискось. Складки держит то, что ткани взято больше, чем рельса
    const E = []; const add = (a, b, s) => { const i = a * 3, k = b * 3; E.push(a, b, hyp(this.p[i] - this.p[k], this.p[i + 1] - this.p[k + 1], this.p[i + 2] - this.p[k + 2]), s); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i; if (j < nv - 1) add(a, a + nu, 1); if (i < nu - 1 && j) add(a, a + 1, 1); if (i < nu - 1 && j < nv - 1) { add(a, a + nu + 1, 0.25); add(a + 1, a + nu, 0.25); } if (i < nu - 2 && j) add(a, a + 2, 0.12); } const m = E.length / 4; this.ix = new Uint16Array(m * 2); this.len = new Float32Array(m); this.stiff = new Float32Array(m); for (let i = 0; i < m; i++) { this.ix[i * 2] = E[i * 4] * 3; this.ix[i * 2 + 1] = E[i * 4 + 1] * 3; this.len[i] = E[i * 4 + 2]; this.stiff[i] = E[i * 4 + 3]; }
    this.mid = [c.x0 + c.ux * c.len / 2, c.z0 + c.uz * c.len / 2];
  }
  wake() { this.rest = false; this.calm = 0; }
  // B - тела {x,z,y,r,h,vx,vz}
  step(dt, B) {
    const { nu, nv, heft, air, cd, swell, leak } = CLOTH, mass = heft + air * swell, { c, p, o } = this, [mx, mz] = this.mid; let near = false;
    for (const b of B) { const d = hyp(b.x - mx, b.z - mz) - c.len / 2, v = hyp(b.vx, b.vz); if (d < b.r + 0.12 ? v > 0.05 || this.rest === false : v > 1.2 && d < b.r * v * 0.9) near = true; } if (near) this.wake(); if (this.rest) return 0;
    const n = nu * nv, q = 0.5 * air * cd / mass, G = 9.81 * heft / mass * dt * dt; let move = 0;
    for (let k = nu; k < n; k++) {
      const i = k * 3, x = p[i], y = p[i + 1], z = p[i + 2]; let vx = (x - o[i]) / dt, vy = (y - o[i + 1]) / dt, vz = (z - o[i + 2]) / dt, f = 0;
      // давление потока, который обтекает бегущего: столб радиуса r в неподвижном воздухе. Позади тела поток срывается, давление там почти не восстанавливается
      for (const b of B) {
        const dx = x - b.x, dz = z - b.z, U2 = b.vx * b.vx + b.vz * b.vz; if (U2 < 0.3) continue; const r2 = Math.max(dx * dx + dz * dz, b.r * b.r); if (r2 > 7) continue; const g = (dx * b.vx + dz * b.vz), a2 = g * g / U2, R2 = b.r * b.r; let pr = R2 * (2 * a2 - r2) / (r2 * r2) - 0.5 * R2 * R2 / (r2 * r2); if (g < 0 && pr > 0) pr *= 0.25; const up = y - b.y - b.h, side = dx * c.nx + dz * c.nz;
        f += leak * air * U2 * pr / mass * (up > 0 ? Math.exp(-up * 3) : 1) * Math.max(-1, Math.min(1, side * 8));
      }
      // и сопротивление воздуха самой ткани: по квадрату скорости и только поперёк
      const un = vx * c.nx + vz * c.nz, br = Math.min(q * Math.abs(un) * dt, 0.6), s = 1 - 0.5 * dt, k1 = f * dt - un * br;
      vx = vx * s + c.nx * k1; vz = vz * s + c.nz * k1; vy *= s; o[i] = x; o[i + 1] = y; o[i + 2] = z; p[i] = x + vx * dt; p[i + 1] = y + vy * dt - G; p[i + 2] = z + vz * dt;
    }
    const I = this.ix, D = this.len, K = this.stiff, m1 = D.length, pin = nu * 3, hit = B.filter((b) => hyp(b.x - mx, b.z - mz) < c.len / 2 + b.r + 0.9);
    for (let it = 0; it < 4; it++) {
      for (let m = 0, j = 0; m < m1; m++) { const i = I[j++], k = I[j++], dx = p[k] - p[i], dy = p[k + 1] - p[i + 1], dz = p[k + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, t = D[m], r = (d - t) / d * (d < t ? K[m] * 0.12 : K[m]); if (i < pin) { p[k] -= dx * r; p[k + 1] -= dy * r; p[k + 2] -= dz * r; } else { const h = r * 0.5; p[i] += dx * h; p[i + 1] += dy * h; p[i + 2] += dz * h; p[k] -= dx * h; p[k + 1] -= dy * h; p[k + 2] -= dz * h; } }
      for (let i = pin; i < n * 3; i += 3) {
        for (const b of hit) { if (p[i + 1] > b.y + b.h || p[i + 1] < b.y) continue; const dx = p[i] - b.x, dz = p[i + 2] - b.z, d2 = dx * dx + dz * dz; if (d2 >= b.r * b.r) continue; const d = Math.sqrt(d2) + 1e-6, s = (b.r - d) / d; p[i] += dx * s; p[i + 2] += dz * s; if (!it) { o[i] += (p[i] - o[i] - b.vx * dt) * 0.3; o[i + 2] += (p[i + 2] - o[i + 2] - b.vz * dt) * 0.3; } }   // трение: ткань тянется за телом
        // сквозь койку и стену у изголовья ткань не уходит
        const X = p[i] - c.x0, Z = p[i + 2] - c.z0, u = X * c.ux + Z * c.uz, w = X * c.nx + Z * c.nz; if (!c.bare && p[i + 1] < 0.8 && w < -0.07 && u < 2.02) { p[i] += c.nx * (-0.07 - w); p[i + 2] += c.nz * (-0.07 - w); } if (u < 0.01) { p[i] += c.ux * (0.01 - u); p[i + 2] += c.uz * (0.01 - u); } if (p[i + 1] < 0.02) p[i + 1] = 0.02;
      }
    }
    for (let k = nu; k < n; k++) { const i = k * 3, a = p[i] - o[i], b = p[i + 1] - o[i + 1], d = p[i + 2] - o[i + 2]; move += Math.sqrt(a * a + b * b + d * d); } const v = move / (n - nu) / dt; this.drift = v; if (v < 0.014 && !near) { if ((this.calm += dt) > 0.6) { this.rest = true; this.o.set(this.p); } } else this.calm = 0; return v;
  }
}
