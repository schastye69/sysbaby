// Движение тела: пружины, кости по цели (IK) и походка, где опорная стопа стоит на полу и не скользит.
import * as THREE from '../vendor/three.min.js';

const PI = Math.PI, TAU = PI * 2, V = THREE.Vector3, Q = THREE.Quaternion;
export const cl = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const wrap = (a) => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; };

// Пружина второго порядка: f - частота в герцах, z - затухание. Не взрывается при любом шаге времени
export class Spring {
  constructor(f, z = 1, x = 0) { this.w = f * TAU; this.z = z; this.x = x; this.v = 0; }
  to(goal, dt) { const h = dt * this.w * this.w, a = 1 + 2 * dt * this.z * this.w, d = 1 / (a + dt * h), x = this.x; this.x = (a * x + dt * this.v + dt * h * goal) * d; this.v = (this.v + h * (goal - x)) * d; return this.x; }
  set(x) { this.x = x; this.v = 0; }
}

const m = new THREE.Matrix4(), ax = new V(), ay = new V(), az = new V(), D = new V(), E = new V(), q1 = new Q();
// Поворот, при котором ось кости смотрит вдоль dir, а её «перед» - к pole
const basis = (out, dir, pole) => { ay.copy(dir).negate(); az.copy(pole).addScaledVector(ay, -pole.dot(ay)); if (az.lengthSq() < 1e-6) az.set(0, 0, 1).addScaledVector(ay, -ay.z); az.normalize(); ax.crossVectors(ay, az); return out.setFromRotationMatrix(m.makeBasis(ax, ay, az)); };
export class Limb {
  // a, b, c - кости: плечо, локоть, кисть; flip = -1, если сустав сгибается назад
  constructor(a, b, c, flip = 1) {
    this.a = a; this.b = b; this.c = c; this.flip = flip; this.o = a.position; this.l1 = b.position.length(); this.l2 = c.position.length(); const f = new V(0, 0, 1);
    this.ra = basis(new Q(), b.position.clone().normalize(), f).invert(); this.rb = basis(new Q(), c.position.clone().normalize(), f).invert(); this.qa = new Q(); this.qb = new Q(); this.fa = new Q(); this.fb = new Q(); this.j = new V(); this.p = new V();
  }
  // base/bq - где и как повёрнут родитель; t - цель; pole - куда смотрит сустав; w - доля, остальное поза, заданная до вызова
  reach(base, bq, t, pole, w = 1) {
    const { l1, l2, j } = this; j.copy(this.o).applyQuaternion(bq).add(base); D.subVectors(t, j); let d = D.length(); const top = (l1 + l2) * 0.998; if (d < 1e-4) { D.set(0, -1, 0); d = 1e-4; } else D.divideScalar(d); d = cl(d, Math.abs(l1 - l2) + 0.02, top);
    const c = cl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), s = Math.sqrt(1 - c * c); E.copy(pole).addScaledVector(D, -pole.dot(D)); if (E.lengthSq() < 1e-6) E.set(0, 0, 1); E.normalize();
    const kx = D.x * c + E.x * s, ky = D.y * c + E.y * s, kz = D.z * c + E.z * s; this.p.copy(j).addScaledVector(D, d); D.set(kx, ky, kz); E.multiplyScalar(this.flip); const ex = E.x, ey = E.y, ez = E.z;
    basis(this.qa, D, E).multiply(this.ra); ax.set(j.x + kx * l1, j.y + ky * l1, j.z + kz * l1); D.subVectors(this.p, ax).normalize(); E.set(ex, ey, ez); basis(this.qb, D, E).multiply(this.rb);
    this.fa.copy(q1.copy(bq).invert().multiply(this.qa)); this.fb.copy(q1.copy(this.qa).invert().multiply(this.qb));
    if (w >= 1) { this.a.quaternion.copy(this.fa); this.b.quaternion.copy(this.fb); } else { this.a.quaternion.slerp(this.fa, w); this.b.quaternion.slerp(this.fb, w); this.qa.copy(bq).multiply(this.a.quaternion); this.qb.copy(this.qa).multiply(this.b.quaternion); }
  }
  // повернуть кисть или стопу так, чтобы в пространстве тела она стояла как q
  end(q, w = 1) { q1.copy(this.qb).invert().multiply(q); if (w >= 1) this.c.quaternion.copy(q1); else this.c.quaternion.slerp(q1, w); }
}

// Походка. Стопа либо стоит на месте в мире, либо летит к точке, куда тело придёт к моменту касания.
const foot = () => ({ x: 0, y: 0, z: 0, yaw: 0, a: 0, b: 0, c: 0, d: 0, up: false, s: 1, u: 0.3, pitch: 0, free: false });
export class Gait {
  constructor(ground) { this.ground = ground; this.ph = Math.random(); this.f = [foot(), foot()]; this.was = false; this.duty = 0.6; this.run = 0; this.hit = 0; }
  home(i, o, x = o.x, z = o.z) { const s = Math.sin(o.yaw), c = Math.cos(o.yaw), w = (i ? -1 : 1) * o.wide, k = (i ? -1 : 1) * o.split; this.hx = x + c * w + s * k; this.hz = z - s * w + c * k; }
  plant(o) { this.f.forEach((f, i) => { this.home(i, o); f.x = this.hx; f.z = this.hz; f.y = this.ground(f.x, f.z, o.y); f.yaw = o.yaw; f.up = false; f.pitch = 0; f.u = 0.3; f.s = 1; f.free = false; }); this.was = false; }
  // o: x,y,z, vx,vz, yaw (куда смотрит таз), crouch, back (пятится), limp, wide, split
  update(dt, o) {
    const v = Math.hypot(o.vx, o.vz), cr = o.crouch, L = mix(0.42 + 0.205 * v, 0.34 + 0.13 * v, cr) * (o.back ? 0.74 : 1), run = this.run = ss(1.9, 5, v) * (1 - cr) * (o.back ? 0.5 : 1), span = Math.min(0.86, L * 1.24), duty = this.duty = span / (2 * L), go = v > 0.55, dx = v > 0.01 ? o.vx / v : 0, dz = v > 0.01 ? o.vz / v : 0; this.hit = 0;
    if (go && !this.was) { const b = this.f.map((f) => (f.x - o.x) * dx + (f.z - o.z) * dz), i = this.f[0].up ? 0 : this.f[1].up ? 1 : b[0] < b[1] ? 0 : 1; this.ph = duty + 0.02 - i * 0.5 + 1; }
    this.was = go; if (go) this.ph = (this.ph + dt * v / (2 * L)) % 1;
    for (let i = 0; i < 2; i++) {
      const f = this.f[i], H = (0.065 + 0.044 * v) * (1 - cr * 0.45) * (o.back ? 0.55 : 1);
      if (Math.hypot(f.x - o.x, f.z - o.z) > 2.6) { this.home(i, o); f.x = this.hx; f.z = this.hz; f.yaw = o.yaw; }
      if (go) {
        const p = (this.ph + i * 0.5) % 1;
        if (p < duty) { if (f.up) { f.up = false; this.hit = i + 1; f.y = this.ground(f.x, f.z, o.y); } f.u = p / duty; f.pitch = f.u < 0.16 ? mix(-0.3, 0, f.u / 0.16) * (1 - run) : ss(0.5, 1, f.u) * (0.42 + 0.4 * run) * (1 - cr * 0.4); }
        else {
          if (!f.up) { f.up = true; f.a = f.x; f.b = f.z; f.c = f.yaw; f.d = f.y; } const s = f.s = (p - duty) / (1 - duty), T = (1 - s) * (1 - duty) * 2 * L / v, fr = span * (0.5 - 0.06 * run); this.home(i, o, o.x + o.vx * T + dx * fr, o.z + o.vz * T + dz * fr);
          const e = s * s * (3 - 2 * s); f.x = mix(f.a, this.hx, e); f.z = mix(f.b, this.hz, e); f.yaw = f.c + wrap(o.yaw - f.c) * ss(0, 0.8, s); f.y = mix(f.d, this.ground(this.hx, this.hz, o.y), e) + H * Math.sin(PI * s ** 0.8) ** 1.2;
          const off = (0.42 + 0.4 * run) * (1 - cr * 0.4), mid = 0.55 + 0.7 * run; f.pitch = s < 0.28 ? mix(off, mid, ss(0, 0.28, s)) : mix(mid, -0.3 * (1 - run) + 0.02, ss(0.28, 0.92, s));
        }
      } else {
        this.home(i, o); const far = Math.hypot(this.hx - f.x, this.hz - f.z), tw = Math.abs(wrap(o.yaw - f.yaw)), other = this.f[1 - i];
        if (!f.up) { f.u += (0.3 - f.u) * Math.min(1, dt * 9); f.pitch *= Math.exp(-dt * 14); if (!other.up && (far > 0.15 || tw > 0.42) && far + tw * 0.3 >= Math.hypot(other.x - o.x, other.z - o.z) - Math.hypot(this.hx - o.x, this.hz - o.z)) { f.up = true; f.s = 0; f.a = f.x; f.b = f.z; f.c = f.yaw; f.d = f.y; } }
        else { f.s = Math.min(1, f.s + dt / (far > 0.5 ? 0.2 : 0.27)); const s = f.s, e = s * s * (3 - 2 * s), g = this.ground(this.hx, this.hz, o.y); f.x = mix(f.a, this.hx, e); f.z = mix(f.b, this.hz, e); f.yaw = f.c + wrap(o.yaw - f.c) * e; f.y = mix(f.d, g, e) + 0.075 * Math.sin(PI * s); f.pitch = 0.4 * Math.sin(PI * Math.min(1, s * 1.4)); if (s >= 1) { f.up = false; f.y = g; f.u = 0.3; f.pitch = 0; this.hit = i + 1; } }
      }
      // нога не резиновая: если тело рвануло в сторону, стопу подтягивает
      if (!f.up) { const q = Math.hypot(f.x - o.x, f.z - o.z), lim = 0.6 - cr * 0.05; if (q > lim) { f.x = o.x + (f.x - o.x) * lim / q; f.z = o.z + (f.z - o.z) * lim / q; } }
    }
  }
}

// Многолапая опора: лапа стоит на месте в мире, пока тело не ушло на шаг, потом переносится туда, где тело окажется.
// Соседние лапы не отрываются разом; каждая поднятая лапа чуть роняет и кренит тело.
export class Crawl {
  constructor(n, group, side) { this.n = n; this.f = Array.from({ length: n }, (_, i) => ({ p: new V(0, -99, 0), a: new V(), t: 1, T: 0.2, g: group(i), s: side(i), out: 0 })); this.drop = new Spring(3.1, 0.5); this.roll = new Spring(2.7, 0.5); this.h = new V(); this.hits = 0; }
  // home(i, v) - где лапа стояла бы под неподвижным телом; near(i) - соседи; o: x,y,z,vx,vz, reach, lift, slow
  update(dt, o, home, ground) {
    const sp = Math.hypot(o.vx, o.vz), dx = sp > 0.1 ? o.vx / sp : 0, dz = sp > 0.1 ? o.vz / sp : 0, R = o.reach, go = cl(sp / 1.5, 0, 1); let up = 0, tilt = 0; this.hits = 0; const G = this.busy || (this.busy = []); G.fill(0); for (const f of this.f) if (f.t < 1) G[f.g] = Math.max(G[f.g] || 0, 1.01 - f.t);
    for (let i = 0; i < this.n; i++) {
      const f = this.f[i], h = home(i, this.h), ex = h.x - f.p.x, ez = h.z - f.p.z, far = Math.hypot(ex, ez); if (far > 4.5 || f.p.y < -50) { f.p.copy(h); f.p.y = ground(h.x, h.z, o.y); f.t = 1; f.out = Math.atan2(h.z - o.z, h.x - o.x); }
      else if (f.t >= 1) {
        const back = ex * dx + ez * dz, other = Math.max(...G.map((q, k) => (k === f.g ? 0 : q || 0))), late = far > R * 0.95;
        if ((back > R * 0.42 * go + 0.05 && far > R * (0.2 + 0.28 * go) || late) && (other < 0.45 || late)) { f.t = 0; f.a.copy(f.p); f.T = cl(R * 0.42 / Math.max(sp, 1.2), 0.085, o.slow || 0.34); G[f.g] = 1; f.b = f.out; }
      }
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / f.T); const rest = (1 - f.t) * f.T, fr = R * 0.46 * go, tx = h.x + o.vx * rest + dx * fr, tz = h.z + o.vz * rest + dz * fr, s = f.t, e = s * s * (3 - 2 * s), gy = ground(tx, tz, o.y); f.p.x = mix(f.a.x, tx, e); f.p.z = mix(f.a.z, tz, e); f.p.y = mix(f.a.y, gy, e) + o.lift * Math.sin(PI * s ** 0.75); f.out = f.b + wrap(Math.atan2(tz - o.z, tx - o.x) - f.b) * e; if (s >= 1) { f.p.y = gy; this.hits++; } else { up++; tilt += f.s * Math.sin(PI * s); }
      }
    }
    this.drop.v -= this.hits * 0.05 * go; this.drop.to(-0.05 * up / this.n * go, dt); this.roll.to(tilt / this.n * 0.16, dt);
  }
}

// Взгляд чудовища: оси глаз с отставанием рук и пружины двух кистей
const ORD = new THREE.Euler(0, 0, 0, 'YXZ');
export class Eyes {
  constructor() { this.F = new V(0, 0, 1); this.R = new V(-1, 0, 0); this.U = new V(0, 1, 0); this.p = new V(); this.off = new V(0, 2.3, 0.3); this.cur = new V(); this.ok = false; this.ly = new Spring(2.7, 0.62); this.lp = new Spring(2.7, 0.62); this.tilt = new Spring(2.4, 0.6); this.h = [0, 1].map(() => [new Spring(3, 0.72), new Spring(3, 0.72), new Spring(3, 0.72)]); this.py = 0; this.pp = 0; this.yaw = 0; this.pitch = 0; }
  reset() { this.ok = false; }
  see(cam, dt) {
    if (!this.ok) { this.py = cam.yaw; this.pp = cam.pitch; this.ly.set(0); this.lp.set(0); this.cur.copy(this.off); this.fresh = true; this.ok = true; } this.ly.x = cl(this.ly.x - wrap(cam.yaw - this.py) * 0.55, -0.5, 0.5); this.lp.x = cl(this.lp.x - (cam.pitch - this.pp) * 0.55, -0.35, 0.35); this.py = this.yaw = cam.yaw; this.pp = this.pitch = cam.pitch; this.ly.to(0, dt); this.lp.to(0, dt);
    const p = cam.pitch * (cam.pitch < 0 ? 0.62 : 0.85) + this.lp.x * 0.55, y = cam.yaw + this.ly.x * 0.6, c = Math.cos(p); this.F.set(Math.sin(y) * c, Math.sin(p), Math.cos(y) * c); this.R.set(-Math.cos(y), 0, Math.sin(y)); this.U.crossVectors(this.R, this.F); void ORD;
  }
  // кисть i (0 левая, 1 правая): x вправо, y вверх, z вперёд от глаз, f - резкость пружины
  hand(i, dt, x, y, z, f, out) { const h = this.h[i]; if (this.fresh) { h[0].set(x); h[1].set(y); h[2].set(z); if (i) this.fresh = false; } for (const q of h) q.w = f * TAU; h[0].to(x, dt); h[1].to(y, dt); h[2].to(z, dt); return out.copy(this.p).addScaledVector(this.R, h[0].x).addScaledVector(this.U, h[1].x).addScaledVector(this.F, h[2].x); }
}
