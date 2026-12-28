// Рулетка перед каждой ночью. Кто станет чудовищем, решено до броска честным генератором случайных чисел: у всех девяти шанс один и тот же.
// Колесо только показывает готовый ответ: 36 ячеек, у каждого по четыре. Ни скорость, ни остановка на исход не влияют.
import * as THREE from '../vendor/three.min.js';

const PI = Math.PI, TAU = PI * 2, V = THREE.Vector3, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
export const SEATS = 9, CELLS = 36, STEP = TAU / CELLS;
// Равный шанс: хвост диапазона, который не делится на n нацело, отбрасывается, иначе первым доставалось бы чуть чаще
export function luck(n) { const a = new Uint32Array(1), k = Math.floor(4294967296 / n) * n; do crypto.getRandomValues(a); while (a[0] >= k); return a[0] % n; }
// чья ячейка: по кругу идут все девять, каждый круг со сдвигом, поэтому свои ячейки не стоят рядом
export const seatOf = (c) => ((c % SEATS) * 4 + ((c / SEATS) | 0) * 2) % SEATS;
const HOPS = [[5, 3, 1], [5, 3, 2, -1], [6, 2, 1], [4, 4, 2, -1], [6, 3, -1]], LEN = [0.44, 0.34, 0.25, 0.19], HIGH = [0.17, 0.1, 0.05, 0.022];
// высота чаши под шариком на расстоянии r от оси
const BOWL = [[0.5, -0.055], [0.7, -0.045], [0.705, 0], [0.88, 0.045], [1.0, 0.075], [1.2, 0.17], [1.29, 0.2], [1.345, 0.29]];
const deep = (r) => { for (let i = 1; i < BOWL.length; i++) if (r <= BOWL[i][0]) { const [a, b] = BOWL[i - 1], [c, d] = BOWL[i]; return mix(b, d, (r - a) / (c - a)); } return 0.3; };

export class Roulette {
  constructor(gfx, tex, names) {
    this.g = gfx; this.names = names; const sc = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(33, 1, 0.1, 30); sc.background = new THREE.Color(0x020304); sc.environment = gfx.scene.environment; sc.environmentIntensity = 0.75;
    const std = (o) => new THREE.MeshStandardMaterial(o), lathe = (P, m, n = 144, p = sc) => { const q = new THREE.Mesh(new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), n), m); p.add(q); return q; };
    const rep = (t, x, y, srgb) => { if (!t) return null; const q = t.clone(); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(x, y); q.anisotropy = 8; if (srgb) q.colorSpace = THREE.SRGBColorSpace; q.needsUpdate = true; return q; };
    const W = tex.wood || {}, wood = (x, y, c, r = 0.24) => std({ color: c, map: rep(W.map, x, y, true), normalMap: rep(W.normalMap, x, y), normalScale: new THREE.Vector2(0.22, 0.22), roughness: r, envMapIntensity: 1.15, side: THREE.DoubleSide });
    const brass = std({ color: 0xb98a45, metalness: 1, roughness: 0.24, envMapIntensity: 1.7 }), old = std({ color: 0x6d5230, metalness: 1, roughness: 0.42, envMapIntensity: 1.3 });

    // стол, чаша, борт
    const cloth = new THREE.Mesh(new THREE.CircleGeometry(7, 64).rotateX(-PI / 2), std({ color: 0x07120e, roughness: 1, envMapIntensity: 0.25 })); cloth.position.y = -0.13; sc.add(cloth);
    lathe([[0.885, 0.04], [1.0, 0.075], [1.1, 0.12], [1.2, 0.17]], wood(9, 1, 0xc26a3c, 0.22)); lathe([[1.2, 0.17], [1.24, 0.182], [1.29, 0.2], [1.325, 0.235], [1.345, 0.29]], wood(14, 0.5, 0x7e4022, 0.14));
    lathe([[1.345, 0.29], [1.36, 0.325], [1.4, 0.345], [1.55, 0.35], [1.62, 0.325], [1.66, 0.26], [1.67, 0.1], [1.7, -0.02], [1.74, -0.13]], wood(12, 1.4, 0xa1542f, 0.18));
    for (const [r, y, w] of [[0.882, 0.046, 0.007], [1.2, 0.172, 0.005], [1.352, 0.31, 0.009], [1.635, 0.305, 0.006]]) { const q = new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 160).rotateX(PI / 2), brass); q.position.y = y; sc.add(q); }
    { const g = new THREE.OctahedronGeometry(1), im = new THREE.InstancedMesh(g, brass, 16), o = new THREE.Object3D(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 1.1 : 1.06; o.position.set(Math.sin(a) * r, deep(r) + 0.007, Math.cos(a) * r); o.rotation.set(0, a, 0); o.scale.set(...(i % 2 ? [0.014, 0.014, 0.052] : [0.052, 0.014, 0.014])); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } sc.add(im); }

    // колесо: ячейки, перегородки, конус, цветок
    const R = this.rotor = new THREE.Group(); sc.add(R); this.paint(gfx.q.tex >= 1024 ? 4096 : 2048);
    lathe([[0.5, -0.055], [0.7, -0.045], [0.705, 0], [0.88, 0.045]], std({ map: this.map, emissiveMap: this.lit, emissive: 0xffffff, emissiveIntensity: 0.32, roughness: 0.34, envMapIntensity: 0.9, side: THREE.DoubleSide }), 180, R);
    { const g = new THREE.BoxGeometry(0.0075, 0.05, 0.205), im = new THREE.InstancedMesh(g, brass, CELLS), th = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0035, 0.004, 0.176), old, CELLS), o = new THREE.Object3D(); for (let i = 0; i < CELLS; i++) { const a = i * STEP; o.rotation.set(0, a, 0); o.position.set(Math.sin(a) * 0.603, -0.028, Math.cos(a) * 0.603); o.updateMatrix(); im.setMatrixAt(i, o.matrix); o.rotation.set(-0.25, a, 0, 'YXZ'); o.position.set(Math.sin(a) * 0.793, 0.0235, Math.cos(a) * 0.793); o.updateMatrix(); th.setMatrixAt(i, o.matrix); } R.add(im, th); }
    for (const [r, y, w] of [[0.7025, -0.002, 0.006], [0.5, -0.03, 0.012]]) { const q = new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 120).rotateX(PI / 2), brass); q.position.y = y; R.add(q); }
    lathe([[0.5, -0.03], [0.42, 0.012], [0.3, 0.052], [0.2, 0.09], [0.13, 0.13]], wood(5, 0.8, 0xa85a34, 0.18), 96, R); lathe([[0.15, 0.118], [0.15, 0.135], [0.12, 0.15], [0.075, 0.17], [0.06, 0.2], [0.07, 0.225], [0.05, 0.245], [0, 0.25]], brass, 64, R);
    { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.016, 14, 10), brass, 4), m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.012, 0.17, 10).rotateZ(PI / 2), brass, 4), o = new THREE.Object3D(); for (let i = 0; i < 4; i++) { const a = i * PI / 2; o.rotation.set(0, a, 0); o.position.set(Math.cos(a) * 0.24, 0.175, -Math.sin(a) * 0.24); o.updateMatrix(); im.setMatrixAt(i, o.matrix); o.position.set(Math.cos(a) * 0.15, 0.175, -Math.sin(a) * 0.15); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } R.add(im, m); }
    // бутон ночного цветка: раскрывается, когда семя выбрало
    const pet = (L, w) => { const P = [], C = [], I = [], nu = 14, nv = 6; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, s = j / nv * 2 - 1, b = w * Math.sin(PI * (0.12 + 0.88 * u)) ** 0.75 * (1 - 0.3 * u) + 0.0015; P.push(s * b, L * u * (1 - 0.1 * u), 0.028 + 0.075 * Math.sin(PI * Math.min(1, u * 0.96)) - s * s * b * 0.55 - u ** 5 * 0.035); const k = Math.abs(s) ** 2 * 0.5 + u * 0.35; C.push(mix(0.5, 0.05, k), mix(0.02, 0.035, k), mix(0.035, 0.03, k)); if (i < nu && j < nv) { const q = i * (nv + 1) + j; I.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
    this.pm = std({ vertexColors: true, roughness: 0.32, side: THREE.DoubleSide, envMapIntensity: 1.2, emissive: 0xff1208, emissiveIntensity: 0 }); this.petals = []; for (const [n, L, w, off, k] of [[6, 0.3, 0.052, 0, 1], [8, 0.36, 0.05, 0.5, 1.28]]) { const g = pet(L, w); for (let i = 0; i < n; i++) { const h = new THREE.Group(), q = new THREE.Mesh(g, this.pm); h.position.y = 0.235; h.rotation.y = (i + off) / n * TAU; h.add(q); R.add(h); this.petals.push([q, k]); } }
    this.core = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 14), std({ color: 0x3a0508, roughness: 0.22, envMapIntensity: 1.6, emissive: 0xff2008, emissiveIntensity: 0 })); this.core.position.y = 0.28; R.add(this.core);

    // выбранная ячейка светится
    { const P = [], I = [], C = [], n = 6; for (let i = 0; i <= n; i++) for (const [r, y] of BOWL.slice(0, 4)) { const a = (i / n - 0.5) * STEP * 0.94; P.push(Math.sin(a) * r, y + 0.0025, Math.cos(a) * r); if (i < n && C.push(0) && r < 0.88) { const q = P.length / 3 - 1; I.push(q, q + 4, q + 1, q + 1, q + 4, q + 5); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.mark = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff2410, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); R.add(this.mark); }
    // семя
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.03, 28, 20), std({ color: 0xf1e6cf, roughness: 0.16, envMapIntensity: 1.6, emissive: 0xffd9a0, emissiveIntensity: 0.12 })); sc.add(this.ball);
    { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(0.45, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.blot = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); sc.add(this.blot); }

    this.spot = new THREE.SpotLight(0xffd2a0, 120, 12, 0.52, 0.9, 1.7); this.spot.position.set(-1.6, 4.1, 1.2); this.spot.target.position.set(0, 0, 0.1); const moon = new THREE.DirectionalLight(0x86a8e6, 0.5); moon.position.set(2.5, 2, -3); this.red = new THREE.PointLight(0xff2010, 0, 3.4, 1.6); this.red.position.set(0, 0.5, 0); sc.add(this.spot, this.spot.target, moon, this.red);
    this.at = new V(); this.on = false;
  }
  // имена и цвета ячеек. Лист натянут на кольцо зеркально, поэтому буквы рисуются отражёнными
  paint(w) {
    const h = w / 4, mk = (a, b) => { const c = document.createElement('canvas'); c.width = a; c.height = b; return c; }, c = mk(w, h), x = c.getContext('2d'), e = mk(w / 4, h / 4), y = e.getContext('2d'), cw = w / CELLS, b = h / 3; y.fillStyle = '#000'; y.fillRect(0, 0, e.width, e.height);
    for (let i = 0; i < CELLS; i++) {
      const s = seatOf(i), me = !s, g = x.createLinearGradient(0, 0, 0, h); if (me) { g.addColorStop(0, '#d9a852'); g.addColorStop(0.34, '#a97425'); g.addColorStop(0.7, '#6b4310'); g.addColorStop(1, '#3a2207'); } else if (i % 2) { g.addColorStop(0, '#5d0b12'); g.addColorStop(0.36, '#3c060b'); g.addColorStop(0.7, '#210306'); g.addColorStop(1, '#0c0102'); } else { g.addColorStop(0, '#14171a'); g.addColorStop(0.36, '#0b0d0f'); g.addColorStop(0.7, '#050607'); g.addColorStop(1, '#010102'); }
      x.fillStyle = g; x.fillRect(i * cw, 0, cw + 1, h); if (me) { y.fillStyle = '#7a4a12'; y.fillRect(i * cw / 4, 0, cw / 4 + 1, h / 4); }
      // единица длины на кольце одна и та же по обеим осям, иначе буквы растянутся
      x.save(); x.translate((i + 0.5) * cw, b * 0.5); x.scale(w / (TAU * 0.79), -b / 0.181); x.rotate(-PI / 2); x.scale(0.001, 0.001); const word = me ? 'ВЫ' : this.names[s - 1], font = (z) => `650 ${z}px Onest, system-ui, sans-serif`; let z = me ? 66 : 42; x.font = font(z); z *= Math.min(1, 158 / x.measureText(word).width); x.font = font(z); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = me ? '#1c0f02' : '#e6dcc6'; x.fillText(word, 0, 3); x.restore();
    }
    const T = (q) => { const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; }; this.map = T(c); this.lit = T(e);
  }
  // seat: 0 - вы, дальше имена по списку. Из четырёх ячеек выпавшего берётся любая
  start(seat, rnd = Math.random) {
    const L = []; for (let c = 0; c < CELLS; c++) if (seatOf(c) === seat) L.push(c); this.seat = seat; this.cell = L[(rnd() * L.length) | 0]; this.hops = HOPS[(rnd() * HOPS.length) | 0]; this.n0 = this.hops.reduce((a, b) => a + b, 0);
    this.t = 0; this.fast = 1; this.t1 = 3.9; this.t2 = this.t1 + this.hops.reduce((a, _, i) => a + LEN[i], 0); this.end = this.t2 + 0.35; this.w0 = 5.6 + rnd() * 1.5; this.turns = 4.6 + rnd() * 0.8; this.last = -1; this.done = 0; this.was = null; this.on = true; this.open = 0;
  }
  // где шарик относительно выпавшей ячейки, в ячейках, и насколько он поднят над чашей
  ride(t) {
    if (t < this.t1) { const x = 1 - t / this.t1; return [this.n0 + this.turns * CELLS * x * (0.3 + 0.7 * x), 0]; }
    let k = this.n0, a = this.t1; for (let i = 0; i < this.hops.length; i++) { if (t < a + LEN[i]) { const q = (t - a) / LEN[i]; return [k - this.hops[i] * q, HIGH[i] * 4 * q * (1 - q), i]; } k -= this.hops[i]; a += LEN[i]; } return [0, 0, 9];
  }
  // snd - звук игры; say(номер места, готово ли) вызывается, когда под шариком сменилась ячейка
  draw(dt, w, h, snd, say) {
    const t = (this.t += dt * (this.t < this.end ? this.fast : 1)), g = this.g, c = this.cam, port = w < h || w < 700, hot = ss(this.end, this.end + 0.7, t), phi = (this.cell + 0.5) * STEP;
    const x = 1 - cl(t / (this.end + 0.9)), th = -phi - this.w0 * x ** 1.8; this.rotor.rotation.y = th;
    const [k, up, hop] = this.ride(t), a = th + phi + k * STEP, drop = ss(this.t1 - 0.95, this.t1, t) ** 1.4, r = t < this.t1 ? mix(1.288, 0.9, drop) : mix(0.9, 0.612, ss(this.t1, this.t1 + LEN[0] * 0.8, t)); let y = deep(r) + 0.03 + up; if (drop > 0 && drop < 1) y += Math.abs(Math.sin(drop * PI * 2.5)) * 0.035 * (1 - drop * 0.5);
    const B = this.ball, da = this.was === null ? 0 : (a - this.was) / Math.max(dt * this.fast, 1e-3); this.was = a; B.position.set(Math.sin(a) * r, y, Math.cos(a) * r); B.rotation.set(0, a, 0); B.scale.set(1 + Math.min(1.5, Math.abs(da) * r * 0.055), 1, 1); this.blot.position.set(B.position.x, deep(r) + 0.004, B.position.z); this.blot.material.opacity = cl(1 - (y - deep(r) - 0.03) * 5); this.blot.scale.setScalar(1 + up * 3);
    // под каким именем шарик сейчас
    const cell = ((Math.floor((a - th) / STEP) % CELLS) + CELLS) % CELLS; if (cell !== this.last) { if (snd?.on && (t > this.t1 - 0.5 || cell % 3 === 0) && t < this.t2 + 0.1) snd.play('tick', { v: t > this.t1 ? 0.5 : 0.06 + 0.12 * (t / this.t1), rate: t > this.t1 ? 0.8 : 1.5 }); this.last = cell; say?.(seatOf(cell), false); }
    if (hop !== undefined && hop !== this.hop) { snd?.play('wood', { v: hop > 8 ? 0.8 : 0.9 - hop * 0.15, rate: hop > 8 ? 0.7 : 1.7 + hop * 0.2 }); } this.hop = hop; snd?.whirl?.(t < this.t1 ? cl(Math.abs(da) / 11) : 0, Math.abs(da));
    if (t >= this.end && !this.done) { this.done = 1; say?.(this.seat, true); }
    // цветок раскрывается, ячейка наливается светом
    this.open = hot; const o = hot * hot * (3 - 2 * hot), br = 0.03 * Math.sin(t * 2.1); for (const [q, m] of this.petals) q.rotation.x = 0.06 + br * 0.4 + o * 0.86 * m; this.pm.emissiveIntensity = o * 0.03; this.core.material.emissiveIntensity = o * 0.22; const pl = 0.8 + 0.2 * Math.sin(t * 7); this.red.intensity = o * pl * 0.8; this.mark.rotation.y = phi; this.mark.material.opacity = o * pl * 0.62; this.spot.intensity = mix(120, 62, o);
    // камера спускается к чаше и замирает у выпавшей ячейки
    const e = ss(0, this.t1, t), z = ss(this.t1 - 0.3, this.end + 1.1, t), D = port ? 1.42 : 1; c.position.set(mix(0.35, 0, e), mix(mix(3.25, 2.55, e), 1.3, z) * D, mix(mix(2.75, 2.5, e), 2.25, z) * D); this.at.set(0, mix(0, 0.06, z), mix(0.05, 0.36, z)); c.aspect = w / h; c.lookAt(this.at); c.setViewOffset(w, h, port ? 0 : -w * 0.17, port ? h * 0.14 : 0, w, h); c.updateProjectionMatrix();
    g.show(this.scene, c); return t > this.end + 2.6;
  }
}
