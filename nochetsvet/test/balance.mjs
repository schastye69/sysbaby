// Прогон матчей ботов без графики, параллельно: node test/balance.mjs [матчей на сложность]
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createMatch, step } from '../js/sim.js';

function play(difficulty, seed) {
  const S = createMatch({ seed, bots: true, difficulty }), a = { lit: 0, bad: 0 };
  while (!S.over && S.t < 400) {
    step(S);
    for (const e of S.events) if (e.t === 'lit') a.lit++;
    S.events.length = 0;
    for (const g of S.g) if (!(g.x > 3 && g.x < 100 && g.z > 3 && g.z < 77 && g.y > -0.5 && g.y < 6)) a.bad++;
    if (!(S.mon.x > 3 && S.mon.x < 100 && S.mon.z > 3 && S.mon.z < 77)) a.bad++;
  }
  const sum = (k) => S.g.reduce((n, g) => n + g.stat[k], 0);
  return { win: S.over?.who === 'gardeners' ? 1 : 0, unfinished: S.over ? 0 : 1, t: S.t, free: S.over?.free || 0, catches: S.mon.stat.catches, smash: S.mon.stat.smashes, lit: a.lit, saves: sum('saves'), stuns: sum('stuns'), rolls: sum('rolls'), bad: a.bad };
}

if (process.argv[2] === 'worker') {
  process.on('message', (j) => { if (!j) process.exit(0); process.send({ d: j[0], r: play(...j) }); });
  process.send({});
} else {
  const n = +process.argv[2] || 24, jobs = [], out = { easy: [], normal: [], hard: [] };
  for (let s = 0; s < n; s++) for (const d in out) jobs.push([d, 1000 + s * 7]);
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, () => new Promise((done) => {
    const w = fork(fileURLToPath(import.meta.url), ['worker']);
    w.on('message', (m) => { if (m.r) out[m.d].push(m.r); w.send(jobs.shift() ?? null); });
    w.on('exit', done);
  })));
  for (const d in out) {
    const a = {}; for (const r of out[d]) for (const k in r) a[k] = (a[k] || 0) + r[k] / out[d].length;
    for (const k in a) a[k] = +a[k].toFixed(2);
    console.log(d.padEnd(7), `садовники выигрывают ${(a.win * 100).toFixed(0)}% из ${out[d].length}`, JSON.stringify(a));
  }
}
