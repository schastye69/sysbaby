// Вещи: бросаем сотни фонариков, банок и горшков во все стороны на обеих картах и смотрим, не провалилось ли что-нибудь в пол или стену,
// улеглось ли, не прибавилось ли у него сил и можно ли это снова поднять. node test/items.mjs [бросков]
import { createMatch, step } from '../js/sim.js';
import { KINDS, body, drop, free, move, facing, quat } from '../js/items.js';
const n = +process.argv[2] || 400, hyp = Math.hypot; let bad = 0; const no = (s) => { bad++; console.log('  НЕТ', s); };
for (const big of [false, true]) {
  const S = createMatch({ seed: 5, mode: big ? 'plague' : 'kill', bite: true, host: 3, big }), M = S.map, N = S.nav, R = S.Ri, ok = []; for (let i = 0; i < M.W * M.H; i++) if (N.small.ok[i]) ok.push(i);
  let far = 0, slow = 0, slept = 0, broke = 0, up = 0, unreach = 0, ms = 0, hot = 0, gain = 0, jarUp = 0, jars = 0; const lost = [];
  for (let q = 0; q < n; q++) {
    const c = ok[(R() * ok.length) | 0], x = (c % M.W) + 0.5, z = ((c / M.W) | 0) + 0.5, g = { ...S.g[0], x, z, y: M.ground(x, z, 0.24, 1.5), torch: null, hold: null, vx: (R() - 0.5) * 12, vz: (R() - 0.5) * 12, vy: 0 }, k = ['torch', 'salt', 'pot'][q % 3], it = body(k, 0, 0, 0), sp = q % 2 ? 2.2 : k === 'torch' ? 5.4 : 15; drop(S, g, it, sp, R() * 6.283, q % 5 ? (R() - 0.35) * 1.5 : -0.9); const x0 = it.x, z0 = it.z;
    let t = 0, e0 = 1e9, deep = 0, first = 0; const t0 = performance.now(); while (!it.rest && t < 14) { const b = move(M, it, 1 / 60); first ||= b; t += 1 / 60; const e = 9.81 * it.y + (it.vx ** 2 + it.vy ** 2 + it.vz ** 2) / 2; if (e > e0 + 1.2) gain++; e0 = Math.min(e0, e); if (!free(M, it.x, it.y, it.z)) deep++; } ms += performance.now() - t0; hot += t * 60;
    if (deep) no(`${k} внутри стены ${it.x.toFixed(2)} ${it.y.toFixed(2)} ${it.z.toFixed(2)}`); if (!Number.isFinite(it.x + it.y + it.z)) no('нечисло'); if (!it.rest) { slow++; lost.push(`${k} ${it.x.toFixed(2)},${it.y.toFixed(2)},${it.z.toFixed(2)} v ${hyp(it.vx, it.vy, it.vz).toFixed(2)} w ${hyp(it.wx, it.wy, it.wz).toFixed(2)}`); } slept += t; far = Math.max(far, hyp(it.x - x0, it.z - z0));
    if (k !== 'torch' && sp < 6 && q % 5 === 0 && it.y < 1.2) { jars++; const [a, , cq, w] = it.q; if (1 - 2 * (a * a + cq * cq) > 0.9) jarUp++; }
    let near = 1e9; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = (it.x | 0) + a, Z = (it.z | 0) + b; if (X > 0 && Z > 0 && X < M.W && Z < M.H && N.small.ok[Z * M.W + X]) { const gy = M.ground(X + 0.5, Z + 0.5, 0.24, it.y + 0.6); near = Math.min(near, hyp(X + 0.5 - it.x, Z + 0.5 - it.z, (gy + 1.6 - it.y) * 0.9)); } } if (near > 2.4) unreach++;
  }
  console.log(`${big ? 'усадьба' : 'оранжерея'}: ${n} бросков, легли за ${(slept / n).toFixed(1)} с в среднем, не улеглось ${slow}, дальше всего ${far.toFixed(1)} м, не дотянуться ${unreach}, прибавок силы ${gain}, поставленных стоймя ${jarUp} из ${jars}, такт вещи ${(ms / hot * 1000).toFixed(0)} мкс`); for (const l of lost.slice(0, 6)) console.log('    ', l);
}
// Руки: пустые в начале, находка, свет, бросок, снова находка
for (const [mode, big] of [['kill', false], ['plague', true]]) for (let seed = 1; seed < 9; seed++) {
  const S = createMatch({ seed, mode, bite: true, host: 2, big }), g = S.g[0], I = g.in, run = (n) => { for (let i = 0; i < n; i++) { step(S); S.events.length = 0; I.light = false; I.put = 0; I.throw = false; } }, say = (c, s) => c || no(`${mode} ${seed}: ${s}`);
  say(!g.torch && !g.hold && !g.jar, 'руки в начале не пусты'); const L = S.items.filter((o) => o.k === 'torch'), near = Math.min(...L.map((o) => hyp(o.x - g.x, o.z - g.z))); say(L.length > 3, 'мало фонариков'); say(near < 45, 'до ближайшего фонарика ' + near.toFixed(0)); for (const o of S.items) say(free(S.map, o.x, o.y, o.z), `${o.k} лежит внутри чего-то`);
  I.light = true; run(1); say(!g.torch, 'свет без фонарика'); const o = L.sort((a, b) => hyp(a.x - g.x, a.z - g.z) - hyp(b.x - g.x, b.z - g.z))[0], N = S.nav.small, spots = []; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = (o.x | 0) + a, Z = (o.z | 0) + b, i = Z * S.map.W + X; if (N.ok[i] && S.map.top[i] < 0.05) spots.push([X + 0.5, Z + 0.5]); }
  let got = false; for (const [x, z] of spots) { if (got || hyp(o.x - x, o.z - z) > 1.6) continue; g.x = g.px = x; g.z = g.pz = z; g.y = 0; const aim = () => { I.yaw = Math.atan2(o.x - g.x, o.z - g.z); I.pitch = Math.atan2(o.y - 1.6, hyp(o.x - g.x, o.z - g.z)); }; aim(); run(2); aim(); if (g.focus?.k !== 'item') continue; I.act = true; run(30); I.act = false; run(20); got = g.torch === o; }
  say(got, `фонарик не поднять (${o.x.toFixed(1)}, ${o.y.toFixed(1)}, ${o.z.toFixed(1)}), мест ${spots.length}`); if (!got) continue; const was = o.on; I.light = true; run(1); say(o.on === !was, 'не переключился'); const n0 = S.items.length; I.pitch = -0.2; I.put = 1; run(1); say(!g.torch && o.held < 0 && !o.rest, 'не выброшен'); run(400); say(o.rest && S.items.includes(o) && S.items.length >= n0, 'пропал после броска'); say(o.on === !was, 'свет сбился'); let t = 0; while (t++ < 60 * 30 && !S.over) run(1); say(S.items.includes(o), 'исчез со временем');
}
console.log(bad ? `ошибок ${bad}` : 'всё цело'); process.exit(bad ? 1 : 0);
