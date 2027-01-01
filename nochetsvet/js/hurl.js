// Захват за голову. Отдельная кнопка чудовища: короткий замах, лапа смыкается на голове, ноги отрываются от пола. Вырваться нельзя.
// Помочь могут только другие: соль в чудовище или штора ему на хребет. Держит недолго, потом швыряет - лучше всего в другого человека: на полу окажутся оба.
import { GRAB as Z, GARDENER as G, MONSTER as K } from './config.js';
import { letGo } from './grip.js';
import { bar } from './gate.js';
import { wet, SLICK } from './slick.js';
const hyp = Math.hypot, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), alive = (g) => g.state === 'free' && !g.bit;

// до кого дотянется лапа: тот, кто ближе всех к середине взгляда
export function within(S, m, yaw, more = 0) {
  let b = null, bv = 1e9; const s = Math.sin(yaw), c = Math.cos(yaw), M = S.map;
  for (const g of S.g) { if (!alive(g) || g.hid?.ph === 'on' || g.down > 0 || g.flung || g.ifr > 0 || g.imm > 0) continue; const dx = g.x - m.x, dz = g.z - m.z, d = hyp(dx, dz); if (d > Z.reach + more || Math.abs(g.y - m.y) > 1.5) continue; const at = (dx * s + dz * c) / (d || 1); if (d > 0.8 && at < Z.cone) continue; if (!M.arm(m.x, m.y + 1.3, m.z, g.x, g.y + 1.2, g.z)) continue; const v = d - at * 1.2; if (v < bv) { bv = v; b = g; } }
  return b;
}
// в кого лететь ноше: видимый человек перед чудовищем, с упреждением. Нет никого - вперёд, сколько хватит места
export function target(S, m, yaw, cone = Z.aim) {
  const h = m.grab, s = Math.sin(yaw), c = Math.cos(yaw); let b = null, bv = 1e9;
  for (const g of S.g) { if (g.id === h?.g || !alive(g) || g.hid?.ph === 'on' || g.imm > 0.6) continue; const dx = g.x - m.x, dz = g.z - m.z, d = hyp(dx, dz); if (d > Z.range || d < 1.2) continue; const at = (dx * s + dz * c) / d; if (at < cone || !S.map.arm(m.x, m.y + 1.6, m.z, g.x, g.y + 1.1, g.z) || (h && !S.map.arm(h.c[0], m.y + 1.3, h.c[2], g.x, g.y + 1.1, g.z))) continue; const v = d * 0.5 + (1 - at) * 14; if (v < bv) { bv = v; b = g; } }
  return b;
}
function flight(S, m, h, o) {
  if (!o) { let a = m.yaw, best = -1; for (const q of [0, 0.35, -0.35, 0.8, -0.8]) { let d = 0.4; while (d < 6) { const p = { x: h.c[0] + Math.sin(m.yaw + q) * d, z: h.c[2] + Math.cos(m.yaw + q) * d, vx: 0, vz: 0 }; if (S.map.collide(p, 0.32, 0.9) || !S.map.arm(h.c[0], 1.1, h.c[2], p.x, 1.1, p.z)) break; d += 0.4; } const v = d - Math.abs(q) * 2; if (v > best) { best = v; a = m.yaw + q; } } return [Math.sin(a) * Z.alone, 2.2, Math.cos(a) * Z.alone]; }
  const ov = hyp(o.vx, o.vz), c = o.roll > 0 ? 0.5 : Math.min(1, 9 / (ov || 1)); let vx = o.vx * c, vz = o.vz * c, t = 0; for (let i = 0; i < 3; i++) t = hyp(o.x + vx * t - h.c[0], o.z + vz * t - h.c[2]) / Z.speed; if (!S.map.arm(h.c[0], 1.1, h.c[2], o.x + vx * t, 1.1, o.z + vz * t)) vx = vz = 0; t = Math.max(0.08, t); return [(o.x + vx * t - h.c[0]) / t, cl((o.y + 1.2 - h.c[1] + Z.g * t * t / 2) / t, -1, 5), (o.z + vz * t - h.c[2]) / t];
}
export function release(S, m) {
  const h = m.grab, g = S.g[h.g], o = target(S, m, m.yaw, m.bot ? 0.1 : Z.aim), v = flight(S, m, h, o); letGo(S, m, 'hurl', v);
  if (g.state === 'free') { g.flung = { m: m.id, t: 0, at: o ? o.id : -1 }; g.down = 0; g.imm = 0; g.daze = 0; g.vx = v[0]; g.vy = v[1]; g.vz = v[2]; } m.rec = Z.rec; m.tail = false; m.buf = 0; m.cd = Math.max(m.cd, Z.rec); m.clutchCd = Z.cd * (m.bot || S.pilot ? S.diff.clutch[1] : S.diff.clutch[0]); m.stat.hurls = (m.stat.hurls || 0) + 1;
}
export function floor(S, g, t, vx = 0, vz = 0, by = -1) { if (g.hid || g.state !== 'free') return; g.flung = null; g.down = g.downT = t; g.downAt = S.t; g.fell = Math.atan2(vx || Math.sin(g.yaw), vz || Math.cos(g.yaw)); g.roll = 0; g.acting = 0; g.sneak = false; g.grab = g.slap = null; g.vx = vx; g.vz = vz; g.stat.floored = (g.stat.floored || 0) + 1; void by; }

// Летит. Сбивает того, в кого попал, и ложатся оба; о стену или об пол - ложится один
export function stepFlung(S, g, dt) {
  const f = g.flung, M = S.map; f.t += dt; g.roll = 0; g.ground = false; g.vy -= Z.g * dt; const sp = hyp(g.vx, g.vz); g.x += g.vx * dt; g.z += g.vz * dt; g.y += g.vy * dt; g.yaw = Math.atan2(-g.vx, -g.vz);
  { const o = S.g[f.at], d = o && hyp(o.x - g.x, o.z - g.z); if (o && !f.skid && o.state === 'free' && d > 0.5 && !(o.ifr > 0)) { let q = Math.atan2(o.x - g.x, o.z - g.z) - Math.atan2(g.vx, g.vz); q = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(q) < 1) { const w = Math.atan2(g.vx, g.vz) + cl(q, -Z.home * dt, Z.home * dt); g.vx = Math.sin(w) * sp; g.vz = Math.cos(w) * sp; } } }   // рука доводит бросок: шаг в сторону не спасает, а кувырок спасает
  for (const o of S.g) if (o !== g && o.state === 'free' && !o.hid && hyp(o.x - g.x, o.z - g.z) < Z.hit && Math.abs(o.y - g.y) < 1.2) {
    const kx = g.vx * 0.42, kz = g.vz * 0.42; S.emit({ t: 'bowl', id: g.id, of: o.id, m: f.m, x: o.x, y: 0.9, z: o.z }); S.noise(o.x, o.z, 20, g.id); const w = o.imm > 0 ? 0.5 : 1; floor(S, g, Z.down, g.vx * 0.25, g.vz * 0.25); if (o.roll > 0 && o.ifr > 0) return; floor(S, o, Z.down * w, kx, kz); return;
  }
  const o = { x: g.x, z: g.z, px: g.px, pz: g.pz, vx: 0, vz: 0 }, shut = S.doors.length && bar(S, o, 0.34, g.y + 1.2), hit = M.collide(o, 0.34, Math.max(0.2, g.y + 0.3)) || shut; if (hit) { const nx = o.x - g.x, nz = o.z - g.z, l = hyp(nx, nz) || 1, vn = (g.vx * nx + g.vz * nz) / l; g.x = o.x; g.z = o.z; if (vn < -3) { S.emit({ t: 'thud', id: g.id, m: f.m, x: g.x, y: g.y + 0.9, z: g.z, v: 5, room: M.regionAt(g.x, g.z) }); S.noise(g.x, g.z, 16, g.id); floor(S, g, Z.lone, -g.vx * 0.12, -g.vz * 0.12); return; } }
  const gy = M.ground(g.x, g.z, 0.24, g.y + 0.3); if (g.y <= gy && g.vy < 0) { g.y = gy; g.vy = 0; if (!f.skid) S.emit({ t: 'thud', id: g.id, m: f.m, x: g.x, y: gy + 0.2, z: g.z, v: 3.4, room: M.regionAt(g.x, g.z) }); f.skid = (f.skid || 0) + dt; const k = Math.exp(-dt * 3.4); g.vx *= k; g.vz *= k; if (f.skid > Z.skid || sp < 4) { g.ground = true; floor(S, g, Z.lone, g.vx * 0.5, g.vz * 0.5); } }   // упал и ещё едет по полу: под ноги тому, кто впереди
}
// Лежит. Последнюю часть этого времени может оттолкнуться и уйти кувырком: чем скорее сообразит, тем раньше встанет
export const canRoll = (g) => g.down > 0 && g.down < g.downT * Z.wake;
export function stepDown(S, g, dt) {
  const M = S.map; g.down = Math.max(0, g.down - dt); const k = S.slick?.length && wet(S, g) ? Math.max(0, 1 - SLICK.lie * 9.81 * dt / (hyp(g.vx, g.vz) || 1)) : Math.exp(-dt * 7); g.vx *= k; g.vz *= k; g.x += g.vx * dt; g.z += g.vz * dt; M.collide(g, G.r, g.y + 0.12); g.vy -= G.gravity * dt; g.y += g.vy * dt; const gy = M.ground(g.x, g.z, 0.24, g.y + 0.4); if (g.y <= gy) { g.y = gy; g.vy = 0; g.ground = true; }
  if (g.in.roll && canRoll(g) && g.stamina > 6) { g.down = 0; return true; } if (g.down <= 0) { g.landT = 0.18; g.daze = Math.max(g.daze || 0, 0.12); S.emit({ t: 'getup', id: g.id, x: g.x, y: g.y, z: g.z }); } return false;
}
void K;
