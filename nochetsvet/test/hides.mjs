// Каждое укрытие карты: влезает ли человек и вытащит ли его чудовище, которое видело, куда он делся. Неуязвимых мест быть не должно.
// node test/hides.mjs [тело] [ящик|верстак|лодка|сено|все] [усадьба|-] [часть] [из скольких]
import { createMatch, step } from '../js/sim.js'; import { covers } from '../js/cover.js';
const [body = 'root', what = 'все', big0 = '-', part = '0', of = '1'] = process.argv.slice(2), big = big0 !== '-', kind = { ящик: 'crate', верстак: 'table', лодка: 'boat', сено: 'hay' }[what], hyp = Math.hypot, DT = 1 / 60, bad = [], time = [];
const at = (e, x, z, y) => { e.x = e.px = x; e.z = e.pz = z; e.y = e.py = 0; e.yaw = e.pyaw = y; e.vx = e.vy = e.vz = 0; e.ground = true; };
const S0 = createMatch({ seed: 5, body, mode: big ? 'plague' : 'kill', bite: big, big }), all = covers(S0.map, S0.nav).filter((c) => !kind || c.k === kind); let sat = 0, got = 0, n = 0;
for (let i = +part; i < all.length; i += +of) {
  const S = createMatch({ seed: 40 + i, body, mode: big ? 'plague' : 'kill', bite: big, big, host: big ? 7 : null }); if (big) for (let k = 0; S.mons.every((q) => q.hid) && k < 7200; k++) { step(S); S.g[0].bit = null; }
  const g = S.g[0], m = S.mons.find((q) => !q.hid) || S.mon, c = covers(S.map, S.nav)[all[i].id], e = c.at[(i * 7) % c.at.length]; m.sleep = 0; n++; S.g.forEach((o, q) => { if (q && o.state === 'free') o.state = 'out'; }); S.items.forEach((q) => { if (hyp(q.x - e.x, q.z - e.z) < 3) q.gone = true; });
  m.hid = true; at(g, e.x, e.z, Math.atan2(-e.nx, -e.nz)); g.state = 'free'; g.imm = 0; g.torch = g.hold = null; g.in.yaw = g.in.look = g.yaw; g.in.act = true; step(S); g.in.act = false; for (let q = 0; q < 130; q++) step(S); m.hid = false;
  if (g.hid?.ph !== 'on') { bad.push(`не влез: ${c.k} ${c.x} ${c.z} со стороны ${e.nx.toFixed(1)} ${e.nz.toFixed(1)}, внимание на ${g.focus?.k}, где он ${g.state} ${g.x.toFixed(1)} ${g.z.toFixed(1)}`); continue; } sat++;
  const L = S.nav.spots.filter((s) => { const d = hyp(s.x - c.x, s.z - c.z), k = (s.z | 0) * S.map.W + (s.x | 0); return d > 5 && d < 14 && S.map.top[k] < 0.05 && S.nav.big.ok[k]; }), s = L[(i * 5) % L.length] || { x: c.at.find((a) => a.s).s.x, z: c.at.find((a) => a.s).s.z }; at(m, s.x, s.z, 0);
  Object.assign(m.brain, { last: { x: e.x, z: e.z, t: S.t - 0.4, vx: 0, vz: 0 }, saw: { c, t: S.t }, target: 0, mode: 'chase', since: S.t }); let t = 0; while (g.state === 'free' && t < 17) { step(S); t += DT; }
  if (g.state === 'held') { got++; time.push(t); } else bad.push(`не вытащило: ${c.k} ${c.x} ${c.z}`);
}
console.log(`${body}, ${what}, ${big ? 'усадьба' : 'оранжерея'}, часть ${part}: влез ${sat} из ${n}, вытащен ${got} из ${sat}, в среднем за ${(time.reduce((a, b) => a + b, 0) / (time.length || 1)).toFixed(1)} с`); for (const b of bad) console.log('   ', b); process.exit(bad.length ? 1 : 0);
