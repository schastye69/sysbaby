// Ноги. У тела есть масса: скорость не берётся из ниоткуда. Её набирают толчками, гасят подошвами, а на ходу тело несёт дальше.
// Здесь же опора рукой: через стол или кровать человек не перелетает, он хватается за край и переносит ноги.
import { GARDENER as G, VAULT as V } from './config.js';
const hyp = Math.hypot, cl = (v, a, b) => Math.max(a, Math.min(b, v));

// Возвращает, с какой силой подошвы упираются против хода и вбок, м/с².
// К чему стремится шаг (tx, tz), что могут ноги (K: push с места, fade - сколько толчка остаётся отнято на полном ходу top, brake, side) и сколько держит пол (lim, м/с²)
export function legs(e, tx, tz, K, dt, lim = 1e9, k = 1) {
  const v = hyp(e.vx, e.vz), tl = hyp(tx, tz); let ux, uz; if (v > 0.35) { ux = e.vx / v; uz = e.vz / v; } else if (tl > 1e-6) { ux = tx / tl; uz = tz / tl; } else { e.vx = e.vz = 0; return 0; }
  const va = e.vx * ux + e.vz * uz, vl = e.vz * ux - e.vx * uz, da = tx * ux + tz * uz - va, dl = tz * ux - tx * uz - vl;
  const a = Math.min(lim, (da > 0 ? K.push * (1 - K.fade * Math.min(1, v / K.top)) : K.brake) * k), s = Math.min(lim, K.side * (0.5 + 0.5 * k)), q = hyp(da / (a * dt), dl / (s * dt)), w = q > 1 ? 1 / q : 1, A = da * w, L = dl * w;
  e.vx += ux * A - uz * L; e.vz += uz * A + ux * L; return hyp(Math.min(0, A), L) / dt;
}

// Есть ли впереди край, через который можно перенести тело: выше, чем перешагнёшь, но не выше груди, и над ним пусто
const at = { x: 0, z: 0 };
export function ledge(S, g, dx, dz) {
  const M = S.map, v = Math.max(0, g.vx * dx + g.vz * dz), far = V.near + v * V.ahead;
  for (let d = G.r; d <= far + G.r; d += 0.12) {
    const x = g.x + dx * d, z = g.z + dz * d, h = M.ground(x, z, 0.05, g.y + V.high), up = h - g.y; if (up < V.low) { at.x = x; at.z = z; if (M.collide(at, 0.05, g.y + V.high)) return null; continue; }
    const e = d - G.r; if (up < V.hand && v > 2.5 && e / v > 0.14) return null;   // невысокое с разбега просто перепрыгивают
    at.x = x + dx * 0.3; at.z = z + dz * 0.3; const ax = at.x, az = at.z; M.collide(at, 0.26, h + 0.1); if (hyp(at.x - ax, at.z - az) > 0.2) return null;
    return { h, up, x, z };
  } return null;
}
export function vault(S, g, dx, dz, o) {
  const v = Math.max(0, g.vx * dx + g.vz * dz); g.vault = { t: 0, T: V.time + V.rise * o.up, y0: g.y, h: o.h, x: o.x, z: o.z, dx, dz, v: cl(v * V.keep, V.slow, V.fast), side: S.g.length && g.id % 2 ? 1 : -1 };
  g.stamina = Math.max(0, g.stamina - V.cost * (0.5 + o.up)); g.regen = G.regenDelay; g.ground = false; g.coyote = g.jbuf = 0; g.roll = 0; g.sneak = false; g.stat.vaults = (g.stat.vaults || 0) + 1;
  S.emit({ t: 'vault', id: g.id, x: o.x, y: o.h, z: o.z, up: o.up }); S.noise(g.x, g.z, V.loud, g.id);
}
// Сначала толкаются ноги, потом тело дожимает рука: быстро отрывается и плавно приходит наверх
export function lift(g, dt) {
  const q = g.vault; q.t += dt; const s = Math.min(1, q.t / q.T), y = q.y0 + (q.h + 0.03 - q.y0) * (1 - (1 - s) ** 2); g.vx = q.dx * q.v; g.vz = q.dz * q.v; g.vy = (y - g.y) / dt + G.gravity * dt; if (s >= 1) { g.vault = null; g.vy = G.gravity * dt; } return true;
}
