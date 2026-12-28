// Весь звук синтезируется: ветер, скрипы, шаги, сердце, дыхание тени.
export class Sound {
  constructor() { this.on = false; this.vol = 0.9; this.voice = 'wood'; this.ear = { x: 0, z: 0, yaw: 0 }; }
  start() {
    if (this.on) { this.c.resume?.(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(); this.on = true;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(c.destination);
    this.master = c.createGain(); this.master.gain.value = this.vol; this.master.connect(comp);
    // гулкое эхо стеклянного зала
    const len = c.sampleRate * 2.6, ir = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4) * (i < 900 ? i / 900 : 1); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.55; this.rev.connect(rg); rg.connect(this.master);
    const nb = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); let b = 0; for (let i = 0; i < nd.length; i++) { nd[i] = Math.random() * 2 - 1; b = b * 0.98 + nd[i] * 0.02; }
    this.loops();
  }
  noise(loop) { const s = this.c.createBufferSource(); s.buffer = this.nb; s.loop = !!loop; s.loopStart = Math.random(); return s; }
  filt(type, f, q = 1) { const n = this.c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }
  gain(v) { const g = this.c.createGain(); g.gain.value = v; return g; }
  chain(...n) { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }
  loops() {
    const c = this.c, osc = (f, t = 'sine') => { const o = c.createOscillator(); o.type = t; o.frequency.value = f; o.start(); return o; };
    const w = this.noise(1); w.start(); this.wind = this.gain(0.055); const wf = this.filt('bandpass', 380, 1.6); this.chain(w, wf, this.wind, this.master); const lf = osc(0.07), lg = this.gain(210); this.chain(lf, lg); lg.connect(wf.frequency);
    this.drone = this.gain(0.075); for (const [f, t] of [[36.7, 'sine'], [38.9, 'sine'], [55.2, 'triangle']]) this.chain(osc(f, t), this.drone); this.drone.connect(this.master);
    // дыхание тени: слышно вблизи
    const h = this.noise(1); h.start(); this.breath = this.gain(0); const hf = this.filt('bandpass', 190, 3), am = this.gain(0.5), bl = osc(0.62), bg = this.gain(0.5); this.chain(bl, bg); bg.connect(am.gain); this.chain(h, hf, am, this.breath, this.master); this.breath.connect(this.rev);
    const wh = this.noise(1); wh.start(); this.whisper = this.gain(0); const wh1 = this.filt('bandpass', 2700, 7), wa = this.gain(0.2), wl = osc(6.3, 'square'), wg = this.gain(0.2); this.chain(wl, wg); wg.connect(wa.gain); this.chain(wh, wh1, wa, this.whisper, this.rev);
    // погоня: расстроенный гул и бой
    this.chase = this.gain(0); const cf = this.filt('lowpass', 620, 3); for (const f of [73.4, 77.8, 110.9, 116.5, 155]) this.chain(osc(f * (1 + Math.random() * 0.004), 'sawtooth'), this.gain(0.09), cf); const tr = this.gain(0.6), tl = osc(8.6), tg = this.gain(0.4); this.chain(tl, tg); tg.connect(tr.gain); this.chain(cf, tr, this.chase, this.master);
    this.hum = this.gain(0); const hu = this.filt('lowpass', 500); this.chain(osc(98, 'sawtooth'), this.gain(0.12), hu); this.chain(osc(147.4, 'sawtooth'), this.gain(0.08), hu); this.chain(hu, this.hum, this.master);
    this.beat = 0; this.pulse = 0; this.creak = 3;
  }
  set(g, v, t = 0.25) { if (this.on) g.gain.setTargetAtTime(v, this.c.currentTime, t); }
  at(x, z, reach = 26) {   // громкость, панорама, глухота по расстоянию
    const dx = x - this.ear.x, dz = z - this.ear.z, d = Math.hypot(dx, dz), v = Math.max(0, 1 - d / reach) ** 1.7, s = Math.sin(this.ear.yaw), q = Math.cos(this.ear.yaw), p = d > 0.5 ? (dx * -q + dz * s) / d : 0;
    return { v, p, d };
  }
  out(v, p = 0, wet = 0.35) { const g = this.gain(v), pn = this.c.createStereoPanner ? this.c.createStereoPanner() : this.gain(1); if (pn.pan) pn.pan.value = p * 0.85; this.chain(g, pn, this.master); if (wet) { const s = this.gain(wet); this.chain(pn, s, this.rev); } return g; }
  hit(o) {  // шумовой удар
    if (!this.on || o.v < 0.004) return; const t = this.c.currentTime + (o.delay || 0), s = this.noise(), f = this.filt(o.type || 'lowpass', o.f, o.q || 1), g = this.gain(0), e = this.out(o.v, o.p, o.wet); if (o.f2) { f.frequency.setValueAtTime(o.f, t); f.frequency.exponentialRampToValueAtTime(o.f2, t + o.len); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + (o.at || 0.004)); g.gain.exponentialRampToValueAtTime(0.0006, t + o.len); this.chain(s, f, g, e); s.start(t, Math.random()); s.stop(t + o.len + 0.05);
  }
  tone(o) {
    if (!this.on || o.v < 0.004) return; const t = this.c.currentTime + (o.delay || 0), s = this.c.createOscillator(), g = this.gain(0), e = this.out(o.v, o.p, o.wet); s.type = o.type || 'sine'; s.frequency.setValueAtTime(o.f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + o.len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + (o.at || 0.005)); g.gain.exponentialRampToValueAtTime(0.0006, t + o.len); this.chain(s, g, e); s.start(t); s.stop(t + o.len + 0.05);
  }
  event(e, me) {
    if (!this.on) return; const own = e.id === me, q = e.x !== undefined ? this.at(e.x, e.z, { wound: 60, lit: 60, smash: 70, valve: 40, jar: 45, stun: 60, hunt: 60, caught: 60, lunge: 40 }[e.t] || 24) : { v: 1, p: 0 }, v = own ? 1 : q.v, p = own ? 0 : q.p;
    switch (e.t) {
      case 'step': { const l = Math.min(1, e.loud / 16) * v; if (e.water) this.hit({ v: 0.22 * l, p, f: 1500, f2: 420, len: 0.2, type: 'bandpass' }); else if (e.grass) this.hit({ v: 0.15 * l, p, f: 3600, len: 0.14, type: 'bandpass' }); else if (e.room === 6) { this.tone({ v: 0.2 * l, p, f: 118 + Math.random() * 24, f2: 62, len: 0.11 }); this.hit({ v: 0.08 * l, p, f: 900, len: 0.06 }); } else if (e.room === 7) { this.tone({ v: 0.08 * l, p, f: 420 + Math.random() * 90, len: 0.16, type: 'triangle' }); this.hit({ v: 0.12 * l, p, f: 1400, len: 0.06 }); } else { this.hit({ v: 0.24 * l, p, f: 520 + Math.random() * 260, f2: 130, len: 0.1 }); this.hit({ v: 0.05 * l, p, f: 4200, len: 0.04, type: 'highpass' }); } break; }
      case 'jump': this.hit({ v: 0.13 * v, p, f: 700, f2: 1500, len: 0.14, type: 'bandpass' }); break;
      case 'land': this.tone({ v: 0.24 * v, p, f: 95, f2: 45, len: 0.14 }); this.hit({ v: 0.14 * v, p, f: e.water ? 1800 : 600, len: 0.12 }); break;
      case 'roll': this.hit({ v: 0.2 * v, p, f: 420, f2: 1100, len: 0.34, type: 'bandpass', at: 0.05 }); this.tone({ v: 0.14 * v, p, f: 80, f2: 50, len: 0.18, delay: 0.16 }); break;
      case 'mstep': this.hit({ v: 0.24 * v, p, f: 230, f2: 85, len: 0.42, at: 0.1, wet: 0.6 }); if (Math.random() < (this.voice === 'wood' ? 0.4 : 0.85)) this.speak(v * 0.55, p, 95); break;
      case 'wake': this.speak(0.5, 0, 60); this.tone({ v: 0.3, f: 46, f2: 31, len: 2.6, at: 0.4, wet: 0.8 }); break;
      case 'hunt': for (const f of [311, 329, 466, 494]) this.tone({ v: 0.09 * Math.max(0.25, v), p, f, f2: f * 1.05, len: 1.5, type: 'sawtooth', at: 0.015, wet: 0.7 }); this.tone({ v: 0.42 * Math.max(0.3, v), f: 62, f2: 30, len: 1.3 }); this.speak(v * 0.6, p, 160); break;
      case 'wind': this.hit({ v: 0.4 * v, p, f: 260, f2: 2100, len: 0.26, type: 'bandpass', q: 2, at: 0.16 }); break;
      case 'lunge': this.hit({ v: 0.6 * v, p, f: 1900, f2: 170, len: 0.46, type: 'bandpass', q: 0.8 }); this.tone({ v: 0.34 * v, p, f: 190, f2: 48, len: 0.46, type: 'sawtooth' }); break;
      case 'caught': this.tone({ v: 0.55 * v, p, f: 120, f2: 28, len: 0.95, type: 'sawtooth', wet: 0.7 }); for (let i = 0; i < 7; i++) this.hit({ v: 0.3 * v, p, f: 700 + Math.random() * 900, f2: 160, len: 0.14, delay: 0.1 + i * 0.09, type: 'bandpass', q: 3 }); break;
      case 'wound': this.tone({ v: 0.5 * v, p, f: 140, f2: 40, len: 0.6, type: 'sawtooth', wet: 0.6 }); this.hit({ v: 0.42 * v, p, f: 2400, f2: 260, len: 0.3, type: 'bandpass', q: 1.4 }); if (own) for (const f of [784, 831]) this.tone({ v: 0.07, f, f2: f * 0.94, len: 2.2, wet: 0.8 }); break;
      case 'healed': [330, 440, 554].forEach((f, i) => this.tone({ v: 0.09 * v, p, f, len: 1.1, delay: i * 0.09, type: 'triangle', wet: 0.8 })); break;
      case 'breath': this.hit({ v: 0.3 * v, p, f: 900, f2: 1700, len: 0.5, type: 'bandpass', q: 1.2, at: 0.18 }); this.hit({ v: 0.24 * v, p, f: 1300, f2: 500, len: 0.7, type: 'bandpass', q: 1.2, at: 0.2, delay: 0.6 }); break;
      case 'finale': for (const f of [55, 58.3, 82.4, 116.5]) this.tone({ v: 0.24, f: f * 1.5, f2: f, len: 4.2, type: 'sawtooth', at: 0.5, wet: 0.9 }); [622, 659, 933].forEach((f, i) => this.tone({ v: 0.07, f, f2: f * 1.12, len: 3, delay: 0.3 + i * 0.12, at: 0.6, wet: 0.9 })); this.speak(0.6, 0, 70); break;
      case 'out': this.tone({ v: 0.26, f: 196, f2: 82, len: 2.8, type: 'triangle', wet: 0.9 }); this.tone({ v: 0.2, f: 207, f2: 78, len: 2.8, type: 'triangle', wet: 0.9 }); break;
      case 'freed': this.hit({ v: 0.4 * v, p, f: 900, f2: 2600, len: 0.26, type: 'bandpass' }); [392, 523].forEach((f, i) => this.tone({ v: 0.12 * v, p, f, len: 0.8, delay: 0.08 + i * 0.12, wet: 0.8 })); break;
      case 'lit': [220, 330, 440, 554, 659].forEach((f, i) => this.tone({ v: 0.13 * Math.max(0.2, v), p, f, len: 2.4, delay: i * 0.07, type: 'triangle', at: 0.02, wet: 0.9 })); this.hit({ v: 0.2 * v, p, f: 400, f2: 3000, len: 0.5, type: 'bandpass', at: 0.2 }); break;
      case 'fade': this.tone({ v: 0.18 * v, p, f: 330, f2: 110, len: 1.2, type: 'triangle', wet: 0.8 }); break;
      case 'smash': for (let i = 0; i < 9; i++) { this.tone({ v: 0.1 * Math.max(0.16, v), p, f: 1700 + Math.random() * 4200, len: 0.2 + Math.random() * 0.4, delay: Math.random() * 0.3, type: 'triangle', wet: 0.8 }); } this.hit({ v: 0.5 * Math.max(0.16, v), p, f: 5200, f2: 900, len: 0.5, type: 'bandpass', wet: 0.8 }); this.tone({ v: 0.3 * v, p, f: 85, f2: 35, len: 0.6 }); break;
      case 'pickup': if (own) [740, 990].forEach((f, i) => this.tone({ v: 0.1, f, len: 0.24, delay: i * 0.06, type: 'triangle' })); break;
      case 'throw': this.hit({ v: 0.17 * v, p, f: 700, f2: 2400, len: 0.22, type: 'bandpass' }); break;
      case 'jar': this.hit({ v: 0.46 * v, p, f: 6400, f2: 1300, len: 0.34, type: 'bandpass', wet: 0.6 }); for (let i = 0; i < 4; i++) this.tone({ v: 0.08 * v, p, f: 2300 + Math.random() * 2600, len: 0.2, delay: Math.random() * 0.1, type: 'triangle' }); break;
      case 'stun': for (const f of [870, 921, 1240]) this.tone({ v: 0.12 * Math.max(0.2, v), p, f: f * 1.3, f2: f * 0.32, len: 1.2, type: 'sawtooth', wet: 0.8 }); break;
      case 'valve': this.hit({ v: 0.4 * v, p, f: 3100, len: 2.2, type: 'highpass', at: 0.05, wet: 0.4 }); break;
      case 'sense': this.tone({ v: 0.42 * (me === 100 ? 1 : Math.max(0.2, v)), f: 58, f2: 118, len: 1.7, at: 0.3, wet: 0.9 }); this.speak(0.3, 0, 130); break;
      case 'end': if (e.good) [196, 247, 294, 392, 494, 587].forEach((f, i) => this.tone({ v: 0.13, f, len: 4.5, delay: i * 0.18, type: 'triangle', at: 0.3, wet: 0.9 })); else [98, 104, 139, 147].forEach((f) => this.tone({ v: 0.17, f, f2: f * 0.7, len: 4.5, type: 'sawtooth', at: 0.2, wet: 0.9 })); break;
    }
  }
  // детский смех: короткие слоги с двумя формантами, сбиваются и падают; иногда вместо смеха обрывок песенки
  laugh(v, p, f) {
    if (!this.on || v < 0.01) return; const b = 430 + Math.random() * 90 - (f > 120 ? 120 : 0);
    if (Math.random() < 0.28) { [0, 3, 2, -2, 0].forEach((n, i) => this.tone({ v: v * 0.2, p, f: b * 0.9 * 2 ** (n / 12) * (1 + (Math.random() - 0.5) * 0.035), f2: b * 0.88 * 2 ** (n / 12), len: 0.42, at: 0.06, delay: i * 0.36, type: 'triangle', wet: 0.95 })); return; }
    const n = 4 + (Math.random() * 6 | 0); let d = 0; for (let i = 0; i < n; i++) { const q = b * (1.35 - i / n * 0.5) * (0.94 + Math.random() * 0.14), l = 0.07 + Math.random() * 0.05; this.tone({ v: v * 0.26, p, f: q * 1.18, f2: q * 0.8, len: l + 0.05, at: 0.012, delay: d, type: 'sawtooth', wet: 0.75 }); this.tone({ v: v * 0.12, p, f: q * 2.7, f2: q * 2.1, len: l, at: 0.01, delay: d, type: 'triangle', wet: 0.7 }); this.hit({ v: v * 0.2, p, f: 2700, f2: 1500, len: l, at: 0.015, delay: d, type: 'bandpass', q: 2.5, wet: 0.7 }); d += l + 0.055 + Math.random() * 0.05; }
  }
  // голос чудовища: скрип корней, звон осколков, хлопки крыльев или детский смех
  speak(v, p, f) {
    if (this.voice === 'child') { if (this.c.currentTime > (this.lastL || 0) + (f > 120 ? 0 : 2.6)) { this.lastL = this.c.currentTime; this.laugh(v * 1.1, p, f); } } else if (this.voice === 'glass') for (let i = 0; i < 7; i++) this.tone({ v: v * (0.1 + Math.random() * 0.16), p, f: (1500 + Math.random() * 4600) * (0.75 + f / 400), len: 0.1 + Math.random() * 0.45, delay: Math.random() ** 2 * 0.5, type: 'triangle', wet: 0.7 });
    else if (this.voice === 'wings') for (let i = 0; i < 9; i++) this.hit({ v: v * (0.55 - i * 0.04), p, f: 240 + f * 2 + Math.random() * 160, f2: 130, len: 0.085, at: 0.02, delay: i * (0.05 + Math.random() * 0.012), type: 'bandpass', q: 1.4, wet: 0.5 });
    else this.creakAt(v, p, f);
  }
  creakAt(v, p, f) { if (!this.on || v < 0.01) return; const t = this.c.currentTime, s = this.c.createOscillator(), g = this.gain(0), b = this.filt('bandpass', f * 7, 6), e = this.out(v, p, 0.8); s.type = 'sawtooth'; let q = t; s.frequency.setValueAtTime(f, t); for (let i = 0; i < 9; i++) { q += 0.03 + Math.random() * 0.08; s.frequency.linearRampToValueAtTime(f * (0.7 + Math.random() * 0.8), q); g.gain.linearRampToValueAtTime(Math.random() * 0.8, q); } g.gain.linearRampToValueAtTime(0, q + 0.12); this.chain(s, b, g, e); s.start(t); s.stop(q + 0.2); }
  // каждый кадр: близость тени 0..1, погоня, гудение ламп
  frame(dt, near, chase, lamp, calm) {
    if (!this.on) return; this.set(this.breath, near ** 1.5 * 1.5); this.set(this.whisper, near ** 2 * 0.5); this.set(this.chase, chase * 0.2, chase > 0 ? 0.2 : 0.9); this.set(this.hum, lamp * 0.16); this.set(this.drone, 0.06 + near * 0.12);
    this.beat -= dt; if (near > 0.12 && this.beat <= 0) { this.beat = 1.05 - near * 0.6; const v = 0.14 + near * 0.42; this.tone({ v, f: 66, f2: 38, len: 0.16, wet: 0 }); this.tone({ v: v * 0.7, f: 58, f2: 34, len: 0.18, delay: 0.15, wet: 0 }); }
    this.pulse -= dt; if (chase > 0.4 && this.pulse <= 0) { this.pulse = 0.34; this.tone({ v: 0.2 * chase, f: 98, f2: 40, len: 0.2, wet: 0.2 }); this.hit({ v: 0.05 * chase, f: 2400, len: 0.05, type: 'bandpass' }); }
    this.creak -= dt; if (this.creak <= 0) { this.creak = 5 + Math.random() * 9; const p = Math.random() * 2 - 1; if (Math.random() < 0.5) this.creakAt(0.1 * calm, p, 70 + Math.random() * 90); else [0, 0.35].forEach((d) => this.tone({ v: 0.05 * calm, p, f: 1300 + Math.random() * 500, f2: 700, len: 0.12, delay: d, wet: 1 })); }
  }
  volume(v) { this.vol = v; if (this.on) this.set(this.master, v, 0.05); }
}
