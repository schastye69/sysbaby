// Ядро матча: физика, правила, события. Ничего не знает о графике и звуке.
import { veiled } from './cloth.js';
import { seize, stepGrip, haul, letGo, maul } from './grip.js';
import { canRoll, floor, stepDown, stepFlung, within } from './hurl.js';
import { legs, ledge, vault, lift } from './legs.js';
import { offer, enter, stepHide, evict, spied, covers, lair } from './cover.js';
import { RULES, WIRES, GARDENER as G, MONSTER as K, GATE, GRAB, DIFF, PILOT, MODES, CREW, NAMES, BITES, DT } from './config.js';
import { buildMap, rng, DOME } from './map.js';
import { buildEstate } from './estate.js';
import { buildHospital } from './hospital.js';
import { fresh, lockdown, stepLock } from './lock.js';
import { blind, broken, current, mend, rip, shield, unlit } from './wires.js';
import { bar, button, facing, need, press, resetGates, stepGates, tear } from './gate.js';
import { buildNav } from './nav.js';
import { KINDS, body, scatter, seek, take, drop, spill, stepItems, shards } from './items.js';
import { stand, stepLoose, skirt } from './loose.js';
import { steer } from './steer.js';
import { bleedOut, sole } from './slick.js';
import { thinkGardener, thinkMonster, gardenerBrain, monsterBrain } from './bots.js';

const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const hyp = Math.hypot;
export const blankInput = () => ({ mx: 0, mz: 0, sprint: false, sneak: false, jump: false, roll: false, act: false, throw: false, put: 0, light: false, lunge: false, grab: false, sense: false, tap: false, tug: false, lock: -1, yaw: 0, pitch: 0 });

// Три карты: больница и оранжерея для «Выживания», усадьба вокруг оранжереи для «Заражения». Каждая считается один раз
const MAPS = { small: () => buildMap(), big: buildEstate, ward: buildHospital, clean: () => Object.assign(buildHospital(), { clean: true, dusk: () => 1 }) }, shared = {}; let now = 'small';
export const mapKey = (k) => (k === true ? 'big' : k || 'small');
export const land = (k) => { now = mapKey(k); };       // какая карта сейчас на экране
export function world(k = now) { return (shared[mapKey(k)] ||= (() => { const map = MAPS[mapKey(k)](); return { map, nav: buildNav(map) }; })()); }

// pilot: 'monster' - чудовищем управляет бот, но по правилам и с реакцией живого игрока (нужно для проверки баланса)
// bite - ночь начинают девять человек, и один из них уже укушен: чудовище встанет из него. host - кто именно, без него решает семя ночи, шанс у всех равный
// gear - есть ли в матче настоящие вещи: они нужны только живому игроку, ночи одних ботов от них не меняются
// S.mons - все чудовища, S.mon - то, о котором сейчас речь: для человека ближайшее, для чудовища оно само, между тактами - своё или ближайшее к игроку
// lot - ночь начинается за столом с ампулами: девять человек вокруг него, один уже Подкидыш и сейчас встанет. lot[i] - какое место у i-го, true - по порядку
// шаг человека как событие: где встала стопа и как громко. v - скорость; на месте стопу только переставляют
export const tread = (S, g, x, z) => { const v = hyp(g.vx, g.vz), M = S.map; return { t: 'step', id: g.id, x, y: g.y, z, loud: (g.sneak ? 1.2 : g.water ? 15 : g.sprinting ? 17 : 9) * (g.hurt ? 1.25 : 1) * Math.min(1, 0.3 + v * 0.12), water: g.water, grass: M.grassAt(x, z), room: M.regionAt(x, z) }; };
export function createMatch({ seed = 1, role = 'gardener', difficulty = 'normal', bots = false, mode = 'kill', pilot = null, bite = false, lot = null, host = null, big = false, where = big ? 'big' : 'small', body = 'root', gear = !bots } = {}) {
  const { map, nav } = world(where), RULE = big ? { ...MODES.estate, time: MODES.estate.nights[difficulty] } : MODES[mode];
  if (lot) bite = true; const R = rng(seed), mi = { dawn: 0, kill: 1, plague: 2 }[mode], crowd = big ? RULE.crowd : RULES.gardeners + (bite ? 1 : 0), sick = bite ? host ?? (R() * crowd) | 0 : -1, ill = [sick]; while (big && ill.length < RULE.hosts) { const q = (R() * crowd) | 0; if (!ill.includes(q) && !(host && q === 0)) ill.push(q); }
  const claw = role === 'monster' || pilot || (ill.includes(0) && !bots);
  const S = {
    mode, body, where, ward: !!map.ward, doors: resetGates(map, nav), lock: map.post ? fresh() : null, wires: map.shields ? current(map, rng((seed ^ 0x71ae5) >>> 0)) : null, level: difficulty, tempo: 0, goal: big ? RULE.goal[difficulty] : DIFF[difficulty].goal[mi][claw ? 1 : 0], night: claw && !big ? DIFF[difficulty].night[mi] : 1, kill: mi ? RULE : null, pilot, crew: claw ? DIFF[difficulty].crew : DIFF.normal.crew, kin: claw ? DIFF.normal : DIFF[difficulty], born: claw && !pilot ? 'monster' : role, bite, host: sick, pack: mode === 'plague' ? [] : null, big, crowd, start: crowd - (bite ? ill.length : 0), frost: big ? RULE.frost.from : 0, camps: big ? map.camps.map((c) => ({ ...c, lit: true })) : [],
    ends: 0,   // на какой секунде рассвет: часы на экране идут с самого начала ночи и не выдают, когда встанет чудовище
    t: 0, map, nav, R, diff: pilot ? PILOT : DIFF[difficulty], events: [], noises: [], over: null,
    dawn: 0, role, human: pilot ? 100 : bots ? -1 : role === 'monster' ? 100 : 0,
    lamps: map.lamps.map((l) => { const on = big && l.id < map.core.lamps.length; return { ...l, lit: on, prog: on ? 1 : 0, smash: 0, cool: 0, by: 0, burn: on ? 1e9 : 0 }; }),   // в усадьбе оранжерея горит с начала ночи
    valves: map.valves.map((v) => ({ ...v, steam: 0, cd: 0, prog: 0 })),
    jars: [], shots: [], salt: [], blood: [], slick: [], g: [], mon: null, mons: [], gear, items: [], shards: [], loose: stand(map), respawn: RULES.jarRespawn,
  };
  // В матче живут 7 точек с солью из 14: заучить их наизусть нельзя
  const order = map.jars.map((j) => ({ j, k: R() })).sort((a, b) => a.k - b.k).slice(0, mi ? (map.ward ? RULE.stock : 0) || RULE.jars : 7);
  S.jars = order.map(({ j }) => ({ ...j, on: true, t: 0 }));
  S.emit = (e) => emit(S, e); S.noise = (x, z, r, id, bait) => { noise(S, x, z, r, id); if (bait) S.noises[S.noises.length - 1].bait = true; };
  S.Ri = rng(seed ^ 0x2f6e2b1); S.glass = (b) => shards(S, b);
  if (S.gear) { covers(map, nav); S.smack = (m, g, it) => { it.gone = true; g.hold = null; g.jar = 0; g.stat.smacks = (g.stat.smacks || 0) + 1; const w = S.mon; S.mon = m; breakJar(S, { x: m.x, y: m.y + 2.2, z: m.z, by: g.id }, true, true); S.mon = w; if (m.stun <= 0 && m.grab) m.grab.slip += 0.5 * m.grab.str; }; S.burst = (b) => breakJar(S, { x: b.x, y: b.y, z: b.z, by: b.by ?? -2 }, false, true); }

  // люди стоят вразброс посреди теплицы, кто к кому боком: у каждого есть кого осмотреть
  const spin = bite ? R() * 6.283 : 0, place = (i) => { const a = spin + (i + R() * 0.5 - 0.25) * 6.283 / crowd, r = 2.5 + R() * 1.9; const c = map.start || { x: 51.4, z: 66.4 }; return { x: c.x + Math.sin(a) * r * 1.2, z: c.z + Math.cos(a) * r, yaw: a + Math.PI + (R() - 0.5) * 2.6 }; };
  const seat = (i) => { const c = map.lot, a = (Array.isArray(lot) ? lot[i] : i) * 6.2832 / crowd + (i ? (R() - 0.5) * 0.4 : 0), r = i === sick ? 1.45 : i ? 1.75 + R() * 1.1 : 1.35, p = { x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r, yaw: i && i !== sick ? a + (R() - 0.5) * 0.8 : a + Math.PI }; map.collide(p, i === sick ? K.r : G.r, G.step); return p; };
  // в усадьбе ночь начинается у костров: людей раскидывает по группам, и кто из соседей укушен, не знает никто
  const mix = big ? Array.from({ length: crowd }, (_, i) => ({ i, k: R() })).sort((a, b) => a.k - b.k).map((q) => q.i) : null, ring = (i) => { const k = mix.indexOf(i), n = map.camps.length, c = map.camps[k % n], s = Math.ceil((crowd - k % n) / n), a = ((k / n) | 0) * 6.283 / s + (k % n) * 1.7 + (R() - 0.5) * 0.5, r = 2.5 + R() * 1.1; return { x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r, yaw: a + Math.PI + (R() - 0.5) * 0.9, jar: k < n }; };
  for (let i = 0; i < crowd; i++) {
    const p = big ? ring(i) : lot ? seat(i) : bite ? place(i) : map.spawnG[i], c = CREW[i % CREW.length], yaw = p.yaw ?? Math.PI;
    S.g.push({
      id: i, name: big ? NAMES[i] : c.name, look: c, bot: S.human !== i, state: 'free',
      x: p.x, y: 0, z: p.z, px: p.x, py: 0, pz: p.z, vx: 0, vy: 0, vz: 0, yaw, pyaw: yaw,
      ground: true, coyote: 0, jbuf: 0, stamina: G.stamina, regen: 0, tired: false, sneak: false, sprinting: false,
      roll: 0, rollCd: 0, rx: 0, rz: 0, ifr: 0, imm: 0, boost: 0, jar: (big ? p.jar : i === (sick === 0 ? 1 : 0)) ? 1 : 0, cold: 0, bit: 0, bit0: 0, mark: null, throwCd: 0,
      podT: 0, pods: 0, hurt: 0, heal: 0, still: 0, free: 0, acting: 0, focus: null, step: 0, gy: 0, landT: 0,
      legs: S.human === i ? 1 : 0.92 + 0.16 * ((Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1 + 1) % 1, stat: { lamps: 0, saves: 0, stuns: 0, rolls: 0 }, in: blankInput(), brain: null,   // legs - у каждого свои ноги: кто-то срывается с места резче
    });
  }
  // живой игрок входит с пустыми руками: его банка достаётся соседу
  if (S.gear && !S.pilot && role === 'gardener') { const g = S.g[0]; if (g.jar) { g.jar = 0; const o = S.g.filter((q) => q !== g && !q.jar).sort((a, b) => hyp(a.x - g.x, a.z - g.z) - hyp(b.x - g.x, b.z - g.z))[0]; if (o) o.jar = 1; } g.torch = g.hold = g.grab = null; }
  if (S.gear) scatter(S, seed);
  S.mon = beast(S, { id: 100, bot: S.human !== 100, x: map.spawnM.x, z: map.spawnM.z, px: map.spawnM.x, pz: map.spawnM.z, ...(bite ? { hid: true, sleep: 1e9 } : {}) });
  S.mons.push(S.mon);
  S.ends = big ? RULE.time : mode === 'kill' ? RULE.clock * S.night - (bite && !lot ? 0 : 29) : 0;
  if (lot) { const g = S.g[sick]; g.host = true; S.bite = false; rise(S, g, RULE.flee + (g.bot ? RULE.gasp : 0)); } else if (bite) for (const i of ill) { const g = S.g[i]; g.host = true; infect(S, g, S.kill.hatch, !!S.pack && R() < 0.6); }
  for (const g of S.g) g.brain = gardenerBrain(S, g);
  // все видели, кого ломало: бегут сразу и знают, от кого
  if (lot) for (const g of S.g) if (g.id !== sick) { g.brain.know = { x: S.mon.x, z: S.mon.z, t: 0, vx: 0, vz: 0, sure: true }; g.brain.scare = 17; }
  return S;
}

const beast = (S, o) => ({
  leap: K.lungeSpeed, y: 0, py: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pyaw: 0, ground: true, sleep: RULES.grace, wind: 0, lunge: 0, lx: 0, lz: 1, cd: 0, rec: 0, kin: 1,
  stun: 0, tough: 0, eat: 0, heat: 0, chasing: false, slow: 1, senseCd: 4, sense: 0, act: 0, focus: null, target: -1, step: 0,
  stat: { catches: 0, smashes: 0 }, in: blankInput(), brain: monsterBrain(S), ...o,
});
// Какое из чудовищ сейчас важнее для человека: ближайшее, но замахнувшееся важнее ослеплённого
export function closest(S, g) {
  if (S.mons.length < 2) return S.mon; let b = S.mon, bv = 1e9;
  for (const m of S.mons) { const v = hyp(m.x - g.x, m.z - g.z) + (m.stun > 0 ? 4 : 0) + (m.sleep > 0 ? 6 : 0) - (m.wind > 0 || m.lunge > 0 ? 3 : 0); if (v < bv) { bv = v; b = m; } }
  return b;
}
// Кого чудовищу есть смысл ловить: укушенный уже свой, хотя ещё ходит человеком
export const prey = (g) => g.state === 'free' && !g.bit;
// жив и не заражён, даже если его прямо сейчас держат
export const kept = (g) => (g.state === 'free' || g.state === 'held') && !g.bit;
// Укус: каждый раз в другом месте, под другим углом, с другим рисунком зубов
export function infect(S, g, span, any) {
  const R = S.R, L = BITES.filter((q) => any || q.own), q = L[(R() * L.length) | 0], mix = (p) => p[0] + (p[1] - p[0]) * R(), side = R() < 0.5 ? 1 : -1;
  g.bit = g.bit0 = mix(span); g.mark = { key: q.key, k: BITES.indexOf(q), side, at: mix(q.at), turn: mix(q.turn), roll: (R() - 0.5) * 1.6, r: q.r * (0.9 + R() * 0.25), seed: R() }; g.bitAt = S.t;
}
// Видно ли укус с этого места: он повёрнут сюда и его не прячет трава
export function shows(S, g, x, z) { const a = g.yaw + g.mark.turn * g.mark.side, d = hyp(x - g.x, z - g.z) || 1, low = g.mark.key === 'leg' || g.mark.key === 'shin' || g.mark.key === 'calf'; return ((x - g.x) * Math.sin(a) + (z - g.z) * Math.cos(a)) / d > 0.05 && !(low && S.map.grassAt(g.x, g.z)); }
// Укушенный встаёт. В узком лазу чудовищу не поместиться, тогда оно поднимается рядом
function rise(S, g, nap = S.kill.rise) {
  const N = S.nav, i = (g.z | 0) * S.map.W + (g.x | 0), c = N.big.ok[i] ? -1 : N.nearest(N.big, g.x, g.z), x = c < 0 ? g.x : (c % S.map.W) + 0.5, z = c < 0 ? g.z : ((c / S.map.W) | 0) + 0.5, y = S.map.ground(x, z, 0.45, g.y + K.step), yaw = g.yaw;
  const kin = (g.host ? 1 : S.kill.kin) * (S.big && S.born === 'monster' && S.human !== g.id ? S.kill.mates[S.level] : 1);
  if (S.mons[0].hid) { const m = S.mons[0]; if (S.big) m.kin = kin; Object.assign(m, { hid: false, name: g.name, man: g.id, bot: S.human !== g.id, x, y, z, px: x, py: y, pz: z, yaw, pyaw: yaw, sleep: nap, senseCd: nap + 0.6 }); g.state = 'out'; g.risen = true; if (!m.bot) { S.human = m.id; S.role = 'monster'; } emit(S, { t: 'turned', id: g.id, m: m.id, x, y, z }); noise(S, x, z, 20, m.id); return; }
  const m = beast(S, { id: 101 + g.id, from: g.id, name: g.name, bot: S.human !== g.id, x, y, z, px: x, py: y, pz: z, yaw, pyaw: yaw, sleep: S.kill.rise, kin, chief: g.host, senseCd: 2 });
  g.state = 'out'; g.risen = true; S.mons.push(m); if (!m.bot) { S.human = m.id; S.role = 'monster'; }
  emit(S, { t: 'turned', id: g.id, m: m.id, x, y, z }); noise(S, x, z, 20, m.id);
}

// Мороз идёт от краёв усадьбы к оранжерее. Он не убивает: окоченевший человек падает и встаёт чудовищем. Лампы и костры в мороз гаснут
export const frostAt = (S, t) => { const F = S.kill.frost, k = cl((t - F.t0) / (S.kill.time - F.t1 - F.t0), 0, 1); return F.from + (F.to - F.from) * k; };
function chill(S, dt) {
  const F = S.kill.frost; S.frost = frostAt(S, S.t);
  for (const c of S.camps) if (c.lit && S.map.depth(c.x, c.z) > S.frost) { c.lit = false; emit(S, { t: 'out0', x: c.x, y: 0.4, z: c.z }); }
  for (const l of S.lamps) if (l.cool < 1e6 && S.map.depth(l.x, l.z) > S.frost) { if (l.lit) emit(S, { t: 'fade', id: l.id, x: l.x, y: l.y + 2.4, z: l.z }); l.lit = false; l.prog = 0; l.cool = 1e9; }
  for (const g of S.g) {
    if (g.state !== 'free') continue; g.out = S.map.depth(g.x, g.z) > S.frost;
    if (g.out && !g.bit) { if (!g.cold) emit(S, { t: 'cold', id: g.id, x: g.x, y: g.y, z: g.z }); g.cold = Math.min(1, g.cold + dt / F.kill); } else g.cold = Math.max(0, g.cold - dt / F.thaw);
    if (g.cold >= 1) { infect(S, g, [1e-3, 1e-3], true); g.froze = true; emit(S, { t: 'froze', id: g.id, x: g.x, y: g.y, z: g.z }); }
  }
}

export const emit = (S, e) => S.events.push(e);
export function noise(S, x, z, r, id = -1) { S.noises.push({ x, z, r, id, t: S.t }); }
export const inSteam = (S, x, z) => S.valves.some((v) => v.steam > 0 && x > v.box[0] && x < v.box[2] && z > v.box[1] && z < v.box[3]);
export const headY = (g) => g.y + (g.sneak || g.roll > 0 ? 0.85 : 1.55);

// Видит ли цветок садовника с точки зрения честного обзора
export function canSee(S, g) {
  const m = S.mon, d = hyp(g.x - m.x, g.z - m.z);
  if (d > 34 || !prey(g)) return false; if (d > WIRES.beast && unlit(S, g.x, g.z) && !g.torch?.on) return false;   // без света и оно видит не так далеко, зато фонарик видно отовсюду
  if (g.hid?.ph === 'on') return spied(S, m, g);
  if (g.sneak && d > 3.4 && S.map.grassAt(g.x, g.z)) return false;
  return S.map.los(m.x, m.y + 2.6, m.z, g.x, headY(g), g.z, S.valves) && !veiled(S.map, m.x, m.y + 2.6, m.z, g.x, headY(g), g.z);
}
// Темнота прячет живого игрока: без света его замечают медленнее и не так далеко. Боты живут по прежним правилам
export const dark = (S, g) => S.gear && !g.bot && !g.torch?.on && !S.lamps.some((l) => l.lit && hyp(l.x - g.x, l.z - g.z) < 7) && !S.camps.some((c) => c.lit && hyp(c.x - g.x, c.z - g.z) < 7);
// Кого выдаёт «Слух»: тех, кто движется; в «Выживании» ещё раненых, а под конец всех
export function heard(S, g) {
  if (!prey(g) || hyp(g.x - S.mon.x, g.z - S.mon.z) > K.senseRadius * (S.kill ? S.kill.ear || 1.35 : 1)) return false;
  return (!g.sneak && hyp(g.vx, g.vz) > 1.5) || (S.kill && (g.hurt > 0 || g.still > S.kill.still || (S.finale && !S.big)));
}
export function gardenerSees(S, g) {
  const m = S.mon, d = hyp(g.x - m.x, g.z - m.z); if (d > WIRES.eyes && unlit(S, m.x, m.z) && !(g.torch?.on && d < WIRES.torch)) return false;   // в темноте чудовище видно только вблизи или в луче
  return d < 38 && S.map.los(g.x, headY(g) + 0.1, g.z, m.x, m.y + 2.3, m.z, S.valves) && !veiled(S.map, g.x, headY(g) + 0.1, g.z, m.x, m.y + 1.9, m.z);
}


function release(S, g, by) {
  g.state = 'free'; g.imm = 2.4; g.boost = 2.2; g.stamina = G.stamina; g.free = 0; g.sneak = false;
  emit(S, { t: 'freed', id: g.id, by, x: g.x, y: g.y, z: g.z }); noise(S, g.x, g.z, 15, g.id);
}

// долго сидеть на месте нельзя: в холоде выдаёт дыхание
function chillStill(S, g, dt) {
  if (S.kill) { if (hyp(g.x - (g.sx ?? -9), g.z - (g.sz ?? -9)) > 4) { g.sx = g.x; g.sz = g.z; g.still = 0; } else if (S.mon.sleep <= 0) { const w = g.still; g.still += dt; if (g.still > S.kill.still && ((g.still / 2.4) | 0) !== ((w / 2.4) | 0) && !(g.hid?.hush && !g.bot)) { const v = S.gear && !g.bot ? cl((g.still - S.kill.still) / 10, 0.3, 1) : 1; noise(S, g.x, g.z, 8 + 9 * v, g.id); emit(S, { t: 'breath', id: g.id, v, x: g.x, y: g.y + 1.4, z: g.z }); } } }   // кто не дышит, того не слышно; у живого человека дыхание нарастает за десять секунд
}
// Пока человек лежит в укрытии, раны и усталость никуда не делись
function wane(S, g, dt) {
  for (const k of ['imm', 'boost', 'ifr', 'rollCd', 'throwCd', 'daze']) g[k] = Math.max(0, (g[k] || 0) - dt); if ((g.regen -= dt) <= 0) { g.stamina = Math.min(G.stamina, g.stamina + G.regen * dt * (g.hid.hush ? 0.3 : 1.2)); if (g.stamina > 28) g.tired = false; }
  if (!g.hurt) return false; g.healing = S.lamps.some((l) => l.lit && hyp(l.x - g.x, l.z - g.z) < S.kill.healRadius);
  if (g.healing) { if ((g.heal += dt / S.kill.heal) >= 1) { g.hurt = 0; g.heal = 0; g.healing = false; emit(S, { t: 'healed', id: g.id, x: g.x, y: g.y, z: g.z }); } } else if ((g.hurt -= dt / S.kill.bleed) <= 0) { g.state = 'out'; g.hurt = 0; g.dead = S.t; g.fall = g.yaw; bleedOut(S, g); evict(S, g); emit(S, { t: 'out', id: g.id, x: g.x, y: g.y, z: g.z, bled: true }); return true; }
  return false;
}

// стоит ли человек у пульта лицом к мониторам
export const atPost = (p, g, yaw) => g.x > p.x1 - 0.1 && g.y < 0.3 && hyp(g.x - Math.min(p.x1, g.x), g.z - Math.max(p.z0, Math.min(p.z1, g.z))) < 1.05 && Math.cos(yaw - Math.atan2(p.wall - g.x, p.z - g.z)) > 0.55;

function stepGardener(S, g, dt) {
  const I = g.in, M = S.map; if (!g.bot) { I.tap = I.act && !g.was; g.was = I.act; I.tug = g.state === 'held' && (I.jump || I.roll); }
  g.px = g.x; g.py = g.y; g.pz = g.z; g.pyaw = g.yaw;
  g.landT = Math.max(0, g.landT - dt);
  if (g.state === 'pod') {
    const near = hyp(S.mon.x - g.x, S.mon.z - g.z) < RULES.campRadius && S.mon.eat <= 0;
    g.camped = near;
    if (!near) g.podT -= dt;
    g.free = Math.max(0, g.free - dt * 0.12);
    if (g.podT <= 0) { g.state = 'out'; g.dead = S.t; emit(S, { t: 'out', id: g.id, x: g.x, y: g.y, z: g.z }); }
    return;
  }
  if (g.watch && (g.state !== 'free' || g.hid || g.flung || g.down > 0 || I.tap || hyp(I.mx, I.mz) > 0.35 || I.jump || I.roll || g.hurt > g.watch.hurt || blind(S))) { g.watch = null; g.wait = true; I.tap = I.jump = I.roll = false; }   // от пульта отрывают кнопка, шаг, рана и чужие лапы
  if (g.state !== 'free' || g.hid || g.flung || g.down > 0) g.vault = null;
  if (g.state !== 'free') return;
  if (g.hid) { if (wane(S, g, dt)) return; stepHide(S, g, dt); chillStill(S, g, dt); return; }
  g.daze = Math.max(0, (g.daze || 0) - dt);
  g.imm = Math.max(0, g.imm - dt); g.boost = Math.max(0, g.boost - dt); g.ifr = Math.max(0, g.ifr - dt);
  g.rollCd = Math.max(0, g.rollCd - dt); g.throwCd = Math.max(0, g.throwCd - dt);
  g.water = g.y < 0.12 && M.water(g.x, g.z);
  if (g.flung) return stepFlung(S, g, dt);
  if (g.down > 0 && !stepDown(S, g, dt)) { if (g.hurt && (g.hurt -= dt / S.kill.bleed) < 0.01) g.hurt = 0.01; return; }

  let mx = I.mx, mz = I.mz, ml = hyp(mx, mz);
  if (ml > 1) { mx /= ml; mz /= ml; ml = 1; }
  // бот обходит то, что стоит на дороге, если успел заметить: испуганный смотрит за спину, а не под ноги
  if (g.bot && ml > 0.3 && S.loose.length) { const b = g.brain, k = skirt(S, g, mx / ml, mz / ml, (0.7 + 1.5 * (b?.skill ?? 0.5)) * (b?.fear > 0 ? 0.45 : 1)); if (k) { const a = k * 0.95, c = Math.cos(a), s = Math.sin(a), x = mx * c + mz * s; mz = mz * c - mx * s; mx = x; } }

  // --- что под рукой ---
  let f = null, fd = 1e9;
  for (const o of S.g) if (o.state === 'pod') { const d = hyp(o.x - g.x, o.z - g.z); if (d < 2.3 && d - 2 < fd) { fd = d - 2; f = { k: 'pod', o }; } }
  for (const l of S.lamps) if (!l.lit && l.cool <= 0) { const d = hyp(l.x - g.x, l.z - g.z); if (d < 2.4 && Math.abs(g.y - l.y) < 1 && d < fd) { fd = d; f = { k: 'lamp', o: l }; } }
  for (const v of S.valves) if (v.cd <= 0) { const d = hyp(v.x - g.x, v.z - g.z); if (d < 2.4 && d < fd) { fd = d; f = { k: 'valve', o: v }; } }
  if (S.wires?.dark && !f && !(g.daze > 0)) { const s = broken(S, g); if (s) f = { k: 'mend', o: s }; }   // порванный щит: скручивать провода
  const real = S.gear && !g.bot; if (real) {   // вещь, на которую человек смотрит, важнее того, что просто рядом
    const q = seek(S, g, I); if (q && !g.grab && !(g.acting > 0) && (!f || q.dot > 0.93)) f = q;
    if (!I.act) g.wait = false; else if (f?.k === 'item' && !g.wait && !g.grab && g.roll <= 0) { g.wait = true; g.grab = { t: 0, x: f.o.x, y: f.o.y, z: f.o.z, f, hand: KINDS[f.kind].hand, got: false }; }
    if (g.grab) { const q = g.grab; q.t += dt; if (!q.got) { q.x = q.f.o.x; q.y = q.f.o.y; q.z = q.f.o.z; if (q.t >= 0.27) { q.got = true; const it = hyp(q.x - g.x, q.z - g.z) < 2.1 ? take(S, g, q.f) : null; q.it = it; if (it) g.found ||= S.t; if (it) emit(S, { t: 'pickup', id: g.id, k: it.k, x: q.x, y: q.y, z: q.z }); } } if (q.t >= 0.6) g.grab = null; else { mx *= 0.45; mz *= 0.45; } }
    if (I.light && g.torch) { g.torch.on = !g.torch.on; emit(S, { t: 'click', id: g.id, on: g.torch.on, x: g.x, y: g.y + 1.2, z: g.z }); }
    if (I.put && !g.grab) { const it = I.put === 1 ? g.torch : g.hold; if (it) drop(S, g, it, I.put === 1 ? 5.4 : 2.2, I.look ?? I.yaw, cl(I.lookP ?? I.pitch, -1.1, 0.8)); }
  }
  // кнопка шторы: нажать можно на бегу, рука бьёт по ней и отдёргивается
  if (S.doors.length) {
    if (g.slap && (g.slap.t += dt) >= 0.42) g.slap = null; const b = !(g.daze > 0) && g.ground && !(f && real && f.k === 'item') ? button(S, g) : null;
    if (b && (real ? I.tap : I.gate === b.d.id)) { if (press(S, g, b.d)) { g.slap = { t: 0, x: b.q.x, y: 1.25, z: b.q.z, d: b.d.id }; I.tap = false; g.wait = true; } }
    if (b && !f) f = { k: 'gate', o: b.d, q: b.q };
  }
  if (real && (!f || f.k === 'gate') && S.kill && g.ground && g.roll <= 0 && !(g.daze > 0)) { const c = offer(S, g, I.look ?? I.yaw); if (c) { f = { k: 'hide', o: c }; if (I.tap) { g.focus = null; enter(S, g, c); I.tap = false; return; } } }
  // пульт охраны: встать к нему и смотреть чужими глазами. Тело остаётся здесь, стоит спиной к двери и слышит только эту комнату
  if (real && M.post && !g.watch && !blind(S) && (!f || f.k === 'gate') && g.ground && g.roll <= 0 && !(g.daze > 0) && atPost(M.post, g, I.look ?? I.yaw)) { f = { k: 'post', o: M.post }; if (I.tap) { g.watch = { t: 0, hurt: g.hurt || 0 }; I.tap = false; g.wait = true; emit(S, { t: 'watch', id: g.id, x: g.x, y: 1, z: g.z }); } }
  if (g.watch) { g.watch.t += dt; f = null; mx = mz = ml = 0; I.yaw = turn(g.yaw, M.post.yaw, 9 * dt); I.sneak = false; if (I.lock >= 0) lockdown(S, g, I.lock); } I.lock = -1;
  g.focus = f;
  const busy = I.act && f && f.k !== 'item' && f.k !== 'hide' && f.k !== 'gate' && f.k !== 'post' && !(real && g.wait) && g.ground && g.roll <= 0;
  g.acting = busy ? g.acting + dt : 0;
  if (busy) {
    ml = 0; mx = mz = 0;
    g.yaw = turn(g.yaw, Math.atan2(f.o.x - g.x, f.o.z - g.z), 12 * dt);
    if (f.k === 'lamp') { f.o.hands = (f.o.hands || 0) + 1; f.o.by = g.id; }
    if (f.k === 'pod') {
      f.o.free += dt / RULES.podFree;
      if (f.o.free >= 1) { g.stat.saves++; release(S, f.o, g.id); }
    }
    if (f.k === 'mend') mend(S, g, f.o, dt);
    if (f.k === 'valve') {
      f.o.prog += dt / RULES.valveTurn;
      if (f.o.prog >= 1) { f.o.prog = 0; f.o.steam = RULES.steamTime; f.o.cd = RULES.valveCool; emit(S, { t: 'valve', id: f.o.id, by: g.id, x: f.o.x, y: 1.1, z: f.o.z }); noise(S, f.o.x, f.o.z, 20, g.id); }
    }
  }

  // --- рывок: прыжок вперёд рыбкой и сразу кувырок. В полёте не повернуть, зато под падающей шторой пролетает ---
  if (I.roll && !g.vault && g.roll <= 0 && g.rollCd <= 0 && g.stamina > 6 && !g.water && (g.ground || g.coyote > 0)) {
    let dx = mx, dz = mz;
    if (ml < 0.2) { dx = Math.sin(g.yaw); dz = Math.cos(g.yaw); }
    const l = hyp(dx, dz); g.rx = dx / l; g.rz = dz / l;
    g.roll = G.rollTime; g.ifr = G.iframes; g.stamina -= G.rollCost; g.regen = G.regenDelay; g.stat.rolls++;
    g.rv = cl(g.vx * g.rx + g.vz * g.rz + G.kick * (g.legs || 1), G.rollLow, G.rollSpeed); g.vy = G.leap; g.ground = false; g.coyote = 0; g.dove = true;   // ноги добавляют к ходу свой толчок: с места далеко не нырнёшь
    emit(S, { t: 'roll', id: g.id, x: g.x, y: g.y, z: g.z }); noise(S, g.x, g.z, 9, g.id);
  }

  g.sneak = I.sneak && g.roll <= 0 && g.ground;
  g.sprinting = I.sprint && !g.sneak && ml > 0.3 && !g.tired && g.roll <= 0;
  let sp = g.sneak ? G.sneak : g.sprinting ? G.sprint * (1 - G.tire * (1 - cl(g.stamina / 55, 0, 1))) : G.run;
  if (g.hurt) {
    if (!g.sneak) sp *= S.kill.limp;
    g.healing = S.lamps.some((l) => l.lit && hyp(l.x - g.x, l.z - g.z) < S.kill.healRadius);
    if (g.healing && (g.heal += dt / S.kill.heal) >= 1) { g.hurt = 0; g.heal = 0; g.healing = false; emit(S, { t: 'healed', id: g.id, x: g.x, y: g.y, z: g.z }); }
    // рана не ждёт: без света человек истекает кровью
    else if (!g.healing && (g.hurt -= dt / S.kill.bleed) <= 0) { g.state = 'out'; g.hurt = 0; g.dead = S.t; g.fall = g.yaw; bleedOut(S, g); g.vx = g.vz = 0; emit(S, { t: 'out', id: g.id, x: g.x, y: g.y, z: g.z, bled: true }); return; }
  }
  if (g.hurt && S.kill && g.ground && hyp(g.x - (g.bx ?? -99), g.z - (g.bz ?? -99)) > 1.15) { g.bx = g.x; g.bz = g.z; S.blood.push({ x: g.x, y: g.y, z: g.z, t: S.t, id: g.id }); if (S.blood.length > 120) S.blood.shift(); }
  if (g.water) sp *= 0.68; if (g.cold) sp *= 1 - g.cold * S.kill.frost.slow;
  if (g.boost > 0) sp *= 1.18; if (g.daze > 0) sp *= 0.3;
  if (S.salt.some((s) => hyp(s.x - g.x, s.z - g.z) < s.r)) sp *= 0.92;

  if (g.vault) g.yaw = g.bot ? turn(g.yaw, Math.atan2(g.vault.dx, g.vault.dz), 12 * dt) : I.yaw;
  else if (g.roll > 0) {
    const k = g.roll / (G.rollTime - G.flight), e = Math.min(G.run * 1.2, g.rv * 0.86), v = g.ground ? e + (g.rv - e) * cl(k * 1.15, 0, 1) : g.rv;
    g.vx = g.rx * v; g.vz = g.rz * v; g.roll -= dt; g.yaw = turn(g.yaw, Math.atan2(g.rx, g.rz), 20 * dt);
    if (g.roll <= 0) { g.roll = 0; g.rollCd = G.rollCd; }
  } else {
    g.push = legs(g, mx * sp, mz * sp, G, dt, g.ground ? sole(S, g, mx * sp, mz * sp, 1e9, dt) : ml > 0.05 ? G.air : 0.4, (g.legs || 1) * (g.hurt ? 0.75 : 1) * (0.8 + 0.2 * cl(g.stamina / 40, 0, 1)));
    // подошва упирается и на миг проскальзывает: на кафеле она взвизгивает
    g.grind = M.ward && g.ground && g.push > 19 && hyp(g.vx, g.vz) > 4.8 && !(g.skid > 0) ? (g.grind || 0) + dt : 0; if (g.grind > 0.16 && S.t - (g.squeal ?? -9) > 0.8) { g.squeal = S.t; emit(S, { t: 'squeak', id: g.id, x: g.x, y: g.y, z: g.z, v: hyp(g.vx, g.vz) }); noise(S, g.x, g.z, 12, g.id); }
    if (!g.bot) g.yaw = I.yaw; else if (ml > 0.1) g.yaw = turn(g.yaw, Math.atan2(mx, mz), 13 * dt); else if (I.face !== undefined) g.yaw = turn(g.yaw, I.face, 6 * dt);   // игрок видит из глаз: корпус смотрит туда же, ноги идут куда угодно
  }
  if (g.sprinting) { g.stamina -= G.drain * dt * (g.lone ? S.kill.lone : 1) * (g.bot ? 1 + K.hand.hunger.tire * (S.mon.hunger || 0) : 1); g.regen = G.regenDelay; if (g.stamina <= 0) { g.stamina = 0; g.tired = true; } }
  else if ((g.regen -= dt) <= 0) { g.stamina = Math.min(G.stamina, g.stamina + G.regen * dt * (ml < 0.1 ? 1.5 : 1) * (S.finale ? S.kill.tire : 1)); if (g.stamina > 28) g.tired = false; }

  // --- прыжок: с запасом на край и на раннее нажатие ---
  g.jbuf = I.jump ? G.buffer : g.jbuf - dt;
  g.coyote = g.ground ? G.coyote : g.coyote - dt;
  if (g.jbuf > 0 && g.coyote > 0 && !busy && g.roll < 0.16 && !g.vault && !g.water) { const l = ml > 0.2 ? ml : 1, dx = ml > 0.2 ? mx / l : Math.sin(g.yaw), dz = ml > 0.2 ? mz / l : Math.cos(g.yaw), o = ledge(S, g, dx, dz); if (o) vault(S, g, dx, dz, o); }
  if (g.vault) lift(g, dt);
  else if (g.jbuf > 0 && g.coyote > 0 && !busy && g.roll < 0.16) {
    g.vy = g.water ? G.jump * 0.8 : G.jump; g.ground = false; g.coyote = 0; g.jbuf = 0; g.roll = Math.min(g.roll, 0.12);
    g.stamina = Math.max(0, g.stamina - G.jumpCost);
    emit(S, { t: 'jump', id: g.id, x: g.x, y: g.y, z: g.z });
  }
  g.vy -= G.gravity * dt;

  g.x += g.vx * dt; g.z += g.vz * dt;
  if (M.collide(g, G.r, g.y + (g.ground || g.vault ? G.step : 0.12))) {
    const rx = (g.x - g.px) / dt, rz = (g.z - g.pz) / dt;
    if (hyp(rx, rz) < hyp(g.vx, g.vz)) { g.vx = rx; g.vz = rz; }
  }
  if (S.doors.length) bar(S, g, G.r, need(g));
  g.y += g.vy * dt;
  const gy = M.ground(g.x, g.z, 0.24, g.y + (g.ground ? G.step : 0.2) + 0.02), was = g.ground;
  if (!g.vault && g.vy <= 0 && (g.y <= gy || (was && g.y - gy < G.step))) {
    if (!was) { if (g.roll <= 0) g.landT = 0.18; emit(S, { t: 'land', roll: g.roll > 0, id: g.id, x: g.x, y: gy, z: g.z, v: -g.vy, water: M.water(g.x, g.z) && gy < 0.1 }); noise(S, g.x, g.z, g.sneak ? 3 : 8, g.id); }
    g.y = gy; g.vy = 0; g.ground = true;
  } else g.ground = false;

  // --- шаги и шум ---
  const v = hyp(g.vx, g.vz);
  if (g.ground && g.roll <= 0 && v > 0.6) {
    g.step += v * dt;
    const len = g.sprinting ? 2.5 : g.sneak ? 1.2 : 2.0;
    if (g.step > len) {
      g.step = 0;
      const loud = (g.sneak ? 1.2 : g.water ? 15 : g.sprinting ? 17 : 9) * (g.hurt ? 1.25 : 1);
      noise(S, g.x, g.z, loud, g.id);
    }
    // сам звук шага - на каждую стопу, длина шага та же, что у ног (motion.js)
    g.pace = (g.pace || 0) + v * dt; if (g.pace > (g.sneak ? 0.34 + 0.13 * v : 0.42 + 0.205 * v)) { g.pace = 0; emit(S, tread(S, g, g.x, g.z)); }
  }

  chillStill(S, g, dt);

  // --- соль ---
  if (!real) for (const j of S.jars) if (j.on && g.jar < 1 && hyp(j.x - g.x, j.z - g.z) < 1.1 && Math.abs(j.y - g.y) < 1.2) {
    j.on = false; j.t = RULES.jarRespawn; g.jar = 1; emit(S, { t: 'pickup', id: g.id, x: j.x, y: j.y, z: j.z });
  }
  if (S.gear && !real && g.jar < 1) for (const b of S.items) if (b.k === 'salt' && b.held < 0 && b.rest && hyp(b.x - g.x, b.z - g.z) < 1.1 && Math.abs(b.y - g.y) < 1.2) { b.gone = true; g.jar = 1; emit(S, { t: 'pickup', id: g.id, k: 'salt', x: b.x, y: b.y, z: b.z }); break; }
  if (I.throw && real && g.hold?.k === 'pot' && g.throwCd <= 0 && !busy) { g.throwCd = 0.6; drop(S, g, g.hold, 15, I.yaw, cl(I.pitch + 0.06, -0.9, 0.9)); emit(S, { t: 'throw', id: g.id, x: g.x, y: g.y + 1.5, z: g.z }); }
  if (I.throw && g.jar > 0 && g.throwCd <= 0 && !busy) {
    g.jar--; g.throwCd = 0.6; if (g.hold) { g.hold.gone = true; g.hold = null; }
    const p = cl(I.pitch, -0.9, 0.9), c = Math.cos(p), sx = Math.sin(I.yaw), sz = Math.cos(I.yaw);
    S.shots.push({ x: g.x + sx * 0.5, y: g.y + 1.5, z: g.z + sz * 0.5, vx: sx * c * 18 + g.vx * 0.3, vy: Math.sin(p) * 18 + 2.6, vz: sz * c * 18 + g.vz * 0.3, by: g.id, t: 0 });
    g.yaw = I.yaw; emit(S, { t: 'throw', id: g.id, x: g.x, y: g.y + 1.5, z: g.z });
  }
}

export function turn(a, b, m) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  return a + cl(d, -m, m);
}

function stunMonster(S, t, by) {
  const m = S.mon;
  if (m.stun > 0 || m.tough > 0) { emit(S, { t: 'shrug', m: m.id, x: m.x, y: m.y + 2, z: m.z }); return; }
  m.tough = K.stunImmune * (S.pilot ? 1 : m.bot ? S.diff.tough ?? 1 : S.diff.paw[3]);
  m.stun = t; m.lunge = 0; m.wind = 0; m.heat = 0; m.vx *= 0.2; m.vz *= 0.2;
  if (by >= 0) S.g[by].stat.stuns++;
  emit(S, { t: 'stun', m: m.id, x: m.x, y: m.y + 2, z: m.z, by });
}

// Помощь прицеливания: пальцем попасть труднее, чем мышью. Возвращает угол броска с упреждением.
// Ближняя цель важнее той, что точнее по центру; прозрачных стен для него нет
export function markOf(S, yaw, range = K.hand.range, cone = K.hand.cone) {
  const m = S.mon, s = Math.sin(yaw), c = Math.cos(yaw), hg = Math.min(1, m.hunger || 0), hs = K.hand.hunger; let b = null, bv = 1e9; range *= 1 + hs.range * hg; cone -= hs.cone * hg;   // голодное чудовище игрока само держит добычу в прицеле дальше и шире
  for (const g of S.g) if (prey(g)) { const dx = g.x - m.x, dz = g.z - m.z, d = hyp(dx, dz); if (d < range && Math.abs(g.y - m.y) < 2.2) { const v = (dx * s + dz * c) / (d || 1); if (v > cone || d < 1.3) { const q = d + (1 - v) * 9 + (g.imm > 0 ? 6 : 0) - (g.hurt ? 1.5 : 0); if (q < bv && canSee(S, g)) { bv = q; b = g; } } } }
  return b;
}
// Какая скорость нужна прыжку, чтобы достать: расстояние плюс то, что жертва пробежит за замах и полёт. wind - сколько ещё длится замах
export function leapFor(S, g, wind = K.wind) {
  const m = S.mon, dx = g.x - m.x, dz = g.z - m.z, d = hyp(dx, dz) || 0.01, away = (g.vx * dx + g.vz * dz) / d; return (d + away * wind - K.reach) / (K.lungeTime - 0.03) + away;
}
// Достанет ли прыжок прямо сейчас: по этому загорается кнопка и срабатывает удержание
export const inLeap = (S, yaw) => { const g = markOf(S, yaw); return g && g.imm <= 0.1 && leapFor(S, g) <= K.hand.leap ? g : null; };
// Взгляд игрока сам доворачивает за жертвой: второй палец для этого не нужен. Возвращает новый угол
export function pull(S, yaw, dt) {
  const m = S.mon, g = m.lunge > 0 || m.wind > 0 ? m.aim : m.eat <= 0 && m.stun <= 0 && hyp(m.in.mx, m.in.mz) > 0.3 ? markOf(S, yaw, 13, 0.8) : null; if (!g || !prey(g)) return yaw;
  const fast = m.lunge > 0 || m.wind > 0; return turn(yaw, Math.atan2(g.x - m.x, g.z - m.z), (fast ? 5 : K.hand.pull * S.diff.paw[5] * (1 + K.hand.hunger.pull * (m.hunger || 0))) * dt);
}
export function aimAssist(S, yaw, b = markOf(S, yaw)) {
  const m = S.mon; if (!b) return yaw;
  let e = 0; for (let i = 0; i < 4; i++) e = Math.min(K.wind + K.lungeTime, K.wind + Math.max(0, hyp(b.x + b.vx * e - m.x, b.z + b.vz * e - m.z) - 0.8) / K.lungeSpeed);
  return Math.atan2(b.x + b.vx * e - m.x, b.z + b.vz * e - m.z);
}

function stepMonster(S, dt) {
  const m = S.mon, I = m.in, M = S.map, D = m.from === undefined || m.chief ? S.diff : S.kin;
  m.px = m.x; m.py = m.y; m.pz = m.z; m.pyaw = m.yaw; if (m.hid) return;
  if (m.sleep > 0) { m.sleep -= dt; if (m.sleep <= 0) emit(S, { t: 'wake', m: m.id, x: m.x, y: m.y, z: m.z }); return; }
  if (S.finale) m.sense = 1;      // последняя минута: чует всех без перерыва
  m.cd = Math.max(0, m.cd - dt); m.rec = Math.max(0, m.rec - dt); m.eat = Math.max(0, m.eat - dt);
  m.tough = Math.max(0, m.tough - dt); m.senseCd = Math.max(0, m.senseCd - dt); m.sense = Math.max(0, m.sense - dt);

  let mx = I.mx, mz = I.mz, ml = hyp(mx, mz);
  if (ml > 1) { mx /= ml; mz /= ml; ml = 1; }
  if (m.stun > 0) { m.stun -= dt; ml = mx = mz = 0; }

  // Погоня определяется тем, кого цветок действительно видит перед собой
  let seen = false, close = 99, man = null;
  for (const g of S.g) if (prey(g)) { const d = hyp(g.x - m.x, g.z - m.z); if (d < 28 && d < close && canSee(S, g)) { seen = true; close = d; man = g; } }
  // издалека несётся быстрее, но не за живым человеком: его погоня должна длиться
  m.rush = seen && close > (m.bot || S.pilot ? K.rushFrom : K.hand.rushFrom) ? Math.min(m.bot && !S.pilot && !man.bot ? S.diff.live.rush : 1, (m.rush || 0) + dt * 1.5) : Math.max(0, (m.rush || 0) - dt * 2.5);
  if (m.bot) seen = seen && m.brain.mode === 'chase';
  if (seen !== m.chasing) { m.calm = (m.calm || 0) + dt; if (seen || m.calm > 1.6) { m.chasing = seen; m.calm = 0; emit(S, { t: seen ? 'hunt' : 'lose', m: m.id, g: m.bot ? m.brain.target : -1, x: m.x, y: m.y + 2.5, z: m.z }); } } else m.calm = 0;
  m.heat = m.chasing ? Math.min(K.rampMax, m.heat + K.ramp * dt) : Math.max(0, m.heat - dt * 0.4);

  let slow = 1;
  for (const l of S.lamps) if (l.lit && hyp(l.x - m.x, l.z - m.z) < RULES.lampAura) slow = Math.min(slow, S.kill?.glare || 0.86);
  for (const s of S.salt) if (hyp(s.x - m.x, s.z - m.z) < s.r) slow = Math.min(slow, 0.5);
  if (inSteam(S, m.x, m.z)) slow = Math.min(slow, 0.45);
  if (M.water(m.x, m.z) && m.y < 0.15) slow = Math.min(slow, 0.85);
  if (m.climb) slow = Math.min(slow, 0.6);
  m.slow = slow;

  // --- лампа ---
  let f = null;
  for (const l of S.lamps) if ((l.lit || l.prog > 0.15) && hyp(l.x - m.x, l.z - m.z) < 2.9 && Math.abs(l.y - m.y) < 1.2) f = l;
  const shutter = S.doors.length && !m.grab && m.stun <= 0 ? facing(S, m) : null; m.gate = shutter; if (shutter) f = shutter;
  // упёрлось в опущенную штору и давит вперёд: щупальца рвут её сами, отдельной кнопки не нужно
  if (shutter && !m.bot && !S.pilot) { const X = shutter.ax === 'x', q = X ? (shutter.z - m.z) * I.mz : (shutter.x - m.x) * I.mx, n = Math.abs(X ? shutter.z - m.z : shutter.x - m.x) || 1; if (q / n > 0.55) I.act = true; }
  // живой человек за чудовище обыскивает укрытия сам: стоит у шкафа или стола и держит кнопку
  if (!f && S.kill && S.gear && !m.bot && !S.pilot && !m.grab && m.stun <= 0) f = m.act > 0 && m.focus?.k === 'lair' ? m.focus : lair(S, m, I.yaw);
  const box = !f && S.wires && !m.grab && m.stun <= 0 ? shield(S, m) : null; if (box) f = box; if (!box || !I.act) m.jack = Math.max(0, (m.jack || 0) - dt * 2);
  m.focus = f;
  m.numb = Math.max(0, (m.numb || 0) - dt); const busy = I.act && f && !m.grab && m.stun <= 0 && m.lunge <= 0 && m.wind <= 0 && m.eat <= 0;
  m.act = busy ? m.act + dt : 0; if (!m.bot && !S.pilot) { const on = busy && f.k === 'lair'; m.stoop = cl((m.stoop || 0) + (on ? 4.6 : -3) * dt, 0, 1); if (!on) m.pry = Math.max(0, (m.pry || 0) - dt * 3); }
  if (busy) {
    ml = mx = mz = 0; m.yaw = turn(m.yaw, Math.atan2(f.x - m.x, f.z - m.z), 8 * dt);
    if (f.k === 'lair') pry(S, m, f, dt); else if (box) { if (rip(S, m, box, dt)) m.rec = 0.35; } else if (shutter) { if (tear(S, m, f, dt)) { m.rec = 0.25; m.tail = false; } } else f.smash += dt / RULES.lampSmash;
    if (!shutter && !box && f.k !== 'lair' && f.smash >= 1) {
      f.lit = false; f.prog = 0; f.smash = 0; f.cool = RULES.lampCool; m.stat.smashes++; m.rec = 0.4;
      emit(S, { t: 'smash', id: f.id, x: f.x, y: f.y + 2.4, z: f.z });
    }
  }

  // --- хват за голову: своя кнопка, свой замах, промах стоит дорого ---
  m.clutchCd = Math.max(0, (m.clutchCd || 0) - dt); m.gbuf = I.grab ? 0.3 : Math.max(0, (m.gbuf || 0) - dt);
  if (S.kill && m.gbuf > 0 && !m.grab && m.clutchCd <= 0 && m.stun <= 0 && m.eat <= 0 && m.rec <= 0 && !(m.numb > 0) && m.lunge <= 0 && m.wind <= 0 && !(m.reach > 0) && !busy) { m.gbuf = 0; I.grab = false; const w = m.bot && !S.pilot && S.g[m.brain.target] && !S.g[m.brain.target].bot ? GRAB.live * S.diff.live.wind / 0.45 : GRAB.wind; m.reach = m.reachT = w; m.reachS = (S.Ri || S.R)() < 0.5 ? 1 : -1; emit(S, { t: 'reach', m: m.id, x: m.x, y: m.y + 2.2, z: m.z }); }
  if (m.reach > 0) {
    { const q = m.mark = within(S, m, m.bot || S.pilot ? m.yaw : I.yaw, 1.2), d = q ? hyp(q.x - m.x, q.z - m.z) : 9; m.pace = d < 1.4 ? 0.75 : GRAB.surge; if (q && (m.bot || S.pilot)) { const y = Math.atan2(q.x - m.x, q.z - m.z); m.yaw = turn(m.yaw, y, 16 * dt); mx = Math.sin(y); mz = Math.cos(y); ml = 1; } }   // тянется к голове и не проскакивает мимо
    if (m.stun > 0) m.reach = 0; else if ((m.reach -= dt) <= 0) {
      m.reach = 0; const g = within(S, m, m.bot || S.pilot ? m.yaw : I.yaw);
      if (g) { m.fedAt = S.t; m.eat = 0; m.close = null; m.stat.grabs = (m.stat.grabs || 0) + 1; seize(S, m, g, 'head'); if (m.brain) m.brain.path = m.brain.near = null; } else { m.clutchCd = GRAB.miss; m.rec = 0.4; m.tail = false; emit(S, { t: 'swipe', m: m.id, x: m.x, y: m.y + 1.8, z: m.z }); }
    }
  }

  // --- бросок ---
  const hand = !m.bot && !S.pilot, H = K.hand, hg = m.hunger = hand && m.sleep <= 0 ? (cl((S.t - (m.fedAt ?? (m.fedAt = S.t)) - H.hunger.from) / H.hunger.full, 0, 1) + H.hunger.dire * cl((S.t - m.fedAt - H.hunger.starve * S.diff.paw[6]) / H.hunger.direIn, 0, 1)) * S.diff.paw[4] : 0;
  m.scent = -1; if (hg > H.hunger.mark) { let q = 1e9; for (const g of S.g) if (prey(g)) { const d = hyp(g.x - m.x, g.z - m.z) - (g.hurt ? 8 : 0); if (d < q) { q = d; m.scent = g.id; } } }
  m.buf = I.lunge ? (hand ? K.hand.buffer : dt) : Math.max(0, (m.buf || 0) - dt); if (!(hand && m.grab)) m.rage = Math.max(0, (m.rage || 0) - dt);   // пока игрок держит добычу, раж не тратится
  if (m.cd <= 0 && m.stun <= 0 && m.eat <= 0 && !m.grab && !(m.reach > 0) && !(m.numb > 0) && m.lunge <= 0 && m.wind <= 0 && !busy && (m.buf > 0 || (hand && I.hold && inLeap(S, I.yaw)))) {
    const y = hand ? aimAssist(S, I.yaw, m.aim = markOf(S, I.yaw)) : I.yaw; m.buf = 0; m.close = null; m.cl = 2.3;
    const tg = m.bot && !S.pilot ? S.g[m.brain.target] : null; m.wind = tg && !tg.bot ? S.diff.live.wind : K.wind; m.lx = Math.sin(y); m.lz = Math.cos(y);   // на живого человека замахивается дольше: замах надо успеть увидеть и услышать
    emit(S, { t: 'wind', m: m.id, x: m.x, y: m.y + 2.4, z: m.z });
  }
  // в усадьбе режиссёр притормаживает только ботов: под пальцами игрока чудовище не вязнет
  const sp = (1 + (hand && S.big ? Math.max(0, S.tempo) : S.tempo)) * (m.chasing || S.finale ? (K.chase + m.heat) * (1 + ((hand ? H.rush : K.rush) - 1) * m.rush) : hand ? H.roam : m.trot ? K.chase : K.roam) * m.kin * (m.bot ? D.speed : hand ? S.diff.paw[0] * (1 + H.hunger.speed * hg) : 1) * (S.kill ? S.kill.speed + S.kill.rage * (m.fed || 0) + (S.finale ? S.kill.fury : 0) + (m.rage > 0 ? S.kill.haste - 1 : 0) : 1 + RULES.fed * (m.fed || 0)) * slow;
  if (m.wind > 0) {
    m.wind -= dt; if (!m.bot && m.wind > 0.03) { const y = hand ? aimAssist(S, m.aim?.state === 'free' ? m.yaw : I.yaw, m.aim?.state === 'free' ? m.aim : undefined) : I.yaw; m.lx = Math.sin(y); m.lz = Math.cos(y); }   // игрок доводит бросок взглядом
    m.yaw = turn(m.yaw, Math.atan2(m.lx, m.lz), 14 * dt); legs(m, 0, 0, m.bot ? K : K.hand.legs, dt, sole(S, m, 0, 0, m.bot ? 26 : 12, dt, true));
    if (m.wind <= 0) { m.wind = 0; m.lunge = K.lungeTime; m.leap = hand && m.aim?.state === 'free' ? cl(leapFor(S, m.aim, 0), K.lungeSpeed, H.leap) : K.lungeSpeed; m.cd = (m.rage > 0 ? S.kill.frenzyCd + K.lungeTime : K.lungeCd) / m.kin * (m.bot ? D.cd : hand ? S.diff.paw[1] : 1) * (S.kill ? S.kill.cd : 1) * (1 - S.tempo * 1.5); if (m.ground) m.vy = 1.68; emit(S, { t: 'lunge', m: m.id, x: m.x, y: m.y + 2, z: m.z }); }
  } else if (m.lunge > 0) {
    // доводка в полёте: рывок в сторону не спасает, а кувырок сбивает захват
    if (hand && m.aim) { const g = m.aim; if (!prey(g) || g.ifr > 0) m.aim = null; else { const t = Math.min(0.2, hyp(g.x - m.x, g.z - m.z) / m.leap), y = turn(Math.atan2(m.lx, m.lz), Math.atan2(g.x + g.vx * t - m.x, g.z + g.vz * t - m.z), H.home * S.diff.paw[5] * (1 + H.hunger.home * hg) * dt); m.lx = Math.sin(y); m.lz = Math.cos(y); m.yaw = turn(m.yaw, y, 14 * dt); } }
    for (const g of S.g) if (prey(g)) { const d = hyp(g.x - m.x, g.z - m.z); if (d < m.cl) { m.cl = d; m.close = g; } }
    m.lunge -= dt; const v = m.leap * Math.max(0.55, slow); m.vx = m.lx * v; m.vz = m.lz * v;
    if (m.lunge <= 0) {
      m.lunge = 0; m.rec = K.recover * (m.rage > 0 ? 0.5 : 1); m.tail = true; const g = m.close;
      if (g && prey(g) && g.imm <= 0) { g.stamina = Math.min(G.stamina, g.stamina + 22); g.tired = false; g.stat.near = (g.stat.near || 0) + 1; emit(S, { t: 'near', id: g.id, x: g.x, y: g.y, z: g.z }); }   // на волосок: страх придаёт сил
    }
  } else {
    const k = m.eat > 0 ? 0 : (m.rec > 0 ? 0.4 : m.numb > 0 ? 0.25 : m.reach > 0 ? m.pace : 1) * haul(S, m);
    let wx = mx * sp * k, wz = mz * sp * k; if (hand && ml > 0.3 && k > 0.3 && !m.climb) { const w = hyp(wx, wz), ux = wx / w, uz = wz / w, q = steer(M, m.way ||= { side: 0 }, m, ux, uz, Math.max(3, m.vx * ux + m.vz * uz), K.r * 0.97, m.y + K.step); if (q) { wx -= uz * q; wz += ux * q; const n = w / hyp(wx, wz); wx *= n; wz *= n; } }   // палец ведёт примерно, щупальца сами обходят косяк и угол кровати
    legs(m, wx, wz, m.bot ? K : K.hand.legs, dt, sole(S, m, wx, wz, 1e9, dt, true));
    if (m.eat <= 0) { if (!m.bot && !S.pilot) m.yaw = turn(m.yaw, I.yaw, (m.grab ? 4.2 : 12) * dt); else if (ml > 0.1) m.yaw = turn(m.yaw, Math.atan2(mx, mz), (m.grab ? (m.grab.k === 'head' ? 6 : 3.6) : 7.5) * dt); }
  }

  if (I.sense && !m.grab && m.senseCd <= 0 && m.stun <= 0) { m.senseCd = (S.kill ? S.kill.senseCd : K.senseCd) * (hand ? S.diff.paw[2] * cl(1 - S.tempo * 2.5, 0.45, 1.1) : 1); m.sense = K.senseTime; emit(S, { t: 'sense', m: m.id, x: m.x, y: m.y, z: m.z }); }

  m.vy -= K.gravity * dt;
  m.x += m.vx * dt; m.z += m.vz * dt;
  if (M.collide(m, K.r, m.y + K.step)) {
    const rx = (m.x - m.px) / dt, rz = (m.z - m.pz) / dt;
    if (hyp(rx, rz) < hyp(m.vx, m.vz)) { m.vx = rx; m.vz = rz; }
  }
  if (S.doors.length && bar(S, m, 0.62, GATE.beast) && m.lunge > 0) { const d = facing(S, m, 2); m.lunge = 0; m.rec = K.recover; if (d && d.st === 'down') { d.tear = Math.min(0.99, d.tear + 0.3); d.torn = S.t; emit(S, { t: 'ram', d: d.id, m: m.id, x: d.x, y: 1.2, z: d.z }); noise(S, d.x, d.z, 24, m.id); } }   // с разбега бьётся в штору всем телом
  const gy = M.ground(m.x, m.z, 0.45, m.y + K.step + 0.02);
  m.climb = gy > m.y + 0.05;
  if (m.climb) { m.y = Math.min(gy, m.y + 6.5 * dt); m.vy = 0; m.ground = true; }
  else { m.y += m.vy * dt; if (m.y <= gy) { m.y = gy; m.vy = 0; m.ground = true; } else m.ground = m.y - gy < 0.05; }

  const v = hyp(m.vx, m.vz); m.step += v * dt;
  if (m.step > 1.9) { m.step = 0; emit(S, { t: 'mstep', m: m.id, x: m.x, y: m.y, z: m.z, v }); }

  // --- поимка ---
  if (!m.grab && (m.lunge > 0 || (m.tail && m.rec > K.recover - 0.05))) for (const g of S.g) {
    if (!prey(g) || g.ifr > 0 || g.imm > 0 || g.flung || g.hid?.ph === 'on') continue;
    const dx = g.x - m.x, dz = g.z - m.z, d = hyp(dx, dz);
    if (d > K.reach + (hand ? H.reach * S.diff.paw[5] + H.hunger.reach * hg : 0) || Math.abs(g.y - m.y) > 1.7) continue;
    if (d > 0.9 && (dx * m.lx + dz * m.lz) / d < 0.1) continue;
    if (S.gear && S.kill && !M.arm(m.x, m.y + 1.3, m.z, g.x, g.y + 1.2, g.z)) continue;   // сквозь стену и стекло не схватить
    m.starved = hand && (S.t - (m.fedAt ?? S.t) > H.hunger.starve * S.diff.paw[6] || S.tempo > H.hunger.behind); m.lunge = 0; m.rec = 0; m.eat = K.eat; m.vx = m.vz = 0; m.close = null; m.fedAt = S.t; m.stat.catches++;
    if (S.kill && S.gear) { m.eat = 0; seize(S, m, g, g.hid ? 'hide' : ''); break; }   // сначала хватает, чем кончится - решат сила, борьба и пасть
    strike(S, m, g); break;
  }
}

// Чем кончается укус или удар: раной, заражением или смертью
// обыск: наклоняется, открывает или заглядывает. Кто внутри - того тянет наружу, пусто - потерял время
function pry(S, m, f, dt) {
  const was = m.pry || 0; m.pry = was + dt / K.hand.pry; if (was < 0.12 && m.pry >= 0.12) { emit(S, { t: 'sniff', m: m.id, x: m.x, y: 1.2, z: m.z, k: f.c.k }); noise(S, f.x, f.z, 9, m.id); }
  if (m.pry < 1) return; m.pry = 0; m.act = 0; (m.looked ||= {})[f.c.id] = S.t; const g = S.g.find((o) => o.hid?.c === f.c && prey(o) && o.imm <= 0 && hyp(o.x - m.x, o.z - m.z) < 3.2);
  emit(S, { t: 'pry', m: m.id, k: f.c.k, c: f.c.id, x: f.x, y: 0.8, z: f.z, got: g ? g.id : -1 }); if (g) { m.stat.catches++; m.fedAt = S.t; seize(S, m, g, 'hide'); } else m.rec = 0.15;
}
function strike(S, m, g) {
  const M = S.map; {
    if (S.kill && S.kill.bleed && !g.hurt && !S.finale && !(m.rage > 0) && !m.starved && !g.grip?.done && !(g.down > 0)) {      // первый удар: ранен, но вырвался; в раже, в последнюю минуту и у изголодавшегося чудовища смертелен любой
      const live = g.grip && !g.bot && m.bot && !S.pilot ? S.diff.live : null;   // живого человека ранило чудовище-бот: оно жуёт дольше, а потом ищет добычу проще. Раненый успевает уйти, и ему надо к лампе
      m.eat = g.grip ? (live ? live.eat : 0.35) : S.kill.woundEat; g.hurt = 1; g.heal = 0; g.imm = live ? RULES.live.imm : S.kill.woundImm * (g.grip && !m.bot && !S.pilot ? 0.55 : 1); if (live) (m.brain.spare ||= {})[g.id] = S.t + live.eat + live.spare; g.boost = S.kill.woundBoost; g.stamina = Math.max(g.stamina, 55); g.tired = false; g.roll = 0; g.acting = 0;
      emit(S, { t: 'wound', id: g.id, m: m.id, x: g.x, y: g.y, z: g.z }); noise(S, g.x, g.z, 14, g.id); if (g.torch && S.Ri() < 0.5) drop(S, g, g.torch, 4, Math.atan2(m.lx, m.lz) + S.Ri() - 0.5, 0.3); return;   // удар может выбить фонарик из руки
    }
    if (S.kill?.plague && S.bite) {      // укус: человек вырвался, но он уже заражён. Ходить ему осталось недолго
      m.eat = g.grip ? (g.grip.near ? 0.35 : 0.05) : S.kill.bite; g.by = m.id; infect(S, g, S.kill.brew, true); g.boost = 1.6; g.roll = 0; g.acting = 0; g.stamina = Math.max(g.stamina, 60); g.tired = false;
      emit(S, { t: 'caught', id: g.id, m: m.id, x: g.x, y: g.y, z: g.z, bite: true, soft: true }); noise(S, g.x, g.z, 16, g.id); return;
    }
    if (S.kill?.plague) {      // укус: человек падает и через несколько секунд встаёт заодно с чудовищем
      m.eat = g.grip ? (g.grip.near ? 0.35 : 0.05) : S.kill.bite; g.state = 'turn'; g.turnT = S.kill.turn; g.dead = S.t; g.fall = Math.atan2(m.lx, m.lz); g.by = m.id; g.vx = g.vy = g.vz = 0; g.roll = 0; g.acting = 0; g.sneak = false; g.y = M.ground(g.x, g.z, 0.24, g.y + 0.4);
      emit(S, { t: 'caught', id: g.id, m: m.id, x: g.x, y: g.y, z: g.z, bite: true }); noise(S, g.x, g.z, 16, g.id); return;
    }
    if (S.kill && g.grip) { m.eat = g.grip.done ? 0.2 : 0.45; } g.down = 0; g.flung = null;
    g.pods++; g.vx = g.vy = g.vz = 0; g.roll = 0; g.y = M.ground(g.x, g.z, 0.24, g.y + 0.4); g.free = 0; g.acting = 0; g.sneak = false;
    const last = !!S.kill || g.pods > RULES.podTime.length; if (last) { g.dead = S.t; g.fall = Math.atan2(m.lx, m.lz); if (S.kill) { g.maul = g.grip?.maul || maul(S); bleedOut(S, g); } }
    g.state = last ? 'out' : 'pod'; g.podT = g.podMax = last ? 0 : RULES.podTime[g.pods - 1];
    emit(S, { t: 'caught', id: g.id, m: m.id, x: g.x, y: g.y, z: g.z, last, k: g.maul?.k });
    if (last) emit(S, { t: 'out', id: g.id, x: g.x, y: g.y, z: g.z });
    if (S.kill) { m.row = m.rage > 0 ? (m.row || 1) + 1 : 1; m.stat.row = Math.max(m.stat.row || 0, m.row); m.rage = S.kill.frenzy * (m.bot || S.pilot ? 1 : S.diff.paw[7] ?? 1) + K.eat; m.cd = Math.min(m.cd, K.eat + S.kill.frenzyCd); emit(S, { t: 'rage', m: m.id, x: m.x, y: m.y + 2.4, z: m.z, n: m.row }); }   // раж: убийство даёт несколько секунд, когда смертелен каждый удар
    return;
  }
}

function breakJar(S, s, direct, done) {
  const y = S.map.ground(s.x, s.z, 0.1, s.y + 0.6);
  S.salt.push({ x: s.x, y, z: s.z, r: RULES.saltRadius, t: RULES.saltTime });
  emit(S, { t: 'jar', x: s.x, y: s.y, z: s.z, direct }); noise(S, s.x, s.z, 22, s.by);
  if (S.gear && !done) shards(S, { ...s, k: 'salt' });
  if (direct) stunMonster(S, K.stun, s.by);
}

export function step(S, dt = DT) {
  if (S.over) return;
  S.t += dt;
  const near = S.noises; if (near.length && S.t - near[0].t > 1.2) S.noises = near.filter((n) => S.t - n.t <= 1.2);

  const all = S.mons, one = all[0];
  for (const g of S.g) if (g.bot && g.state === 'free') { S.mon = closest(S, g); thinkGardener(S, g, dt); }
  for (const m of all) if (m.bot || S.pilot) { S.mon = m; thinkMonster(S, dt); }
  for (const l of S.lamps) l.hands = 0;
  for (const g of S.g) { S.mon = closest(S, g); stepGardener(S, g, dt); }
  stepLock(S, dt); if (S.doors.length) stepGates(S, dt, (m, t, by) => { S.mon = m; if (m.stun <= 0 && !(m.crushed > S.t)) { m.crushed = S.t + 8; if (m.grab) letGo(S, m, 'drop'); m.stun = t; m.lunge = m.wind = 0; m.vx *= 0.1; m.vz *= 0.1; emit(S, { t: 'stun', m: m.id, x: m.x, y: m.y + 2, z: m.z, by, gate: true }); if (by >= 0 && S.g[by]) S.g[by].stat.stuns++; } });
  for (const m of all) { S.mon = m; stepMonster(S, dt); if (m.grab) stepGrip(S, m, dt, strike); }
  // срок вышел: укушенный падает там, где стоял
  if (S.bite) for (const g of S.g) if (g.bit > 0 && g.state === 'free') { g.bit = Math.max(1e-3, g.bit - dt); if (g.bit <= 1e-3 && g.ground) { evict(S, g); g.state = 'turn'; g.turnT = S.kill.turn; g.dead = S.t; g.fall = g.yaw; bleedOut(S, g); g.vx = g.vy = g.vz = 0; g.roll = 0; g.acting = 0; g.sneak = false; emit(S, { t: 'fall', id: g.id, x: g.x, y: g.y, z: g.z }); noise(S, g.x, g.z, 12, g.id); } }
  if (S.big) chill(S, dt);
  for (const g of S.g) if (g.state === 'turn' && (g.turnT -= dt) <= 0) rise(S, g);

  for (const l of S.lamps) {
    l.cool = Math.max(0, l.cool - dt); l.smash = Math.max(0, l.smash - dt * 0.25);
    if (l.hands && !l.lit) {
      l.prog += dt / RULES.lampLight * (l.hands === 1 ? 1 : l.hands === 2 ? 1.5 : 1.75);
      if (l.prog >= 1) {
        l.lit = true; l.prog = 1; l.smash = 0; l.burn = S.kill ? S.kill.lampBurn : RULES.lampBurn;
        for (const g of S.g) if (g.acting > 0 && g.focus?.o === l) g.stat.lamps++;
        emit(S, { t: 'lit', id: l.id, by: l.by, x: l.x, y: l.y + 2.4, z: l.z }); noise(S, l.x, l.z, 34, l.by);
      }
    } else if (l.lit) {
      l.burn -= dt;
      if (l.burn <= 0) { l.lit = false; l.prog = 0; l.cool = 4; emit(S, { t: 'fade', id: l.id, x: l.x, y: l.y + 2.4, z: l.z }); }
    } else l.prog = Math.max(0, l.prog - dt * 0.025);
  }
  for (const v of S.valves) { v.steam = Math.max(0, v.steam - dt); v.cd = Math.max(0, v.cd - dt); v.prog = Math.max(0, v.prog - dt * 0.5); }
  // новая банка не появляется у игрока на глазах
  if (!S.ward) for (const j of S.jars) if (!j.on && (j.t -= dt) <= 0 && !(S.gear && S.human >= 0 && S.human < 100 && hyp(j.x - S.g[S.human].x, j.z - S.g[S.human].z) < 26)) j.on = true;
  if (S.gear) { for (const g of S.g) if (g.state !== 'free' && g.state !== 'held' && (g.jar > 0 || g.torch || g.hold)) spill(S, g); stepItems(S, dt); }
  stepLoose(S, dt);
  for (const s of S.salt) s.t -= dt;
  S.salt = S.salt.filter((s) => s.t > 0);
  for (const s of S.shots) {
    s.t += dt; s.vy -= 16 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    const m = all.find((m) => hyp(s.x - m.x, s.z - m.z) < 1.35 && s.y > m.y - 0.2 && s.y < m.y + 3.6), gy = S.map.ground(s.x, s.z, 0.1, s.y + 0.4);
    if (m) { S.mon = m; s.dead = true; breakJar(S, s, true); }
    else if (s.y <= gy + 0.05 || s.t > 4) { s.dead = true; s.y = gy + 0.1; breakJar(S, s, false); }
    else {
      const p = { x: s.x, z: s.z };
      if (S.map.collide(p, 0.12, s.y)) { s.dead = true; s.x = p.x; s.z = p.z; breakJar(S, s, false); }
    }
  }
  S.shots = S.shots.filter((s) => !s.dead);

  const lit = S.lamps.reduce((a, l) => a + (l.lit ? 1 : 0), 0);
  S.litCount = lit;
  if (S.big) S.dawn = Math.min(1, S.t / S.kill.time);
  else if (one.sleep <= 0 && S.ends) { S.up ??= S.t - dt; S.dawn = Math.min(1, (S.t - S.up) / (S.ends - S.up)); }
  else if (one.sleep <= 0) S.dawn = Math.min(1, S.dawn + (S.kill ? dt * (1 + (S.kill.boost || 0) * lit) / S.kill.time : dt * (1 + RULES.lampBoost * lit) / RULES.dawn) / S.night);
  if (S.kill && !S.finale && (S.ends ? S.t >= S.ends - S.kill.last : S.dawn >= 1 - S.kill.last / S.kill.time / S.night)) { S.finale = true; emit(S, { t: 'finale' }); }
  one.fed = S.g.filter((g) => g.state === 'out' && !g.host).length;
  const left = S.g.filter(kept), alive = left.length;
  if (S.kill?.plague && alive === 1 && !left[0].lone) { const g = left[0]; g.lone = true; g.stamina = G.stamina; g.tired = false; emit(S, { t: 'lone', id: g.id, x: g.x, y: g.y, z: g.z }); }
  // Режиссёр: сравнивает, сколько сил осталось у людей, с тем, сколько должно быть к этому часу,
  // и чуть ускоряет или притормаживает чудовище. Пределы узкие: умелый игрок всё равно решает исход.
  if (one.sleep <= 0) {
    const n = S.big ? S.start : RULES.gardeners, force = S.g.reduce((a, g) => a + (kept(g) ? (g.hurt ? 0.6 : 1) : g.state === 'pod' ? 0.45 : 0), 0) / n, plan = Math.max(0, 1 - S.goal * S.dawn ** RULES.arc);
    S.tempo += (cl((force - plan) * RULES.lead, -(S.kill?.ease || (one.bot || S.pilot ? RULES.ease : RULES.easeHand)), one.bot || S.pilot ? RULES.push : RULES.pushHand) - S.tempo) * Math.min(1, dt * 0.3);
  }
  // затишье: сколько секунд рядом с живым человеком никого нет. По нему чудовище-бот решает, куда брести (bots.js)
  if (S.human >= 0 && S.human < 100) { const g = S.g[S.human]; let near = !prey(g), up = false; if (!near) for (const m of all) if (!m.hid && m.sleep <= 0) { up = true; if ((m.chasing && m.bot && m.brain.target === g.id) || hyp(m.x - g.x, m.z - g.z) < 25) { near = true; break; } } S.lull = near || !up ? 0 : (S.lull || 0) + dt; } else S.lull = 0;   // пока чудовище не встало, счёт не идёт: первая жертва ночи выбирается без поправок
  S.mon = S.human >= 100 ? all.find((m) => m.id === S.human) : S.human >= 0 && S.g[S.human].state === 'turn' ? all.find((m) => m.id === (S.g[S.human].by ?? 100)) : closest(S, S.human >= 0 ? S.g[S.human] : one);
  if (!alive) finish(S, 'monster'); else if (S.dawn >= 1) finish(S, 'gardeners');
}

function finish(S, who) {
  S.over = { who, t: S.t, free: S.g.filter(kept).length };
  emit(S, { t: 'end', who });
}
export { DOME };
