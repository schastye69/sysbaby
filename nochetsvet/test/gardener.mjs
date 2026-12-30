// Живой игрок за человека: видит с опозданием и только перед собой, на слух знает место чудовища примерно, целится пальцем, поворачивается не мгновенно,
// решает сам: искать фонарик и соль, красться, бежать, кувыркаться, прятаться и не дышать, лечиться у лампы, рваться из лап. Ввод тот же, что идёт с экрана.
// Заодно меряет напряжение ночи: сколько времени чудовище рядом, сколько пустых отрезков, сколько раз игрок был на волоске и когда решился исход.
import { prey, kept, headY, frostAt } from '../js/sim.js';
import { covers, edge, offer } from '../js/cover.js';
import { button } from '../js/gate.js'; import { canRoll } from '../js/hurl.js';
import { seek } from '../js/items.js'; import { GRIPS } from '../js/grip.js';
import { MONSTER as K, GARDENER as G } from '../js/config.js';
const hyp = Math.hypot, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), cl = (v, a, b) => Math.max(a, Math.min(b, v));
// lag - отставание глаз и пальца, с; fov - полуугол зрения, рад; far - откуда замечает глазами, ear - откуда слышит и понимает, где оно, м; err - ошибка направления на слух и броска, рад;
// turn - поворот взгляда, рад/с; dodge - от какой доли бросков уходит кувырком; hide - прячется ли; hush - умеет ли не дышать вовремя; tug - рвётся в размахе, а не подряд; fend - отталкивает пасть;
// heal - идёт ли лечиться; salt - пускает ли в ход соль; calm - бережёт ли силы и тишину; nav - как часто ищет дорогу, с; freeze - ступор при виде чудовища, с; dark - гасит ли фонарик, когда оно рядом
export const HANDS = {
  впервые: { lag: 0.55, fov: 0.6, far: 13, ear: 7, err: 0.5, turn: 2.2, dodge: 0.1, hide: 0.15, hush: 0.2, tug: 0.25, fend: 0.2, heal: 0.4, salt: 0.2, calm: 0.2, nav: 1.3, freeze: 0.7, dark: 0.1 },
  новичок: { lag: 0.38, fov: 0.75, far: 17, ear: 10, err: 0.3, turn: 3.2, dodge: 0.3, hide: 0.45, hush: 0.5, tug: 0.5, fend: 0.5, heal: 0.75, salt: 0.5, calm: 0.5, nav: 0.9, freeze: 0.35, dark: 0.4 },
  средний: { lag: 0.27, fov: 0.9, far: 22, ear: 13, err: 0.18, turn: 4.6, dodge: 0.5, hide: 0.7, hush: 0.8, tug: 0.75, fend: 0.75, heal: 0.95, salt: 0.75, calm: 0.8, nav: 0.5, freeze: 0.15, dark: 0.75 },
  ловкий: { lag: 0.19, fov: 1.0, far: 26, ear: 16, err: 0.1, turn: 7, dodge: 0.72, hide: 0.9, hush: 0.95, tug: 0.95, fend: 0.9, heal: 1, salt: 0.95, calm: 0.95, nav: 0.3, freeze: 0.05, dark: 0.95 },
};
// как часто человек успевает хлопнуть по кнопке шторы, когда чудовище за спиной
const SHUT = { впервые: 0.2, новичок: 0.45, средний: 0.7, ловкий: 0.92 };
export function gardener(S, who = 'средний', fps = 30, rnd = Math.random) {
  const H = HANDS[who], g = S.g[0], I = g.in, N = S.nav, M = S.map, C = covers(M, N), W = M.W, Hh = M.H;
  const h = { yaw: g.yaw, pitch: -0.04, t: 0, next: 0, hist: [], path: null, pi: 0, at: -9, goal: null, k: null, mode: 'roam', lx: g.x, lz: g.z, lt: 0, side: 0, sideT: 0, jumpT: 0, froze: 0, saw: false, calm: rnd() < H.calm, hides: rnd() < H.hide, sneaky: rnd() < H.calm, wait: 0, stay: 0, hideC: null, hideGo: 0, hideIn: 0, hideOk: true, dodged: false, rollAt: 0, rollDir: 0, saltAt: -9, want: null, wantT: 0, fire: {}, tap: 0, swing: 0, mash: 0, air: rnd() < H.hush, moved: 0 };
  const danger = () => { const k = h.k; return k ? (x, z) => { const d = hyp(x - k.x, z - k.z); return d < 11 ? (11 - d) * 0.9 : 0; } : null; };
  const cellGate = (x, z) => M.gate?.[(z | 0) * W + (x | 0)], doorway = (f) => (x, z) => (f ? f(x, z) : 0) + (cellGate(x, z)?.barred ? (h.k && S.t - h.k.t < 3 ? 60 : 12) : 0);
  // шторы: уронить за собой, поднять перед собой
  function shutters() {
    const b = button(S, g); if (!b || g.roll > 0 || h.tap > 0) return; const d = b.d, X = d.ax === 'x', side = (o) => Math.sign(X ? o.z - d.z : o.x - d.x), k = h.k;
    if (d.st === 'down') { if (h.path && S.t > (h.gateT || 0)) for (let i = h.pi; i < Math.min(h.path.length, h.pi + 5); i++) if (cellGate(h.path[i].x, h.path[i].z) === d) { h.tap = 2; h.gateT = S.t + 1; break; } return; }
    if (!k || S.t - k.t > 1.5 || side(k) === side(g)) return; const md = hyp(k.x - d.x, k.z - d.z), v = hyp(k.vx, k.vz), to = ((d.x - k.x) * k.vx + (d.z - k.z) * k.vz) / (md * v || 1); if (Math.abs(X ? g.z - d.z : g.x - d.x) < 0.5 || md > 15 || to < 0.4 || h.gated === d.id + '|' + d.uses) return;
    h.gated = d.id + '|' + d.uses; if (rnd() < SHUT[who]) h.tap = 2;
  }
  const go = (x, z) => { if (!h.path || S.t - h.at > H.nav || !h.goalAt || hyp(h.goalAt.x - x, h.goalAt.z - z) > 2) { h.path = N.path(N.small, g.x, g.z, cl(x, 2, W - 3), cl(z, 2, Hh - 3), S.doors.length ? doorway(danger()) : danger(), !!S.doors.length); h.pi = 0; h.at = S.t; h.goalAt = { x, z }; } const q = h.path; if (!q) return [x, z]; while (h.pi < q.length - 1 && hyp(q[h.pi].x - g.x, q[h.pi].z - g.z) < 0.7) h.pi++; let t = h.pi; if (g.ground) for (let k = Math.min(q.length - 1, h.pi + 6); k > h.pi; k--) if (Math.abs(q[k].y - g.y) < 0.1 && N.straight(N.small, g, q[k])) { t = k; break; } return q[t] ? [q[t].x, q[t].z] : [x, z]; };
  // куда бежать: умелый выбирает место, куда чудовище придёт позже него, неумелый бежит прямо от него
  const FA = new Float32Array(W * Hh), FB = new Float32Array(W * Hh), fleeTo = () => { const k = h.k; if (!k) return null; if (h.calm) { const far = S.big ? 48 : 999, own = N.field(N.small, g.x, g.z, FA, null, far), his = N.field(N.big, k.x, k.z, FB, null, far); let b = null, bs = -1e9; for (const s of N.spots) { const a = own[s.i], q = his[s.i] >= 999 ? 60 : his[s.i]; if (a > 46 || a < 4) continue; let v = Math.min(q, 45) - a * 0.62 + rnd() * 5; if (q < a * 1.05) v -= 30; if (S.big ? !N.big.ok[s.i] : his[s.i] >= 999) v += 10; if (S.big) v -= Math.max(0, M.depth(s.x, s.z) - frostAt(S, S.t + 20) + 6) * 3; if (v > bs) { bs = v; b = s; } } if (b) return b; } if (!h.calm) { const a = Math.atan2(g.x - k.x, g.z - k.z) + (rnd() - 0.5) * 0.9, i = N.nearest(N.small, cl(g.x + Math.sin(a) * 16, 3, W - 4), cl(g.z + Math.cos(a) * 16, 3, Hh - 4)); return i < 0 ? null : { x: (i % W) + 0.5, z: ((i / W) | 0) + 0.5 }; } let b = null, bs = -1e9; for (let i = (rnd() * 3) | 0; i < N.spots.length; i += 3) { const s = N.spots[i], d = hyp(s.x - g.x, s.z - g.z); if (d < 9 || d > 40) continue; const dm = hyp(s.x - k.x, s.z - k.z), toward = ((s.x - g.x) * (k.x - g.x) + (s.z - g.z) * (k.z - g.z)) / (d * (hyp(k.x - g.x, k.z - g.z) || 1)); let v = Math.min(dm, 40) - d * 0.5 - (toward > 0.3 ? 30 : 0) + rnd() * 6; if (S.big) v -= Math.max(0, M.depth(s.x, s.z) - frostAt(S, S.t + 20) + 6) * 3; if (v > bs) { bs = v; b = s; } } return b; };
  const roamTo = () => { const k = h.k; let b = null, bs = -1e9; for (let n = 0; n < 24; n++) { const s = N.spots[(rnd() * N.spots.length) | 0], d = hyp(s.x - g.x, s.z - g.z); if (d < 6 || d > (S.big ? 34 : 45)) continue; let v = rnd() * 20 - d * 0.3 + (k ? Math.min(30, hyp(s.x - k.x, s.z - k.z)) * (h.calm ? 1.2 : 0.3) : 0); if (S.big) v -= Math.max(0, M.depth(s.x, s.z) - frostAt(S, S.t + 30) + 8) * 4; if (v > bs) { bs = v; b = s; } } return b; };
  const thing = () => { if (h.k && S.t - h.k.t < 4 && h.k.d < 16) return null; let b = null, bs = 1e9; const need = (k) => (k === 'torch' ? !g.torch : !g.hold), see = (o, k, r) => { if (!need(k)) return; const d = hyp(o.x - g.x, o.z - g.z); if (d > r || Math.abs((o.y || 0) - g.y) > 1.3) return; if (d > 3 && !M.los(g.x, g.y + 1.6, g.z, o.x, (o.y || 0) + 0.3, o.z)) return; const v = d - (k === 'torch' ? 8 : k === 'salt' ? 3 : 0); if (v < bs) { bs = v; b = { o, k }; } }; for (const o of S.items) if (o.held < 0 && o.rest && !o.gone && o.k !== 'pot') see(o, o.k, o.k === 'torch' && o.on ? 26 : g.torch?.on ? 11 : 6); for (const j of S.jars) if (j.on) see(j, 'salt', g.torch?.on ? 11 : 6); return b; };
  const cover = () => { const k = h.k; let b = null, bs = 1e9; for (const c of C) { if (Math.abs(c.x - g.x) > 12 || Math.abs(c.z - g.z) > 12) continue; for (const a of c.at) { const d = hyp(a.x - g.x, a.z - g.z); if (d > 9) continue; const dm = k ? hyp(a.x - k.x, a.z - k.z) : 30; if (dm < d + 3) continue; const v = d - Math.min(dm, 20) * 0.3; if (v < bs) { bs = v; b = { c, a }; } } } return b; };
  const stick = (yaw, s = 1) => { I.mx = Math.sin(yaw) * s; I.mz = Math.cos(yaw) * s; };

  function held(dt) {   // в лапах: раскачаться и рвануться, пока кнопка горит; у пасти - оттолкнуть
    const q = g.grip, u = Math.sin(q.yaw), w = Math.cos(q.yaw); I.sprint = I.sneak = I.act = false; h.path = null; h.mode = 'roam'; h.hideC = null;
    if (q.ph === 'pull') { I.mx = I.mz = 0; if (q.tug <= 0 && q.cling < 2 && g.stamina > 12 && S.t > h.mash) { h.mash = S.t + H.lag + 0.1 + rnd() * 0.2; if (rnd() < 0.4 + 0.6 * H.tug) h.fire.jump = true; } }
    else {
      // стик качает тело: умелый попадает в такт, неумелый дёргает как придётся
      h.swing += dt * (rnd() < H.tug ? 1 : 0.55); const good = rnd() < 0.3 + 0.7 * H.tug, wx = GRIPS[q.k].weak === 'x', x = good ? (wx ? -Math.sign(q.vr || 1) : 0) : Math.sin(h.swing * 5.3), y = good ? (wx ? 0 : Math.sign(q.vp || 1)) : Math.cos(h.swing * 3.1);   // хват слаб в одну сторону, туда и раскачивают: сторону называет подсказка на экране
      I.mx = u * y - w * x; I.mz = w * y + u * x;
      const hot = q.tug <= 0 && g.stamina > 9 && (q.ph === 'bite' ? q.bite > 0.42 && g.arms && q.fend < 2 : q.ph !== 'seize' && q.ph !== 'shake' && q.amp > 0.5);
      if (hot && S.t > h.mash) { h.mash = S.t + H.lag + 0.08; if (rnd() < (q.ph === 'bite' ? H.fend : H.tug)) h.fire.jump = true; } else if (!hot && q.tug <= 0 && g.stamina > 9 && S.t > h.mash && rnd() < dt * 2.2 * (1 - H.tug)) { h.mash = S.t + 0.35; h.fire.jump = true; }   // жмёт наугад
      if (g.arms && g.hold?.k === 'salt' && q.ph !== 'seize' && rnd() < dt * 3 * H.salt) h.fire.throw = true;
    }
  }
  function hidden(dt, E, near) {   // в укрытии: не дышать, когда оно рядом; вылезти, когда ушло или когда уже лезет рука
    const q = g.hid; I.mx = I.mz = 0; I.sprint = false; I.act = false; h.path = null; if (q.ph !== 'on') { I.sneak = false; return; } h.hideIn += dt;
    const d = near ? near.d : 99, want = h.air ? d < 7 : h.hideIn < 12; I.sneak = want && q.gasp <= 0 && q.air > 0.04;
    const sure = near && d < 3.2 && near.stoop > 0.4, gone = d > 17 || !near, long = h.hideIn > (h.calm ? (S.kill.still || 14) - 3 : 40);
    if (gone) h.stay += dt; else h.stay = 0;
    if ((sure && rnd() < dt * 6 * H.dodge) || (h.stay > 2.5 + rnd() * 2) || (long && d > 12)) { if (sure) h.fire.jump = true; else h.tap = 2; h.hideC = null; h.hideOk = false; h.wantT = S.t + 6; h.goal = null; }
  }

  // зовётся перед каждым тактом; ввод меняется только на границе кадра
  return function () {
    h.t += 1 / 60; I.jump = I.roll = I.throw = I.light = false; I.put = 0;
    if (g.state !== 'free' && g.state !== 'held') { I.mx = I.mz = 0; I.act = I.sprint = I.sneak = false; return; }
    if (h.t >= h.next) {
      h.next += 1 / fps; const dt = 1 / fps; I.act = false;
      // --- что видно и слышно; решения принимаются по картинке lag секунд назад
      const mons = []; for (const m of S.mons) { if (m.hid) continue; const d = hyp(m.x - g.x, m.z - g.z), a = Math.abs(wrap(Math.atan2(m.x - g.x, m.z - g.z) - h.yaw)), up = m.sleep <= 0, sp = hyp(m.vx, m.vz); const see = d < H.far * (g.hid ? 0.6 : 1) && a < H.fov && M.los(g.x, headY(g) + 0.1, g.z, m.x, m.y + 2.3, m.z, S.valves), hear = up && d < H.ear * (m.chasing ? 1.5 : sp > 1 ? 1 : 0.5) * (h.busy ? 0.7 : 1); if (see || hear || d < 3) mons.push({ x: m.x, z: m.z, vx: m.vx, vz: m.vz, d, see, me: m.chasing && (m.bot ? m.brain.target === g.id : (g.x - m.x) * m.vx + (g.z - m.z) * m.vz > 0), wind: (m.reach > 0 && d < 5) || ((m.wind > 0 || m.lunge > 0) && d < 9 && ((g.x - m.x) * m.lx + (g.z - m.z) * m.lz) / (d || 1) > 0.7), lx: m.reach > 0 ? Math.sin(m.yaw) : m.lx, lz: m.reach > 0 ? Math.cos(m.yaw) : m.lz, stoop: m.stoop || 0, stun: m.stun > 0, grab: !!m.grab }); }
      for (const o of S.g) if (o.state === 'turn' && o !== g) { const d = hyp(o.x - g.x, o.z - g.z), a = Math.abs(wrap(Math.atan2(o.x - g.x, o.z - g.z) - h.yaw)); if (d < 15 && (a < H.fov || d < 6)) mons.push({ x: o.x, z: o.z, vx: 0, vz: 0, d, see: true, me: d < 10, body: true, lx: 0, lz: 1, stoop: 0 }); }
      h.hist.push({ t: S.t, m: mons }); while (h.hist.length > 1 && h.hist[1].t <= S.t - H.lag) h.hist.shift(); const E = h.hist[0].m;
      let near = null; for (const m of E) { const v = m.d - (m.me ? 8 : 0); if (!near || v < near.v) near = { ...m, v }; }
      if (near) { const e = near.see ? 0 : near.d * H.err * 0.5; if (!h.saw && !near.body) { h.saw = true; h.froze = S.t + H.freeze * rnd() * 2; } h.k = { x: near.x + (rnd() - 0.5) * 2 * e, z: near.z + (rnd() - 0.5) * 2 * e, vx: near.vx, vz: near.vz, t: S.t, d: near.d, me: near.me, stun: near.stun }; } else if (h.k && S.t - h.k.t > 7) { h.k = null; h.saw = false; }
      const k = h.k, age = k ? S.t - k.t : 99, kd = k ? hyp(k.x - g.x, k.z - g.z) : 99; S.pressesG = S.pressesG || 0;
      if (g.state === 'held') held(dt);
      else if (g.hid) hidden(dt, E, near);
      else {
        if (S.doors.length) shutters(); if (g.down > 0) { if (canRoll(g)) { h.upAt ||= S.t + H.lag * (0.6 + rnd()); if (S.t > h.upAt) { h.fire.roll = true; h.rollYaw = k ? Math.atan2(g.x - k.x, g.z - k.z) : h.yaw; h.rollT = S.t + 0.3; } } } else h.upAt = 0;
        I.sprint = I.sneak = false; let tx = null, tz = null, sp = 1, look = null; const chased = k && k.me && age < 1.6 && kd < 24 && !k.stun;
        // --- кувырок: кто успевает, видит замах; кто нет, кувыркается заранее, когда оно совсем близко
        const w = E.find((m) => m.wind); if (w && !h.dodged) { h.dodged = true; if (rnd() < H.dodge) { h.rollAt = S.t + rnd() * 0.06; h.rollDir = Math.atan2(w.lz, -w.lx) + (((g.x - w.x) * w.lz - (g.z - w.z) * w.lx) >= 0 ? 0 : Math.PI); } } if (!w) h.dodged = false;
        if (chased && kd < 4.6 && !h.rollAt && g.rollCd <= 0 && g.stamina > 25 && rnd() < dt * (0.5 + 1.2 * H.dodge)) { h.rollAt = S.t; h.rollDir = h.yaw + (rnd() < 0.5 ? 1 : -1) * (h.calm ? 1.1 : 0.2); }
        if (h.rollAt && S.t >= h.rollAt) { h.fire.roll = true; h.rollYaw = h.rollDir; h.rollAt = 0; h.rollT = S.t + 0.3; }
        const hurt = g.hurt && S.kill?.bleed ? g.hurt : 0, frost = S.big ? M.depth(g.x, g.z) - frostAt(S, S.t + 9) + 5 : -1;
        if (S.t < h.froze && !chased) { h.mode = 'froze'; sp = 0; look = k ? Math.atan2(k.x - g.x, k.z - g.z) : null; }
        else if (chased) {
          h.mode = 'flee'; h.hideC = null; h.want = null; I.sprint = !g.tired && (!h.calm || g.stamina > 34 || kd < 5);
          // соль: обернуться и бросить, когда оно в нескольких шагах
          if ((g.hold?.k === 'salt' || g.jar > 0) && kd > 3 && kd < 9.5 && S.t - h.saltAt > 2.5 && near?.see !== undefined && rnd() < dt * 2.5 * H.salt) h.saltAt = S.t;
          if (S.t - h.saltAt < 0.9 && (g.hold?.k === 'salt' || g.jar > 0)) { look = Math.atan2(k.x - g.x, k.z - g.z); if (Math.abs(wrap(look - h.yaw)) < 0.45) { h.fire.throw = true; h.saltAt = S.t - 1; } }
          if (!h.goal || h.goal.k !== 'flee' || S.t - h.goal.t > (h.calm ? 1.4 : 2.5) || hyp(h.goal.x - g.x, h.goal.z - g.z) < 2.5) { const f = fleeTo(); if (f) { h.goal = { ...f, k: 'flee', t: S.t }; h.path = null; } }
          if (h.goal) [tx, tz] = go(h.goal.x, h.goal.z);
        } else if (frost > 0) { h.mode = 'home'; if (!h.goal || h.goal.k !== 'home' || S.t - h.goal.t > 8 || hyp(h.goal.x - g.x, h.goal.z - g.z) < 2) { let b = null, bs = 1e9; for (let n = 0; n < 60; n++) { const s = N.spots[(rnd() * N.spots.length) | 0]; if (M.depth(s.x, s.z) > frostAt(S, S.t + 34) - 6) continue; const v = hyp(s.x - g.x, s.z - g.z) + (k ? Math.max(0, 22 - hyp(s.x - k.x, s.z - k.z)) * 2 : 0); if (v < bs) { bs = v; b = s; } } if (b) { h.goal = { ...b, k: 'home', t: S.t }; h.path = null; } } if (h.goal) [tx, tz] = go(h.goal.x, h.goal.z); I.sprint = frost > 6 && g.stamina > 15; }
        else if (hurt && (h.heals ??= rnd() < H.heal) && !(k && age < 3 && kd < 11)) {
          // рана: к горящей лампе, а если такой нет, зажечь ближайшую
          h.mode = 'heal'; let b = null, bs = 1e9; for (const l of S.lamps) if (l.lit ? l.burn > 5 : l.cool <= 1) { const v = hyp(l.x - g.x, l.z - g.z) + (l.lit ? 0 : 14 - l.prog * 10) + (k ? Math.max(0, 18 - hyp(l.x - k.x, l.z - k.z)) * 1.5 : 0); if (v < bs) { bs = v; b = l; } }
          if (b) { const d = hyp(b.x - g.x, b.z - g.z); if (b.lit) { if (d > 4.2) [tx, tz] = go(b.x, b.z); else { sp = 0; I.sneak = true; } } else if (d < 2.1 && g.focus?.o === b) { sp = 0; I.act = true; look = Math.atan2(b.x - g.x, b.z - g.z); } else { [tx, tz] = go(b.x, b.z); if (d < 2.6) { tx = b.x; tz = b.z; sp = 0.5; } } I.sprint = d > 14 && g.stamina > 40 && hurt < 0.45; }
        } else if (k && age < 5 && kd < (h.calm ? 21 : 13) && !k.stun) {
          // оно рядом, но не гонится: тихо уйти или залечь
          h.mode = 'wary'; if (!h.hideC && h.hides && h.hideOk && S.kill && kd > 6 && S.t > h.wantT) { const c = cover(); if (c) { h.hideC = c; h.hideGo = S.t; } else h.wantT = S.t + 2; }
          if (h.hideC) { const { c, a } = h.hideC, d = hyp(a.x - g.x, a.z - g.z); if (S.t - h.hideGo > 7) { h.hideC = null; h.wantT = S.t + 5; } else if (d > 0.45) { [tx, tz] = d < 1.6 ? [a.x, a.z] : go(a.x, a.z); sp = d < 1.6 ? 0.6 : 1; I.sneak = h.sneaky && d < 5; } else { sp = 0; const e = c.k === 'table' ? edge(c, g.x, g.z) : c; look = Math.atan2(e.x - g.x, e.z - g.z); h.pitchTo = -0.5; if (offer(S, g, h.yaw) === c && !h.tap) { h.tap = 2; h.hideIn = 0; h.stay = 0; h.air = rnd() < H.hush; } } }
          else { if (!h.goal || h.goal.k !== 'away' || S.t - h.goal.t > 4 || hyp(h.goal.x - g.x, h.goal.z - g.z) < 2.5) { const f = fleeTo(); if (f) { h.goal = { ...f, k: 'away', t: S.t }; h.path = null; } } if (h.goal) [tx, tz] = go(h.goal.x, h.goal.z); I.sneak = h.sneaky && kd > 7; I.sprint = !h.sneaky && !h.calm && g.stamina > 30; }
        } else {
          h.mode = 'roam'; h.hideC = null; h.hideOk = true;
          // вещи: фонарик, потом соль. Подойти, посмотреть на вещь, нажать «Взять»
          if (!h.want && S.t > h.wantT && !g.grab) { h.want = thing(); h.wantT = S.t + 1.5; if (h.want) h.wantGo = S.t; }
          if (h.want) { const o = h.want.o, ok = h.want.k === 'salt' && !o.q ? o.on : o.held < 0 && !o.gone, d = hyp(o.x - g.x, o.z - g.z); if (!ok || S.t - h.wantGo > 14 || (h.want.k === 'torch' ? g.torch : g.hold)) { h.want = null; h.wantT = S.t + 1; } else if (d > 1.25) [tx, tz] = d < 2.2 ? [o.x, o.z] : go(o.x, o.z); else { sp = 0; look = Math.atan2(o.x - g.x, o.z - g.z); h.pitchTo = Math.atan2((o.y || 0) + 0.03 - (g.y + 1.6), d || 0.1); if (!g.grab && !h.tap && seek(S, g, { look: h.yaw, lookP: h.pitch })?.o === o && rnd() < dt * 4) { h.tap = 2; S.pressesG++; } } }
          else if (S.t < h.wait) { sp = 0; look = h.base + Math.sin(S.t * 0.9) * 0.9; }
          else { if (!h.goal || h.goal.k !== 'roam' || hyp(h.goal.x - g.x, h.goal.z - g.z) < 2.5 || S.t - h.goal.t > 30) { if (h.goal?.k === 'roam' && S.t - h.goal.t <= 30) { h.wait = S.t + (h.calm ? 0.5 + rnd() * 2.5 : 2 + rnd() * 8); h.base = h.yaw; } const f = roamTo(); if (f) { h.goal = { ...f, k: 'roam', t: S.t }; h.path = null; } } if (h.goal && S.t >= h.wait) [tx, tz] = go(h.goal.x, h.goal.z); I.sprint = !h.calm && g.stamina > 70 && rnd() < 0.5; }
        }
        // фонарик: умелый гасит его, когда чудовище близко
        if (g.torch && S.t > (h.lightT || 0)) { const wantOn = !(h.darkly ??= rnd() < H.dark) || !(k && age < 6 && kd < 24); if (g.torch.on !== wantOn) { h.fire.light = true; h.lightT = S.t + 0.8; } }
        h.busy = !!I.act || !!h.want;
        // --- взгляд и ноги: идёт туда, куда смотрит; развернуться нужно время
        if (tx !== null) { const want = Math.atan2(tx - g.x, tz - g.z), e = wrap(want - h.yaw); if (look === null) look = want; if (S.t - h.saltAt < 0.9) stick(want, h.calm ? 0.9 : 0.3); else stick(h.yaw, sp * (Math.abs(e) > 1.7 ? 0.3 : 1)); } else I.mx = I.mz = 0;
        if (h.rollT > S.t) stick(h.rollYaw, 1);
        if (look !== null) { const e = wrap(look - h.yaw); h.yaw += cl(e * Math.min(1, dt * 9), -H.turn * dt, H.turn * dt); } h.pitch += ((h.pitchTo ?? -0.04) - h.pitch) * Math.min(1, dt * 7); h.pitchTo = undefined;
        // --- препятствие по пояс и застревание
        if (g.ground && S.t > h.jumpT && (I.mx || I.mz)) { const l = hyp(I.mx, I.mz) || 1, a = 0.95 + hyp(g.vx, g.vz) * 0.06, top = N.cellTop[((g.z + I.mz / l * a) | 0) * W + ((g.x + I.mx / l * a) | 0)]; if (top > g.y + 0.4 && top < g.y + 1.35) { h.fire.jump = true; h.jumpT = S.t + 0.45; } }
        if (S.t - h.lt > 0.8) { if (hyp(g.x - h.lx, g.z - h.lz) < 0.4 && (I.mx || I.mz) && !I.act) { h.side = rnd() < 0.5 ? 1.2 : -1.2; h.sideT = S.t + 0.5; h.path = null; h.at = -9; if (rnd() < 0.5) h.fire.jump = true; } h.lx = g.x; h.lz = g.z; h.lt = S.t; }
        if (S.t < h.sideT && (I.mx || I.mz)) stick(h.yaw + h.side, 1);
      }
      if (h.tap > 0) { I.act = h.tap === 2; h.tap--; }
    }
    I.yaw = I.look = h.yaw; I.pitch = I.lookP = h.pitch;
    // помощь прицела при броске соли, как в игре
    { const m = S.mon, dx = m.x - g.x, dz = m.z - g.z, d = hyp(dx, dz); if (!m.hid && d < 16 && (dx * Math.sin(h.yaw) + dz * Math.cos(h.yaw)) / (d || 1) > 0.88) { const e = d / 18; I.yaw = Math.atan2(dx + m.vx * e * 0.8, dz + m.vz * e * 0.8); I.pitch = 0.012 * d - 0.04; } }
    for (const q in h.fire) { I[q] = true; delete h.fire[q]; }
  };
}

// Прогон: node test/gardener.mjs [ночей] [руки через запятую] [сложности] [режимы: kill,plague] [первое семя]   WORKERS=2 - сколько ядер занять
if (process.argv[1]?.endsWith('gardener.mjs')) {
  const { fork } = await import('node:child_process'), { fileURLToPath } = await import('node:url');
  const { createMatch, step, pull } = await import('../js/sim.js'), { MODES, DIFF, MONSTER, RULES, GARDENER } = await import('../js/config.js'), { human } = await import('./human.mjs');
  const env = (k, f) => { if (process.env[k]) f(JSON.parse(process.env[k])); }; env('KILL', (o) => Object.assign(MODES.kill, o)); env('ESTATE', (o) => Object.assign(MODES.estate, o)); env('MON', (o) => Object.assign(MONSTER, o)); env('RULES', (o) => Object.assign(RULES, o)); env('GARD', (o) => Object.assign(GARDENER, o)); env('DIFFS', (o) => { for (const k in o) Object.assign(DIFF[k], o[k]); });
  const play = (who, diff, mode, seed) => {
    let s = seed * 7919 + 13; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, big = mode === 'plague', S = createMatch({ seed, mode, difficulty: diff, lot: !big && (process.env.WHERE || 'ward') === 'ward', bite: true, big, where: big ? 'big' : process.env.WHERE || 'ward', host: 1 + seed % (big ? 49 : 8), body: process.env.BODY || 'child' }), g = S.g[0], drive = gardener(S, who, 30, rnd); let beast = null;
    const a = { near: 0, slip: 0, wound: 0, healed: 0, held: 0, hides: 0, search: 0, found: 0, pass: 0, stun: 0, t6: 0, t12: 0, t25: 0, tFar: 0, chase: 0, live: 0, emptyMax: 0, emptySum: 0, bit: 0, dead: 0, cause: '', rise: 0, hid: 0, torch: 0, doors: 0, down: 0, headed: 0, hurls: 0, bowls: 0 }, log = []; let empty = 0, was = 99, insp = false, lt = 0, inside = false;
    while (!S.over && S.t < 900) {
      if (beast) beast(); else drive(); step(S);
      for (const e of S.events) {
        if (e.t === 'turned') { a.rise ||= S.t; if (e.id === 0 && S.human >= 100 && !beast) beast = human(S, who, 30, rnd, pull); }
        if (e.id === 0) { if (e.t === 'near') a.near++; if (e.t === 'slipped') a.slip++; if (e.t === 'wound') a.wound++; if (e.t === 'healed') a.healed++; if (e.t === 'seize') a.held++; if (e.t === 'hide') a.hides++; if (e.t === 'out') { a.dead = S.t; a.cause = e.bled ? 'истёк' : 'убит'; } if (e.t === 'caught' && e.bite) { a.bit = S.t; a.cause = 'укушен'; } if (e.t === 'froze') { a.bit = S.t; a.cause = 'замёрз'; } }
        if (e.t === 'stun' && e.by === 0) a.stun++; if (e.t === 'slam' && e.id === 0) a.doors++; if (e.t === 'hurl') { a.hurls++; if (e.id === 0) a.headed++; } if (e.t === 'bowl') { a.bowls++; if (e.id === 0 || e.of === 0) a.down++; }
      } S.events.length = 0;
      // --- напряжение: пока игрок жив и не укушен, а хоть одно чудовище уже встало
      const mine = kept(g) && !a.bit; if (mine && a.rise) {
        let d = 99, ch = false, look = false; for (const m of S.mons) { if (m.hid || m.sleep > 0) continue; const q = hyp(m.x - g.x, m.z - g.z); if (q < d) d = q; if (m.chasing && m.bot && m.brain.target === 0) ch = true; if (m.bot && m.brain.mode === 'inspect' && g.hid && m.brain.cover === g.hid.c) look = true; }
        const dt = 1 / 60; a.live += dt; if (g.hid) a.hid += dt; if (g.torch?.on) a.torch += dt; if (ch || g.state === 'held') a.chase += dt; if (d < 6) a.t6 += dt; else if (d < 12) a.t12 += dt; else if (d < 25) a.t25 += dt; else a.tFar += dt;
        if (d > 25 && !ch) { empty += dt; } else { a.emptyMax = Math.max(a.emptyMax, empty); a.emptySum += empty > 15 ? empty : 0; empty = 0; }
        if (d < 4.5 && was >= 4.5 && !ch && g.state === 'free') a.pass++; was = d;
        if (insp && !look && g.hid && g.state === 'free') a.search++; if (insp && !look && g.state === 'held') a.found++; insp = look; inside = !!g.hid;
      } else if (empty) { a.emptyMax = Math.max(a.emptyMax, empty); a.emptySum += empty > 15 ? empty : 0; empty = 0; }
      if (S.t - lt >= 0.5) { lt = S.t; let ch = false, d = 99; for (const m of S.mons) if (!m.hid && m.sleep <= 0) { if (m.chasing) ch = true; d = Math.min(d, hyp(m.x - g.x, m.z - g.z)); } log.push([S.t, S.g.filter(kept).length, ch, mine ? d : -1, mine && (d < 12 || g.state === 'held')]); }
    }
    a.emptyMax = Math.max(a.emptyMax, empty); const end = S.t, L = log.filter((q) => q[0] > end - 30), full = S.dawn >= 1, me = kept(g) && !a.bit, hw = S.over?.who === 'gardeners';
    return { win: hw ? 1 : 0, good: (hw && me) || (!hw && !!a.bit && !a.dead) ? 1 : 0, me: me ? 1 : 0, life: (me ? end : a.dead || a.bit) - a.rise, night: end - a.rise, t: end, ...a, edge: a.near + a.slip + a.healed + a.search + a.pass, free: S.over?.free ?? S.g.filter(kept).length,
      late: !hw && S.dawn > 1 - 30 / S.kill.time ? 1 : 0, early: !hw && S.dawn < 0.6 ? 1 : 0, thin: hw && (S.over.free <= (big ? 5 : 2)) ? 1 : 0, alive30: L.length ? L[0][1] : 0, chase30: L.filter((q) => q[2]).length / Math.max(1, L.length), me30: full && L.some((q) => q[3] >= 0) ? L.filter((q) => q[4]).length / Math.max(1, L.filter((q) => q[3] >= 0).length) : -1, dawn: S.dawn };
  };
  if (process.argv[2] === 'worker') { process.on('message', (j) => { if (!j) process.exit(0); process.send({ k: j.slice(0, 3).join(' '), r: play(...j) }); }); process.send({}); }
  else {
    const n = +process.argv[2] || 16, L = (i, d) => (process.argv[i] || d).split(','), out = {}, jobs = [], from = +process.argv[6] || 3000;
    for (const m of L(5, 'kill')) for (const d of L(4, 'normal')) for (const w of L(3, 'впервые,новичок,средний,ловкий')) out[[w, d, m].join(' ')] = []; for (let s = 0; s < n; s++) for (const k in out) jobs.push([...k.split(' '), from + s * 13]);
    await Promise.all(Array.from({ length: +process.env.WORKERS || 2 }, () => new Promise((ok) => { const w = fork(fileURLToPath(import.meta.url), ['worker']); w.on('message', (m) => { if (m.r) out[m.k].push(m.r); w.send(jobs.shift() ?? null); }); w.on('exit', ok); })));
    const pc = (p, n) => `${(p * 100).toFixed(0)}%±${(196 * Math.sqrt(p * (1 - p) / n)).toFixed(0)}`, med = (A) => A.slice().sort((x, y) => x - y)[A.length >> 1] ?? 0;
    for (const k in out) { const R = out[k], n = R.length, m = (q) => R.reduce((x, r) => x + r[q], 0) / n, live = m('live') || 1, c = {}; for (const r of R) if (r.cause) c[r.cause] = (c[r.cause] || 0) + 1; const M30 = R.filter((r) => r.me30 >= 0);
      console.log(k.padEnd(22), `N=${n} | люди победили ${pc(m('win'), n)}, игрок дожил ${pc(m('me'), n)}, исход в пользу игрока ${pc(m('good'), n)} | жил ${m('life').toFixed(0)} с из ${m('night').toFixed(0)} (медиана ${med(R.map((r) => r.life)).toFixed(0)}) | конец: ${Object.entries(c).map(([q, v]) => `${q} ${v}`).join(', ') || '-'}`);
      console.log(' '.repeat(22), `до чудовища <6 м ${(m('t6') / live * 100).toFixed(0)}%, 6-12 ${(m('t12') / live * 100).toFixed(0)}%, 12-25 ${(m('t25') / live * 100).toFixed(0)}%, дальше ${(m('tFar') / live * 100).toFixed(0)}% | в погоне ${(m('chase') / live * 100).toFixed(0)}% | пусто >15 с: ${(m('emptySum') / live * 100).toFixed(0)}% времени, самый длинный отрезок в среднем ${m('emptyMax').toFixed(0)} с, худший ${Math.max(...R.map((r) => r.emptyMax)).toFixed(0)} с`);
      console.log(' '.repeat(22), `на волоске ${m('edge').toFixed(1)} за ночь (мимо ${m('near').toFixed(1)}, вырвался ${m('slip').toFixed(1)}, вылечился ${m('healed').toFixed(1)}, обыск мимо ${m('search').toFixed(1)}, прошло рядом ${m('pass').toFixed(1)}), в минуту жизни ${(m('edge') / live * 60).toFixed(2)} | схвачен ${m('held').toFixed(1)}, ранен ${m('wound').toFixed(1)}, прятался ${m('hides').toFixed(1)} (${(m('hid') / live * 100).toFixed(0)}% времени, вытащили ${m('found').toFixed(1)}), солью попал ${m('stun').toFixed(1)}, с фонариком ${(m('torch') / live * 100).toFixed(0)}% | штор уронил ${m('doors').toFixed(1)}, держали за голову ${m('headed').toFixed(2)}, сбит другим ${m('down').toFixed(2)}, бросков за ночь ${m('hurls').toFixed(1)}, пар сбито ${m('bowls').toFixed(2)}`);
      console.log(' '.repeat(22), `исход: чудовище победило в последние 30 с ${pc(m('late'), n)}, раньше 60% ночи ${pc(m('early'), n)}; люди победили на волоске (осталось ≤${k.endsWith('plague') ? 5 : 2}) ${pc(m('thin'), n)} | за 30 с до конца живых ${m('alive30').toFixed(1)}, погоня шла ${(m('chase30') * 100).toFixed(0)}% этих секунд, игрок под угрозой ${M30.length ? (M30.reduce((x, r) => x + r.me30, 0) / M30.length * 100).toFixed(0) + '% (N=' + M30.length + ')' : '-'} | длина ${m('t').toFixed(0)} с`); }
  }
}
