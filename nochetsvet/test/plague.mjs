// «Заражение» без графики, параллельно: кто побеждает, когда падает каждый следующий, сколько стоит такт.
// node test/plague.mjs [матчей] [кто за первое чудовище: bot или руки из human.mjs через запятую] [сложности]
// +средний: живой игрок начинает человеком, а после укуса берёт в руки своё чудовище
// PLAGUE='{"time":150}' примеряет другие числа, не меняя игру
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createMatch, step, pull, prey } from '../js/sim.js';
import { MODES, DIFF } from '../js/config.js';
import { human } from './human.mjs';
if (process.env.PLAGUE) Object.assign(MODES.plague, JSON.parse(process.env.PLAGUE));
if (process.env.GOAL) { const g = JSON.parse(process.env.GOAL); for (const k in g) DIFF[k].goal[2] = g[k]; } if (process.env.NIGHT) { const g = JSON.parse(process.env.NIGHT); for (const k in g) DIFF[k].night[2] = g[k]; }

function play(side, difficulty, seed) {
  let s = seed * 7919 + 13; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, late = side[0] === '+', hand = side !== 'bot' && !late, S = createMatch({ seed, mode: 'plague', difficulty, bite: true, ...(hand ? { host: 0 } : late ? { host: 1 + seed % 8 } : { bots: true }) }); if (late || hand) S.g[0].bot = true; let h = null, at = [], a = { lit: 0, stun: 0, bad: 0, lunge: 0, my: 0, spot: 0, turn: 0 }; let ms = 0, worst = 0;
  while (!S.over && S.t < 480) {
    h?.(); const t0 = performance.now(); step(S); const d = performance.now() - t0; ms += d; if (S.t > 3) worst = Math.max(worst, d);
    for (const e of S.events) { if (e.t === 'caught') at.push(S.t); if (e.t === 'turned' && !a.turn) a.turn = S.t; if (e.t === 'spot' && !a.turn) a.spot = 1; if ((late || hand) && e.t === 'turned' && S.human >= 100 && !h) { h = human(S, late ? side.slice(1) : side, 30, rnd, pull); a.my = S.t; } if (e.t === 'lit') a.lit++; if (e.t === 'stun') a.stun++; if (e.t === 'lunge') a.lunge++; } S.events.length = 0;
    for (const o of [...S.g.filter((g) => g.state !== 'out'), ...S.mons]) if (!(o.x > 3 && o.x < 100 && o.z > 3 && o.z < 77 && o.y > -0.5 && o.y < 6)) a.bad++;
  }
  const z = (i) => at[i] ?? 999;
  if (h && late) { a.own = S.mon.stat.catches; a.life = S.t - a.my; } a.safe = late && !h ? 1 : 0;
  return { win: S.over?.who === 'gardeners' ? 1 : 0, t: S.t, free: S.g.filter(prey).length, bites: at.length, first: at.filter((_, i) => i < 9).length ? at[0] : S.t, mine: S.mons[0].stat.catches, last: at.length >= 7 ? 1 : 0, none: at.length ? 0 : 1, t1: z(0), t4: z(3), t7: z(6), ...a, ms: ms / (S.t * 60), worst };
}
if (process.argv[2] === 'worker') { process.on('message', (j) => { if (!j) process.exit(0); process.send({ k: j.slice(0, 2).join(' '), r: play(...j) }); }); process.send({}); }
else {
  const n = +process.argv[2] || 24, sides = (process.argv[3] || 'bot').split(','), diffs = (process.argv[4] || 'easy,normal,hard').split(','), jobs = [], out = {};
  for (let i = 0; i < n; i++) for (const w of sides) for (const d of diffs) { jobs.push([w, d, 5000 + i * 13]); out[`${w} ${d}`] = []; }
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, () => new Promise((ok) => { const w = fork(fileURLToPath(import.meta.url), ['worker']); w.on('message', (m) => { if (m.r) out[m.k].push(m.r); w.send(jobs.shift() ?? null); }); w.on('exit', ok); })));
  const med = (L) => L.sort((a, b) => a - b)[L.length >> 1];
  for (const k in out) { const R = out[k], m = (q) => R.reduce((a, r) => a + r[q], 0) / R.length, T = (q) => { const v = med(R.map((r) => r[q])); return v > 900 ? 'нет' : v.toFixed(0) + ' с'; };
    console.log(k.padEnd(16), `люди побеждают ${(m('win') * 100).toFixed(0).padStart(3)}% из ${R.length} (±${(196 * Math.sqrt(m('win') * (1 - m('win')) / R.length)).toFixed(0)}) | уцелело ${m('free').toFixed(1)} | укусов ${m('bites').toFixed(1)}, из них первым ${m('mine').toFixed(1)} | встал на ${m('turn').toFixed(0)} с, до того замечен в ${(m('spot') * 100).toFixed(0)}% | медиана 1-го ${T('t1')}, 4-го ${T('t4')}, 7-го ${T('t7')} | дошло до последнего ${(m('last') * 100).toFixed(0)}% | без укусов ${(m('none') * 100).toFixed(0)}% | длина ${m('t').toFixed(0)} с | ламп ${m('lit').toFixed(1)}, соль ${m('stun').toFixed(1)}, бросков ${m('lunge').toFixed(0)} ${k[0] === '+' ? `| человек дожил ${(m('safe') * 100).toFixed(0)}%, иначе укушен в среднем на ${(R.reduce((a, r) => a + r.my, 0) / Math.max(1, R.filter((r) => r.my).length)).toFixed(0)} с и сам кусает ${(R.reduce((a, r) => a + (r.own || 0), 0) / Math.max(1, R.reduce((a, r) => a + (r.life || 0), 0)) * 60).toFixed(1)} в минуту` : ''} | вне карты ${m('bad')} | такт ${m('ms').toFixed(2)} мс, худший ${Math.max(...R.map((r) => r.worst)).toFixed(0)} мс`); }
}
