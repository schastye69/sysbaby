// Скользкая кровь. Лужа под телом лежит в самой игре, а не только на картинке: на ней подошва держит в несколько раз хуже, чем на сухой плитке.
// Ни разогнаться, ни затормозить, ни свернуть быстрее, чем пускает трение: больше m·k·g нога в пол не упрёт. Кто пробует свернуть на бегу, уезжает из-под себя.
import { floor } from './hurl.js';
const hyp = Math.hypot, cl = (v, a, b) => (v < a ? a : v > b ? b : v), g0 = 9.81;
// man - мокрая подошва; beast - голая кожа и щупальца, опор много; lie - одежда по мокрому. rise - за сколько секунд лужа растечётся
export const SLICK = { man: 0.2, beast: 0.3, lie: 0.16, rise: 5, late: 0.7, skid: 0.15, want: 4.2, fast: 4.6, down: 1.15 };
// где рана относительно тела: вперёд по падению, вбок; и на сколько растечётся. Замерено по моделям
const WOUND = { head: [-0.5, 0.1, 1.15], arm: [0.45, 0.15, 1.15], side: [0.22, 0.12, 1.15], half: [0.2, -0.35, 1.2], leg: [0.1, 0.1, 1.15], none: [0, 0, 0.62] };
export function bleedOut(S, g) { if (!S.map.ward) return; const [f, s, r] = WOUND[g.maul?.k] || WOUND.none, a = Math.sin(g.fall || 0), c = Math.cos(g.fall || 0), o = { x: g.x + a * f + c * s, z: g.z + c * f - a * s, px: 0, pz: 0, vx: 0, vz: 0 }; S.map.collide(o, 0.7, 2); S.slick.push({ x: o.x, y: g.y, z: o.z, r, t: S.t + SLICK.late, id: g.id }); }
export function wet(S, e) { for (const p of S.slick) { const k = (S.t - p.t) / SLICK.rise; if (k > 0 && Math.abs(e.y - p.y) < 0.15 && hyp(e.x - p.x, e.z - p.z) < p.r * cl(k, 0.25, 1)) return true; } return false; }
// предел ускорения под ногами: a - сколько хочет нога, возвращает сколько выйдет. tx, tz - куда и с какой скоростью хочет
export function sole(S, e, tx, tz, a, dt, beast) {
  if (!S.slick.length || !e.ground || !wet(S, e)) { if (e.skid) e.skid = Math.max(0, e.skid - dt); return a; }
  const need = hyp(tx - e.vx, tz - e.vz), v = hyp(e.vx, e.vz), lim = (beast ? SLICK.beast : SLICK.man) * g0;
  if (need > 2.4 && v > 2 && S.t - (e.slipT ?? -9) > 0.7) { e.slipT = S.t; S.emit({ t: 'slip', id: e.id, beast: !!beast, x: e.x, y: e.y, z: e.z, v }); S.noise(e.x, e.z, 7, e.id); }
  if (!beast) { e.skid = need > SLICK.want && v > SLICK.fast ? (e.skid || 0) + dt : Math.max(0, (e.skid || 0) - dt); if (e.skid > SLICK.skid) { e.skid = 0; S.emit({ t: 'thud', id: e.id, x: e.x, y: e.y + 0.2, z: e.z, v: 3, room: S.map.regionAt(e.x, e.z) }); S.noise(e.x, e.z, 13, e.id); floor(S, e, SLICK.down, e.vx, e.vz); } }
  return Math.min(a, lim);
}
