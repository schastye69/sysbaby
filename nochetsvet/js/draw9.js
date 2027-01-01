// «Девять ампул»: с чего начинается ночь. Девять человек стоят вокруг стального столика, перед каждым его ампула. Все разом
// берут, ломают и пьют, и один из девяти становится чудовищем. Нажимать ничего не нужно, вся сцена идёт секунд двенадцать.
// Кому достался вирус, решают снаружи и передают в start(host): здесь только то, что видно и слышно.
import * as THREE from '../vendor/three.min.js';
import { surf, U } from './gfx.js';
import { GardenerView } from './gardener.js';
import { ownKit, palmOf, plain, face, LINES, tint } from './hands.js';
import { feelers } from './child.js';
import { limbs } from './wretch.js';
import { NOISE } from './beasts.js';
import { FX } from './fx.js';
import { CREW } from './config.js';
import { Spring, cl, mix, ss } from './motion.js';

const N = 9, V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, TAU = PI * 2, { sin, cos, hypot, exp, max, min, abs, random } = Math, rn = (a, b) => a + random() * (b - a);
// три фразы, каждая новая ночь показывает следующую
export const LEAD = ['В одной из девяти ампул неизвестный вирус. Пьют все.', 'В одной ампуле неизвестный вирус. Если она твоя, бояться будут тебя.', 'В одной ампуле неизвестный вирус. Кто его выпьет, придёт за остальными.'];
// лампа за настойкой: где она, если смотреть из глаз, и насколько сильно просвечивает
const BACK = { uBk: { value: 0 }, uBd2: { value: new V(0, 0, -1) } };
export const TABLE = { x: 62.6, z: 11.2, h: 0.92, r: 0.47 };   // то же место, что lot в hospital.js
const C = TABLE, SEAT = 0.84, SLOT = 0.3, TY = 0.0008, UPY = new V(0, 1, 0), ZA = new V(0, 0, 1), v1 = new V(), v2 = new V(), v3 = new V(), q1 = new Q(), q2 = new Q(), e1 = new THREE.Euler();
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
    this.man = man; this.i = i; this.s = i ? 1 : -1; const own = !man.i; this.o = palmOf(kit, i, mat, !own); this.o.mesh.castShadow = !own; scene.add(this.o.mesh); if (own) { const q = this.sh = new THREE.SkinnedMesh(plain(kit, i), mat); q.bind(this.o.mesh.skeleton, this.o.mesh.bindMatrix); q.castShadow = true; q.frustumCulled = false; q.userData.only = true; q.layers.mask = 4; scene.add(q); }   // тень своих перчаток тоже от простой сетки
     this.mat = mat; this.p = new V(); this.q = new Q(); this.c = REST.map((r) => r.slice()); this.p0 = new V(); this.q0 = new Q(); this.c0 = REST.map((r) => r.slice()); this.p1 = new V(); this.q1 = new Q(); this.c1 = REST; this.t = 1; this.d = 1; this.up = 0; this.w = 1; this.shake = 0; this.ph = random() * 9; this.vial = null; this.jerk = new V(); this.jv = new V(); this.seen = true; this.grip = {};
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
    this.jv.addScaledVector(this.jerk, -dt * 160).multiplyScalar(exp(-dt * 9)); this.jerk.addScaledVector(this.jv, dt); const s = this.shake, a = 0.0011 + 0.006 * s; this.o.root.position.copy(this.p).add(this.jerk).add(v1.set(sin(t * 1.1 + this.ph) * a + sin(t * 37 + this.ph) * 0.003 * s, sin(t * 0.8 + this.ph * 2) * a + sin(t * 43) * 0.003 * s, cos(t * 0.9 + this.ph) * a)); this.o.root.quaternion.copy(this.q); this.curl(); this.o.mesh.visible = this.seen && this.w > 0.02; if (this.sh) this.sh.visible = this.o.mesh.visible; this.o.mesh.updateMatrixWorld(true);
  }
}

export class Draw {
  // say(text) - строка на экране, lids(k) - веки, end(host) - сцена кончилась, свет погас
  constructor(gfx, o) { this.gfx = gfx; Object.assign(this, { say: () => {}, lids: () => {}, end: () => {}, snd: null, P: null }, o); this.on = false; this.t = 0; this.jobs = []; this.eye = new V(); this.look = new V(); this.aim = new V(); this.lift = new Spring(1.5, 0.95); this.kick = 0; }
  // views - девять готовых фигур из игры. Без них сцена строит своих
  async build(tex, kid, mats, nap = async () => {}, views = null) {
    const g = this.gfx, S = this.root = new THREE.Group(); g.scene.add(S); this.kid = kid; const kit = this.kit = await ownKit(this.outfit || 'winter', g.q); await nap();
    // чернота, которая ползёт по перчатке от запястья, и то, что ходит под ней
    this.rot = { value: 0 }; this.rotM = kit.rotten({ uniforms: { uRot: this.rot, uTime: U.uTime }, vhead: 'uniform float uRot,uTime;\n', fhead: 'uniform float uRot;\n' + NOISE, vert: '{ float al=-position.y*5.2, on=smoothstep(0.,.25,uRot*1.5-al); float w=sin(position.y*95.+uTime*11.)*sin(position.z*120.-uTime*7.)+.6*sin(position.y*52.-uTime*17.+position.z*60.); transformed+=normal*max(0.,w)*.0062*on*smoothstep(.12,.6,uRot); }',
      emit: '{ float al=-vBP.y*5.2, n1=sn(vBP*70.)*.6+sn(vBP*190.)*.4, rg=1.-abs(sn(vBP*vec3(110.,46.,110.))-.5)*2., f=uRot*1.75-al-n1*.34, st=smoothstep(0.,.16,f), vn=smoothstep(.80,.97,rg)*smoothstep(-.55,.05,f)*step(.01,uRot); float k=max(st*.93,vn*.95); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.018,.0025,.004),vec3(.006,.003,.005),n1),k); roughnessFactor=mix(roughnessFactor,.16+n1*.22,k); totalEmissiveRadiance+=vec3(.10,.006,.004)*smoothstep(.10,.0,abs(f-.03))*step(.01,uRot)*.35; }' });
    this.table(S, mats); this.lampOn(S); this.views = views || CREW.map((c) => new GardenerView(g.scene, { ...c, coat: new THREE.Color(0x4a3f3a).lerp(new THREE.Color(c.coat), 0.34).getHex() }, tex, false, 'winter')); await nap();
    this.men = []; for (let i = 0; i < N; i++) {
      const a = i * TAU / N, m = { i, a, v: this.views[i], who: i, home: out(a).multiplyScalar(SEAT).add(v1.set(C.x, 0, C.z)).clone(), g: { id: i, state: 'free', vx: 0, vy: 0, vz: 0, ground: true, roll: 0, sneak: false, acting: 0, landT: 0, fear: 0, y: 0, py: 0 }, lean: 0.3, run: null, nod: 0, turn: 0, h: [] };
      m.right = i !== 8 && i !== 4; const main = m.right ? 1 : 0; m.h[main] = new Hand(S, m, main, kit, i ? kit.hand : this.rotM); if (!i) m.h[1 - main] = new Hand(S, m, 1 - main, kit, this.rotM); m.hand = m.h[main]; m.off = m.h[1 - main]; this.men.push(m); await nap();
    }
    this.vials = Array.from({ length: N }, (_, n) => new Vial(S, n));
    const uni = { uHeat: { value: 0.4 }, uPulse: { value: 0 }, uGone: { value: 0 } }; this.fls = kid.Ts ? { octo: limbs(S, 'octo', 8, uni), bone: limbs(S, 'bone', 8, uni) } : { octo: feelers(S, 8, 40, 11, uni) }; this.fl = this.fls.octo; this.limb(false); this.grow = 0;
    this.beast = { id: 100, x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, vx: 0, vz: 0, yaw: 0, pyaw: 0, sleep: 0, stun: 0, wind: 0, lunge: 0, eat: 0, sense: 0, act: 0, chasing: true, reach: 0 }; this.show2(false); this.root.visible = false;
  }
  // столик остаётся стоять в операционной и после сцены
  // отделка карты сменилась: столик красится её же металлом
  dress(mats) { for (const q of this.metal) { q.material.dispose(); q.material = this.alloy(mats, q.userData.k); } }
  alloy(mats, k) { const m = mats[k].clone(); m.uniforms = mats[k].uniforms; return m; }
  table(S, mats) {
    const M = { steel: 'steel', iron: 'iron' }; this.metal = [];   // стены рисуются этими же материалами, но другим вызовом (ranged в world.js): делить один материал им нельзя
    const add = (geo, m, x, y, z, u = 1) => { if (u !== 1) { const t = geo.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * u, t.getY(i) * u); } if (!geo.attributes.color) geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3).map((_, i) => (i % 3 ? 0 : this.tone)), 3)); const q = new THREE.Mesh(geo, this.alloy(mats, m)); q.userData.k = m; this.metal.push(q); q.position.set(x, y, z); q.castShadow = true; S.add(q); return q; };
    this.tone = 0.36; add(new THREE.CylinderGeometry(C.r, C.r, 0.02, 56), M.steel, C.x, C.h - 0.01, C.z, 3); this.tone = 0.9; add(new THREE.TorusGeometry(C.r, 0.012, 7, 64).rotateX(PI / 2), M.steel, C.x, C.h + 0.004, C.z); this.tone = 0.7; add(new THREE.CylinderGeometry(0.03, 0.035, C.h, 12), M.steel, C.x, C.h / 2, C.z); add(new THREE.CylinderGeometry(0.24, 0.27, 0.03, 28), M.iron, C.x, 0.015, C.z, 2);
  }
  // лампа на длинном шнуре: качается, как настоящий маятник, и светит туда, куда смотрит
  lampOn(S) {
    const L = this.lamp = { g: new THREE.Group(), x: 0, z: 0, vx: 0, vz: 0, lum: 0, to: 0, top: new V(C.x - 0.14, 3.9, C.z - 0.46), len: 1.52, buzz: 0, dead: false }, tin = surf(new THREE.MeshStandardMaterial({ color: 0x27332f, metalness: 0.3, roughness: 0.45, side: THREE.DoubleSide, envMapIntensity: 0.9 }));
    const dome = new THREE.Mesh(lathe([[0.03, 0.11], [0.05, 0.1], [0.07, 0.07], [0.15, 0.035], [0.215, -0.02], [0.222, -0.022]], 40), tin), cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L.len, 6).translate(0, L.len / 2 + 0.1, 0), tin); L.in = new THREE.Mesh(lathe([[0.02, 0.095], [0.05, 0.088], [0.068, 0.062], [0.147, 0.03], [0.21, -0.02]], 40), new THREE.MeshBasicMaterial({ side: THREE.BackSide })); L.bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 14).translate(0, 0.018, 0), new THREE.MeshBasicMaterial()); L.g.add(dome, cord, L.in, L.bulb); for (const o of L.g.children) o.frustumCulled = false; S.add(L.g);
  }
  // люди, руки и щупальца сцены
  // лапы из рукава: того же рода, что и само чудовище
  limb(v, all) { this.fl = this.fls[this.kid.D?.limb] || this.fls.octo; for (const k in this.fls) { const T = this.fls[k], on = v && (all || T === this.fl); T.mesh.visible = on; if (T.studs) T.studs.visible = on; } }
  get cry() { return { drown: 'gurgle', bone: 'rattle' }[this.kid.kind] || 'giggle'; }
  show2(v) { for (const m of this.men) for (const h of m.h) if (h) { h.o.mesh.visible = v; if (h.sh) h.sh.visible = v; } this.limb(false); }
  // ---- начать. host - у кого вирус: 0 это ты, 1..8 остальные
  start(host = 0) {
    const G = this.gfx; this.keep ||= { pen: G.torch.penumbra, hero: G.hero.distance, maw: G.maw.color.clone(), md: G.maw.distance, near: G.near.color.clone(), fog: G.mFog.uniforms.uMawC.value.clone() }; G.sh.still = 1;
    // чужое превращение должно быть на виду, а не за плечом: он стоит напротив. На шанс это не влияет, вирус уже достался ему
    this.host = host; const seat = host ? 3 + ((random() * 4) | 0) : 0, who = this.seats = Array.from({ length: N }, (_, i) => i); if (host) { who[seat] = host; who[host] = seat; } this.men.forEach((m) => { m.who = who.indexOf(m.i); m.v = this.views[m.who]; });
    Object.assign(this, { on: true, t: 0, jobs: [], grow: 0, over: false, kick: 0, shut: 0, lid: 0, fear: 0, hurt: 0, foe: false, beat: 0, bt: 0, mouth: null, fT: 0, from: null, lift1: 0 }); this.root.visible = true; this.rot.value = 0; this.limb(false); this.kid.fp(false); this.kid.show(false);
    this.exit = this.beastAt = null; this.mains = 1; for (const m of this.men) { const h = m.home; Object.assign(m.g, { x: h.x, z: h.z, px: h.x, pz: h.z, vx: 0, vz: 0, yaw: m.a + PI, pyaw: m.a + PI, fit: 0, fear: 0 }); Object.assign(m, { run: null, nod: 0.35, turn: 0, lean: 0.34, fit: 0, gone: false }); m.v.mine(!m.i, this.kit); m.v.fresh = true; m.v.gone.value = 0; m.v.root.visible = true; for (const h of m.h) if (h) { h.shake = 0; h.vial = null; h.seen = true; h.jerk.set(0, 0, 0); h.o.mesh.material = m.i ? this.kit.ink(m.v.suit) : tint(this.rotM, m.v.suit); this.idle(m, h, 0); } this.fists(m, false); }
    this.vials.forEach((v, i) => { v.reset(); v.p.copy(this.slot(i)); v.q.setFromAxisAngle(UPY, this.men[i].a); }); Object.assign(this.lamp, { x: 0.03, z: 0.012, vx: 0, vz: 0, lum: 0, to: 0, dead: false, buzz: 0 }); this.gaze(at(0.06, PI, 0.05), 9); this.first = true; this.run(this.show()); this.tick(1 / 60);
  }
  // свои кисти у фигур на время сцены спрятаны: вместо них перчатки, которые умеют держать стекло
  fists(m, on) { const b = m.v.b; b[m.right ? 'handR' : 'handL'].scale.setScalar(on ? 1 : 0.001); if (!m.i) b[m.right ? 'handL' : 'handR'].scale.setScalar(on ? 1 : 0.001); }
  // вернуть всё как было: дальше фигурами, светом и чудовищем распоряжается игра. Столик, лампа и ампулы остаются
  leave() {
    this.on = false; this.jobs = []; this.show2(false); for (const m of this.men) { this.fists(m, true); m.v.mine(false); m.v.gone.value = 0; m.v.fresh = true; m.v.root.visible = false; } this.kid.fp(false); this.kid.show(false); BACK.uBk.value = 0; this.lids(0); this.say('');
    for (const v of this.vials) { if (v.hand) v.drop(); v.fly = v.tf = null; if (v.p.y > C.h + 0.04) v.g.visible = v.top.visible = false; } const L = this.lamp; L.dead = true; L.bulb.material.color.setRGB(0.02, 0.02, 0.02); L.in.material.color.setRGB(0.01, 0.01, 0.01); const G = this.gfx, k = this.keep; G.sh.still = 0; G.torch.penumbra = k.pen; G.hero.distance = k.hero; G.maw.color.copy(k.maw); G.maw.distance = k.md; G.near.color.copy(k.near); G.mFog.uniforms.uMawC.value.copy(k.fog); this.keep = null;
  }
  // для сборки материалов заранее: показать сразу всё, что появится потом
  show1(v) { this.root.visible = true; this.show2(v); this.limb(v, v); this.rot.value = v ? 0.5 : 0; this.kid.show(v); if (!v) this.root.visible = false; }
  run(gen) { const j = { gen, wait: 0 }; this.jobs.push(j); return j; }
  step(dt) { for (const j of [...this.jobs]) { if (j.dead) continue; if (typeof j.wait === 'number') { j.wait -= dt; if (j.wait > 0) continue; } else if (!j.wait()) continue; const r = j.gen.next(); if (r.done) j.dead = true; else j.wait = r.value; } this.jobs = this.jobs.filter((j) => !j.dead); }
  play(k, p, o) { this.snd?.play(k, p ? { x: p.x, y: p.y, z: p.z, wet: 0.5, ...o } : { wet: 0.3, ...o }); }
  gaze(p, k = 3) { this.aim.copy(p); this.gk = k; }
  // куда рука ложится, когда ждёт: на край стола, пальцами к середине
  idle(m, h, d = 0.5) { const a = m.a + h.s * (m.i ? 0.17 : 0.36), o = out(a), p = at(m.i ? 0.44 : 0.42, a, 0.05), f = out(m.a).multiplyScalar(-1).add(v2.set(0, -0.2, 0)).addScaledVector(v3.set(cos(m.a), 0, -sin(m.a)), h.i ? -0.12 : 0.12), b = new V(o.x * 0.12, 1, o.z * 0.12); d ? h.go(p, f, b, REST, d, { up: 0.02 }) : h.set(p, f, b, REST, {}); }
  toVial(m, down = -0.38, y = 0) { const o = out(m.a), k = m.hand.s, f = new V(-o.x, down, -o.z), b = new V(o.z * k, 0.42, -o.x * k); if (y) for (const q of [f, b]) q.applyAxisAngle(UPY, y * k); return { f, b }; }
  slot(i) { return at(SLOT, i * TAU / N, TY); }

  *show() {
    const S = this, me = S.men[0], L = S.lamp; yield 0.25;
    S.play('click', L.top, { v: 1.2, rate: 0.8 }); L.to = 1; L.buzz = 1; S.say(S.lead || ''); yield 1.15;
    // берут все разом. Живые люди: кто-то чуть раньше, кто-то медлит
    const slow = 1 + ((random() * 8) | 0); for (const m of S.men) S.run(S.fetch(m, m.i ? rn(0, 0.28) + (m.i === slow ? 0.3 : 0) : 0.06)); yield 0.45; S.gaze(at(0.5, PI, 0.36), 3.4); yield 0.75;
    S.run(S.crack(me)); yield 0.26; for (const m of S.men) if (m.i) S.run(S.flick(m, rn(0, 0.3))); yield 0.5; S.say('');
    for (const m of S.men) if (m.i) S.run(S.sip(m, rn(0, 0.3))); yield 0.42; yield* S.drink(me); yield* S.hushed(); const w = S.men.find((m) => m.who === S.host); if (w.i) yield* S.other(w); else yield* S.mine(w);
  }
  // свою ампулу взял и сразу поднял к свету
  *fetch(m, d) {
    yield d; const h = m.hand, x = this.vials[m.i], p = this.slot(m.i).add(v1.set(0, 0.034, 0)).clone(), { f, b } = this.toVial(m), mine = !m.i, k = mine ? 0.4 : rn(0.34, 0.44); h.go(p, f, b, HOLD, k, { grip: true, up: 0.03, late: 0.66 }); this.play('cloth', p, { v: mine ? 0.3 : 0.45, rate: 1.3 }); yield k; x.held(h); this.play('chink', p, { v: mine ? 0.35 : 0.4, rate: 1.25 }); this.raise(m);
  }
  raise(m) {
    const o = out(m.a), mine = !m.i, d = mine ? 0.5 : rn(0.45, 0.6), h = m.hand, { f, b } = mine ? { f: new V(-0.8, 0.12, -0.6), b: new V(0.6, 0.1, -0.8) } : this.toVial(m, -0.05, 0.35); h.go(mine ? at(0.17, 0.12, 0.39) : at(0.36, m.a, 0.27 + 0.02 * sin(m.i * 5)), f, b, HOLD, d, { grip: true }); m.nod = 0.12;
    h.vial.roll(q1.setFromUnitVectors(UPY, v1.set(mine ? -0.1 : o.x * -0.12, 1, mine ? 0.16 : o.z * -0.12).normalize()).clone(), mine ? 0.02 : 0.026, d);
  }
  // своя: левая рука берётся за шейку и ломает
  *crack(m) {
    const x = m.hand.vial, l = m.off, n = new V(0, 0.081, 0).applyQuaternion(x.q).add(x.p), f = new V(0.82, 0.1, -0.56), b = new V(-0.56, 0.2, -0.8); l.go(n, f, b, HOLD, 0.3, { grip: true, late: 0.7 }); yield 0.3; l.go(n.clone().add(v1.set(-0.035, 0.02, 0.01)), new V(0.66, 0.48, -0.56), new V(-0.7, 0.45, -0.55), HOLD, 0.13, { grip: true }); m.hand.jv.x += 0.5; yield 0.05; x.snap(v1.set(-0.55, 0, 0.12)); this.play('tick', null, { v: 0.9, rate: 0.9 }); this.play('shard', null, { v: 0.35, rate: 1.5 }); if (this.P) FX.glass(this.P, n.x, n.y, n.z, 5); this.kick = 0.25; yield 0.3; this.idle(m, l, 0.6);
  }
  *flick(m, d) { yield d; const x = m.hand.vial; if (!x) return; const o = out(m.a + rn(-1, 1)); x.snap(v1.set(o.x * -0.3, 0, o.z * -0.3)); m.hand.jv.y += 0.5; this.play('tick', x.p, { v: 0.8, rate: rn(0.85, 1.15) }); this.play('shard', x.p, { v: 0.3, rate: rn(1.3, 1.7) }); }
  // поднести ко рту и запрокинуть голову
  *sip(m, d) { yield d; const o = out(m.a), h = m.hand; m.nod = -0.8; h.go(at(0.56, m.a, 0.6), new V(o.x * 0.35 - o.z * 0.6 * h.s, 0.25, o.z * 0.35 + o.x * 0.6 * h.s), new V(-o.x, 0.5, -o.z), HOLD, 0.45, { up: 0.04 }); yield 0.6; if (h.vial) h.vial.level = 0; yield rn(0.3, 0.55); m.nod = 0.3; yield* this.put(m); }
  *put(m) { const h = m.hand, x = h.vial; if (!x) return; const p = at(SLOT, m.a, 0.026), { f, b } = this.toVial(m); h.go(p, f, b, HOLD, 0.4, { grip: true }); yield 0.4; x.drop(); x.p.set(p.x, C.h + TY, p.z); x.q.identity(); this.play('chink', x.p, { v: 0.5, rate: 0.9 }); this.idle(m, h, 0.45); }
  *drink(m) {
    const h = m.hand, x = h.vial, S = this; S.play('cloth', null, { v: 0.3 }); S.lift1 = 1; S.gaze(v1.copy(S.lamp.g.position).add(v2.set(0, 0.02, 0)).clone(), 6);
    // ампула висит перед глазами донцем вверх, лампа светит сквозь неё
    S.mouth = { k: 0, tip: 0 }; let t = 0; yield () => { t += S.dt; S.mouth.k = ss(0, 0.45, t); S.mouth.tip = ss(0.2, 0.62, t); return t > 0.66; }; S.play('ain', null, { v: 0.35 }); t = 0; let g = 0; yield () => { t += S.dt; if (x) { x.pour = true; x.level = 1 - ss(0.04, 0.62, t); } if (t > 0.16 + g * 0.3 && g < 2) { g++; S.play('drip', null, { v: 0.55, rate: 0.62 }); S.play('cloth', null, { v: 0.12, rate: 0.6 }); } S.lid = ss(0.42, 0.78, t); return t > 0.8; };
    // веки закрылись. Когда откроются, ампулы уже на столе
    S.mouth = null; S.lift1 = 0; const q = this.slot(0); x.drop(); x.level = 0; x.p.copy(q); x.q.identity(); S.idle(m, h, 0); S.idle(m, m.off, 0); S.gaze(at(0.2, PI, 0.1), 30); S.play('chink', q, { v: 0.45, rate: 0.9 }); yield 0.42; let o = 0; S.gk = 4; yield () => { o += S.dt; S.lid = 1 - ss(0, 0.34, o); return o > 0.34; };
  }
  // самое страшное место: ничего не происходит. Кашляет не он, и свои пальцы дрогнут при любом исходе
  *hushed() {
    const S = this, me = S.men[0], w = S.men.find((m) => m.who === S.host), L = S.men.filter((m) => m.i > 1 && m.i < 8 && m !== w), m = L[(random() * L.length) | 0]; S.beat = 1.3; for (const o of S.men) if (o.i) o.turn = rn(-0.5, 0.5); yield 0.55;
    m.hand.jv.set(rn(-1, 1), 1.4, rn(-1, 1)); m.hand.shake = 0.8; S.play('grunt', at(0.8, m.a, 0.6), { v: 1.3, rate: 1.15 }); S.gaze(at(0.5, m.a, 0.2), 7); for (const o of S.men) if (o !== m) { o.turn = sin(m.a - o.a) * 0.7; if (o.i) o.hand.jv.y += 0.35; } yield 0.5; m.hand.shake = 0; S.play('exh', at(0.8, m.a, 0.6), { v: 1 });
    S.gaze(at(0.26, 0.3, 0.03), 8); yield 0.3; me.hand.shake = 0.75; S.beat = 2; S.play('ain', null, { v: 0.4, rate: 1.2 }); yield 0.34; me.hand.shake = 0; S.lamp.to = 0.4; S.play('tick', S.lamp.top, { v: 0.6, rate: 0.6 }); yield 0.14; S.lamp.to = 1; S.beat = 0; yield 0.45;
  }
  // ---- исход первый: это ты
  *mine(m) {
    const S = this, h = m.hand, l = m.off, tr = (to, d) => { const a = S.rot.value; let t = 0; return () => { t += S.dt; S.rot.value = mix(a, to, ss(0, d, t)); return t >= d; }; };
    S.play('heart', null, { v: 1.4, rate: 0.7 }); S.play('tear', null, { v: 0.35, rate: 0.5 }); S.run((function* () { yield tr(0.95, 1.5); })()); h.shake = 0.35; S.fear = 0.5; yield 0.2;
    // поднёс к глазам: перчатка чернеет, под ней что-то ходит
    h.go(at(0.2, 0.16, 0.25), new V(-0.35, 0.78, -0.5), new V(0.25, 0.35, 0.9), REST, 0.55); S.gaze(at(0.12, 0.1, 0.31), 6); S.play('aout', null, { v: 0.5, rate: 0.9 }); for (const o of S.men) if (o.i) { o.turn = sin(-o.a) * 0.9; S.run(S.shy(o, rn(0.5, 1.2))); } yield 0.85;
    // пальцы ломает по одному
    { const c = REST.map((r) => r.slice()), order = [3, 1, 4, 2, 0]; for (const f of order) { c[f] = WRONG[f]; h.go(h.p1.clone(), new V(-0.35 + rn(-0.15, 0.15), 0.78, -0.5), new V(0.25, 0.35, 0.9), c.map((r) => r.slice()), 0.08); S.play('crunch', null, { v: 0.75, rate: rn(0.95, 1.35) }); S.kick = 0.5; h.jv.set(rn(-1, 1), rn(-1, 1), rn(-1, 1)).multiplyScalar(0.7); S.hurt = 0.5; yield rn(0.12, 0.19); } }
    h.shake = 1; l.shake = 0.8; S.play('grunt', null, { v: 1, rate: 0.7 }); S.play('cry', null, { v: 0.4, rate: 0.6 }); yield 0.18;
    // рвутся из рукава и из-за спины
    S.burst(m, h); S.kick = 1; S.hurt = 1; S.scatter(1); S.beastAt = m.g; let t = 0; for (const o of S.men) if (o.i) S.flee(o, rn(0, 0.4)); let q = 0; yield () => { t += S.dt; S.grow = 0.3 * ss(0, 0.2, t) + 0.7 * ss(0.24, 0.9, t); S.lamp.to = 1.35 - (t > 0.95 ? 0.9 * (sin(S.t * 38) > 0.1) : 0); if (t > 0.34 && q < 1) { q = 1; S.kick = 1; S.hurt = 0.8; S.play('rend', null, { v: 0.8, rate: 1 }); S.play('grunt', null, { v: 1, rate: 0.55 }); } if (t > 0.9 && q < 2) { q = 2; S.play('cry', null, { v: 0.7, rate: 0.5, wet: 0.8 }); S.kick = 0.7; } return t > 1.5; }; S.pop(); S.shut = 1;
    // темно. Хихиканье совсем рядом: это твой собственный голос
    yield 0.3; S.play(S.cry, null, { v: 0.6, wet: 0.8 }); yield 0.4; S.over = true; S.end(S.host);
  }
  // ---- исход второй: ломает другого
  *other(m) {
    const S = this, h = m.hand; h.o.mesh.material = tint(S.rotM, m.v.suit); S.men[0].hand.o.mesh.material = S.men[0].off.o.mesh.material = S.kit.hand; const side = at(0.36, m.a, 0.14);
    S.play('crunch', side, { v: 1.4, rate: 1.1 }); S.gaze(at(0.55, m.a, 0.3), 8); h.shake = 0.7; S.fear = 0.35; let t = 0; const a = () => { t += S.dt; S.rot.value = ss(0, 0.9, t) * 0.95; }; yield () => { a(); return t > 0.35; }; for (const q of S.men) if (q.i && q !== m) S.run(S.shy(q, rn(0.05, 0.5)));
    { const c = REST.map((r) => r.slice()); for (const f of [2, 0, 3, 1, 4]) { c[f] = WRONG[f]; const { f: fg, b } = S.toVial(m); h.go(at(0.36, m.a, 0.09 + 0.02 * f), fg, b, c.map((r) => r.slice()), 0.08); S.play('crunch', side, { v: 1.5, rate: rn(0.9, 1.3) }); h.jv.set(rn(-1, 1), 1, rn(-1, 1)).multiplyScalar(0.8); S.kick = max(S.kick, 0.2); const w = S.t + rn(0.09, 0.15); yield () => { a(); return S.t > w; }; } }
    S.gaze(at(0.66, m.a, 0.44), 6); S.play('cry', at(0.8, m.a, 0.6), { v: 1.8, rate: 0.8 }); m.fit = 0.01; yield () => { a(); m.fit = min(1, m.fit + S.dt * 3); return t > 1.6; };
    S.burst(m, h); S.kick = 1; S.scatter(0.8); S.beastAt = m.g; for (const q of S.men) if (q.i && q !== m) S.flee(q, rn(0, 0.35)); let g = 0; yield () => { g += S.dt; S.grow = 0.35 * ss(0, 0.2, g) + 0.65 * ss(0.22, 0.75, g); S.lamp.to = 1.35 - (g > 0.8 ? 0.9 * (sin(S.t * 38) > 0.1) : 0); return g > 1.25; }; S.pop();
    // искра выхватывает его из темноты уже другим
    yield 0.22; S.play(S.cry, at(0.7, m.a, 0.5), { v: 1.6 }); S.grow = 0; S.limb(false); m.v.root.visible = false; m.gone = true; for (const q of m.h) if (q) q.seen = false; const K = S.beast, p = at(0.95, m.a, 0); K.x = K.px = p.x; K.z = K.pz = p.z; K.y = K.py = 0; K.yaw = K.pyaw = Math.atan2(S.eye.x - p.x, S.eye.z - p.z) + 0.35; K.chasing = false; S.kid.show(true); S.kid.fp(false); S.kid.wake = 1; S.kid.y = 0; S.foe = true; S.gaze(at(0.9, m.a, 0.42), 20); yield 0.3; S.flash(0.3); yield 0.42; S.shut = 1; yield 0.3; S.over = true; S.end(S.host);
  }
  // отдёрнуть руку и отшатнуться
  *shy(m, d) { yield d; m.hand.go(at(0.62, m.a, 0.12), v1.copy(out(m.a)).multiplyScalar(-1).add(v2.set(0, 0.5, 0)).clone(), new V(0, 0.6, 0).add(out(m.a)), REST, 0.28, { up: 0.05 }); m.nod = 0; m.g.fear = 1; this.play('cloth', at(0.7, m.a, 0.2), { v: 0.8, rate: 1.4 }); if (random() < 0.5) this.play('inh', at(0.7, m.a, 0.6), { v: 1.3, rate: 1.4 }); m.run = { v: 0.9, a: m.a, t: rn(0.3, 0.5), back: true }; }
  // бегут в дверь, а не сквозь стену: вокруг стола, мимо чудовища, не толкая друг друга, потом по коридору
  way(m, dt) {
    const r = m.run, g = m.g, D = this.exit ||= this.map ? [...this.map.doors].sort((p, q) => hypot(p.x - C.x, p.z - C.z) - hypot(q.x - C.x, q.z - C.z))[0] : { x: C.x + 2.9, z: C.z + 5.3, ax: 'x', w: 3 }, X = D.ax === 'x', far = X ? Math.sign(D.z - C.z) : Math.sign(D.x - C.x), past = ((X ? g.z - D.z : g.x - D.x)) * far;
    if (past > 1.1) r.leg = 1; const side = cl(((m.i * 0.618) % 1) * 2 - 1, -1, 1) * (D.w / 2 - 0.6); let tx, tz; if (r.leg) { tx = X ? r.out : 0; tz = X ? 0 : r.out; } else { tx = D.x + (X ? side : far * 1.6) - g.x; tz = D.z + (X ? far * 1.6 : side) - g.z; }
    let l = hypot(tx, tz) || 1; tx /= l; tz /= l; const shun = (x, z, R) => { const dx = g.x - x, dz = g.z - z, d = hypot(dx, dz) || 1, w = cl((R + 0.55 - d) / 0.55, 0, 1.4); if (!w) return; const ux = dx / d, uz = dz / d, s = ux * tz - uz * tx > 0 ? 1 : -1, in_ = -(tx * ux + tz * uz); tx += ux * w * 0.9 - uz * s * w * max(0, in_) * 1.3; tz += uz * w * 0.9 + ux * s * w * max(0, in_) * 1.3; };
    shun(C.x, C.z, C.r + 0.3); if (this.foe || this.beastAt) { const b = this.beastAt || this.beast; shun(b.x, b.z, 0.95); } for (const o of this.men) if (o !== m && o.g && !o.gone) shun(o.g.x, o.g.z, 0.45);
    l = hypot(tx, tz) || 1; const a = Math.atan2(tx / l, tz / l); let d = a - r.a; d = Math.atan2(sin(d), cos(d)); r.a += d * (1 - exp(-dt * 10)); r.sp += (r.v * (1 - 0.35 * min(1, Math.abs(d))) - r.sp) * (1 - exp(-dt * 6)); return r.sp;
  }
  flee(m, d) { this.run((function* (S) { yield d; m.away = true; { const h = m.hand; h.seen = false; h.w = 0; h.t = 1; m.v.b[h.i ? 'handR' : 'handL'].scale.setScalar(1); } m.run = { v: rn(4.5, 6), a: m.a, t: 3, back: false, sp: 0, out: m.i % 2 ? 1 : -1, leg: 0 }; S.play('cry', at(0.9, m.a, 0.6), { v: 1.2, rate: rn(1.1, 1.4) }); })(this)); }
  scatter(k) { for (const v of this.vials) if (!v.hand) { const d = v1.copy(v.p).sub(v2.set(C.x, v.p.y, C.z)); v.toss(d.x * 5 * k + rn(-1, 1), rn(0.8, 2.2) * k, d.z * 5 * k + rn(-1, 1)); } this.play('smash', at(0, 0, 0), { v: 1.6 }); this.play('chink', at(0.2, 1, 0), { v: 1.2, delay: 0.1 }); this.play('steel', at(0, 0, 0), { v: 0.5, rate: 1.6 }); this.lamp.vx += rn(0.45, 0.7) * (random() < 0.5 ? -1 : 1) * k; this.lamp.vz += rn(-0.4, 0.4) * k; }
  burst(m, h) { this.from = { m, h, s: rn(0, 9) }; this.limb(true); this.grow = 0; if (this.P) FX.blood(this.P, h.p.x, h.p.y, h.p.z, 26); this.play('rend', m.i ? h.p : null, { v: m.i ? 1.6 : 0.8, rate: 1.3 }); this.play('tear', m.i ? h.p : null, { v: m.i ? 2 : 1, rate: 0.7 }); this.play('lunge', m.i ? h.p : null, { v: m.i ? 1.6 : 0.9, rate: 0.8 }); }
  pop() { const L = this.lamp, p = L.g.position; L.dead = true; L.to = 0; L.lum = 0; L.buzz = 0; this.beat = 0; this.play('smash', p, { v: 1.8, rate: 1.2 }); if (this.P) { FX.sparks(this.P, p.x, p.y, p.z, 26); FX.glass(this.P, p.x, p.y, p.z, 14); } }
  flash(d) { this.fd = this.fT = d; this.play('tick', this.lamp.top, { v: 1.5, rate: 0.5 }); if (this.P) FX.sparks(this.P, this.lamp.g.position.x, this.lamp.g.position.y, this.lamp.g.position.z, 14); }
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
    const g = m.g, v = m.v; g.px = g.x; g.pz = g.z; g.pyaw = g.yaw; if (m.run && (m.run.t -= dt) > 0) { const r = m.run, s = r.back ? r.v : this.way(m, dt); g.vx = sin(r.a) * s; g.vz = cos(r.a) * s; g.x += g.vx * dt; g.z += g.vz * dt; this.map?.collide(g, 0.3, 0.4); const tx = g.x - C.x, tz = g.z - C.z, td = hypot(tx, tz) || 1, tr = C.r + 0.3; if (!r.back && td < tr) { g.x = C.x + tx / td * tr; g.z = C.z + tz / td * tr; } if (!r.back) { let d = r.a - g.yaw; d = Math.atan2(sin(d), cos(d)); g.yaw += d * (1 - exp(-dt * 9)); } } else { g.vx *= exp(-dt * 10); g.vz *= exp(-dt * 10); if (m.run) m.run = null; }
    g.fit = m.fit > 0 ? m.fit : 0; const mine = !m.i; v.update(g, 1, dt, this.gfx.cam, v.root.visible = !m.gone, mine ? { face: PI, pitch: -0.5 } : {}); if (m.gone) { v.root.visible = false; return; } v.lan.visible = false; if (!mine) { const f = v.lod[1], n = m.fit > 0; v.lod[0].visible = n; f.userData.only = n; f.layers.mask = n ? 4 : 5; }   // люди в темноте, хватает простой сетки. Подробная нужна тому, кого ломает
    // наклон к столу: ровно такой, чтобы дотянулась рука
    const b = v.b, H = b.hips.position, w = max(m.hand.w, m.off?.w || 0), le = m.lean * w, qH = b.hips.quaternion; b.spine.rotation.x += le * 0.5; b.chest.rotation.x += le * 0.42; v.pS.copy(b.spine.position).applyQuaternion(qH).add(H); v.qS.copy(qH).multiply(b.spine.quaternion); v.pC.copy(b.chest.position).applyQuaternion(v.qS).add(v.pS); v.qC.copy(v.qS).multiply(b.chest.quaternion);
    if (!mine) { m.nk = (m.nk ?? 0) + (m.nod - (m.nk ?? 0)) * (1 - exp(-dt * 5)); m.tk = (m.tk ?? 0) + (m.turn - (m.tk ?? 0)) * (1 - exp(-dt * 4)); if (w > 0.1 && !m.fit) b.head.rotation.set(m.nk - le * 0.45, m.tk, 0); } let need = 0; const hy = v.hy, sy = sin(hy), cy = cos(hy), R = v.root.position;
    for (const h of m.h) { if (!h || h.w < 0.02) continue; const i = h.i, L = v.arms[i], hp = h.o.root.position; v2.set(0, 0.03, 0).applyQuaternion(h.q).add(hp); const dx = v2.x - R.x, dz = v2.z - R.z; v1.set(dx * cy - dz * sy, v2.y - R.y, dx * sy + dz * cy); v3.set(i ? -0.85 : 0.85, -0.75, -0.35); L.reach(v.pC, v.qC, v1, v3, min(1, h.w)); q1.setFromAxisAngle(UPY, -hy).multiply(h.q); L.end(q1, min(1, h.w)); v3.copy(L.o).applyQuaternion(v.qC).add(v.pC); need = max(need, v1.distanceTo(v3) - (L.l1 + L.l2) * 0.95); }
    m.cw = (m.cw || new V()).set(v.pC.x * cy + v.pC.z * sy, v.pC.y, v.pC.z * cy - v.pC.x * sy).add(R); m.lean += (cl(m.lean + need * 2.4, mine ? 0.2 : 0.24, 1.05) - m.lean) * (1 - exp(-dt * 14));
  }
  tick(dt) {
    if (!this.on) return; this.dt = dt; this.t += dt; const t = this.t, G = this.gfx, c = G.cam, L = this.lamp, k = (n) => 1 - exp(-dt * n), S = this; this.step(dt);
    BACK.uBk.value = this.mouth ? this.mouth.tip * this.lum : 0; BACK.uBd2.value.copy(L.g.position).sub(c.position).normalize().transformDirection(c.matrixWorldInverse);
    for (const m of this.men) for (const h of m.h) h?.tick(dt, t);
    // глаза
    {
      const me = this.men[0], lf = this.lift.to(this.lift1, dt), br = sin(t * 1.5) * 0.006; const E = at(0.53 + lf * 0.02, 0, 0.66 + br - lf * 0.03); if (this.first) this.look.copy(this.aim); this.look.lerp(this.aim, k(this.gk || 3)); this.kick *= exp(-dt * 5.5); const q = this.kick; E.x += sin(t * 47) * q * 0.012 + sin(t * 0.7) * 0.004; E.y += sin(t * 53) * q * 0.012; this.eye.copy(E); c.position.copy(E); c.up.set(0, 1, 0); c.lookAt(this.look); c.rotateZ(sin(t * 0.6) * 0.006 + sin(t * 41) * q * 0.02); this.first = false;
      // пьёт: ампула держится перед камерой, рука за ней
      if (this.mouth) { const M = this.mouth, h = me.hand, x = h.vial, W = c.matrixWorld, e = M.tip; c.updateMatrixWorld(); const pm = new V(mix(0.03, 0.004, e), mix(-0.075, -0.012, e), mix(-0.21, -0.165, e)).applyMatrix4(W), d = new V(mix(-0.06, 0.02, e), mix(1, -0.5, e), mix(0.2, 0.86, e)).normalize().transformDirection(W), vq = q1.setFromUnitVectors(UPY, d).clone(); face(q2, new V(-0.72, mix(0.2, 0.5, e), -0.35).transformDirection(W), new V(0.5, mix(-0.1, 0.3, e), -0.85).transformDirection(W), h.s); const hq = q2.clone();
        x.rt = 1; x.gy = mix(x.gy, 0.022, M.k); h.t = 1; h.q.slerp(hq, M.k); if (M.k > 0.98) h.q.copy(hq); h.p.lerp(pm.clone().sub(v1.copy(x.gp).applyQuaternion(h.q)), M.k); x.rq.slerp(q1.copy(h.q).invert().multiply(vq), M.k); if (M.k > 0.98) { h.p.copy(pm).sub(v1.copy(x.gp).applyQuaternion(h.q)); x.rq.copy(h.q).invert().multiply(vq); } h.tick(0, t); }
      c.fov = 58; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    }
    for (const m of this.men) this.body(m, dt); for (const v of this.vials) v.tick(dt, (p, f) => this.play('chink', p, { v: 0.5 * f, rate: 1.3 })); this.tubes(t);
    if (this.foe) { const K = this.beast; K.px = K.x; K.py = K.y; K.pz = K.z; K.pyaw = K.yaw; this.kid.update(K, 1, dt, t, this.men[0].g); }
    // лампа качается; дрожит накал
    { const w = 9.8 / L.len; L.vx += (-L.x * w - L.vx * 0.22) * dt; L.vz += (-L.z * w - L.vz * 0.22) * dt; L.x += L.vx * dt; L.z += L.vz * dt; L.x = cl(L.x, -0.7, 0.7); L.z = cl(L.z, -0.7, 0.7); L.lum += ((L.dead ? 0 : L.to) - L.lum) * k(L.to > L.lum ? (t < 1 ? 9 : 30) : 26); let lum = L.lum * (0.965 + 0.035 * sin(t * 71) * sin(t * 13.7)); if (t < 0.8 && t > 0.25) lum *= sin(t * 47) > -0.35 || t > 0.62 ? 1 : 0.25; if (this.fT > 0) { this.fT -= dt; lum = max(lum, 1.5 * (this.fT > 0 ? 0.5 + 0.5 * abs(sin(this.fT * 40)) : 0)); }
      this.lum = lum; const g = L.g; g.rotation.set(L.z, 0, -L.x); g.position.set(0, -L.len, 0).applyEuler(g.rotation).add(L.top); L.bulb.material.color.setRGB(9 * lum, 7.6 * lum, 5.2 * lum); L.in.material.color.setRGB(1.1 * lum, 0.86 * lum, 0.52 * lum); const T = G.torch; T.position.copy(g.position); T.position.y += 0.01; T.target.position.set(0.08 - L.x * 0.2, -1, 0.28).applyEuler(g.rotation).multiplyScalar(1.4).add(g.position); T.target.updateMatrixWorld(); T.updateMatrixWorld(); T.angle = this.fT > 0 ? 1.15 : 0.74; T.penumbra = 0.75; T.color.set(0xffe9c8); T.intensity = (this.fT > 0 ? 16 : 5) * lum;
      // отсвет от стали: лица и куртки видно только снизу
      const pt = (l, x, y, z, i, c, d) => { l.position.set(x, y, z); l.intensity = i; l.color.set(c); l.distance = d; }; { const f = this.lit = (this.lit || 0) + ((this.lift1 ? 1 : 0) - (this.lit || 0)) * k(4), u = v1.set(C.x - 0.06, C.h + 0.84, C.z + 0.36).lerp(v2.set(this.eye.x - 0.24, this.eye.y + 0.1, this.eye.z - 0.02), f); pt(G.hero, u.x, u.y, u.z, (1.0 - 0.7 * f) * lum + 0.9 * this.grow + 0.012, 0xffc896, 3); } pt(G.near, C.x + 1.2, 2.6, C.z - 2.2, 0.5 + (this.fT > 0 ? 9 * lum : 0), 0x7fa4c0, 9); if (!this.foe) pt(G.maw, C.x - 1.4, 2.4, C.z + 1.6, 0.35, 0x8fb0c4, 7); else { G.maw.position.copy(this.kid.glim || this.kid.maw); G.maw.color.set(this.kid.D?.glow ?? 0xb87a5c); G.maw.intensity = 0.25 + this.kid.glow() * 0.4; G.maw.distance = 9; } }
    G.moon.intensity = 0.25; G.hemi.intensity = 0.16; G.focus.set(C.x, 0, C.z); G.own = null; this.fear += (0 - this.fear) * k(0.25); this.hurt *= exp(-dt * 1.8); const f = G.fx; f.fear = this.fear; f.hurt = this.hurt; f.fade = max(0, 1 - this.shut) * ss(0.05, 0.3, t); { const on = !this.foe && !(this.grow > 0.5 && sin(t * 41) * sin(t * 17.3) > 0.12); this.mains = (this.mains ?? 1) + ((on ? 1 : this.fT > 0 ? 0.62 : 0.3) - (this.mains ?? 1)) * k(on ? 22 : 30); } f.exp = U.uKin.value > 1.5 ? 0.8 * this.mains : 1.4;   // щупальца бьют по потолку: панели мигают и гаснут
    f.sat = 1; f.cold = 0; f.sense = 0; U.uSky.value.setRGB(0.05, 0.07, 0.1); for (const q of U.uPush.value) q.set(0, -99, 0, 1); { const u = G.mFog.uniforms; u.uDens.value = 0.07; u.uFog.value.setRGB(0.006, 0.009, 0.014); u.uSun.value.setRGB(0.012, 0.018, 0.03); u.uMawC.value.set(this.kid.D?.glow ?? 0xb87a5c); }
    if (this.lid !== this.lidWas) this.lids(this.lidWas = this.lid);
    // сердце стучит, пока ждёшь
    if (this.beat > 0) { this.bt -= dt; if (this.bt <= 0) { this.bt = 0.92 / this.beat; this.play('heart', null, { v: 0.9, wet: 0 }); this.kick = max(this.kick, 0.07); } } if (this.snd?.on) { const e = this.snd.ear; e.x = this.eye.x; e.y = this.eye.y; e.z = this.eye.z; c.getWorldDirection(v1); e.yaw = Math.atan2(v1.x, v1.z); e.pitch = -Math.asin(cl(v1.y, -1, 1)); this.snd.listen(L.buzz * this.lum, this.beat ? 1 : 0); } this.P?.update(dt);
  }
}
