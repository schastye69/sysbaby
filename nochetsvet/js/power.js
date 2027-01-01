// Свет белой больницы. Он живой: гаснет там, где идёт чудовище, и загорается у него за спиной. Живёт только у зрителя: на правила и на ботов не влияет.
// Здесь же выбирается лампа, от которой сейчас падает настоящая тень.
import { Q } from './hospital.js';
const hyp = Math.hypot, rnd = (a, b) => a + (b - a) * Math.random(), NEAR = 8.4, cl = (v, a, b) => Math.max(a, Math.min(b, v));

const WEAK = 0.34;   // аварийные огни без сети питаются от старых аккумуляторов: обозначают коридор, но не освещают его
const T = (p, t) => t >= p.to;   // лампа, которую он гасит впервые
export class Power {
  // list: { x, z, k, m, e, hall } - где лампа, яркость, номер её света и номер аварийного света в световой карте; paint(i, яркость) красит саму лампу
  constructor(M, lf, list, paint) { this.M = M; this.lf = lf; this.L = list; this.paint = paint; for (const p of list) { p.view = lf.view(p.x, p.z); p.part = M.partOf ? M.partOf[(p.z | 0) * M.W + (p.x | 0)] : -1; } this.key = { x: 0, y: 4, z: 0, tx: 0, ty: 1, tz: 0, r: 3, k: 0, i: -1, moon: true }; this.reset(); }
  reset() { this.t = 0; this.down = new Set(); this.dead = 0; this.lum = 1; this.n = 0; for (const p of this.L) Object.assign(p, { st: 'on', tm: 0, out: 0, lv: 1, was: -1, cut: false, at: 0, to: 0, w: rnd(0, 9) }); this.key.k = 0; this.key.i = -1; }
  // погасить лампу p через a секунд на d секунд
  cut(p, a, d) { p.at = this.t + a; p.to = p.at + d; }
  // Тьма течёт впереди него. Лампы на его настоящей дороге гаснут одна за другой раньше, чем оно появится: по ним видно, откуда ждать и сколько осталось.
  // fr - докуда по дороге дошла тьма. Она бежит быстрее самого чудовища, но не дальше двадцати двух метров; встало, ест или держит добычу - отступает
  herald(m, o, dt) {
    const b = m.brain, P = b?.path, go = P && m.bot && !m.grab && !(m.eat > 0) && m.stun <= 0 && hyp(m.vx, m.vz) > 1.5; m.fr = go ? Math.min(22, (m.fr || 0) + 14 * dt) : Math.max(0, (m.fr || 0) - 30 * dt); if (!go) return 0;
    let x = m.x, z = m.z, d = 0, n = 0; const L = []; for (let i = b.pi; i < P.length && d < m.fr; i++) { const q = P[i], e = hyp(q.x - x, q.z - z), k = Math.min(1, (m.fr - d) / (e || 1)); for (let t = Math.min(2, e); t <= e * k + 0.01; t += 2) L.push(x + (q.x - x) * t / (e || 1), z + (q.z - z) * t / (e || 1)); d += e; x = q.x; z = q.z; }
    for (const p of this.L) { if (p.st === 'dead' || p.st === 'sick') continue; for (let i = 0; i < L.length; i += 2) if (hyp(p.x - L[i], p.z - L[i + 1]) < 4.2 && this.lf.reach(p.m, L[i], L[i + 1]) > 0) { if (p.st === 'on' && T(p, this.t) && hyp(p.x - o.x, p.z - o.z) < 34) n++; this.cut(p, 0, 1.2); break; } } return n;
  }
  // o: S, me, isM, cam, see(x, z), snd, dim, eyes - откуда смотрят
  update(dt, o) {
    const { S, snd } = o, T = (this.t += dt), lf = this.lf, H = S.mons.filter((m) => m.sleep <= 0 && !m.hid), f = (this.n = (this.n + 1) & 1023);
    for (const g of S.g) if ((g.lie || g.state === 'out') && S.kill && !this.down.has(g.id)) { this.down.add(g.id); this.fell(g); }
    // провода порваны: темнота расходится от щита по его линиям за полсекунды. Скрутили - свет бежит от щита обратно. Пока его рвут, лампы этого щита моргают
    const w = S.wires, from = (p) => S.map.shields[w.line[p.part]], rip = w ? S.mons.find((m) => m.jack > 0 && m.focus?.k === 'wires') : null;
    let hit = 0; for (let i = 0; i < this.L.length; i++) {
      const p = this.L[i]; let bad = T >= p.at && T < p.to, lv = p.lv;
      if (w && p.part >= 0 && w.off[p.part]) { p.out ||= T + hyp(p.x - from(p).x, p.z - from(p).z) / 70 + rnd(0, 0.12); if (T >= p.out) { if (p.lv > 0 && hyp(p.x - o.cam.x, p.z - o.cam.z) < 22) snd?.play('bolt', { x: p.x, y: 3.9, z: p.z, v: 0.45, rate: 1.5, reach: 24 }); if (p.st !== 'dead' && p.st !== 'sick') { p.st = 'off'; p.tm = rnd(0.02, 0.5); } p.lv = 0; if (!p.cut) { p.cut = true; p.was = 0; lf.levels[p.m] = 0; if (p.e >= 0) lf.levels[p.e] = WEAK; this.paint(i, 0); hit = 1; } continue; } } else if (p.out) { p.out = 0; p.cut = false; p.was = -1; if (p.st === 'off') p.tm = 0.15 + hyp(p.x - from(p).x, p.z - from(p).z) / 26 + rnd(0, 0.35); }
      if (rip && f % 3 === 0 && p.st === 'on' && p.part >= 0 && w.line[p.part] === rip.focus.id && Math.random() < 0.35) { p.st = 'fail'; p.tm = 0.09; }
      if (!bad) for (const m of H) if (Math.abs(p.x - m.x) < NEAR + 2.5 && Math.abs(p.z - m.z) < NEAR + 2.5) { const d = hyp(p.x - m.x, p.z - m.z); if (d < (p.st === 'on' ? NEAR : NEAR + 2) && lf.reach(p.m, m.x, m.z) > 0) { bad = true; break; } }
      if (p.st === 'on') { lv = 1; if (bad) { p.st = 'fail'; p.tm = rnd(0.12, 0.42); } }
      else if (p.st === 'fail') { if (f % 3 === 0) lv = Math.random() < 0.45 ? rnd(0.5, 1.1) : rnd(0, 0.25); if ((p.tm -= dt) <= 0) { p.st = 'off'; p.tm = rnd(1.3, 3.8); lv = 0; if (p.lv >= 0 && hyp(p.x - o.cam.x, p.z - o.cam.z) < 26) snd?.play('bolt', { x: p.x, y: 3.9, z: p.z, v: 0.5, rate: 1.7, reach: 28 }); } }
      else if (p.st === 'off') { lv = 0; if (bad) p.tm = Math.max(p.tm, 1.1); else if ((p.tm -= dt) <= 0) { p.st = 'wake'; p.tm = rnd(0.25, 0.7); } }
      else if (p.st === 'wake') { if (f % 4 === 0) lv = Math.random() < 0.5 ? rnd(0.35, 0.9) : 0.04; if ((p.tm -= dt) <= 0) { p.st = 'on'; lv = 1; } if (bad) { p.st = 'off'; p.tm = 1.2; lv = 0; } }
      else if (p.st === 'dead') lv = 0;
      else if (p.st === 'sick') { p.w -= dt; if (p.w <= 0) { p.w = p.b ? rnd(0.5, 3.2) : rnd(0.12, 0.7); p.b = !p.b; } lv = p.b ? (f % 3 ? lv : Math.random() < 0.5 ? rnd(0.3, 0.95) : 0.05) : 0; if (bad) lv = 0; }
      p.lv = lv; if (Math.abs(lv - p.was) > 0.02) { p.was = lv; lf.levels[p.m] = lv * o.dim; if (p.e >= 0) lf.levels[p.e] = 1 - Math.min(1, lv); this.paint(i, lv); hit = 1; } else if (o.dim !== 1 || this.dimmed) lf.levels[p.m] = lv * o.dim;
    }
    this.dimmed = o.dim !== 1; return hit;
  }
  // где погиб человек, свет не возвращается: одна лампа над телом бьётся в судорогах, соседние мертвы
  fell(g) {
    if (this.dead > this.L.length * 0.4) return; const P = this.L.filter((p) => p.st !== 'dead' && p.st !== 'sick' && this.lf.reach(p.m, g.x, g.z) > 0.01).map((p) => [hyp(p.x - g.x, p.z - g.z), p]).filter((q) => q[0] < 8).sort((a, b) => a[0] - b[0]).slice(0, 3);
    P.forEach(([, p], i) => { p.st = i ? 'dead' : 'sick'; p.w = 0; p.b = true; this.dead++; });
  }
  // Лампа, от которой ложится тень того, на кого смотрим. Лучшая - та, что у него за спиной: тогда тень тянется к зрителю
  light(dt, sub, cam, r) {
    const K = this.key, lf = this.lf;
    let best = -1, bv = 0, now = 0; if (sub) { const cx = cam.x - sub.x, cz = cam.z - sub.z, cd = hyp(cx, cz), ux = cd > 0.6 ? cx / cd : Math.sin(cam.yaw), uz = cd > 0.6 ? cz / cd : Math.cos(cam.yaw); this.L.forEach((p, i) => { if (p.lv < 0.35) return; const dx = sub.x - p.x, dz = sub.z - p.z; if (Math.abs(dx) > 18 || Math.abs(dz) > 18) return; const V = p.view, a = (sub.x * 2) | 0, b = (sub.z * 2) | 0; if (a < V.x0 || a > V.x1 || b < V.z0 || b > V.z1 || !V.m[(b - V.z0) * V.w + a - V.x0]) return; const d = hyp(dx, dz) || 1, v = (p.hall ? 1 : this.inHall(sub.x, sub.z) ? 0.45 : 1) * p.lv * (0.35 + Math.min(1, d / 3.5)) * (1 - d / 20) * (1.2 + (dx * ux + dz * uz) / d); if (i === K.i) now = v; if (v > bv) { bv = v; best = i; } }); }
    const change = best !== K.i && (best < 0 || now === 0 || bv > now * 1.4);
    if (change) { K.k -= dt * 9; if (K.k <= 0) { K.k = 0; K.i = best; this.old = 0; } } else if (K.i >= 0) K.k = Math.min(0.94, K.k + dt * 7); else K.k = 0;
    const p = this.L[K.i]; if (!p || !sub) { K.k = 0; return K; } if (this.lf.acc && (this.old = (this.old || 0) - 1) < 0) { this.old = 7; this.ks = lf.share(p.view ||= lf.view(p.x, p.z)); }
    K.x = p.x; K.z = p.z; K.y = 4.02; K.tx = sub.x; K.ty = (sub.y || 0) + (r > 2.8 ? 1.2 : 0.9); K.tz = sub.z; K.r = r; return K;
  }
  inHall(x, z) { return HALLS.has(this.M.region[(z | 0) * this.M.W + (x | 0)]); }
  // сколько света в глазах: под ногами и впереди. По нему зрачок раскрывается и сужается
  eye(dt, cam) {
    const { lf } = this, A = lf.acc; if (!A) return 1; let v = 0; for (const [d, w] of [[0, 0.4], [3.5, 0.35], [7, 0.25]]) { const x = cl(((cam.x + Math.sin(cam.yaw) * d) * 2) | 0, 0, lf.w - 1), z = cl(((cam.z + Math.cos(cam.yaw) * d) * 2) | 0, 0, lf.h - 1); v += A[(z * lf.w + x) * 3 + 1] * w; }
    const want = cl(v, 0.03, 4); this.lum += (want - this.lum) * (1 - Math.exp(-dt * (want > this.lum ? 5 : 1.1))); return this.lum;
  }
}
export const HALLS = new Set([Q.HALL, Q.LOBBY]);
