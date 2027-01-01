// Голова на шее. Скелет говорит, где голове положено быть, а сама голова - груз на упругой шее: она догоняет тело
// с ускорением, которое может дать шея, и проносится дальше, когда тело остановилось. Взгляд при этом держится за точку,
// на которую человек смотрит: голова вверх - глаза чуть вниз. Поэтому качка настоящая, а картинка не прыгает.
import * as THREE from '../vendor/three.min.js';
import { cl } from './motion.js';
const V = THREE.Vector3, e = new V(), a = new V();
export class Neck {
  // f - частота шеи, Гц; z - затухание; cap - предел ускорения, м/с²; fwd и back - насколько голова уходит вперёд и отстаёт, м
  constructor(f, z, cap, fwd, back) { this.w = f * Math.PI * 2; this.z = z; this.cap = cap; this.fwd = fwd; this.back = back; this.p = new V(); this.v = new V(); this.h = new V(); this.hv = new V(); this.ok = false; this.my = 0; this.ms = 0; this.dy = 0; this.ds = 0; this.far = 5; this.load = 0; }
  reset() { this.ok = false; }
  // h - цель в мире; feet - высота опоры; rx, rz - куда у человека право; loose 0..1 - насколько тело сейчас не своё
  step(h, dt, feet, rx, rz, loose = 0) {
    const { p, v, hv } = this; if (!this.ok || p.distanceToSquared(h) > 2.2) { p.copy(h); this.h.copy(h); v.set(0, 0, 0); hv.set(0, 0, 0); this.my = h.y - feet; this.ms = 0; this.fx = 0; this.ok = true; this.fresh = true; return p; }
    if (dt <= 0) return p; e.copy(h).sub(this.h).divideScalar(dt); if (this.fresh) { v.copy(e); this.fresh = false; } hv.copy(e); this.h.copy(h); const n = Math.max(1, Math.ceil(dt * 120)), q = dt / n, w = this.w, s2 = 2 * this.z * w; this.load = 0;
    for (let i = 1; i <= n; i++) {
      const u = i / n - 1; a.set(h.x + hv.x * dt * u - p.x, h.y + hv.y * dt * u - p.y, h.z + hv.z * dt * u - p.z).multiplyScalar(w * w); a.x += s2 * (hv.x - v.x); a.y += s2 * (hv.y - v.y); a.z += s2 * (hv.z - v.z); const l = a.length(), g = Math.hypot(h.x + hv.x * dt * u - p.x, h.y + hv.y * dt * u - p.y, h.z + hv.z * dt * u - p.z) / this.fwd, cap = this.cap * (1 + loose) * (1 + 3 * cl(g - 0.6, 0, 1)); if (l > cap) a.multiplyScalar(cap / l); this.load = Math.max(this.load, Math.min(l, cap)); v.addScaledVector(a, q); p.addScaledVector(v, q);
    }
    e.copy(p).sub(h); const d = e.length(); if (d > 1e-5) { e.divideScalar(d); const lag = e.dot(hv) < -0.5 * hv.length() ? this.back : this.fwd * 1.35; if (d > lag) { p.copy(h).addScaledVector(e, lag); const o = a.copy(v).sub(hv).dot(e); if (o > 0) v.addScaledVector(e, -o); } }
    // на сколько голова сейчас ушла от своего среднего пути: вверх и вбок
    const y = p.y - feet, s = (p.x - h.x) * rx + (p.z - h.z) * rz, k = 1 - Math.exp(-dt * 3); this.my += (y - this.my) * k; this.dy = cl(y - this.my, -0.06, 0.06); this.ds = cl(s, -0.06, 0.06); return p;
  }
  // голова упёрлась: дальше в эту сторону она не идёт
  stop(x, z, dx, dz) { this.p.x = x; this.p.z = z; const o = this.v.x * dx + this.v.z * dz; if (o > 0) { this.v.x -= o * dx * 1.15; this.v.z -= o * dz * 1.15; } }
  // поправка взгляда: far - сколько метров до того, на что смотрят
  gaze(far, dt) { this.far += (cl(far, 1.4, 14) - this.far) * (1 - Math.exp(-dt * 4)); return this; }
  get pitch() { return -Math.atan2(this.dy, this.far) * 0.9; }
  get yaw() { return Math.atan2(this.ds, this.far) * 0.9; }
}
