// «Девять ампул»: с чего начинается ночь. Девять человек вокруг стального столика, на подносе девять одинаковых ампул.
// Каждый берёт свою, все разом ломают и пьют, и один из девяти становится Подкидышем. Правила в lot.js, здесь всё, что видно и слышно.
import * as THREE from '../vendor/three.min.js';
import { surf, U } from './gfx.js';
import { GardenerView } from './gardener.js';
import { ownKit, palmOf, face, LINES, POSE } from './hands.js';
import { feelers } from './child.js';
import { NOISE } from './beasts.js';
import { FX } from './fx.js';
import { CREW } from './config.js';
import { Spring, cl, mix, ss } from './motion.js';
import { Lot, N } from './lot.js';

const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, TAU = PI * 2, { sin, cos, hypot, exp, max, min, abs, random } = Math, rn = (a, b) => a + random() * (b - a);
// лампа за настойкой: где она, если смотреть из глаз, и насколько сильно просвечивает
const BACK = { uBk: { value: 0 }, uBd2: { value: new V(0, 0, -1) } };
export const TABLE = { x: 62.6, z: 11.2, h: 0.92, r: 0.47 };
const C = TABLE, SEAT = 0.84, SLOT = 0.165, UPY = new V(0, 1, 0), ZA = new V(0, 0, 1), v1 = new V(), v2 = new V(), v3 = new V(), q1 = new Q(), q2 = new Q(), e1 = new THREE.Euler();
const out = (a) => new V(sin(a), 0, cos(a)), at = (r, a, y) => new V(C.x + sin(a) * r, C.h + y, C.z + cos(a) * r);
// пальцы вокруг стекла и пальцы, с которыми что-то не так
const HOLD = [[0.523, 0.685, 0.075], [0.313, 1.183, 0.199], [0.62, 1.12, 0.4], [0.85, 1.12, 0.5], [0.172, 0.769, 0.421]], REST = [[0.2, 0.3, 0.16], [0.24, 0.32, 0.18], [0.27, 0.34, 0.2], [0.32, 0.38, 0.22], [0.05, 0.12, 0.14]], WRONG = [[-0.95, -0.3, 1.5], [0.4, -1.1, 0.5], [-1.2, 0.5, -0.4], [-0.6, -1.0, 1.2], [-0.9, -0.6, -0.4]];

// ---- ампула: стекло с перехватом, настойка внутри, бумажка с номером, золотое кольцо на изломе
const PR = [[0, 0], [0.0122, 0], [0.0135, 0.002], [0.0135, 0.046], [0.0115, 0.052], [0.0056, 0.058], [0.0047, 0.0655]], TIP = [[0.0047, 0.0655], [0.0062, 0.07], [0.0058, 0.088], [0.0022, 0.0925], [0, 0.093]], lathe = (P, n) => new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(...p)), n);
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
let KIT; function vialKit() {
  if (KIT) return KIT; const liq = PR.slice(0, 4).map(([x, y]) => [x * 0.9, y * 0.96 + 0.0008]); liq.push([0, 0.0445]);
  const paper = canvas(1024, 96, (x, w, h) => { for (let n = 0; n < 9; n++) { const o = n * w / 9, k = w / 9; x.save(); x.beginPath(); x.rect(o, 0, k, h); x.clip(); x.fillStyle = '#d9cfb4'; x.fillRect(o, 0, k, h); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(90,60,30,${random() * 0.13})`; x.fillRect(o + random() * k, random() * h, random() * 8, 1.4); } x.fillStyle = '#8e1c16'; x.fillRect(o, 0, k, 13); x.fillStyle = '#1d1a16'; x.font = '700 50px Onest,sans-serif'; x.textAlign = 'center'; x.fillText('№' + (n + 1), o + k / 2, 72); x.restore(); } });
  const glass = new THREE.MeshStandardMaterial({ color: 0x4a585c, roughness: 0.06, transparent: true, blending: THREE.AdditiveBlending, envMapIntensity: 2.6, depthWrite: false }), label = surf(new THREE.MeshStandardMaterial({ map: paper, roughness: 0.9, envMapIntensity: 0.4, side: THREE.DoubleSide }));
  return (KIT = { body: lathe(PR, 28), tip: lathe(TIP, 20), liq: lathe(liq, 24), ring: new THREE.TorusGeometry(0.0053, 0.0009, 6, 18).rotateX(PI / 2), glass, label, gold: surf(new THREE.MeshStandardMaterial({ color: 0xb0892c, metalness: 0.7, roughness: 0.3 })), tag: Array.from({ length: 9 }, (_, n) => { const g = new THREE.CylinderGeometry(0.0139, 0.0139, 0.017, 20, 1, true, -1.05, 2.1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (n + u.getX(i)) / 9); return g; }) });
}
class Vial {
  constructor(scene, n) {
    const K = vialKit(); this.n = n; this.g = new THREE.Group(); this.top = new THREE.Group(); const put = (g, geo, m, y = 0, o = 0) => { const q = new THREE.Mesh(geo, m); q.position.y = y; q.renderOrder = o; q.frustumCulled = false; g.add(q); return q; };
    this.mat = surf(new THREE.MeshStandardMaterial({ color: 0x3d0a05, roughness: 0.1, emissive: 0x4a0b04, emissiveIntensity: 0.35, envMapIntensity: 1.2 }), { uniforms: BACK, fhead: 'uniform float uBk; uniform vec3 uBd2;\n', emit: '{ float q=1.-dot(-normalize(vViewPosition),uBd2), ed=pow(max(dot(normalize(vViewPosition),normal),0.),.7); totalEmissiveRadiance+=uBk*ed*(vec3(3.4,.95,.16)*exp(-q*1500.)+vec3(1.05,.05,.012)*exp(-q*260.)+vec3(.16,.008,.004)); }' }); this.liq = put(this.g, K.liq, this.mat); this.liq.castShadow = true; put(this.g, K.body, K.glass, 0, 6); put(this.g, K.tag[n], K.label, 0.021); put(this.top, K.tip, K.glass, 0, 6); put(this.top, K.ring, K.gold, 0.066);
    scene.add(this.g, this.top); this.p = this.g.position; this.q = this.g.quaternion; this.whole = true; this.hand = null; this.fly = null; this.tf = null; this.gp = new V(); this.gy = 0.034; this.rq = new Q(); this.r0 = new Q(); this.r1 = new Q(); this.rt = 1; this.level = 1;
  }
  reset() { this.whole = true; this.hand = this.fly = this.tf = null; this.level = 1; this.liq.visible = this.g.visible = this.top.visible = true; this.liq.scale.set(1, 1, 1); this.pour = false; this.q.identity(); this.free = false; }
  // взять в руку: дальше ампула едет вместе с кистью
  held(h) { this.hand = h; h.vial = this; this.fly = null; this.gp.copy(h.pinch(HOLD)); v1.copy(this.gp).applyQuaternion(h.q).add(h.p).sub(this.p); this.gy = cl(v1.dot(v2.set(0, 1, 0).applyQuaternion(this.q)), 0.012, 0.05); this.rq.copy(h.q).invert().multiply(this.q); this.rt = 1; }
  // перекатить в пальцах: к концу хода руки ампула стоит в мире как q, держат её на высоте y
  roll(q, y, d) { this.r0.copy(this.rq); this.r1.copy(this.hand.q1).invert().multiply(q); this.y0 = this.gy; this.y1 = y; this.rt = 0; this.rd = d; }
  drop() { if (this.hand) this.hand.vial = null; this.hand = null; }
  toss(vx, vy, vz) { this.drop(); this.fly = { v: new V(vx, vy, vz), w: new V(rn(-14, 14), rn(-6, 6), rn(-14, 14)), n: 0 }; }
  snap(d) { this.whole = false; this.tf = { v: new V(d.x + rn(-0.2, 0.2), 0.9 + random() * 0.5, d.z + rn(-0.2, 0.2)), w: new V(rn(-20, 20), 0, rn(-20, 20)), n: 0 }; }
  ball(g, f, dt, hit) {   // стекло падает: на столе и на полу подпрыгивает и ложится набок
    f.v.y -= 9.8 * dt; g.position.addScaledVector(f.v, dt); const l = f.w.length(); if (l > 0.01) g.quaternion.premultiply(q1.setFromAxisAngle(v1.copy(f.w).divideScalar(l), l * dt)); const on = hypot(g.position.x - C.x, g.position.z - C.z) < C.r && g.position.y > C.h - 0.12, fl = (on ? C.h : 0) + 0.014;
    if (g.position.y < fl && f.v.y < 0) { g.position.y = fl; if (f.v.y < -0.35) hit(g.position, min(1, -f.v.y / 3)); f.v.y *= -0.32; f.v.x *= 0.7; f.v.z *= 0.7; f.w.multiplyScalar(0.5); if (++f.n > 6) { f.v.set(0, 0, 0); f.w.set(0, 0, 0); } }
  }
  tick(dt, hit) {
    if (this.hand) { const h = this.hand; if (this.rt < 1) { this.rt = min(1, this.rt + dt / this.rd); const e = ss(0, 1, this.rt); this.rq.slerpQuaternions(this.r0, this.r1, e); this.gy = mix(this.y0, this.y1, e); } this.q.copy(h.q).multiply(this.rq); this.p.copy(this.gp).applyQuaternion(h.q).add(h.o.root.position).sub(v1.set(0, this.gy, 0).applyQuaternion(this.q)); } else if (this.fly) this.ball(this.g, this.fly, dt, hit);
    if (this.whole) { this.top.position.copy(this.p); this.top.quaternion.copy(this.q); } else if (this.tf) this.ball(this.top, this.tf, dt, hit); this.liq.visible = this.level > 0.02; this.liq.scale.y = max(0.02, this.level); this.liq.position.y = this.pour ? 0.0445 * (1 - this.level) : 0;
  }
}

// ---- перчатка с рукавом: идёт к точке по плавной дуге, пальцы меняют позу на ходу
class Hand {
  constructor(scene, man, i, kit, mat) {
    this.man = man; this.i = i; this.s = i ? 1 : -1; this.o = palmOf(kit, i, mat); this.o.mesh.castShadow = true; scene.add(this.o.mesh); this.mat = mat; this.p = new V(); this.q = new Q(); this.c = REST.map((r) => r.slice()); this.p0 = new V(); this.q0 = new Q(); this.c0 = REST.map((r) => r.slice()); this.p1 = new V(); this.q1 = new Q(); this.c1 = REST; this.t = 1; this.d = 1; this.up = 0; this.w = 1; this.shake = 0; this.ph = random() * 9; this.vial = null; this.jerk = new V(); this.jv = new V(); this.seen = true; this.grip = {};
  }
  // где в этой позе сходятся большой и указательный: туда ложится стекло
  pinch(c) {
    if (this.grip.c === c) return this.grip.p; const was = this.c; this.c = c; this.curl(); this.o.root.position.set(0, 0, 0); this.o.root.quaternion.identity(); this.o.root.updateMatrixWorld(true); const tip = (f, k = 0.75) => new V(0, -LINES[f].l[2] * k, 0).applyMatrix4(this.o.bones[3 + f * 3].matrixWorld); const p = tip(4).multiplyScalar(0.5).addScaledVector(tip(0), 0.3).addScaledVector(tip(1), 0.2); this.c = was; this.grip = { c, p }; return p;
  }
  curl() { for (let f = 0; f < 5; f++) for (let n = 0; n < 3; n++) { const B = this.o.bones[1 + f * 3 + n], z = this.s * (this.c[f][n] + this.tw(f, n)); if (!n) B.quaternion.copy(B.userData.q).multiply(q2.setFromAxisAngle(ZA, z)); else B.quaternion.setFromAxisAngle(ZA, z); } }
  tw(f, n) { const t = this.time || 0; return 0.02 * sin(t * 1.3 + f * 1.7 + n + this.ph) + this.shake * 0.16 * sin(t * (31 + f * 3) + f * 2.1 + n); }
  // p - куда прийти запястьем или, если есть grip, куда прийти щепотью
  go(p, fing, back, pose, d = 0.45, o = {}) { this.p0.copy(this.p); this.q0.copy(this.q); this.c0 = this.c.map((r) => r.slice()); face(this.q1, fing, back, this.s); this.p1.copy(p); if (o.grip) this.p1.sub(v1.copy(this.pinch(pose)).applyQuaternion(this.q1)); this.c1 = pose; this.t = 0; this.d = d; this.up = o.up || 0; this.w1 = o.w ?? 1; this.w0 = this.w; this.late = o.late || 0; return d; }
  set(p, fing, back, pose, o) { this.go(p, fing, back, pose, 1, o); this.t = 1; this.p.copy(this.p1); this.q.copy(this.q1); this.c = pose.map((r) => r.slice()); this.w = this.w1; }
  tick(dt, t) {
    this.time = t; if (this.t < 1) { this.t = min(1, this.t + dt / this.d); const e = this.t, k = e * e * e * (10 - 15 * e + 6 * e * e), f = this.late ? ss(this.late, 1, e) : ss(0.1, 0.95, e); this.p.lerpVectors(this.p0, this.p1, k); this.p.y += this.up * sin(PI * k); this.q.slerpQuaternions(this.q0, this.q1, ss(0, 0.9, e)); this.c = this.c1.map((r, a) => r.map((z, b) => mix(this.c0[a][b], z, f))); this.w = mix(this.w0, this.w1, k); }
    this.jv.addScaledVector(this.jerk, -dt * 160).multiplyScalar(exp(-dt * 9)); this.jerk.addScaledVector(this.jv, dt); const s = this.shake, a = 0.0011 + 0.006 * s; this.o.root.position.copy(this.p).add(this.jerk).add(v1.set(sin(t * 1.1 + this.ph) * a + sin(t * 37 + this.ph) * 0.003 * s, sin(t * 0.8 + this.ph * 2) * a + sin(t * 43) * 0.003 * s, cos(t * 0.9 + this.ph) * a)); this.o.root.quaternion.copy(this.q); this.curl(); this.o.mesh.visible = this.seen && this.w > 0.02; this.o.mesh.updateMatrixWorld(true);
  }
}

export class Draw {
  // say(text, kind) - строка на экране, end({ role, who }) - чем кончилось, clock(секунды или null)
  constructor(gfx, o) { this.gfx = gfx; Object.assign(this, { say: () => {}, lids: () => {}, end: () => {}, clock: () => {}, snd: null, P: null }, o); this.on = false; this.t = 0; this.jobs = []; this.eye = new V(); this.look = new V(); this.aim = new V(); this.cam = { yaw: PI, pitch: -0.8, tilt: 0, fov: 52 }; this.sp = [new Spring(1.5, 1), new Spring(1.5, 1), new Spring(1.5, 1)]; this.lift = new Spring(1.1, 0.9); this.kick = 0; }
  async build(tex, kid, mats, nap = async () => {}) {
    const g = this.gfx, S = this.root = new THREE.Group(); g.scene.add(S); this.kid = kid; const kit = this.kit = await ownKit('winter', g.q); await nap();
    // чернота, которая ползёт по перчатке от запястья, и то, что ходит под ней
    this.rot = { value: 0 }; this.rotM = kit.rotten({ uniforms: { uRot: this.rot, uTime: U.uTime }, vhead: 'uniform float uRot,uTime;\n', fhead: 'uniform float uRot;\n' + NOISE, vert: '{ float al=-position.y*5.2, on=smoothstep(0.,.25,uRot*1.5-al); float w=sin(position.y*95.+uTime*11.)*sin(position.z*120.-uTime*7.)+.6*sin(position.y*52.-uTime*17.+position.z*60.); transformed+=normal*max(0.,w)*.0062*on*smoothstep(.12,.6,uRot); }',
      emit: '{ float al=-vBP.y*5.2, n1=sn(vBP*70.)*.6+sn(vBP*190.)*.4, rg=1.-abs(sn(vBP*vec3(110.,46.,110.))-.5)*2., f=uRot*1.75-al-n1*.34, st=smoothstep(0.,.16,f), vn=smoothstep(.80,.97,rg)*smoothstep(-.55,.05,f)*step(.01,uRot); float k=max(st*.93,vn*.95); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.018,.0025,.004),vec3(.006,.003,.005),n1),k); roughnessFactor=mix(roughnessFactor,.16+n1*.22,k); totalEmissiveRadiance+=vec3(.10,.006,.004)*smoothstep(.10,.0,abs(f-.03))*step(.01,uRot)*.35; }' });
    this.table(S, mats); this.lampOn(S);
    this.men = []; for (let i = 0; i < N; i++) {
      const a = i * TAU / N, c = CREW[i], v = new GardenerView(g.scene, { ...c, coat: new THREE.Color(0x4a3f3a).lerp(new THREE.Color(c.coat), 0.34).getHex() }, tex, false, 'winter'); const m = { i, a, v, name: c.name, home: out(a).multiplyScalar(SEAT).add(v1.set(C.x, 0, C.z)).clone(), g: { id: i, state: 'free', vx: 0, vy: 0, vz: 0, ground: true, roll: 0, sneak: false, acting: 0, landT: 0, fear: 0, y: 0, py: 0 }, lean: 0.3, run: null, nod: 0, turn: 0, h: [] };
      m.right = i !== 8 && i !== 4; const main = m.right ? 1 : 0; m.h[main] = new Hand(S, m, main, kit, i ? kit.hand : this.rotM); if (!i) m.h[1 - main] = new Hand(S, m, 1 - main, kit, this.rotM); m.hand = m.h[main]; m.off = m.h[1 - main]; this.men.push(m); await nap();
    }
    this.men[0].v.mine(true, kit); this.vials = Array.from({ length: N }, (_, n) => new Vial(S, n));
    const uni = { uHeat: { value: 0.4 }, uPulse: { value: 0 }, uGone: { value: 0 } }; this.fl = feelers(S, 8, 40, 11, uni); this.fl.mesh.visible = false; this.grow = 0;
    this.beast = { id: 100, x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, vx: 0, vz: 0, yaw: 0, pyaw: 0, sleep: 0, stun: 0, wind: 0, lunge: 0, eat: 0, sense: 0, act: 0, chasing: true, reach: 0 }; this.hide();
  }
  table(S, M) {
    const add = (geo, m, x, y, z, u = 1) => { if (u !== 1) { const t = geo.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * u, t.getY(i) * u); } if (!geo.attributes.color) geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3).map((_, i) => (i % 3 ? 0 : this.tone)), 3)); const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; S.add(q); return q; };
    this.tone = 0.36; add(new THREE.CylinderGeometry(C.r, C.r, 0.02, 64), M.steel, C.x, C.h - 0.01, C.z, 3); this.tone = 0.9; add(new THREE.TorusGeometry(C.r, 0.012, 8, 80).rotateX(PI / 2), M.steel, C.x, C.h + 0.004, C.z); this.tone = 0.7; add(new THREE.CylinderGeometry(0.03, 0.035, C.h, 16), M.steel, C.x, C.h / 2, C.z); add(new THREE.CylinderGeometry(0.24, 0.27, 0.03, 32), M.iron, C.x, 0.015, C.z, 2);
    this.tray = new THREE.Group(); this.tray.position.set(C.x, C.h, C.z); S.add(this.tray); this.tone = 0.5; const T = [add(new THREE.CylinderGeometry(0.235, 0.225, 0.008, 60), M.steel, 0, 0.007, 0, 1.4), add(new THREE.TorusGeometry(0.235, 0.0055, 8, 80).rotateX(PI / 2), M.steel, 0, 0.012, 0)]; for (const o of T) this.tray.add(o); this.ty = 0.0115;
  }
  // лампа на длинном шнуре: качается, как настоящий маятник, и светит туда, куда смотрит
  lampOn(S) {
    const L = this.lamp = { g: new THREE.Group(), x: 0, z: 0, vx: 0, vz: 0, lum: 0, to: 0, top: new V(C.x - 0.14, 3.9, C.z - 0.46), len: 1.52, buzz: 0, dead: false }, tin = surf(new THREE.MeshStandardMaterial({ color: 0x27332f, metalness: 0.3, roughness: 0.45, side: THREE.DoubleSide, envMapIntensity: 0.9 }));
    const dome = new THREE.Mesh(lathe([[0.03, 0.11], [0.05, 0.1], [0.07, 0.07], [0.15, 0.035], [0.215, -0.02], [0.222, -0.022]], 40), tin), cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L.len, 6).translate(0, L.len / 2 + 0.1, 0), tin); L.in = new THREE.Mesh(lathe([[0.02, 0.095], [0.05, 0.088], [0.068, 0.062], [0.147, 0.03], [0.21, -0.02]], 40), new THREE.MeshBasicMaterial({ side: THREE.BackSide })); L.bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 14).translate(0, 0.018, 0), new THREE.MeshBasicMaterial()); L.g.add(dome, cord, L.in, L.bulb); for (const o of L.g.children) o.frustumCulled = false; S.add(L.g);
  }
  hide() { this.on = false; this.root.visible = false; for (const m of this.men) { m.v.root.visible = false; for (const h of m.h) if (h) h.o.mesh.visible = false; } this.fl.mesh.visible = false; this.kid?.show(false); }
  // ---- начать. fate - заранее заданный исход, только для показа
  start(fate = null) {
    this.lot = new Lot(random, fate); Object.assign(this, { on: true, t: 0, jobs: [], grow: 0, over: false, track: false, kick: 0, shut: 0, lid: 0, dim: 1, fear: 0, hurt: 0, red: 0, mode: 'man', beat: 0, bt: 0, hush: 1, host: null, waiting: false, mouth: null, face: false, fT: 0, hurry: false, from: null, go: false, phase: '', spin: 0, lift1: 0 }); this.root.visible = true; this.rot.value = 0; this.fl.mesh.visible = false; this.kid.fp(false); this.kid.show(false);
    for (const m of this.men) { const h = m.home; Object.assign(m.g, { x: h.x, z: h.z, px: h.x, pz: h.z, vx: 0, vz: 0, yaw: m.a + PI, pyaw: m.a + PI, fit: 0, fear: 0 }); Object.assign(m, { run: null, nod: 0.35, turn: 0, lean: 0.34, fit: 0, gone: 0, away: false, gone2: false, got: false }); m.v.fresh = true; m.v.gone.value = 0; m.v.root.visible = true; for (const h of m.h) if (h) { h.shake = 0; h.vial = null; h.seen = true; h.jerk.set(0, 0, 0); h.o.mesh.material = m.i ? this.kit.hand : this.rotM; this.idle(m, h, 0); } m.v.b[m.right ? 'handR' : 'handL'].scale.setScalar(0.001); if (!m.i) m.v.b.handL.scale.setScalar(0.001); }
    for (const v of this.vials) v.reset(); Object.assign(this.lamp, { x: 0.05, z: 0.02, vx: 0, vz: 0, lum: 0, to: 0, dead: false, buzz: 0 }); this.gaze(at(0, 0, 0.02), 9); this.first = true; this.run(this.show()); this.tick(1 / 60, 0);
  }
  // для сборки материалов заранее: показать сразу всё, что появится потом
  show1(v) { this.fl.mesh.visible = v; if (v) { this.rot.value = 0.5; this.kid.show(true); this.kid.fp(true); } else { this.rot.value = 0; this.kid.fp(false); this.kid.show(false); } this.keep = v; }
  // до начала: столик в полутьме, люди ждут
  idleView() { this.jobs = []; this.lamp.lum = this.lamp.to = 0.5; this.t = 3; this.waiting = true; }
  run(gen) { const j = { gen, wait: 0 }; this.jobs.push(j); return j; }
  step(dt) { for (const j of [...this.jobs]) { if (j.dead) continue; if (typeof j.wait === 'number') { j.wait -= dt; if (j.wait > 0) continue; } else if (!j.wait()) continue; const r = j.gen.next(); if (r.done) j.dead = true; else j.wait = r.value; } this.jobs = this.jobs.filter((j) => !j.dead); }
  play(k, p, o) { this.snd?.play(k, p ? { x: p.x, y: p.y, z: p.z, wet: 0.5, ...o } : { wet: 0.3, ...o }); }
  gaze(p, k = 3) { this.aim.copy(p); this.gk = k; }
  // куда рука ложится, когда ждёт: на край стола, пальцами к середине
  idle(m, h, d = 0.5) { const a = m.a + h.s * (m.i ? 0.17 : 0.36), o = out(a), p = at(m.i ? 0.44 : 0.42, a, 0.05), f = out(m.a).multiplyScalar(-1).add(v2.set(0, -0.2, 0)).addScaledVector(v3.set(cos(m.a), 0, -sin(m.a)), h.i ? -0.12 : 0.12), b = new V(o.x * 0.12, 1, o.z * 0.12); d ? h.go(p, f, b, REST, d, { up: 0.02 }) : h.set(p, f, b, REST, {}); }
  toVial(m, down = -0.38, y = 0) { const o = out(m.a), k = m.hand.s, f = new V(-o.x, down, -o.z), b = new V(o.z * k, 0.42, -o.x * k); if (y) for (const q of [f, b]) q.applyAxisAngle(UPY, y * k); return { f, b }; }
  slot(n) { const a = n * TAU / N + this.spin; return at(SLOT, a, this.ty); }

  *show() {
    const S = this, me = S.men[0], L = S.lamp; yield 0.7;
    // щёлкнул выключатель, лампа разгорается
    S.play('click', L.top, { v: 1.2, rate: 0.8 }); L.to = 1; L.buzz = 1; S.say(S.lead || '', 'lead');
    // поднос раскручен, как рулетка: каждая ампула отсчитывает щелчок
    { let a = 0, last = 0; S.spin = 0; S.play('steel', at(0, 0, 0), { v: 0.12, rate: 2.2 }); const turn = 4 * TAU / N * 9; const T = 3.7; let t = 0; S.spinner = (dt) => { t = min(T, t + dt); const e = 1 - (1 - t / T) ** 2.6; a = -turn * (1 - e); S.spin = a; const n = Math.floor(a / (TAU / N)); if (n !== last) { last = n; S.play('chink', at(0.2, rn(0, 6), 0), { v: 0.1 + 0.16 * (1 - e), rate: 1.5 + 0.4 * (1 - e) }); } }; yield T; S.spinner = null; S.spin = 0; }
    // разбирают. Чем дольше думаешь, тем меньше выбора: последняя достаётся тебе
    S.say('Возьми ампулу', 'act'); S.phase = 'pick'; const men = [1, 2, 3, 4, 5, 6, 7, 8].sort(() => random() - 0.5); let when = 1.1; const T0 = S.t; for (const i of men) { S.run(S.grab(S.men[i], when)); when += rn(0.55, 0.95); } const total = when + 0.4; S.left = () => max(0, total - (S.t - T0));
    yield () => { const r = S.left(); S.clock(S.lot.own[0] < 0 ? r : null); const L = S.lot.slot.filter((q) => q >= 0); if (S.lot.own[0] < 0 && (r <= 0 || L.length === 1)) S.pick(S.lot.slot.findIndex((q) => q >= 0)); if (S.lot.own[0] >= 0) S.hurry = true; return S.men.every((m) => m.got); };
    S.phase = ''; S.clock(null); yield 0.25;
    // все разом подняли к свету
    S.say('Ломаете все разом. Коснись', 'act'); for (const m of S.men) S.raise(m); S.gaze(at(0.1, 0, 0.2), 3); yield 0.7; S.phase = 'snap'; S.go = false; { const t = S.t; yield () => S.go || S.t - t > 4.5; } S.phase = ''; S.say('');
    S.run(S.crack(me)); yield 0.34; for (const m of S.men) if (m.i) S.run(S.flick(m, rn(0, 0.5))); yield 0.95;
    S.say('Пей', 'act'); S.phase = 'drink'; S.go = false; { const t = S.t; yield () => S.go || S.t - t > 4; } S.phase = ''; S.say('');
    for (const m of S.men) if (m.i) S.run(S.sip(m, rn(0, 0.4))); yield* S.drink(me); yield* S.hushed(); const w = S.lot.who(); S.host = S.men[w]; if (w) yield* S.other(S.host); else yield* S.mine(me);
  }
  // бот берёт свою: кто-то сразу, кто-то зависает над одной и берёт другую
  *grab(m, when) {
    const t0 = this.t; yield () => this.t - t0 > when || (this.hurry && this.t - t0 > when * 0.45); let s = this.lot.choose(m.i); const { f, b } = this.toVial(m), h = m.hand; if (random() < 0.35 && this.lot.left.length > 3 && !this.hurry) { const near = [s, (s + 1) % N, (s + 8) % N].filter((q) => this.lot.slot[q] >= 0 && q !== s)[0]; if (near !== undefined) { h.go(this.slot(near).add(v1.set(0, 0.13, 0)), f, b, HOLD, 0.45, { grip: true }); yield rn(0.5, 0.8); s = this.lot.choose(m.i); } }
    if (!this.lot.take(m.i, s)) return; yield* this.fetch(m, s);
  }
  *fetch(m, s) {
    const h = m.hand, x = this.vials[this.lot.own[m.i]], p = this.slot(s).add(v1.set(0, 0.034, 0)).clone(), { f, b } = this.toVial(m), mine = !m.i, d = mine ? 0.5 : rn(0.42, 0.6); 
    h.go(p, f, b, HOLD, d, { grip: true, up: 0.05, late: 0.72 }); this.play('cloth', p, { v: mine ? 0.3 : 0.5, rate: 1.3 }); yield d; x.held(h); this.play('chink', p, { v: mine ? 0.35 : 0.4, rate: 1.25 }); const c = at(mine ? 0.27 : 0.31, m.a, mine ? 0.17 : 0.13); h.go(c, f, b, HOLD, mine ? 0.55 : 0.5, { grip: true }); yield 0.5; m.got = true;
  }
  pick(s) { if (this.lot.own[0] >= 0 || !this.lot.take(0, s)) return false; this.say(''); this.clock(null); this.run(this.fetch(this.men[0], s)); return true; }
  raise(m) {
    const o = out(m.a), mine = !m.i, d = rn(0.55, 0.75), h = m.hand, { f, b } = mine ? { f: new V(-0.8, 0.12, -0.6), b: new V(0.6, 0.1, -0.8) } : this.toVial(m, -0.05, 0.35); h.go(mine ? at(0.235, 0.12, 0.31) : at(0.33, m.a, 0.25 + 0.02 * sin(m.i * 5)), f, b, HOLD, d, { grip: true }); this.play('cloth', at(0.4, m.a, 0.1), { v: 0.4, rate: 1.1 }); m.nod = 0.12;
    h.vial.roll(q1.setFromUnitVectors(UPY, v1.set(mine ? -0.1 : o.x * -0.12, 1, mine ? 0.16 : o.z * -0.12).normalize()).clone(), mine ? 0.02 : 0.026, d);
  }
  // своя: левая рука берётся за шейку и ломает
  *crack(m) {
    const x = m.hand.vial, l = m.off, n = new V(0, 0.081, 0).applyQuaternion(x.q).add(x.p), f = new V(0.82, 0.1, -0.56), b = new V(-0.56, 0.2, -0.8); l.go(n, f, b, HOLD, 0.3, { grip: true, late: 0.7 }); yield 0.3; l.go(n.clone().add(v1.set(-0.035, 0.02, 0.01)), new V(0.66, 0.48, -0.56), new V(-0.7, 0.45, -0.55), HOLD, 0.13, { grip: true }); m.hand.jv.x += 0.5; yield 0.05; x.snap(v1.set(-0.55, 0, 0.12)); this.play('tick', null, { v: 0.9, rate: 0.9 }); this.play('shard', null, { v: 0.35, rate: 1.5 }); if (this.P) FX.glass(this.P, n.x, n.y, n.z, 5); this.kick = 0.25; yield 0.3; this.idle(m, l, 0.6);
  }
  *flick(m, d) { yield d; const x = m.hand.vial; if (!x) return; const o = out(m.a + rn(-1, 1)); x.snap(v1.set(o.x * -0.3, 0, o.z * -0.3)); m.hand.jv.y += 0.5; this.play('tick', x.p, { v: 0.8, rate: rn(0.85, 1.15) }); this.play('shard', x.p, { v: 0.3, rate: rn(1.3, 1.7) }); }
  // поднести ко рту: горлышко к губам, донце к свету
  *sip(m, d) { yield d; const o = out(m.a), h = m.hand; m.nod = -0.75; h.go(at(0.5, m.a, 0.56), new V(o.x * 0.35 - o.z * 0.6 * h.s, 0.25, o.z * 0.35 + o.x * 0.6 * h.s), new V(-o.x, 0.5, -o.z), HOLD, 0.6, { up: 0.04 }); yield 0.7; if (h.vial) h.vial.level = 0; yield rn(0.5, 0.8); m.nod = 0.3; yield* this.put(m); }
  *put(m) { const h = m.hand, x = h.vial; if (!x) return; const p = at(0.175, m.a, this.ty + 0.026), { f, b } = this.toVial(m); h.go(p, f, b, HOLD, 0.5, { grip: true }); yield 0.5; x.drop(); x.p.set(p.x, C.h + this.ty, p.z); x.q.identity(); this.play('chink', x.p, { v: 0.5, rate: 0.9 }); this.idle(m, h, 0.55); }
  *drink(m) {
    const h = m.hand, x = h.vial, S = this; S.play('cloth', null, { v: 0.3 }); S.lift1 = 1; S.gaze(v1.copy(S.lamp.g.position).add(v2.set(0, 0.02, 0)).clone(), 3.2); S.sipT = 0;
    // ампула висит перед глазами: донцем вверх, горлышком ко рту
    S.mouth = { k: 0, tip: 0 }; let t = 0; yield () => { t += S.dt; S.mouth.k = ss(0, 0.75, t); S.mouth.tip = ss(0.45, 1.05, t); return t > 1.05; }; S.play('ain', null, { v: 0.35 }); t = 0; let g = 0; yield () => { t += S.dt; if (x) { x.pour = true; x.level = 1 - ss(0.05, 0.95, t); } if (t > 0.3 + g * 0.42 && g < 2) { g++; S.play('drip', null, { v: 0.55, rate: 0.62 }); S.play('cloth', null, { v: 0.12, rate: 0.6 }); } S.lid = ss(0.7, 1.2, t); return t > 1.3; };
    // веки закрылись. Когда откроются, ампулы уже на столе
    yield 0.2; S.mouth = null; S.lift1 = 0; h.p.copy(at(0.3, 0, 0.2)); const q = at(0.175, 0, 0); x.drop(); x.level = 0; x.p.copy(q).setY(C.h + S.ty); x.q.identity(); x.free = true; S.idle(m, h, 0); S.idle(m, m.off, 0); S.gaze(at(0.02, 0, 0.02), 30); S.play('chink', q, { v: 0.45, rate: 0.9 }); yield 0.45; let o = 0; S.gk = 3; yield () => { o += S.dt; S.lid = 1 - ss(0, 0.6, o); return o > 0.6; };
  }
  // самое страшное место: ничего не происходит
  *hushed() {
    const S = this, me = S.men[0]; S.beat = 1; S.hush = 0.25; yield 0.7; const near = random() < 0.5 ? 1 : 8, far = 3 + ((random() * 4) | 0); S.gaze(at(0.5, S.men[near].a, 0.06), 2.2); for (const m of S.men) if (m.i) m.turn = rn(-0.5, 0.5); yield 1.15;
    // кто-то дёрнулся и закашлялся. Не он
    { const m = S.men[far]; m.hand.jv.set(rn(-1, 1), 1.4, rn(-1, 1)); m.hand.shake = 0.8; S.play('grunt', at(0.8, m.a, 0.6), { v: 1.3, rate: 1.15 }); S.gaze(at(0.45, m.a, 0.14), 6); for (const o of S.men) if (o !== m) { o.turn = sin(m.a - o.a) * 0.7; if (o.i) o.hand.jv.y += 0.35; } yield 0.55; m.hand.shake = 0.15; S.play('exh', at(0.8, m.a, 0.6), { v: 1 }); yield 0.55; m.hand.shake = 0; }
    // свои пальцы шевельнулись сами. Так бывает при любом исходе
    S.gaze(at(0.24, 0.34, 0.02), 4); yield 0.45; me.hand.shake = 0.75; S.beat = 1.9; S.play('ain', null, { v: 0.4, rate: 1.2 }); yield 0.4; me.hand.shake = 0; yield 0.45; S.lamp.to = 0.45; S.play('tick', S.lamp.top, { v: 0.6, rate: 0.6 }); yield 0.16; S.lamp.to = 1; S.beat = 0; yield 0.95;
  }
  // ---- исход первый: это ты
  *mine(m) {
    const S = this, h = m.hand, l = m.off, tr = (to, d) => { const a = S.rot.value; let t = 0; return () => { t += S.dt; S.rot.value = mix(a, to, ss(0, d, t)); return t >= d; }; };
    S.play('heart', null, { v: 1.4, rate: 0.7 }); S.play('tear', null, { v: 0.35, rate: 0.5 }); S.run((function* () { yield tr(0.42, 1.5); })()); h.shake = 0.35; S.fear = 0.5; yield 0.55;
    // поднёс к глазам: перчатка чернеет, под ней что-то ходит
    h.go(at(0.2, 0.16, 0.25), new V(-0.35, 0.78, -0.5), new V(0.25, 0.35, 0.9), REST, 0.8); S.gaze(at(0.12, 0.1, 0.31), 4); S.play('aout', null, { v: 0.5, rate: 0.9 }); for (const o of S.men) if (o.i) o.turn = sin(-o.a) * 0.9; yield 0.85; S.run((function* () { yield tr(0.95, 1.5); })()); S.play('crunch', null, { v: 0.4, rate: 1.4 });
    for (const o of S.men) if (o.i) S.run(S.shy(o, rn(0.1, 0.9)));
    // пальцы ломает по одному
    { const c = REST.map((r) => r.slice()), order = [3, 1, 4, 2, 0]; for (const f of order) { c[f] = WRONG[f]; h.go(h.p1.clone(), new V(-0.35 + rn(-0.15, 0.15), 0.78, -0.5), new V(0.25, 0.35, 0.9), c.map((r) => r.slice()), 0.09); S.play('crunch', null, { v: 0.75, rate: rn(0.95, 1.35) }); S.kick = 0.5; h.jv.set(rn(-1, 1), rn(-1, 1), rn(-1, 1)).multiplyScalar(0.7); S.hurt = 0.5; yield rn(0.17, 0.27); } }
    h.shake = 1; l.shake = 0.8; S.play('grunt', null, { v: 1, rate: 0.7 }); S.play('cry', null, { v: 0.4, rate: 0.6 }); yield 0.3;
    // рвутся из рукава и из-за спины
    S.burst(m, h); S.kick = 1; S.hurt = 1; S.scatter(1); let t = 0; for (const o of S.men) if (o.i) S.flee(o, rn(0, 0.5)); let q = 0; yield () => { t += S.dt; S.grow = 0.3 * ss(0, 0.22, t) + 0.7 * ss(0.3, 1.1, t); S.lamp.to = 1.35 - (t > 1.5 ? 0.9 * (sin(S.t * 38) > 0.1) : 0); if (t > 0.42 && q < 1) { q = 1; S.kick = 1; S.hurt = 0.8; S.play('rend', null, { v: 0.8, rate: 1 }); S.play('grunt', null, { v: 1, rate: 0.55 }); } if (t > 1.2 && q < 2) { q = 2; S.play('cry', null, { v: 0.7, rate: 0.5, wet: 0.8 }); S.kick = 0.7; } return t > 2.1; }; S.pop(); S.shut = 1;
    // темно. Хихиканье совсем рядом: это твой собственный голос
    yield 0.35; S.play('giggle', null, { v: 0.6, wet: 0.8 }); S.grow = 0; S.fl.mesh.visible = false; for (const q of m.h) q.seen = false; m.v.root.visible = false; m.gone2 = true; yield 0.75; S.enter(); yield 0.1; S.shut = 0; S.lamp.dead = false; S.red = 1; S.play('song', null, { v: 0.35, wet: 0.9 });
    yield 0.45; S.lamp.to = 0.9; yield 0.12; S.lamp.to = 0.1; yield 0.3; S.lamp.to = 1.2; S.play('tick', S.lamp.top, { v: 1, rate: 0.6 }); S.run((function* () { yield 1.3; S.beast.wind = 0.4; S.play('snarl', null, { v: 0.5, wet: 0.6 }); for (const m of S.men) if (m.i) S.flee(m, rn(0, 0.5)); yield 0.5; S.beast.wind = 0; })()); yield 1.6; S.lamp.to = 0.3; yield 0.1; S.lamp.to = 1.1; yield 0.9; S.play('cry', null, { v: 0.6, rate: 1.4, wet: 0.9 }); S.beast.wind = 0; S.beast.lunge = 0.4; yield 0.32; S.shut = 1; S.play('slab', null, { v: 0.7, wet: 0.6 }); yield 0.4; S.over = true; S.end({ role: 'monster', who: 0, name: 'Ты' });
  }
  // ---- исход второй: ломает другого
  *other(m) {
    const S = this, h = m.hand; h.o.mesh.material = S.rotM; S.men[0].hand.o.mesh.material = S.men[0].off.o.mesh.material = S.kit.hand; const o = out(m.a), side = at(0.36, m.a, 0.12);
    S.play('crunch', side, { v: 1.4, rate: 1.1 }); S.gaze(side, 7); h.shake = 0.7; S.fear = 0.35; let t = 0; const a = () => { t += S.dt; S.rot.value = ss(0, 1.3, t) * 0.95; }; yield () => { a(); return t > 0.45; }; for (const q of S.men) if (q.i && q !== m) S.run(S.shy(q, rn(0.05, 0.6)));
    { const c = REST.map((r) => r.slice()); for (const f of [2, 0, 3, 1, 4]) { c[f] = WRONG[f]; const { f: fg, b } = S.toVial(m); h.go(at(0.36, m.a, 0.09 + 0.02 * f), fg, b, c.map((r) => r.slice()), 0.09); S.play('crunch', side, { v: 1.5, rate: rn(0.9, 1.3) }); h.jv.set(rn(-1, 1), 1, rn(-1, 1)).multiplyScalar(0.8); S.kick = max(S.kick, 0.2); const w = S.t + rn(0.14, 0.22); yield () => { a(); return S.t > w; }; } }
    S.gaze(at(0.62, m.a, cos(m.a) > 0.3 ? 0.18 : 0.4), 5); S.play('cry', at(0.8, m.a, 0.6), { v: 1.8, rate: 0.8 }); m.fit = 0.01; yield () => { a(); m.fit = min(1, m.fit + S.dt * 2.2); return t > 2.1; };
    S.burst(m, h); S.kick = 1; S.scatter(0.8); for (const q of S.men) if (q.i && q !== m) S.flee(q, rn(0, 0.4)); S.idle(S.men[0], S.men[0].hand, 0.2); let g = 0; yield () => { g += S.dt; S.grow = 0.35 * ss(0, 0.2, g) + 0.65 * ss(0.25, 0.9, g); S.lamp.to = 1.35 - (g > 1.1 ? 0.9 * (sin(S.t * 38) > 0.1) : 0); return g > 1.6; }; S.pop(); S.shut = 0;
    yield 0.3; S.play('giggle', at(0.7, m.a, 0.5), { v: 1.6 }); S.grow = 0; S.fl.mesh.visible = false; m.v.root.visible = false; m.gone2 = true; for (const q of m.h) if (q) q.seen = false; S.play('aout', null, { v: 0.5, rate: 1.4 });
    // искры выхватывают его трижды, и каждый раз он ближе
    const K = S.beast, spot = (r, y, sw) => { const p = at(r, m.a, 0); K.x = K.px = p.x; K.z = K.pz = p.z; K.y = K.py = y; K.yaw = K.pyaw = Math.atan2(S.eye.x - p.x, S.eye.z - p.z) + sw; }; S.kid.show(true); S.kid.fp(false); S.mode = 'foe'; S.kid.wake = 1; S.kid.y = 0; K.chasing = false; spot(0.8, 0, 0.7); yield 0.55;
    S.flash(0.2); S.gaze(at(0.8, m.a, 0.45), 20); yield 0.75; const sd = sin(m.a) >= 0 ? 1 : -1; { const p = at(0.8, 0.95 * sd, 0); K.x = K.px = p.x; K.z = K.pz = p.z; K.yaw = K.pyaw = Math.atan2(S.eye.x - p.x, S.eye.z - p.z); } S.track = true; S.men[0].gone2 = true; for (const h of S.men[0].h) h.seen = false; S.play('giggle', at(0.8, 0.95 * sd, 0.2), { v: 1.8, rate: 1.1 }); yield 0.35; S.flash(0.34); yield 0.8; { const d = v1.set(K.x - S.eye.x, 0, K.z - S.eye.z).normalize(); S.track = false; K.chasing = true; K.x = K.px = S.eye.x + d.x * 0.62; K.z = K.pz = S.eye.z + d.z * 0.62; K.yaw = K.pyaw = Math.atan2(-d.x, -d.z); } S.face = true; K.lunge = 0.6; S.play('cry', null, { v: 1.1, rate: 1.5 }); S.play('lunge', null, { v: 1 }); yield 0.12; S.flash(0.34); S.kick = 1; S.hurt = 0.7; yield 0.36; S.shut = 1; S.play('slab', null, { v: 0.7, wet: 0.6 }); S.face = false; yield 0.45; S.over = true; S.end({ role: 'gardener', who: m.i, name: m.name });
  }
  // отдёрнуть руку и отшатнуться
  *shy(m, d) { yield d; m.hand.go(at(0.62, m.a, 0.12), v1.copy(out(m.a)).multiplyScalar(-1).add(v2.set(0, 0.5, 0)).clone(), new V(0, 0.6, 0).add(out(m.a)), REST, 0.28, { up: 0.05 }); m.nod = 0; m.g.fear = 1; this.play('cloth', at(0.7, m.a, 0.2), { v: 0.8, rate: 1.4 }); if (random() < 0.5) this.play('inh', at(0.7, m.a, 0.6), { v: 1.3, rate: 1.4 }); m.run = { v: 0.9, a: m.a, t: rn(0.3, 0.5), back: true }; }
  flee(m, d) { this.run((function* (S) { yield d; m.away = true; { const h = m.hand; h.seen = false; h.w = 0; h.t = 1; m.v.b[h.i ? 'handR' : 'handL'].scale.setScalar(1); } const a = m.a + rn(-0.5, 0.5); m.run = { v: rn(4.5, 6.5), a, t: 1.5, back: false }; S.play('cry', at(0.9, m.a, 0.6), { v: 1.2, rate: rn(1.1, 1.4) }); })(this)); }
  scatter(k) { for (const v of this.vials) if (!v.hand) { const d = v1.copy(v.p).sub(v2.set(C.x, v.p.y, C.z)); v.toss(d.x * 5 * k + rn(-1, 1), rn(0.8, 2.2) * k, d.z * 5 * k + rn(-1, 1)); } this.play('smash', at(0, 0, 0), { v: 1.6 }); this.play('chink', at(0.2, 1, 0), { v: 1.2, delay: 0.1 }); this.play('steel', at(0, 0, 0), { v: 0.5, rate: 1.6 }); this.lamp.vx += rn(0.45, 0.7) * (random() < 0.5 ? -1 : 1) * k; this.lamp.vz += rn(-0.4, 0.4) * k; }
  burst(m, h) { this.from = { m, h, s: rn(0, 9) }; this.fl.mesh.visible = true; this.grow = 0; if (this.P) FX.blood(this.P, h.p.x, h.p.y, h.p.z, 26); this.play('rend', m.i ? h.p : null, { v: m.i ? 1.6 : 0.8, rate: 1.3 }); this.play('tear', m.i ? h.p : null, { v: m.i ? 2 : 1, rate: 0.7 }); this.play('lunge', m.i ? h.p : null, { v: m.i ? 1.6 : 0.9, rate: 0.8 }); }
  pop() { const L = this.lamp, p = L.g.position; L.dead = true; L.to = 0; L.lum = 0; L.buzz = 0; this.beat = 0; this.play('smash', p, { v: 1.8, rate: 1.2 }); if (this.P) { FX.sparks(this.P, p.x, p.y, p.z, 26); FX.glass(this.P, p.x, p.y, p.z, 14); } }
  flash(d) { this.fd = this.fT = d; this.play('tick', this.lamp.top, { v: 1.5, rate: 0.5 }); if (this.P) FX.sparks(this.P, this.lamp.g.position.x, this.lamp.g.position.y, this.lamp.g.position.z, 14); }
  // теперь ты смотришь его глазами
  enter() { const K = this.beast, o = out(0); Object.assign(K, { x: C.x + o.x * 1.0, z: C.z + o.z * 1.0, y: 0, yaw: PI, pyaw: PI, chasing: true, wind: 0, lunge: 0 }); K.px = K.x; K.pz = K.z; K.py = 0; this.mode = 'evil'; this.kid.show(true); this.kid.wake = 1; this.kid.y = 0; this.kid.fp(true); this.view = { yaw: PI, pitch: -0.18, tilt: 0 }; for (const m of this.men) if (m.i) { m.run = null; const a = m.a, r = 1.75 + 0.35 * sin(m.i * 7); m.g.x = m.g.px = C.x + sin(a) * r * (abs(a - PI) > 1.9 ? 1.25 : 1); m.g.z = m.g.pz = C.z + cos(a) * r - (cos(a) > 0.2 ? 2.4 : 0); m.g.yaw = m.g.pyaw = Math.atan2(K.x - m.g.x, K.z - m.g.z); m.v.fresh = true; m.g.fear = 1; m.run = { v: 0.55, a: Math.atan2(m.g.x - K.x, m.g.z - K.z), t: 2.6, back: true }; } }

  tap(x, y, w, h) {
    if (this.phase === 'snap' || this.phase === 'drink') { this.go = true; return true; } if (this.phase !== 'pick' || this.lot.own[0] >= 0) return false; let b = -1, bd = max(70, h * 0.17);
    for (let s = 0; s < N; s++) if (this.lot.slot[s] >= 0) { v1.copy(this.slot(s)); v1.y += 0.045; v1.project(this.gfx.cam); const d = hypot((v1.x * 0.5 + 0.5) * w - x, (0.5 - v1.y * 0.5) * h - y); if (d < bd) { bd = d; b = s; } } return b >= 0 && this.pick(b);
  }
  // щупальца: пять из рукава, три из-за спины
  tubes(t) {
    const F = this.from, k = this.grow, T = this.fl; if (!F || k <= 0) return; const o = out(F.m.a), side = v3.set(o.z, 0, -o.x).clone(), mine = !F.m.i, w0 = F.h.o.root.position, up = new V(0, 1, 0).applyQuaternion(F.h.q), P = new V();
    for (let r = 0; r < 8; r++) { const big = r > 4, j = big ? r - 5 : r, an = big ? (j - 1) * 0.9 : j * TAU / 5 + 0.4, L = k * (big ? 1.0 + 0.16 * j : 0.4 + 0.09 * (j * 3 % 5)); const A = big ? mine ? new V(F.m.home.x, C.h + 0.42 + 0.1 * j, F.m.home.z).addScaledVector(side, (j - 1) * 0.3).addScaledVector(o, 0.06) : F.m.cw.clone().addScaledVector(side, (j - 1) * 0.07).addScaledVector(o, 0.03).setY(F.m.cw.y + 0.12) : w0.clone().addScaledVector(up, 0.03);
      for (let n = 0; n < 8; n++) { const e = n / 7, wv = sin(t * 5.2 + r * 1.9 - e * 5) * e, wu = cos(t * 4.3 + r * 2.7 - e * 4) * e;
        if (big && !mine) { P.copy(A).addScaledVector(o, 0.2 * sin(min(1, e * 2.2) * PI) * k - L * 0.85 * e ** 1.9).addScaledVector(side, sin(an) * 0.85 * sin(e * 2.3) * k + wv * 0.12); P.y += (0.75 * sin(e * 2.35) - 0.25 * e * e) * k + wu * 0.1; }
        else if (big) { P.copy(A).addScaledVector(o, -L * e * 0.95).addScaledVector(side, sin(an) * 0.55 * sin(e * 2.6) * k + wv * 0.1); P.y += (0.42 * sin(e * 2.5) - 0.34 * e * e) * k + wu * 0.08; }
        else { const cx = cos(an), sx = sin(an); P.copy(A).addScaledVector(side, cx * L * (0.35 * e + 0.5 * e * e) + wv * 0.05).addScaledVector(o, -L * e * 0.55 + sx * L * 0.2 * e); P.y += L * (sx * 0.4 * e + 0.42 * sin(e * 2.7)) - L * 0.55 * e * e + wu * 0.05; }
        const fl = hypot(P.x - C.x, P.z - C.z) < C.r + 0.02 ? C.h + 0.012 : 0.02; if (P.y < fl) P.y = fl; const r0 = big ? 0.05 : 0.0165; T.set(r, n, P, max(0.0004, r0 * min(1, k * 1.6) * (1 - e ** 1.5 * 0.93))); } } T.up();
  }
  body(m, dt) {
    const g = m.g, v = m.v; g.px = g.x; g.pz = g.z; g.pyaw = g.yaw; if (m.run && (m.run.t -= dt) > 0) { const r = m.run, s = r.v; g.vx = sin(r.a) * s; g.vz = cos(r.a) * s; g.x += g.vx * dt; g.z += g.vz * dt; if (!r.back) { let d = r.a - g.yaw; d = Math.atan2(sin(d), cos(d)); g.yaw += d * (1 - exp(-dt * 9)); } } else { g.vx *= exp(-dt * 10); g.vz *= exp(-dt * 10); if (m.run) m.run = null; }
    g.fit = m.fit > 0 ? m.fit : 0; const mine = !m.i; v.update(g, 1, dt, this.gfx.cam, v.root.visible = !m.gone2, mine ? { face: PI, pitch: -0.5 } : {}); if (m.gone2) { v.root.visible = false; return; } v.gone.value = m.gone || 0; v.lan.visible = false; if (m.i > 2 && m.i < 7 && !m.fit) { const f = v.lod[1]; v.lod[0].visible = false; f.userData.only = false; f.layers.mask = 5; }   // дальний край стола в темноте: хватает простой сетки
    // наклон к столу: ровно такой, чтобы дотянулась рука
    const b = v.b, H = b.hips.position, w = max(m.hand.w, m.off?.w || 0), le = m.lean * w, qH = b.hips.quaternion; b.spine.rotation.x += le * 0.5; b.chest.rotation.x += le * 0.42; v.pS.copy(b.spine.position).applyQuaternion(qH).add(H); v.qS.copy(qH).multiply(b.spine.quaternion); v.pC.copy(b.chest.position).applyQuaternion(v.qS).add(v.pS); v.qC.copy(v.qS).multiply(b.chest.quaternion);
    if (!mine) { m.nk = (m.nk ?? 0) + (m.nod - (m.nk ?? 0)) * (1 - exp(-dt * 5)); m.tk = (m.tk ?? 0) + (m.turn - (m.tk ?? 0)) * (1 - exp(-dt * 4)); if (w > 0.1 && !m.fit) b.head.rotation.set(m.nk - le * 0.45, m.tk, 0); } let need = 0; const hy = v.hy, sy = sin(hy), cy = cos(hy), R = v.root.position;
    for (const h of m.h) { if (!h || h.w < 0.02) continue; const i = h.i, L = v.arms[i], hp = h.o.root.position; v2.set(0, 0.03, 0).applyQuaternion(h.q).add(hp); const dx = v2.x - R.x, dz = v2.z - R.z; v1.set(dx * cy - dz * sy, v2.y - R.y, dx * sy + dz * cy); v3.set(i ? -0.85 : 0.85, -0.75, -0.35); L.reach(v.pC, v.qC, v1, v3, min(1, h.w)); q1.setFromAxisAngle(UPY, -hy).multiply(h.q); L.end(q1, min(1, h.w)); v3.copy(L.o).applyQuaternion(v.qC).add(v.pC); need = max(need, v1.distanceTo(v3) - (L.l1 + L.l2) * 0.95); }
    m.cw = (m.cw || new V()).set(v.pC.x * cy + v.pC.z * sy, v.pC.y, v.pC.z * cy - v.pC.x * sy).add(R); m.lean += (cl(m.lean + need * 2.4, mine ? 0.2 : 0.24, 1.05) - m.lean) * (1 - exp(-dt * 14));
  }
  tick(dt) {
    if (!this.on) return; this.dt = dt; this.t += dt; const t = this.t, G = this.gfx, c = G.cam, L = this.lamp, k = (n) => 1 - exp(-dt * n), S = this; this.spinner?.(dt); this.step(dt);
    // поднос и то, что на нём
    this.tray.rotation.y = this.spin; for (let s = 0; s < N; s++) { const n = this.lot.slot[s]; if (n >= 0) { const v = this.vials[n]; v.p.copy(this.slot(s)); v.q.setFromAxisAngle(UPY, s * TAU / N + this.spin); } } const pl = this.phase === 'pick' && this.lot.own[0] < 0 ? 0.35 + 0.35 * sin(t * 4) : 0; for (const v of this.vials) v.mat.emissiveIntensity = 0.35 + pl; BACK.uBk.value = this.mouth ? this.mouth.tip * this.lum : 0; BACK.uBd2.value.copy(L.g.position).sub(c.position).normalize().transformDirection(c.matrixWorldInverse);
    for (const m of this.men) for (const h of m.h) h?.tick(dt, t);
    // глаза
    if (this.mode !== 'evil') {
      const me = this.men[0], lf = this.lift.to(this.lift1, dt), br = sin(t * 1.5) * 0.006, up = this.mode === 'foe' ? 0.04 : 0; const E = at(0.47 + lf * 0.06, 0, 0.64 + br - lf * 0.02 + up); if (this.first) this.look.copy(this.aim); this.look.lerp(this.aim, k(this.gk || 3)); this.kick *= exp(-dt * 5.5); const q = this.kick; E.x += sin(t * 47) * q * 0.012 + sin(t * 0.7) * 0.004; E.y += sin(t * 53) * q * 0.012; this.eye.copy(E); c.position.copy(E); c.up.set(0, 1, 0); c.lookAt(this.look); c.rotateZ(sin(t * 0.6) * 0.006 + sin(t * 41) * q * 0.02); this.first = false;
      // пьёт: ампула держится перед камерой, рука за ней
      if (this.mouth) { const M = this.mouth, h = me.hand, x = h.vial, W = c.matrixWorld, e = M.tip; c.updateMatrixWorld(); const pm = new V(mix(0.03, 0.004, e), mix(-0.075, -0.012, e), mix(-0.21, -0.165, e)).applyMatrix4(W), d = new V(mix(-0.06, 0.02, e), mix(1, -0.5, e), mix(0.2, 0.86, e)).normalize().transformDirection(W), vq = q1.setFromUnitVectors(UPY, d).clone(); face(q2, new V(-0.72, mix(0.2, 0.5, e), -0.35).transformDirection(W), new V(0.5, mix(-0.1, 0.3, e), -0.85).transformDirection(W), h.s); const hq = q2.clone();
        x.rt = 1; x.gy = mix(x.gy, 0.022, M.k); h.t = 1; h.q.slerp(hq, M.k); if (M.k > 0.98) h.q.copy(hq); h.p.lerp(pm.clone().sub(v1.copy(x.gp).applyQuaternion(h.q)), M.k); x.rq.slerp(q1.copy(h.q).invert().multiply(vq), M.k); if (M.k > 0.98) { h.p.copy(pm).sub(v1.copy(x.gp).applyQuaternion(h.q)); x.rq.copy(h.q).invert().multiply(vq); } h.tick(0, t); }
      c.fov = 50 + lf * 8; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    } else {
      const W = this.view; W.yaw = PI + sin(t * 0.9) * 0.16 + sin(t * 0.37) * 0.1; W.pitch = -0.2 + sin(t * 0.6) * 0.05; const K = this.beast; K.yaw = W.yaw; K.vx = K.vz = 0; this.kid.sight(this.eye, K, 1, dt, t, W); c.position.copy(this.eye); this.kid.eye.p.copy(this.eye); c.quaternion.setFromEuler(e1.set(W.pitch, W.yaw + PI, W.tilt || 0, 'YXZ')); c.fov = 74; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    }
    for (const m of this.men) this.body(m, dt); for (const v of this.vials) v.tick(dt, (p, f) => this.play('chink', p, { v: 0.5 * f, rate: 1.3 })); this.tubes(t);
    if (this.track) { this.aim.setFromMatrixPosition(this.kid.hd.matrixWorld); this.gk = 11; }
    if (this.mode !== 'man') { const K = this.beast; K.px = K.x; K.py = K.y; K.pz = K.z; K.pyaw = K.yaw; this.kid.update(K, 1, dt, t, this.men[0].g); if (this.face) { const R = this.kid.root; R.updateMatrixWorld(true); v1.copy(this.eye).sub(v2.setFromMatrixPosition(this.kid.hd.matrixWorld)); R.position.y += v1.y - 0.05; R.updateMatrixWorld(true); this.aim.setFromMatrixPosition(this.kid.hd.matrixWorld); this.aim.y += 0.075; this.gk = 26; } }
    // лампа качается; дрожит накал
    { const w = 9.8 / L.len; L.vx += (-L.x * w - L.vx * 0.22) * dt; L.vz += (-L.z * w - L.vz * 0.22) * dt; L.x += L.vx * dt; L.z += L.vz * dt; L.x = cl(L.x, -0.7, 0.7); L.z = cl(L.z, -0.7, 0.7); L.lum += ((L.dead ? 0 : L.to) - L.lum) * k(L.to > L.lum ? (t < 1.6 ? 5 : 30) : 26); let lum = L.lum * (0.965 + 0.035 * sin(t * 71) * sin(t * 13.7)); if (t < 1.7 && t > 0.7) lum *= sin(t * 47) > -0.35 || t > 1.35 ? 1 : 0.25; if (this.fT > 0) { this.fT -= dt; lum = max(lum, 1.5 * (this.fT > 0 ? 0.5 + 0.5 * abs(sin(this.fT * 40)) : 0)); }
      this.lum = lum; const g = L.g; g.rotation.set(L.z, 0, -L.x); g.position.set(0, -L.len, 0).applyEuler(g.rotation).add(L.top); L.bulb.material.color.setRGB(9 * lum, 7.6 * lum, 5.2 * lum); L.in.material.color.setRGB(1.1 * lum, 0.86 * lum, 0.52 * lum); const T = G.torch; T.position.copy(g.position); T.position.y += 0.01; T.target.position.set(0.08 - L.x * 0.2, -1, 0.28).applyEuler(g.rotation).multiplyScalar(1.4).add(g.position); T.target.updateMatrixWorld(); T.updateMatrixWorld(); T.angle = this.mode === 'evil' || this.fT > 0 ? 1.15 : 0.72; T.penumbra = 0.75; T.color.set(0xffe9c8); T.intensity = (this.mode === 'evil' ? 11 : this.fT > 0 ? 16 : 5) * lum;
      // отсвет от стали: лица и куртки видно только снизу
      const pt = (l, x, y, z, i, c, d) => { l.position.set(x, y, z); l.intensity = i; l.color.set(c); l.distance = d; }; { const f = this.lit = (this.lit || 0) + ((this.lift1 ? 1 : 0) - (this.lit || 0)) * k(4), u = v1.set(C.x - 0.06, C.h + 0.84, C.z + 0.36).lerp(v2.set(this.eye.x - 0.24, this.eye.y + 0.1, this.eye.z - 0.02), f); pt(G.hero, u.x, u.y, u.z, ((1.0 - 0.7 * f) * lum + (this.mode === 'man' ? 0.9 * this.grow : 0)) * (this.mode === 'evil' ? 0.35 : 1) + 0.012, 0xffc896, 3); } pt(G.near, C.x + 1.2, 2.6, C.z - 2.2, 0.5 + this.red * 6 + (this.fT > 0 ? 9 * lum : 0), 0x7fa4c0, 9); if (this.mode === 'man') pt(G.maw, C.x - 1.4, 2.4, C.z + 1.6, 0.35, 0x8fb0c4, 7); else { G.maw.position.copy(this.kid.maw); G.maw.color.set(0xb87a5c); G.maw.intensity = 0.25 + this.kid.glow() * 0.4 + this.red * 0.5; G.maw.distance = 9; } }
    G.moon.intensity = 0.25; G.hemi.intensity = 0.16 + this.red * 0.25; G.focus.set(C.x, 0, C.z); G.own = null; this.fear += (0 - this.fear) * k(0.25); this.hurt *= exp(-dt * 1.8); const f = G.fx; f.fear = this.fear; f.hurt = this.hurt; f.fade = max(0, 1 - this.shut) * ss(0.25, 0.7, t); f.exp = 1.4; f.sat = 1; f.cold = 0; f.sense = 0; U.uSky.value.setRGB(0.05, 0.07, 0.1); for (const q of U.uPush.value) q.set(0, -99, 0, 1); { const u = G.mFog.uniforms; u.uDens.value = 0.07; u.uFog.value.setRGB(0.006, 0.009, 0.014); u.uSun.value.setRGB(0.012, 0.018, 0.03); u.uMawC.value.set(0xb87a5c); }
    if (this.lid !== this.lidWas) this.lids(this.lidWas = this.lid);
    // сердце стучит, пока ждёшь
    if (this.beat > 0) { this.bt -= dt; if (this.bt <= 0) { this.bt = 0.92 / this.beat; this.play('heart', null, { v: 0.9, wet: 0 }); this.kick = max(this.kick, 0.07); } } if (this.snd?.on) { const e = this.snd.ear; e.x = this.eye.x; e.y = this.eye.y; e.z = this.eye.z; c.getWorldDirection(v1); e.yaw = Math.atan2(v1.x, v1.z); e.pitch = -Math.asin(cl(v1.y, -1, 1)); this.snd.listen(L.buzz * this.lum, this.beat ? 1 : 0); } this.P?.update(dt);
  }
}
