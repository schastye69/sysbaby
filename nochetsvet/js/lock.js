// Отсеки больницы. С пульта охраны можно разом уронить все шторы одного отсека: по проводу приходит команда, воет сирена, полотна падают и встают на ригели.
// Три заряда на всех за ночь. Пока отсек заперт, кнопки у дверей не работают, и тот, кто остался внутри, заперт вместе с тем, кто там был.
import { LOCK as L, GATE } from './config.js';
import { Q } from './hospital.js';
import { blind } from './wires.js';
const hyp = Math.hypot;

export const ZONES = ['Коридоры', 'Левое крыло', 'Правое крыло'];
// Дверь принадлежит крылу, в котором лежат комнаты по обе её стороны. Поперечные шторы коридоров - отдельный отсек
export function zone(M) {
  const room = (x, z) => M.rooms.find((r) => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1), wing = (r) => (r.x0 + r.x1 < M.W ? 1 : 2);
  for (const d of M.doors) { const s = new Set(); if (d.hall) s.add(0); else for (const o of [-1, 1]) { const r = d.ax === 'x' ? room(d.x, d.z + o) : room(d.x + o, d.z); if (r && r.r !== Q.HALL) s.add(wing(r)); } d.zone = [...s]; }
  return M.doors;
}
export const fresh = () => ({ left: L.uses, z: -1, t: 0, by: -1, wait: 0, rest: 0, n: 0 });
// Можно ли закрыть: есть заряд, есть ток, прошлая команда отработала, моторы остыли
export const armed = (S) => !!S.lock && S.lock.left > 0 && S.lock.z < 0 && S.lock.rest <= 0 && !blind(S);
export function lockdown(S, g, z) {
  if (!armed(S) || !(z >= 0 && z < ZONES.length)) return false; const k = S.lock; Object.assign(k, { left: k.left - 1, z, t: L.hold, by: g.id, wait: L.warn, n: k.n + 1 });
  for (const d of S.doors) if (d.zone.includes(z)) { d.due = L.warn + hyp(d.x - S.map.post.x, d.z - S.map.post.z) * L.lag; d.hot = 1; }
  if (g.stat) g.stat.locks = (g.stat.locks || 0) + 1; S.emit({ t: 'lockdown', id: g.id, z, x: S.map.post.x, y: 1, z0: S.map.post.z, left: k.left }); return true;
}
export function stepLock(S, dt) {
  const k = S.lock; if (!k) return; k.rest = Math.max(0, k.rest - dt); if (k.z < 0) return; k.wait = Math.max(0, k.wait - dt);
  for (const d of S.doors) {
    if (d.due > 0 && (d.due -= dt) <= 0) {   // команда дошла до этой шторы
      d.due = 0; d.lk = true; d.by = k.by; d.fast = false; if (d.st === 'up' || d.st === 'lift') { d.st = 'fall'; d.v = GATE.push; d.uses++; S.emit({ t: 'slam', d: d.id, id: k.by, x: d.x, y: 2.6, z: d.z, far: true }); } else if (d.st === 'down') d.t = 99;
    }
    if (d.lk && d.st === 'down') d.t = 99;   // держат ригели, а не реле времени
  }
  if ((k.t -= dt) > 0) return;
  for (const d of S.doors) { if (d.lk) { d.lk = false; if (d.st === 'down') { d.tear = 0; d.st = 'lift'; S.emit({ t: 'lift', d: d.id, id: -1, x: d.x, y: 2.6, z: d.z }); } } d.due = 0; }
  S.emit({ t: 'unlock', z: k.z, x: S.map.post.x, y: 1, z0: S.map.post.z }); k.z = -1; k.t = 0; k.rest = L.rest;
}
// Кого от кого отделит закрытие: заливка по клеткам от чудовища, в которой шторы отсека уже опущены
export function cut(S, z, m, people) {
  const K = S.nav.small, N = S.map.W * S.map.H, shut = new Uint8Array(N), seen = new Uint8Array(N), W = S.map.W, G = S.map.gate, top = S.nav.cellTop; for (const d of S.doors) if (d.zone.includes(z)) for (let b = d.z0; b < d.z1; b++) for (let a = d.x0; a < d.x1; a++) shut[b * W + a] = 1;
  const s = S.nav.nearest(S.nav.big, m.x, m.z), q = [s]; if (s < 0) return null; seen[s] = 1; for (let i = 0; i < q.length; i++) for (const e of [1, -1, W, -W]) { const j = q[i] + e; if (seen[j] || shut[j] || !K.ok[j] || (G[j] && G[j].barred) || S.map.slit?.has(j)) continue; seen[j] = 1; q.push(j); }
  const inside = [], out = []; for (const g of people) { const j = S.nav.nearest(K, g.x, g.z); (j >= 0 && seen[j] ? inside : out).push(g); } return { inside, out, area: q.length };
}
