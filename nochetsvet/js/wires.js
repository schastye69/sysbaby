// Проводка больницы. На стенах коридоров висят щитки. Чудовище срывает дверцу и рвёт провода: свет гаснет в большей части здания, пока в подвале не раскрутится генератор.
// Три раза за ночь. Порванный щиток мёртв до утра, к следующему надо идти. Пульт охраны без сети команд не отдаёт, но опущенные шторы держат ригели: им ток не нужен.
import { WIRES as W } from './config.js';
import { Q } from './hospital.js';
const hyp = Math.hypot;

// Помещения, у которых своя линия: каждая комната и каждый отрезок коридора длиной с десяток метров. К ним же - места для щитков: глухая стена коридора, без дверей, кнопок и мебели рядом
export function circuits(M, wall, free) {
  const parts = [], of = new Int16Array(M.W * M.H).fill(-1), put = (x0, z0, x1, z1, r) => { const id = parts.length; parts.push({ id, x0, z0, x1, z1, r, n: (x1 - x0) * (z1 - z0) }); for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) of[z * M.W + x] = id; };
  for (const r of M.rooms) { const w = r.x1 - r.x0, d = r.z1 - r.z0, n = r.r === Q.HALL ? Math.round(Math.max(w, d) / 11.5) : 1, c = (i, a, b) => Math.round(a + (b - a) * i / n); for (let i = 0; i < n; i++) w > d ? put(c(i, r.x0, r.x1), r.z0, c(i + 1, r.x0, r.x1), r.z1, r.r) : put(r.x0, c(i, r.z0, r.z1), r.x1, c(i + 1, r.z0, r.z1), r.r); }
  for (const d of M.doors) { const j = d.ax === 'x' ? [(d.z0 - 1) * M.W + (d.x | 0), d.z1 * M.W + (d.x | 0)] : [(d.z | 0) * M.W + d.x0 - 1, (d.z | 0) * M.W + d.x1], p = of[j[0]] >= 0 ? of[j[0]] : of[j[1]]; for (let z = d.z0; z < d.z1; z++) for (let x = d.x0; x < d.x1; x++) of[z * M.W + x] = p; }   // проём светится вместе с тем, что за ним
  for (const h of M.holes) of[h.z * M.W + h.x] = Math.max(of[h.z * M.W + h.x - 1], of[h.z * M.W + h.x + 1], of[(h.z - 1) * M.W + h.x], of[(h.z + 1) * M.W + h.x]);
  const box = [], ok = (x, z, nx, nz) => { const a = nz ? 1 : 0, b = nx ? 1 : 0; for (let t = -1.1; t <= 1.11; t += 0.55) if (!wall(x + a * t - nx * 0.3, z + b * t - nz * 0.3) || !free(x + a * t + nx * 0.5, z + b * t + nz * 0.5) || !free(x + a * t * 0.8 + nx * 1.5, z + b * t * 0.8 + nz * 1.5)) return false; return M.doors.every((d) => d.btn.every((q) => hyp(q.x - x, q.z - z) > 1.2)) && M.windows.every((w) => hyp(w.x - x, w.z - z) > 2.2) && M.loose.every((o) => hyp(o.x - x, o.z - z) > 0.9); };
  for (const [x, z, nx, nz] of [[13, 21, 0, -1], [45, 17, 0, 1], [69, 21, 0, -1], [90, 17, 0, 1], [8, 38, -1, 0], [24, 26, 1, 0], [76, 38, -1, 0], [92, 26, 1, 0], [21, 43, 0, 1], [47, 47, 0, -1], [60, 43, 0, 1], [85, 47, 0, -1]]) for (let t = 0, s = 0; t < 7; t += 0.5) { s = 0; for (const e of [t, -t]) { const a = x + (nz ? e : 0), b = z + (nx ? e : 0); if (ok(a, b, nx, nz)) { box.push({ id: box.length, k: 'wires', x: a, z: b, y: 0, nx, nz }); s = 1; break; } } if (s) break; }
  return Object.assign(M, { parts, partOf: of, shields: box });
}
// left - сколько раз ещё, t - сколько до генератора, off - какие помещения без света, back - на какой секунде вернётся каждое, torn - порванные щитки
export const current = (M) => ({ left: W.uses, t: 0, rest: 0, n: 0, share: 0, off: new Uint8Array(M.parts.length), back: new Float32Array(M.parts.length), torn: new Set() });
export const blind = (S) => !!S.wires && S.wires.t > 0;
export const unlit = (S, x, z) => { const w = S.wires; if (!w || w.t <= 0) return false; const p = S.map.partOf[(z | 0) * S.map.W + (x | 0)]; return p >= 0 && w.off[p] === 1; };
// Щиток, до которого достаёт лапа. Пока темно, рвать нечего
export const shield = (S, m, r = W.reach) => { const w = S.wires; if (!w || w.left <= 0 || w.t > 0 || w.rest > 0) return null; let b = null, bd = r; for (const s of S.map.shields) { const x = m.x - s.x, z = m.z - s.z, d = hyp(x, z); if (d < bd && !w.torn.has(s.id) && x * s.nx + z * s.nz > 0.2) { bd = d; b = s; } } return b; };
export function rip(S, m, s, dt) {
  const w = S.wires, was = m.jack || 0, n = 5; m.jack = was + dt / W.tear; if (!was || ((m.jack * n) | 0) !== ((was * n) | 0)) { S.emit({ t: 'spark', m: m.id, x: s.x + s.nx * 0.12, y: 1.5, z: s.z + s.nz * 0.12, nx: s.nx, nz: s.nz, k: m.jack }); S.noise(s.x, s.z, 16, m.id); }
  if (m.jack < 1) return false; m.jack = 0; w.left--; w.n++; w.torn.add(s.id); w.t = W.dark + W.back; w.share = W.part[0] + (W.part[1] - W.part[0]) * S.Ri();
  // гаснет заданная доля помещений. Какие именно - случай, но щиток висит на своей линии: вокруг него темно всегда
  const P = S.map.parts, near = S.map.partOf[((s.z + s.nz) | 0) * S.map.W + ((s.x + s.nx) | 0)], L = P.map((p) => ({ p, k: p.id === near ? -1 : S.Ri() })).sort((a, b) => a.k - b.k), N = Math.round(P.length * w.share); w.off.fill(0); L.slice(0, N).forEach(({ p }) => { w.off[p.id] = 1; w.back[p.id] = W.back * S.Ri() ** 0.8; });
  m.stat.wires = (m.stat.wires || 0) + 1; S.emit({ t: 'dark', m: m.id, x: s.x, y: 1.5, z: s.z, s: s.id, left: w.left, share: N / P.length }); S.noise(s.x, s.z, 24, m.id); return true;
}
export function stepWires(S, dt) {
  const w = S.wires; if (!w) return; w.rest = Math.max(0, w.rest - dt); if (w.t <= 0) return; const was = w.t; w.t -= dt; if (was > W.back && w.t <= W.back) S.emit({ t: 'motor', x: S.map.W / 2, y: 0, z: S.map.H });
  if (w.t <= W.back) for (let i = 0; i < w.off.length; i++) if (w.off[i] && W.back - w.t >= w.back[i]) { w.off[i] = 0; const p = S.map.parts[i]; S.emit({ t: 'power', p: i, x: (p.x0 + p.x1) / 2, y: 4, z: (p.z0 + p.z1) / 2 }); }
  if (w.t <= 0) { w.t = 0; w.off.fill(0); w.rest = W.rest; S.emit({ t: 'light', x: S.map.W / 2, y: 0, z: S.map.H }); }
}
