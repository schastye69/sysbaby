// Как выглядит подвижная обстановка (loose.js). Один вид - один вызов отрисовки, сколько бы их ни было рядом. Форма та же, что у тела в расчёте: что видно, то и мешает пройти.
import * as THREE from '../vendor/three.min.js';
import { surf } from './gfx.js';
import { cleanMaterial } from './clean.js';
import { blob } from './things.js';
import { KINDS, ring } from './items.js';
const V = THREE.Vector3, PI = Math.PI, hyp = Math.hypot, m4 = new THREE.Matrix4(), w4 = new THREE.Matrix4(), q = new THREE.Quaternion(), a = new V(), one = new V(1, 1, 1), UP = new V(0, 1, 0);
export const STEEL = [0.74, 0.77, 0.79], DARK = [0.055, 0.058, 0.062], HIDE = [0.1, 0.24, 0.28], BAG = [0.78, 0.86, 0.88], WHITE = [0.86, 0.88, 0.88], GREY = [0.42, 0.45, 0.47], GLASS = [0.3, 0.44, 0.42];

export class Bake {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  add(g, col, x = 0, y = 0, z = 0, k = 1) { g.translate(x, y, z); const P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3; for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(col[0] * k, col[1] * k, col[2] * k); } if (g.index) for (const i of g.index.array) this.i.push(b + i); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this; }
  tube(L, r, col = STEEL, s = 7, k = 1) { for (let i = 1; i < L.length; i++) { const p = new V(...L[i - 1]), d = new V(...L[i]).sub(p), g = new THREE.CylinderGeometry(r, r, d.length() + r * 0.6, s, 1, i > 1 && i < L.length - 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); this.add(g, col, p.x + d.x / 2, p.y + d.y / 2, p.z + d.z / 2, k); } return this; }
  lathe(L, col, s = 16, x = 0, y = 0, z = 0) { return this.add(new THREE.LatheGeometry(L.map((v) => new THREE.Vector2(...v)), s), col, x, y, z); }
  done(low) { const g = new THREE.BufferGeometry(), F = (k, v, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); F('position', this.p, 3); F('normal', this.n, 3); F('color', this.c, 3); F('uv', new Float32Array(this.p.length / 3 * 2), 2); g.setIndex(this.i); g.translate(0, -low, 0); return g; }
}
const wheelet = (B, x, y, z, r, yaw, s = 9) => { B.add(new THREE.CylinderGeometry(r, r, 0.022, s).rotateZ(PI / 2).rotateY(yaw), DARK, x, y, z); B.tube([[x, y, z], [x, y + r + 0.015, z]], 0.007, GREY, 5); };
const soft = (w, h, d, e = 0.02) => { const g = new THREE.BoxGeometry(w, h, d, 4, 1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.max(0, Math.abs(x) / w * 2 - 0.5) ** 2 + Math.max(0, Math.abs(z) / d * 2 - 0.5) ** 2; p.setXYZ(i, x * (1 - 0.02 * k), y * (1 - 0.5 * Math.min(1, k * 1.6)) + (y > 0 ? -e * (1 - Math.min(1, k * 3)) * 0.4 : 0), z * (1 - 0.02 * k)); } g.computeVertexNormals(); return g; };

const slab = (w, h, r, t) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -t / 2); };
const BUILD = {
  drip() {
    const B = new Bake(), s = 7; B.tube([[0, 0.1, 0], [0, 1.02, 0]], 0.0165, STEEL, s).tube([[0, 1, 0], [0, 1.9, 0]], 0.0115, STEEL, s, 1.08); B.add(new THREE.CylinderGeometry(0.024, 0.024, 0.06, 9), DARK, 0, 1.02, 0); B.add(new THREE.CylinderGeometry(0.05, 0.062, 0.05, 12), GREY, 0, 0.11, 0);
    ring(5, 0.26, 0).forEach(([x, , z], i) => { B.tube([[0, 0.105, 0], [x * 0.6, 0.095, z * 0.6], [x, 0.075, z]], 0.011, STEEL, 5); wheelet(B, x, 0.032, z, 0.032, i * 1.3); });
    B.tube([[-0.14, 1.86, 0], [-0.15, 1.9, 0], [0, 1.89, 0], [0.15, 1.9, 0], [0.14, 1.86, 0]], 0.0055, STEEL, 5); B.tube([[0, 1.86, -0.12], [0, 1.9, -0.12], [0, 1.89, 0.12], [0, 1.86, 0.13]], 0.0055, STEEL, 5);
    { const g = new THREE.BoxGeometry(0.115, 0.2, 0.034, 4, 4, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), e = Math.max(Math.abs(x) / 0.0575, Math.abs(y) / 0.1); p.setZ(i, p.getZ(i) * (1.15 - 0.85 * e ** 3)); if (y > 0.09) p.setX(i, x * 0.72); } g.computeVertexNormals(); B.add(g, BAG, 0.14, 1.73, 0); } B.add(new THREE.BoxGeometry(0.07, 0.07, 0.002), WHITE, 0.14, 1.75, 0.0205, 1.05);
    B.add(new THREE.CylinderGeometry(0.012, 0.01, 0.07, 7), BAG, 0.14, 1.575, 0); B.tube([[0.14, 1.54, 0], [0.16, 1.2, 0.04], [0.09, 0.82, 0.07], [0.05, 0.98, 0.04], [0.022, 1.1, 0]], 0.0032, BAG, 4); B.add(new THREE.BoxGeometry(0.11, 0.17, 0.08), WHITE, 0, 1.18, 0.052); B.add(new THREE.BoxGeometry(0.08, 0.045, 0.004), DARK, 0, 1.22, 0.093);
    return B.done(KINDS.drip.low);
  },
  wheel() {
    const B = new Bake(), T = (L, r = 0.011, c = STEEL, k = 1) => B.tube(L, r, c, 6, k);
    for (const e of [-0.262, 0.262]) { T([[e, 0.95, -0.42], [e, 0.93, -0.31], [e, 0.45, -0.24], [e, 0.45, 0.24], [e, 0.2, 0.4], [e * 0.86, 0.1, 0.5]], 0.0125); T([[e, 0.95, -0.44], [e, 0.945, -0.35]], 0.017, DARK); T([[e, 0.69, -0.28], [e, 0.69, 0.16], [e, 0.45, 0.2]], 0.0105); B.add(new THREE.BoxGeometry(0.05, 0.03, 0.3), DARK, e, 0.706, -0.06); T([[e, 0.45, 0.14], [e, 0.15, 0.36]], 0.009, STEEL, 0.9); T([[e, 0.45, -0.1], [e, 0.305, -0.08]], 0.014); wheelet(B, e * 1.03, 0.07, 0.38, 0.07, 0.15, 12); B.add(new THREE.BoxGeometry(0.17, 0.012, 0.14), GREY, e * 0.62, 0.1, 0.52); }
    for (const y of [0.3, 0.62]) T([[-0.26, y, y > 0.5 ? -0.27 : -0.08], [0.26, y, y > 0.5 ? -0.27 : -0.08]], 0.009); B.add(soft(0.5, 0.06, 0.46), HIDE, 0, 0.485, 0.02); B.add(soft(0.5, 0.05, 0.42).rotateX(PI / 2 - 0.09), HIDE, 0, 0.74, -0.27);
    return B.done(KINDS.wheel.low);
  },
  // само большое колесо вращается, когда кресло едет
  rim() { const B = new Bake(); B.add(new THREE.TorusGeometry(0.288, 0.017, 7, 30).rotateY(PI / 2), DARK); B.add(new THREE.TorusGeometry(0.268, 0.006, 4, 26).rotateY(PI / 2), STEEL); B.add(new THREE.TorusGeometry(0.245, 0.0075, 5, 26).rotateY(PI / 2), STEEL, 0.035); B.add(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 9).rotateZ(PI / 2), GREY); for (let i = 0; i < 14; i++) { const t = i * PI / 7, s = i % 2 ? 0.02 : -0.02; B.tube([[s, Math.sin(t) * 0.026, Math.cos(t) * 0.026], [0, Math.sin(t + 0.12) * 0.268, Math.cos(t + 0.12) * 0.268]], 0.0018, STEEL, 3); } return B.done(0); },
  stool() {
    const B = new Bake(); ring(5, 0.24, 0, 0.5).forEach(([x, , z], i) => { B.tube([[0, 0.1, 0], [x, 0.078, z]], 0.014, STEEL, 6); wheelet(B, x, 0.032, z, 0.032, i * 1.7); }); B.add(new THREE.CylinderGeometry(0.032, 0.04, 0.09, 12), GREY, 0, 0.12, 0); B.tube([[0, 0.14, 0], [0, 0.34, 0]], 0.024, STEEL, 9); B.tube([[0, 0.33, 0], [0, 0.5, 0]], 0.014, STEEL, 9, 1.1);
    B.lathe([[0, 0.492], [0.12, 0.494], [0.176, 0.508], [0.185, 0.53], [0.182, 0.56], [0.16, 0.581], [0.08, 0.578], [0, 0.573]], HIDE, 22); B.tube([[0.02, 0.48, 0.02], [0.14, 0.468, 0.1]], 0.006, DARK, 5); return B.done(KINDS.stool.low);
  },
  bin() { const B = new Bake(); B.lathe([[0, 0.003], [0.118, 0.003], [0.124, 0.012], [0.124, 0.03]], DARK, 20).lathe([[0.1225, 0.03], [0.1225, 0.36], [0.126, 0.364], [0.126, 0.378], [0.118, 0.392], [0.085, 0.41], [0.04, 0.418], [0, 0.42]], STEEL, 24); B.add(new THREE.BoxGeometry(0.06, 0.012, 0.05), DARK, 0, 0.022, 0.14); B.add(new THREE.BoxGeometry(0.05, 0.03, 0.02), DARK, 0, 0.372, -0.128); return B.done(KINDS.bin.low); },
  dish() { const B = new Bake(); B.lathe([[0, 0], [0.072, 0], [0.084, 0.006], [0.1, 0.034], [0.111, 0.036], [0.111, 0.039], [0.098, 0.039], [0.081, 0.011], [0.07, 0.0055], [0, 0.005]], STEEL, 20); const g = B.done(KINDS.dish.low); g.scale(1, 1, 0.999); return g; },
  screen() { const B = new Bake(); B.add(slab(0.56, 0.34, 0.014, 0.026), DARK, 0, 0.3, 0.004).add(slab(0.5, 0.28, 0.03, 0.014), GREY, 0, 0.3, -0.016); B.add(new THREE.BoxGeometry(0.045, 0.2, 0.014), WHITE, 0, 0.11, -0.03); B.lathe([[0, 0], [0.1, 0], [0.1, 0.008], [0.094, 0.012], [0, 0.012]], WHITE, 22); return B.done(KINDS.screen.low); },
  vial() { const B = new Bake(); B.lathe([[0, 0], [0.03, 0], [0.034, 0.006], [0.034, 0.118], [0.03, 0.134], [0.015, 0.145], [0.0135, 0.158], [0.016, 0.16], [0.016, 0.172], [0, 0.173]], GLASS, 14); B.lathe([[0.0346, 0.03], [0.0346, 0.1]], WHITE, 14); B.lathe([[0.0168, 0.156], [0.0168, 0.1745], [0, 0.175]], GREY, 10); return B.done(KINDS.vial.low); },
};
// тень: та же форма, но без мелочей
const DIM = {
  drip() { const B = new Bake(); B.tube([[0, 0.1, 0], [0, 1.9, 0]], 0.016, STEEL, 4); ring(5, 0.26, 0).forEach(([x, , z]) => B.tube([[0, 0.1, 0], [x, 0.05, z]], 0.014, STEEL, 3)); B.tube([[-0.15, 1.88, 0], [0.15, 1.88, 0]], 0.008, STEEL, 3); B.add(new THREE.BoxGeometry(0.11, 0.2, 0.04), BAG, 0.14, 1.73, 0); B.add(new THREE.BoxGeometry(0.11, 0.17, 0.08), WHITE, 0, 1.18, 0.05); return B.done(KINDS.drip.low); },
  wheel() { const B = new Bake(); for (const e of [-0.3, 0.3]) { B.add(new THREE.TorusGeometry(0.285, 0.018, 3, 16).rotateY(PI / 2), DARK, e, 0.305, -0.08); B.tube([[e * 0.87, 0.95, -0.44], [e * 0.87, 0.45, -0.24], [e * 0.87, 0.45, 0.24], [e * 0.87, 0.1, 0.48]], 0.015, STEEL, 3); B.tube([[e * 0.87, 0.7, -0.28], [e * 0.87, 0.7, 0.16]], 0.02, DARK, 3); for (let i = 0; i < 4; i++) B.tube([[e, 0.305 + Math.sin(i * PI / 4) * 0.28, -0.08 + Math.cos(i * PI / 4) * 0.28], [e, 0.305 - Math.sin(i * PI / 4) * 0.28, -0.08 - Math.cos(i * PI / 4) * 0.28]], 0.004, STEEL, 3); } B.add(new THREE.BoxGeometry(0.5, 0.05, 0.46), HIDE, 0, 0.485, 0.02); B.add(new THREE.BoxGeometry(0.5, 0.42, 0.04), HIDE, 0, 0.74, -0.27); return B.done(KINDS.wheel.low); },
  stool() { const B = new Bake(); ring(5, 0.24, 0, 0.5).forEach(([x, , z]) => B.tube([[0, 0.1, 0], [x, 0.05, z]], 0.018, STEEL, 3)); B.tube([[0, 0.1, 0], [0, 0.5, 0]], 0.02, STEEL, 4); B.add(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 10), HIDE, 0, 0.535, 0); return B.done(KINDS.stool.low); },
  screen() { const B = new Bake(); B.add(new THREE.BoxGeometry(0.56, 0.34, 0.03), DARK, 0, 0.3, 0); B.add(new THREE.BoxGeometry(0.05, 0.14, 0.02), WHITE, 0, 0.07, -0.02); return B.done(KINDS.screen.low); },
  bin() { const B = new Bake(); B.add(new THREE.CylinderGeometry(0.124, 0.122, 0.4, 10), STEEL, 0, 0.2, 0); return B.done(KINDS.bin.low); },
};
const MAX = { drip: 26, wheel: 8, stool: 14, bin: 34, dish: 26, vial: 26, screen: 16 };

export class Rigs {
  constructor(scene, clean) {
    const box = (this.root = new THREE.Group()), white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; scene.add(box);
    const mat = (ro, metal) => (clean ? cleanMaterial({ map: white, ro, metal, inst: true }) : surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: ro + 0.12, metalness: metal * 0.8, envMapIntensity: 1, color: 0xb0aca0 }), {})), hard = mat(0.26, 0.55), calm = mat(0.34, 0.3);
    const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.userData.mine = true; box.add(o); return o; };
    this.L = {}; for (const k in MAX) { const o = { m: inst(BUILD[k](), k === 'vial' || k === 'stool' ? calm : hard, MAX[k]), n: 0 }; if (DIM[k]) { o.s = inst(DIM[k](), calm, MAX[k]); o.s.castShadow = true; o.s.layers.set(2); } this.L[k] = o; } this.rim = inst(BUILD.rim(), hard, MAX.wheel * 2);
    this.under = inst(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0, map: blob(), transparent: true, opacity: clean ? 0.62 : 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 90); this.under.renderOrder = 1;
  }
  // видно только то, что перед глазами и не за пределом видимости: остальное видеокарта и не трогает
  update(S, cam, far = 26) {
    const L = this.L, W = S?.loose || []; for (const k in L) L[k].n = L[k].c = 0; let nr = 0, nu = 0; const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw);
    for (const o of W) {
      const dx = o.x - cam.x, dz = o.z - cam.z, d = hyp(dx, dz), K = KINDS[o.k], t = L[o.k], ahead = dx * fx + dz * fz; if (d > far || t.n >= MAX[o.k]) continue; const shown = ahead > -1.6; if (!shown && d > 9) continue;
      q.set(...o.q); m4.compose(a.set(o.x, o.y, o.z), q, one); if (shown) { t.m.setMatrixAt(t.n++, m4); if (o.k === 'wheel') for (const e of [-1, 1]) { w4.makeRotationX((o.spin || 0) + e).setPosition(0.31 * e, 0.305 - K.low, -0.08); if (e < 0) w4.multiply(FLIP); this.rim.setMatrixAt(nr++, w4.premultiply(m4)); } }
      if (t.s && d < 15) t.s.setMatrixAt(t.c++, m4);
      if (shown && nu < 90 && d < 18) { const y = o.y - K.low, lie = 1 - 2 * (o.q[0] ** 2 + o.q[2] ** 2) < 0.6; if (o.y < 0.6 && !lie) { const r = K.flat * 2.5; m4.makeScale(r, 1, r).setPosition(o.x, Math.max(0, y) + 0.006, o.z); this.under.setMatrixAt(nu++, m4); } else if (o.y > 0.7 && !lie && (K.m < 1 || o.k === 'screen' && o.rest)) { const r = K.flat * 2.6; m4.makeScale(r, 1, r).setPosition(o.x, o.y - K.low + 0.004, o.z); this.under.setMatrixAt(nu++, m4); } }
    }
    const put = (o, n) => { o.count = n; o.visible = n > 0; if (n) o.instanceMatrix.needsUpdate = true; }; for (const k in L) { put(L[k].m, L[k].n); if (L[k].s) put(L[k].s, L[k].c); } put(this.rim, nr); put(this.under, nu);
  }
  dispose() { this.root.removeFromParent(); this.root.traverse((o) => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose(); } }); }
}
const FLIP = new THREE.Matrix4().makeRotationY(PI);
