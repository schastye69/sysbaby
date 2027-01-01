// Кровь на полу и стенах: лужи, брызги, потёки, следы ног, капли на глазах, оторванные куски тел.
// Всё это одна картинка с толщиной слоя и один вызов отрисовки. Пятна живут до конца ночи; когда места нет, новое ложится вместо самого старого.
import * as THREE from '../vendor/three.min.js';
import { bloodMaterial, U } from './gfx.js';
import { kitOf, prizeMaterial } from './maul.js';
const V = THREE.Vector3, PI = Math.PI, hyp = Math.hypot, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, rn = (a, b) => a + Math.random() * (b - a);

// Клетки картинки: 4 на 4
const C = { splat: [0, 1, 2], pool: 3, jet: [4, 5], run: [6, 7], spots: [8, 9], drag: 10, boot: 11, hand: 13, lens: 14, mist: 15 };
let atlas;
function bloodTexture(S = 1024) {
  if (atlas) return atlas; const n = S / 4, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'lighter';
  let sd = 5; const R = (a = 1, b = 0) => { sd = (sd * 16807) % 2147483647; return b + (a - b) * (sd / 2147483647); };
  // капля: гладкий бугор. Соседние складываются и сливаются, как настоящая жидкость
  const blob = (px, py, r, k = 0.6, sx = 1, a = 0) => { x.save(); x.translate(px, py); x.rotate(a); x.scale(sx, 1); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); for (const t of [0, 0.25, 0.5, 0.75, 1]) { const v = (1 - t * t) ** 2 * k * 255 | 0; g.addColorStop(t, `rgb(${v},${v},${v})`); } x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.restore(); };
  const cell = (i, f) => { sd = 31 + i * 577; x.save(); x.beginPath(); x.rect((i % 4) * n + 2, (i / 4 | 0) * n + 2, n - 4, n - 4); x.clip(); x.translate((i % 4) * n + n / 2, (i / 4 | 0) * n + n / 2); x.scale(n / 256, n / 256); f(); x.restore(); };
  for (const i of C.splat) cell(i, () => {   // удар о пол: сгусток и лучи, на концах которых капли
    for (let k = 0; k < 15; k++) { const a = R(6.283), d = R(30); blob(Math.cos(a) * d, Math.sin(a) * d, R(34, 15), R(0.6, 0.35)); }
    for (let k = 0; k < 30; k++) { const a = R(6.283), L = R() ** 1.6 * 78 + 34, w = R(6.5, 2); for (let q = 0; q < 7; q++) { const d = L * (0.35 + 0.65 * q / 6); if (q < 6 && R() < 0.22) continue; blob(Math.cos(a) * d, Math.sin(a) * d, w * (q === 6 ? 1.7 : 1 - q * 0.09) + 1.5, 0.62, 1.8, a); } }
    for (let k = 0; k < 130; k++) { const a = R(6.283), d = 40 + R() ** 1.5 * 82; blob(Math.cos(a) * d, Math.sin(a) * d, R() ** 3 * 7 + 1.8, 0.75, 1 + R(1.2), a); } });
  for (const i of C.jet) cell(i, () => {   // струя вдоль клетки, от нижнего края к верхнему
    for (let k = 0; k < 16; k++) blob(R(9, -9), 112 - k * 7, R(15, 7), 0.5, 1.8, PI / 2); let a = 0; for (let k = 0; k < 95; k++) { const t = R(), y = 104 - t * 220, w = 7 + t * 46; a = R(1, -1); a *= Math.abs(a); const r = (1 - t * 0.55) * R(9, 2) + 1.4; blob(a * w, y, r, 0.72, 1.5 + R(2.4), PI / 2 + a * 0.35); }
    for (let k = 0; k < 90; k++) { const t = R() ** 0.7; blob(R(1, -1) * (12 + t * 74), 104 - t * 224, R(3.2, 1.5), 0.8); } });
  for (const i of C.run) cell(i, () => {   // брызнуло на стену и потекло вниз
    for (let k = 0; k < 13; k++) { const a = R(6.283), d = R(26); blob(Math.cos(a) * d, -52 + Math.sin(a) * d * 0.9, R(27, 12), R(0.6, 0.35)); }
    for (let k = 0; k < 120; k++) { const a = R(6.283), d = 26 + R() ** 1.4 * 92, px = Math.cos(a) * d, py = -52 + Math.sin(a) * d * 0.75; if (py < -122) continue; blob(px, py, R() ** 2.4 * 8 + 1.8, 0.72, 1 + R(1.4), a); }
    for (let k = 0; k < 17; k++) { const px = R(1, -1) * 62, y0 = -52 + R(24, -14), L = R() ** 1.5 * 125 + 24, w = R(4.6, 2.2); let q = px; for (let y = 0; y < L; y += 3) { q += R(0.5, -0.5); blob(q, y0 + y, w * (1 - 0.35 * y / L), 0.36); } blob(q, Math.min(122, y0 + L), w * 1.75, 0.6, 1.5, PI / 2); } });
  for (const i of C.spots) cell(i, () => { for (let k = 0; k < 9; k++) { const a = R(6.283), d = R(74); blob(Math.cos(a) * d, Math.sin(a) * d, R(20, 7), 0.9, 1 + R(0.3), a); } for (let k = 0; k < 70; k++) { const a = R(6.283), d = R(112); blob(Math.cos(a) * d, Math.sin(a) * d, R() ** 2 * 6 + 1.7, 0.8); } });
  cell(C.drag, () => { for (let k = 0; k < 46; k++) { let px = R(1, -1); px *= Math.abs(px) * 76; const w = R(8, 2), y0 = R() < 0.6 ? -128 : R(100, -128), y1 = R() < 0.6 ? 128 : R(128, -40); for (let y = y0; y < y1; y += 4) blob(px + Math.sin(y * 0.02 + k) * 3, y, w, 0.2 + 0.1 * Math.sin(y * 0.09 + k * 2)); } });
  cell(C.boot, () => { for (let y = -84; y < 20; y += 11) for (let u = -1; u <= 1; u++) blob(u * (17 - Math.abs(y + 32) * 0.1), y + Math.abs(u) * 3, 10.5, R(0.75, 0.35), 1.15); for (let y = 48; y < 92; y += 11) for (const u of [-0.8, 0, 0.8]) blob(u * 15, y, 10, R(0.75, 0.35), 1.2); });
  cell(C.hand, () => { blob(-4, 32, 32, 0.6); blob(15, 44, 24, 0.5); blob(-4, 8, 26, 0.45, 1.5); for (const [a, l, w, o] of [[-0.36, 62, 10, -32], [-0.13, 76, 11, -13], [0.05, 80, 11, 5], [0.24, 71, 11, 23]]) for (let t = 0.2; t < 1; t += 0.12) blob(o + Math.sin(a) * l * t, -Math.cos(a) * l * t, w, 0.5, 1.3, a - PI / 2); for (let t = 0.4; t < 1.1; t += 0.14) blob(34 + 32 * t, 34 - 36 * t, 11, 0.5); for (let k = 0; k < 9; k++) { const q = R(34, -34); for (let y = 40, L = 60 + R(60); y < L; y += 3) blob(q, y, 3.4, 0.3); } });
  cell(C.lens, () => { blob(0, -34, 60, 0.95, 1.06); blob(10, -18, 50, 0.6); blob(-16, -46, 40, 0.45); for (let y = 0; y < 92; y += 5) blob(5 + Math.sin(y * 0.045) * 4, y, 21 * (1 - 0.5 * y / 92), 0.42); blob(9, 94, 17, 0.7, 1.35, PI / 2); blob(66, -62, 10, 0.8); blob(-74, 6, 8, 0.85); blob(52, 38, 6, 0.9); });
  cell(C.mist, () => { for (let k = 0; k < 520; k++) { const a = R(6.283), d = R() ** 0.75 * 118; blob(Math.cos(a) * d, Math.sin(a) * d, R() ** 5 * 6 + 1.5, 0.8); } });
  // лужа: не круг, а затёкшее по полу пятно. Считается по точкам, чтобы росла языками
  const I = x.getImageData(0, 0, S, S), D = I.data, G = new Float32Array(4096).map(() => R()), nz = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (p, q) => G[((q & 63) << 6) + (p & 63)]; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 - 1, b = (j + 0.5) / n * 2 - 1, d = hyp(a, b), w = nz(a * 2.1 + 9, b * 2.1 + 9) * 0.62 + nz(a * 5.3 + 30, b * 5.3 + 3) * 0.24 + nz(a * 12 + 5, b * 12 + 40) * 0.1; D[(j * S + (C.pool % 4) * n + i) * 4] = 255 * cl(Math.min(1.02 - d * 1.12 - (w - 0.42) * 0.62, (1 - d) * 1.7)); }
  const r = new Uint8Array(S * S); for (let i = 0; i < S * S; i++) r[(S - 1 - (i / S | 0)) * S + i % S] = D[i * 4];
  atlas = new THREE.DataTexture(r, S, S, THREE.RedFormat, THREE.UnsignedByteType); atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.magFilter = THREE.LinearFilter; atlas.generateMipmaps = true; atlas.anisotropy = 4; atlas.unpackAlignment = 1; atlas.needsUpdate = true; return atlas;
}

const POOLS = 20, BIG = 150, SMALL = 380, OLD = 280, N = POOLS + BIG + SMALL + OLD;
const FLAT = new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), -PI / 2), Y = new V(0, 1, 0), Zz = new V(0, 0, 1), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), p0 = new V(), s0 = new V(), m0 = new THREE.Matrix4();
export class Gore {
  constructor(scene) {
    const g = new THREE.PlaneGeometry(2, 2), dyn = (k, w) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * w), w).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.a = dyn('aG', 4); this.b = dyn('aH', 2);
    this.mat = bloodMaterial(bloodTexture()); this.mesh = new THREE.InstancedMesh(g, this.mat, N); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; scene.add(this.mesh);
    this.now = 0; this.shoe = new Map(); this.ids = new Set(); this.clear();
    // капли на глазах: рисуются поверх кадра, у краёв, и сползают
    const e = new THREE.PlaneGeometry(2, 2); this.ln = new THREE.InstancedBufferAttribute(new Float32Array(14 * 4), 4).setUsage(THREE.DynamicDrawUsage); e.setAttribute('aL', this.ln); this.drops = [];
    this.lens = new THREE.InstancedMesh(e, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uB: { value: bloodTexture() }, uX: { value: 1 }, uA: { value: 1 } },
      vertexShader: 'attribute vec4 aL; uniform float uA; varying vec2 u; varying float k; void main(){ float r=(fract(aL.x*7.3+aL.y*3.1)-.5)*.7,s=sin(r),c=cos(r); u=mat2(c,s,-s,c)*position.xy*vec2(fract(aL.z*37.)<.5?-.5:.5,.5)+.5; k=aL.w; gl_Position=vec4(aL.xy+position.xy*aL.z*vec2(1./uA,1.),0.,1.); }',
      fragmentShader: `precision highp float; uniform sampler2D uB; uniform float uX; varying vec2 u; varying float k; float B(vec2 p){ return texture2D(uB,(vec2(${C.lens % 4}.,${3 - (C.lens / 4 | 0)}.)+clamp(p,.01,.99))*.25).r; } void main(){ float f=B(u),e=.92-.72*k; float a=smoothstep(e-.07,e+.13,f); if(a<.01) discard; vec2 g=vec2(B(u+vec2(.03,0.)),B(u+vec2(0.,.03)))-f; float t=smoothstep(e,e+.5,f), hl=smoothstep(.02,.1,dot(g,vec2(.5,-.85)))*(1.-t); gl_FragColor=vec4((mix(vec3(.34,.004,.005),vec3(.10,.001,.002),t)+hl*vec3(.35,.12,.12))/uX,a*.93*smoothstep(0.,.25,k)); }` }), 14);
    this.lens.material.userData.fx = 1; this.lens.frustumCulled = false; this.lens.renderOrder = 90; this.lens.count = 0; this.lens.visible = false; scene.add(this.lens);
  }
  clear() { this.mesh.instanceMatrix.array.fill(0); this.b.array.fill(0); this.dirty = true; this.i = [0, 0, 0, 0]; this.ids.clear(); this.shoe.clear(); this.trail = -1; this.wells = []; if (this.drops) this.drops.length = 0; }
  map(M) { this.M = M; const u = this.mat.uniforms; u.uPn.value = M?.clean ? 0.9 : 0; u.uPan.value = U.uPan.value; }   // в белой больнице в лужах отражаются потолочные панели
  // Что случилось здесь до нас: в заброшенной больнице кровь есть с первой минуты. Места каждую ночь другие. Лежит в своём запасе, свежая её не вытесняет
  old() {
    const M = this.M; if (!M?.ward || M.clean) return; this.past = true; const at = [], ok = (x, z) => { for (const [a, b] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) if (this.solid(x + a, z + b) || M.top[((z + b) | 0) * M.W + ((x + a) | 0)] > 0.1 || M.type[((z + b) | 0) * M.W + ((x + a) | 0)] === 0) return false; return true; };
    for (let n = 0; n < 900 && at.length < 21; n++) {
      const x = rn(4, M.W - 4), z = rn(4, M.H - 4); if (!ok(x, z) || at.some((p) => hyp(p[0] - x, p[1] - z) < 8.5)) continue; const k = at.length % 3; at.push([x, z]);
      if (k === 0) { this.burst(x, 0, z, rn(0.35, 0.75)); this.pool('o' + n, x, 0, z, rn(1, 1.7)); }   // убили
      else if (k === 1) { let a = rn(0, 6.28), px = x, pz = z; this.pool('o' + n, x, 0, z, rn(0.7, 1.1)); for (let i = 0, m = rn(4, 9) | 0; i < m; i++) { const H = this.wallAt(px, pz, Math.sin(a), Math.cos(a), 1.5); if (H) { a += PI * 0.6; continue; } this.floor(1, C.drag, px + Math.sin(a) * 0.55, 0, pz + Math.cos(a) * 0.55, 0.3, 0.72, a, 0, { e: 0.24 + i * 0.03 }); px += Math.sin(a) * 1.15; pz += Math.cos(a) * 1.15; a += rn(-0.35, 0.35); if (i % 2) this.hand(px + rn(-0.5, 0.5), 0, pz + rn(-0.5, 0.5), a + PI); } }   // уволокли
      else for (let i = 0, a0 = rn(0, 6.28), m = 0; i < 8 && m < 2; i++) { const a = a0 + i * PI / 4, H = this.wallAt(x, z, Math.sin(a), Math.cos(a), 5); if (!H || !this.wall(H, rn(1.2, 1.9), rn(0.7, 1.15), C.run[i % 2])) continue; m++; const s = H.nz ? [1, 0] : [0, 1], fx = H.x + H.nx * 0.75, fz = H.z + H.nz * 0.75; for (let j = 0; j < 3; j++) { const t = rn(-1.1, 1.1); this.wall({ ...H, x: H.x + s[0] * t, z: H.z + s[1] * t }, rn(0.9, 1.6), 0.19, C.hand, 0); } if (ok(fx, fz)) { this.pool('o' + n + '.' + m, fx, 0, fz, rn(0.6, 1)); this.floor(1, C.splat[m], fx, 0, fz, 0.8, 0.8, a); } }   // ударили о стену
    }
    this.past = false; }
  // тип: 0 лужи, 1 большие, 2 мелкие. kind: 0 просто пятно, 1 растёт, 2 стекает, 3 след раненого (чудовище видит, как он светится)
  put(type, c, x, y, z, w, h, q, kind = 0, o = {}) {
    if (this.past) type = 3; const L = [POOLS, BIG, SMALL, OLD][type], i = [0, POOLS, POOLS + BIG, POOLS + BIG + SMALL][type] + this.i[type]; this.i[type] = (this.i[type] + 1) % L; m0.compose(p0.set(0, 0, 0.008 * (1 - i / N)).applyQuaternion(q).add(s0.set(x, y, z)), q, s0.set(w, h, 1)); this.mesh.setMatrixAt(i, m0);   // кто рисуется раньше, тот лежит выше: лужа закрывает брызги под собой
    this.a.setXYZW(i, (c % 4) + (3 - (c / 4 | 0)) * 4, this.past ? -300 : this.now, kind, o.a ?? 1); this.b.setXY(i, o.e ?? 0.24, o.t ?? 3); this.dirty = true;
  }
  floor(type, c, x, y, z, w, h, yaw, kind, o) { this.put(type, c, x, y + 0.012, z, w, h, q0.setFromAxisAngle(Y, yaw).multiply(FLAT), kind, o); }
  solid(x, z) { const M = this.M, i = (z | 0) * M.W + (x | 0); return !(M.top[i] <= 3); }
  // первая стена по лучу
  wallAt(x, z, dx, dz, far) { const M = this.M; if (!M?.ward) return null; let px = x | 0, pz = z | 0; for (let d = 0.05; d < far; d += 0.05) { const a = x + dx * d, b = z + dz * d, cx = a | 0, cz = b | 0; if (cx === px && cz === pz) continue; if (this.solid(a, b)) { const nx = cx !== px ? px - cx : 0, nz = nx ? 0 : pz - cz; return { d, x: nx ? (nx > 0 ? cx + 1 : cx) : a, z: nx ? b : nz > 0 ? cz + 1 : cz, nx, nz, cx, cz }; } const g = M.gate[cz * M.W + cx]; if (g && g.y <= 0.5) return null; px = cx; pz = cz; } return null; }
  // пятно на стене: только там, где стена сплошная на всю его ширину
  wall(H, y, r, c, kind = 2, o = {}) {
    const M = this.M, X = H.nz !== 0, at = X ? H.x : H.z, ok = (t) => { const a = X ? t : H.cx + 0.5, b = X ? H.cz + 0.5 : t; return this.solid(a, b) && !this.solid(a + H.nx, b + H.nz) && !M.gate[((b + H.nz) | 0) * M.W + ((a + H.nx) | 0)]; }; let s = r; while (s > 0.18 && !(ok(at - s * 0.8) && ok(at + s * 0.8))) s *= 0.75; if (s <= 0.18) return false;
    const dir = H.nz ? (H.nz > 0 ? 's' : 'n') : H.nx > 0 ? 'e' : 'w'; for (const w of M.windows || []) if (w.dir === dir && (X ? w.z : w.x) === (X ? H.cz : H.cx) && Math.abs((X ? w.x : w.z) - at) < w.w / 2 + s * 0.75) return false;
    y = Math.max(s * 0.98 + 0.02, Math.min(4.05 - s, y)); this.put(s > 0.35 ? 1 : 2, c, H.x + H.nx * 0.02, y, H.z + H.nz * 0.02, s * (Math.random() < 0.5 ? -1 : 1), s, q1.setFromUnitVectors(Zz, s0.set(H.nx, 0, H.nz)).clone(), kind, o); return true;
  }
  // разорвало рядом: во все стороны по полу, а где близко стена - по ней. k - сила 0..1, dir - куда ударило
  burst(x, y, z, k = 1, dir = null) {
    if (!this.M) return; const fy = Math.max(0, this.M.ground ? this.M.ground(x, z, 0.1, y) : 0); this.floor(1, C.splat[Math.random() * 3 | 0], x, fy, z, 0.75 + k * 0.65, 0.75 + k * 0.65, rn(0, 6.28)); this.floor(1, C.mist, x + rn(-0.3, 0.3), fy, z + rn(-0.3, 0.3), 1 + k * 0.7, 1 + k * 0.7, rn(0, 6.28));
    const n = 5 + k * 7 | 0, a0 = rn(0, 6.28); for (let i = 0; i < n; i++) { const a = dir !== null && i < n * 0.5 ? dir + rn(-0.7, 0.7) : a0 + i / n * 6.283 + rn(-0.25, 0.25), dx = Math.sin(a), dz = Math.cos(a), far = 1.4 + k * 2.4, H = this.wallAt(x, z, dx, dz, far), L = Math.min(H ? H.d : 9, rn(0.8, 1.3) + k * rn(0.3, 1)); if (L > 0.55) this.floor(1, C.jet[Math.random() * 2 | 0], x + dx * L * 0.62, fy, z + dz * L * 0.62, L * 0.34, L * 0.56, a + PI);
      if (H) { const f = 1 - H.d / far; this.wall(H, rn(1, 1.75) + (Math.random() < 0.25 ? 0.8 : 0), 0.35 + (0.35 + 0.75 * f) * k, C.run[Math.random() * 2 | 0]); if (Math.random() < 0.6 * k) this.wall(H, rn(0.7, 2.2), 0.5 + 0.5 * f, C.mist, 0); } }
  }
  // лужа под телом: сколько пола вокруг свободно, столько и займёт
  pool(id, x, y, z, r, tau = 6) {
    if (this.ids.has(id)) return; this.ids.add(id); let q = r; if (this.M?.ward && !this.past) for (let i = 0; i < 4; i++) { const u = Math.round(Math.sin(i * PI / 2)), w = Math.round(Math.cos(i * PI / 2)), H = this.wallAt(x, z, u, w, 0.75); if (H) { x -= u * (0.75 - H.d); z -= w * (0.75 - H.d); } }   // от стены кровь течёт в комнату
    if (this.M?.ward) for (let i = 0; i < 8; i++) { const a = i * PI / 4, H = this.wallAt(x, z, Math.sin(a), Math.cos(a), r); if (H) q = Math.min(q, H.d + 0.95); } this.floor(0, C.pool, x, y, z, q, q, rn(0, 6.28), 1, { e: 0.13, t: tau }); this.wells.push({ x, z, r: q * 0.62, t: this.past ? -300 : this.now });
  }
  // рана прижата к стене: сползая, тело оставляет на ней полосу
  lean(x, y, z) { if (y < 0.3) return; for (let i = 0; i < 8; i++) { const H = this.wallAt(x, z, Math.sin(i * PI / 4), Math.cos(i * PI / 4), 0.45); if (H) { this.wall(H, y + 0.1, 0.62, C.run[i & 1]); this.wall(H, y + 0.35, 0.5, C.mist, 0); return; } } }
  has(id) { return this.ids.has(id); }
  // капля долетела до пола
  land(p) { if (Math.random() < 0.42) this.floor(2, Math.random() < 0.3 ? C.spots[Math.random() * 2 | 0] : C.splat[Math.random() * 3 | 0], p.x, p.f ?? 0, p.z, 0.05 + p.s * rn(3, 8), 0.05 + p.s * rn(3, 8), rn(0, 6.28)); }
  // ступил в лужу - следы ещё на десяток шагов. Чудовище оставляет не подошвы, а мазки от щупалец
  step(id, x, y, z, yaw, beast) {
    for (const w of this.wells) if (hyp(w.x - x, w.z - z) < w.r * cl((this.now - w.t) / 5, 0.25, 1)) { this.shoe.set(id, { n: 11, s: 1 }); return; }
    const o = this.shoe.get(id); if (!o) return; o.s = -o.s; const s = beast ? rn(0.2, 0.5) : 0.11, c = Math.cos(yaw), n = Math.sin(yaw), q = { a: 0.35 + 0.65 * o.n / 11, e: 0.2 + (11 - o.n) * 0.028 };
    if (beast) { this.floor(2, C.drag, x + c * o.s * s, y, z - n * o.s * s, rn(0.08, 0.14), rn(0.22, 0.4), yaw + rn(-0.4, 0.4), 0, q); if (Math.random() < 0.4) this.hand(x - c * o.s * 0.4, y, z + n * o.s * 0.4, yaw + PI + rn(-0.5, 0.5)); } else this.floor(2, C.boot, x + c * o.s * s, y, z - n * o.s * s, 0.13 * o.s, 0.19, yaw + PI, 0, q); if (--o.n <= 0) this.shoe.delete(id);
  }
  // колесо или опрокинутая стойка проехали по луже - дальше тянется след, пока кровь с них не сойдёт
  wheels(L) {
    for (const b of L) { if (b.rest || b.y > 0.9) continue; const id = 'w' + b.id; let o = this.shoe.get(id); const inn = this.wells.some((w) => hyp(w.x - b.x, w.z - b.z) < (w.r + 0.15) * cl((this.now - w.t) / 5, 0.25, 1)); if (inn) { if (!o) this.shoe.set(id, o = { x: b.x, z: b.z }); o.n = 26; } if (!o) continue;
      const dx = b.x - o.x, dz = b.z - o.z, d = hyp(dx, dz); if (d < 0.17) continue; if (d < 0.8) { const a = Math.atan2(dx, dz), wide = b.k === 'wheel' ? 0.28 : 0.1, c = Math.cos(a), n = Math.sin(a); for (const k of [-wide, wide]) this.floor(2, C.drag, b.x - dx / 2 + c * k, 0, b.z - dz / 2 - n * k, 0.026, d * 0.62, a, 0, { a: 0.3 + 0.7 * o.n / 26, e: 0.16 + (26 - o.n) * 0.012 }); } o.x = b.x; o.z = b.z; if (--o.n <= 0) this.shoe.delete(id); }
  }
  hand(x, y, z, yaw) { this.floor(2, C.hand, x, y, z, 0.13 * (Math.random() < 0.5 ? -1 : 1), 0.15, yaw); }
  // за раненым тянется след
  follow(B) { let t = this.trail; for (const o of B) if (o.t > this.trail) { t = Math.max(t, o.t); const s = rn(0.3, 0.5); this.floor(1, C.splat[Math.random() * 3 | 0], o.x, o.y, o.z, s, s, rn(0, 6.28), 3); for (let i = 0; i < 4; i++) { const r = rn(0.1, 0.26); this.floor(2, C.spots[i % 2], o.x + rn(-0.55, 0.55), o.y, o.z + rn(-0.55, 0.55), r, r, rn(0, 6.28), 3); } } this.trail = t; }
  // брызнуло в глаза
  spit(n, wide = 1) { for (let i = 0; i < n && this.drops.length < 14; i++) { const a = rn(0, 6.28), d = rn(0.72, 1.15); this.drops.push({ x: Math.cos(a) * d * 1.02, y: Math.sin(a) * d, s: rn(0.1, 0.34) * wide, t: 0, l: rn(3, 6.5), v: rn(0.01, 0.05) }); } }
  update(dt, S, eye, exp, asp) {
    this.now += dt; const u = this.mat.uniforms; u.uNow.value = this.now; u.uEye.value = eye ? 1 : 0; if (S?.blood) { if (S.blood.length) this.follow(S.blood); } if (S?.loose && dt > 0 && this.wells.length) this.wheels(S.loose);
    if (this.dirty) { this.dirty = false; this.mesh.instanceMatrix.needsUpdate = this.a.needsUpdate = this.b.needsUpdate = true; }
    const D = this.drops; if (D.length) { let j = 0; for (const o of D) { o.t += dt; if (o.t < o.l) { o.y -= o.v * dt * (1 + o.t); D[j++] = o; } } D.length = j; D.forEach((o, i) => this.ln.setXYZW(i, o.x, o.y, o.s, cl(o.t * 14) * (1 - ss(0.45, 1, o.t / o.l)))); this.ln.needsUpdate = true; } this.lens.count = D.length; this.lens.visible = D.length > 0; this.lens.material.uniforms.uX.value = exp; this.lens.material.uniforms.uA.value = asp;
  }
}

// Оторванное: чудовище мотает кусок в зубах и швыряет в сторону. Он падает и остаётся лежать рядом с телом до конца ночи
const e0 = new THREE.Euler(), cv = new V();
export class Scraps {
  constructor(scene, gore, n = 9) { this.gore = gore; this.L = Array.from({ length: n }, () => { const o = new THREE.Mesh(new THREE.BufferGeometry(), prizeMaterial()); o.castShadow = true; o.frustumCulled = false; o.visible = false; scene.add(o); return { o, on: false }; }); this.i = 0; }
  clear() { for (const s of this.L) { s.on = false; s.o.visible = false; } }
  take(v, m, mon) {
    const K = kitOf(v.outfit)?.[m.k]?.[m.side]; if (!K) return; const s = this.L[this.i]; this.i = (this.i + 1) % this.L.length; s.o.geometry = K.piece; s.o.material.userData.coat.value.copy(v.coat); Object.assign(s, { on: true, m, mon, t: 0, ph: 0, rest: null, len: m.k === 'arm' || m.k === 'leg' || m.k === 'half', a: rn(0, 6.28) }); s.o.scale.setScalar(1); s.o.position.copy(mon.maw);
  }
  // как кусок ляжет: самой длинной стороной вдоль пола
  lie(s) {
    const P = s.o.geometry.attributes.position, n = P.count, st = Math.max(1, n / 600 | 0); let ax = 0, ay = 0, az = 0, c = 0; for (let i = 0; i < n; i += st) { ax += P.getX(i); ay += P.getY(i); az += P.getZ(i); c++; } ax /= c; ay /= c; az /= c; let d = cv.set(0.1, 1, 0.1); for (let k = 0; k < 7; k++) { let x = 0, y = 0, z = 0; for (let i = 0; i < n; i += st) { const a = P.getX(i) - ax, b = P.getY(i) - ay, e = P.getZ(i) - az, w = a * d.x + b * d.y + e * d.z; x += a * w; y += b * w; z += e * w; } d.set(x, y, z).normalize(); }
    const q = new THREE.Quaternion().setFromUnitVectors(d.clone(), new V(Math.sin(s.a), 0, Math.cos(s.a))).premultiply(new THREE.Quaternion().setFromAxisAngle(new V(Math.sin(s.a), 0, Math.cos(s.a)), rn(-0.6, 0.6))); let lo = 9; const w = new V(); for (let i = 0; i < n; i += st) { w.set(P.getX(i), P.getY(i), P.getZ(i)).applyQuaternion(q); if (w.y < lo) lo = w.y; } return { q, y: -lo - 0.012, c: new V(ax, ay, az).applyQuaternion(q) };
  }
  // куда швырнуть: в сторону, где больше места
  aim(s) { const M = s.mon, y = M.yaw ?? M.root.rotation.y, p = s.o.position; let b = -1, r = y; for (const k of [0.9, -0.9, 1.5, -1.5, 2.2, -2.2, 0.4]) { const a = y + k, H = this.gore.wallAt(p.x, p.z, Math.sin(a), Math.cos(a), 3), d = (H ? H.d : 3) + Math.random() * 0.8; if (d > b) { b = d; r = a; } } return [r, Math.min(b, 3)]; }
  update(dt, cam, far) {
    for (const s of this.L) {
      if (!s.on) continue; const o = s.o; o.visible = hyp(o.position.x - cam.position.x, o.position.z - cam.position.z) < far; if (s.ph === 2 || !dt) continue; s.t += dt; const t = s.t, M = s.mon;
      if (s.ph === 0) {
        const own = M.own, y = M.yaw ?? M.root.rotation.y, sh = ss(0, 0.1, t); if (own) { cam.getWorldDirection(cv); o.position.copy(cam.position).addScaledVector(cv, 0.72); o.position.y -= 0.26; } else o.position.copy(M.maw).addScaledVector(Y, -0.05); if (!own && !M.root.visible) o.visible = false;
        o.rotation.set(Math.sin(t * 27) * 0.55 * sh, y + (s.len ? PI / 2 : 0) + Math.sin(t * 31) * 0.8 * sh, s.m.side * (s.len ? 0.9 : 0.4) + Math.sin(t * 29 + 1) * 0.6 * sh, 'YXZ');
        if (t > (own ? 0.55 : 0.8)) { const [a, d] = this.aim(s), v = Math.min(2.6, d * 1.05); s.ph = 1; s.v = [Math.sin(a) * v, rn(1.2, 2), Math.cos(a) * v]; s.w = [rn(-9, 9), rn(-6, 6), rn(-9, 9)]; s.rest = this.lie(s); s.k = 0; s.hit = 0; s.throwing = true; }
        continue;
      }
      const v = s.v; v[1] -= 9.8 * dt; const nx = o.position.x + v[0] * dt, nz = o.position.z + v[2] * dt; if (this.gore.M && this.gore.M.top[(nz | 0) * this.gore.M.W + (nx | 0)] > 0.3) { v[0] *= -0.25; v[2] *= -0.25; } else { o.position.x = nx; o.position.z = nz; } o.position.y += v[1] * dt;
      if (!s.hit) { q0.setFromEuler(e0.set(s.w[0] * dt, s.w[1] * dt, s.w[2] * dt)); o.quaternion.multiply(q0); }
      if (o.position.y <= s.rest.y + 0.02 || s.hit) {   // шлёпнулся: прокатился и лёг
        if (!s.hit) { s.hit = 1; s.thud = true; const g = this.gore; g.floor(1, C.splat[Math.random() * 3 | 0], o.position.x, 0, o.position.z, 0.62, 0.62, rn(0, 6.28)); if (hyp(v[0], v[2]) > 0.8) g.floor(1, C.jet[0], o.position.x + v[0] * 0.2, 0, o.position.z + v[2] * 0.2, 0.3, 0.62, Math.atan2(v[0], v[2]) + PI); v[1] = Math.max(0.7, -v[1] * 0.2); }
        s.k = Math.min(1, s.k + dt * 3.6); v[0] *= Math.exp(-dt * 5); v[2] *= Math.exp(-dt * 5); o.quaternion.slerp(s.rest.q, ss(0, 1, s.k)); if (o.position.y < s.rest.y) { o.position.y = s.rest.y; v[1] = 0; }
        if (s.k >= 1 && o.position.y <= s.rest.y + 0.004) { s.ph = 2; o.position.y = s.rest.y; this.gore.pool('s' + s.o.id + s.t, o.position.x + s.rest.c.x, 0, o.position.z + s.rest.c.z, s.len ? 0.85 : 0.7, 5); }
      }
    }
  }
}
