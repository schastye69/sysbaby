// Подбор DIFF.goal под заданную долю побед людей: node test/tune.mjs [матчей на замер] [рабочих] > отчёт
// Цели: [спокойная, обычная, морозная] для бота-чудовища и для игрока-чудовища
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createMatch, step } from '../js/sim.js';
import { DIFF } from '../js/config.js';
const AIM = { bot: [0.7, 0.5, 0.32], pilot: [0.35, 0.5, 0.65] }, D = ['easy', 'normal', 'hard'];
if (process.argv[2] === 'worker') {
  process.on('message', (j) => { if (!j) process.exit(0); const [k, mode, side, d, goal, seed] = j; DIFF[d].goal[mode === 'kill' ? 1 : 0][side === 'pilot' ? 1 : 0] = goal; const S = createMatch({ seed, bots: true, mode, difficulty: d, bite: mode !== 'dawn', pilot: side === 'pilot' ? 'monster' : null }); while (!S.over && S.t < 480) { step(S); S.events.length = 0; } process.send({ k, win: S.over?.who === 'gardeners' ? 1 : 0 }); });
  process.send({});
} else {
  const n = +process.argv[2] || 40, W = +process.argv[3] || 3, only = process.argv[4], runs = [], wait = [], jobs = [];
  for (let w = 0; w < W; w++) { const c = fork(fileURLToPath(import.meta.url), ['worker']); c.on('message', (m) => { if (m.k !== undefined) { const r = runs[m.k]; r.w += m.win; if (++r.n === n) r.done(r.w / n); } jobs.length ? c.send(jobs.shift()) : wait.push(c); }); runs.c = [...(runs.c || []), c]; }
  const measure = (mode, side, d, goal, base) => new Promise((done) => { const k = runs.push({ w: 0, n: 0, done }) - 1; for (let i = 0; i < n; i++) { const j = [k, mode, side, d, goal, base + i * 7]; wait.length ? wait.pop().send(j) : jobs.push(j); } });
  await Promise.all(['dawn', 'kill'].filter((m) => !only || m === only).flatMap((mode) => ['bot', 'pilot'].flatMap((side) => D.map(async (d, i) => {
    const aim = AIM[side][i]; let g = DIFF[d].goal[mode === 'kill' ? 1 : 0][side === 'pilot' ? 1 : 0], h = 0.3; const log = [];
    for (let it = 0; it < 6; it++) { const w = await measure(mode, side, d, g, 5000 + it * 997); log.push([+g.toFixed(3), +w.toFixed(2)]); g = Math.max(0.3, Math.min(2.2, g + (w - aim) * h * 3)); h *= 0.75; }
    console.log(mode, side, d, 'цель', aim, JSON.stringify(log), '->', g.toFixed(3));
  }))));
  for (const c of runs.c) c.kill();
}
