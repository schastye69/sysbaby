// Садовник: человек в прорезиненном плаще. Под капюшоном нет лица - только темнота.
import * as THREE from '../vendor/three.min.js';
import { surf } from './gfx.js';
import { smin, cap, ell, n3, sculpt, NEAR } from './sculpt.js';
import { GARDENER as G } from './config.js';
import { winter, bee } from './outfits.js';
import { Spring, Limb, Gait, cl, mix, ss, wrap } from './motion.js';
import { dangle } from './hold.js';
import * as BITE from './bite.js';
import * as MAUL from './maul.js';
import { dive, floored, collapse } from './moves.js';
import { Limp } from './limp.js';
import { world } from './sim.js';
import { SUITS, suitOf, suitMaterial, lining } from './hazmat.js';

const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI;
// кость: родитель, позиция в мировой позе покоя
export const RIG = {
  hips: [null, 0, 0.95, 0], spine: ['hips', 0, 1.08, 0], chest: ['spine', 0, 1.27, 0], head: ['chest', 0, 1.5, 0.01],
  armL: ['chest', 0.175, 1.42, 0], foreL: ['armL', 0.345, 1.2, -0.01], handL: ['foreL', 0.485, 0.99, 0.03],
  armR: ['chest', -0.175, 1.42, 0], foreR: ['armR', -0.345, 1.2, -0.01], handR: ['foreR', -0.485, 0.99, 0.03],
  legL: ['hips', 0.095, 0.92, 0], shinL: ['legL', 0.105, 0.5, 0.012], footL: ['shinL', 0.11, 0.09, -0.015],
  legR: ['hips', -0.095, 0.92, 0], shinR: ['legR', -0.105, 0.5, 0.012], footR: ['shinR', -0.11, 0.09, -0.015],
};
const NAMES = Object.keys(RIG);
const SEG = { // отрезок, вокруг которого кость держит кожу
  hips: [[0, 0.88, 0], [0, 1.02, 0]], spine: [[0, 1.04, 0], [0, 1.2, 0]], chest: [[0, 1.24, 0], [0, 1.42, 0]], head: [[0, 1.54, 0.01], [0, 1.7, 0]],
  armL: [[0.2, 1.4, 0], [0.33, 1.22, 0]], foreL: [[0.36, 1.18, 0], [0.47, 1.01, 0.02]], handL: [[0.5, 0.97, 0.03], [0.55, 0.87, 0.05]],
  armR: [[-0.2, 1.4, 0], [-0.33, 1.22, 0]], foreR: [[-0.36, 1.18, 0], [-0.47, 1.01, 0.02]], handR: [[-0.5, 0.97, 0.03], [-0.55, 0.87, 0.05]],
  legL: [[0.1, 0.84, 0], [0.105, 0.54, 0.01]], shinL: [[0.105, 0.46, 0.01], [0.11, 0.14, 0]], footL: [[0.11, 0.05, -0.02], [0.115, 0.04, 0.15]],
  legR: [[-0.1, 0.84, 0], [-0.105, 0.54, 0.01]], shinR: [[-0.105, 0.46, 0.01], [-0.11, 0.14, 0]], footR: [[-0.11, 0.05, -0.02], [-0.115, 0.04, 0.15]],
};

function shape() {
  const parts = (x, y, z) => {
    const ax = Math.abs(x), an = Math.atan2(z, x), low = Math.max(0, Math.min(1, (1.0 - y) / 0.5));
    // корпус и полы плаща
    let coat = smin(ell(x, y, z, [0, 1.3, -0.012], [0.2, 0.2, 0.135]), ell(x, y, z, [0, 1.05, 0], [0.165, 0.2, 0.125]), 0.12);
    coat = smin(coat, cap(ax, y, z, [0.06, 1.455, -0.01], [0.175, 1.415, -0.005], 0.062, 0.078), 0.07);
    const fold = Math.sin(an * 9 + n3(x * 3, y * 1.6, z * 3) * 3.4) * 0.5 + Math.sin(an * 17 + y * 3) * 0.22;
    const rw = 0.148 + low * 0.105 + fold * (0.004 + low * 0.017), rd = 0.116 + low * 0.1 + fold * (0.004 + low * 0.016), hemY = 0.44 + Math.sin(an * 3 + 1) * 0.02;
    const k = Math.hypot(x / rw, z / rd); let skirt = (k - 1) * Math.min(rw, rd) * 0.8; skirt = Math.max(skirt, y - 1.04, hemY - y); skirt = Math.max(skirt, -((k - 0.86) * Math.min(rw, rd)) - Math.max(0, y - 0.62) * 3);
    if (z > 0) skirt = Math.max(skirt, 0.012 + (y - 0.93) * 0.1 - ax);          // разрез спереди
    coat = smin(coat, skirt, 0.05);
    // рукава с заломами на локте
    const cr = Math.sin((y + ax * 0.6) * 74 + n3(x * 9, y * 9, z * 9) * 2.5) * 0.0048 * Math.exp(-((ax - 0.345) ** 2) * 90) + n3(x * 11, y * 11, z * 11) * 0.006;
    let arm = smin(cap(ax, y, z, [0.178, 1.41, -0.005], [0.345, 1.2, -0.012], 0.079, 0.062), cap(ax, y, z, [0.345, 1.2, -0.012], [0.472, 1.008, 0.024], 0.061, 0.058), 0.03) + cr;
    coat = smin(coat, arm, 0.045) + n3(x * 7, y * 5, z * 7) * 0.005;
    // пояс перетягивает талию
    const belt = Math.max(Math.abs(y - 1.035 + Math.sin(an * 2) * 0.006) - 0.02, (Math.hypot(x / 0.176, z / 0.143) - 1) * 0.14, -(Math.hypot(x / 0.15, z / 0.118) - 1) * 0.12);
    const strap = Math.max(Math.abs((x * 0.82 + (y - 1.24) * 0.62)) - 0.02, coat - 0.014, y - 1.47, 1.02 - y);
    // капюшон: низко надвинут, спереди пещера
    let hood = smin(ell(x, y, z, [0, 1.655, -0.012], [0.132, 0.155, 0.152]), ell(x, y, z, [0, 1.515, -0.018], [0.135, 0.085, 0.118]), 0.08);
    hood = smin(hood, ell(x, y, z, [0, 1.74, -0.06], [0.07, 0.07, 0.12]), 0.09) + Math.sin(y * 42 + ax * 20 + n3(x * 8, y * 8, z * 8) * 3) * 0.0032;
    hood = smin(hood, cap(ax, y, z, [0.02, 1.795, 0.085], [0.1, 1.68, 0.098], 0.018, 0.017), 0.03);
    const hole = ell(x, y, z, [0, 1.645, 0.15], [0.086, 0.122, 0.17]); hood = Math.max(hood, -hole);
    const dark = ell(x, y, z, [0, 1.64, -0.004], [0.094, 0.125, 0.1]);
    // пелерина на плечах
    let cape = Math.max((Math.hypot(x / (0.135 + (1.5 - y) * 0.62), z / (0.115 + (1.5 - y) * 0.42)) - 1) * 0.12, y - 1.49, 1.285 + Math.sin(an * 5) * 0.012 - y); cape += Math.sin(an * 11 + y * 9) * 0.0045;
    // сапоги, штаны, перчатки
    let boot = smin(cap(ax, y, z, [0.105, 0.4, 0.006], [0.11, 0.1, -0.012], 0.072, 0.055), ell(ax, y, z, [0.113, 0.052, 0.045], [0.052, 0.056, 0.135]), 0.05); boot = Math.max(Math.min(boot, Math.max(Math.hypot((ax - 0.105) / 1, z - 0.006) - 0.08, Math.abs(y - 0.4) - 0.014)), 0.002 - y);
    boot = Math.min(boot, Math.max(ell(ax, y, z, [0.113, 0.03, 0.045], [0.06, 0.05, 0.145]), y - 0.024, 0.002 - y));
    const leg = cap(ax, y, z, [0.093, 0.9, 0], [0.105, 0.42, 0.008], 0.088, 0.066);
    let hand = smin(ell(ax, y, z, [0.512, 0.935, 0.034], [0.036, 0.052, 0.045]), cap(ax, y, z, [0.485, 0.99, 0.028], [0.505, 0.95, 0.032], 0.04, 0.036), 0.03);
    for (let i = 0; i < 4; i++) { const q = (i - 1.5) * 0.021; hand = smin(hand, Math.min(cap(ax, y, z, [0.525, 0.905, 0.036 + q], [0.54, 0.868, 0.045 + q], 0.0135, 0.012), cap(ax, y, z, [0.54, 0.868, 0.045 + q], [0.53, 0.838, 0.052 + q], 0.012, 0.0105)), 0.012); }
    hand = smin(hand, cap(ax, y, z, [0.498, 0.93, 0.062], [0.492, 0.885, 0.088], 0.016, 0.0125), 0.014);
    const cuff = Math.max(cap(ax, y, z, [0.462, 1.024, 0.022], [0.484, 0.99, 0.027], 0.064, 0.062), -cap(ax, y, z, [0.462, 1.024, 0.022], [0.51, 0.95, 0.03], 0.048, 0.048));
    // сумка на бедре и скатка за спиной
    const bag = Math.hypot(Math.max(Math.abs(x + 0.2) - 0.035, 0), Math.max(Math.abs(y - 0.93) - 0.075, 0), Math.max(Math.abs(z + 0.02) - 0.085, 0)) - 0.024;
    const roll = Math.max(Math.hypot(y - 1.17, z + 0.175) - 0.062 + Math.sin(x * 60) * 0.002, ax - 0.17);
    const ties = Math.max(Math.hypot(y - 1.17, z + 0.175) - 0.069, Math.abs(ax - 0.1) - 0.012);
    return { coat, belt, strap, hood, dark, cape, boot, leg, hand, cuff, bag, roll, ties };
  };
  const f = (x, y, z) => { const p = parts(x, y, z); return Math.min(smin(smin(p.coat, p.cape, 0.018), p.hood, 0.02), p.belt, p.strap, p.dark, p.boot, p.leg, p.hand, p.cuff, p.bag, p.roll, p.ties); };
  // цвет, шероховатость, доля краски плаща, гладкость резины
  const paint = (x, y, z) => {
    const p = parts(x, y, z); let k = 'coat', m = 1e9; for (const q in p) if (p[q] < m) { m = p[q]; k = q; }
    const d = 0.72 + 0.4 * n3(x * 6, y * 6, z * 6) + 0.18 * n3(x * 23, y * 23, z * 23), mud = Math.max(0, 1 - (y - 0.02) / 0.62) * (0.55 + 0.45 * n3(x * 9, y * 7, z * 9));
    if (k === 'dark') return [0, 0, 0, 1, 0, 0];
    if (k === 'coat' || k === 'hood' || k === 'cape' || k === 'cuff') { const w = Math.max(0, d * (1 - mud * 0.75)); return [w * 0.75, w * 0.72, w * 0.68, 0.5 + mud * 0.4, 1 - mud * 0.5, 0]; }
    if (k === 'boot') return [0.022 + mud * 0.03, 0.022 + mud * 0.022, 0.02 + mud * 0.012, 0.32 + mud * 0.5, 0, 0];
    if (k === 'leg') return [0.03 * d, 0.028 * d, 0.026 * d, 0.95, 0, 0];
    if (k === 'hand') return [0.06 * d, 0.042 * d, 0.028 * d, 0.7, 0, 0];
    if (k === 'roll') return [0.07 * d, 0.062 * d, 0.045 * d, 0.95, 0, 0];
    return [0.055 * d, 0.032 * d, 0.018 * d, 0.62, 0, 0];
  };
  return { f, paint };
}

export const OUTFITS = { rain: shape, winter, bee };

export function skin(g) {
  const p = g.attributes.position, si = new Uint8Array(p.count * 4), sw = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), W = [];
    NAMES.forEach((n, j) => {
      const side = n.endsWith('L') ? 1 : n.endsWith('R') ? -1 : 0; if (side && x * side < -0.015) return;
      const [a, b] = SEG[n]; let d = Math.max(0.004, cap(x, y, z, a, b, 0, 0));
      const isArm = /arm|fore|hand/.test(n), isLeg = /leg|shin|foot/.test(n);
      if (isArm && Math.abs(x) < 0.15) d += 0.3; if (isArm && Math.abs(x) < 0.27 && y < 1.4) d += Math.max(0, d - 0.112) * 5;   // бок и ранец держатся за корпус, а не за руку
      const hip = y < 1.06 && Math.abs(x) < 0.34; if (isArm && (y < 0.8 || hip)) d += 1; if (!isArm && !hip && Math.abs(x) > 0.24 && y > 0.85) d += (Math.abs(x) - 0.24) * 5;
      if (n === 'head' && y < 1.5) d += (1.5 - y) * 3; if (n !== 'head' && y > 1.56) d += 1; if (n === 'chest' && y > 1.46) d += 0.05;
      if (isLeg && y > 0.86) d += 0.25; if (n === 'hips' && y < 0.86 && Math.abs(x) < 0.38) d = 0.05 + (0.86 - y) * 0.34; if (!isArm && Math.abs(x) > 0.42) d += 2;
      if (/shin/.test(n) && y > 0.44 && Math.hypot(x, z) > 0.17) d += 0.12;
      W.push([j, 1 / d ** 4]);
    });
    W.sort((a, b) => b[1] - a[1]); let s = 0; for (let k = 0; k < 4; k++) s += W[k]?.[1] || 0;
    for (let k = 0; k < 4; k++) { si[i * 4 + k] = W[k]?.[0] || 0; sw[i * 4 + k] = (W[k]?.[1] || 0) / s; }
  }
  g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return g;
}

const kits = {};
export function gardenerKit(tex, fine, outfit) {
  if (kits[outfit]) return kits[outfit];
  const s = OUTFITS[outfit](), box = [[-0.62, -0.09, -0.36], [0.62, 1.92, 0.29]];
  const near = skin(sculpt(s.f, ...box, fine ? 0.0135 : 0.017, s.paint)), far = skin(sculpt((x, y, z) => s.f(x, y, z) - 0.008, ...box, 0.034, s.paint));
  const lantern = lanternGeo();
  return (kits[outfit] = { near, far, tex, lantern, f: s.f });
}
function lanternGeo() {
  const pts = [[0, 0], [0.055, 0], [0.06, 0.02], [0.05, 0.03], [0.046, 0.04]].map((p) => new THREE.Vector2(...p));
  const base = new THREE.LatheGeometry(pts, 14), top = new THREE.LatheGeometry([[0.046, 0.15], [0.055, 0.155], [0.03, 0.19], [0.012, 0.2], [0, 0.2]].map((p) => new THREE.Vector2(...p)), 14);
  return { base, top, glass: new THREE.SphereGeometry(0.043, 12, 10).scale(1, 1.3, 1).translate(0, 0.095, 0), wire: new THREE.TorusGeometry(0.06, 0.004, 5, 20).translate(0, 0.15, 0) };
}

// маячок на поясе: плоский корпус, за матовым окошком светодиод
let BC; const beacon = () => (BC ||= { base: new THREE.BoxGeometry(0.052, 0.088, 0.024), top: new THREE.BoxGeometry(0.02, 0.1, 0.006).translate(0, 0.002, -0.015), glass: new THREE.BoxGeometry(0.03, 0.02, 0.004).translate(0, 0.022, 0.0125) });

export class GardenerView {
  constructor(scene, look, tex, fine, outfit = 'rain') {
    const hz = outfit === 'haz', K = hz ? suitOf(SUITS[0]) : gardenerKit(tex, fine, outfit), c = new THREE.Color(look.coat).lerp(new THREE.Color(0x24231f), 0.35);
    this.coat = c; this.outfit = outfit; this.cut = MAUL.cutter(); this.wound = BITE.wound(); this.gone = { value: 0 };   // укушенный чернеет и рассыпается, когда из него встаёт чудовище
    this.mat = hz ? suitMaterial(this.wound, this.cut, this.gone, K) : surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: outfit === 'bee' ? THREE.DoubleSide : THREE.FrontSide, normalMap: tex.cloth.normalMap, normalScale: new THREE.Vector2(0.7, 0.7), envMapIntensity: outfit === 'rain' ? 0.75 : 0.55 }), {
      uniforms: { ...this.wound, ...this.cut, uCoat: { value: c }, uGone: this.gone, tCr: { value: tex.crease.normalMap }, tCo: { value: tex.crease.orm }, uWet: { value: { rain: 1, winter: 0.12, bee: 0.3 }[outfit] } }, vhead: 'attribute vec3 aD; varying vec3 vD,vBP,vBN;\n', vert: 'vD=aD; vBP=position; vBN=normal;', rim: 0.12, mute: 1,
      fhead: BITE.HEAD + MAUL.HEAD + 'uniform sampler2D tCr,tCo; uniform float uWet; uniform vec3 uCoat; uniform float uGone; varying vec3 vD,vBP,vBN; float gh3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }\n',
      color: 'if(vD.z>.5){ vec2 nt=abs(fract(vec2(atan(vBP.z,vBP.x)*46.,vBP.y*190.))-.5); if(max(nt.x,nt.y)<.33) discard; } if(uGone>0.&&gh3(floor(vBP*70.))<uGone*1.5-.5) discard; diffuseColor.rgb*=1.-min(1.,uGone*1.8)*.93; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uCoat*1.5,smoothstep(0.,.3,vD.y)); vec3 bn=abs(normalize(vBN)); float wx=smoothstep(.38,.62,bn.x/(bn.x+bn.z+.001)); vec2 cA=vBP.zy*1.55+.17,cB=vBP.xy*1.55; vec4 co=mix(texture2D(tCo,cB),texture2D(tCo,cA),wx); float isC=smoothstep(.02,.2,vD.y); vec4 cg=mix(texture2D(tCo,cB*2.9+.3),texture2D(tCo,cA*2.9+.3),wx); float hem=smoothstep(.85,.42,vBP.y), wetK=uWet*max(1.-smoothstep(.2,.55,co.g),hem*.7)*isC, gr=smoothstep(.62,.3,co.g*.6+cg.r*.4); diffuseColor.rgb*=mix(1.,.6,wetK)*mix(.7+.5*cg.r,(.66+.42*co.r)*(.7+.4*cg.r),isC); diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.33))*vec3(.86,.8,.7),.45*isC); diffuseColor.rgb*=1.-.4*gr*isC; float dust=isC*smoothstep(.62,1.05,normalize(vBN).y+(cg.r-.5)*.9+(co.r-.5)*.7)*smoothstep(-.1,.6,dot(normalize(vNormal),(viewMatrix*vec4(0.,1.,0.,0.)).xyz))*(1.-.75*smoothstep(.21,.29,abs(vBP.x))*step(vBP.y,1.38)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.33,.39),dust*.5);' + BITE.COLOR + MAUL.COLOR,
      emit: 'vec3 crn=mix(texture2D(tCr,cB),texture2D(tCr,cA),wx).xyz*2.-1., crm=mix(texture2D(tCr,cB*2.9+.3),texture2D(tCr,cA*2.9+.3),wx).xyz*2.-1.; crn.xy=crn.xy*1.15+crm.xy*.75; vec3 tg=normalize((viewMatrix*vec4(-vWP.z+cameraPosition.z,0.,vWP.x-cameraPosition.x,0.)).xyz),bg=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); normal=normalize(normal+(tg*crn.x+bg*crn.y)*mix(.5,1.,isC)*(1.-dust*.7)*(1.-step(.5,vD.z))*step(.001,dot(diffuseColor.rgb,vec3(1.)))); roughnessFactor=clamp(mix(mix(vD.x,.82,isC*.75),.34,wetK),.12,1.);' + BITE.EMIT + MAUL.EMIT });
    this.uni = null;
    const bones = [], by = {}; for (const n of NAMES) { const b = new THREE.Bone(), [p, x, y, z] = RIG[n]; b.position.set(x, y, z); if (p) { const q = RIG[p]; b.position.sub(new V(q[1], q[2], q[3])); by[p].add(b); } by[n] = b; bones.push(b); }
    this.b = by; this.root = new THREE.Group(); this.pivot = new THREE.Group(); this.root.add(this.pivot); this.pivot.add(by.hips); this.pivot.updateMatrixWorld(true);
    const skel = new THREE.Skeleton(bones); this.lod = [K.near, K.far].map((g, i) => { const m = new THREE.SkinnedMesh(g, this.mat); m.bind(skel); m.castShadow = !!i; m.receiveShadow = true; m.frustumCulled = false; m.visible = !i; if (i) m.customDepthMaterial = MAUL.shade(this.cut); this.pivot.add(m); return m; });
    this.stump = new THREE.SkinnedMesh(K.near, MAUL.flesh()); this.stump.bind(skel); this.stump.frustumCulled = false; this.stump.receiveShadow = true; this.stump.visible = false; this.pivot.add(this.stump);
    if (hz) { this.suit = K.key; this.back = new THREE.SkinnedMesh(K.near, lining(this.cut)); this.back.bind(skel); this.back.frustumCulled = false; this.back.visible = false; this.pivot.add(this.back); }
    // фонарь на поясе
    const L = hz ? beacon() : K.lantern, iron = GardenerView.iron ||= surf(new THREE.MeshStandardMaterial({ color: 0x2a2118, metalness: 0.85, roughness: 0.42 }), {});
    this.lan = new THREE.Group(); for (const g of [L.base, L.top, L.wire]) if (g) this.lan.add(new THREE.Mesh(g, iron)); this.glow = hz ? [0.55, 2.1, 2.6] : [3, 1.2, 0.34]; this.flame = new THREE.Mesh(L.glass, new THREE.MeshBasicMaterial({ color: new THREE.Color(...this.glow) })); this.lan.add(this.flame); this.lan.position.set(hz ? 0.2 : 0.21, hz ? 0.02 : -0.19, hz ? 0.06 : 0.04); this.still = hz; by.hips.add(this.lan);
    this.p = { air: 0, sn: 0, act: 0, fear: 0, hurt: 0, back: false, turning: false, ex: 0, thr: 0 }; this.t = Math.random() * 60; this.yaw = this.hy = 0; this.y = 0; this.sway = 0; this.swv = 0; this.x = this.z = 0; this.hip = new V(); this.pC = new V(); this.pS = new V(); this.pH = new V(); this.qS = new Q(); this.qC = new Q();
    for (const n of ['head', 'hips']) by[n].rotation.order = 'YXZ'; this.head0 = by.head.position.y; this.sh0 = [by.armL.position.clone(), by.armR.position.clone()];
    this.legs = [new Limb(by.legL, by.shinL, by.footL), new Limb(by.legR, by.shinR, by.footR)]; this.arms = [new Limb(by.armL, by.foreL, by.handL, -1), new Limb(by.armR, by.foreR, by.handR, -1)];
    this.gait = new Gait((x, z, y) => { const M = world().map; return M.ground(x, z, 0.06, y + 0.42) - (M.water(x, z) && y < 0.12 ? 0.3 : 0); });
    this.s = { lf: new Spring(2.7, 0.72), ls: new Spring(2.7, 0.7), dip: new Spring(2.5, 0.52), up: new Spring(1.7, 1), dk: new Spring(1.35, 1), shift: new Spring(0.55, 1), gy: new Spring(3.4, 0.85), gp: new Spring(3.2, 0.9), aL: new Spring(5.2, 0.62), aR: new Spring(5.2, 0.62), eL: new Spring(4.6, 0.7), eR: new Spring(4.6, 0.7), tw: new Spring(3.8, 0.8) };
    this.vel = { x: 0, z: 0, lx: 0, lz: 0 }; this.gz = { next: 0, yaw: 0, pitch: 0, back: 0, hold: 0 }; this.sf = { next: 0, x: 0 }; this.fresh = true; this.hold = [{ w: 0, t: new V(), pole: new V(0, -0.8, -0.6) }, { w: 0, t: new V(), pole: new V(0, -0.8, -0.6) }]; this.o = {}; scene.add(this.root);
  }
  // другой костюм на том же человеке: сетки и карты общие, суставы и раны свои
  wear(key) { const K = suitOf(key); if (!K || this.suit === key) return; this.suit = key; this.lod[0].geometry = this.back.geometry = K.near; this.lod[1].geometry = K.far; this.mat.map = K.map; this.mat.normalMap = K.data; }
  // Свой глазами: тело без головы и рук видно камере, полная фигура остаётся только для теней
  mine(on, kit) {
    this.own = on; if (on && !this.fp && kit) { this.fp = new THREE.Group(); { const f = new THREE.SkinnedMesh(kit.body, kit.wear); f.bind(this.lod[0].skeleton, this.lod[0].bindMatrix); f.frustumCulled = false; f.receiveShadow = true; this.fp.add(f); } this.pivot.add(this.fp);
      // поднятая рука открывает пустую пройму: её закрывает плечо
      this.cap = ['L', 'R'].map((n) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.07, 0.085, 0.068), surf(new THREE.MeshStandardMaterial({ color: this.coat.clone().multiplyScalar(0.1), roughness: 1 }), {})); o.position.set(0, -0.015, 0); o.receiveShadow = true; o.visible = false; this.b['arm' + n].add(o); return o; }); }
    if (this.cap) for (const o of this.cap) o.visible = false;
    if (this.fp) this.fp.visible = on; this.lan.visible = true; this.lod[1].userData.only = on; this.lod[1].layers.mask = on ? 4 : 5;
  }
  // куда человек смотрит, когда никто не ведёт его взгляд: рывками, а в погоне через плечо
  gaze(g, dt, F, v, m) {
    const z = this.gz; z.next -= dt; const dx = m ? m.x - this.x : 0, dz = m ? m.z - this.z : 0, d = m && m.sleep <= 0 ? Math.hypot(dx, dz) : 99, to = wrap(Math.atan2(dx, dz) - F), chased = d < 15 && m.chasing;
    if (z.next <= 0) {
      if (chased && v > 3 && Math.abs(to) > 1.2) { z.back = z.back ? 0 : 1; z.next = z.back ? 0.32 + Math.random() * 0.3 : 0.7 + Math.random() * 1.1; z.yaw = z.back ? Math.sign(to) * 1.35 : 0; z.pitch = z.back ? -0.02 : 0.1; }
      else if (d < 13 && Math.abs(to) < 1.9 && Math.random() < 0.75) { z.yaw = to; z.pitch = -0.14; z.next = 0.4 + Math.random() * 0.8; z.back = 0; }
      else { z.back = 0; z.yaw = (Math.random() - 0.5) * (v > 2 ? 0.8 : 1.9); z.pitch = Math.random() * 0.3 - 0.06; z.next = (v > 2 ? 0.7 : 0.9) + Math.random() * 2.2; }
    }
    return z;
  }
  update(g, a, dt, cam, vis, env = NONE) {
    const L = (p, q) => p + (q - p) * a, P = this.p, k = (s) => 1 - Math.exp(-dt * s), R = this.root, b = this.b, S = this.s, G2 = this.gait, t = (this.t += dt), u = this.vel;
    if (g.grip) { MAUL.strip(this, null); R.visible = vis || this.own; BITE.place(this.wound, g); if (vis || this.own) { dangle(this, g, a, dt); if (this.cap) for (const o of this.cap) o.visible = this.own; this.lan.visible = this.own ? !!g.bot : true; this.shown(cam); } this.was = false; return; } if (this.cap?.[0].visible) for (const o of this.cap) o.visible = false; if (R.rotation.x || R.rotation.z) R.rotation.set(0, R.rotation.y, 0);
    BITE.place(this.wound, g); R.visible = vis; const x = L(g.px, g.x), z = L(g.pz, g.z), yt = L(g.py, g.y); const F = env.face ?? g.pyaw + wrap(g.yaw - g.pyaw) * a; this.yaw = F;
    if (!vis) { this.fresh = true; this.y = yt; this.x = x; this.z = z; return; }
    if (this.fresh || Math.hypot(x - this.x, z - this.z) > 2.5) { this.fresh = false; this.y = yt; this.hy = F; u.x = u.lx = g.vx; u.z = u.lz = g.vz; for (const q in S) S[q].set(0); P.air = 0; this.vy = 0; Object.assign(this.o, { x, z, y: yt, yaw: F, wide: 0.1, split: 0.05 }); G2.plant(this.o); }
    this.x = x; this.z = z; this.y += (yt - this.y) * (Math.abs(yt - this.y) > 0.6 ? 1 : k(g.ground ? 20 : 60));
    // скорость и «отставание» от неё: из отставания рождаются наклон на старте, торможение и вираж
    u.x += (g.vx - u.x) * k(18); u.z += (g.vz - u.z) * k(18); u.lx += (u.x - u.lx) * k(4.6); u.lz += (u.z - u.lz) * k(4.6);
    const v = Math.hypot(u.x, u.z), sF = Math.sin(F), cF = Math.cos(F), mv = ss(0.25, 1.6, v), duck = this.own ? (g.roll > 0 ? (S.dk.v = 0, S.dk.x = ss(0.4, 0.66, 1 - g.roll / G.rollTime)) : cl(S.dk.to(0, dt), 0, 1)) : 0, rolling = g.roll > 0 && !this.own, ground = g.ground && !rolling, hurt = (P.hurt += ((g.hurt ? 1 : 0) - P.hurt) * k(5)), fear = (P.fear += ((g.fear || 0) - P.fear) * k(4)), low = g.grab && g.grab.t < 0.3 ? cl((0.95 - (g.grab.y - g.y)) * 1.5, 0, 1.35) : 0, sn = Math.max(duck, P.sn += (Math.max(g.sneak ? 1 : 0, low) - P.sn) * k(low ? 11 : 8)), act = (P.act += ((g.acting > 0 ? 1 : 0) - P.act) * k(8)), air = (P.air += ((g.ground ? 0 : 1) - P.air) * k(g.ground ? 16 : 13));
    P.ex = cl(P.ex + dt * (v > 7.6 ? 0.16 : v > 4 ? 0.03 : -0.07), 0, 1); const dv = Math.atan2(u.x, u.z), dl = wrap(dv - F); if (mv > 0.3) P.back = Math.cos(dl) < (P.back ? 0.05 : -0.25);
    // таз смотрит туда, куда идут ноги, грудь - туда, куда человек; стоя ноги переступают, когда корпус уже не вывернуть
    let goal = this.hy; if (mv > 0.3) { goal = F + cl(P.back ? wrap(dl + PI) : dl, -1.2, 1.2) * 0.72; P.turning = false; } else { const q = Math.abs(wrap(F - this.hy)); if (q > 0.6) P.turning = true; if (q < 0.07) P.turning = false; if (P.turning) goal = F; }
    this.hy += wrap(goal - this.hy) * k(mv > 0.3 ? 12 : 6.5); const hy = this.hy, tw = cl(S.tw.to(wrap(F - hy), dt), -1.35, 1.35); R.position.set(x, this.y, z); R.rotation.y = hy;
    // удар о землю гасят колени
    if (g.ground && !this.gr) { S.dip.v -= Math.min(5.5, Math.abs(this.vy) * 0.85); S.up.set(0); Object.assign(this.o, { x, z, y: this.y, yaw: hy }); G2.plant(this.o); } if (!g.ground && this.gr && g.vy > 1.2 && !g.flung) S.up.v -= g.vy; this.gr = g.ground; this.vy = g.vy; const up = S.up.to(0, dt);
    const o = this.o; o.x = x; o.y = this.y; o.z = z; o.vx = u.x; o.vz = u.z; o.yaw = hy; o.crouch = sn; o.back = P.back; const run = G2.run * mv; o.wide = (this.own ? 0.125 : 0.105) + sn * 0.035 - run * 0.045 + fear * 0.02 * (1 - mv); o.split = (0.045 + sn * 0.13 + act * 0.1 + fear * 0.05) * (1 - mv); if (ground) G2.update(dt, o);
    const TAU = PI * 2, ph = G2.ph, c1 = Math.cos(TAU * ph) * mv * (1 - air), mid = TAU * (ph - G2.duty / 2), cm = Math.cos(mid) * mv * (1 - air), c2 = Math.cos(2 * mid) * mv * (1 - air), back = P.back ? -1 : 1;
    const breathe = Math.sin(this.br = (this.br || 0) + dt * mix(1.5, 6.2, Math.max(P.ex, fear * 0.7, hurt * 0.6))) * mix(0.012, 0.034, Math.max(P.ex, hurt * 0.7));
    const lagF = (u.x - u.lx) * sF + (u.z - u.lz) * cF, lagS = (u.x - u.lx) * cF - (u.z - u.lz) * sF, leanF = S.lf.to(cl(lagF * 0.062, -0.36, 0.42), dt), leanS = S.ls.to(cl(lagS * 0.058, -0.38, 0.38), dt), dip = cl(S.dip.to(0, dt), -0.44, 0.07);
    this.sf.next -= dt; if (this.sf.next <= 0) { this.sf.next = 2.5 + Math.random() * 4; this.sf.x = (Math.random() < 0.5 ? -1 : 1) * (0.018 + Math.random() * 0.026); } const shift = S.shift.to(this.sf.x * (1 - mv) * (1 - sn * 0.6), dt), limp = hurt * Math.max(0, -Math.cos(mid)) * mv;
    // опора рукой: тело ложится на руку, ноги подтянуты и уходят вбок от неё
    const V0 = g.vault, vs = V0 ? cl((V0.t + dt * a) / V0.T, 0, 1) : 0, vt = (P.vt = (P.vt || 0) + ((V0 ? ss(0, 0.3, vs) : 0) - (P.vt || 0)) * k(V0 ? 22 : 11)), vd = vt * 0.46; if (vd > 0.001) R.position.y -= vd;   // таз проходит над самым краем, а не на высоте роста
    // корпус
    const down = env.face !== undefined && !g.lie ? ss(-0.45, -1.15, env.pitch || 0) * (1 - run * 0.6) : 0; const trunk = duck * 0.35 + down * 0.06 + 0.045 + run * (0.05 + v * 0.0165) * back + leanF + sn * 0.6 + act * 0.16 + fear * 0.09 + hurt * 0.16 - air * 0.02 - dip * 0.75 + vt * 0.72 - (this.brace || 0) * 0.52, py = -c1 * mix(0.085, 0.17, run) * back, pr = cm * mix(0.055, 0.03, run) - shift * 1.2 - limp * 0.09, cy = c1 * mix(0.09, 0.24, run) * back, side = -leanS * (1 - air * 0.5) + vt * 0.12;
    const H = this.hip; H.set(cm * mix(0.026, 0.01, run) + shift + leanS * 0.4 - limp * 0.02, 0.925 - sn * 0.3 - run * 0.035 - act * 0.05 - fear * 0.03 + dip - limp * 0.045 + (c2 * mix(0.022, -0.033 + 0.012 * ss(6, 9, v), run)) + breathe * 0.05 - duck * 0.17, leanF * 0.34 - down * 0.13 - sn * 0.15 - act * 0.03 - hurt * 0.02);
    b.hips.rotation.set(trunk * 0.3, py, pr + side * 0.5); b.spine.rotation.set(trunk * 0.37 + breathe * 0.4, -py * 0.55 + (tw + cy) * 0.4, -pr * 0.6 + side * 0.25); b.chest.rotation.set(trunk * 0.33 - breathe, -py * 0.45 + (tw + cy) * 0.42, -pr * 0.35 + side * 0.25 - hurt * 0.07);
    const qH = b.hips.quaternion, T = this.T || (this.T = [new V(), new V()]), N = this.N || (this.N = [0, 0]), sy = Math.sin(hy), ch = Math.cos(hy);
    // стопы: из мира в пространство тела; в воздухе ноги поджаты, к земле вытягиваются
    const fall = cl(-g.vy / 7, 0, 1);
    for (let i = 0; i < 2; i++) {
      const f = G2.f[i], th = f.pitch, dx = f.x - x, dz = f.z - z, fy = wrap(f.yaw - hy), s1 = Math.sin(th), c = Math.cos(th), up = th >= 0 ? 0.09 * c + 0.115 * s1 : 0.09 * c - 0.05 * s1, zo = th >= 0 ? 0.115 + 0.09 * s1 - 0.115 * c : -0.05 + 0.09 * s1 + 0.05 * c; N[i] = fy;
      T[i].set(dx * ch - dz * sy + Math.sin(fy) * zo, f.y - this.y + up, dx * sy + dz * ch + Math.cos(fy) * zo);
      if (air > 0.01) { const w = Math.min(1, air * 1.15); q3.set(i ? -0.1 : 0.1, (i ? mix(0.26, 0.09, fall) : mix(0.5, 0.2, fall)) + 0.09, i ? mix(-0.36, -0.1, fall) : mix(0.24, 0.2, fall)); T[i].lerp(q3, w); }
      if (vt > 0.01) { q3.set(i ? -0.1 : 0.13, vd + (V0 ? mix(i ? 0.14 : 0.3, 0.12, ss(0.6, 1, vs)) : 0.1), V0 ? mix(i ? -0.3 : 0.12, i ? -0.05 : 0.3, ss(0.3, 0.9, vs)) : 0.1); T[i].lerp(q3, vt); }
    }
    // таз не выше, чем позволяет опорная нога
    for (let i = 0; i < 2; i++) { const f = G2.f[i]; if (f.up || air > 0.3) continue; q3.copy(this.legs[i].o).applyQuaternion(qH).add(H); const e = Math.hypot(T[i].x - q3.x, T[i].z - q3.z), top = T[i].y + Math.sqrt(Math.max(0.09, 0.684 - e * e)); if (q3.y > top) H.y -= q3.y - top; }
    this.hh = this.hh === undefined ? H.y : this.hh + (H.y - this.hh) * k(38); H.y = this.hh; H.y = Math.max(0.4, H.y + up); b.hips.position.copy(H);
    for (let i = 0; i < 2; i++) { const f = G2.f[i], fy = N[i], g1 = i ? -1 : 1; q3.set(Math.sin(fy * 0.6) + g1 * (0.05 + sn * 0.2), 0.12, Math.cos(fy * 0.6)); this.legs[i].reach(H, qH, T[i], q3); q4.set(mix(f.pitch, i ? 0.75 : 0.35, air), fy + g1 * 0.09, 0, 'YXZ'); this.legs[i].end(q5.setFromEuler(q4)); }
    // грудь и голова в пространстве тела: от них считаются руки и глаза
    this.pS.copy(b.spine.position).applyQuaternion(qH).add(H); this.qS.copy(qH).multiply(b.spine.quaternion); this.pC.copy(b.chest.position).applyQuaternion(this.qS).add(this.pS); this.qC.copy(this.qS).multiply(b.chest.quaternion); this.pH.copy(b.head.position).applyQuaternion(this.qC).add(this.pC);
    // руки: маятник отстаёт от плеч, локоть согнут тем сильнее, чем быстрее бег
    for (let i = 0; i < 2; i++) {
      const n = i ? 'R' : 'L', g1 = i ? -1 : 1, c = c1 * g1 * back, sw = S['a' + n].to(c * mix(0.4, 0.82, run) + 0.12 * run - fear * 0.35 - sn * 0.2 * mv, dt), el = S['e' + n].to(0.2 + run * 1.25 + Math.max(0, -c) * mix(0.45, 0.25, run) + sn * 0.7 + fear * 0.75 + air * 0.5, dt), fl = air * (0.5 + 0.5 * fall);
      b['arm' + n].position.copy(this.sh0[i]); b['arm' + n].position.y += Math.max(0, breathe) * 0.4 + fear * 0.022 + (air * 0.03 - dip * 0.05);
      b['arm' + n].rotation.set(sw + 0.05 - trunk * 0.55 * (1 - run) - air * 0.45, 0, g1 * (-0.52 + run * 0.09 + fl * 0.75 + Math.abs(leanS) * 0.5)); b['fore' + n].rotation.set(-el, 0, g1 * (-0.1 - 0.35 * run * Math.max(0, -c) - fear * 0.25)); b['hand' + n].rotation.set(-0.12 - run * 0.15, 0, g1 * 0.05);
    }
    // бросок банки: замах уже был, видно хлёст и проводку
    P.thr = g.throwCd > 0.02 ? 1 - g.throwCd / 0.6 : 0; if (P.thr > 0) { const e = P.thr, w = 1 - ss(0.6, 1, e), h = ss(0, 0.32, e); b.armR.rotation.x = mix(b.armR.rotation.x, mix(-2.75, -0.35, h), w); b.armR.rotation.z = mix(b.armR.rotation.z, 0.35 + h * 0.4, w); b.foreR.rotation.x = mix(b.foreR.rotation.x, mix(-1.5, -0.2, ss(0, 0.22, e)), w); }
    // руки по делу: лампа, вентиль, кокон, прижатая рана
    const f0 = g.focus; if (act > 0.02 && f0 && f0.k !== 'item') this.job = f0; for (let i = 0; i < 2; i++) this.hold[i].w = 0;
    if (act > 0.02 && this.job) {
      const J = this.job, ob = J.o, dx = ob.x - x, dz = ob.z - z, d = Math.hypot(dx, dz) || 1, r = Math.min(d - (J.k === 'pod' ? 0.55 : 0.12), 0.47), lx = (dx * ch - dz * sy) / d, lz = (dx * sy + dz * ch) / d, h = J.k === 'valve' ? cl((ob.y ?? 1) + 0.15 - this.y, 0.7, 1.4) : J.k === 'pod' ? 1.1 : 1.22;
      // скрутка проводов: пальцы сводят две жилы, крутят, отпускают и берут следующую пару
      if (J.k === 'mend') { const v = (g.knit || 0) * 6, c = Math.min(5, v | 0), f = v - c, grab = ss(0, 0.22, f) * (1 - ss(0.86, 1, f)), ux = ob.nz, uz = -ob.nx; for (let i = 0; i < 2; i++) { const g1 = i ? 1 : -1, hd = this.hold[i], a = t * 7.5 + i * PI, u = ((c % 3) - 1) * 0.11 + g1 * (0.035 + (1 - grab) * 0.09) + Math.cos(a) * 0.014 * grab, out = 0.2 + (1 - grab) * 0.09 + Math.sin(a * 2) * 0.006, px = ob.x + ob.nx * out + ux * u - x, pz = ob.z + ob.nz * out + uz * u - z; hd.t.set(px * ch - pz * sy, (c < 3 ? 1.56 : 1.36) + Math.sin(a) * 0.014 * grab - (1 - grab) * 0.05 - R.position.y, px * sy + pz * ch); hd.w = act; } }
      else for (let i = 0; i < 2; i++) { const g1 = i ? -1 : 1, q = t * (J.k === 'pod' ? 8.5 : J.k === 'valve' ? 5 : 4.2), hd = this.hold[i]; const wv = J.k === 'pod' ? (i ? Math.sin(q) * 0.09 : 0.02) : Math.sin(q + i * PI) * 0.1, wh = J.k === 'pod' ? (i ? Math.cos(q * 0.5) * 0.12 - 0.05 : 0.17) : Math.cos(q + i * PI) * 0.1; hd.t.set(lx * r + lz * (0.12 * g1 + wv), h + wh, lz * r - lx * (0.12 * g1 + wv)); hd.w = act; }
    }
    if (g.slap) {   // ладонью по кнопке с ходу
      const s = g.slap, i = g.hold || (s.x - x) * ch - (s.z - z) * sy > 0.12 ? 0 : 1, h = this.hold[i], dx = s.x - x, dz = s.z - z, d = Math.hypot(dx, dz) || 1, q = Math.min(d - 0.1, 0.62) / d; h.t.set((dx * ch - dz * sy) * q, s.y - this.y + 0.04, (dx * sy + dz * ch) * q); h.w = Math.max(h.w, ss(0, 0.13, s.t) * (1 - ss(0.22, 0.42, s.t))); }
    if (V0) {   // ладонь на самом краю стола: там же, где он в мире. На ней держится вес
      const w = ss(0, 0.12, vs) * (1 - ss(0.74, 0.98, vs)), A = this.vp || (this.vp = [0, 1].map(() => ({ p: new V(), f: new V(), n: new V(0, -1, 0), K: 'open' })));
      for (let i = 0; i < 2; i++) { const r = i ? 1 : -1, px = V0.x + V0.dx * 0.1 - V0.dz * 0.2 * r, pz = V0.z + V0.dz * 0.1 + V0.dx * 0.2 * r, h = this.hold[i], dx = px - x, dz = pz - z; A[i].p.set(px, V0.h + 0.035, pz); A[i].f.set(V0.dx - V0.dz * 0.3 * -r, 0, V0.dz + V0.dx * 0.3 * -r).normalize(); A[i].on = w > 0.02; if (A[i].on) { h.t.set(dx * ch - dz * sy, V0.h + 0.05 - R.position.y, dx * sy + dz * ch); h.w = Math.max(h.w, w); } } }
    if (g.watch) { const w = ss(0, 0.5, g.watch.t); for (let i = 0; i < 2; i++) { const h = this.hold[i], r = 0.46; h.t.set((i ? -0.2 : 0.2), 0.9 - this.y + g.y, r); h.w = Math.max(h.w, w * 0.95); } }   // ладони на пульте
    if (hurt > 0.02 && act < 0.5) { const h = this.hold[1]; q3.set(-0.08, -0.22, 0.17).applyQuaternion(this.qC).add(this.pC); h.t.copy(q3); h.w = Math.max(h.w, hurt * (0.9 - run * 0.35) * (1 - air)); }
    for (let i = 0; i < 2; i++) { const h = this.hold[i]; if (h.w > 0.01) { q3.set(i ? -0.75 : 0.75, -0.8, -0.35); this.arms[i].reach(this.pC, this.qC, h.t, q3, h.w); } }
    // взгляд: голова держит горизонт, что бы ни делал корпус
    const total = b.hips.rotation.x + b.spine.rotation.x + b.chest.rotation.x, chest = hy + py + b.spine.rotation.y + b.chest.rotation.y; let ly, lp; if (env.face !== undefined) { ly = S.gy.x = wrap(F - chest); lp = S.gp.x = -(env.pitch || 0); } else { const z1 = this.gaze(g, dt, F, v, env.m), J = act > 0.4 && this.job ? wrap(Math.atan2(this.job.o.x - x, this.job.o.z - z) - F) : null; ly = S.gy.to(cl(wrap(F + (J ?? z1.yaw) - chest), -1.25, 1.25), dt); lp = S.gp.to(J === null ? z1.pitch : 0, dt); }
    b.head.position.y = this.head0 + breathe * 0.34; b.head.rotation.set(cl(lp - total + breathe * 0.4 + fear * 0.05, -1, 0.85), ly, cl(-side * 0.7 - ly * 0.08, -0.4, 0.4));
    const rl = rolling ? 1 - Math.max(0, g.roll) / G.rollTime : 0; this.pivot.rotation.set(0, 0, 0); this.pivot.position.set(0, 0, 0);
    if (rolling) dive(this, rl, wrap(Math.atan2(u.x, u.z) - hy), t); else if (this.was) { Object.assign(o, { x, z, y: this.y }); G2.plant(o); S.dip.v -= 1.5; } this.was = rolling;
    MAUL.strip(this, g.lie ? g.maul : null); this.lay = g.lie ? 0 : floored(this, g, dt, t); if (g.lie) { const L = this.limp ||= new Limp(); if (!L.free) { collapse(this, g.lie, g.maul, !!g.hang); if (g.hang) { const d = g.hang - 0.95 - g.y - 4.9 * g.lie * g.lie; if (d > 0) R.position.y += d; } } L.step(this, g.lie, dt, !!g.hang); } else if (this.limp?.on) this.limp.reset(); if (g.fit > 0) this.fit(g.fit, t);
    // фонарь качается на своей пружине
    this.swv += (-this.sway * 90 - this.swv * 5 + (Math.sin(TAU * 2 * ph) * 15 * mv + leanF * 60)) * dt; this.sway = cl(this.sway + this.swv * dt, -0.9, 0.9); if (this.still) this.lan.rotation.set(0, 1.15, 0); else this.lan.rotation.set(this.sway - trunk * 0.3, 0, this.sway * 0.4 - side);
    const fl = (0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3)) * (g.lie ? Math.max(0.03, 1 - g.lie / 7) * (Math.sin(t * 31) > 0.4 ? 0.5 : 1) : 1); this.flame.material.color.setRGB(this.glow[0] * fl, this.glow[1] * fl, this.glow[2] * fl); this.lan.visible = (this.own ? !!g.bot : this.gone.value < 0.55) && !this.lan.userData.gone;
    this.shown(cam);
  }
  // какую сетку показать: свою, подробную или простую
  shown(cam) {
    this.lod[1].visible = true; if (this.own) { this.lod[0].visible = false; return; } const near = !this.off && cam.position.distanceTo(this.root.position) < NEAR.m, only = near || !!this.off; this.lod[0].visible = near; { const f = this.lod[1]; if (f.userData.only !== only) { f.userData.only = only; f.layers.mask = only ? 4 : 5; } }   // off - за краем кадра: от него нужна только тень
      // тень всегда от простой сетки: разницы не видно, а вершин вчетверо меньше
  }
  // укушенного ломает: спина выгибается дугой, руки и ноги бьются сами по себе
  fit(w, t) {
    const b = this.b, j = (f, p) => Math.sin(t * f + p) * Math.sin(t * f * 0.37 + p * 2.3) * w, a = Math.max(0, Math.sin(t * 5.1)) * w; b.hips.position.y += a * 0.07; b.spine.rotateX(-0.42 * a + j(31, 0) * 0.1); b.chest.rotateX(-0.4 * a + j(27, 1) * 0.14); b.head.rotateX(-0.6 * a + j(37, 2) * 0.26); b.head.rotateZ(j(23, 3) * 0.32);
    b.armL.rotateX(j(29, 4) * 0.55); b.armR.rotateX(j(33, 5) * 0.55); b.foreL.rotateX(-0.5 * a + j(41, 6) * 0.5); b.foreR.rotateX(-0.5 * a + j(38, 7) * 0.5); b.legL.rotateX(j(26, 8) * 0.28); b.legR.rotateX(j(24, 9) * 0.28); b.shinL.rotateX(Math.abs(j(35, 1)) * 0.6); b.shinR.rotateX(Math.abs(j(32, 2)) * 0.6);
  }
  // где сейчас глаза, в мире
  eye(out, up = 0.135, fwd = 0.1) { this.b.head.updateWorldMatrix(true, false); return out.set(0, up, fwd).applyMatrix4(this.b.head.matrixWorld); }
}
const NONE = {}, q3 = new V(), q4 = new THREE.Euler(), q5 = new THREE.Quaternion(), UP = new V(0, 1, 0), ZED = new V(0, 0, 1);
