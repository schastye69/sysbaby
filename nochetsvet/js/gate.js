// Стальные шторы больницы. Человек бьёт по кнопке на стене, и полотно падает сверху. Чудовище его отдирает, но на это уходят секунды.
// Правило одно для всех: пройти можно, пока под краем хватает места. Стоя - почти под целым проёмом, нырком и пригнувшись - под половиной.
import { GATE as D, LOCK } from './config.js';
import { KINDS, rot } from './items.js';
const hyp = Math.hypot, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export function resetGates(M, nav) { for (const d of M.doors || []) { Object.assign(d, { y: D.up, py: D.up, v: 0, st: 'up', cd: 0, t: 0, tear: 0, by: -1, hot: 0, uses: 0, lk: false, due: 0, fast: false }); if (nav.gate) nav.gate(d, false); } return M.doors || []; }
// сколько высоты нужно, чтобы пройти
export const need = (g) => (g.roll > 0 || g.sneak ? D.low : D.man);
// насколько тело заходит под полотно. Полотно тонкое, а стена толщиной в метр
const inside = (d, x, z, r) => (d.ax === 'x' ? Math.abs(z - d.z) < r + D.thick && x > d.x0 - r && x < d.x1 + r : Math.abs(x - d.x) < r + D.thick && z > d.z0 - r && z < d.z1 + r);

// Закрытая штора не пускает: возвращает тело на ту сторону, откуда оно шло
export function bar(S, e, r, h) {
  let hit = null; for (const d of S.doors) if (d.y < h && inside(d, e.x, e.z, r)) {
    const X = d.ax === 'x', a = X ? e.z : e.x, was = X ? e.pz : e.px, c = X ? d.z : d.x, s = (Math.abs(was - c) > 0.02 ? was : a) >= c ? 1 : -1, to = c + s * (r + D.thick); if (X) { e.z = to; if (e.vz * s < 0) e.vz = 0; } else { e.x = to; if (e.vx * s < 0) e.vx = 0; } hit = d;
  } return hit;
}
// Ближайшая кнопка, до которой дотягивается рука. Поднятую штору она роняет, опущенную поднимает
export function button(S, g, r = D.hand) {
  let b = null, bd = r; for (const d of S.doors) { if (Math.abs(d.x - g.x) > 5 || Math.abs(d.z - g.z) > 5 || !ready(d)) continue; for (const q of d.btn) { const x = g.x - q.x, z = g.z - q.z, l = hyp(x, z); if (l < bd && x * q.nx + z * q.nz > 0) { bd = l; b = { d, q, l }; } } } return b;
}
export const ready = (d) => !d.lk && !(d.due > 0) && ((d.st === 'up' && d.cd <= 0) || (d.st === 'down' && d.tear < 0.02));
export function press(S, g, d) {
  if (!ready(d)) return false; const up = d.st === 'up'; d.by = g.id; d.hot = 1; d.uses++;
  if (up) { d.st = 'fall'; d.v = D.push; S.emit({ t: 'slam', d: d.id, id: g.id, x: d.x, y: 2.6, z: d.z }); if (g.stat) g.stat.doors = (g.stat.doors || 0) + 1; } else { d.st = 'lift'; S.emit({ t: 'lift', d: d.id, id: g.id, x: d.x, y: 2.6, z: d.z }); S.noise(d.x, d.z, 12, g.id); }
  return true;
}
// Штора, перед которой стоит чудовище и которую ему надо отодрать
export const facing = (S, m, r = 1.75) => { let b = null, bd = r; for (const d of S.doors) if (d.st === 'down' || (d.st === 'fall' && d.y < 1.2)) { const X = d.ax === 'x', side = Math.abs(X ? m.z - d.z : m.x - d.x), along = X ? Math.max(d.x0 - m.x, m.x - d.x1, 0) : Math.max(d.z0 - m.z, m.z - d.z1, 0), l = hyp(side, along); if (l < bd) { bd = l; b = d; } } return b; };
export function tear(S, m, d, dt) {
  const was = d.tear; d.tear += dt / (D.tear * (d.lk ? LOCK.tear : 1) * (m.bot || S.pilot ? S.diff.gate[1] : S.diff.gate[0])) * (m.rage > 0 ? 1.35 : 1); d.torn = S.t; const n = 6; if (((d.tear * n) | 0) !== ((was * n) | 0) || !was) { S.emit({ t: 'rend', d: d.id, m: m.id, x: d.x, y: 0.9, z: d.z, k: d.tear }); S.noise(d.x, d.z, 20, m.id); }
  if (d.tear >= 1) { d.st = 'lift'; d.fast = true; d.lk = false; d.tear = 0; S.emit({ t: 'ripped', d: d.id, m: m.id, x: d.x, y: 1, z: d.z }); m.stat.doors = (m.stat.doors || 0) + 1; return true; } return false;
}

// Под полотно попала вещь: штора упирается в неё, выбивает из проёма и только потом идёт дальше. Возвращает высоту, на которой её пока держит
const pt = [0, 0, 0];
function prop(S, d, to) {
  const X = d.ax === 'x'; let top = 0; for (const L of [S.loose, S.items]) for (const b of L || []) {
    if (b.gone || b.held >= 0 || Math.abs(b.x - d.x) > 4 || Math.abs(b.z - d.z) > 4) continue; const K = KINDS[b.k]; if (!K?.pts || Math.abs(X ? b.z - d.z : b.x - d.x) > 1.3) continue; let h = 0;
    for (const o of K.skin || K.pts) { rot(b.q, o, pt); const r = o[3] ?? K.r, x = b.x + pt[0], z = b.z + pt[2]; if (Math.abs(X ? z - d.z : x - d.x) < r + 0.05 && (X ? x > d.x0 && x < d.x1 : z > d.z0 && z < d.z1)) h = Math.max(h, b.y + pt[1] + r); } if (h <= 0 || h < to) continue;
    const a = X ? b.z - d.z : b.x - d.x, s = Math.abs(a) > 0.02 ? Math.sign(a) : d.id % 2 ? 1 : -1, v = Math.min(3.4, 9 / Math.sqrt(K.m)), n = X ? b.vz : b.vx; if (b.rest) { b.rest = false; b.calm = b.age = 0; } top = Math.max(top, h);
    if (n * s < v) { if (X) b.vz = s * v; else b.vx = s * v; if (b.pinch !== d.uses) { b.pinch = d.uses; b.by = d.by; if (K.m > 1) { if (X) b.wx += s * 1.2; else b.wz -= s * 1.2; } S.emit({ t: 'clang', k: b.k, x: b.x, y: h, z: b.z, v: d.v, r: 14, id: d.by, side: true }); S.noise(b.x, b.z, 14, d.by); } }
  } return top;
}

export function stepGates(S, dt, stun) {
  for (const d of S.doors) {
    d.py = d.y; d.hot = Math.max(0, d.hot - dt * 1.4);
    if (d.st === 'up') { d.cd = Math.max(0, d.cd - dt); continue; }
    if (d.st === 'fall') {
      d.v += D.fall * dt; let to = d.y - d.v * dt, held = 0;
      for (const g of S.g) if ((g.state === 'free' || g.state === 'held') && inside(d, g.x, g.z, 0.22) && g.y < 1) { const h = g.y + (g.down > 0 || g.grip ? 0.6 : g.roll > 0 || g.sneak ? 1 : 1.78); if (h > held) held = h; }
      for (const m of S.mons) if (!m.hid && inside(d, m.x, m.z, 0.42)) { if (to < D.beast) { d.st = 'lift'; d.fast = true; d.y = Math.max(d.y, D.beast - 0.1); S.emit({ t: 'crush', d: d.id, m: m.id, id: d.by, x: d.x, y: 2, z: d.z }); S.noise(d.x, d.z, 24, d.by); stun(m, D.crush, d.by); held = 9; break; } }   // полотно пришлось чудовищу по хребту: оно его удержит, но замешкается
      if (d.st !== 'fall') continue; if (to < 2.1) held = Math.max(held, prop(S, d, to)); if (held && to < held) { to = Math.max(held, Math.min(d.y, held)); d.v = D.push; } d.y = Math.max(0, to); if (d.y < D.beast) S.nav.gate(d, true);
      if (d.y <= 0) { d.st = 'down'; d.t = D.hold; d.tear = 0; d.v = 0; S.emit({ t: 'shut', d: d.id, x: d.x, y: 0.1, z: d.z }); if (!d.lk) S.noise(d.x, d.z, 26, d.by); }
      continue;
    }
    if (d.st === 'down') { if (d.tear > 0 && S.t - d.torn > 0.6) d.tear = Math.max(0, d.tear - dt * 0.12); if ((d.t -= dt) <= 0 && !(d.tear > 0.05)) { d.st = 'lift'; S.emit({ t: 'lift', d: d.id, id: -1, x: d.x, y: 2.6, z: d.z }); } continue; }
    // поднимается: мотором не спеша, лапами рывком
    d.y = Math.min(D.up, d.y + D.up / (d.fast ? D.rip : D.lift) * dt); if (d.y >= D.beast) S.nav.gate(d, false);
    if (d.y >= D.up) { d.st = 'up'; d.cd = d.fast ? D.cool * D.broken : D.cool; d.fast = false; S.emit({ t: 'latch', d: d.id, x: d.x, y: 2.8, z: d.z }); }
  }
}
