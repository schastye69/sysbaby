// Режиссёр страха. Живёт только у зрителя: на правила и на ботов не влияет.
// После погони даёт отдых и тишину, потом понемногу подбрасывает то, чего нет: шаги следом, стук в стекло, шорох в траве.
import { T } from './map.js';
const rnd = (a, b) => a + (b - a) * Math.random(), hyp = Math.hypot;

export class Dread {
  constructor(M) { this.M = M; this.reset(); }
  reset() { this.load = 0; this.wait = rnd(24, 38); this.follow = 0; this.walk = 0; this.reed = null; this.dim = 1; this.flick = 0; this.last = ''; this.once = false; this.quiet = 0; this.n = 0; this.later = null; }
  // стекло позади игрока: по нему и стучат
  pane(o, yaw) { const { W, H } = this.M; for (let i = 0; i < 40; i++) { const a = yaw + Math.PI + rnd(-1.1, 1.1), r = rnd(3, 9), x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r, k = (z | 0) * W + (x | 0); if (x > 1 && z > 1 && x < W - 1 && z < H - 1 && this.M.type[k] === T.WALL && (this.M.ward || this.M.sight[k] < 2)) return { x, y: rnd(1.1, 1.8), z }; } return null; }
  reeds(o) { for (let i = 0; i < 40; i++) { const a = rnd(0, 6.283), r = rnd(5, 12), x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r, b = rnd(0, 6.283); if (this.M.grassAt(x, z) && this.M.grassAt(x + Math.cos(b) * 1.6, z + Math.sin(b) * 1.6)) return { x, z, vx: Math.cos(b) * 1.5, vz: Math.sin(b) * 1.5, t: 1.9, s: 0 }; } return null; }
  // свои шаги: кто-то ступает следом и замолкает на шаг позже
  step(e, o, yaw, snd) { this.walk = 0.75; if (this.follow > 0) { this.follow--; this.back(e, o, yaw, snd, rnd(0.2, 0.3)); } this.floor = e; }
  back(e, o, yaw, snd, delay) { const a = Math.atan2(o.vx || 0, o.vz || 0), r = 5.5 + this.follow * 0.35; snd.step({ ...e, x: o.x - Math.sin(a) * r, y: 0, z: o.z - Math.cos(a) * r, loud: 7, delay }, false); }
  update(dt, { o, yaw, snd, near, fear, dist, lit, crowd, still }) {
    this.load += ((fear > 0.3 ? 1 : near * 0.8) - this.load) * (1 - Math.exp(-dt * (fear > 0.3 ? 0.8 : 0.035))); this.quiet = Math.max(0, this.quiet - dt * 0.12); this.dim += (1 - this.dim) * Math.min(1, dt * 14);
    if (this.flick > 0) { this.flick -= dt; if (Math.random() < dt * 13) this.dim = rnd(0.15, 0.7); }
    if (this.reed) { const r = this.reed; r.t -= dt; r.x += r.vx * dt; r.z += r.vz * dt; if ((r.s -= dt) <= 0) { r.s = 0.4; snd.play('leaf', { x: r.x, y: 0.5, z: r.z, v: 0.9, reach: 30 }); } if (r.t <= 0) this.reed = null; }
    if (this.later && (this.later.t -= dt) <= 0) { snd.play(this.later.k, { x: o.x - Math.sin(yaw) * 0.8, y: 1.6, z: o.z - Math.cos(yaw) * 0.8, v: 0.4, rate: 0.75 }); this.later = null; }
    if (this.walk > 0 && (this.walk -= dt) <= 0 && this.follow > 0) { this.follow = 0; if (this.floor) this.back(this.floor, o, yaw, snd, 0); this.quiet = 1; }
    if (fear > 0.3) { this.wait = Math.max(this.wait, rnd(15, 26)); this.follow = 0; return; }
    // чем спокойнее было, тем скорее следующий; рядом с чудовищем и в толпе обманок нет
    if ((this.wait -= dt * (1.35 - this.load) * (lit ? 0.45 : 1) * (crowd ? 0.35 : 1)) > 0 || dist < 24 || dist > 900) return;
    this.wait = (rnd(16, 40) + this.n++ * 1.5) * (this.power ? 0.7 : 1); const P = [];
    if (this.walk > 0) P.push('follow', 'follow'); const g = this.pane(o, yaw), r = this.reeds(o); if (g) P.push('tap'); if (r) P.push('reed'); const W = this.power, see = this.see; if (W && !crowd) P.push('chain', 'chain', 'haunt', 'haunt', 'haunt'); if (lit) P.push('flick', 'flick'); if (still && !this.once && this.n > 3) P.push('neck'); P.push('fall', 'hush'); const L = P.filter((k) => k !== this.last), k = L[(Math.random() * L.length) | 0]; this.last = k;
    if (k === 'follow') this.follow = 5 + (Math.random() * 5 | 0); else if (k === 'tap') { snd.play(this.M.ward ? (Math.random() < 0.5 ? 'bolt' : 'slats') : 'knock', { ...g, v: this.M.ward ? 0.7 : 0.9, reach: 30 }); this.quiet = 1; } else if (k === 'reed') this.reed = r; else if (k === 'flick') { this.flick = rnd(0.7, 1.6); this.quiet = 0.6; } else if (k === 'hush') this.quiet = 1.6;
    // свет гаснет лампа за лампой в твою сторону; тень проходит там, где никого нет
    else if (k === 'chain') { const s = W.chain(o, yaw, see); if (!s) { if (W.haunt(o, yaw, see)) this.quiet = 1.2; else this.wait = 3; } else { this.quiet = 1.4; this.wait += s; if (Math.random() < 0.5) this.later = { t: s - 1.2, k: 'ain' }; } } else if (k === 'haunt') { if (W.haunt(o, yaw, see)) { this.quiet = 1.2; this.follow = Math.random() < 0.35 ? 4 : 0; } else { const s = W.chain(o, yaw, see); if (s) { this.quiet = 1.4; this.wait += s; } else this.wait = 3; } }
    else if (k === 'neck') { this.once = true; snd.play('cloth', { x: o.x - Math.sin(yaw) * 0.7, y: 1.6, z: o.z - Math.cos(yaw) * 0.7, v: 0.7, rate: 0.6 }); snd.play('ain', { v: 0.22, rate: 1.3, delay: 0.28 }); this.quiet = 1; } else { const a = rnd(0, 6.283), q = rnd(12, 22); snd.play(Math.random() < 0.5 ? (this.M.ward ? 'can' : 'shard') : 'wood', { x: o.x + Math.cos(a) * q, y: 0.4, z: o.z + Math.sin(a) * q, v: 1.8, rate: 0.8 }); }   // что-то задело сзади - и сам вздрогнул
    return k;
  }
}
