// Мозги ботов. Садовники видят и слышат только то, что доступно с их места, и делятся
// новостями голосом. Цветок не знает, где вы: он смотрит, слушает и предугадывает.
import { edge, nearCovers, reach, covers, enter, UNDER } from './cover.js';
import { button } from './gate.js';
import { armed, cut, ZONES } from './lock.js';
import { blind, shield } from './wires.js';
import { canRoll, target } from './hurl.js';
import { seize } from './grip.js';
import { RULES, GARDENER as G, MONSTER as K, GATE, GRAB } from './config.js';
import { canSee, gardenerSees, emit, aimAssist, heard, prey, shows, headY, noise, frostAt, dark, closest } from './sim.js';

const hyp = Math.hypot, under = (c) => UNDER(c.k);
const cellOf = (S, x, z) => (z | 0) * S.map.W + (x | 0);
const TMP = { a: [], b: [] }, tmp = (S, k) => { const n = S.map.W * S.map.H; return TMP[k].length === n ? TMP[k] : (TMP[k] = new Float32Array(n)); };

// На сколько метров это место окажется за чертой мороза через ahead секунд
const frozen = (S, p, ahead) => (S.big ? Math.max(0, S.map.depth(p.x, p.z) - frostAt(S, S.t + ahead) + 3) : 0);

// ---------------------------------------------------------------- садовник
export function gardenerBrain(S, g) {
  const r = S.R;
  return {
    mode: 'idle', think: r() * 0.2, path: null, pi: 0, goal: null, repath: 0, stuck: 0, lx: g.x, lz: g.z,
    brave: 0.25 + r() * 0.7, skill: S.crew[0] + r() * S.crew[1], know: null, fear: 0, hide: 0, wait: r() * 1.2, dodge: 0, dodged: false, jumpCd: 0, sideways: r() < 0.5 ? 1 : -1, aim: 0,
    eye: {}, ok: {}, sus: {},   // кого и сколько разглядывал, кто чист, у кого видел укус
  };
}

function setPath(S, b, g, x, z, avoid) {
  const k = b.know;
  const A = b.all, danger = avoid && A?.length > 1 ? (cx, cz) => { let v = 0; for (const q of A) { const d = hyp(cx - q.x, cz - q.z); if (d < 11) v += (11 - d) * 0.9; } return v; } : avoid && k ? (cx, cz) => { const d = hyp(cx - k.x, cz - k.z); return d < 11 ? (11 - d) * 0.9 : 0; } : null;
  // опущенная штора не стена: её можно поднять кнопкой, но это время и шум, а рядом с чудовищем ещё и глупость
  const near = k && hyp(k.x - g.x, k.z - g.z) < 18, cost = S.doors.length ? (cx, cz) => (danger ? danger(cx, cz) : 0) + (S.map.gate[cellOf(S, cx, cz)]?.barred ? (S.map.gate[cellOf(S, cx, cz)].lk ? 400 : near ? 90 : 14) : 0) : danger;
  b.path = S.nav.path(S.nav.small, g.x, g.z, x, z, cost, !!S.doors.length); b.pi = 0; b.repath = S.t;
  b.goal = { x, z };
}

function follow(S, g, b, I) {
  if (!b.path || b.pi >= b.path.length) { I.mx = I.mz = 0; return true; }
  const p = b.path, N = S.nav;
  while (b.pi < p.length && hyp(p[b.pi].x - g.x, p[b.pi].z - g.z) < 0.55) b.pi++;
  if (b.pi >= p.length) { I.mx = I.mz = 0; return true; }
  let t = b.pi;
  if (g.ground) for (let k = Math.min(p.length - 1, b.pi + 7); k > b.pi; k--) if (Math.abs(p[k].y - g.y) < 0.1 && N.straight(N.small, g, p[k])) { t = k; break; }
  const n = p[t], dx = n.x - g.x, dz = n.z - g.z, d = hyp(dx, dz) || 1;
  I.mx = dx / d; I.mz = dz / d;
  // впереди препятствие по пояс - перепрыгнуть
  if (g.ground && b.jumpCd <= 0) {
    const look = 0.95 + hyp(g.vx, g.vz) * 0.06, ax = g.x + I.mx * look, az = g.z + I.mz * look, h = N.cellTop[cellOf(S, ax, az)];
    if (h > g.y + 0.4 && h < g.y + 1.35) { I.jump = true; b.jumpCd = 0.45; }
  }
  return false;
}

// Шторы. За собой её роняют, когда чудовище уже близко, но ещё не в проёме, и никто из своих за ней не остался. Перед собой поднимают
function shutters(S, g, b, I) {
  I.gate = undefined; const q = button(S, g); if (!q || g.roll > 0) return; const d = q.d, X = d.ax === 'x', side = (o) => Math.sign(X ? o.z - d.z : o.x - d.x);
  if (d.st === 'down') { const p = b.path; if (p && !(S.t < (b.gateT || 0))) for (let i = b.pi; i < Math.min(p.length, b.pi + 5); i++) if (S.map.gate[cellOf(S, p[i].x, p[i].z)] === d) { I.gate = d.id; b.gateT = S.t + 1; break; } return; }
  const k = b.know, m = S.mon; if (!k || g.bit || S.t - k.t > 1.5 || m.sleep > 0 || side(k) === side(g)) return; const off = Math.abs(X ? g.z - d.z : g.x - d.x), md = hyp(k.x - d.x, k.z - d.z), v = hyp(k.vx, k.vz), to = ((d.x - k.x) * k.vx + (d.z - k.z) * k.vz) / (md * v || 1);
  if (off < 0.5 || md > 15 || md < 2.6 || to < 0.5 || b.gated === d.id + '|' + d.uses) return; b.gated = d.id + '|' + d.uses;
  if (S.g.some((o) => o !== g && prey(o) && side(o) === side(k) && hyp(o.x - d.x, o.z - d.z) < Math.min(md, 7)) && S.R() < 0.75 + b.brave * 0.25) { b.gated = ''; return; }   // свой ещё по ту сторону
  if (S.R() < 0.25 + b.skill * 0.7) I.gate = d.id;
}
// Бот в укрытии: не дышит, пока чудовище рядом, вылезает, когда оно ушло, и выскакивает, когда оно уже тянет лапу
function lying(S, g, b, I, dt) {
  const m = S.mon, h = g.hid, d = hyp(m.x - g.x, m.z - g.z); I.mx = I.mz = 0; I.tap = I.act = I.sprint = false; I.sneak = false; b.path = null; b.fear = 0; if (h.ph !== 'on') return;
  I.sneak = d < 8 && h.gasp <= 0 && h.air > 0.05 && b.skill > 0.3; I.look = g.yaw; b.gone = d > 17 || m.sleep > 0 ? (b.gone || 0) + dt : 0;
  if ((d < 3.3 && (m.stoop || 0) > 0.45 && S.R() < dt * 5 * b.skill) || b.gone > 3 + b.brave * 3 || S.t > b.until && d > 12) { if (d < 4) I.jump = true; else I.tap = true; b.mode = 'idle'; b.nestC = null; b.gone = 0; b.think = 0; b.noHide = S.t + 14; }
}
function nests(S, g, test) { if (!S.ward || !S.gear || S.t < (g.brain.noHide || 0)) return; const C = covers(S.map, S.nav); for (const c of C) { if (Math.abs(c.x - g.x) > 24 || Math.abs(c.z - g.z) > 24 || S.g.some((o) => o !== g && (o.hid?.c === c || o.brain?.nestC === c))) continue; const a = c.at[c.id % c.at.length]; test({ i: cellOf(S, a.x, a.z), x: a.x, z: a.z, c }); } }

function pickFlee(S, g, b) {
  const N = S.nav, k = b.know, far = S.big ? 48 : 999, own = N.field(N.small, g.x, g.z, tmp(S, 'a'), null, far), his = N.field(N.big, k.x, k.z, tmp(S, 'b'), b.all, far);
  let best = null, bs = -1e9;
  const seen = gardenerSees(S, g);
  const test = (s, hide) => {
    const a = own[s.i], h = his[s.i] >= 999 ? 60 : his[s.i];
    if (a > 46 || a < 4) return;
    let v = Math.min(h, 45) - a * 0.62 + S.R() * 5;
    if (h < a * 1.05) v -= 30;                               // перехватит раньше
    if (S.big ? !N.big.ok[s.i] : his[s.i] >= 999) v += 10;                            // лаз, куда цветок не пролезет
    if (S.big) v -= frozen(S, s, 6) * 2.5;                   // в мороз не бежать
    if (hide) v += !seen && a < 12 ? 16 * b.skill : -8;
    for (const o of S.g) if (o !== g && o.state === 'free' && hyp(o.x - s.x, o.z - s.z) < 7) v -= 4;   // не вести погоню на своих
    for (const w of S.valves) if (w.cd <= 0 && hyp(w.x - s.x, w.z - s.z) < 4) v += 3;
    if (v > bs) { bs = v; best = { x: s.x, z: s.z, hide, c: s.c }; }
  };
  for (const s of N.spots) test(s, false);
  for (let i = (S.R() * 3) | 0; i < N.hides.length; i += 3) test(N.hides[i], true); if (!seen) nests(S, g, (s) => test(s, true));
  return best;
}

export function thinkGardener(S, g, dt) {
  const b = g.brain, I = g.in, m = S.mon;
  I.jump = I.roll = I.throw = false;
  b.jumpCd -= dt; b.dodge -= dt; if (g.hid) return lying(S, g, b, I, dt);

  const md = hyp(m.x - g.x, m.z - g.z);
  if (g.down > 0 || g.flung) {   // сбит с ног: опомнившись, уходит кувырком в сторону от чудовища
    I.mx = I.mz = 0; I.act = I.sprint = I.sneak = false; b.path = null; b.think = 0; if (canRoll(g) && md < 9 && S.R() < dt * (1 + 5 * b.skill)) { const a = Math.atan2(g.x - m.x, g.z - m.z) + (S.R() - 0.5) * 1.6; I.mx = Math.sin(a); I.mz = Math.cos(a); I.roll = true; } return;
  }
  // тянется к голове: отпрыгнуть
  if (m.reach > 0 && md < 3.2 && !b.ducked) { b.ducked = true; if (S.R() < b.skill * 0.55) { const a = Math.atan2(g.x - m.x, g.z - m.z) + (S.R() - 0.5) * 1.2; I.mx = Math.sin(a); I.mz = Math.cos(a); I.roll = true; b.path = null; b.think = 0.3; return; } } else if (!(m.reach > 0)) b.ducked = false;

  // --- уклонение: реагируем на замах, а не на мысли цветка ---
  if ((m.wind > 0 || m.lunge > 0) && md < 8 && !b.dodged) {
    b.dodged = true;
    const toMe = ((g.x - m.x) * m.lx + (g.z - m.z) * m.lz) / (md || 1);
    if (toMe > 0.72 && S.R() < b.skill * 0.62 / (1 + K.hand.hunger.slip * (m.hunger || 0))) b.dodge = Math.max(0.02, K.wind + (md - 3) / K.lungeSpeed - 0.08 + (S.R() - 0.5) * 0.12);
  }
  if (m.wind <= 0 && m.lunge <= 0) b.dodged = false;
  if (b.dodge > 0 && b.dodge - dt <= 0) {
    const s = ((g.x - m.x) * m.lz - (g.z - m.z) * m.lx) >= 0 ? 1 : -1;
    I.mx = m.lz * s + m.lx * 0.25; I.mz = -m.lx * s + m.lz * 0.25; I.roll = true; I.act = false; b.path = null; b.think = 0.3;
    return;
  }

  b.think -= dt;
  if (b.think <= 0) { b.think = 0.18 + S.R() * 0.06; if (S.bite) look(S, g, b); if (g.bit) sly(S, g, b); else if (m.hid) dusk(S, g, b); else decide(S, g, b); }
  if (S.bite) I.face = b.gaze;
  if (S.lock && console_(S, g, b, I, dt)) return;
  act(S, g, b, I, dt, m.hid || g.bit ? (b.know ? hyp(b.know.x - g.x, b.know.z - g.z) : 30) : md);
}

// Стая. Каждый кричит, где видит чудовище, и по этим крикам человек решает, от кого уходить. Тело укушенного тоже опасно: оно сейчас встанет
function rumour(S, g, b) {
  const was = S.mon; let k = null, kv = 1e9;
  for (const q of S.mons) { S.mon = q; const d = hyp(q.x - g.x, q.z - g.z), sure = d < 9 || gardenerSees(S, g); if (sure || q.sleep > 0) q.spot = { x: q.x, z: q.z, vx: q.vx, vz: q.vz, t: S.t }; q.mine = sure; }
  b.all = []; for (const q of S.mons) if (q.spot && S.t - q.spot.t < 4 && hyp(q.spot.x - g.x, q.spot.z - g.z) < 36) { const p = q.spot, d = hyp(p.x - g.x, p.z - g.z), v = d - (q.chasing && (g.x - p.x) * p.vx + (g.z - p.z) * p.vz > 0 ? 7 : 0) + (q.stun > 0 ? 5 : 0); b.all.push(p); if (v < kv) { kv = v; k = q; } }
  for (const o of S.g) if ((o.state === 'turn' && hyp(o.x - g.x, o.z - g.z) < 30) || (o.state === 'free' && b.sus[o.id] && hyp(o.x - g.x, o.z - g.z) < 14)) b.all.push({ x: o.x, z: o.z });
  S.mon = k || was; b.know = k ? { ...k.spot, sure: k.mine } : null;
}

// ---------------------------------------------------------------- укус
const near2 = (o, g) => hyp(o.x - g.x, o.z - g.z);
const open = (S, g, o) => S.map.los(g.x, headY(g), g.z, o.x, o.y + 1, o.z, S.valves);
// Разглядывает тех, кто рядом: укус виден вблизи, с нужной стороны и быстрее при свете. Увидев, отшатывается и показывает остальным
function look(S, g, b) {
  const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw); b.gaze = undefined; let gd = 6;
  for (const o of S.g) {
    if (o === g || o.state !== 'free') continue; const d = near2(o, g), at = ((o.x - g.x) * fx + (o.z - g.z) * fz) / (d || 1); if (d > 10) continue; if (d < gd && at > -0.2) { gd = d; b.gaze = Math.atan2(o.x - g.x, o.z - g.z); }
    const lit = S.lamps.some((l) => l.lit && near2(l, o) < 7) || S.camps.some((c) => c.lit && near2(c, o) < 7), far = lit ? 9 : 5.2; if (d > far || at < 0.25 || !open(S, g, o)) continue;
    const mine = o.mark ? shows(S, o, g.x, g.z) : true; if (!mine) continue; const v = 0.2 * (1.3 - d / far) * (0.55 + b.skill * 0.6) * (lit ? 1.6 : 1) / (1 + hyp(o.vx, o.vz) * 0.16); b.eye[o.id] = (b.eye[o.id] || 0) + v;
    if (b.eye[o.id] < 1.5) continue; if (!o.bit) { b.ok[o.id] = S.t; continue; } if (!b.sus[o.id]) spot(S, g, b, o);
  }
}
export function spot(S, g, b, o) {
  b.sus[o.id] = S.t; if (g.bit) return; b.know = { x: o.x, z: o.z, t: S.t, vx: o.vx, vz: o.vz, sure: true }; emit(S, { t: 'spot', id: g.id, of: o.id, x: g.x, y: g.y, z: g.z }); noise(S, g.x, g.z, 12, g.id);
  for (const q of S.g) if (q !== g && q !== o && q.bot && prey(q) && near2(q, g) < 10) q.brain.eye[o.id] = (q.brain.eye[o.id] || 0) + 0.45;   // остальные смотрят, куда он показал
}
// Укушенный знает, что с ним будет. Смелый держится к людям поближе, робкий уходит умирать один
function sly(S, g, b) {
  b.know = null; b.lamp = b.pod = -1; const late = g.host ? g.bit < 5 + b.brave * 9 : true;
  if (late && b.brave > 0.42) { let c = null, cv = 1e9; for (const o of S.g) if (o !== g && prey(o)) { const d = near2(o, g) + (o.brain.sus[g.id] ? 14 : 0) - (o === b.obj ? 4 : 0); if (d < cv) { cv = d; c = o; } } if (c && cv < 40) { b.gaze = Math.atan2(c.x - g.x, c.z - g.z); go(S, g, b, 'stalk', c.x, c.z, 2.2, c); return; } }
  if (b.mode === 'lurk' && b.goal && S.t < b.until) return; survive(S, g, b, null, 99, 99);
}
// До превращения чудовища ещё нет: люди осматривают друг друга, потом расходятся за солью и по углам
function dusk(S, g, b) {
  let k = null, kd = 99; for (const o of S.g) if (o !== g && (o.state === 'turn' || (o.state === 'free' && b.sus[o.id]))) { const d = near2(o, g), r = o.state === 'turn' ? 22 : 15; if (d < r && d < kd && (d < 6 || open(S, g, o))) { kd = d; k = o; } }
  if (k) { b.know = { x: k.x, z: k.z, t: S.t, vx: k.vx, vz: k.vz, sure: true }; b.scare = k.state === 'turn' ? 17 : 8; } else if (b.know && S.t - b.know.t > 6) b.know = null;
  if (k && kd < b.scare) { b.fear = 1; b.gaze = undefined; if (b.mode !== 'flee' || !b.path || b.pi >= b.path.length || S.t - b.repath > 1.3) { b.all = null; const f = pickFlee(S, g, b); if (f) { b.mode = 'flee'; b.toHide = false; setPath(S, b, g, f.x, f.z, true); } } return; }
  b.fear = 0; b.social ??= 11 + S.R() * 11;
  if (S.t < b.social && !(k && kd < 15)) {
    let c = null, cv = 1e9; for (const o of S.g) if (o !== g && o.state === 'free' && !b.ok[o.id] && !b.sus[o.id]) { const d = near2(o, g) + S.g.filter((q) => q !== g && q.brain.obj === o && q.brain.mode === 'check').length * 5 - (b.obj === o ? 3 : 0); if (d < cv) { cv = d; c = o; } }
    if (c && cv < 18) {   // встать с той стороны, которую ещё не видел: обойти человека кругом
      const a = Math.atan2(g.x - c.x, g.z - c.z) + (near2(c, g) < 3.6 ? 0.9 * b.sideways : 0), x = c.x + Math.sin(a) * 2.4, z = c.z + Math.cos(a) * 2.4; b.gaze = Math.atan2(c.x - g.x, c.z - g.z); go(S, g, b, 'check', x, z, 0.5, c); return;
    }
  }
  if (b.mode === 'check') b.mode = 'idle'; survive(S, g, b, b.know, b.know ? S.t - b.know.t : 99, kd);
}

function decide(S, g, b) {
  const pack = S.pack && S.mons.length + S.g.filter((o) => o.state === 'turn').length > 1; if (pack) rumour(S, g, b);
  const m = S.mon, md = hyp(m.x - g.x, m.z - g.z);
  // --- что я знаю о цветке ---
  if (pack); else if (m.sleep > 0) b.know = { x: m.x, z: m.z, t: S.t, vx: 0, vz: 0 };
  else if (gardenerSees(S, g) || md < 9) b.know = { x: m.x, z: m.z, t: S.t, vx: m.vx, vz: m.vz, sure: true };
  else for (const o of S.g) if (o !== g && o.state === 'free' && o.brain.know?.sure && o.brain.know.t > S.t - 0.4 && (!b.know || b.know.t < S.t - 1.5) && hyp(o.x - g.x, o.z - g.z) < 34) b.know = { ...o.brain.know, sure: false };
  if (!pack && S.din && S.t - S.din.t < 0.5 && m.sleep <= 0 && (!b.know || b.know.t < S.din.t - 1) && hyp(S.din.x - g.x, S.din.z - g.z) < S.din.r) b.know = { x: S.din.x, z: S.din.z, t: S.din.t, vx: 0, vz: 0 };   // чудовище загремело за углом
  if (b.know && S.t - b.know.t > 9) b.know = null;
  const k = b.know, age = k ? S.t - k.t : 99, kd = k ? hyp(k.x - g.x, k.z - g.z) : 99;
  b.md = md;

  const hunted = age < 2.2 && m.sleep <= 0 && m.stun <= 0.3 && (kd < 9.5 || (kd < 20 && m.chasing && ((g.x - k.x) * k.vx + (g.z - k.z) * k.vz) > 0 && gardenerSees(S, g)));
  if (hunted) b.fear = 2.2 + (1 - b.brave) * 1.6; else b.fear = Math.max(0, b.fear - 0.2);

  // --- спасать до последнего, если до сна секунды ---
  let pod = null, pv = -1e9;
  for (const o of S.g) if (o.state === 'pod') {
    const d = hyp(o.x - g.x, o.z - g.z), mdp = k && age < 6 ? hyp(k.x - o.x, k.z - o.z) : 22;
    const closer = S.g.filter((q) => q !== g && q.state === 'free' && (q.brain?.pod === o.id || !q.bot) && hyp(q.x - o.x, q.z - o.z) < d).length;
    let v = 34 - d + b.brave * 14 - closer * 22 - Math.max(0, 13 - mdp) * 2.4 + (o.podT < 12 ? 9 : 0) - g.pods * 5;
    if (d / G.run > o.podT - 2.4) v -= 60;
    if (v > pv) { pv = v; pod = o; }
  }
  if (S.kill && !(b.fear > 0 && k)) { survive(S, g, b, k, age, kd); return; }
  const free = S.g.filter((q) => q.state === 'free').length;
  if (free <= 2) pv += 10;
  const rescue = pod && pv > 4 && (!hunted || (hyp(pod.x - g.x, pod.z - g.z) < 3.4 && kd > 5.5));
  b.pod = rescue ? pod.id : -1;

  if (rescue) { go(S, g, b, 'rescue', pod.x, pod.z, 1.8, pod); return; }
  if (b.fear > 0 && k) {
    if (b.mode === 'hide' && !hunted) { b.hide -= 0.2; if (b.hide > 0) return; }
    const stale = b.mode !== 'flee' || !b.path || b.pi >= b.path.length || S.t - b.repath > 1.3 || S.nav.cellTop === null;
    if (stale) { const f = pickFlee(S, g, b); if (f) { b.mode = 'flee'; b.toHide = f.hide; b.nestC = f.c || null; setPath(S, b, g, f.x, f.z, true); } }
    return;
  }

  // --- лампы: делим между собой, чтобы не толпиться ---
  let lamp = null, lv = -1e9;
  for (const l of S.lamps) if (!l.lit && l.cool < 4) {
    const d = hyp(l.x - g.x, l.z - g.z), team = S.g.filter((q) => q !== g && q.state === 'free' && q.brain?.lamp === l.id).length;
    let v = 40 - d * 0.55 + l.prog * 16 - team * 15 - (k && age < 7 ? Math.max(0, 19 - hyp(k.x - l.x, k.z - l.z)) * 1.9 : 0);
    if (b.lamp === l.id) v += 6;
    if (v > lv) { lv = v; lamp = l; }
  }
  // --- за солью, если рядом ---
  if (g.jar < 1) for (const j of S.jars) if (j.on) {
    const d = hyp(j.x - g.x, j.z - g.z);
    if (d < 13 && 30 - d * 1.6 + b.skill * 14 > lv) { b.lamp = -1; go(S, g, b, 'jar', j.x, j.z, 0.3); return; }
  }
  b.lamp = lamp && lv > 2 ? lamp.id : -1;
  if (b.lamp >= 0) { go(S, g, b, 'lamp', lamp.x, lamp.z, 2.0, lamp); return; }
  if (b.mode !== 'roam' || !b.path || b.pi >= b.path.length) {
    const s = S.nav.spots[(S.R() * S.nav.spots.length) | 0];
    if (!k || hyp(s.x - k.x, s.z - k.z) > 20) { b.mode = 'roam'; setPath(S, b, g, s.x, s.z, true); }
  }
}

// Режим «Выживание»: держаться подальше, лечиться у света, запастись солью, не сбиваться в кучу
function survive(S, g, b, k, age, kd) {
  const far = (o) => (b.all?.length ? Math.min(...b.all.map((q) => hyp(q.x - o.x, q.z - o.z))) : k && age < 8 ? hyp(k.x - o.x, k.z - o.z) : 30), free = S.g.filter((q) => q.state === 'free' && q !== g);
  b.pod = -1;
  // мороз на подходе: уйти глубже к оранжерее, мимо чудовищ
  if (S.big && (g.cold > 0.1 || frozen(S, g, 9) > 0)) {
    if (b.mode !== 'home' || !b.nest || frozen(S, b.nest, 4) > 0 || hyp(b.nest.x - g.x, b.nest.z - g.z) < 1.5 || S.t - b.nest.t > 9) {
      let c = null, cv = 1e9; const N = S.nav.spots; for (let i = 0; i < 90; i++) { const s = N[(S.R() * N.length) | 0]; if (frozen(S, s, 32) > 0) continue; const d = hyp(s.x - g.x, s.z - g.z), v = d + Math.max(0, 26 - far(s)) * 2.5 + S.R() * 12; if (v < cv) { cv = v; c = s; } }
      if (c) b.nest = { x: c.x, z: c.z, t: S.t };
    }
    if (b.nest) { go(S, g, b, 'home', b.nest.x, b.nest.z, 0.6); return; }
  }
  if (g.hurt) {
    let c = null, cv = -1e9; for (const l of S.lamps) if (l.lit ? l.burn > 6 : l.cool < 2) { const d = hyp(l.x - g.x, l.z - g.z), v = (l.lit ? 26 : 8 + l.prog * 10) - d * 0.6 - Math.max(0, 17 - far(l)) * 2.2 + (b.lamp === l.id ? 5 : 0); if (v > cv) { cv = v; c = l; } }
    if (c && cv > -14) { b.lamp = c.id; if (c.lit) go(S, g, b, 'heal', c.x, c.z, 3.2, c); else go(S, g, b, 'lamp', c.x, c.z, 2.0, c); return; }
  }
  b.lamp = -1;
  if (g.jar < 1) { let j = null, jv = 22 + b.skill * 14; for (const q of S.jars) if (q.on && !frozen(S, q, 14)) { const d = hyp(q.x - g.x, q.z - g.z) + Math.max(0, 14 - far(q)) * 2; if (d < jv) { jv = d; j = q; } } if (j) { go(S, g, b, 'jar', j.x, j.z, 0.3); return; } }
  // раненым рядом нужен свет: зажечь, пока чудовище далеко
  if (free.some((q) => q.hurt)) { let c = null, cv = 0; for (const l of S.lamps) if (!l.lit && l.cool < 2) { const d = hyp(l.x - g.x, l.z - g.z), team = free.filter((q) => q.brain?.lamp === l.id).length, v = 20 + b.brave * 14 - d - team * 14 - Math.max(0, 24 - far(l)) * 2; if (v > cv) { cv = v; c = l; } } if (c && kd > 20) { b.lamp = c.id; go(S, g, b, 'lamp', c.x, c.z, 2.0, c); return; } }
  // «Заражение»: горящая лампа торопит утро и вяжет чудовищам ноги, но выдаёт того, кто её зажёг. За неё берутся смелые, когда рядом чисто
  if (S.pack && kd > 18 && S.litCount < 3 && b.brave > 0.45) { let c = null, cv = 0; for (const l of S.lamps) if (!l.lit && l.cool < 1 && !frozen(S, l, 25)) { const d = hyp(l.x - g.x, l.z - g.z), team = free.filter((q) => q.brain?.lamp === l.id).length, v = 14 + b.brave * 22 + l.prog * 12 - d - team * 16 - Math.max(0, 24 - far(l)) * 2 + (b.obj === l ? 5 : 0); if (v > cv) { cv = v; c = l; } } if (c) { b.lamp = c.id; go(S, g, b, 'lamp', c.x, c.z, 2.0, c); return; } }
  if (fixer(S, g, b, far, kd)) return; if (duty(S, g, b, far)) return;
  // затаиться: место в траве или за углом, подальше от чудовища и от других
  if (b.mode === 'lurk' && b.goal && S.t < b.until && !(k && age < 3 && kd < 13 && !S.map.grassAt(g.x, g.z))) return;
  let best = null, bs = -1e9; const test = (s, w) => { const d = hyp(s.x - g.x, s.z - g.z); if (d > 40 || frozen(S, s, 22)) return; let v = w - d * 0.45 + Math.min(34, far(s)) * 1.1 + S.R() * 14; for (const o of free) if (hyp(o.x - s.x, o.z - s.z) < 6) v -= 9; if (v > bs) { bs = v; best = s; } }; nests(S, g, (s) => test(s, 12 * b.skill - 4));
  for (let i = (S.R() * 7) | 0; i < S.nav.hides.length; i += 7) test(S.nav.hides[i], 13 * b.skill); for (let i = (S.R() * 2) | 0; i < S.nav.spots.length; i += 2) test(S.nav.spots[i], 0);
  if (best) { b.mode = 'lurk'; b.until = S.t + 7 + hyp(best.x - g.x, best.z - g.z) / G.run + S.R() * 7; b.reach = 0.6; b.nestC = best.c || null; setPath(S, b, g, best.x, best.z, true); }
}

// Кто чинит провода. Идёт один, самый смелый из тех, кто ближе, и только если чудовище не у самого щита. К щиту, который оно только что порвало, сразу не лезут: оно ещё там.
// Услышал его рядом - бросил и убежал, скрученное остаётся. Потом к этому щиту вернётся он же или другой
function fixer(S, g, b, far, kd) {
  const w = S.wires; if (!w?.dark || g.hurt || S.mon.hid || S.t < (b.offWire || 0)) { if (b.mode === 'mend') b.mode = 'idle'; return false; }
  let c = null, cv = 0; for (const s of S.map.shields) if (w.cut[s.id]) {
    const d = hyp(s.x - g.x, s.z - g.z), mine = b.mode === 'mend' && b.obj === s, team = S.g.filter((o) => o !== g && prey(o) && ((o.brain?.mode === 'mend' && o.brain.obj === s) || (o.focus?.o === s && o.acting > 0))).length, near = far(s);
    const v = 16 + b.brave * 26 + w.fix[s.id] * 22 - d * 0.5 - team * 24 - Math.max(0, 24 - near) * 2.2 - Math.max(0, 9 - (S.t - w.at[s.id])) * 3 + (mine ? 12 : 0); if (v > cv) { cv = v; c = s; }
  }
  if (!c || kd < 11) { if (b.mode === 'mend') { b.mode = 'idle'; b.offWire = S.t + 6 + (1 - b.brave) * 12; } return false; }
  go(S, g, b, 'mend', c.x + c.nx * 0.72, c.z + c.nz * 0.72, 0.3, c); return true;
}
// Дежурный у пульта. Идёт туда один, когда чудовище далеко от поста, и следит за стеной мониторов: она показывает почти весь пол, так что чудовище он видит честно.
// Закрывает, только если посчитал, что закрытие отрежет чудовище от людей. Считает по тому, что видел полсекунды назад, поэтому иногда запирает и своих.
// Пока жив игрок-человек, боты оставляют ему последний заряд.
const spare = (S) => { const h = S.g[S.human]; return S.lock.left - (h && !h.bot && prey(h) ? 1 : 0) > 0; };
function duty(S, g, b, far) {
  const P = S.map.post; if (!P || !S.lock || blind(S) || !(spare(S) && S.lock.left > 0) || g.hurt || S.t < (b.offDuty || 0) || S.mon.hid) return false; const at = { x: P.x1 + 0.45, z: P.z - 0.6 }, d = hyp(at.x - g.x, at.z - g.z);
  if (b.mode !== 'duty') { if (d > 46 || b.skill + b.brave < 0.75 || far(at) < 22 || S.g.some((o) => o !== g && prey(o) && (o.brain?.mode === 'duty' || o.watch))) return false; b.since = S.t; b.eyes = null; }
  if (S.t - b.since > 50) { b.offDuty = S.t + 40; return false; }
  go(S, g, b, 'duty', at.x, at.z, 0.35); return true;
}
function console_(S, g, b, I, dt) {
  const P = S.map.post, m = S.mon; if (b.mode !== 'duty' || blind(S) || g.hid || hyp(P.x1 + 0.45 - g.x, P.z - 0.6 - g.z) > 0.7 || b.fear > 0) { if (g.watch && g.bot) g.watch = null; return false; }
  I.mx = I.mz = 0; I.act = I.sprint = false; g.watch ||= { t: 0, hurt: g.hurt || 0 }; b.path = null; b.peep = (b.peep || 0) - dt; if (b.peep > 0) return true; b.peep = 0.45 + (1 - b.skill) * 0.5;
  // что было на экранах в прошлый взгляд: по этому он и решает
  const was = b.eyes, now = { m: { x: m.x, z: m.z }, run: m.chasing, g: S.g.filter((o) => o !== g && prey(o)).map((o) => ({ x: o.x + o.vx * 0.9, z: o.z + o.vz * 0.9, id: o.id, d: hyp(o.x - m.x, o.z - m.z) })) }; b.eyes = now; if (!was || !armed(S) || !spare(S) || m.sleep > 0 || !now.g.length) return true;
  const near = now.g.filter((o) => o.d < 16); if (!near.length || !(was.run || m.grab)) return true; let z = -1, v = 0.5;
  const me = { x: g.x, z: g.z, me: true }, ahead = { x: m.x + m.vx * 0.5, z: m.z + m.vz * 0.5 }; for (let i = 0; i < ZONES.length; i++) { const c = cut(S, i, ahead, [...now.g, me]); if (!c) continue; const w = near.filter((o) => c.out.includes(o)).length - c.inside.length * 1.4 - Math.max(0, c.area - 500) / 900; if (w > v) { v = w; z = i; } }
  if (z >= 0) { I.lock = z; b.offDuty = S.t + 25; }
  return true;
}
function go(S, g, b, mode, x, z, reach, obj) {
  const fresh = b.mode !== mode || !b.goal || hyp(b.goal.x - x, b.goal.z - z) > 1 || S.t - b.repath > 3 || (!b.path && S.t - b.repath > 0.6);
  b.mode = mode; b.reach = reach; b.obj = obj;
  if (fresh) setPath(S, b, g, x, z, true);
}

function act(S, g, b, I, dt, md) {
  const m = S.mon;
  I.act = false; I.sprint = false; I.sneak = false;
  if (b.wait > 0) { b.wait -= dt; I.mx = I.mz = 0; return; }

  if (b.mode === 'hide') {
    I.mx = I.mz = 0; I.sneak = true; b.hide -= dt;
    if (b.hide <= 0 || (md < 2.6 && m.chasing)) { b.mode = 'idle'; b.fear = 0; b.think = 0; }
    return;
  }
  const near = b.goal ? hyp(b.goal.x - g.x, b.goal.z - g.z) : 99; if (S.doors.length) shutters(S, g, b, I);
  if (b.nestC && near < 0.75 && (b.mode === 'lurk' || b.mode === 'flee') && g.ground && g.roll <= 0 && !(g.daze > 0) && !(md < 9 && gardenerSees(S, g))) { const c = b.nestC; if (edge(c, g.x, g.z).d < 0.9) { b.until = S.t + 9 + S.R() * 5; b.gone = 0; I.mx = I.mz = 0; enter(S, g, c); return; } b.nestC = null; }
  if (b.mode === 'stalk' || b.mode === 'check') { const o = b.obj, d = near2(o, g), q = b.mode === 'check'; if (d < (q ? 1.5 : b.reach)) { I.mx = I.mz = 0; return; } follow(S, g, b, I); const w = q ? (d < 5 ? 0.42 : 0.62) : d < 6 ? 0.5 : 1; I.mx *= w; I.mz *= w; if (!q) I.sprint = d > 14 && g.stamina > 50; return; }
  if ((b.mode === 'lurk' && (near < 1.2 || !b.path || b.pi >= b.path.length)) || (b.mode === 'heal' && near < b.reach + 0.6)) { I.mx = I.mz = 0; I.sneak = true; return; }
  if (b.mode === 'mend' && g.focus?.k === 'mend' && g.focus.o === b.obj && near < 0.6) { I.mx = I.mz = 0; I.act = true; return; }
  if ((b.mode === 'rescue' || b.mode === 'lamp') && near < b.reach + 0.35 && g.focus && g.focus.o === b.obj) { I.mx = I.mz = 0; I.act = true; }
  else {
    const done = follow(S, g, b, I);
    if (done && b.mode === 'flee' && b.toHide && S.map.grassAt(g.x, g.z)) { b.mode = 'hide'; b.hide = 2.5 + S.R() * 3; return; }
    if (done && near > b.reach) b.repath = -9;
  }
  const seen = md < 30 && b.know?.sure && S.t - b.know.t < 0.5;
  if (b.mode === 'flee') {
    I.sprint = md < 17 || m.chasing;
    // вентиль по пути: отсечь погоню паром
    if (g.focus?.k === 'valve' && md > 4.5 && md < 15 && S.R() < b.skill) { I.act = true; I.mx = I.mz = 0; }
    if (md < 4.2 && m.chasing && g.stamina > 45 && g.rollCd <= 0 && S.R() < dt * 2.2 * b.skill) I.roll = true;   // дышит в спину: прыжок с кувырком отрывает на пару метров
    // зигзаг, чтобы бросок ушёл мимо
    if (md < 7 && m.cd <= 0) { const w = Math.sin(S.t * 5.5 + g.id * 2) * 0.55 * b.sideways, x = I.mx; I.mx += I.mz * w; I.mz -= x * w; }
  } else if (b.mode === 'home') I.sprint = g.stamina > (g.cold > 0.1 ? 12 : 60);
  else if (b.mode === 'rescue') I.sprint = g.stamina > 45 && md > 14;
  else if (g.stamina > 82 && md > 32) I.sprint = true;
  if (!I.sprint && b.mode !== 'flee' && md < 17 && !seen && b.know && !I.act && m.sleep <= 0) I.sneak = b.skill > 0.6 && md > 5;

  // --- бросок соли с упреждением ---
  if (g.jar > 0 && !g.bit && g.throwCd <= 0 && m.stun <= 0 && m.tough <= 0 && m.sleep <= 0 && md > 2.5 && md < 11 && m.chasing && gardenerSees(S, g)) {
    b.aim += dt;
    if (b.aim > 0.32 - b.skill * 0.2) {
      b.aim = 0;
      if (S.R() < 0.35 + b.skill * 0.5) {
        const t = md / 18, e = (1 - b.skill) * 0.22, tx = m.x + m.vx * t * 0.85, tz = m.z + m.vz * t * 0.85;
        I.yaw = Math.atan2(tx - g.x, tz - g.z) + (S.R() - 0.5) * e; I.pitch = 0.01 * md - 0.05; I.throw = true;
      }
    }
  } else b.aim = 0;

  // --- застрял ---
  b.stuck += dt;
  if (b.stuck > 0.6) {
    const moved = hyp(g.x - b.lx, g.z - b.lz);
    if (moved < 0.35 && !I.act && (I.mx || I.mz)) { I.jump = true; b.path = null; b.repath = -9; b.think = 0; if (S.R() < 0.4) { I.roll = true; I.mx = S.R() - 0.5; I.mz = S.R() - 0.5; } }
    b.stuck = 0; b.lx = g.x; b.lz = g.z;
  }
}

// ---------------------------------------------------------------- Ночецвет
export function monsterBrain(S) {
  return { mode: 'patrol', think: 0, see: {}, target: -1, last: null, path: null, pi: 0, goal: null, repath: 0, search: 0, pts: [], avoid: null, stuck: 0, lx: 0, lz: 0, heard: -1, skip: {}, tired: {}, since: 0 };
}

export function thinkMonster(S, dt) {
  const m = S.mon, b = m.brain, I = m.in, D = m.from === undefined || m.chief ? S.diff : S.kin, pack = S.mons.length > 1;
  m.trot = b.mode === 'patrol' && drawn(S, b) && !S.finale && hyp(S.g[S.human].x - m.x, S.g[S.human].z - m.z) > 30;   // далеко: рысью через двор, вблизи снова крадётся
  I.lunge = I.act = I.sense = I.grab = false; m.stoop = Math.max(0, (m.stoop || 0) - dt * 2.2);
  if (m.grab) return carry(S, m, b, I);
  if (m.sleep > 0 || m.stun > 0 || m.eat > 0) { I.mx = I.mz = 0; return; }

  // --- зрение с разгоном внимания: мелькнул - не значит замечен ---
  const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
  let best = null, bs = 1e9;
  for (const g of S.g) {
    const d = hyp(g.x - m.x, g.z - m.z), dot = ((g.x - m.x) * fx + (g.z - m.z) * fz) / (d || 1);
    const vis = prey(g) && (dot > 0.25 || d < 5 || (b.target === g.id && dot > -0.3)) && canSee(S, g) && !(d > 20 && dark(S, g));
    let a = b.see[g.id] || 0;
    a = vis ? Math.min(1, a + dt / D.react * (d < 8 ? 2 : d < 18 ? 1 : 0.55) * (g.sneak ? 0.55 : 1) * (dark(S, g) ? 0.6 : 1)) : Math.max(0, a - dt * 0.7);
    b.see[g.id] = a;
    if (vis && a >= 1 && g.hid) { if (g.hid.ph !== 'out') { b.saw = { c: g.hid.c, t: S.t }; if (g.hid.ph === 'on') { if (b.mode !== 'inspect' || !b.sure) inspect(S, m, b, g.hid.c, true); continue; } } }
    if (m.trot && g.id !== S.human && d > 9) continue;   // бежит к живому человеку: на дальнюю чужую добычу не сворачивает
    if (vis && a >= 1 && !(b.tired[g.id] > S.t && d > 5) && !(b.spare?.[g.id] > S.t) && !(S.big && S.t - m.fedAt < S.kill.sated && d > 4)) {
      const s = d - (b.target === g.id ? 5 : 0) + (g.imm > 0 ? 9 : 0) + (g.jar ? 1.5 : 0) - (g.stamina < 25 ? 3 : 0) - (g.acting > 0 ? 3 : 0) + (pack ? rivals(S, m, g, d) * 7 : 0);
      if (s < bs) { bs = s; best = g; }
    }
  }
  if (b.mode === 'chase' && !best && S.g[b.target].bit) { b.mode = 'patrol'; b.target = m.target = -1; b.path = null; }
  if (best) {
    if (b.mode !== 'chase' || b.target !== best.id) { b.since = S.t; if (pack) call(S, m, best); }
    // погоня затянулась: этот слишком ловок, есть добыча проще
    else if (S.t - b.since > (S.kill?.give || 13)) { b.tired[best.id] = S.t + 9; b.since = S.t; }
    b.mode = 'chase'; b.target = best.id; m.target = best.id;
    b.last = { x: best.x, z: best.z, vx: best.vx, vz: best.vz, t: S.t };
  } else if (b.mode === 'chase' && S.t - b.last.t > 0.35) {
    // пропал прямо у верстака или ящика: деться ему больше некуда
    const w = S.gear && S.g[b.target].hid; if (w && ((b.saw?.c === w.c && S.t - b.saw.t < 2.5) || (edge(w.c, b.last.x, b.last.z).d < 1.6 && S.Ri() < 0.55))) { inspect(S, m, b, w.c, true); return; }
    // потерял: бежит туда, где жертва должна оказаться через секунду
    const l = b.last, e = 1.1 * D.aim;
    b.mode = 'hunt'; b.target = m.target = -1; b.search = D.search * (S.kill ? 0.6 : 1);
    route(S, b, l.x + l.vx * e, l.z + l.vz * e);
  }

  // --- в него попали: идёт туда, откуда прилетело ---
  if (m.struck > S.t - 0.05 && b.mode !== 'chase') { const g = S.g[m.struckBy]; m.struck = 0; if (g) { b.mode = 'hunt'; b.search = D.search; b.heard = S.t; route(S, b, g.x, g.z); } }
  // --- слух ---
  if (b.mode !== 'chase') for (const n of S.noises) {
    if (n.t <= b.heard || n.id === m.id || (n.id >= 0 && n.id < 100 && S.g[n.id].bit)) continue;
    // брошенная вещь обманывает, но не бесконечно: с каждым разом чудовище верит стуку меньше
    if (n.bait && S.t - (b.foolT || 0) > 40) b.fool = 0; const d = hyp(n.x - m.x, n.z - m.z), r = n.r * D.hear * (n.bait ? 0.72 ** (b.fool || 0) : 1);
    if (d < r) {
      if (pack && (n.id > 100 || S.mons.filter((o) => o !== m && o.sleep <= 0 && hyp(n.x - o.x, n.z - o.z) < d).length > 1)) continue;   // на шум идут двое ближайших, остальные ищут дальше
      const loud = 1 - d / r;
      // звук идёт из-под верстака или из ящика: туда и заглянет
      if (S.gear && b.mode === 'inspect' && b.sure) { b.heard = n.t; continue; } if (S.gear && n.id >= 0 && n.id < 100 && S.g[n.id]?.hid && loud > 0.12) { b.heard = n.t; const c = S.g[n.id].hid.c; if (b.mode !== 'inspect' || b.cover !== c) inspect(S, m, b, c, loud > 0.55); else if (loud > 0.55) b.sure = true; continue; }
      if (drawn(S, b) && n.id !== S.human && loud < 0.6) continue;   // уже идёт к живому человеку: дальний чужой шум его не сманит
      if (b.mode === 'patrol' || b.mode === 'smash' || loud > 0.35) {
        if (b.mode === 'smash' && d > 9) continue; if (b.mode === 'wire' && d > 10 && hyp(b.box.x - m.x, b.box.z - m.z) < 20) continue;   // почти дошло до щита: дальний шум подождёт
        const e = (1 - loud) * 5 / D.hear;
        if (n.bait) { b.fool = (b.fool || 0) + 1; b.foolT = S.t; } b.heard = n.t; b.mode = 'hunt'; b.search = D.search * (S.kill ? 0.45 : 0.7); route(S, b, n.x + (S.R() - 0.5) * e, n.z + (S.R() - 0.5) * e);
      }
    }
  }

  if (S.finale && b.mode !== 'chase' && !(S.t < b.scent) && !S.big) {   // в усадьбе их слишком много, чтобы ещё и чуять всех сразу
    b.scent = S.t + 0.6; let c = null, cd = 1e9; for (const g of S.g) if (prey(g)) { const d = hyp(g.x - m.x, g.z - m.z) - (g.hurt ? 8 : 0) + (b.tired[g.id] > S.t ? 25 : 0) + (pack ? rivals(S, m, g, hyp(g.x - m.x, g.z - m.z)) * 14 : 0); if (d < cd) { cd = d; c = g; } }
    if (c) { b.mode = 'hunt'; b.search = 1; route(S, b, c.x, c.z); }
  }
  b.think -= dt;
  if (b.think <= 0) { b.think = 0.14; plan(S, m, b, D); }

  if (b.mode === 'inspect') peer(S, m, b, I, dt);
  else if (b.mode === 'wire') { const s = shield(S, m); if (s && s === b.box) { I.act = true; I.mx = I.mz = 0; } else if (S.wires.cut[b.box.id] || walk(S, m, b, I)) { if (S.wires.cut[b.box.id]) b.wireAt = S.t + 15 + 17 * S.Ri(); b.mode = 'patrol'; b.path = null; } }
  else if (b.mode === 'chase') {
    const t = S.g[b.target], d = hyp(t.x - m.x, t.z - m.z);
    if (S.nav.straight(S.nav.big, m, t)) { b.path = null; const k = pack && d > 6 && rivals(S, m, t, d) ? Math.min(1.5, d / 9) : Math.min(0.5, d / 24) * D.aim; to(I, m, t.x + t.vx * k, t.z + t.vz * k); }
    else walk(S, m, b, I);
    if (S.pilot && m.wind > 0) I.yaw = aimAssist(S, Math.atan2(t.x - m.x, t.z - m.z));
    grapple(S, m, b, I, t, d);
    if (!I.grab && !(m.reach > 0) && !(b.pair && S.t - b.since < 6) && d < (S.pilot ? 5.2 : 7.4) && m.cd <= 0 && Math.abs(t.y - m.y) < 1.6 && t.imm <= 0) {
      const k = ((t.bot || S.pilot ? K.wind : S.diff.live.wind) + d / K.lungeSpeed) * D.aim, tx = t.x + t.vx * k, tz = t.z + t.vz * k, dd = hyp(tx - m.x, tz - m.z);
      const patient = t.roll > 0 || t.ifr > 0;     // переждать кувырок
      if (dd < 7.6 && !patient && clearDash(S, m, tx, tz)) { I.yaw = Math.atan2(tx - m.x, tz - m.z) + (S.R() - 0.5) * (1 - D.aim) * 0.35; I.lunge = true; }
    }
  } else if (b.mode === 'smash') {
    const l = b.lamp;
    if ((!l.lit && l.prog < 0.15) || !l) { b.mode = 'patrol'; b.path = null; }
    else if (m.focus === l) { I.act = true; I.mx = I.mz = 0; }
    else walk(S, m, b, I);
  } else {
    const done = walk(S, m, b, I);
    if (S.kill && m.senseCd <= 0 && (b.mode === 'patrol' || S.finale)) I.sense = true;
    if (b.mode === 'hunt') {
      if (m.senseCd <= 0 && S.R() < 0.02) I.sense = true;
      if (done) {
        b.search -= dt; I.mx = I.mz = 0; m.yaw += Math.sin(S.t * 1.7) * dt * 2.4;
        if (S.gear && b.search > 0 && S.Ri() < dt * 1.6) { const c = suspect(S, m, b); if (c) { inspect(S, m, b, c, false); return; } }
        if (b.search > 0 && S.R() < dt * 1.3) {
          // обшаривает укрытия поблизости, начиная с травы
          let c = null, cv = 1e9;
          for (const h of S.nav.hides) { const d = hyp(h.x - m.x, h.z - m.z); if (d > 3 && d < 13) { const v = d + S.R() * 9; if (v < cv) { cv = v; c = h; } } }
          if (!c) { const n = S.nav.spots.filter((s) => { const d = hyp(s.x - m.x, s.z - m.z); return d > 4 && d < 14; }); c = n[(S.R() * n.length) | 0]; }
          if (c) route(S, b, c.x, c.z);
        }
        if (b.search <= 0) { b.mode = 'patrol'; b.path = null; }
      }
    }
  }

  // --- чутьё корней выдаёт тех, кто шумит далеко ---
  if (m.sense > K.senseTime - 0.05) {
    let c = null, cd = 1e9;
    for (const g of S.g) if (heard(S, g)) { const d = hyp(g.x - m.x, g.z - m.z) - (g.hurt ? 10 : 0) - (g.id === S.human && drawn(S, b) ? RULES.live.ear : 0); if (d < cd) { cd = d; c = g; } }
    if (c && b.mode !== 'chase') { b.mode = 'hunt'; b.search = D.search * (S.kill ? 0.5 : 1); route(S, b, c.x, c.z); }
  }

  // дорогу перегородила штора: отодрать, если путь ведёт сквозь неё
  if (m.gate && m.eat <= 0 && m.lunge <= 0 && m.wind <= 0) { const d = m.gate, p = b.path; let on = false; if (p) for (let i = b.pi; i < Math.min(p.length, b.pi + 6); i++) if (S.map.gate[cellOf(S, p[i].x, p[i].z)] === d) on = true; if (on) { I.act = true; I.lunge = false; I.mx = I.mz = 0; b.till = (b.till || 0) + dt; } }
  b.stuck += dt;
  if (b.stuck > 0.8) {
    if (hyp(m.x - b.lx, m.z - b.lz) < 0.4 && (I.mx || I.mz) && !I.act) { b.path = null; b.repath = -9; if (b.mode !== 'chase') b.mode = 'patrol'; }
    b.stuck = 0; b.lx = m.x; b.lz = m.z;
  }
}

// Затишье у живого человека затянулось. Усадьба велика, дорога съедает секунды, поэтому там порог ниже
const lulled = (S) => !(S.t < S.calm) && (S.lull || 0) > (S.big ? RULES.live.lullBig + RULES.live.herd * Math.max(0, S.mons.length - S.kill.hosts) : RULES.live.lull);
// Кого послать в затишье: ближайшее к живому человеку чудовище из тех, что никого не гонят, не несут и не едят
function idle(S) { const g = S.g[S.human]; let c = null, cd = 1e9; for (const m of S.mons) { const k = m.brain.mode; if (!m.bot || m.hid || m.sleep > 0 || m.stun > 0 || m.eat > 0 || m.grab || k === 'chase' || k === 'inspect') continue; const d = hyp(m.x - g.x, m.z - g.z); if (d < cd) { cd = d; c = m; } } return c; }
// Чудовище, которое в затишье повернуло к живому человеку
const drawn = (S, b) => S.human >= 0 && b.pulled === S.human && lulled(S);
// Сколько чудовищ уже гонит этого человека и ближе к нему: второй не бежит след в след, а срезает путь или берёт другого
const rivals = (S, m, g, d) => { let n = 0; for (const o of S.mons) if (o !== m && o.brain.target === g.id && o.brain.mode === 'chase' && hyp(o.x - g.x, o.z - g.z) < d) n++; return n; };
// Зов: двое ближайших без добычи идут туда, где человек окажется через полторы секунды
// ---- обыск укрытий. Чудовище не знает, где человек: оно проверяет места, куда человек влез бы, начиная с ближних к тому месту, где его потеряло
function suspect(S, m, b) {
  const at = b.last && S.t - b.last.t < 14 ? b.last : m; let c = null, bs = 1e9; b.looked ||= {}; for (const q of nearCovers(S, at.x, at.z, 8)) { if (S.t - (b.looked[q.id] ?? -99) < 45) continue; const v = edge(q, at.x, at.z).d + edge(q, m.x, m.z).d * 0.4 + S.Ri() * 7; if (v < bs) { bs = v; c = q; } } return c;
}
function inspect(S, m, b, c, sure) {
  b.mode = 'inspect'; b.cover = c; b.sure = sure; b.look = 0; b.target = m.target = -1; let p = null, bs = 1e9; const near = S.g.find((g) => !g.bot && g.hid?.c === c), at = sure && near ? near : b.last && S.t - b.last.t < 14 ? b.last : m;
  for (const a of c.at) { if (!a.s) continue; const v = hyp(a.x - at.x, a.z - at.z) + hyp(a.x - m.x, a.z - m.z) * 0.35; if (v < bs) { bs = v; p = a; } } b.stand = p; route(S, b, p.s.x, p.s.z, m); b.till = S.t + (sure ? 3.5 : 3) + Math.min(9, (b.path?.length || 0) / 4);   // идёт столько, сколько нужно дойти
}
// подходит, наклоняется и смотрит. Нашло - тянет руку и тащит
function peer(S, m, b, I, dt) {
  const c = b.cover, p = b.stand, d = hyp(p.x - m.x, p.z - m.z), end = () => { b.looked ||= {}; b.looked[c.id] = S.t; b.mode = 'hunt'; b.search = Math.max(b.search || 0, 1.2) - 0.4; b.path = null; b.stand = null; };
  if (S.t > b.till) return end(); if (!reach(S.map, c, p, m)) { if (walk(S, m, b, I)) { if (hyp(p.s.x - m.x, p.s.z - m.z) > 2.6) end(); else to(I, m, p.s.x, p.s.z); } return; }
  I.mx = I.mz = 0; const f = Math.atan2(p.x - p.nx - m.x, p.z - p.nz - m.z), q = Math.atan2(Math.sin(f - m.yaw), Math.cos(f - m.yaw)); m.yaw += q * Math.min(1, dt * 6); b.look += dt; b.stuck = 0; b.lx = m.x; b.lz = m.z; m.stoop = Math.min(1, m.stoop + dt * (b.sure ? 6.2 : 4.6)); if (b.look > 0.2 && !b.told) { b.told = true; S.emit({ t: 'sniff', m: m.id, x: m.x, y: 1.2, z: m.z, k: c.k }); }
  const g = S.g.find((o) => o.hid?.ph === 'on' && o.hid.c === c && prey(o));
  if (g && b.look > (b.sure ? 0.5 : under(c) ? 0.75 : 1.05)) {
    const far = hyp(g.x - p.x, g.z - p.z), quiet = g.hid.hush && !g.torch?.on, found = b.sure || (under(c) ? far < (quiet ? 1.15 : 2.3) : c.k === 'hay' ? !quiet || far < 1.2 : true);
    if (found && S.map.arm(m.x, m.y + 1.3, m.z, p.x, 1.3, p.z) && hyp(g.x - m.x, g.z - m.z) < 2.75 && g.imm <= 0) { b.told = false; b.mode = 'hunt'; b.search = 1; b.stand = null; m.stat.catches++; m.fedAt = S.t; seize(S, m, g, 'hide'); return; }
    if (found && b.look > 1.6) { b.stand = c.at.filter((o) => o.s).reduce((a, o) => (hyp(o.x - g.x, o.z - g.z) < hyp(a.x - g.x, a.z - g.z) ? o : a)); route(S, b, b.stand.s.x, b.stand.s.z, m); b.look = 0; b.sure = true; }
  }
  if (b.look > (b.sure ? 2.6 : 1.5)) { b.told = false; end(); }
}
// ---- хват за голову: берёт, когда добыча под рукой, а рядом есть в кого её швырнуть. Одного хватает реже: тогда проще укусить
function grapple(S, m, b, I, t, d) {
  b.pair = false;
  if (!S.kill || (m.clutchCd || 0) > 0 || m.grab || m.reach > 0 || d > 5.5 || t.ifr > 0 || t.imm > 0 || t.down > 0 || t.flung) return;
  const pair = S.g.some((o) => o !== t && prey(o) && !o.hid && hyp(o.x - m.x, o.z - m.z) < GRAB.range + 2 && S.map.arm(m.x, 1.6, m.z, o.x, o.y + 1.1, o.z));
  if (b.gp?.g !== t || S.t - b.gp.t > 2.5 || pair !== b.gp.pair) b.gp = { g: t, t: S.t, pair, on: S.R() < (pair ? 0.85 : other(S, m, t) ? 0.22 : 0.05) }; b.pair = b.gp.on;   // решает один раз на подход, а не каждый такт
  const f = hyp(m.vx, m.vz) || 1, ahead = ((t.x - m.x) * m.vx + (t.z - m.z) * m.vz) / f / (d || 1), gain = f - (t.vx * m.vx + t.vz * m.vz) / f;
  if (b.gp.on && ahead > 0.7 && d - gain * GRAB.wind * 1.3 < GRAB.reach - 0.25 && d < GRAB.reach + 1.4) I.grab = true;
}
// кого ещё оно чует неподалёку: к нему и понесёт того, кого держит за голову
function other(S, m, g, far = GRAB.carry) { let o = null, bd = far; for (const q of S.g) if (q !== g && prey(q) && !q.hid) { const d = hyp(q.x - m.x, q.z - m.z); if (d < bd) { bd = d; o = q; } } return o; }
// держит за голову: разворачивается к следующему и швыряет, когда тот на линии. Никого не видно, но кто-то близко - несёт ношу туда
function brandish(S, m, b, I, h) {
  let o = null, bd = 1e9; for (const q of S.g) if (q.id !== h.g && prey(q) && !q.hid) { const d = hyp(q.x - m.x, q.z - m.z); if (d < 18 && d < bd && S.map.arm(m.x, 1.6, m.z, q.x, q.y + 1.1, q.z)) { bd = d; o = q; } }
  if (o) { const k = Math.min(0.5, bd / GRAB.speed); to(I, m, o.x + o.vx * k, o.z + o.vz * k); h.go = h.t > (h.live ? 1.1 : 0.4) && target(S, m, m.yaw, 0.94) === o && bd < 10.5; } else if ((o = other(S, m, S.g[h.g])) && (h.t < 1 || b.near === o)) { b.near = o; if (!b.path || S.t - b.repath > 0.35) route(S, b, o.x, o.z, m); walk(S, m, b, I); h.go = false; } else { I.mx = I.mz = 0; h.go = h.t > (h.live ? 1.6 : 0.8); }
}
// ---- с добычей в лапах: прочь от света и от людей, туда, где никто не помешает
function carry(S, m, b, I) {
  const h = m.grab, g = S.g[h.g]; b.mode = 'hunt'; b.search = h.k === 'head' ? 2 : 0.5; b.target = m.target = -1; if (h.k === 'head') { b.last = { x: g.x, z: g.z, vx: 0, vz: 0, t: S.t }; return brandish(S, m, b, I, h); } if (h.ph !== 'hold' && h.ph !== 'shift') { I.mx = I.mz = 0; return; }
  if (!h.path) { h.path = true; let c = null, bs = -1e9; const R = S.Ri, L = S.nav.spots; for (let i = (R() * 3) | 0; i < L.length; i += 3) { const q = L[i], d = hyp(q.x - m.x, q.z - m.z); if (d < 6 || d > 20) continue; let v = R() * 5 - Math.abs(d - 12) * 0.5; for (const l of S.lamps) if (l.lit) v -= Math.max(0, 11 - hyp(l.x - q.x, l.z - q.z)); for (const o of S.g) if (o !== g && o.state === 'free') v -= Math.max(0, 7 - hyp(o.x - q.x, o.z - q.z)) * 0.8; if (v > bs) { bs = v; c = q; } } b.path = null; if (c) route(S, b, c.x, c.z, m); }
  if (b.path) walk(S, m, b, I); else I.mx = I.mz = 0;
}
function call(S, m, g) {
  const L = S.mons.filter((o) => o !== m && o.bot && o.sleep <= 0 && o.stun <= 0 && o.eat <= 0 && o.brain.mode !== 'chase' && !(S.t < o.brain.busy) && hyp(o.x - g.x, o.z - g.z) < S.kill.pack).sort((p, q) => hyp(p.x - g.x, p.z - g.z) - hyp(q.x - g.x, q.z - g.z)).slice(0, 2);
  L.forEach((o, i) => { const e = 1.5 + i * 0.8, s = i ? 6 : -6, l = hyp(g.vx, g.vz) || 1; o.brain.mode = 'hunt'; o.brain.search = 1.5; o.brain.busy = S.t + 2.5; o.brain.heard = S.t; route(S, o.brain, g.x + g.vx * e - g.vz / l * s, g.z + g.vz * e + g.vx / l * s, o); });
}

function clearDash(S, m, x, z) {
  const d = hyp(x - m.x, z - m.z), n = Math.ceil(d / 0.5);
  for (let i = 1; i <= n; i++) if (S.map.gate?.[cellOf(S, m.x + (x - m.x) * i / n, m.z + (z - m.z) * i / n)]?.y < GATE.beast || S.nav.cellTop[cellOf(S, m.x + (x - m.x) * i / n, m.z + (z - m.z) * i / n)] > m.y + 1.3) return false;
  return true;
}
function to(I, m, x, z) { const dx = x - m.x, dz = z - m.z, d = hyp(dx, dz) || 1; I.mx = dx / d; I.mz = dz / d; I.yaw = Math.atan2(dx, dz); }
function route(S, b, x, z, m = S.mon) { b.to = { x, z }; b.path = S.nav.path(S.nav.big, m.x, m.z, Math.max(3, Math.min(S.map.W - 4, x)), Math.max(3, Math.min(S.map.H - 4, z)), S.doors.length ? (cx, cz) => (S.map.gate[cellOf(S, cx, cz)]?.barred ? (S.map.gate[cellOf(S, cx, cz)].lk ? 48 : 22) : 0) : null, !!S.doors.length); b.pi = 0; b.repath = S.t; }

function walk(S, m, b, I) {
  if (!b.path || b.pi >= b.path.length) { I.mx = I.mz = 0; return true; }
  const p = b.path;
  while (b.pi < p.length && hyp(p[b.pi].x - m.x, p[b.pi].z - m.z) < 0.75) b.pi++;
  if (b.pi >= p.length) { I.mx = I.mz = 0; return true; }
  let t = b.pi;
  for (let k = Math.min(p.length - 1, b.pi + 9); k > b.pi; k -= 2) if (S.nav.straight(S.nav.big, m, p[k])) { t = k; break; }
  if (S.gear || m.grab || b.mode === 'inspect') b.pi = t;   // срезал по прямой - пропущенные точки уже позади. Иначе за углом оно видит их снова, возвращается и мечется на месте
  to(I, m, p[t].x, p[t].z);
  return false;
}

// Когда гасить свет. Рвать можно сколько угодно, но дорога до щита - это время, за которое люди уходят. Поэтому идёт к нему, когда след остыл и щит недалеко.
// Темнота и так зовёт людей к порванному щиту: изредка проверяет, не чинит ли его кто
function dim(S, m, b) {
  const w = S.wires; if (!w || !S.kill || S.finale || !(b.mode === 'patrol' || (b.mode === 'hunt' && S.t - b.heard > 3 && S.t - (b.last?.t ?? -99) > 3.5))) return false;
  b.wireAt ??= S.t + 16 + S.Ri() * 24; if (S.t < b.wireAt) return false; let c = null, cd = 56; for (const s of S.map.shields) { const d = hyp(s.x - m.x, s.z - m.z) + (w.cut[s.id] ? 14 : 0); if (w.cut[s.id] && S.t - w.at[s.id] < 26) continue; if (d < cd) { cd = d; c = s; } } if (!c) return false;
  b.wireAt = S.t + (w.cut[c.id] ? 20 + 20 * S.Ri() : 5); b.box = c; b.mode = w.cut[c.id] ? 'patrol' : 'wire'; route(S, b, c.x + c.nx * 1.3, c.z + c.nz * 1.3); return true;
}
function plan(S, m, b) {
  if (b.mode === 'chase') {
    const t = S.g[b.target];
    if (!b.path || S.t - b.repath > 0.28) route(S, b, t.x + t.vx * 0.2, t.z + t.vz * 0.2);
    return;
  }
  if (b.mode === 'wire') return; if (dim(S, m, b)) return;
  // лампа рядом важнее обыска, зажжённые гасит в первую очередь
  let l = null, lv = -1e9;
  for (const q of S.lamps) if (q.lit || q.prog > 0.3) {
    const d = hyp(q.x - m.x, q.z - m.z), v = S.kill ? (q.lit ? 20 : 4) - d : (q.lit ? 46 : 26) - d + S.litCount * 5;   // в «Выживании» лампа не цель, а помеха по дороге
    if (v > lv) { lv = v; l = q; }
  }
  if (l && !S.finale && (b.mode === 'patrol' || (b.mode === 'hunt' && l.lit && (S.litCount > 1 || lv > 34))) && lv > 6) { b.mode = 'smash'; b.lamp = l; route(S, b, l.x, l.z); return; }
  if (b.mode === 'smash' && (!b.path || S.t - b.repath > 2.5)) route(S, b, b.lamp.x, b.lamp.z);
  // в затишье остывший след не держит: столько секунд никого не видело и не слышало - бросает обыск и снова обходит
  if (b.mode === 'hunt' && S.kill && lulled(S) && !S.finale && S.t - (b.last?.t ?? -99) > RULES.live.cold && !(S.t - b.heard < RULES.live.cold) && idle(S) === m) { b.mode = 'patrol'; b.path = null; }
  // затишье перешло порог: чудовище бросает прежний обход и выбирает место заново, а не доходит сперва до дальнего угла
  if (b.mode === 'patrol' && S.kill && lulled(S) && b.pulled !== S.human && !S.finale && idle(S) === m) { b.pulled = S.human; b.path = null; } else if (!S.lull) b.pulled = null;
  // пока бежало, человек ушёл: раз в две секунды место выбирается заново
  if (m.trot && b.to && S.t - b.repath > 2 && hyp(b.to.x - S.g[S.human].x, b.to.z - S.g[S.human].z) > RULES.live.ring * 2.2) b.path = null;
  if (b.mode === 'patrol' && (!b.path || b.pi >= b.path.length)) {
    // обход: где давно не был и где есть что охранять
    let c = null, cv = -1e9;
    for (const q of S.lamps) {
      const d = hyp(q.x - m.x, q.z - m.z), v = Math.min(60, S.t - (b.skip[q.id] ?? -40)) - d * 0.35 + S.R() * 22 + q.prog * 15;
      if (d > 7 && v > cv) { cv = v; c = q; }
    }
    if (S.kill) {      // прочёсывает карту: где давно не был и где можно спрятаться
      c = null; cv = -1e9;
      // затишье у живого человека затянулось: ближайшее к нему чудовище бредёт в его сторону. Где он, оно не знает: выбирает место в нескольких шагах вокруг, а заметить должно само
      const L = RULES.live, hg = lulled(S) && !S.finale ? S.g[S.human] : null, pull = hg && idle(S) === m ? L.draw : 0;
      for (let i = (S.R() * 3) | 0; i < S.nav.spots.length; i += 3) { const q = S.nav.spots[i], d = hyp(q.x - m.x, q.z - m.z); const by = pull ? Math.max(0, 1 - Math.abs(hyp(q.x - hg.x, q.z - hg.z) - L.ring) / L.ring) : 0; if (S.big && ((d > 95 && !by) || S.map.depth(q.x, q.z) > S.frost + 5)) continue; const old = Math.min(70, S.t - (b.seenAt?.[i] ?? -30)), v = old - d * 0.7 + S.R() * 18 + by * (pull + (S.big ? d * 0.7 : 0)) + (S.map.grassAt(q.x, q.z) ? 10 : 0) - (S.mons.length > 1 && S.mons.some((o) => o !== m && ((o.brain.to && hyp(o.brain.to.x - q.x, o.brain.to.z - q.z) < 12) || hyp(o.x - q.x, o.z - q.z) < 10)) ? 40 : 0); if (d > 6 && v > cv) { cv = v; c = { x: q.x, z: q.z, id: 0 }; } }
      b.seenAt ||= S.pack || []; S.nav.spots.forEach((q, i) => { if (hyp(q.x - m.x, q.z - m.z) < 9) b.seenAt[i] = S.t; });
    }
    if (c) { b.skip[c.id] = S.t; route(S, b, c.x, c.z); }
  }
}
