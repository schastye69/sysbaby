// Садовник: человек в прорезиненном плаще. Под капюшоном нет лица - только темнота.
import * as THREE from '../vendor/three.min.js';
import { surf } from './gfx.js';
import { smin, cap, ell, n3, sculpt } from './sculpt.js';
import { GARDENER as G } from './config.js';
import { winter, bee } from './outfits.js';

const V = THREE.Vector3, PI = Math.PI;
// кость: родитель, позиция в мировой позе покоя
const RIG = {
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

const OUTFITS = { rain: shape, winter, bee };

function skin(g) {
  const p = g.attributes.position, si = new Uint8Array(p.count * 4), sw = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), W = [];
    NAMES.forEach((n, j) => {
      const side = n.endsWith('L') ? 1 : n.endsWith('R') ? -1 : 0; if (side && x * side < -0.015) return;
      const [a, b] = SEG[n]; let d = Math.max(0.004, cap(x, y, z, a, b, 0, 0));
      const isArm = /arm|fore|hand/.test(n), isLeg = /leg|shin|foot/.test(n);
      if (isArm && Math.abs(x) < 0.15) d += 0.3; const hip = y < 1.06 && Math.abs(x) < 0.34; if (isArm && (y < 0.8 || hip)) d += 1; if (!isArm && !hip && Math.abs(x) > 0.24 && y > 0.85) d += (Math.abs(x) - 0.24) * 5;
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
  const s = OUTFITS[outfit](), box = [[-0.62, -0.02, -0.36], [0.62, 1.84, 0.29]];
  const near = skin(sculpt(s.f, ...box, fine ? 0.0135 : 0.017, s.paint)), far = skin(sculpt(s.f, ...box, 0.034, s.paint));
  const lantern = lanternGeo();
  return (kits[outfit] = { near, far, tex, lantern });
}
function lanternGeo() {
  const pts = [[0, 0], [0.055, 0], [0.06, 0.02], [0.05, 0.03], [0.046, 0.04]].map((p) => new THREE.Vector2(...p));
  const base = new THREE.LatheGeometry(pts, 14), top = new THREE.LatheGeometry([[0.046, 0.15], [0.055, 0.155], [0.03, 0.19], [0.012, 0.2], [0, 0.2]].map((p) => new THREE.Vector2(...p)), 14);
  return { base, top, glass: new THREE.SphereGeometry(0.043, 12, 10).scale(1, 1.3, 1).translate(0, 0.095, 0), wire: new THREE.TorusGeometry(0.06, 0.004, 5, 20).translate(0, 0.15, 0) };
}

export class GardenerView {
  constructor(scene, look, tex, fine, outfit = 'rain') {
    const K = gardenerKit(tex, fine, outfit), c = new THREE.Color(look.coat).lerp(new THREE.Color(0x24231f), 0.35);
    this.mat = surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: outfit === 'bee' ? THREE.DoubleSide : THREE.FrontSide, normalMap: tex.cloth.normalMap, normalScale: new THREE.Vector2(0.7, 0.7), envMapIntensity: outfit === 'rain' ? 0.75 : 0.55 }), {
      uniforms: { uCoat: { value: c }, uGone: { value: 0 }, tCr: { value: tex.crease.normalMap }, tCo: { value: tex.crease.orm }, uWet: { value: { rain: 1, winter: 0.12, bee: 0.3 }[outfit] } }, vhead: 'attribute vec3 aD; varying vec3 vD,vBP,vBN;\n', vert: 'vD=aD; vBP=position; vBN=normal;', rim: 0.12, mute: 1,
      fhead: 'uniform sampler2D tCr,tCo; uniform float uWet; uniform vec3 uCoat; uniform float uGone; varying vec3 vD,vBP,vBN; float gh3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }\n',
      color: 'if(vD.z>.5){ vec2 nt=abs(fract(vec2(atan(vBP.z,vBP.x)*46.,vBP.y*190.))-.5); if(max(nt.x,nt.y)<.33) discard; } if(uGone>0.&&gh3(floor(vBP*70.))<uGone) discard; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uCoat*1.5,smoothstep(0.,.3,vD.y)); vec3 bn=abs(normalize(vBN)); float wx=smoothstep(.38,.62,bn.x/(bn.x+bn.z+.001)); vec2 cA=vBP.zy*1.55+.17,cB=vBP.xy*1.55; vec4 co=mix(texture2D(tCo,cB),texture2D(tCo,cA),wx); float isC=smoothstep(.02,.2,vD.y); vec4 cg=mix(texture2D(tCo,cB*2.9+.3),texture2D(tCo,cA*2.9+.3),wx); float hem=smoothstep(.85,.42,vBP.y), wetK=uWet*max(1.-smoothstep(.2,.55,co.g),hem*.7)*isC, gr=smoothstep(.62,.3,co.g*.6+cg.r*.4); diffuseColor.rgb*=mix(1.,.6,wetK)*mix(.7+.5*cg.r,(.66+.42*co.r)*(.7+.4*cg.r),isC); diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.33))*vec3(.86,.8,.7),.45*isC); diffuseColor.rgb*=1.-.4*gr*isC; float dust=isC*smoothstep(.5,.95,normalize(vBN).y+(cg.r-.5)*.5)*step(vBP.y,1.9); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.38,.45),dust*.55);',
      emit: 'vec3 crn=mix(texture2D(tCr,cB),texture2D(tCr,cA),wx).xyz*2.-1., crm=mix(texture2D(tCr,cB*2.9+.3),texture2D(tCr,cA*2.9+.3),wx).xyz*2.-1.; crn.xy=crn.xy*1.15+crm.xy*.75; vec3 tg=normalize((viewMatrix*vec4(-vWP.z+cameraPosition.z,0.,vWP.x-cameraPosition.x,0.)).xyz),bg=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); normal=normalize(normal+(tg*crn.x+bg*crn.y)*mix(.5,1.,isC)*(1.-dust*.7)*(1.-step(.5,vD.z))*step(.001,dot(diffuseColor.rgb,vec3(1.)))); roughnessFactor=clamp(mix(mix(vD.x,.82,isC*.75),.34,wetK),.12,1.);' });
    this.uni = null;
    const bones = [], by = {}; for (const n of NAMES) { const b = new THREE.Bone(), [p, x, y, z] = RIG[n]; b.position.set(x, y, z); if (p) { const q = RIG[p]; b.position.sub(new V(q[1], q[2], q[3])); by[p].add(b); } by[n] = b; bones.push(b); }
    this.b = by; this.root = new THREE.Group(); this.pivot = new THREE.Group(); this.root.add(this.pivot); this.pivot.add(by.hips); this.pivot.updateMatrixWorld(true);
    const skel = new THREE.Skeleton(bones); this.lod = [K.near, K.far].map((g, i) => { const m = new THREE.SkinnedMesh(g, this.mat); m.bind(skel); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.visible = !i; this.pivot.add(m); return m; });
    // фонарь на поясе
    const L = K.lantern, iron = GardenerView.iron ||= surf(new THREE.MeshStandardMaterial({ color: 0x2a2118, metalness: 0.85, roughness: 0.42 }), {});
    this.lan = new THREE.Group(); for (const g of [L.base, L.top, L.wire]) this.lan.add(new THREE.Mesh(g, iron)); this.flame = new THREE.Mesh(L.glass, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.2, 0.36) })); this.lan.add(this.flame); this.lan.position.set(0.21, -0.19, 0.04); by.hips.add(this.lan);
    this.p = { sp: 0, lean: 0, side: 0, air: 0, sneak: 0, act: 0, roll: 0, land: 0, look: 0 }; this.ph = Math.random() * 6; this.yaw = 0; this.prevYaw = 0; this.y = 0; this.sway = 0; this.swv = 0; scene.add(this.root);
  }
  // pose: {x,y,z,yaw,vx,vy,vz,ground,roll,sneak,acting,...}
  update(g, a, dt, cam, vis) {
    const L = (p, q) => p + (q - p) * a, P = this.p, k = (s) => 1 - Math.exp(-dt * s), R = this.root, b = this.b;
    this.root.visible = vis; if (!vis) return;
    const x = L(g.px, g.x), z = L(g.pz, g.z), yt = L(g.py, g.y); this.y += (yt - this.y) * (Math.abs(yt - this.y) > 0.6 ? 1 : k(g.ground ? 22 : 60));
    let dy = g.yaw - g.pyaw; if (dy > PI) dy -= 2 * PI; if (dy < -PI) dy += 2 * PI; this.yaw = g.pyaw + dy * a;
    R.position.set(x, this.y - (g.water ? 0.3 : 0), z); R.rotation.y = this.yaw;
    const v = Math.hypot(g.vx, g.vz), fw = v > 0.1 ? (g.vx * Math.sin(this.yaw) + g.vz * Math.cos(this.yaw)) / v : 1;
    let turn = this.yaw - this.prevYaw; if (turn > PI) turn -= 2 * PI; if (turn < -PI) turn += 2 * PI; this.prevYaw = this.yaw; turn = dt > 0 ? turn / dt : 0;
    P.sp += (v - P.sp) * k(14); P.side += (Math.max(-0.34, Math.min(0.34, -turn * 0.045 * Math.min(1, v / 5))) - P.side) * k(9); P.air += ((g.ground ? 0 : 1) - P.air) * k(18); P.sneak += ((g.sneak ? 1 : 0) - P.sneak) * k(11); P.act += ((g.acting > 0 ? 1 : 0) - P.act) * k(9); P.land += ((g.landT > 0 ? 1 : 0) - P.land) * k(24);
    const run = Math.min(1, P.sp / 9), mv = Math.min(1, P.sp / 2.2), sn = P.sneak, air = P.air, act = P.act;
    this.ph += dt * (P.sp * (1.02 + sn * 0.9) + (1 - mv) * 0) * 1.32 * Math.sign(fw || 1); const f = this.ph, t = performance.now() / 1000 + g.id;
    const set = (n, rx, ry = 0, rz = 0) => { const q = b[n]; q.rotation.set(rx, ry, rz); };
    const amp = (0.36 + run * 0.62) * mv * (1 - air), breath = Math.sin(t * 2.1) * 0.016;
    // таз: качание и приседание
    const crouch = sn * 0.27 + act * 0.2 + P.land * 0.13; b.hips.position.set(0, 0.95 - crouch + Math.abs(Math.cos(f)) * 0.055 * mv * (1 - air) * (0.4 + run) - 0.02 * run, 0);
    set('hips', 0.05 + run * 0.17 * mv + sn * 0.24 + act * 0.26, Math.sin(f) * 0.13 * mv, P.side + Math.sin(f) * 0.04 * mv);
    set('spine', 0.05 + run * 0.1 * mv + sn * 0.22 + act * 0.22 + breath, -Math.sin(f) * 0.15 * mv, 0); set('chest', 0.03 + run * 0.06 * mv + sn * 0.12 + act * 0.1 + breath * 1.5, -Math.sin(f) * 0.16 * mv, 0);
    const fear = g.fear || 0; set('head', -0.04 - run * 0.26 * mv - sn * 0.42 - act * 0.1 + Math.sin(t * 0.7) * 0.03, Math.sin(t * 0.53) * 0.22 * (1 - mv) + Math.sin(t * 3.1) * 0.1 * fear + P.look, 0);
    for (const [s, o, sg] of [['L', 0, 1], ['R', PI, -1]]) {
      const c = Math.sin(f + o), u = Math.max(0, Math.cos(f + o)), kn = 0.14 + u * (0.7 + run * 1.05) * mv;
      const th = -c * amp - 0.12 * mv - crouch * 2.15, sh = kn * (1 - air * 0.6) + crouch * 3.5;
      set('leg' + s, th * (1 - air) + air * (s === 'L' ? -0.95 : 0.12) - crouch * air, 0, sg * (0.02 + sn * 0.12)); set('shin' + s, sh * (1 - air) + air * (s === 'L' ? 1.25 : 0.75)); set('foot' + s, (-0.05 + u * 0.35 * mv - crouch * 1.25) * (1 - air) + air * 0.45);
      const as = c * (0.42 + run * 0.6) * mv * (1 - air), down = sg * (-0.5 + run * 0.1);   // опустить руки из позы покоя
      set('arm' + s, as * 0.95 + 0.06 - run * 0.1 - air * 0.75 - act * (1.02 + Math.sin(t * 9 + o) * 0.12) - sn * 0.25 - fear * 0.25, 0, down * (1 - air * 0.8) + sg * act * 0.18);
      set('fore' + s, -(0.22 + run * 1.15 * mv + Math.max(0, -c) * 0.25 * mv + sn * 0.6 + act * (0.62 + Math.sin(t * 9 + o) * 0.16) + air * 0.45 + fear * 0.6), 0, sg * (-0.1 - act * 0.2)); set('hand' + s, -0.15 - act * 0.3, 0, 0);
    }
    // кувырок: полный оборот вокруг центра тела в группировке
    const r = g.roll > 0 ? 1 - Math.max(0, g.roll) / G.rollTime : 0;
    if (r > 0) {
      const e = r * r * (3 - 2 * r), tk = Math.sin(Math.min(1, r * 1.15) * PI) ** 0.6; this.pivot.rotation.x = e * PI * 2; this.pivot.position.set(0, 0, 0); const c = 0.62; const s = Math.sin(e * PI * 2), q = Math.cos(e * PI * 2); this.pivot.position.set(0, c - c * q - tk * 0.2, -c * s);
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1; b['leg' + s].rotation.x = -2.0 * tk; b['shin' + s].rotation.x = 2.25 * tk; b['arm' + s].rotation.set(-1.25 * tk, 0, -sg * 0.35); b['fore' + s].rotation.x = -1.5 * tk; } b.spine.rotation.x = 0.62 * tk; b.chest.rotation.x = 0.55 * tk; b.head.rotation.x = 0.6 * tk;
    } else { this.pivot.rotation.x = 0; this.pivot.position.set(0, 0, 0); }
    // лежит: упал ничком, рука вперёд, фонарь гаснет
    if (g.lie) {
      const e = Math.min(1, g.lie / 0.55), q = e * e * (3 - 2 * e); this.pivot.rotation.x = 1.5 * q; this.pivot.position.set(0, 0.15 * q, -0.8 * q); b.hips.position.set(0, 0.95, 0);
      set('hips', 0, 0, 0.12 * q); set('spine', 0.06, 0.1, 0); set('chest', 0.05, 0.12, 0.05); set('head', -0.25, 0.75 * q, 0.1); set('legL', -0.42 * q, 0, 0.16); set('shinL', 0.85 * q, 0, 0); set('legR', 0.1, 0, -0.1); set('shinR', 0.14, 0, 0); set('footL', 0.7 * q, 0, 0); set('footR', 0.8 * q, 0, 0); set('armL', -2.5 * q, 0, -0.25 * q); set('foreL', -0.5, 0, 0); set('armR', 0.35 * q, 0, 0.35 * q); set('foreR', -0.9 * q, 0, 0);
    }
    // фонарь качается на своей пружине
    this.swv += (-this.sway * 90 - this.swv * 5 + (Math.sin(f * 2) * 14 * mv + turn * 1.5)) * dt; this.sway += this.swv * dt; this.sway = Math.max(-0.9, Math.min(0.9, this.sway)); this.lan.rotation.set(this.sway, 0, this.sway * 0.4);
    const fl = (0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3)) * (g.lie ? Math.max(0.03, 1 - g.lie / 7) * (Math.sin(t * 31) > 0.4 ? 0.5 : 1) : 1); this.flame.material.color.setRGB(3 * fl, 1.2 * fl, 0.34 * fl);
    const d = cam.position.distanceTo(R.position), near = d < 13; this.lod[0].visible = near; this.lod[1].visible = !near;
  }
}
