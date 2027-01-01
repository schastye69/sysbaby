// Прогон матчей ботов без графики, параллельно.
// node test/balance.mjs [матчей] [режимы: kill или dawn] [кто чудовище: bot,pilot] [сложности]
// карта - больница; WHERE=small вернёт старую оранжерею, на которой считались ночи до неё
// pilot - бот по правилам живого игрока: с его скоростью, реакцией и помощью прицела
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createMatch, step, prey } from '../js/sim.js';
import { MODES, LOCK, DIFF } from '../js/config.js';
if (process.env.LOCK) Object.assign(LOCK, JSON.parse(process.env.LOCK));
if (process.env.DIFF) for (const k in DIFF) Object.assign(DIFF[k], JSON.parse(process.env.DIFF));
if (process.env.KILL) Object.assign(MODES.kill, JSON.parse(process.env.KILL));   // примерить другие числа, не меняя игру

function play(mode, side, difficulty, seed) {
  const S = createMatch({ seed, bots: true, mode, difficulty, bite: mode !== 'dawn', pilot: side === 'pilot' ? 'monster' : null, ...(process.env.WHERE === 'small' ? {} : { where: process.env.WHERE || 'clean', body: 'child', ...(mode === 'kill' && !process.env.APART ? { lot: true, host: 1 + seed % 8 } : {}) }) }), a = { lit: 0, bad: 0, wound: 0, healed: 0, first: 0, spot: 0, hit: 0, know: 0, near: 0, turn: 0, lock: 0, cost: 0 }, md = {}; let sp = 0, lk = null;
  while (!S.over && S.t < 480) {
    step(S); const q = S.mon.stun > 0 ? 'stun' : S.mon.eat > 0 ? 'eat' : S.mon.brain.mode; md[q] = (md[q] || 0) + 1 / 60;
    for (const e of S.events) { if (e.t === 'lockdown') { a.lock++; lk = { t: S.t, z: e.z, n: S.g.filter(prey).length }; } if (e.t === 'unlock' && lk) { a.cost += lk.n - S.g.filter(prey).length; } if (e.t === 'lit') a.lit++; if (e.t === 'wound') { a.wound++; a.hit ||= S.t - a.turn; } if (e.t === 'spot' && !a.turn) { a.know++; sp ||= S.t; } if (e.t === 'turned' && !a.turn) { a.turn = S.t; a.spot = sp ? 1 : 0; a.near = S.g.filter((g) => prey(g) && Math.hypot(g.x - e.x, g.z - e.z) < 14).length; } if (e.t === 'healed') a.healed++; if (e.t === 'out' && !a.first) a.first = S.t; }
    S.events.length = 0;
    for (const g of S.g) if (!(g.x > 3 && g.x < 100 && g.z > 3 && g.z < 77 && g.y > -0.5 && g.y < 6)) a.bad++;
    if (!(S.mon.x > 3 && S.mon.x < 100 && S.mon.z > 3 && S.mon.z < 77)) a.bad++;
  }
  const sum = (k) => S.g.reduce((n, g) => n + g.stat[k], 0), alive = S.g.filter(prey).length;
  return { win: S.over?.who === 'gardeners' ? 1 : 0, unfinished: S.over ? 0 : 1, t: S.t, alive, one: alive === 1 ? 1 : 0, me: S.g[0].state !== 'out' ? 1 : 0, catches: S.mon.stat.catches, smash: S.mon.stat.smashes, saves: sum('saves'), stuns: sum('stuns'), rolls: sum('rolls'), ...a, ...Object.fromEntries(Object.entries(md).map(([k, v]) => ['t_' + k, v])) };
}

if (process.argv[2] === 'worker') {
  process.on('message', (j) => { if (!j) process.exit(0); process.send({ k: j.slice(0, 3).join(' '), r: play(...j) }); });
  process.send({});
} else {
  const n = +process.argv[2] || 16, modes = (process.argv[3] || 'kill').split(','), sides = (process.argv[4] || 'bot,pilot').split(','), diffs = (process.argv[5] || 'easy,normal,hard').split(','), jobs = [], out = {};
  for (const m of modes) for (const w of sides) for (const d of diffs) out[[m, w, d].join(' ')] = [];
  for (let s = 0; s < n; s++) for (const k in out) jobs.push([...k.split(' '), 1000 + s * 7]);
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, () => new Promise((done) => {
    const w = fork(fileURLToPath(import.meta.url), ['worker']);
    w.on('message', (m) => { if (m.r) out[m.k].push(m.r); w.send(jobs.shift() ?? null); });
    w.on('exit', done);
  })));
  for (const d in out) {
    const a = {}; for (const r of out[d]) for (const k in r) a[k] = (a[k] || 0) + r[k] / out[d].length;
    for (const k in a) a[k] = +a[k].toFixed(k === 't' || k === 'first' ? 0 : 2);
    console.log(d.padEnd(18), `люди выигрывают ${(a.win * 100).toFixed(0)}% из ${out[d].length}`, JSON.stringify(a));
  }
}
