// Свои руки и тело, какими их видно из глаз: перчатки с суставами, рукава, куртка, ноги, фонарик, банка соли, нож.
import { potGeo, potMat } from './things.js';
import * as THREE from '../vendor/three.min.js';
import { surf } from './gfx.js';
import { fold, lods } from './sculpt.js';
import { LINES, FAN, PARTS, build, flip } from './ownshape.js';
import { Spring, cl, mix, ss } from './motion.js';
import { GARDENER as GR } from './config.js';
import * as BITE from './bite.js';
import * as MAUL from './maul.js';

const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, { max, min, abs, hypot, sin, cos, exp } = Math;
// ---- картинки: их заранее испёк tools/bake.mjs. Цвет обычный, данные четырьмя серыми четвертями: наклон по u и v, шероховатость, материал (0 ткань, 0.5 кожа, 1 металл)
const img = (n) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = () => no(new Error(n)); i.src = new URL(`../own/${n}.webp`, import.meta.url).href; });
const flat = (r, g, b, a, srgb) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
const finish = (t, an, wrap) => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = an; t.flipY = false; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
function quads(i, k, an, wrap) {
  const w = i.width / 2, h = i.height / 2, W = Math.round(w * k), H = Math.round(h * k), c = document.createElement('canvas'), out = new Uint8Array(W * H * 4); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
  for (let q = 0; q < 4; q++) { x.drawImage(i, (q & 1) * w, (q >> 1) * h, w, h, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data; for (let p = 0, e = W * H; p < e; p++) out[p * 4 + q] = d[p * 4]; } return finish(new THREE.DataTexture(out, W, H), an, wrap);
}
function paint(i, k, an) { let s = i; if (k < 1) { s = document.createElement('canvas'); s.width = Math.round(i.width * k); s.height = Math.round(i.height * k); const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, s.width, s.height); } const t = new THREE.Texture(s); t.colorSpace = THREE.SRGBColorSpace; return finish(t, an); }
const TILE = {}, CLOTH = { rain: ['leather', 'linen'], winter: ['knit', 'wool'], bee: ['linen', 'linen'] }, SIZE = { leather: 0.05, linen: 0.068, wool: 0.069, knit: 0.067 };
const kits = {};
export async function ownKit(outfit, q) {
  if (kits[outfit]) return kits[outfit]; const small = q.tex < 1024 ? 0.5 : 1, an = q.aniso, pause = () => new Promise((r) => setTimeout(r));
  const tile = (n) => (TILE[n] ||= img('t-' + n).then((i) => quads(i, small, an, true), () => flat(128, 128, 128, 128))), atlas = async (a, k, o = outfit) => { try { const [c, d] = await Promise.all([img(`${o}-${a}-c`), img(`${o}-${a}-d`)]); return [paint(c, k, an), quads(d, k, an)]; } catch (e) { console.warn('одежда не загрузилась:', e.message); return [flat(70, 62, 50, 255, true), flat(128, 128, 200, 0)]; } };
  const [h, b, pr, lea, c0, c1] = await Promise.all([atlas('h', 1), atlas('b', small), (TILE.props ||= atlas('p', 1, 'props')), tile('leather'), tile(CLOTH[outfit][0]), tile(CLOTH[outfit][1])]), [G, S, L, C] = PARTS(outfit), made = []; for (const p of [G, S, L, C]) { made.push([build(p), p.cell, p.key]); await pause(); }
  const [g, s, l, c] = made, sw = [0, 1, 2, 3, 7, 8, 9, 4, 5, 6, 13, 14, 15, 10, 11, 12], other = (o) => { const m = flip(o), a = m.attributes.skinIndex.array; for (let i = 0; i < a.length; i++) a[i] = sw[a[i]]; return m; };
  const fine = [0, 1.45, 2.2, 2.6], thin = (o) => lods(o[0], (n) => fold(o[0], o[1] * fine[n], o[0].userData.src), true); for (const o of made) o[0].userData.src = o[0].index.array.slice();
  // спины своей не видно: сзади куртка не рисуется
  { const P = c[0].attributes.position.array, S = c[0].userData.src, I = []; for (let t = 0; t < S.length; t += 3) { const [a, b, d] = [S[t], S[t + 1], S[t + 2]]; if ((P[a * 3 + 2] + P[b * 3 + 2] + P[d * 3 + 2]) / 3 > -0.045 || P[a * 3 + 1] > 1.36) I.push(a, b, d); } c[0].userData.src = new Uint32Array(I); }
  const right = flip(g[0]); right.userData.src = right.index.array.slice(); thin(g); thin([right, g[1]]);
  const list = [s, [other(s[0]), s[1], s[2]], l, [other(l[0]), l[1], l[2]], c], body = merge(list.map((o) => o[0])); for (const o of list) o[0].userData.src ||= o[0].index.array.slice();
  const far = { sleeve: [1.3, 1.9, 2.5, 3], leg: [1.35, 2.2, 3, 3.4], coat: [1.2, 1.5, 1.8, 2.2] }; const skirt = body.userData.skirt = {}, cut = (n) => { const I = []; let at = 0, from = 0; for (const [o, cell, k] of list) { if (k === 'coat') from = I.length; const J = fold(o, cell * far[k][n], o.userData.src); for (const j of J) I.push(j + at); at += o.attributes.position.count; } skirt[I.length] = from; return I; }; body.setIndex(cut(0)); lods(body, cut, true);
  if (!TILE.torch) { const t = build(PARTS('props')[0]); t.userData.src = t.index.array.slice(); lods(t, (n) => fold(t, 0.0019 * fine[n], t.userData.src), true); TILE.torch = t; }
  return (kits[outfit] = { gloves: [g[0], right], cell: g[1], body, torch: TILE.torch, prop: cloth(pr, lea, lea, 'leather', NONE), hand: cloth(h, lea, c0, CLOTH[outfit][0], NONE), rotten: (x) => cloth(h, lea, c0, CLOTH[outfit][0], NONE, x), wear: cloth(b, lea, c1, CLOTH[outfit][1], MINE) });
}
function merge(list) {
  const g = new THREE.BufferGeometry(), I = []; let at = 0; for (const o of list) { for (const j of o.userData.src || o.index.array) I.push(j + at); at += o.attributes.position.count; }
  for (const k in list[0].attributes) { const p = list[0].attributes[k], m = new p.array.constructor(at * p.itemSize); let n = 0; for (const o of list) { m.set(o.attributes[k].array, n); n += o.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(m, p.itemSize)); } g.setIndex(I); return g;
}
// Отсвет своего же фонарика от того, что он освещает: общий на обе руки и тело
const BNC = { uBnc: { value: new THREE.Color(0, 0, 0) }, uBd: { value: new THREE.Vector3(0, -1, 0) } };
// свой укус: один на всю одежду; у перчаток и вещей его нет
const MINE = { ...BITE.wound(), ...MAUL.cutter() }, NONE = { ...BITE.wound(), ...MAUL.cutter() };
const cloth = ([map, data], lea, clo, name, bite, x = {}) => surf(new THREE.MeshStandardMaterial({ map, normalMap: data, roughness: 0.8, envMapIntensity: 0.7 }), {
  uniforms: { tLea: { value: lea }, tClo: { value: clo }, uKt: { value: new THREE.Vector2(1 / SIZE.leather, 1 / SIZE[name]) }, ...BNC, ...bite, ...x.uniforms }, vhead: (x.vhead || '') + 'attribute vec2 aK; varying vec2 vMt; varying vec3 vBP;\n', vert: 'vMt=uv*aK; vBP=position;' + (x.vert || ''), rim: 0.05, mute: 1, ownNormal: true,
  fhead: (x.fhead || '') + BITE.HEAD + MAUL.HEAD + 'uniform sampler2D tLea,tClo; uniform vec2 uKt; uniform vec3 uBnc,uBd; varying vec2 vMt; varying vec3 vBP;\n', color: BITE.COLOR + MAUL.COLOR,
  emit: `{ vec4 oD=texture2D(normalMap,vNormalMapUv); float lea=smoothstep(.2,.4,oD.a),met=smoothstep(.72,.95,oD.a); vec4 dt=mix(texture2D(tClo,vMt*uKt.y),texture2D(tLea,vMt*uKt.x),lea);
    vec2 on=oD.xy*2.-1.; on+=(dt.xy*2.-1.)*mix(.85,.75,lea)*(1.-met); normal=normalize(tbn*vec3(on*1.15,sqrt(max(.08,1.-dot(on,on)))));
    roughnessFactor=clamp(oD.b+(dt.w-.5)*.45*(1.-met),.2,1.); metalnessFactor=met*.75; float lu=1.+(dt.z-.5)*mix(1.1,.65,lea)*(1.-met); diffuseColor.rgb*=mix(lu,1.,min(1.,biS*1.6)); ${BITE.EMIT} ${MAUL.EMIT}
    vec3 nB=inverseTransformDirection(normal,viewMatrix); totalEmissiveRadiance+=diffuseColor.rgb*uBnc*(.25+.75*max(0.,dot(nB,uBd))); }\n` + (x.emit || ''),
});

// позы пальцев: сгибы трёх фаланг у четырёх пальцев и у большого
export const POSE = {
  calm: [[0.24, 0.38, 0.22], [0.32, 0.46, 0.26], [0.4, 0.52, 0.3], [0.44, 0.56, 0.32], [0.12, 0.16, 0.2]],
  grip: [[0.72, 1.12, 0.62], [0.95, 1.2, 0.72], [1.06, 1.24, 0.76], [1.12, 1.28, 0.78], [0.3, 0.28, 0.3]],
  fist: [[1.28, 2.25, 1.1], [1.42, 2.12, 1], [1.5, 2, 1], [1.55, 1.95, 0.9], [0.74, 0.55, 0.42]],
  hook: [[0.3, 0.62, 0.34], [0.32, 0.66, 0.36], [0.34, 0.68, 0.38], [0.38, 0.7, 0.4], [0.2, 0.15, 0.1]],
  rim: [[0.42, 0.5, 0.3], [0.46, 0.52, 0.3], [0.48, 0.54, 0.32], [0.5, 0.58, 0.34], [0.35, 0.25, 0.2]],
  hang: [[0.36, 0.5, 0.28], [0.46, 0.58, 0.32], [0.54, 0.64, 0.36], [0.58, 0.68, 0.38], [0.14, 0.2, 0.22]],
  wide: [[0.2, 0.52, 0.42], [0.24, 0.54, 0.44], [0.27, 0.56, 0.46], [0.3, 0.58, 0.46], [0.02, 0.3, 0.36]],
  jar: [[0.42, 0.72, 0.5], [0.46, 0.74, 0.52], [0.48, 0.76, 0.54], [0.52, 0.78, 0.54], [0.12, 0.42, 0.42]],
  open: [[0.04, 0.12, 0.08], [0.08, 0.14, 0.1], [0.1, 0.18, 0.1], [0.14, 0.2, 0.12], [-0.18, 0.02, 0.05]],
  pinch: [[0.62, 0.75, 0.35], [0.7, 0.85, 0.4], [0.82, 1.0, 0.5], [0.9, 1.05, 0.55], [0.35, 0.35, 0.3]],
};
const q1 = new Q(), q2 = new Q(), a = new V(), b = new V(), c = new V(), m4 = new THREE.Matrix4(), F = new V(), Rt = new V(), Up = new V(), Fh = new V(), U1 = new V(), F2 = new V(), W2 = new V(), qr = new Q(), DEG = PI / 180;
// ориентация кисти: куда смотрят пальцы и куда ладонь
const face = (out, fing, palm, side) => { b.copy(fing).normalize().negate(); a.copy(palm).multiplyScalar(-side).addScaledVector(b, -b.dot(palm) * -side).normalize(); c.crossVectors(a, b); return out.setFromRotationMatrix(m4.makeBasis(a, b, c)); };

// соль в банке и бумажка на ней
const cnv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
let GS, LB; const grain = () => (GS ||= (() => { const t = cnv(256, 256, (x, w) => { const d = x.createImageData(w, w); for (let i = 0; i < w * w; i++) { const v = 150 + Math.random() * 60 + (Math.random() < 0.06 ? 45 : 0) - (Math.random() < 0.08 ? 70 : 0); d.data.set([v, v, v * 1.01, 255], i * 4); } x.putImageData(d, 0, 0); }); t.repeat.set(3, 2); return t; })());
const label = () => (LB ||= cnv(256, 128, (x, w, h) => { x.fillStyle = '#a8977a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${60 + Math.random() * 40},${40 + Math.random() * 25},20,${Math.random() * 0.09})`; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, Math.random() * 26, Math.random() * 9, Math.random() * 3, 0, 7); x.fill(); } x.strokeStyle = 'rgba(40,24,12,.55)'; x.lineWidth = 2; x.strokeRect(9, 9, w - 18, h - 18); x.fillStyle = 'rgba(26,18,14,.86)'; x.font = 'italic 700 62px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(w / 2, h / 2 + 3); x.rotate(-0.045); x.fillText('Соль', 0, 0); x.restore(); }));

// та же перчатка впятеро проще: чужие руки за столом и тени от своих
export const plain = (K, i) => ((K.plain ||= [])[i] ||= (() => { const s = K.gloves[i], g = new THREE.BufferGeometry(); for (const k in s.attributes) g.setAttribute(k, s.attributes[k]); g.setIndex(fold(s, K.cell * 2.3, s.userData.src)); return g; })());
// кисть со своими костями: i - 0 левая, 1 правая. Нужна и рукам перед глазами, и девяти рукам за столом жребия
export function palmOf(K, i, mat = K.hand, easy = false) {
    const root = new THREE.Bone(), s = i ? -1 : 1, bones = [root]; LINES.forEach((L, k) => { let p = root; for (let n = 0; n < 3; n++) { const o = new THREE.Bone(); if (!n) { o.position.set(L.P[0][0] * s, L.P[0][1], L.P[0][2]); if (L.th) { const y = a.set(-L.d[0] * s, -L.d[1], -L.d[2]).clone(), x = new V(0.42 * s, 0.35, 0.84).addScaledVector(y, -new V(0.42 * s, 0.35, 0.84).dot(y)).normalize(); if (i) x.negate(); const z = new V().crossVectors(x, y); o.userData.q = new Q().setFromRotationMatrix(m4.makeBasis(x, y, z)); } else { o.userData.q = new Q().setFromAxisAngle(new V(1, 0, 0), -FAN[k]); } o.quaternion.copy(o.userData.q); } else o.position.set(0, -L.l[n - 1], 0); p.add(o); bones.push(o); p = o; } });
    const wr = new THREE.Bone(); root.add(wr); bones.push(wr); root.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones), mesh = new THREE.SkinnedMesh(easy ? plain(K, i) : K.gloves[i], mat); mesh.bind(sk, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.add(root);
    return { root, bones, mesh, s, wr, cur: POSE.calm.map((q) => q.slice()), sp: [new Spring(3.6, 0.78), new Spring(3.6, 0.78), new Spring(3.2, 0.82)], q: new Q(), on: false };
}
export { face, LINES };

export class Own {
  constructor(scene, outfit, tex) {
    const K = this.kit = kits[outfit]; this.outfit = outfit; this.view = null;
    this.h = [0, 1].map((i) => palmOf(K, i));
    const iron = surf(new THREE.MeshStandardMaterial({ color: 0x747a70, metalness: 0.35, roughness: 0.38, envMapIntensity: 1.8 }), {}), lathe = (P, n = 26) => new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(...p)), n).rotateX(PI / 2);
    // фонарик: корпус с насечкой, раструб, стекло
    this.lamp = new THREE.Group(); this.lamp.add(new THREE.Mesh(K.torch, K.prop)); this.glass = new THREE.Mesh(new THREE.CircleGeometry(0.0188, 24).translate(0, 0, 0.0765), new THREE.MeshBasicMaterial({ color: 0xffffff })); this.lamp.add(this.glass);
    this.jar = new THREE.Group(); { const G = new THREE.MeshStandardMaterial({ color: 0x9fb2be, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.34, envMapIntensity: 2.4, depthWrite: false }), sa = surf(new THREE.MeshStandardMaterial({ map: grain(), color: 0x8f979c, roughness: 0.9 }), {}), P = [[0, 0], [0.03, 0], [0.034, 0.004], [0.034, 0.07], [0.026, 0.083], [0.023, 0.09], [0.025, 0.093]]; const up = (P2) => new THREE.LatheGeometry(P2.map((p) => new THREE.Vector2(...p)), 26).translate(0, -0.045, 0); const s = new THREE.Mesh(up([[0, 0.003], [0.031, 0.003], [0.0318, 0.055], [0.022, 0.061], [0, 0.058]]), sa), g = new THREE.Mesh(up(P), G), cork = new THREE.Mesh(up([[0, 0.112], [0.019, 0.112], [0.021, 0.108], [0.0205, 0.084], [0, 0.084]]), surf(new THREE.MeshStandardMaterial({ map: tex.bark?.map || null, color: 0xc79f70, roughness: 0.9 }), {})); g.renderOrder = 5; this.jar.add(s, cork, g);
      const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.0345, 0.0345, 0.034, 20, 1, true, -0.95, 1.9).translate(0, -0.006, 0), surf(new THREE.MeshStandardMaterial({ map: label(), roughness: 0.95, side: THREE.DoubleSide }), {})), tw = surf(new THREE.MeshStandardMaterial({ color: 0x6b5233, roughness: 1 }), {}); lb.rotation.y = 1.75; this.jar.add(lb); for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.0265 - i * 0.0006, 0.0012, 5, 26), tw); o.rotation.x = PI / 2 + 0.03 * (i - 1); o.position.y = 0.0385 + i * 0.0021; this.jar.add(o); } this.jar.rotation.x = PI / 2; }
    this.knife = new THREE.Group(); { const B = new THREE.Shape(); B.moveTo(0, -0.011); B.lineTo(0.075, -0.011); B.quadraticCurveTo(0.108, -0.008, 0.124, 0.008); B.lineTo(0, 0.0085); const bl = new THREE.ExtrudeGeometry(B, { depth: 0.0018, bevelEnabled: true, bevelSize: 0.0014, bevelThickness: 0.0007, bevelSegments: 1 }).translate(0, 0, -0.0009).rotateY(-PI / 2); this.knife.add(new THREE.Mesh(bl, iron), new THREE.Mesh(lathe([[0, -0.1], [0.011, -0.1], [0.0135, -0.09], [0.0115, -0.05], [0.0135, -0.006], [0.0125, 0], [0, 0]], 14), surf(new THREE.MeshStandardMaterial({ map: tex.bark?.map || null, color: 0x5a3a24, roughness: 0.65 }), {}))); this.knife.children[0].position.z = 0; }
    for (const o of [this.lamp, this.jar, this.knife]) { o.traverse((q) => { q.frustumCulled = false; }); }
    // рукоять лежит в ладони наискось: от основания мизинца к указательному
    const rod = new V(0, -0.58, 0.815).normalize(), rq = new Q().setFromUnitVectors(new V(0, 0, 1), rod); this.lamp.quaternion.copy(rq); this.lamp.position.set(-0.0255, -0.078, 0.002).addScaledVector(rod, 0.012); this.h[0].root.add(this.lamp); this.rod = rod;
    this.pot = new THREE.Group(); this.pot.add(new THREE.Mesh(potGeo(), potMat())); this.pot.children[0].frustumCulled = false; this.pot.position.set(0.055, -0.09, 0.075); this.pot.quaternion.setFromEuler(new THREE.Euler(1.3, 0, 0)); this.h[1].root.add(this.pot);
    this.jar.position.set(0.044, -0.088, 0.03); this.jar.quaternion.setFromEuler(new THREE.Euler(PI / 2 - 0.12, 0, 0)); this.h[1].root.add(this.jar); this.knife.quaternion.copy(rq); this.knife.position.set(0.0245, -0.078, 0.002).addScaledVector(rod, 0.055); this.h[1].root.add(this.knife);
    this.aim = [new Spring(3, 0.72), new Spring(3, 0.72)]; this.lag = [new Spring(3.4, 0.66), new Spring(3.4, 0.66)]; this.py = null; this.beam = { p: new V(), d: new V(0, 0, 1) }; this.near = 0; this.jarK = 0; this.lampK = 0; this.potK = 0; this.rdy = 0; this.m = { hs: -1, a: 1, a1: 1, x: 0, y: 0, x1: 0, y1: 0, fid: 4, cool: 0, tap: 0, kick: 0, was: false }; this.show(false);
  }
  show(v) { this.on = v; for (const h of this.h) h.mesh.visible = v; if (this.view) this.view.mine(v, this.kit); }
  attach(view) { if (this.view === view) return; if (this.view) this.view.mine(false); this.view = view; for (const h of this.h) h.mesh.removeFromParent(); if (view) { view.b.handL.add(this.h[0].mesh); view.b.handR.add(this.h[1].mesh); this.py = null; } }
  // после тела и камеры: руки тянутся к точкам перед глазами. wall 0..1 - насколько близко стена
  // see - человек поднёс руки к глазам и осматривает их
  update(g, dt, cam, yaw, pitch, wall, t, torch, see = 0) {
    BITE.place(MINE, g); if (this.mk !== (g.lie ? g.maul || null : null)) { this.mk = g.lie ? g.maul || null : null; MAUL.aim(MINE, this.mk); this.h.forEach((h, i) => { h.mesh.scale.setScalar(MAUL.lack(this.mk, i) ? 0.0001 : 1); }); } const v = this.view, R = v.root, G = v.gait, P = v.p, vel = hypot(v.vel.x, v.vel.z), mv = ss(0.3, 1.6, vel) * (1 - P.air), run = G.run * mv, ph = G.ph * PI * 2, rl = g.roll > 0 ? 1 - g.roll / GR.rollTime : 0, roll = rl > 0, fly = roll ? ss(0.02, 0.16, rl) * (1 - ss(0.42, 0.52, rl)) : 0, down = roll ? ss(0.4, 0.5, rl) * (1 - ss(0.58, 0.68, rl)) : 0, tucked = roll ? ss(0.58, 0.68, rl) * (1 - ss(0.84, 1, rl)) : 0, k = (s) => 1 - Math.exp(-dt * s);
    if (this.py === null) { this.py = yaw; this.pp = pitch; for (const q of this.aim) q.set(0); } let dy = yaw - this.py; dy = Math.atan2(sin(dy), cos(dy)); const dp = pitch - this.pp; this.py = yaw; this.pp = pitch; const ly = this.lag[0], lp = this.lag[1]; ly.x = cl(ly.x - dy * 0.5, -0.4, 0.4); lp.x = cl(lp.x - dp * 0.5, -0.3, 0.3); ly.to(0, dt); lp.to(0, dt);
    const p2 = pitch * (pitch < 0 ? 0.6 : 0.8) + lp.x * 0.5, y2 = yaw + ly.x * 0.5, cp = cos(p2), eye = cam.position; F.set(sin(y2) * cp, sin(p2), cos(y2) * cp); Rt.set(-cos(y2), 0, sin(y2)); Up.crossVectors(Rt, F); this.near += (Math.max(wall, v.brace || 0) - this.near) * k(v.brace > 0.05 ? 22 : 9); const nr = this.near, pot = (this.potK += ((g.hold?.k === 'pot' && P.thr <= 0 ? 1 : 0) - this.potK) * k(10)), jar = (this.jarK += (((g.jar > 0 || g.hold) && P.thr <= 0 ? 1 : 0) - this.jarK) * k(10)), lamp = (this.lampK += ((g.torch ? 1 : 0) - this.lampK) * k(10)), grab = g.grab || (g.slap ? { t: g.slap.t * 1.15, x: g.slap.x, y: g.slap.y, z: g.slap.z, hand: g.hold ? 0 : 1, got: false, slap: true } : null), gk = grab ? ss(0, 0.2, grab.t) * (1 - ss(0.3, 0.58, grab.t)) : 0, act = P.act, job = act > 0.05 ? v.job : null, sn = P.sn, thr = P.thr, iq = qr.copy(R.quaternion).invert(); Fh.set(sin(y2), 0, cos(y2));
    // каждый шаг чуть другой; на старте и торможении кисти отстают от тела; перехват фонарика; удар по погасшему фонарю
    const M = this.m; const hs = Math.floor(G.ph * 2); if (hs !== M.hs) { M.hs = hs; M.a1 = 0.82 + Math.random() * 0.36; M.x1 = (Math.random() - 0.5) * 0.016; M.y1 = (Math.random() - 0.5) * 0.014; } M.a += (M.a1 - M.a) * k(6); M.x += (M.x1 * mv - M.x) * k(5); M.y += (M.y1 * mv - M.y) * k(5);
    const lgF = v.s.lf.x, lgS = v.s.ls.x, d1 = sin(t * 0.73) * 0.6 + sin(t * 1.31 + 1) * 0.4, d2 = sin(t * 0.61 + 2) * 0.6 + sin(t * 1.17) * 0.4, still = 1 - mv * 0.7; M.fid -= dt; if (M.fid < 0) M.fid = 5 + Math.random() * 7; const fd = 1 - M.fid / 1.1;
    M.cool -= dt; if (torch < 0.3 && g.torch?.on && M.cool < 0 && run < 0.25 && !(g.jar > 0) && act < 0.1 && thr <= 0 && !g.lie && P.air < 0.2) { M.tap = 0.0001; M.cool = 5; } if (M.tap > 0) { M.tap += dt / 0.95; if (M.tap >= 1) M.tap = 0; } const tp = M.tap > 0 ? ss(0, 0.22, M.tap) * (1 - ss(0.72, 1, M.tap)) : 0, hit = tp > 0.5 ? max(0, sin((M.tap - 0.25) * PI * 4.4)) : 0; if (hit > 0.92 && !M.was) { M.kick = 1; } M.was = hit > 0.92; M.kick *= Math.exp(-dt * 16);
    const rdy = (this.rdy += (max(P.fear, g.chased ? 1 : 0) - this.rdy) * k(3)), breath = sin(v.br) * mix(0.004, 0.012, P.ex), br2 = sin(v.br - 0.5) * mix(0.004, 0.012, P.ex), dip = v.s.dip.x * 0.5, c1 = cos(ph), c2 = cos(ph * 2 - G.duty * PI * 2), look = ss(-0.35, -1.1, pitch);
    // в кувырке глаза оказываются внутри куртки: её не рисуем
    { const B = this.kit.body; B.setDrawRange(0, rl > 0.06 || v.rk > 0.35 ? B.userData.skirt[B.index.count] : Infinity); }
    for (let i = 0; i < 2; i++) {
      // sw - мах руки: +1 впереди всего. Рука идёт накрест с ногами: левая впереди, когда впереди правая стопа
      const h = this.h[i], s = i ? 1 : -1, sw = (i ? c1 : -c1) * mv, bare = !i && lamp < 0.5, own = (!i && !bare) || (i && jar > 0.5 && !job), side = i || bare;   // вправо +, вперёд +
      const A = M.a, wk = mv * (1 - run), jr = i && jar > 0.5, ex = P.ex || 0, hop = -abs(c2) * 0.5 + 0.25;
      // руки перед глазами: пустые - только когда страшно, у стены или есть дело; фонарь и ноша - всегда, с согнутым локтем. Ноша на бегу прижата к груди
      let x = side ? s * (jr ? mix(0.19, 0.14, run) : mix(0.19, 0.145, rdy)) : -0.17, y = side ? (jr ? mix(-0.31, -0.36, run) : mix(-0.3, -0.24, rdy)) : -0.265, z = side ? (jr ? mix(0.29, 0.2, run) : mix(0.3, 0.28, rdy)) : 0.29, w = 1, pose = side ? POSE.calm : POSE.grip;
      x += c1 * 0.011 * wk * A + M.x * (1 - run) + s * look * (own ? 0.03 : 0.075) - lgS * 0.09 + d1 * 0.004 * still * (side ? 1 : 0.8);
      y += (-abs(c2) * 0.011 + sw * 0.012) * wk * A + (i ? br2 : breath) + dip + (jr ? hop * 0.06 * run * A : 0) - look * 0.03 + d2 * 0.0035 * still;
      z += sw * 0.03 * wk + (jr ? sw * 0.02 * run : 0) - lgF * 0.13 + d1 * d2 * 0.004 * still; y += P.air * 0.05 * (side ? 1 : 0.5); z -= sn * 0.02; y += sn * 0.025; if (P.fear > 0.05 && side) { y += P.fear * 0.03 * (1 - run); x += sin(t * 31) * 0.0016 * P.fear; } if (!i && P.fear > 0.05) y += sin(t * 27) * 0.0011 * P.fear; if (!i) { x += M.kick * -0.02; y += M.kick * -0.012; }
      x += s * nr * 0.02; z -= nr * 0.15; y -= nr * 0.05; if (side && !own && (mv < 0.4 || v.brace > 0.2) && nr > 0.2) { y += nr * 0.12; z += nr * 0.07; pose = POSE.open; } if (side && !own && rdy < 0.5 && nr < 0.2) pose = run > 0.35 ? POSE.fist : POSE.hang; if (i && jar > 0.4) { pose = pot > 0.4 ? POSE.wide : POSE.jar; y += 0.03; } if (i && P.hurt > 0.3 && !job && jar < 0.5 && run < 0.7) { x = 0.05; y = -0.36; z = 0.19; pose = POSE.calm; }
      const fing = h.fd || (h.fd = new V()), palm = h.pd || (h.pd = new V());
      if (!side) { fing.copy(F).multiplyScalar(0.77).addScaledVector(Rt, 0.5 + d2 * 0.03 * still + c1 * 0.03 * wk + M.kick * 0.2).addScaledVector(Up, -0.2 + sw * run * 0.2 + d1 * 0.03 * still - lgF * 0.25); palm.copy(Up).multiplyScalar(0.72).addScaledVector(Rt, 0.42).addScaledVector(F, -0.25); }
      else if (i && jar > 0.4) { fing.copy(F).multiplyScalar(0.72).addScaledVector(Rt, -0.62).addScaledVector(Up, 0.12); palm.copy(Rt).multiplyScalar(-0.8).addScaledVector(F, -0.6).addScaledVector(Up, 0.1); }
      else if (pose === POSE.open) { fing.copy(Up).multiplyScalar(0.8).addScaledVector(F, 0.5).addScaledVector(Rt, -0.12 * s); palm.copy(F).multiplyScalar(0.9).addScaledVector(Up, -0.35).addScaledVector(Rt, -0.15 * s); }
      else { fing.copy(F).multiplyScalar(0.55).addScaledVector(Rt, -s * 0.3 + d1 * 0.05 * still).addScaledVector(Up, 0.75); palm.copy(Rt).multiplyScalar(-0.6 * s).addScaledVector(F, 0.6).addScaledVector(Up, -0.25); }
      if (job && job.o) {   // руки идут к настоящему предмету, а не к середине экрана
        const o = job.o, pod = job.k === 'pod', kn = job.k === 'valve', q = t * (pod ? 9 : 4.6); c.set(o.x, (o.y ?? 0) + (pod ? 1.2 : kn ? 0.15 : 1.3), o.z); const hx = c.x - eye.x, hz = c.z - eye.z, d = hypot(hx, hz) || 1, rr = min(d - (pod ? 0.6 : 0.12), 0.46), hh = cl(c.y - eye.y, -0.55, -0.18), sx = hz / d, sz = -hx / d;   // sx,sz - влево от предмета
        const cr = pod ? (i ? sin(q) * 0.05 : 0) : cos(q + i * PI) * 0.055, cu = pod ? (i ? cos(q) * 0.06 - 0.02 : 0.08) : sin(q + i * PI) * 0.055, off = (i ? -1 : 1) * (i ? 0.075 : 0.14); a.set(eye.x + hx / d * rr + sx * (off + cr), eye.y + hh + cu, eye.z + hz / d * rr + sz * (off + cr)).sub(eye); const jx = a.dot(Rt), jy = a.dot(Up), jz = a.dot(F); x = mix(x, jx, act * (side ? 1 : 0.55)); y = mix(y, jy, act * (side ? 1 : 0.5)); z = mix(z, jz, act * (side ? 1 : 0.4)); if (bare) { pose = POSE.pinch; fing.copy(F).multiplyScalar(0.85).addScaledVector(Rt, 0.35 + sin(q + 2) * 0.3).addScaledVector(Up, 0.1); palm.copy(Rt).multiplyScalar(0.6).addScaledVector(Up, -0.75); } if (i) { pose = pod ? POSE.grip : POSE.pinch; if (pod) { fing.copy(F).multiplyScalar(0.77).addScaledVector(Rt, -0.5).addScaledVector(Up, -0.35 + sin(q) * 0.2); palm.copy(Up).multiplyScalar(0.5).addScaledVector(Rt, -0.7); } else { fing.copy(F).multiplyScalar(0.85).addScaledVector(Rt, -0.35 + sin(q) * 0.3).addScaledVector(Up, 0.1); palm.copy(Rt).multiplyScalar(-0.6).addScaledVector(Up, -0.75 + cos(q) * 0.3); } }
      }
      if (i && thr > 0) { const e = thr, u = ss(0, 0.26, e), bk = ss(0.45, 1, e); x = mix(mix(0.2, -0.05, u), x, bk); y = mix(mix(0.12, -0.3, u), y, bk); z = mix(mix(0.22, 0.5, sin(min(1, e * 2.6) * PI * 0.62)), z, bk); pose = e < 0.6 ? POSE.open : POSE.calm; fing.copy(F).multiplyScalar(0.9).addScaledVector(Up, mix(0.9, -0.7, u) * (1 - bk)).addScaledVector(Rt, -0.35); palm.copy(Up).multiplyScalar(-0.7).addScaledVector(Rt, -0.4).addScaledVector(F, 0.3 * (1 - bk)); }
      if (i && tp > 0.001) { const L = this.h[0].sp; x = mix(x, L[0].x + 0.185 - hit * 0.065, tp); y = mix(y, L[1].x - 0.012, tp); z = mix(z, L[2].x + 0.02, tp); if (tp > 0.3) { pose = POSE.open; fing.copy(F).multiplyScalar(0.62).addScaledVector(Rt, -0.7).addScaledVector(Up, 0.32); palm.copy(Rt).multiplyScalar(-0.9).addScaledVector(Up, -0.35); } }
      if (gk > 0.001 && i === grab.hand) {   // тянется к самой вещи; на полпути обратно она уже в пальцах
        a.set(grab.x - eye.x, grab.y - eye.y, grab.z - eye.z); const d = a.length() || 1, r = min(d - 0.05, 0.64) / d; a.multiplyScalar(r); const jx = a.dot(Rt), jy = a.dot(Up) + 0.05, jz = a.dot(F); x = mix(x, jx, gk); y = mix(y, jy, gk); z = mix(z, jz, gk); if (grab.slap) pose = POSE.open; else if (!grab.got) pose = grab.t < 0.2 ? POSE.open : i ? POSE.jar : POSE.grip; b.set(grab.x - eye.x, grab.y - eye.y, grab.z - eye.z).normalize(); fing.lerp(b, gk * 0.85); palm.lerp(c.copy(Rt).multiplyScalar(-s * 0.8).addScaledVector(Up, -0.35), gk * 0.7); }
      if (see > 0.01 && !roll && !job) { const e = see * (1 - mv * 0.6), tn = sin(t * 1.5 + i * 0.9) * 0.3; x = mix(x, s * (i ? 0.085 : 0.1), e); y = mix(y, side ? -0.1 : -0.15, e); z = mix(z, side ? 0.4 : 0.38, e); if (side) pose = POSE.calm; c.copy(Rt).multiplyScalar(-s * 0.5).addScaledVector(Up, 0.62).addScaledVector(F, 0.5); fing.lerp(c, e); c.copy(F).multiplyScalar(-0.62).addScaledVector(Up, 0.35 + tn).addScaledVector(Rt, s * -0.35); palm.lerp(c, e); }
      if (roll) {   // прыжок рыбкой: руки вытянуты вперёд, ладони принимают пол, локти прижаты к груди, на выходе кисти снова впереди
        x = mix(x, s * 0.13, fly); y = mix(y, -0.13 + (i ? 0.02 : 0), fly); z = mix(z, 0.56, fly); if (fly > 0.3 && down < 0.3) { pose = side ? POSE.open : POSE.grip; fing.copy(F).addScaledVector(Rt, -s * 0.12).addScaledVector(Up, 0.12); palm.copy(Up).multiplyScalar(-1).addScaledVector(F, 0.35); }
        c.set(sin(yaw) * 0.4 + s * -cos(yaw) * 0.17, 0, cos(yaw) * 0.4 + s * sin(yaw) * 0.17); c.y = R.position.y + 0.06 - eye.y; x = mix(x, c.dot(Rt), down); y = mix(y, c.dot(Up), down); z = mix(z, c.dot(F), down); x = mix(x, s * 0.1, tucked); y = mix(y, -0.2, tucked); z = mix(z, 0.24, tucked);
        if (down > 0.3) { pose = side ? POSE.open : POSE.grip; c.set(sin(yaw), 0, cos(yaw)); fing.copy(c).multiplyScalar(0.85).addScaledVector(Rt, -s * 0.45); fing.y -= 0.12; palm.set(0, -1, 0); } else if (tucked > 0.3) pose = side ? POSE.fist : POSE.grip; }
      const HP = (g.grip || g.hid) && v.hp ? v.hp[i] : g.vault && v.vp?.[i].on ? v.vp[i] : null; if (HP) {   // руки там, куда их привело тело: на чужой лапе, на полу, у рта
        a.copy(HP.p).sub(eye); x = a.dot(Rt); y = a.dot(Up); z = a.dot(F); if (!h.held) { h.held = true; h.off = [h.sp[0].x - x, h.sp[1].x - y, h.sp[2].x - z]; } const o = h.off, e = k(g.hid?.k === 'crate' ? 17 : g.vault ? 26 : 9); for (let n = 0; n < 3; n++) o[n] -= o[n] * e; x += o[0]; y += o[1]; z += o[2]; fing.copy(HP.f); palm.copy(HP.n); const full = i ? jar > 0.5 : lamp > 0.5; pose = full ? (i ? (pot > 0.4 ? POSE.wide : POSE.jar) : POSE.grip) : HP.K === 'fist' ? POSE.grip : HP.K === 'hook' ? POSE.hook : HP.K === 'rim' ? POSE.rim : HP.K === 'claw' ? POSE.wide : HP.K === 'limp' ? POSE.calm : POSE.open; h.sp[0].set(x); h.sp[1].set(y); h.sp[2].set(z); } else h.held = false;
      if (h.fresh) { h.sp[0].set(x); h.sp[1].set(y); h.sp[2].set(z); h.fresh = false; } const fast = i && (thr > 0 || act > 0.5 || tp > 0) || gk > 0 && i === grab.hand || roll ? 3 : run > 0.4 ? 2 : 1; for (let n = 0; n < fast; n++) { h.sp[0].to(x, dt / fast * (fast > 2 ? 2.4 : fast > 1 ? 1.7 : 1)); h.sp[1].to(y, dt / fast * (fast > 2 ? 2.4 : fast > 1 ? 1.7 : 1)); h.sp[2].to(z, dt / fast * (fast > 2 ? 2.4 : fast > 1 ? 1.7 : 1)); } x = h.sp[0].x; y = h.sp[1].x; z = h.sp[2].x;
      // Рука от плеча. Пустая всегда: в покое висит, на шаге качается, на бегу локоть согнут под прямым углом и работает плечо. С фонарём - только на бегу и вполсилы. Дело, страх, стена, кувырок возвращают её к точке перед глазами
      const hurtR = i && P.hurt > 0.3 && run < 0.7, laid = v.lay > 0.05, busy = HP || laid || roll || job || hurtR || g.lie || (i && thr > 0) || (gk > 0 && i === grab.hand), fkT = busy ? 0 : (own ? (i ? 0 : run) : (1 - rdy * (1 - run) * 0.9) * (1 - nr * (1 - run))) * (1 - see) * (1 - (i ? tp : tp * 0.6));
      h.fk = (h.fk ?? 0) + (fkT - (h.fk ?? 0)) * k(busy ? 22 : 9); const fk = h.fk;
      if (fk > 0.004) {
        const lm = own && !i, amp = (0.93 + (A - 1) * 0.35) * (1 - 0.3 * max(P.hurt || 0, ex * 0.6)), spr = ss(7, 8.8, vel), up = Math.sign(sw) * Math.pow(abs(sw), 0.8) * amp;
        let th = lm ? 22 + 24 * up : mix(1 + (3 + 18 * up) * mv, 3 + (54 + 6 * spr) * up - 4 * ex, run), al = lm ? 90 - 9 * up : mix(mix(159, 146 - 11 * sw, mv), 94.5 - 14 * sw, run), be = lm ? 0.1 : mix(0.09, 0.14 - 0.06 * sw, run), ga = lm ? 0.1 : mix(0.04, 0.13 + 0.17 * max(0, sw) - 0.13 * max(0, -sw), run);
        th += -lgF * 26 + P.air * (18 + 28 * ss(-3, 2.5, g.vy || 0) * (i ? 1 : 0.86)) * (1 - run * 0.6) - min(0, dip) * 130 * (1 - run * 0.5) + sn * 14 + d1 * 1.2 * still; al -= (P.air * 54 - min(0, dip) * 150) * (1 - run) + sn * 26 + (i ? br2 : breath) * 300 - dip * 40; be += P.air * 0.3 + s * lgS * 0.25 + d2 * 0.012 * still; th *= DEG; const ps = th + PI - al * DEG;
        U1.copy(Fh).multiplyScalar(sin(th) * cos(be)).addScaledVector(Rt, s * sin(be)); U1.y -= cos(th) * cos(be); F2.copy(Fh).multiplyScalar(sin(ps) * cos(ga)).addScaledVector(Rt, -s * sin(ga)); F2.y -= cos(ps) * cos(ga);
        const L = v.arms[i]; W2.copy(L.o).applyQuaternion(v.qC).add(v.pC).applyQuaternion(R.quaternion).add(R.position).addScaledVector(U1, L.l1).addScaledVector(F2, L.l2).sub(eye); x = mix(x, W2.dot(Rt), fk); y = mix(y, W2.dot(Up), fk); z = mix(z, W2.dot(F), fk);
        if (!lm) { fing.normalize().lerp(F2, fk); if (run < 0.5) fing.addScaledVector(Fh, 0.12 * fk); palm.normalize().lerp(c.copy(Rt).multiplyScalar(-s * 0.9).addScaledVector(Fh, mix(-0.4, -0.05, run)).addScaledVector(Up, -0.22 * run), fk); }
      }
      if (g.lie || laid) w = 0; h.w = (h.w ?? 1) + (w - (h.w ?? 1)) * k(w ? 12 : 40);
      // в кувырке голова поджата к груди: плечи остаются по бокам и чуть позади глаз, как бы ни был повёрнут корпус
      { const L = v.arms[i], o0 = L.o0 ||= L.o.clone(), q = Math.min(1, (v.rk || 0) * 1.3); L.o.copy(o0); if (q > 0.02) { a.copy(eye).addScaledVector(Rt, s * 0.19).addScaledVector(Up, -0.17).addScaledVector(F, -0.12).sub(R.position).applyQuaternion(iq).sub(v.pC).applyQuaternion(q1.copy(v.qC).invert()); L.o.lerp(a, q); } }
      if (h.w > 0.01) {
        a.copy(eye).addScaledVector(Rt, x).addScaledVector(Up, y).addScaledVector(F, z).sub(R.position).applyQuaternion(iq); const tgt = h.tg || (h.tg = new V()); tgt.copy(a); if (HP?.pole) c.set(...HP.pole); else { c.set(i ? -0.85 : 0.85, -0.75, -0.25); if (fk > 0.004) c.normalize().lerp(U1.applyQuaternion(iq), fk); } const pl = h.pl || (h.pl = new V()); pl.copy(c); v.arms[i].reach(v.pC, v.qC, tgt, pl, h.w);
        face(q1, fing, palm, i ? -1 : 1); h.q.slerp(q1, 1 - Math.exp(-dt * (thr > 0 || act > 0.3 || roll || gk > 0 || fk * run > 0.3 ? 26 : 15))); if (!h.on) { h.q.copy(q1); h.on = true; } v.arms[i].end(q1.copy(iq).multiply(h.q), h.w);
      }
      // манжета перчатки уходит в рукав: её ось смотрит на локоть, как бы ни согнулась кисть
      { const A = v.arms[i]; a.copy(A.c.position).normalize().negate().applyQuaternion(q1.copy(A.c.quaternion).invert()); h.wr.quaternion.setFromUnitVectors(YA, a); }
      // пальцы
      const kk = k(roll ? 24 : 13), tw = 0.05 * sin(t * 1.7 + i * 2); for (let f = 0; f < 5; f++) { const q = pose, C = h.cur[f], bs = 1 + f * 3; for (let n = 0; n < 3; n++) { C[n] += (q[f][n] + (own && !roll ? -0.5 * q[f][n] * bump(fd * 1.5 - f * 0.11) * still * (i ? 0.35 : 1) : tw * (0.4 + 0.6 * sin(t * 2.3 + f * 1.3))) - C[n]) * kk; const o = h.bones[bs + n], z1 = (i ? 1 : -1) * C[n]; if (!n) o.quaternion.copy(o.userData.q).multiply(q1.setFromAxisAngle(ZA, z1)); else o.quaternion.setFromAxisAngle(ZA, z1); } }
    }
    this.pot.visible = this.potK > 0.35 && !(job && act > 0.25); this.lamp.visible = !!g.torch; this.jar.visible = this.jarK > 0.35 && this.potK < 0.35 && !(job && act > 0.25); this.knife.visible = !!job && job.k === 'pod' && act > 0.25; const fl = g.torch?.on ? torch : 0; this.glass.material.color.setRGB(9 * fl, 7.4 * fl, 4.6 * fl);
    { const dn = pitch < -0.08 ? 1.5 / sin(-pitch) : 20, e = fl * (1.1 / (dn * dn + 0.5) + wall * 0.75); BNC.uBnc.value.setRGB(e * 0.62, e * 0.5, e * 0.33); BNC.uBd.value.copy(F); }
    R.updateMatrixWorld(true); this.lamp.getWorldPosition(this.beam.p); a.set(0, 0, 1).transformDirection(this.lamp.matrixWorld); const tx = eye.x + sin(yaw) * cos(pitch) * 9 - this.beam.p.x, ty = eye.y + sin(pitch) * 9 - this.beam.p.y, tz = eye.z + cos(yaw) * cos(pitch) * 9 - this.beam.p.z; b.set(tx, ty, tz).normalize(); this.beam.d.copy(b).lerp(a, g.grip ? 0.85 : 0.16 + 0.1 * run).normalize(); this.beam.p.addScaledVector(a, 0.085);
  }
}
const ZA = new V(0, 0, 1), YA = new V(0, 1, 0), bump = (x) => (x > 0 && x < 1 ? sin(x * PI) ** 2 : 0);
