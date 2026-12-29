// «Заражение» в усадьбе без графики, параллельно: кто побеждает, как тают люди, сколько стоит такт.
// node test/estate.mjs [матчей] [сложности]
// ESTATE='{"time":300}' примеряет другие числа, не меняя игру; frost задаётся целиком
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createMatch, step, prey } from '../js/sim.js';
import { MODES } from '../js/config.js';
if (process.env.ESTATE) Object.assign(MODES.estate, JSON.parse(process.env.ESTATE));

function play(difficulty, seed) {
  const S = createMatch({ seed, mode: 'plague', difficulty, bite: true, big: true, bots: true }), left = [], a = { froze: 0, frostbit: 0, lit: 0, stun: 0, bad: 0, spot: 0, turn: 0, cold: 0, all: 999 }, tick = []; let ms = 0;
  while (!S.over && S.t < 900) {
    const t0 = performance.now(); step(S); const d = performance.now() - t0; ms += d; if (S.t > 3) tick.push(d);
    for (const e of S.events) { if (e.t === 'froze') a.froze++; if (e.t === 'cold') a.cold++; if (e.t === 'lit') a.lit++; if (e.t === 'stun') a.stun++; if (e.t === 'spot' && !a.turn) a.spot++; if (e.t === 'turned' && !a.turn) a.turn = S.t; } S.events.length = 0;
    const s = Math.floor(S.t / 30); if (left.length <= s) left[s] = S.g.filter(prey).length;
    if ((S.t * 60 | 0) % 20 === 0) for (const o of [...S.g.filter((g) => g.state !== 'out'), ...S.mons]) if (!(o.x > 0.8 && o.x < 299.2 && o.z > 0.8 && o.z < 299.2 && o.y > -0.5 && o.y < 6)) a.bad++;
  }
  const n = S.g.filter(prey).length; if (!n) a.all = S.t; tick.sort((p, q) => p - q);
  return { win: S.over?.who === 'gardeners' ? 1 : 0, t: S.t, free: n, left, ...a, ms: ms / (S.t * 60), p99: tick[tick.length * 0.99 | 0], worst: tick[tick.length - 1], mons: S.mons.length };
}
if (process.argv[2] === 'worker') { process.on('message', (j) => { if (!j) process.exit(0); process.send({ k: j[0], r: play(...j) }); }); process.send({}); }
else {
  const n = +process.argv[2] || 12, diffs = (process.argv[3] || 'easy,normal,hard').split(','), jobs = [], out = {};
  for (let i = 0; i < n; i++) for (const d of diffs) { jobs.push([d, 9000 + i * 17]); out[d] = []; }
  await Promise.all(Array.from({ length: +process.env.WORKERS || Math.max(1, availableParallelism() - 1) }, () => new Promise((ok) => { const w = fork(fileURLToPath(import.meta.url), ['worker']); w.on('message', (m) => { if (m.r) out[m.k].push(m.r); w.send(jobs.shift() ?? null); }); w.on('exit', ok); })));
  for (const k in out) { const R = out[k], m = (q) => R.reduce((a, r) => a + r[q], 0) / R.length, p = m('win'), L = Math.max(...R.map((r) => r.left.length));
    console.log(k.padEnd(7), `люди побеждают ${(p * 100).toFixed(0).padStart(3)}% из ${R.length} (±${(196 * Math.sqrt(p * (1 - p) / R.length)).toFixed(0)}) | уцелело ${m('free').toFixed(1)} [${R.map((r) => r.free).sort((a, b) => a - b).join(' ')}] | неукушенных каждые 30 с: ${Array.from({ length: L }, (_, i) => (R.reduce((a, r) => a + (r.left[i] ?? 0), 0) / R.length).toFixed(0)).join(' ')} | всех заразили на ${R.filter((r) => r.all < 900).map((r) => r.all.toFixed(0)).sort().join(' ') || '-'} с | замёрзло ${m('froze').toFixed(1)}, мёрзли ${m('cold').toFixed(0)}, лампы ${m('lit').toFixed(1)}, соль ${m('stun').toFixed(1)}, замечено до превращения ${m('spot').toFixed(1)} | такт ${m('ms').toFixed(2)} мс, 99% ${m('p99').toFixed(1)}, худший ${Math.max(...R.map((r) => r.worst)).toFixed(0)} | за картой ${m('bad').toFixed(1)}`); }
}
