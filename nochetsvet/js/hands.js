// Свои руки и тело, какими их видно из глаз: перчатки с суставами, рукава, куртка, ноги, фонарик, банка соли, нож.
import * as THREE from '../vendor/three.min.js';
import { surf } from './gfx.js';
import { smin, cap, ell, n3, sculpt, easy } from './sculpt.js';
import { OUTFITS, skin } from './gardener.js';
import { Spring, cl, mix, ss } from './motion.js';

const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, { max, min, abs, hypot, sin, cos, exp } = Math;
// Кисть левая, в своих осях: пальцы вниз (-y), ладонь к телу (-x), большой палец вперёд (+z). Правая - её зеркало
const FAN = [0.2, 0.05, -0.1, -0.27], FING = [[0.031, -0.087, [0.041, 0.025, 0.021], 0.0092], [0.0102, -0.093, [0.045, 0.029, 0.022], 0.0096], [-0.0112, -0.09, [0.042, 0.027, 0.021], 0.0092], [-0.0318, -0.081, [0.033, 0.02, 0.019], 0.0081]];
const TH = { o: [-0.008, -0.02, 0.026], d: new V(-0.3, -0.66, 0.69).normalize(), l: [0.044, 0.035, 0.027], r: [0.0155, 0.0122, 0.0105] };
const LINES = FING.map(([z, y, l, r], i) => { const d = [0, -cos(FAN[i]), sin(FAN[i])], P = [[0.001, y, z]]; for (const q of l) { const e = P[P.length - 1]; P.push([e[0], e[1] + d[1] * q, e[2] + d[2] * q]); } return { P, d, l, r }; });
{ const P = [TH.o]; for (const q of TH.l) { const e = P[P.length - 1]; P.push([e[0] + TH.d.x * q, e[1] + TH.d.y * q, e[2] + TH.d.z * q]); } LINES.push({ P, d: TH.d.toArray(), l: TH.l, r: TH.r[1], th: true }); }

function glove(kind) {
  const fat = { rain: 1.05, winter: 1.16, bee: 1.1 }[kind];
  const f = (x, y, z) => {
    const e = cl((y + 0.09) / 0.09, 0, 1), hw = mix(0.0415, 0.028, e) * (0.9 + fat * 0.1), wr = n3(x * 80, y * 80, z * 80) * 0.0007 + n3(x * 31, y * 31, z * 31) * 0.0011;
    let d = hypot(max(abs(x - 0.001) - 0.0065 * fat, 0), max(abs(y + 0.044) - 0.041, 0), max(abs(z) - hw + 0.011, 0)) - 0.0105 * fat;
    d = smin(d, ell(x, y, z, [-0.013, -0.04, 0.021], [0.0155, 0.034, 0.0175]), 0.012); d = smin(d, ell(x, y, z, [-0.011, -0.05, -0.024], [0.0135, 0.035, 0.0145]), 0.012);
    d = smin(d, (hypot(x / 0.0215, z / 0.0285) - 1) * 0.0225 + max(0, abs(y - 0.02) - 0.05) * 2, 0.018);
    for (let i = 0; i < 5; i++) {
      const L = LINES[i], P = L.P; let q = 1e9, s0 = 0; for (let k = 0; k < 3; k++) { const r0 = (L.th ? TH.r[k] : L.r * (1.07 - k * 0.07)) * fat, r1 = (L.th ? TH.r[k] * 0.93 : L.r * (1.02 - k * 0.09)) * fat; q = min(q, cap(x, y, z, P[k], P[k + 1], r0, r1)); }
      if (q < 0.02) {   // складки на сгибах и бугры суставов с тыльной стороны
        s0 = (x - P[0][0]) * L.d[0] + (y - P[0][1]) * L.d[1] + (z - P[0][2]) * L.d[2]; const j1 = s0 - L.l[0], j2 = j1 - L.l[1]; q += 0.0011 * (exp(-((j1 / 0.0022) ** 2)) + 0.8 * exp(-((j2 / 0.002) ** 2))) + 0.0005 * (exp(-(((j1 - 0.0055) / 0.0018) ** 2)) + exp(-(((j1 + 0.0055) / 0.0018) ** 2)));
        if (!L.th) { q = smin(q, ell(x, y, z, [0.0062, P[1][1], P[1][2]], [0.0068, 0.009, 0.0078]), 0.006); d = smin(d, ell(x, y, z, [0.0082, P[0][1] + 0.004, P[0][2]], [0.0085, 0.0125, 0.0088]), 0.008); d += 0.0012 * exp(-(((z - P[0][2] * (0.55 + 0.45 * cl(-y / 0.09, 0, 1)) - 0.0105) / 0.0035) ** 2)) * (x > 0 ? 1 : 0) * cl(-y * 30, 0, 1); }
      }
      d = smin(d, q, L.th ? 0.013 : 0.0065);
    }
    d += wr;
    if (kind === 'rain') { const r = hypot(x / 0.9, z / 1.12), R = 0.0315 + cl(y + 0.01, 0, 0.1) * 0.12 + sin(Math.atan2(z, x) * 7 + y * 90) * 0.0009; d = smin(d, max(abs(r - R) - 0.0022, abs(y - 0.026) - 0.034), 0.004); d = min(d, hypot(r - 0.0375, y - 0.059) - 0.0036); }
    if (kind === 'winter') { const r = hypot(x / 0.92, z / 1.1), a = Math.atan2(z, x); d = min(d, max(abs(r - 0.0335) - 0.0052 + 0.0016 * sin(a * 30), abs(y - 0.024) - 0.03)); d += sin(y * 900) * 0.00035 * (x > -0.008 ? 1 : 0); }
    if (kind === 'bee') { const r = hypot(x / 0.9, z / 1.14), a = Math.atan2(z, x); d = min(d, max(abs(r - 0.034 - max(0, y) * 0.16) - 0.002, abs(y - 0.03) - 0.045)); d = min(d, hypot(r - 0.0338, y + 0.004 - sin(a * 2) * 0.002) - 0.0024); }
    return d;
  };
  const paint = (x, y, z, a) => {
    const n = 0.72 + 0.35 * n3(x * 60, y * 60, z * 60) + 0.22 * n3(x * 190, y * 190, z * 190), tip = cl((-y - 0.1) / 0.07, 0, 1), palm = cl(-a * 1.4, 0, 1), dirt = cl(palm * 0.6 + tip * 0.5 + n3(x * 26, y * 26, z * 26) * 0.7, 0, 1);
    if (kind === 'rain') return [0.13 * n * (1 - dirt * 0.5) + 0.012 * dirt, 0.087 * n * (1 - dirt * 0.55) + 0.009 * dirt, 0.056 * n * (1 - dirt * 0.6) + 0.006 * dirt, 0.46 + dirt * 0.3, 0, 0];
    if (kind === 'winter') { const lea = palm > 0.35 && y < 0 ? 1 : 0, fr = max(0, n3(x * 45, y * 45, z * 45) - 0.2) * 0.12 * (1 - lea); return lea ? [0.11 * n, 0.068 * n, 0.042 * n, 0.52, 0, 0] : [0.11 * n + fr, 0.108 * n + fr, 0.1 * n + fr * 1.1, 0.96, 0, 0]; }
    return [0.2 * n * (1 - dirt * 0.6), 0.135 * n * (1 - dirt * 0.65), 0.078 * n * (1 - dirt * 0.7), 0.6 + dirt * 0.2, 0, 0];
  };
  const g = sculpt(f, [-0.062, -0.2, -0.075], [0.046, kind === 'bee' ? 0.08 : 0.068, 0.088], 0.0031, paint), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.5, uv.getY(i) * 6.5);
  // кожа держится за фаланги, на сгибах плавно переходит с одной на другую
  const p = g.attributes.position, si = new Uint8Array(p.count * 4), sw = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let best = -1, bd = 1e9, bs = 0; LINES.forEach((L, k) => { const o = L.P[0], e = L.P[3], s = (x - o[0]) * L.d[0] + (y - o[1]) * L.d[1] + (z - o[2]) * L.d[2], q = cap(x, y, z, o, e, 0, 0) / L.r; if (s > (L.th ? 0.004 : -0.012) && q < (L.th ? 2 : 2.6) && q < bd) { bd = q; best = k; bs = s; } });
    let W = [[0, 1]]; if (best >= 0) { const L = LINES[best], b = 1 + best * 3, a0 = L.th ? ss(0.004, 0.026, bs) * (1 - ss(1.25, 2, bd)) : ss(-0.011, 0.007, bs), a1 = ss(L.l[0] - 0.007, L.l[0] + 0.007, bs), a2 = ss(L.l[0] + L.l[1] - 0.006, L.l[0] + L.l[1] + 0.006, bs); W = [[0, 1 - a0], [b, a0 * (1 - a1)], [b + 1, a0 * a1 * (1 - a2)], [b + 2, a0 * a1 * a2]]; }
    W.forEach(([j, w], k) => { si[i * 4 + k] = j; sw[i * 4 + k] = w; });
  }
  g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); return g;
}
function mirror(g0, cell) {
  const g = g0.clone(); for (const k of ['position', 'normal']) { const a = g.attributes[k]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); } const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const q = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = q; } return easy(g, cell);
}
function join(a, b, cell) {
  const g = new THREE.BufferGeometry(); for (const k in a.attributes) { const p = a.attributes[k], q = b.attributes[k], m = new p.array.constructor(p.array.length + q.array.length); m.set(p.array); m.set(q.array, p.array.length); g.setAttribute(k, new THREE.BufferAttribute(m, p.itemSize, p.normalized)); }
  const n = a.attributes.position.count, I = new Uint32Array(a.index.count + b.index.count); I.set(a.index.array); for (let i = 0; i < b.index.count; i++) I[a.index.count + i] = b.index.array[i] + n; g.setIndex(new THREE.BufferAttribute(I, 1)); return easy(g, cell);
}
const kits = {};
export function ownKit(outfit) {
  if (kits[outfit]) return kits[outfit]; const s = OUTFITS[outfit](), arm = (x, y, z) => cap(abs(x), y, z, [0.255, 1.345, 0], [0.57, 0.82, 0.05], 0.118, 0.12), wd = [0.548, -0.821, 0.157];
  // тело: без головы и рук; рукава: до запястья, вдвое подробнее
  const body = skin(sculpt((x, y, z) => max(s.f(x, y, z), y - 1.465, -arm(x, y, z)), [-0.33, -0.02, -0.33], [0.33, 1.49, 0.3], 0.0128, s.paint));
  const pt = (x, y, z, ...q) => { const c = (x - 0.478) * wd[0] + (y - 0.998) * wd[1] + (z - 0.026) * wd[2]; if (outfit === 'bee') { const a = Math.atan2(z - 0.026, x - 0.478 + (y - 0.998) * 0.66), e = c + 0.125 + sin(a * 4) * 0.003, n = 0.8 + 0.3 * n3(x * 26, y * 26, z * 26) + 0.25 * n3(x * 90, y * 90, z * 90), st = 1 - 0.55 * exp(-((e / 0.0035) ** 2)); if (e > 0) return [0.15 * n * st, 0.092 * n * st, 0.052 * n * st, 0.58, 0, 0]; const w = n * st * (1 - 0.35 * max(0, n3(x * 7, y * 7, z * 7))); return [0.36 * w, 0.325 * w, 0.265 * w, 0.95, 0, 0]; } if (c < -0.034) return s.paint(x, y, z, ...q); const n = 0.8 + 0.3 * n3(x * 40, y * 40, z * 40) + 0.2 * n3(x * 120, y * 120, z * 120), inn = cap(x, y, z, [0.44, 1.055, 0.015], [0.51, 0.95, 0.035], 0, 0) < 0.052 ? 0.35 : 1; return outfit === 'rain' ? [0.6 * n * inn, 0.57 * n * inn, 0.54 * n * inn, 0.52, 1, 0] : outfit === 'winter' ? [0.12 * n * inn, 0.092 * n * inn, 0.07 * n * inn, 0.97, 0, 0] : [0.13 * n * inn, 0.085 * n * inn, 0.05 * n * inn, 0.6, 0, 0]; };
  const sl = (x, y, z) => { const c = (x - 0.478) * wd[0] + (y - 0.998) * wd[1] + (z - 0.026) * wd[2], an = Math.atan2(z - 0.026, x - 0.478 + (y - 0.998) * 0.66), rw = { rain: 0.0605, winter: 0.071, bee: 0.066 }[outfit]; let d = max(s.f(x, y, z), 0.2 - x, arm(x, y, z) - 0.01, c + 0.012); const r = cap(x, y, z, [0.44, 1.055, 0.015], [0.51, 0.95, 0.035], 0, 0); d = smin(d, max(abs(r - rw + 0.0045 + sin(an * 5) * 0.0016) - 0.0042, abs(c + 0.018) - 0.021), 0.012); d = Math.min(d, hypot(r - rw + 0.001, c - 0.0005) - 0.0052); return max(d, 0.046 - r > 0 && c > -0.05 ? 0.046 - r : -1); }, left = skin(sculpt(sl, [0.17, 0.95, -0.14], [0.52, 1.52, 0.14], 0.0076, pt)), right = mirror(left, 0.0076), si = right.attributes.skinIndex.array;
  const swap = [0, 1, 2, 3, 7, 8, 9, 4, 5, 6, 13, 14, 15, 10, 11, 12]; for (let i = 0; i < si.length; i++) si[i] = swap[si[i]];
  for (const g of [body, left, right]) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4.5, uv.getY(i) * 4.5); }
  const L = glove(outfit); return (kits[outfit] = { body, sleeves: join(left, right, 0.0076), gloves: [L, mirror(L, 0.0031)] });
}

// позы пальцев: сгибы трёх фаланг у четырёх пальцев и у большого
const POSE = {
  calm: [[0.24, 0.38, 0.22], [0.32, 0.46, 0.26], [0.4, 0.52, 0.3], [0.44, 0.56, 0.32], [0.12, 0.16, 0.2]],
  grip: [[0.72, 1.12, 0.62], [0.95, 1.2, 0.72], [1.06, 1.24, 0.76], [1.12, 1.28, 0.78], [0.3, 0.28, 0.3]],
  fist: [[1.1, 1.35, 0.85], [1.18, 1.4, 0.9], [1.22, 1.42, 0.9], [1.24, 1.42, 0.9], [0.62, 0.62, 0.5]],
  jar: [[0.42, 0.72, 0.5], [0.46, 0.74, 0.52], [0.48, 0.76, 0.54], [0.52, 0.78, 0.54], [0.12, 0.42, 0.42]],
  open: [[0.04, 0.12, 0.08], [0.08, 0.14, 0.1], [0.1, 0.18, 0.1], [0.14, 0.2, 0.12], [-0.18, 0.02, 0.05]],
  pinch: [[0.62, 0.75, 0.35], [0.7, 0.85, 0.4], [0.82, 1.0, 0.5], [0.9, 1.05, 0.55], [0.35, 0.35, 0.3]],
};
const q1 = new Q(), q2 = new Q(), a = new V(), b = new V(), c = new V(), m4 = new THREE.Matrix4(), F = new V(), Rt = new V(), Up = new V(), e1 = new THREE.Euler();
// ориентация кисти: куда смотрят пальцы и куда ладонь
const face = (out, fing, palm, side) => { b.copy(fing).normalize().negate(); a.copy(palm).multiplyScalar(-side).addScaledVector(b, -b.dot(palm) * -side).normalize(); c.crossVectors(a, b); return out.setFromRotationMatrix(m4.makeBasis(a, b, c)); };

export class Own {
  constructor(scene, outfit, tex) {
    const K = this.kit = ownKit(outfit); this.outfit = outfit; this.view = null; this.mat = surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, normalMap: tex.crease.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), envMapIntensity: 0.8 }), { vhead: 'attribute vec3 aD; varying float vRg;\n', vert: 'vRg=aD.x;', fhead: 'varying float vRg;\n', emit: 'roughnessFactor=clamp(vRg,.1,1.);', rim: 0.1, mute: 1 });
    this.h = [0, 1].map((i) => {   // кисть со своими костями
      const root = new THREE.Bone(), s = i ? -1 : 1, bones = [root], fan = []; LINES.forEach((L, k) => { let p = root; for (let n = 0; n < 3; n++) { const o = new THREE.Bone(); if (!n) { o.position.set(L.P[0][0] * s, L.P[0][1], L.P[0][2]); if (L.th) { const y = a.set(-L.d[0] * s, -L.d[1], -L.d[2]).clone(), x = new V(0.42 * s, 0.35, 0.84).addScaledVector(y, -new V(0.42 * s, 0.35, 0.84).dot(y)).normalize(); if (i) x.negate(); const z = new V().crossVectors(x, y); o.userData.q = new Q().setFromRotationMatrix(m4.makeBasis(x, y, z)); } else { o.userData.q = new Q().setFromAxisAngle(new V(1, 0, 0), -FAN[k]); } o.quaternion.copy(o.userData.q); } else o.position.set(0, -L.l[n - 1], 0); p.add(o); bones.push(o); p = o; } });
      root.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones), mesh = new THREE.SkinnedMesh(K.gloves[i], this.mat); mesh.bind(sk, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.add(root); void fan;
      return { root, bones, mesh, s, cur: POSE.calm.map((q) => q.slice()), sp: [new Spring(3.6, 0.78), new Spring(3.6, 0.78), new Spring(3.2, 0.82)], q: new Q(), on: false };
    });
    const iron = surf(new THREE.MeshStandardMaterial({ color: 0x747a70, metalness: 0.35, roughness: 0.38, envMapIntensity: 1.8 }), {}), lathe = (P, n = 26) => new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(...p)), n).rotateX(PI / 2), rib = []; for (let i = 0; i <= 26; i++) rib.push([0.0138 + (i % 2) * 0.0007, -0.062 + i * 0.0036]);
    // фонарик: ребристый корпус, раструб, стекло
    this.lamp = new THREE.Group(); this.lamp.add(new THREE.Mesh(lathe([[0, -0.072], [0.0115, -0.072], [0.0138, -0.069], ...rib, [0.0138, 0.036], [0.0215, 0.056], [0.0228, 0.06], [0.0228, 0.077], [0.0212, 0.08], [0.0195, 0.0795], [0.0186, 0.076]]), iron)); this.glass = new THREE.Mesh(new THREE.CircleGeometry(0.0188, 24).translate(0, 0, 0.0765), new THREE.MeshBasicMaterial({ color: 0xffffff })); this.lamp.add(this.glass); const sw = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.0045, 0.016).translate(0, 0.0155, 0.026), new THREE.MeshStandardMaterial({ color: 0x1a0f0c, roughness: 0.6 })); this.lamp.add(sw);
    this.jar = new THREE.Group(); { const G = new THREE.MeshStandardMaterial({ color: 0x9fb2be, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.34, envMapIntensity: 2.4, depthWrite: false }), sa = surf(new THREE.MeshStandardMaterial({ color: 0x7e8a92, roughness: 0.95 }), {}), P = [[0, 0], [0.03, 0], [0.034, 0.004], [0.034, 0.07], [0.026, 0.083], [0.023, 0.09], [0.025, 0.093]]; const up = (P2) => new THREE.LatheGeometry(P2.map((p) => new THREE.Vector2(...p)), 26).translate(0, -0.045, 0); const s = new THREE.Mesh(up([[0, 0.003], [0.031, 0.003], [0.0318, 0.055], [0.022, 0.061], [0, 0.058]]), sa), g = new THREE.Mesh(up(P), G), cork = new THREE.Mesh(up([[0, 0.112], [0.019, 0.112], [0.021, 0.108], [0.0205, 0.084], [0, 0.084]]), surf(new THREE.MeshStandardMaterial({ map: tex.bark?.map || null, color: 0xc79f70, roughness: 0.9 }), {})); g.renderOrder = 5; this.jar.add(s, cork, g); this.jar.rotation.x = PI / 2; }
    this.knife = new THREE.Group(); { const B = new THREE.Shape(); B.moveTo(0, -0.011); B.lineTo(0.075, -0.011); B.quadraticCurveTo(0.108, -0.008, 0.124, 0.008); B.lineTo(0, 0.0085); const bl = new THREE.ExtrudeGeometry(B, { depth: 0.0018, bevelEnabled: true, bevelSize: 0.0014, bevelThickness: 0.0007, bevelSegments: 1 }).translate(0, 0, -0.0009).rotateY(-PI / 2); this.knife.add(new THREE.Mesh(bl, iron), new THREE.Mesh(lathe([[0, -0.1], [0.011, -0.1], [0.0135, -0.09], [0.0115, -0.05], [0.0135, -0.006], [0.0125, 0], [0, 0]], 14), surf(new THREE.MeshStandardMaterial({ map: tex.bark?.map || null, color: 0x5a3a24, roughness: 0.65 }), {}))); this.knife.children[0].position.z = 0; }
    for (const o of [this.lamp, this.jar, this.knife]) { o.traverse((q) => { q.frustumCulled = false; }); }
    // рукоять лежит в ладони наискось: от основания мизинца к указательному
    const rod = new V(0, -0.58, 0.815).normalize(), rq = new Q().setFromUnitVectors(new V(0, 0, 1), rod); this.lamp.quaternion.copy(rq); this.lamp.position.set(-0.0255, -0.078, 0.002).addScaledVector(rod, 0.012); this.h[0].root.add(this.lamp); this.rod = rod;
    this.jar.position.set(0.044, -0.088, 0.03); this.jar.quaternion.setFromEuler(new THREE.Euler(PI / 2 - 0.12, 0, 0)); this.h[1].root.add(this.jar); this.knife.quaternion.copy(rq); this.knife.position.set(0.0245, -0.078, 0.002).addScaledVector(rod, 0.055); this.h[1].root.add(this.knife);
    this.aim = [new Spring(3, 0.72), new Spring(3, 0.72)]; this.lag = [new Spring(3.4, 0.66), new Spring(3.4, 0.66)]; this.py = null; this.beam = { p: new V(), d: new V(0, 0, 1) }; this.near = 0; this.jarK = 0; this.show(false);
  }
  show(v) { this.on = v; for (const h of this.h) h.mesh.visible = v; if (this.view) this.view.mine(v, this.kit); }
  attach(view) { if (this.view === view) return; if (this.view) this.view.mine(false); this.view = view; for (const h of this.h) h.mesh.removeFromParent(); if (view) { view.b.handL.add(this.h[0].mesh); view.b.handR.add(this.h[1].mesh); this.py = null; } }
  // после тела и камеры: руки тянутся к точкам перед глазами. wall 0..1 - насколько близко стена
  update(g, dt, cam, yaw, pitch, wall, t, torch) {
    const v = this.view, R = v.root, G = v.gait, P = v.p, vel = hypot(v.vel.x, v.vel.z), mv = ss(0.3, 1.6, vel) * (1 - P.air), run = G.run * mv, ph = G.ph * PI * 2, roll = g.roll > 0, k = (s) => 1 - Math.exp(-dt * s);
    if (this.py === null) { this.py = yaw; this.pp = pitch; for (const q of this.aim) q.set(0); } let dy = yaw - this.py; dy = Math.atan2(sin(dy), cos(dy)); const dp = pitch - this.pp; this.py = yaw; this.pp = pitch; const ly = this.lag[0], lp = this.lag[1]; ly.x = cl(ly.x - dy * 0.5, -0.4, 0.4); lp.x = cl(lp.x - dp * 0.5, -0.3, 0.3); ly.to(0, dt); lp.to(0, dt);
    const p2 = pitch * (pitch < 0 ? 0.6 : 0.8) + lp.x * 0.5, y2 = yaw + ly.x * 0.5, cp = cos(p2), eye = cam.position; F.set(sin(y2) * cp, sin(p2), cos(y2) * cp); Rt.set(-cos(y2), 0, sin(y2)); Up.crossVectors(Rt, F); this.near += (wall - this.near) * k(9); const nr = this.near, jar = (this.jarK += ((g.jar > 0 && P.thr <= 0 ? 1 : 0) - this.jarK) * k(10)), act = P.act, job = act > 0.05 ? v.job : null, sn = P.sn, thr = P.thr, iq = q2.copy(R.quaternion).invert().clone();
    const breath = sin(v.br) * mix(0.004, 0.012, P.ex), dip = v.s.dip.x * 0.35, c1 = cos(ph), c2 = cos(ph * 2 - G.duty * PI * 2), look = ss(-0.35, -1.1, pitch);
    for (let i = 0; i < 2; i++) {
      const h = this.h[i], s = i ? 1 : -1, sw = (i ? -c1 : c1) * mv, own = !i || (jar > 0.5 && !job);   // вправо +, вперёд +
      let x = s * (i ? 0.215 : 0.2), y = i ? -0.265 : -0.215, z = i ? 0.35 : 0.37, w = 1, pose = i ? POSE.calm : POSE.grip;
      // шаг качает, бег работает локтями
      x += c1 * 0.008 * mv * (1 - run) - s * run * (0.02 + 0.05 * max(0, sw)) + s * look * 0.075; y += -abs(c2) * 0.008 * mv + breath + dip + run * (i ? (jar > 0.5 ? 0.05 : 0.055) + sw * (own ? 0.05 : 0.085) : sw * 0.035) - look * 0.03; z += sw * run * (i ? (own ? 0.06 : 0.13) : 0.045) - run * (i ? 0.05 : 0.02); y += P.air * 0.05 * (i ? 1 : 0.5); z -= sn * 0.02; y += sn * 0.025; if (P.fear > 0.05 && i) { y += P.fear * 0.05 * (1 - run); z += P.fear * 0.03; x += sin(t * 31) * 0.0016 * P.fear; }
      x += s * nr * 0.02; z -= nr * 0.15; y -= nr * 0.05; if (i && !own && mv < 0.4 && nr > 0.2) { y += nr * 0.12; z += nr * 0.07; pose = POSE.open; } if (i && run > 0.4 && !own) pose = POSE.fist; if (i && jar > 0.4) { pose = POSE.jar; y += 0.03; } if (i && P.hurt > 0.3 && !job && jar < 0.5 && run < 0.7) { x = 0.05; y = -0.36; z = 0.19; pose = POSE.calm; }
      const fing = h.fd || (h.fd = new V()), palm = h.pd || (h.pd = new V());
      if (!i) { fing.copy(F).multiplyScalar(0.77).addScaledVector(Rt, 0.56).addScaledVector(Up, -0.2 + sw * run * 0.12); palm.copy(Up).multiplyScalar(0.72).addScaledVector(Rt, 0.42).addScaledVector(F, -0.25); }
      else if (jar > 0.4) { fing.copy(F).multiplyScalar(0.72).addScaledVector(Rt, -0.62).addScaledVector(Up, 0.12); palm.copy(Rt).multiplyScalar(-0.8).addScaledVector(F, -0.6).addScaledVector(Up, 0.1); }
      else if (pose === POSE.open) { fing.copy(Up).multiplyScalar(0.8).addScaledVector(F, 0.5).addScaledVector(Rt, -0.12); palm.copy(F).multiplyScalar(0.9).addScaledVector(Up, -0.35).addScaledVector(Rt, -0.15); }
      else { fing.copy(F).multiplyScalar(0.8).addScaledVector(Rt, -0.4 - run * 0.1).addScaledVector(Up, 0.08 + run * (0.45 + sw * 0.35)); palm.copy(Rt).multiplyScalar(-0.75).addScaledVector(Up, -0.6 * (1 - run)).addScaledVector(F, -0.1); }
      if (job && job.o) {   // руки идут к настоящему предмету, а не к середине экрана
        const o = job.o, pod = job.k === 'pod', kn = job.k === 'valve', q = t * (pod ? 9 : 4.6); c.set(o.x, (o.y ?? 0) + (pod ? 1.2 : kn ? 0.15 : 1.3), o.z); const hx = c.x - eye.x, hz = c.z - eye.z, d = hypot(hx, hz) || 1, rr = min(d - (pod ? 0.6 : 0.12), 0.46), hh = cl(c.y - eye.y, -0.55, -0.18), sx = hz / d, sz = -hx / d;   // sx,sz - влево от предмета
        const cr = pod ? (i ? sin(q) * 0.05 : 0) : cos(q + i * PI) * 0.055, cu = pod ? (i ? cos(q) * 0.06 - 0.02 : 0.08) : sin(q + i * PI) * 0.055, off = (i ? -1 : 1) * (i ? 0.075 : 0.14); a.set(eye.x + hx / d * rr + sx * (off + cr), eye.y + hh + cu, eye.z + hz / d * rr + sz * (off + cr)).sub(eye); const jx = a.dot(Rt), jy = a.dot(Up), jz = a.dot(F); x = mix(x, jx, act * (i ? 1 : 0.55)); y = mix(y, jy, act * (i ? 1 : 0.5)); z = mix(z, jz, act * (i ? 1 : 0.4)); if (i) { pose = pod ? POSE.grip : POSE.pinch; if (pod) { fing.copy(F).multiplyScalar(0.77).addScaledVector(Rt, -0.5).addScaledVector(Up, -0.35 + sin(q) * 0.2); palm.copy(Up).multiplyScalar(0.5).addScaledVector(Rt, -0.7); } else { fing.copy(F).multiplyScalar(0.85).addScaledVector(Rt, -0.35 + sin(q) * 0.3).addScaledVector(Up, 0.1); palm.copy(Rt).multiplyScalar(-0.6).addScaledVector(Up, -0.75 + cos(q) * 0.3); } }
      }
      if (i && thr > 0) { const e = thr, u = ss(0, 0.26, e), bk = ss(0.45, 1, e); x = mix(mix(0.2, -0.05, u), x, bk); y = mix(mix(0.12, -0.3, u), y, bk); z = mix(mix(0.22, 0.5, sin(min(1, e * 2.6) * PI * 0.62)), z, bk); pose = e < 0.6 ? POSE.open : POSE.calm; fing.copy(F).multiplyScalar(0.9).addScaledVector(Up, mix(0.9, -0.7, u) * (1 - bk)).addScaledVector(Rt, -0.35); palm.copy(Up).multiplyScalar(-0.7).addScaledVector(Rt, -0.4).addScaledVector(F, 0.3 * (1 - bk)); }
      if (h.fresh) { h.sp[0].set(x); h.sp[1].set(y); h.sp[2].set(z); h.fresh = false; } const fast = i && (thr > 0 || act > 0.5) ? 3 : 1; for (let n = 0; n < fast; n++) { h.sp[0].to(x, dt / fast * (fast > 1 ? 2.4 : 1)); h.sp[1].to(y, dt / fast * (fast > 1 ? 2.4 : 1)); h.sp[2].to(z, dt / fast * (fast > 1 ? 2.4 : 1)); } x = h.sp[0].x; y = h.sp[1].x; z = h.sp[2].x;
      if (g.lie || roll) w = 0; h.w = (h.w ?? 1) + (w - (h.w ?? 1)) * k(w ? 12 : 40);
      if (h.w > 0.01) {
        a.copy(eye).addScaledVector(Rt, x).addScaledVector(Up, y).addScaledVector(F, z).sub(R.position).applyQuaternion(iq); const tgt = h.tg || (h.tg = new V()); tgt.copy(a); c.set(i ? -0.85 : 0.85, -0.75, -0.25); const pl = h.pl || (h.pl = new V()); pl.copy(c); v.arms[i].reach(v.pC, v.qC, tgt, pl, h.w);
        face(q1, fing, palm, i ? -1 : 1); h.q.slerp(q1, 1 - Math.exp(-dt * (thr > 0 || act > 0.3 ? 26 : 15))); if (!h.on) { h.q.copy(q1); h.on = true; } v.arms[i].end(q1.copy(iq).multiply(h.q), h.w);
      }
      // пальцы
      const kk = k(roll ? 24 : 13), tw = 0.05 * sin(t * 1.7 + i * 2); for (let f = 0; f < 5; f++) { const q = roll ? POSE.open : pose, C = h.cur[f], bs = 1 + f * 3; for (let n = 0; n < 3; n++) { C[n] += (q[f][n] + (own && !roll ? 0 : tw * (0.4 + 0.6 * sin(t * 2.3 + f * 1.3))) - C[n]) * kk; const o = h.bones[bs + n], z1 = (i ? 1 : -1) * C[n]; if (!n) o.quaternion.copy(o.userData.q).multiply(q1.setFromAxisAngle(ZA, z1)); else o.quaternion.setFromAxisAngle(ZA, z1); } }
    }
    this.jar.visible = this.jarK > 0.35 && !(job && act > 0.25); this.knife.visible = !!job && job.k === 'pod' && act > 0.25; const fl = torch; this.glass.material.color.setRGB(9 * fl, 7.4 * fl, 4.6 * fl);
    R.updateMatrixWorld(true); this.lamp.getWorldPosition(this.beam.p); a.set(0, 0, 1).transformDirection(this.lamp.matrixWorld); const tx = eye.x + sin(yaw) * cos(pitch) * 9 - this.beam.p.x, ty = eye.y + sin(pitch) * 9 - this.beam.p.y, tz = eye.z + cos(yaw) * cos(pitch) * 9 - this.beam.p.z; b.set(tx, ty, tz).normalize(); this.beam.d.copy(b).lerp(a, 0.16).normalize(); this.beam.p.addScaledVector(a, 0.085);
  }
}
const ZA = new V(0, 0, 1); void e1; void max; void F;
