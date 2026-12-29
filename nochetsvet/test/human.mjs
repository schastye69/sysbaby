// Живой игрок за чудовище: видит с опозданием, целится пальцем с ошибкой, жмёт кнопку раньше времени, ввод приходит по кадрам.
// Чудовищем управляет не бот, а тот же ввод, что идёт с экрана, поэтому проверяется ровно то, во что играет человек.
import { canSee, heard, prey } from '../js/sim.js';
const hyp = Math.hypot, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), cl = (v, a, b) => Math.max(a, Math.min(b, v));
// lag - отставание глаз и пальца, с; err - ошибка прицела, рад; turn - скорость поворота, рад/с; range - откуда начинает жать, м; tap - пауза между нажатиями; nav - как часто ищет дорогу
export const HANDS = {
  впервые: { lag: 0.5, err: 0.3, turn: 2.3, range: 7.5, tap: 0.55, nav: 1.4, fov: 0.65, far: 14 },
  новичок: { lag: 0.34, err: 0.17, turn: 3.2, range: 6.5, tap: 0.42, nav: 0.9, fov: 0.75, far: 17 },
  средний: { lag: 0.25, err: 0.1, turn: 4.6, range: 5.6, tap: 0.32, nav: 0.5, fov: 0.85, far: 21 },
  ловкий: { lag: 0.18, err: 0.055, turn: 7, range: 5, tap: 0.25, nav: 0.3, fov: 0.95, far: 25 },
};
export function human(S, who = 'средний', fps = 30, rnd = Math.random, pull = null) {
  const H = HANDS[who], m = S.mon, h = { yaw: m.yaw, t: 0, next: 0, press: 0, id: -1, seen: {}, hist: [], path: null, pi: 0, at: -9, goal: null, last: null, lastT: -9, noise: 0, spin: 0, smell: null, lx: 0, lz: 0, lt: 0, side: 0 };
  const go = (x, z) => { const p = h.path; if (!p || S.t - h.at > H.nav) { h.path = S.nav.path(S.nav.big, m.x, m.z, cl(x, 3, S.map.W - 4), cl(z, 3, S.map.H - 4)); h.pi = 0; h.at = S.t; } const q = h.path; if (!q) return [x, z]; while (h.pi < q.length - 1 && hyp(q[h.pi].x - m.x, q[h.pi].z - m.z) < 1.1) h.pi++; let t = h.pi; for (let k = Math.min(q.length - 1, h.pi + 6); k > h.pi; k--) if (S.nav.straight(S.nav.big, m, q[k])) { t = k; break; } return q[t] ? [q[t].x, q[t].z] : [x, z]; };
  // зовётся перед каждым тактом; ввод меняется только на границе кадра. aim - как в игре: помощь прицела поверх взгляда
  return function (aim) {
    const I = m.in; h.t += 1 / 60; I.lunge = false; I.sense = false;
    if (h.t >= h.next) {
      h.next += 1 / fps; const dt = 1 / fps;
      h.hist.push({ t: S.t, g: S.g.map((g) => ({ x: g.x, z: g.z, ok: prey(g), hurt: g.hurt, see: prey(g) && canSee(S, g), mark: prey(g) && ((m.sense > 0 && heard(S, g)) || m.scent === g.id) })) });
      while (h.hist.length > 1 && h.hist[1].t <= S.t - H.lag) h.hist.shift(); const E = h.hist[0].g;
      let best = -1, bs = 1e9; E.forEach((g, i) => { if (!g.ok) return; const dx = g.x - m.x, dz = g.z - m.z, d = hyp(dx, dz), a = Math.abs(wrap(Math.atan2(dx, dz) - h.yaw)); if (g.see && a < H.fov && d < H.far) { const s = d * (1 + a * 0.6) - (i === h.id ? 5 : 0) - (g.hurt ? 5 : 0); if (s < bs) { bs = s; best = i; } } if (g.mark) { if (!h.smell || S.t - h.smell.t > 1.5 || d < hyp(h.smell.x - m.x, h.smell.z - m.z)) h.smell = { x: g.x, z: g.z, t: S.t }; } });
      let tx, tz, d = 99;
      if (best >= 0) { h.id = best; const g = E[best]; h.last = { x: g.x, z: g.z }; h.lastT = S.t; d = hyp(g.x - m.x, g.z - m.z); [tx, tz] = S.nav.straight(S.nav.big, m, g) ? [g.x, g.z] : go(g.x, g.z); }
      else {
        if (h.last && (S.t - h.lastT > 5 || hyp(h.last.x - m.x, h.last.z - m.z) < 2)) { h.last = null; h.spin = 1.3; } if (h.smell && (S.t - h.smell.t > 6 || hyp(h.smell.x - m.x, h.smell.z - m.z) < 2)) h.smell = null;
        // свежая кровь на полу ведёт к раненому
        let q = h.last || h.smell; if (S.blood) { let b = null; for (const o of S.blood) if (S.t - o.t < 30 && hyp(o.x - m.x, o.z - m.z) < 11 && S.g[o.id].hurt && S.g[o.id].state === 'free' && (!b || o.t > b.t)) b = o; if (b && !h.last) q = b; }
        if (q) [tx, tz] = go(q.x, q.z);
        else { if (!h.goal || hyp(h.goal.x - m.x, h.goal.z - m.z) < 3 || S.t - h.goal.t > 12) { const c = S.nav.spots[(rnd() * S.nav.spots.length) | 0]; h.goal = { x: c.x, z: c.z, t: S.t }; h.path = null; } [tx, tz] = go(h.goal.x, h.goal.z); }
        I.sense = m.senseCd <= 0;
      }
      h.noise += (-h.noise * 3 + (rnd() - 0.5) * 2 * H.err * 14) * dt; if (h.spin > 0) h.spin -= dt;
      const want = Math.atan2(tx - m.x, tz - m.z) + h.noise + (h.spin > 0 && best < 0 ? Math.sin(h.spin * 5) * 1.4 : 0), e = wrap(want - h.yaw); h.yaw += cl(e * Math.min(1, dt * 9), -H.turn * dt, H.turn * dt); h.seen.e = e; if (pull) h.yaw = pull(S, h.yaw, dt);
      if (S.t - h.lt > 0.8) { if (hyp(m.x - h.lx, m.z - h.lz) < 0.5 && m.sleep <= 0 && m.stun <= 0) { h.side = rnd() < 0.5 ? 0.9 : -0.9; h.sideT = S.t + 0.5; h.path = null; } h.lx = m.x; h.lz = m.z; h.lt = S.t; }
      const sx = S.t < (h.sideT || 0) ? h.side : 0, sy = Math.abs(e) > 1.7 ? 0.3 : 1, s = Math.sin(h.yaw), c = Math.cos(h.yaw); I.mx = s * sy - c * sx; I.mz = c * sy + s * sx;
      if (best >= 0 && d < H.range && Math.abs(e) < 0.5 && S.t > h.press) { h.press = S.t + H.tap; h.hit = true; S.presses = (S.presses || 0) + 1; }
      if (m.grab) { I.sense = false; if (m.grab.ph === 'hold') { h.bite ||= S.t + H.lag + 0.15; if (S.t > h.bite) { h.bite = S.t + 0.5; h.hit = true; } } } else h.bite = 0;   // добыча в лапах - кусает, как только увидел это на экране
      I.act = false; I.hold = best >= 0 && d < H.range && who !== 'впервые';
    }
    I.yaw = aim ? aim(S, h.yaw) : h.yaw; if (h.hit) { I.lunge = true; h.hit = false; }
  };
}
// Прогон: node test/human.mjs [матчей] [руки через запятую] [кадры] [ночи]
if (process.argv[1]?.endsWith('human.mjs')) {
  const { fork } = await import('node:child_process'), { availableParallelism } = await import('node:os'), { fileURLToPath } = await import('node:url');
  const { createMatch, step, pull } = await import('../js/sim.js'), { MODES, DIFF, MONSTER, RULES } = await import('../js/config.js'), SEED0 = +process.env.SEED0 || 2000;   // SEED0 - первое семя: подгонять и проверять надо на разных
  if (process.env.RULES) Object.assign(RULES, JSON.parse(process.env.RULES)); if (process.env.HUNGER) Object.assign(MONSTER.hand.hunger, JSON.parse(process.env.HUNGER));
  if (process.env.KILL) Object.assign(MODES.kill, JSON.parse(process.env.KILL)); if (process.env.MON) Object.assign(MONSTER, JSON.parse(process.env.MON)); if (process.env.GOAL) { const g = JSON.parse(process.env.GOAL); for (const k in g) DIFF[k].goal[1][1] = g[k]; } if (process.env.PAW) { const g = JSON.parse(process.env.PAW); for (const k in g) DIFF[k].paw = g[k]; } if (process.env.CREW) { const g = JSON.parse(process.env.CREW); for (const k in g) DIFF[k].crew = g[k]; } if (process.env.NIGHT) { const g = JSON.parse(process.env.NIGHT); for (const k in g) DIFF[k].night[1] = g[k]; }
  const play = (who, fps, diff, seed) => {
    let s = seed * 7919 + 13; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, S = createMatch({ seed, mode: 'kill', difficulty: diff, bite: true, host: 0 }), a = { wound: 0, lunge: 0, stun: 0, healed: 0, bled: 0, first: 0 }; let kills = [], h = null; S.g[0].bot = true;   // до превращения за укушенного ходит бот
    while (!S.over && S.t < 480) { h?.(); step(S); for (const e of S.events) { if (e.t === 'turned') h = human(S, who, fps, rnd, pull); if (e.t === 'wound') a.wound++; if (e.t === 'lunge') a.lunge++; if (e.t === 'stun') a.stun++; if (e.t === 'healed') a.healed++; if (e.t === 'out') { kills.push(S.t); if (e.bled) a.bled++; } } S.events.length = 0; }
    const n = S.g.filter((g) => g.state === 'out' && !g.host).length; return { win: S.over?.who === 'monster' ? 1 : 0, kills: n, none: n < 1 ? 1 : 0, t: S.t, hits: S.mon.stat.catches, ...a, first: kills[0] || S.t, press: S.presses || 0, max2: kills.some((t, i) => i && t - kills[i - 1] < 9) ? 1 : 0 };
  };
  if (process.argv[2] === 'worker') { process.on('message', (j) => { if (!j) process.exit(0); process.send({ k: j.slice(0, 3).join(' '), r: play(...j) }); }); process.send({}); }
  else {
    const n = +process.argv[2] || 16, L = (i, d) => (process.argv[i] || d).split(','), out = {}, jobs = [];
    for (const d of L(5, 'normal')) for (const w of L(3, 'новичок,средний,ловкий')) for (const f of L(4, '15,60')) out[[w, f, d].join(' ')] = []; for (let s = 0; s < n; s++) for (const k in out) { const [w, f, d] = k.split(' '); jobs.push([w, +f, d, SEED0 + s * 11]); }
    await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, () => new Promise((ok) => { const w = fork(fileURLToPath(import.meta.url), ['worker']); w.on('message', (m) => { if (m.r) out[m.k].push(m.r); w.send(jobs.shift() ?? null); }); w.on('exit', ok); })));
    for (const k in out) { const a = {}; for (const r of out[k]) for (const q in r) a[q] = (a[q] || 0) + r[q] / out[k].length; console.log(k.padEnd(20), `чудовище выигрывает ${(a.win * 100).toFixed(0).padStart(3)}% из ${out[k].length} | убито ${a.kills.toFixed(1)} из 8 | без единой жертвы ${(a.none * 100).toFixed(0)}% | попаданий ${a.hits.toFixed(1)} из ${a.lunge.toFixed(1)} бросков, нажатий ${a.press.toFixed(0)} | первая смерть ${a.first.toFixed(0)} с | сериями ${(a.max2 * 100).toFixed(0)}% | вылечились ${a.healed.toFixed(1)}, истекли ${a.bled.toFixed(1)}, оглушили ${a.stun.toFixed(1)} | длина ${a.t.toFixed(0)} с`); }
  }
}
