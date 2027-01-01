// Щиты на стенах коридоров: железный шкаф, короб до потолка, дверца на петлях. У сорванного дверца висит на нижней петле, жилы торчат наружу, искрят, и мигает красный огонёк: по нему и по треску щит находят в темноте.
// Пока его чинят, жилы одна за другой уходят внутрь; починенный закрывают как получится, дверца остаётся перекошенной.
import * as THREE from '../vendor/three.min.js';
import { surf } from './gfx.js';
const V = THREE.Vector3, PI = Math.PI, W2 = 0.29, Y0 = 1.08, Y1 = 1.9, D = 0.15;

// слить геометрии в одну с цветом вершин
function join(L) {
  const P = [], N = [], U = [], C = [], I = []; for (const [g, c] of L) { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u.getX(i), u.getY(i)); C.push(...c); } for (const i of g.index.array) I.push(i + b); }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(I); return g;
}
const slab = (x0, y0, z0, x1, y1, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
// дверца: краска, вентиляционные прорези, замок и знак «под напряжением»
function face() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 360; const x = c.getContext('2d'); x.fillStyle = '#c9ced0'; x.fillRect(0, 0, 256, 360); const g = x.createLinearGradient(0, 0, 256, 360); g.addColorStop(0, '#ffffff40'); g.addColorStop(1, '#00000026'); x.fillStyle = g; x.fillRect(0, 0, 256, 360);
  x.strokeStyle = '#7d858a'; x.lineWidth = 3; x.strokeRect(9, 9, 238, 342); for (let i = 0; i < 6; i++) { x.fillStyle = '#4c5356'; x.fillRect(66, 292 + i * 8, 124, 3); x.fillStyle = '#eef1f2'; x.fillRect(66, 295 + i * 8, 124, 1.5); }
  const T = (k) => { x.beginPath(); x.moveTo(128, 96 - 52 * k); x.lineTo(128 + 58 * k, 96 + 46 * k); x.lineTo(128 - 58 * k, 96 + 46 * k); x.closePath(); }; x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = '#151515'; x.lineWidth = 9; T(1); x.fill(); x.stroke(); x.fillStyle = '#f3c117'; T(0.82); x.fill(); x.fillStyle = '#151515'; x.beginPath(); for (const [a, b] of [[134, 62], [112, 106], [127, 106], [117, 136], [146, 94], [130, 94], [142, 62]]) x.lineTo(a, b); x.fill();
  x.fillStyle = '#2c3134'; x.beginPath(); x.arc(226, 186, 9, 0, 7); x.fill(); x.fillStyle = '#9aa2a6'; x.fillRect(223, 179, 6, 14); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export class Shields {
  constructor(scene, M, B, neat, CEIL) {
    this.L = M.shields.map((s) => ({ s, yaw: Math.atan2(s.nx, s.nz), a: 0, v: 0, was: -1, torn: false, hurt: false, fix: 0, z: 0 })); const n = this.L.length; if (!n) return;
    for (const { s } of this.L) { const r = [s.nz, -s.nx], bx = (m, u0, y0, v0, u1, y1, v1, k = 1) => { const a = [s.x + r[0] * u0 + s.nx * v0, s.z + r[1] * u0 + s.nz * v0], b = [s.x + r[0] * u1 + s.nx * v1, s.z + r[1] * u1 + s.nz * v1]; B.box(m, Math.min(a[0], b[0]), y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y1, Math.max(a[1], b[1]), 0.5, k); };
      const e = neat ? 'locker' : 'iron'; for (const q of [[-W2, Y0, 0, -W2 + 0.02, Y1, D], [W2 - 0.02, Y0, 0, W2, Y1, D], [-W2, Y1 - 0.02, 0, W2, Y1, D], [-W2, Y0, 0, W2, Y0 + 0.02, D]]) bx(e, ...q, 0.8); bx('coal', -W2 + 0.02, Y0 + 0.02, 0.002, W2 - 0.02, Y1 - 0.02, 0.012); bx(e, -0.07, Y1, 0, 0.07, CEIL, 0.065, 0.85); bx(e, 0.15, Y0 - 0.95, 0, 0.19, Y0, 0.04, 0.8);
      for (let i = 0; i < 3; i++) { const y = Y0 + 0.16 + i * 0.22; bx('steel', -0.23, y + 0.03, 0.012, 0.23, y + 0.06, 0.03); for (let j = 0; j < 9; j++) if ((i * 5 + j * 7 + s.id) % 11) bx(j % 4 === 3 ? 'coal' : 'enamel', -0.215 + j * 0.048, y, 0.03, -0.172 + j * 0.048, y + 0.09, 0.072); } }
    const m4 = this.m4 = new THREE.Matrix4(), W = [0.86, 0.89, 0.9], G = [0.3, 0.32, 0.33];
    // дверца отсчитывается от нижней петли слева
    const plate = slab(0, 0, 0, W2 * 2, Y1 - Y0, 0.016), uv = plate.attributes.uv; for (let i = 0; i < uv.count; i++) if (i < 16 || i > 19) uv.setXY(i, 0.02, 0.5); const mat = (o, k) => surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1, ...o }), { neat, key: neat, ...k });
    this.door = new THREE.InstancedMesh(join([[plate, [1, 1, 1]], [slab(W2 * 2 - 0.085, 0.37, 0.016, W2 * 2 - 0.06, 0.45, 0.034), G]]), mat({ map: face() }), n);
    // обрывки: жилы выходят из глубины шкафа, повисают и расходятся веером. На концах голая медь
    const T = [], COL = [[0.62, 0.03, 0.02], [0.06, 0.16, 0.5], [0.72, 0.55, 0.04], [0.02, 0.02, 0.025], [0.05, 0.3, 0.1], [0.5, 0.5, 0.48], [0.62, 0.03, 0.02], [0.02, 0.02, 0.025], [0.3, 0.13, 0.05]]; let q = 17; const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 13; i++) { const u = -0.2 + 0.4 * R(), y = Y0 + 0.2 + 0.5 * R(), l = 0.16 + 0.3 * R(), side = (R() - 0.5) * 0.34, out = 0.12 + 0.2 * R(), c = new THREE.CatmullRomCurve3([new V(u, y, 0.03), new V(u + side * 0.2, y + 0.05 * R(), D * 0.8), new V(u + side * 0.6, y - 0.02 - l * 0.25, D + out * 0.8), new V(u + side, y - l, D + out * (0.5 + 0.5 * R())), new V(u + side * 1.1 + 0.03, y - l - 0.05, D + out * 0.7 + 0.05 * (R() - 0.3))]), r = 0.0045 + 0.004 * R(); T.push([new THREE.TubeGeometry(c, 16, r, 6), COL[i % COL.length]]); const e = c.getPoint(1), t = c.getTangent(1), k = new THREE.TubeGeometry(new THREE.LineCurve3(e, e.clone().addScaledVector(t, 0.03)), 1, r * 0.55, 5); T.push([k, [0.85, 0.4, 0.16]]); }
    // огонёк на коробе: зелёный - линия под током, красный мигает - порвана
    this.lamp = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.017, 0.02, 0.022, 10).rotateX(PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), n); this.lamp.frustumCulled = false; this.lamp.userData.mine = true; this.tint = new THREE.Color(); this.L.forEach((d, i) => { this.lamp.setMatrixAt(i, m4.makeRotationY(d.yaw).setPosition(d.s.x + d.s.nx * 0.075, Y1 + 0.14, d.s.z + d.s.nz * 0.075)); this.lamp.setColorAt(i, this.tint.setRGB(0.1, 1.6, 0.25)); }); scene.add(this.lamp);
    // ореол вокруг огонька: мигание видно через весь коридор
    { const g = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, vertexShader: 'varying vec2 v; varying vec3 c; void main(){ v=uv*2.-1.; c=instanceColor; vec4 p=viewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); float s=.2+min(.35,-p.z*.016); p.xy+=position.xy*s; p.z+=.06; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 v; varying vec3 c; void main(){ float d=1.-min(1.,length(v)); gl_FragColor=vec4(c*(d*d*d*.5+.5*smoothstep(.86,.95,d)),1.); }' }); g.userData.fx = 1; this.halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), g, n); this.halo.frustumCulled = false; this.halo.userData.mine = true; this.L.forEach((d, i) => { this.halo.setMatrixAt(i, m4.makeTranslation(d.s.x + d.s.nx * 0.09, Y1 + 0.14, d.s.z + d.s.nz * 0.09)); this.halo.setColorAt(i, this.tint.setRGB(0, 0, 0)); }); scene.add(this.halo); }
    this.wire = new THREE.InstancedMesh(join(T), mat({ roughness: 0.5, metalness: 0 }), n); for (const o of [this.door, this.wire]) { o.userData.mine = true; o.frustumCulled = false; o.castShadow = true; scene.add(o); } this.q = new THREE.Quaternion(); this.q2 = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new V(); this.one = new V(1, 1, 1); this.L.forEach((d, i) => this.set(i, 0, 0)); void W; void PI;
  }
  // a - угол дверцы, roll - перекос, когда верхняя петля вырвана
  set(i, a, roll) {
    const d = this.L[i], { s } = d, r = [s.nz, -s.nx], lift = roll ? 0.02 : 0; this.p.set(s.x - r[0] * W2 + s.nx * D, Y0 - lift, s.z - r[1] * W2 + s.nz * D); this.q.setFromEuler(this.e.set(0, d.yaw - a, -roll, 'YXZ')); this.door.setMatrixAt(i, this.m4.compose(this.p, this.q, this.one)); this.door.instanceMatrix.needsUpdate = true;
    const on = d.torn || d.hurt, k = d.torn ? 1 - 0.72 * d.fix : 0.24; this.q2.setFromAxisAngle(UP, d.yaw); this.wire.setMatrixAt(i, this.m4.compose(this.p.set(s.x, on ? (Y0 + 0.5) * (1 - k * 0.5 - 0.5) : -9, s.z), this.q2, on ? this.p2.set(0.55 + 0.45 * k, 0.5 + 0.5 * k, k) : this.p2.setScalar(0.0001))); this.wire.instanceMatrix.needsUpdate = true;
  }
  p2 = new V();
  reset() { if (!this.door) return; this.L.forEach((d, i) => { d.torn = d.hurt = false; d.a = d.v = d.z = d.fix = 0; d.c = -1; this.set(i, 0, 0); this.lamp.setColorAt(i, this.tint.setRGB(0.1, 1.6, 0.25)); }); }
  // spark(x, y, z, сколько) - искры. Пока его рвут, дверца ходит ходуном; сорванная качается на нижней петле и замирает
  update(S, dt, spark) {
    const w = S.wires; if (!w || !this.door) return; let lit = 0; this.L.forEach((d, i) => {
      const torn = w.cut[d.s.id], by = S.mons.find((m) => m.jack > 0 && m.focus === d.s), age = S.t - w.at[d.s.id];
      const c = torn ? (S.t * 1.4 % 1 < 0.5 ? 1 : 0) : by ? (Math.sin(S.t * 60) > 0 ? 2 : 0) : 2; if (c !== d.c) { d.c = c; this.lamp.setColorAt(i, c === 2 ? this.tint.setRGB(0.1, 1.6, 0.25) : c ? this.tint.setRGB(5, 0.12, 0.05) : this.tint.setRGB(0.06, 0.01, 0.01)); this.halo.setColorAt(i, c === 1 ? this.tint.setRGB(2.4, 0.1, 0.05) : this.tint.setRGB(0, 0, 0)); lit = 1; }
      if (!torn && !by && !d.torn && !d.hurt && d.a < 1e-3) return; if (torn && !d.torn) { d.torn = true; d.v = 9; d.fix = 0; } if (!torn && d.torn) { d.torn = false; d.hurt = true; d.v = -3; }
      const f = torn ? w.fix[d.s.id] : 0, moved = Math.abs(f - d.fix) > 1e-4; if (torn) d.fix += (f - d.fix) * Math.min(1, dt * 7);
      const to = torn ? 2.15 : by ? 0.1 + by.jack * 0.55 + Math.sin(S.t * 31) * 0.09 * by.jack : d.hurt ? 0.34 : 0; d.v += ((to - d.a) * (torn ? 26 : by ? 160 : 40) - d.v * (torn ? 2.6 : by ? 16 : 6)) * dt; d.a += d.v * dt; if (d.a < 0) { d.a = 0; d.v *= -0.3; } if (d.a > 2.75) { d.a = 2.75; d.v *= -0.35; } if (moved || Math.abs(d.a - d.was) > 1e-4) { d.was = d.a; this.set(i, d.a, d.torn ? 0.2 : d.hurt ? 0.07 : 0); }
      // дуга: сначала частая, потом изредка - ввод в щит остаётся под током
      if (torn && spark) { d.z -= dt; if (d.z <= 0) { d.z = age < 2 ? 0.08 + Math.random() * 0.3 : 2.2 + Math.random() * 5; spark(d.s.x + d.s.nx * 0.24, 1.35 + Math.random() * 0.3, d.s.z + d.s.nz * 0.24, age < 2 ? 22 : 9); } }
    }); if (lit) this.lamp.instanceColor.needsUpdate = this.halo.instanceColor.needsUpdate = true;
  }
}
const UP = new V(0, 1, 0);
