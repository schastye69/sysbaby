// Объёмный звук: у каждого источника есть место, стены глушат, комната отвечает своим эхом.
import { SR, synth } from './samples.js';
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + (b - a) * Math.random(), pick = (L) => L[(Math.random() * L.length) | 0];
// Комнаты: длина эха, задержка первого отражения, яркость, доля эха, звон металла
const HALL = { dome: [3, 0.03, 0.62, 0.5, 0], glass: [1.5, 0.009, 0.7, 0.34, 0], brick: [0.8, 0.006, 0.3, 0.3, 0], iron: [2.1, 0.012, 0.42, 0.42, 1], hall: [2.7, 0.011, 0.5, 0.52, 0], ward: [1.1, 0.008, 0.36, 0.34, 0], tiled: [1.7, 0.006, 0.74, 0.5, 0], dull: [0.55, 0.005, 0.24, 0.22, 0], snow: [0.3, 0.05, 0.2, 0.07, 0] };
const KIND = ['snow', 'glass', 'glass', 'glass', 'dome', 'glass', 'brick', 'iron', 'glass', 'dome', 'glass', 'snow', 'brick', 'glass', 'snow', 'iron', , , , , 'hall', 'hall', 'ward', 'dull', 'dull', 'ward', 'ward', 'tiled', 'ward', 'tiled', 'tiled', 'hall', 'tiled', 'ward', 'iron', 'iron', 'tiled', 'hall'], FLOOR = ['snow', 'soil', 'tile', 'soil', 'tile', 'soil', 'wood', 'tile', 'tile', 'tile', 'tile', 'snow', 'wood', 'soil', 'ice', 'soil', , , , , 'tile', 'tile', 'wood', 'wood', 'tile', 'wood', 'wood', 'tile', 'tile', 'tile', 'tile', 'wood', 'tile', 'tile', 'tile', 'tile', 'tile', 'tile'];   // с одиннадцатой - усадьба: двор, дом, теплица, лёд, сарай
const VOICE = {   // [тихий голос, вой]: образец, высота, громкость
  wood: [[['creak', 0.55, 0.5], ['creak', 0.8, 0.4], ['drag', 0.6, 0.5]], [['creak', 0.42, 1], ['cry', 0.34, 0.8], ['land', 0.6, 0.7]]],
  glass: [[['tick', 1, 0.45], ['shard', 1, 0.35], ['shard', 0.7, 0.35]], [['smash', 0.55, 0.8], ['shard', 0.45, 0.8], ['cry', 0.62, 0.5]]],
  wings: [[['wing', 0.8, 0.6], ['cloth', 0.5, 0.6], ['wing', 1.2, 0.4]], [['wing', 0.55, 1], ['cry', 0.27, 0.9], ['wing', 0.9, 0.7]]],
  child: [[['giggle', 1, 0.3], ['song', 1, 0.32], ['giggle', 0.9, 0.26]], [['cry', 1.7, 0.7], ['cry', 0.5, 0.7], ['giggle', 0.55, 0.6]]],
  drown: [[['gurgle', 1, 0.42], ['gurgle', 0.8, 0.42], ['water', 0.6, 0.3]], [['cry', 0.58, 0.9], ['gurgle', 0.68, 1], ['cry', 1.1, 0.35]]],
  bone: [[['rattle', 1, 0.38], ['rattle', 0.8, 0.38], ['creak', 1.5, 0.25]], [['cry', 0.84, 0.8], ['rattle', 0.6, 1], ['cry', 0.4, 0.6]]],
};

// чем хватает и чем кусает: сухие ветви, стекло, крючья и жвала, мокрые щупальца и челюсть
const LIMB = { wood: [['creak', 0.8, 1], ['leaf', 0.7, 0.8]], glass: [['shard', 0.6, 0.6], ['tick', 0.5, 0.8]], wings: [['wing', 0.8, 0.9], ['clack', 0.7, 0.5]], child: [['soil', 0.6, 1], ['drag', 1.4, 0.8]], drown: [['soil', 0.6, 1], ['drag', 1.3, 0.7], ['water', 1.3, 0.25]], bone: [['clack', 0.55, 0.9], ['crunch', 1.4, 0.35]] };
const MAW = { wood: [['creak', 0.5, 1], ['leaf', 0.55, 1.1], ['tear', 0.6, 0.35]], glass: [['shard', 0.5, 0.9], ['creak', 1.7, 0.4]], wings: [['clack', 0.8, 1], ['clack', 1.1, 0.8], ['bmoth', 0.8, 0.8]], child: [['giggle', 0.62, 0.7], ['crunch', 0.55, 0.45], ['bchild', 0.75, 0.9]], drown: [['gurgle', 0.75, 0.9], ['crunch', 0.55, 0.45], ['bdrown', 0.8, 0.9]], bone: [['rattle', 0.85, 0.9], ['crunch', 0.75, 0.6], ['bbone', 0.8, 0.9]] };
const JAW = { wood: ['crunch', 0.72], glass: ['shard', 0.8], wings: ['clack', 0.6], child: ['crunch', 1.05], drown: ['crunch', 0.9], bone: ['crunch', 1.25] };
// Тело каждого чудовища: [чем «дышит», чем принюхивается, секунд на вдох и выдох в покое, громкость дыхания, громкость принюхивания]. Ни одно не шипит воздухом: воздухом дышат только люди
const BODY = { wood: ['broot', 'sroot', 3.3, 0.9, 1], glass: ['bglass', 'sglass', 2.7, 0.9, 1], wings: ['bmoth', 'smoth', 1.5, 1, 2.2], child: ['bchild', 'schild', 2.6, 0.2, 0.8], drown: ['bdrown', 'sdrown', 2.7, 0.55, 1], bone: ['bbone', 'sbone', 2.3, 0.55, 1] };
// замах перед броском: у каждого своим материалом
const WIND = { wood: [['creak', 1.9, 0.9], ['leaf', 0.9, 0.6]], glass: [['shard', 1.5, 0.6], ['tick', 0.7, 0.8]], wings: [['wing', 1.7, 0.9], ['clack', 1, 0.5]], child: [['giggle', 1.5, 0.5], ['soil', 0.8, 0.8]], drown: [['gurgle', 1.5, 0.7], ['soil', 0.8, 0.8]], bone: [['rattle', 1.5, 0.8], ['clack', 0.6, 0.7]] };
// Записи вместо синтеза. Имя набора (любой ключ из samples.js: ain, aout, broot, cry, grunt...) -> файлы рядом с игрой, например { ain: ['sounds/ain-1.m4a', 'sounds/ain-2.m4a'] }.
// Набор подменяется целиком, когда все его файлы загрузились; не загрузились - остаётся синтез. bed_wind, bed_press и bed_flame - петли вместо ветра, гула погони и огня лампы
export const PACK = {};
const SLIDE = { low: [['cloth', 0.9, 1], ['drag', 1.5, 0.45]], lock: [['bolt', 1.3, 0.4, 0.05], ['creak', 1.6, 0.4, 0.12], ['cloth', 1, 0.8, 0.5], ['slats', 1.5, 0.25, 0.95], ['bolt', 0.95, 0.65, 1.2]], unlock: [['bolt', 1.2, 0.5, 0], ['creak', 1.7, 0.4, 0.06], ['cloth', 1, 0.8, 0.3], ['steel', 1.9, 0.2, 0.62]], table: [['cloth', 0.9, 1], ['drag', 1.5, 0.45]], crate: [['creak', 1.1, 0.7, 0.12], ['thump', 1.5, 0.35, 0.64], ['cloth', 1, 0.9, 0.72], ['planks', 1, 0.7, 1], ['thump', 1.2, 0.45, 1.6]], uncrate: [['creak', 1.25, 0.6, 0.08], ['cloth', 1, 0.9, 0.38], ['thump', 1.4, 0.3, 0.7], ['planks', 0.9, 1, 1.18], ['thump', 1.05, 0.7, 1.2]], boat: [['drag', 1.1, 0.8], ['planks', 0.8, 0.6], ['snow', 0.8, 0.7]], hay: [['straw', 1, 1.2], ['straw', 0.8, 1], ['cloth', 1, 0.6]] };

export class Sound {
  constructor() { this.on = false; this.vol = 0.9; this.voice = 'wood'; this.raw = {}; this.bank = {}; this.ear = { x: 0, y: 1.6, z: 0, yaw: 0, pitch: 0 }; this.wall = null; this.hush = 0; this.box = 0; this.cryT = -99; this.hole = 0; this.held = 0; this.debt = 0; }
  // считается во время загрузки, по одному набору за шаг
  *prepare() { for (const [k, L] of synth()) { this.raw[k] = L; yield k; } }
  start() {
    if (this.on) { this.c.resume?.(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A({ latencyHint: 'interactive' }); this.on = true; if (!this.raw.tile) for (const k of this.prepare()) void k;
    for (const k in this.raw) { this.bank[k] = this.raw[k].map((d) => { const b = c.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); return b; }); } this.raw = { tile: 1 };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 9; lim.ratio.value = 9; lim.attack.value = 0.002; lim.release.value = 0.16;
    // после сжатия - мягкий потолок: до -2,5 дБ звук не тронут, выше плавно ложится под 0 дБ. Срезов по цифре не бывает, что бы ни сложилось
    const top = this.gain(1 / 1.5), cv = new Float32Array(2049), sh = c.createWaveShaper(); for (let i = 0; i < 2049; i++) { const u = (i - 1024) / 1024 * 1.5, a = Math.abs(u); cv[i] = Math.sign(u) * (a < 0.75 ? a : 0.75 + 0.23 * Math.tanh((a - 0.75) / 0.23)); } sh.curve = cv; this.chain(lim, top, sh, c.destination);
    this.master = this.gain(this.vol); this.master.connect(lim); this.send = this.gain(1);
    // два эха: старая комната гаснет, новая проступает
    this.halls = {}; this.revs = [0, 1].map(() => { const v = c.createConvolver(), i = this.gain(0), g = this.gain(1); v.normalize = false; this.chain(this.send, i, v, g, this.master); return { v, i }; }); this.cur = 0;
    this.pool = Array.from({ length: 11 }, () => this.place()); this.mon = this.place(); this.flame = this.place(); this.cart = this.place(); this.cg = null;
    const nb = this.nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const wind = (f, q, p) => { const g = this.gain(0), b = this.filt('bandpass', f, q), s = c.createStereoPanner(), n = this.noise(); s.pan.value = p; this.chain(n, b, g, s, this.master); return { g, b, n }; };
    this.wl = wind(310, 1.1, -0.7); this.wr = wind(420, 1.3, 0.7); this.whistle = wind(1150, 14, 0.2);
    // гул погони: не музыка, а давление в ушах
    this.press = this.gain(0); this.pn = []; for (const [f, q, v] of [[118, 26, 1], [125, 26, 1], [236, 34, 0.5]]) { const n = this.noise(); this.pn.push(n); this.chain(n, this.filt('bandpass', f, q), this.gain(v), this.press); } this.press.connect(this.master);
    this.fg = this.gain(0); this.fl = this.filt('lowpass', 320, 0.7); this.fn = this.noise(); this.chain(this.fn, this.fl, this.fg, this.flame.lp);
    Object.assign(this, { kind: '', gust: 0.5, gustT: 0, tickT: 3, creakT: 9, dripT: 4, br: 0, brIn: true, beat: 0, mb: 0, mIn: true, mv: 5, occT: 0, t0: 0 }); this.hall('glass'); for (const k in PACK) this.swap(k, PACK[k]); for (const q of this.later || []) this.swap(...q); this.later = null;
  }
  // Запись вместо синтеза: адреса файлов рядом с игрой, готовые AudioBuffer или Float32Array на частоте SR. До первого касания экрана просьба ждёт своей очереди
  async swap(k, list) {
    if (!this.on) { (this.later ||= []).push([k, list]); return false; }
    try { const c = this.c, L = await Promise.all(list.map(async (q) => { if (q instanceof Float32Array) { const b = c.createBuffer(1, q.length, SR); b.copyToChannel(q, 0); return b; } return typeof q === 'string' ? c.decodeAudioData(await (await fetch(q)).arrayBuffer()) : q; })); if (k.startsWith('bed_')) this.bed(k.slice(4), L[0]); else this.bank[k] = L; return true; } catch { return false; }
  }
  // петля записи вместо шумовой подложки: ветер, гул погони, огонь лампы. Громкостью по-прежнему правит игра
  bed(k, b) { const [to, old] = { wind: [this.wl.g, [this.wl.n, this.wr.n, this.whistle.n]], press: [this.press, this.pn], flame: [this.fg, [this.fn]] }[k] || []; if (!to) return; for (const n of old) { try { n.stop(); } catch { /* уже остановлен */ } n.disconnect(); } const s = this.c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to); s.start(); old.length = 0; old.push(s); }
  gain(v) { const g = this.c.createGain(); g.gain.value = v; return g; }
  filt(type, f, q = 1) { const n = this.c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }
  noise() { const s = this.c.createBufferSource(); s.buffer = this.nb; s.loop = true; s.start(0, Math.random() * 2); return s; }
  chain(...n) { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }
  // место в пространстве: глушение, слух двумя ушами, своя доля эха
  place() {
    const c = this.c, lp = this.filt('lowpass', 18000, 0.4), g = this.gain(1), wet = this.gain(0.3), p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'linear'; p.rolloffFactor = 0;
    this.chain(lp, g, p, this.master); this.chain(lp, wet, this.send); return { lp, g, wet, p, end: 0 };
  }
  hall(k) {
    if (k === this.kind) return; this.kind = k; const c = this.c, t = c.currentTime;
    if (!this.halls[k]) {
      const [len, pre, br, , iron] = HALL[k], sr = c.sampleRate, n = len * sr | 0, b = c.createBuffer(2, n, sr);
      for (let q = 0; q < 2; q++) {
        const d = b.getChannelData(q), p = pre * sr | 0; let l = 0, e = 0;
        for (let i = p; i < n; i++) { const u = (i - p) / (n - p), a = br * (1 - u * 0.8); l += a * ((Math.random() * 2 - 1) - l); const v = l * Math.exp(-u * 6.9) * Math.min(1, (i - p) / (sr * 0.02) + 0.15); d[i] = v; e += v * v; }
        for (let j = 0; j < 7; j++) { const i = p + (rnd(0.001, 0.05) * sr * (len > 2 ? 1.7 : 1) | 0); if (i < n) d[i] += rnd(-0.5, 0.5) * br; }
        if (iron) for (const f of [173, 291, 447]) for (let i = p; i < n; i++) d[i] += Math.sin(i * f * 6.283 / sr + q) * 0.035 * Math.exp(-(i - p) / sr * 3.4);
        const m = 1 / Math.sqrt(e + 0.2); for (let i = 0; i < n; i++) d[i] *= m;
      }
      this.halls[k] = b;
    }
    const o = this.revs[this.cur], v = this.revs[this.cur ^= 1]; v.v.buffer = this.halls[k]; v.i.gain.setTargetAtTime(HALL[k][3], t, 0.12); o.i.gain.setTargetAtTime(0, t, 0.12);
  }
  set(g, v, t = 0.25) { if (this.on) (g.gain || g).setTargetAtTime(v, this.c.currentTime, t); }
  // что между ухом и источником: 0 - воздух, дальше кирпич и стекло
  // Даль читается на слух: чем дальше, тем глуше, тише и больше комнаты. flat - колокол на башне: он далеко всегда. box - слушатель сидит в ящике: мир снаружи идёт сквозь доски
  aim(ch, x, y, z, v, wet, soft, flat) {
    const e = this.ear, t = this.c.currentTime, [b, g] = this.wall ? this.wall(x, y, z) : [0, 0], bx = this.box; let d = Math.hypot(x - e.x, y - e.y, z - e.z), thick = Math.min(1.5, b), loss = 0.62 ** Math.min(2, b);
    // стена глушит, но по коридору звук обойдёт её: слышно то, что громче, и оттуда, откуда оно пришло
    if (b > 0 && !flat && this.air) { const w = this.air.way(x, z); if (w) { const k = 0.9 - 0.14 * w.turn, D = Math.hypot(w.d, y - e.y); if (k * (2.2 + d) > loss * (2.2 + D)) { const q = D / (Math.hypot(w.x - e.x, w.z - e.z) || 1); x = e.x + (w.x - e.x) * q; z = e.z + (w.z - e.z) * q; d = D; loss = k; thick = 0.1 + 0.16 * w.turn; } } }
    const f = Math.max(170, 19000 / (1 + d * 0.11) * 0.055 ** thick * 0.62 ** Math.min(3, g) * (1 - 0.95 * bx)), a = v * 2.2 / (2.2 + d) * (flat ? 1 : 1 / (1 + (d / 34) ** 2)) * loss * 0.86 ** Math.min(3, g) * (1 - 0.3 * bx), w = wet * (0.35 + Math.min(1, d / 24)) * (1 - 0.6 * bx);
    const P = ch.p, put = (n, k) => (soft ? n.setTargetAtTime(k, t, 0.06) : n.setValueAtTime(k, t)); put(P.positionX, x); put(P.positionY, y); put(P.positionZ, z); put(ch.lp.frequency, f); put(ch.g.gain, a); put(ch.wet.gain, a * w * (1 + thick * 0.5)); return d;
  }
  play(k, o = {}) {
    if (!this.on) return; const L = this.bank[k]; if (!L) return; const c = this.c, t = c.currentTime + (o.delay || 0), s = c.createBufferSource(), g = this.gain((o.v ?? 1) * rnd(0.86, 1)); s.buffer = o.i === undefined ? pick(L) : L[o.i % L.length]; s.playbackRate.value = (o.rate || 1) * rnd(0.95, 1.06); s.connect(g); const len = s.buffer.duration / s.playbackRate.value;
    if (o.ch) g.connect(o.ch.lp);
    else if (o.x === undefined) { let n = g; if (o.lp) { n = this.filt('lowpass', o.lp, 0.5); g.connect(n); } n.connect(this.master); if (o.wet) this.chain(n, this.gain(o.wet), this.send); }
    else { if (Math.hypot(o.x - this.ear.x, o.z - this.ear.z) > (o.reach || 40)) return; let ch = this.pool[0]; for (const q of this.pool) if (q.end < ch.end) ch = q; ch.end = t + len; const bx = this.box; if (o.open) this.box = 0; this.aim(ch, o.x, o.y ?? 1, o.z, 1, o.wet ?? 1, false, o.flat); this.box = bx; g.connect(ch.lp); }
    s.start(t); s.onended = () => { s.disconnect(); g.disconnect(); };
  }
  steam(o) { const c = this.c, t = c.currentTime, g = this.gain(0), s = this.noise(), ch = this.pool[0]; ch.end = t + 3; this.aim(ch, o.x, o.y, o.z, 1, 1); g.gain.linearRampToValueAtTime(0.7, t + 0.06); g.gain.setTargetAtTime(0, t + 0.9, 0.5); this.chain(s, this.filt('highpass', 1800), g, ch.lp); s.stop(t + 4); }
  say(loud, o) { const V = VOICE[this.voice] || VOICE.wood; if (loud) V[1].forEach(([k, r, v], i) => this.play(k, { ...o, rate: r, v: v * (o.v ?? 1), delay: i * 0.05 })); else { const [k, r, v] = pick(V[0]); this.play(k, { ...o, rate: r, v: v * (o.v ?? 1) }); } }
  set2(T, P, v, delay = 0) { (T[this.voice] || T.wood).forEach(([k, q, w], i) => P(k, { v: v * w, rate: q, delay: delay + i * 0.09 })); }
  // ладонью по фонарику: глухой хлопок кожи и звяканье корпуса
  tap() { this.play('cloth', { v: 0.35, rate: 1.7, wet: 0.2 }); this.play('tile', { v: 0.22, rate: 2.3, wet: 0.25 }); }
  step(e, own) {
    const k = e.water ? 'water' : e.grass ? 'leaf' : { ice: 'tile' }[FLOOR[e.room]] || FLOOR[e.room] || 'tile', l = cl(e.loud / 16, 0.05, 1), o = own ? { wet: 0.22, v: 0.3 * l } : { x: e.x, y: (e.y || 0) + 0.1, z: e.z, v: 1.5 * l, reach: 10 + e.loud * 1.2 };
    if (e.delay) o.delay = e.delay; this.play(k, o); if (e.grass) this.play('soil', { ...o, v: o.v * 0.5 }); if (own) this.play('cloth', { v: 0.02 + 0.07 * l, delay: 0.09, rate: rnd(0.9, 1.3) });
  }
  // вещь ударилась: звучит и она сама, и то, обо что ударилась. Снег и земля почти всё съедают
  knock(e) {
    const v = cl((e.v - 0.5) / 6) ** 0.8, o = { x: e.x, y: e.y, z: e.z, reach: 9 + v * 40 }, f = e.wood ? 'wood' : FLOOR[e.room] || 'tile', soft = !e.side && !e.wood && (f === 'snow' || f === 'soil'), b = { torch: 'can', pot: 'clay' }[e.k] || 'chink';
    if (e.water) { this.play('water', { ...o, v: 0.3 + v, rate: 1.4 }); return; }
    this.play(b, { ...o, v: (0.12 + 1.25 * v) * (soft ? 0.16 : 1), rate: 1.06 - 0.12 * v }); if (e.side) this.play(KIND[e.room] === 'glass' || KIND[e.room] === 'dome' ? 'tick' : 'tile', { ...o, v: 0.7 * v, rate: 0.8 }); else this.play({ ice: 'tile' }[f] || f, { ...o, v: (soft ? 0.9 : 0.55) * v + 0.04, rate: soft ? 1.1 : 1.35 });
  }
  // обстановка: по голосу слышно, что упало. Чем сильнее удар, тем громче и ярче
  clang(e) {
    const v = cl((e.v - 0.3) / 7) ** 0.75, o = { x: e.x, y: e.y, z: e.z, reach: 12 + e.r * 2 }, [k, q, w, f] = { drip: ['clang', 1.12, 1, 'tile'], wheel: ['clang', 0.66, 0.9, 'thump'], stool: ['clang', 0.84, 0.9, 'tile'], bin: ['pan', 0.6, 1, 'tile'], dish: ['pan', 1.45, 0.75, 'tick'], vial: ['chink', 0.9, 0.8, 'tick'], screen: ['clack', 0.7, 0.8, 'thump'] }[e.k] || ['clang', 1, 1, 'tile'];
    this.play(k, { ...o, v: 0.1 + 1.7 * v * w, rate: q }); if (v > 0.15) this.play(f, { ...o, v: 0.6 * v, rate: e.side ? 0.8 : 1 }); if (e.k === 'wheel' && v > 0.3) this.play('slats', { ...o, v: 0.35 * v, rate: 1.3 });
  }
  // шторы между койками: шорох ткани и стук крючков в рельсе. Раз она шуршит - значит, её кто-то задел
  sway(w) { const k = cl((w.v - 0.25) / 2.2), o = { x: w.x, y: 1.4, z: w.z, reach: 16 }; this.play('cloth', { ...o, v: 0.22 + 0.9 * k, rate: 0.6 + 0.2 * k }); this.play('tick', { ...o, y: 2.2, v: 0.05 + 0.22 * k, rate: 2.1 }); }
  // что катится ближе всех: гул колёс по полу. o: x, y, z, v - скорость
  rolling(o) {
    if (!this.on) return; if (!this.cg) { const L = this.bank.trundle; if (!L || !o) return; const n = this.c.createBufferSource(); n.buffer = L[0]; n.loop = true; this.cg = this.gain(0); n.connect(this.cg); this.cg.connect(this.cart.lp); this.cn = n; n.start(); }
    if (o) { this.aim(this.cart, o.x, o.y, o.z, 1, 0.8, 1); this.cn.playbackRate.setTargetAtTime(0.6 + Math.min(1.2, o.v * 0.13), this.c.currentTime, 0.06); } this.set(this.cg, o ? Math.min(0.9, o.v * 0.16) : 0, o ? 0.05 : 0.12);
  }
  // свой шаг в длинном коридоре возвращается от дальней стены: кажется, что кто-то ступает следом
  answer(e, air, yaw) { if (!this.on || e.loud < 6) return; for (const a of [0, Math.PI]) { const s = Math.sin(yaw + a), c = Math.cos(yaw + a), d = air.wall(this.ear.x, this.ear.z, s, c, 56); if (d < 13) continue; this.play(FLOOR[e.room] === 'wood' ? 'wood' : 'tile', { x: this.ear.x + s * d, y: 1, z: this.ear.z + c * d, v: 0.9 * cl(e.loud / 16, 0.2, 1), delay: 2 * d / 343, reach: 99, wet: 1.4, rate: 0.92 }); } }
  event(e, me) {
    if (!this.on) return; const own = e.id === me && me !== undefined, at = e.x !== undefined && !own ? { x: e.x, y: (e.y || 0) + 1, z: e.z } : {}, P = (k, o) => this.play(k, { ...at, wet: own ? 0.3 : 1, ...o }), mon = e.m === undefined ? me >= 100 : e.m === me, far = { reach: 90 }, B = (k, v, rate = 1, delay = 0) => this.play(k, { v, rate, delay });   // B - своё дыхание: сухо, по центру, у самых губ
    switch (e.t) {
      case 'step': this.step(e, own); break;
      case 'jump': P('cloth', { v: own ? 0.2 : 0.8, rate: 1.2 }); if (own) B('aout', 0.07, 1.4); break;
      case 'unplug': this.play('click', { ...at, v: 0.5, rate: 0.8 }); break; case 'crack': this.play('smash', { ...at, y: e.y, v: 0.35 + 0.5 * cl(e.v / 5), rate: 1.45, reach: 40 }); this.play('thump', { ...at, v: 0.8, rate: 1.3 }); break;
      case 'squeak': P('squeak', { v: (own ? 0.16 : 0.75) * cl(e.v / 8), rate: 0.94 + 0.12 * cl(1 - e.v / 9) }); break;
      case 'vault': P('thump', { v: own ? 0.3 : 1.3, rate: 1.25 }); P('cloth', { v: own ? 0.3 : 1.1, rate: 0.9, delay: 0.05 }); P('grunt', { v: (own ? 0.22 : 0.6) * (0.5 + e.up * 0.5), rate: 1.1, delay: 0.04 }); P('land', { v: own ? 0.22 : 0.8, delay: 0.3 + e.up * 0.25 }); break;
      case 'land': P(e.water ? 'water' : 'land', { v: own ? 0.4 : 1.3 }); P('cloth', { v: own ? 0.12 : 0.5 }); break;
      case 'roll': P('cloth', { v: own ? 0.4 : 1.2, rate: 0.8 }); P('land', { v: own ? 0.3 : 1, delay: 0.16 }); P('cloth', { v: own ? 0.25 : 0.8, delay: 0.22 }); break;
      case 'mstep': { const o = mon ? { x: undefined, wet: 0.35, v: 0.3 } : { v: 1.5 }; if (this.voice === 'glass') { P('tick', { ...o, rate: 0.6 }); P('shard', { ...o, v: o.v * 0.35, rate: 0.8 }); P('land', { ...o, v: o.v * 0.5 }); } else if (this.voice === 'child') { P('soil', { ...o, rate: 0.7 }); P('drag', { ...o, v: o.v * 0.4, rate: 1.5 }); P('clay', { ...o, v: o.v * 0.16, rate: 0.55 }); } else if (this.voice === 'drown') { P('soil', { ...o, rate: 0.62 }); P('drag', { ...o, v: o.v * 0.4, rate: 1.4 }); P('water', { ...o, v: o.v * 0.14, rate: 1.5 }); } else if (this.voice === 'bone') { P('clack', { ...o, v: o.v * 0.75, rate: 0.62 }); P('wood', { ...o, v: o.v * 0.5, rate: 1.7 }); P('tick', { ...o, v: o.v * 0.25, rate: 0.55 }); } else if (this.voice === 'wings') { P('wood', { ...o, v: o.v * 0.6, rate: 1.5 }); P('cloth', { ...o, rate: 0.5 }); } else { P('drag', { ...o, v: o.v * 0.75, rate: 0.85 }); P('creak', { ...o, v: o.v * 0.5, rate: 1.35 }); P('land', { ...o, v: o.v * 0.5, rate: 0.7 }); }   // корни: тяжёлый шаг и скрип, который слышно и без низов
        if (!mon && this.box > 0.4) { const d = Math.hypot(e.x - this.ear.x, e.z - this.ear.z); if (d < 5) this.play('thump', { v: 0.2 * (1 - d / 5) * this.box, rate: 1.5, lp: 700 }); } break; }
      case 'wake': this.say(1, mon ? { v: 0.6, wet: 0.6 } : { ...at, v: 2.4, ...far }); this.play('slab', { ...(mon ? {} : at), v: mon ? 0.5 : 2, wet: 0.8, ...far }); break;
      // погоня: во всё горло - когда гонится за мной или давно молчало; иначе короткий голос, чтобы один и тот же вой не повторялся раз за разом
      case 'hunt': { const t = this.c.currentTime, mine = e.g === me && me !== undefined, big = mine || t - this.cryT > 9; if (big) this.cryT = t; if (mon) this.say(big, { v: big ? 0.7 : 0.5, wet: 0.5 }); else if (big) this.say(1, { ...at, v: mine ? 2.6 : 2.1, ...far }); else this.say(0, { ...at, v: 2.4, ...far }); break; }
      // замах: свой у каждого тела. Если это рядом, на полсекунды пропадает всё остальное - тишина перед броском
      case 'wind': this.set2(WIND, P, mon ? 0.4 : 2.2); if (!mon && e.x !== undefined && Math.hypot(e.x - this.ear.x, e.z - this.ear.z) < 12) this.hole = 0.5; break;
      case 'lunge': P('lunge', { v: mon ? 0.7 : 2.6 }); break;
      case 'caught': case 'wound': P('tear', { v: own || mon ? 0.8 : 2.6, ...far }); { const [k, q] = JAW[this.voice] || JAW.wood; P(k, { v: own || mon ? 0.8 : 2.2, rate: q }); } if (e.k && e.t === 'caught') { P('crunch', { v: own || mon ? 0.9 : 2.4, delay: 0.1, rate: 0.72, reach: 60 }); P('tear', { v: own || mon ? 0.8 : 2.4, delay: 0.24, rate: 0.62, reach: 60 }); P('water', { v: own || mon ? 0.35 : 1, delay: 0.34, rate: 0.8 }); P('land', { v: own ? 0.5 : 1.6, delay: 0.95, rate: 0.8 }); if (!own) for (let i = 0; i < 3; i++) P('crunch', { v: mon ? 0.5 : 1.2, delay: 0.9 + i * 0.36, rate: 0.85 + 0.1 * i }); } if (!own) P('cry', { v: 3.2, delay: 0.05, ...far }); else { this.play('grunt', { v: 0.6, rate: 1.1 }); B('aout', 0.24, 1.2, 0.15); this.play('heart', { v: 0.8, delay: 0.2 }); if (e.t === 'wound') { const [k, q] = JAW[this.voice] || JAW.wood; for (const d of [0.6, 1.15]) this.play(k, { x: e.x, y: 1.8, z: e.z, v: 1.5, rate: q * 0.9, delay: d }); } }   // ранило: оно жуёт там, где укусило, и эти секунды - чтобы уйти
        // укушенного ломает несколько секунд: хрип, шорох одежды, и голос садится
        if (e.bite && !e.soft) for (let i = 0; i < 4; i++) { const d = 0.9 + i * 0.62; P('cry', { v: own ? 0.5 : 1.9 - i * 0.2, rate: 0.82 - i * 0.13, delay: d }); P('cloth', { v: own ? 0.5 : 1.3, rate: 1.2, delay: d + 0.12 }); P('creak', { v: own ? 0.35 : 0.9, rate: 0.8 - i * 0.08, delay: d + 0.3 }); } break;
      case 'fall': P('land', { v: own ? 0.5 : 1.6 }); if (own) B('aout', 0.3, 0.7); else P('exh', { v: 2.2, rate: 0.6 }); for (let i = 0; i < 4; i++) { const d = 0.5 + i * 0.66; P('cry', { v: own ? 0.6 : 2.2 - i * 0.2, rate: 0.8 - i * 0.13, delay: d, ...far }); P('cloth', { v: own ? 0.5 : 1.3, rate: 1.2, delay: d + 0.12 }); P('creak', { v: own ? 0.4 : 1.1, rate: 0.8 - i * 0.08, delay: d + 0.3 }); } break;
      // увидел чужой укус: резкий вдох, шаг назад
      case 'spot': if (!own) { P('inh', { v: 2.4, rate: 1.7, ...far }); P('cry', { v: 1.1, rate: 1.25, delay: 0.22 }); P('cloth', { v: 1.2, rate: 1.5, delay: 0.1 }); } if (e.of === me) this.play('heart', { v: 1 }); break;
      case 'turned': this.say(1, mon ? { v: 0.9, wet: 0.7 } : { ...at, v: 2.8, ...far }); P('tear', { v: mon ? 0.6 : 2, rate: 0.7 }); break;
      case 'lone': this.toll(0.8); if (own) this.play('heart', { v: 1, delay: 0.3 }); break;
      // раж: рёв слышно по всей оранжерее, и с каждой жертвой подряд он ниже
      case 'rage': this.say(1, mon ? { v: 1, wet: 0.7 } : { ...at, v: 3.4, ...far }); this.play('slab', mon ? { v: 0.5, wet: 0.6, rate: 1.25 - 0.1 * Math.min(4, e.n) } : { ...at, v: 2, ...far }); break;
      case 'near': if (own) { this.play('lunge', { v: 0.55, rate: 1.5 }); B('ain', 0.3, 1.25, 0.12); this.play('heart', { v: 0.7, delay: 0.1 }); } break;
      case 'healed': if (own) B('aout', 0.2, 0.8); break;
      case 'cold': if (own) { B('ain', 0.2, 1.15); B('aout', 0.2, 1.1, 0.5); } break;
      case 'froze': if (own) B('aout', 0.3, 0.6); else P('exh', { v: 1.8, rate: 0.5 }); P('land', { v: own ? 0.4 : 1.4, delay: 0.4, rate: 0.8 }); break;
      case 'out0': P('leaf', { v: 1.3, rate: 0.6 }); P('snow', { v: 1.2, delay: 0.1 }); break;
      case 'breath': if (own) { B('ain', 0.13 + 0.1 * (e.v ?? 1)); B('aout', 0.15 + 0.1 * (e.v ?? 1), 1, 0.5); } else { P('inh', { v: 1.5 }); P('exh', { v: 1.5, delay: 0.65 }); } break;
      case 'finale': this.toll(1); this.toll(1, 3.4); this.toll(1, 6.8); this.say(1, { v: 0.5, wet: 1, lp: 900, delay: 1 }); break;
      case 'out': if (own) B('aout', 0.25, 0.6); else P('exh', { v: 1.6, rate: 0.6 }); P('land', { v: own ? 0.4 : 1.4, delay: 0.5, rate: 0.8 }); break;
      case 'lit': P('lunge', { v: 1.5, rate: 1.7, ...far }); P('tick', { v: 1.4, ...far }); for (let i = 0; i < 4; i++) P('tick', { v: 0.7, delay: 0.3 + i * rnd(0.25, 0.6), rate: 1.4 }); break;
      case 'fade': P('leaf', { v: 0.9, rate: 0.55 }); P('tick', { v: 0.8, delay: 0.3 }); break;
      // хват: сперва лапы, потом воздух из груди. Своё слышно изнутри, чужое - через комнату
      case 'seize': { const v = own ? 0.5 : mon ? 0.45 : 1.7; this.play('lunge', { ...at, v: v * 0.8, rate: 1.4, wet: own ? 0.3 : 1 }); P('cloth', { v: v * 1.2, rate: 0.75 }); P('thump', { v: v * 0.9, delay: 0.03 }); this.set2(LIMB, P, v); if (own) { B('ain', 0.32, 1.3, 0.05); this.play('grunt', { v: 0.7, delay: 0.24 }); this.play('heart', { v: 0.8, delay: 0.2 }); } else { P('cry', { v: mon ? 0.9 : 2.8, rate: 1.05, delay: 0.12, ...far }); P('grunt', { v: v * 0.9, delay: 0.7 }); } break; }
      case 'tug': P('cloth', { v: own ? 0.4 : 1.1, rate: 1.4 }); P('grunt', { v: own ? 0.62 : 1.3, rate: e.good ? 1.12 : 0.92, delay: 0.02 }); if (e.good) this.set2(LIMB, P, own ? 0.4 : 1.1, 0.05); break;
      case 'cling': P('drag', { v: own ? 0.5 : 1.3, rate: 1.8 }); P('grunt', { v: own ? 0.7 : 1.4, rate: 1.1 }); break;
      case 'fend': P('thump', { v: own ? 0.5 : 1.3, rate: 1.4 }); P('grunt', { v: own ? 0.8 : 1.5, rate: 1.25 }); this.say(0, mon ? { v: 0.5 } : { ...at, v: 2.4 }); break;
      case 'shake': for (let i = 0; i < 3; i++) P('cloth', { v: own ? 0.5 : 1.3, rate: 1.3, delay: i * 0.13 }); this.set2(LIMB, P, own ? 0.5 : 1.3); P('grunt', { v: own ? 0.6 : 1.3, rate: 0.85, delay: 0.2 }); this.say(0, mon ? { v: 0.6 } : { ...at, v: 2.6, delay: 0.05 }); break;
      case 'shift': P('cloth', { v: own ? 0.4 : 1, rate: 0.9 }); this.set2(LIMB, P, own ? 0.4 : 1.1, 0.06); break;
      case 'maw': this.set2(MAW, (k, o) => this.play(k, { ...(mon ? { wet: 0.3 } : { x: e.x, y: e.y, z: e.z }), ...o }), mon ? 0.5 : 1.9); break;
      // больница: штора падает, рвётся, поднимается; лапа тянется к голове, бросает, тела сталкиваются
      case 'spark': P('zap', { v: mon ? 0.7 : 1.7 }); P('rend', { v: mon ? 0.3 : 0.9, rate: 1.5 }); break; case 'dark': this.play('zap', { ...at, v: 2.2, rate: 0.8, ...far }); this.play('trip', { v: 0.85, wet: 0.9 }); break; case 'join': P('zap', { v: own ? 0.8 : 0.6, rate: 1.7 }); P('tick', { v: 0.9, rate: 0.8 }); break; case 'light': P('click', { v: 1.6, rate: 0.55 }); this.play('trip', { ...at, v: 0.9, rate: 1.25, reach: 60 }); break;
      case 'lockdown': for (let i = 0; i < 3; i++) this.play('klaxon', { v: i ? 0.5 : 0.62, wet: 0.9, delay: i * 1.02, rate: 1 }); break; case 'unlock': this.play('klaxon', { v: 0.28, wet: 0.9, rate: 0.72 }); break;
      case 'slam': P('click', { v: own ? 0.5 : 1.2, rate: 0.7 }); P('bolt', { v: own ? 0.4 : 1.3 }); this.play('slats', { x: e.x, y: 2, z: e.z, v: 2.2, reach: 60, delay: 0.04 }); break;
      case 'shut': this.play('steel', { x: e.x, y: 0.4, z: e.z, v: 3.6, ...far }); this.play('slab', { x: e.x, y: 0.3, z: e.z, v: 0.9, rate: 1.5, ...far }); break;
      case 'lift': P('click', { v: own ? 0.4 : 0.8, rate: 0.8 }); this.play('motor', { x: e.x, y: 2.8, z: e.z, v: 1, reach: 45 }); this.play('slats', { x: e.x, y: 1.5, z: e.z, v: 0.7, rate: 0.6, reach: 40, delay: 0.1 }); break;
      case 'pry': if (e.k === 'lock' || e.k === 'crate') { this.play('bolt', { x: e.x, y: 1.2, z: e.z, v: 1.1, rate: 0.9 }); this.play('creak', { x: e.x, y: 1.4, z: e.z, v: 0.9, rate: 1.1, delay: 0.05 }); } else this.play('drag', { x: e.x, y: 0.5, z: e.z, v: 0.9, rate: 1.2 }); break;
      case 'latch': this.play('bolt', { x: e.x, y: 2.9, z: e.z, v: 1, reach: 40 }); break;
      case 'rend': this.play('rend', { x: e.x, y: 1, z: e.z, v: mon ? 1.6 : 2.9, reach: 80 }); if (e.k < 0.02) this.play('steel', { x: e.x, y: 1.2, z: e.z, v: 1.6, rate: 1.25, reach: 80 }); this.set2(LIMB, (k, o) => this.play(k, { ...(mon ? { wet: 0.3 } : { x: e.x, y: 1.6, z: e.z }), ...o }), mon ? 0.4 : 1.3); break;
      case 'ripped': this.play('rend', { x: e.x, y: 1, z: e.z, v: 3, rate: 0.7, ...far }); this.play('steel', { x: e.x, y: 2.2, z: e.z, v: 3, rate: 0.85, delay: 0.12, ...far }); this.play('slats', { x: e.x, y: 2, z: e.z, v: 2, rate: 1.3, reach: 60 }); break;
      case 'crush': this.play('steel', { x: e.x, y: 2, z: e.z, v: 3, rate: 1.15, ...far }); this.play('crunch', { x: e.x, y: 1.8, z: e.z, v: 1.8, rate: 0.7, reach: 60 }); this.say(1, mon ? { v: 0.8, wet: 0.5 } : { ...at, v: 2.4, delay: 0.05, ...far }); break;
      case 'reach': this.set2(WIND, P, mon ? 0.35 : 1.7); this.play('lunge', { ...(mon ? {} : at), v: mon ? 0.4 : 1.6, rate: 0.75, wet: 0.5 }); break;
      case 'swipe': P('lunge', { v: mon ? 0.6 : 2, rate: 1.7 }); break;
      case 'heave': P('cloth', { v: own ? 0.6 : 1.4, rate: 0.8 }); this.set2(LIMB, P, own || mon ? 0.5 : 1.5); if (own) this.play('grunt', { v: 0.8, rate: 1.2 }); else P('cry', { v: mon ? 0.7 : 2, rate: 1.25, reach: 60 }); this.say(0, mon ? { v: 0.6 } : { ...at, v: 2.4 }); break;
      case 'hurl': P('lunge', { v: own ? 0.8 : 2.4, rate: 1.05 }); P('cry', { v: own ? 0.35 : 2.2, rate: 1.35, delay: 0.05, reach: 70 }); break;
      case 'bowl': { const me2 = own || e.of === me; P('thump', { v: me2 ? 1 : 3 }); P('land', { v: me2 ? 0.8 : 2.4, delay: 0.09 }); P('grunt', { v: me2 ? 0.9 : 1.8, delay: 0.03 }); P('grunt', { v: me2 ? 0.7 : 1.6, delay: 0.16, rate: 1.2 }); P('land', { v: me2 ? 0.6 : 1.8, delay: 0.24, rate: 0.85 }); if (me2) { this.play('heart', { v: 0.8, delay: 0.3 }); B('ain', 0.3, 1.2, 0.7); } break; }
      case 'slipped': P('cloth', { v: own ? 0.55 : 1.5, rate: 1.1 }); this.set2(LIMB, P, own ? 0.5 : 1.4); if (own) { B('aout', 0.28, 1.1, 0.1); B('ain', 0.3, 1.1, 0.5); } this.say(0, mon ? { v: 0.7 } : { ...at, v: 3, delay: 0.15 }); break;
      case 'toss': P('lunge', { v: own ? 0.6 : 1.8, rate: 1.3 }); P('grunt', { v: own ? 0.8 : 1.6, rate: 1.2, delay: 0.08 }); break;
      case 'letgo': case 'getup': P('cloth', { v: own ? 0.4 : 1.1 }); break;
      case 'thud': { const v = cl(e.v / 5, 0.15, 1), g = e.room > 19 ? FLOOR[e.room] === 'tile' : KIND[e.room] === 'glass' || KIND[e.room] === 'dome'; P('thump', { v: v * (own ? 0.9 : 2.6) }); P(g ? 'tile' : 'planks', { v: v * (own ? 0.4 : 1.2), rate: 0.8 }); P('grunt', { v: v * (own ? 0.8 : 1.6), delay: 0.04, rate: 0.95 }); break; }
      case 'hide': case 'unhide': { const v = (own ? 0.42 : 1.3) * (e.fast ? 1.3 : 1); ((e.t === 'unhide' && SLIDE['un' + e.k]) || SLIDE[e.k] || SLIDE.table).forEach(([k, r, w, d], i) => P(k, { v: v * w, rate: r * (e.fast ? 1.2 : 1), delay: (d ?? i * 0.16) * (e.fast ? 0.78 : 1) })); break; }
      case 'lid': P(e.k === 'hay' ? 'straw' : e.k === 'lock' ? 'slats' : 'creak', { v: own ? 0.22 : 0.8, rate: e.k === 'hay' ? 0.8 : 1.25 }); break;
      case 'creep': P('cloth', { v: own ? 0.2 : 0.6, rate: 0.8 }); P('drag', { v: own ? 0.1 : 0.4, rate: 1.7 }); break;
      // воздух кончился: это слышно и самому, и чудовищу. Свой - громче обычного дыхания, но тише шагов чудовища рядом
      case 'gasp': if (own) { B('aout', 0.26, 1.2); B('ain', 0.36, 1.2, 0.3); B('aout', 0.22, 1, 0.75); } else { P('exh', { v: 1.8, rate: 1.7 }); P('inh', { v: 2.2, rate: 1.7, delay: 0.3 }); P('exh', { v: 1.5, rate: 1.3, delay: 0.75 }); } break;
      case 'puff': if (own) B('aout', 0.05 + 0.08 * (e.v || 0), 1.1); else P('exh', { v: 0.6 + 0.2 * (e.v || 0), rate: 1.2 }); break;
      // нюхает укрытие: три коротких втягивания своим материалом, перед ними - тишина (её держит frame)
      case 'sniff': { const B = BODY[this.voice] || BODY.wood; this.play(B[1], { x: e.x, y: e.y, z: e.z, v: (mon ? 0.6 : 2.2) * B[4], open: true }); break; }   // open: нюхает у самой щели, доски этого не глушат
      case 'smash': P('smash', { v: 3.4, ...far }); break;
      case 'pickup': P({ torch: 'can', pot: 'clay' }[e.k] || 'chink', { v: own ? 0.13 : 0.4, rate: 0.85, delay: e.k ? 0.02 : 0 }); P('cloth', { v: own ? 0.14 : 0.5 }); break;
      case 'click': P('click', { v: own ? 0.3 : 0.9, rate: e.on ? 1.05 : 0.92 }); break;
      case 'drop': P('cloth', { v: own ? 0.16 + Math.min(0.2, (e.v || 0) * 0.02) : 0.6, rate: 1.25 }); break;
      case 'kick': P('cloth', { v: 0.3 }); break;
      case 'plop': this.play('water', { ...at, y: 0, v: 0.5 + Math.min(1, (e.v || 1) * 0.18), rate: 1.25 }); this.play('drip', { ...at, y: 0, v: 0.5, delay: 0.12 }); break;
      case 'crash': { const o = { ...at, y: e.y, reach: 60 }; if (e.k === 'vial') { this.play('smash', { ...o, v: 1, rate: 1.7 }); this.play('water', { ...o, v: 0.5, rate: 1.5 }); } else if (e.k === 'pot') { this.play('crock', { ...o, v: 2 }); this.play('land', { ...o, v: 0.5 }); } else { this.play('smash', { ...o, v: 1.5, rate: 1.35 }); this.play('snow', { ...o, v: 1.2, delay: 0.08 }); } break; }
      case 'knock': this.knock(e); break;
      case 'clang': this.clang(e); break;
      case 'slip': P('water', { v: own ? 0.4 : 1.2, rate: 1.7 }); P('drag', { v: own ? 0.35 : 1, rate: 1.9 }); if (own && !mon) B('ain', 0.3, 1.35, 0.05); break;
      case 'bump': if (own) this.play('thump', { v: cl(e.v / 9) * 0.5, rate: 1.3 }); break;
      case 'throw': P('cloth', { v: own ? 0.35 : 1, rate: 1.4 }); if (own) B('aout', 0.1, 1.5); break;
      case 'jar': P('smash', { v: 2, rate: 1.35, reach: 70 }); P('snow', { v: 1.4, delay: 0.08 }); break;
      case 'stun': this.say(1, mon ? { v: 0.8, wet: 0.5 } : { ...at, v: 2.8, ...far }); P('snow', { v: 1.4, rate: 1.5 }); break;
      case 'valve': this.steam({ x: e.x, y: 1, z: e.z }); break;
      case 'sense': if (mon) { this.play((BODY[this.voice] || BODY.wood)[0], { i: 0, v: 0.6, wet: 0.7 }); this.play('heart', { v: 0.8, delay: 0.4 }); } else this.say(0, { ...at, v: 3, ...far }); break;
      case 'end': this.toll(1); if (!e.good) this.play('slab', { v: 0.8, wet: 0.7 }); break;
    }
  }
  // старый колокол на башне за оранжереей
  toll(v, delay = 0) { this.play('bellv', { x: this.bell?.x ?? 52, y: 26, z: this.bell?.z ?? -30, v: v * 9, reach: 400, wet: 1.4, delay, flat: true }); }
  // куда повёрнута голова
  hear() {
    const t = this.c.currentTime, e = this.ear, L = this.c.listener, cp = Math.cos(e.pitch), fx = Math.sin(e.yaw) * cp, fy = -Math.sin(e.pitch), fz = Math.cos(e.yaw) * cp;
    if (L.positionX) { const q = (n, v) => n.setTargetAtTime(v, t, 0.015); q(L.positionX, e.x); q(L.positionY, e.y); q(L.positionZ, e.z); q(L.forwardX, fx); q(L.forwardY, fy); q(L.forwardZ, fz); if (!this.up) { this.up = 1; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; } } else { L.setPosition(e.x, e.y, e.z); L.setOrientation(fx, fy, fz, 0, 1, 0); }
  }
  // за столом жребия: гудит нить лампы, за окном ветер; calm - насколько всё притихло
  listen(lum, calm) {
    if (!this.on) return; this.hear(); if (!this.hm) { const c = this.c; this.hm = this.gain(0); for (const [f, v] of [[100, 1], [200, 0.45], [300, 0.22], [600, 0.05]]) { const o = c.createOscillator(), g = this.gain(v); o.frequency.value = f; this.chain(o, g, this.hm); o.start(); } this.chain(this.hm, this.filt('lowpass', 900, 0.5), this.master); }
    this.set(this.hm, 0.014 * lum * (1 - 0.6 * calm), 0.05); this.set(this.wl.g, 0.03 * (1 - 0.85 * calm), 0.8); this.set(this.wr.g, 0.022 * (1 - 0.85 * calm), 0.9);
  }
  // каждый кадр: где ухо, что с телом, где чудовище
  frame(dt, o) {
    if (!this.on) return; const t = this.c.currentTime, e = this.ear; this.hear();
    this.hall(KIND[o.room] || 'glass');
    // тишина перед тем, как оно придёт: ветер стихает. Замерло в нескольких шагах - стихает сразу; в ящике мир идёт сквозь доски
    const m = o.mon, md = m ? Math.hypot(m.x - e.x, m.z - e.z) : 99; this.held = m && !m.chase && m.v !== undefined && m.v < 0.35 && md < 9 ? this.held + dt : 0; this.box += ((o.box || 0) - this.box) * Math.min(1, dt * 5); this.hole = Math.max(0, this.hole - dt);
    this.hush += (cl(o.near * 1.7 - o.chase + (o.quiet || 0) + (this.held > 0.2 ? 1 : 0)) - this.hush) * (1 - Math.exp(-dt * (this.held > 0.2 ? 5 : 0.9))); const air = (1 - this.hush * 0.92) * (1 - 0.6 * this.box) * (this.hole > 0 ? 0 : 1), out = o.room === 0 || o.room === 11 || o.room === 14, bz = 1 + 2.2 * (o.cold || 0);
    if ((this.gustT -= dt) <= 0) { this.gustT = rnd(1.5, 6); this.gust = rnd(0.15, 1); const g = this.gust * air, k = (out ? 2.4 : 1) * bz; this.set(this.wl.g, 0.05 * k * g, 1.4); this.set(this.wr.g, 0.045 * k * rnd(0.5, 1) * g, 1.8); this.set(this.whistle.g, out ? 0.02 * g : 0.075 * Math.max(0, g - 0.45), 1.2); this.whistle.b.frequency.setTargetAtTime(rnd(700, 1500), t, 1.6); this.wl.b.frequency.setTargetAtTime(rnd(200, 460), t, 2); } if (this.hush > 0.5 || o.cold > 0.2) this.gustT = Math.min(this.gustT, 0.7); if (this.hole > 0 || this.held > 0.2) { const q = this.hole > 0 ? 0.04 : 0.25; this.set(this.wl.g, 0, q); this.set(this.wr.g, 0, q); this.set(this.whistle.g, 0, q); this.gustT = Math.min(this.gustT, 0.3); }
    const spot = (r0, r1, y) => { const a = rnd(0, 6.283), r = rnd(r0, r1); return { x: e.x + Math.cos(a) * r, y, z: e.z + Math.sin(a) * r }; };
    if ((this.tickT -= dt * air) <= 0) { this.tickT = rnd(1.2, 8); const q = this.spots ? this.spots.tick() : { ...spot(3, 13), y: rnd(1.5, 5) }; if (!out && q) this.play('tick', { ...q, v: rnd(0.1, 0.5), rate: rnd(0.8, 1.5) }); }
    if ((this.creakT -= dt * air) <= 0) { this.creakT = rnd(11, 34); const q = this.spots ? this.gust > 0.55 && this.spots.creak() : { ...spot(8, 20), y: 5 }; if (q) this.play('creak', { ...q, v: rnd(0.35, 0.9), rate: rnd(0.45, 0.8) }); }
    if ((this.dripT -= dt * air) <= 0) { this.dripT = o.room === 4 || o.room === 7 ? rnd(0.5, 3) : rnd(5, 16); const q = this.spots ? this.spots.drip() : { ...spot(2, 11), y: 0.1 }; if (q) this.play('drip', { ...q, v: rnd(0.2, 0.6) }); }
    // огонь ближайшей лампы
    if (o.lamp) { this.aim(this.flame, o.lamp.x, o.lamp.y + 2.3, o.lamp.z, 1, 0.5, 1); this.set(this.fg, o.lamp.v * rnd(0.5, 1.1), 0.05); } else this.set(this.fg, 0, 0.3);
    this.set(this.press, this.hole > 0 ? 0 : o.chase * 1.1, this.hole > 0 ? 0.03 : o.chase > 0.3 ? 0.35 : 1.4);
    if (!o.isM) {
      // Своё дыхание слышно только по причине: бег на исходе сил, страх, рана, первые вдохи после задержки. Оно тонкое, сухое, по центру и тише шагов чудовища рядом.
      // Задержал дыхание в укрытии - его нет совсем
      this.debt = o.hold ? Math.min(1, this.debt + dt / 5) : Math.max(0, this.debt - dt / 3.5);
      const load = o.alive ? Math.max(1 - o.stam, o.fear * 0.6, o.hurt * 0.6, o.hold ? 0 : this.debt * 0.7) : 0; if (o.alive && !o.hold && load > 0.2 && (this.br -= dt) <= 0) { const T = 1.75 - load * 1.2; this.br = this.brIn ? T * 0.8 : T; this.play(this.brIn ? 'ain' : 'aout', { v: (0.012 + 0.15 * load ** 1.5) * (o.sneak ? 0.45 : 1) * (this.brIn ? 0.8 : 1), rate: 0.9 + load * 0.3 }); if (!this.brIn && o.hurt > 0.4 && Math.random() < 0.3) this.play('cry', { v: 0.05, rate: 0.5, lp: 700 }); this.brIn = !this.brIn; }
      const f = o.alive ? Math.max(o.fear, o.hurt * 0.85, this.held > 0.2 ? 0.62 : 0) : 0; if ((this.beat -= dt) <= 0 && f > 0.3) { this.beat = 60 / (58 + f * 88); this.play('heart', { v: (f - 0.24) * 0.6 }); }
    }
    // Чудовище «дышит» своим телом и подаёт голос там, где стоит. Замерло рядом и слушает - замолкает и оно: слышно только своё сердце
    if (m) {
      if ((this.occT -= dt) <= 0) { this.occT = 0.08; this.aim(this.mon, m.x, m.y, m.z, 1, 1, 1); } const d = md, B = BODY[this.voice] || BODY.wood, mute = this.hole > 0 || (this.held > 0.2 && this.held < 4.5);
      if ((this.mb -= dt) <= 0 && d < 30) { const T = B[2] * (m.chase ? 0.45 : 1) * rnd(0.9, 1.12); this.mb = T * (this.mIn ? 0.45 : 0.55); if (!mute) this.play(B[0], { ch: this.mon, i: this.mIn ? 0 : 1, v: (m.chase ? 2.3 : 1.6) * B[3], rate: m.chase ? 1.2 : 1 }); this.mIn = !this.mIn; }
      if ((this.mv -= dt) <= 0) { this.mv = m.chase ? rnd(1.6, 3.4) : rnd(5, 13); if (d < 44 && !mute) this.say(0, { ch: this.mon, v: m.chase ? 2.6 : 2 }); }
    }
  }
  volume(v) { this.vol = v; if (this.on) this.set(this.master, v, 0.05); }
}
