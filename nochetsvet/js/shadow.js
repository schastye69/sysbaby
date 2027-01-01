// Тени. Оранжерея неподвижна, поэтому её лунная тень считается один раз и сразу на всю карту.
// Каждый кадр рисуется только одно из двух: тени людей и чудовища от луны или всё, что попало в луч фонарика.
import * as THREE from '../vendor/three.min.js';

const target = (w, h) => {
  const d = new THREE.DepthTexture(w, h, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
  return new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthTexture: d });
};
// тень потолочной лампы хранит ещё и глубину того, кто её отбрасывает, с уменьшенными копиями: размытие на любую ширину стоит одну выборку
const layered = (w) => { const t = target(w, w), x = t.texture; x.format = THREE.RGBAFormat; x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.generateMipmaps = true; return t; };
export const KEYNEAR = 0.5;
const HALF = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const SPAN = 30, AREA = 56, v = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();

export class Shadows {
  constructor(r, moonDir) {
    this.r = r; this.dir = moonDir; this.fixed = new THREE.Scene(); this.fixed.matrixWorldAutoUpdate = false; this.movers = []; this.seen = new Set(); this.n = 0;
    this.solid = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    Z.copy(moonDir); X.set(1, 0, 0).addScaledVector(Z, -Z.x).normalize(); Y.crossVectors(Z, X); this.basis = new THREE.Matrix4().makeBasis(X.clone(), Y.clone(), Z.clone()); this.ax = [X.clone(), Y.clone(), Z.clone()];
    this.moonCam = new THREE.OrthographicCamera(); this.dynCam = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 1, 60); this.torchCam = new THREE.PerspectiveCamera(60, 1, 0.22, 24); this.keyCam = new THREE.PerspectiveCamera(60, 1, KEYNEAR, 30); this.key = null; this.uKeyM = new THREE.Matrix4();
    for (const c of [this.moonCam, this.dynCam, this.torchCam, this.keyCam]) { c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; }
    this.torchCam.layers.set(1); this.dynCam.layers.set(2); this.keyCam.layers.set(2);
    this.uShM = new THREE.Matrix4(); this.uSdM = new THREE.Matrix4(); this.uStM = new THREE.Matrix4(); this.box = [2, 2, 102, 78]; this.wide = false; this.off = null;
  }
  // неподвижное: near - видно ли фонарику (кровлю ему показывать незачем)
  add(geo, near) { const m = new THREE.Mesh(geo, this.solid); m.matrixAutoUpdate = false; if (this.off) { m.matrix.makeTranslation(...this.off); m.matrixWorld.copy(m.matrix); } if (near) m.layers.enable(1); this.fixed.add(m); return m; }
  // другая карта: всё неподвижное забыть. box - размеры карты; wide - она велика для одной картинки, и тень едет вслед за игроком
  clear(box, wide) { const alive = (o) => { while (o.parent) o = o.parent; return o.isScene; }; this.movers = this.movers.filter((m) => alive(m.o) || !this.seen.delete(m.o)); for (const m of [...this.fixed.children]) { this.fixed.remove(m); if (m.isInstancedMesh) m.dispose(); else m.geometry.dispose(); } this.box = box; this.wide = wide; this.job = this.mid = null; this.map?.dispose(); this.next?.dispose(); this.map = this.next = null; }
  leaves(im, mat, near) { mat.colorWrite = false; const m = new THREE.InstancedMesh(im.geometry, mat, 1); m.instanceMatrix = im.instanceMatrix; m.count = im.count; m.boundingSphere = im.boundingSphere; m.matrixAutoUpdate = false; if (near) m.layers.enable(1); this.fixed.add(m); im.userData.twin = m; return m; }
  // подвижное: всё, у чего стоит castShadow
  scan(scene) {
    scene.traverse((o) => { if (o.isLight) o.layers.enable(2); if (!o.castShadow || !o.isMesh || this.seen.has(o)) return; this.seen.add(o); o.layers.enable(2); const s = o.material.side; const d = o.customDepthMaterial || (s === THREE.DoubleSide ? (this.md2 ||= new THREE.MeshDepthMaterial({ side: s, colorWrite: false })) : (this.md1 ||= new THREE.MeshDepthMaterial({ side: THREE.BackSide, colorWrite: false }))); d.colorWrite = false; this.movers.push({ o, d }); });
  }
  place(cam, pos) { cam.matrix.copy(this.basis).setPosition(pos); cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrix).invert(); }
  // один раз: луна сквозь переплёты, кроны и листву на всю карту
  bake(size, f) {
    this.full = size; const mid = this.wide ? (this.mid = { x: f.x, z: f.z }) : null, [x0, z0, x1, z1] = this.wide ? [mid.x - AREA, mid.z - AREA, mid.x + AREA, mid.z + AREA] : this.box; if (this.wide) this.job = null; this.map?.dispose(); this.next?.dispose(); this.next = null; const o = this.aim(x0, z0, x1, z1, size); this.map = o.t; this.tx = o.tx; this.uShM.copy(o.m); if (this.wide) for (const m of this.fixed.children) m.visible = this.gap(m, mid) < AREA * 1.5;
    this.draw(this.map, this.fixed, this.moonCam, true);
  }
  gap(m, p) { const s = m.boundingSphere || m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere), e = m.matrixWorld.elements; return Math.hypot(s.center.x + e[12] - p.x, s.center.z + e[14] - p.z) - s.radius; }
  // Большая карта: пока человек идёт, рядом по кускам, за два десятка кадров, готовится следующая картинка, и потом они меняются местами. Рывка нет
  roll(f) {
    if (!this.wide || !this.map) return; const d = Math.hypot(f.x - this.mid.x, f.z - this.mid.z); if (d > AREA * 0.7) { this.bake(this.full, f); return; }
    if (!this.job) { if (d < 11) return; const o = this.aim(f.x - AREA, f.z - AREA, f.x + AREA, f.z + AREA, this.full, this.next); this.next = o.t; const p = { x: f.x, z: f.z }, L = []; for (const m of this.fixed.children) { const g = this.gap(m, p); m.visible = g < AREA * 1.5; if (g < AREA * 1.1) L.push(m); } this.job = { ...o, p, L, i: 0, cam: this.moonCam.clone() }; this.job.cam.matrixWorldInverse.copy(this.moonCam.matrixWorldInverse); this.job.cam.layers.set(3); }
    const J = this.job, n = Math.max(6, Math.ceil(J.L.length / 22)), part = J.L.slice(J.i, J.i + n); for (const m of part) m.layers.enable(3); this.draw(J.t, this.fixed, J.cam, J.i === 0); for (const m of part) m.layers.disable(3); J.i += n;
    if (J.i >= J.L.length) { this.next = this.map; this.map = J.t; this.tx = J.tx; this.uShM.copy(J.m); this.mid = J.p; this.job = null; }
  }
  // луна над прямоугольником карты: камера, картинка и перевод точки в неё
  aim(x0, z0, x1, z1, size, t) {
    const [ax, ay, az] = this.ax, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const x of [x0, x1]) for (const y of [-0.6, 16]) for (const z of [z0, z1]) { v.set(x, y, z); [ax, ay, az].forEach((a, i) => { const q = v.dot(a); lo[i] = Math.min(lo[i], q); hi[i] = Math.max(hi[i], q); }); }
    const w = hi[0] - lo[0], h = hi[1] - lo[1], c = this.moonCam; c.left = -w / 2; c.right = w / 2; c.top = h / 2; c.bottom = -h / 2; c.near = 0.5; c.far = hi[2] - lo[2] + 1; c.updateProjectionMatrix();
    v.set(0, 0, 0).addScaledVector(ax, (lo[0] + hi[0]) / 2).addScaledVector(ay, (lo[1] + hi[1]) / 2).addScaledVector(az, hi[2] + 0.75); this.place(c, v);
    const n = Math.min(size, this.r.capabilities.maxTextureSize); t ||= target(n, Math.round(n * h / w));
    return { t, m: new THREE.Matrix4().copy(HALF).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse), tx: [0.75 / t.width, 0.75 / t.height] };
  }
  resize(q) { this.dyn?.dispose(); this.lamp?.dispose(); this.one?.dispose(); this.one = layered(q.key); this.oneSize = q.key; this.fresh = true; this.dyn = target(q.dyn, q.dyn); this.lamp = q.torch ? target(q.torch, q.torch) : null; this.dynSize = q.dyn; this.n = 0; this.blank = !!this.lamp; }
  draw(t, scene, cam, clear) { const r = this.r, a = r.autoClear; r.setRenderTarget(t); r.autoClear = false; if (clear) r.clear(true, true, false); r.render(scene, cam); r.autoClear = a; }
  people(t, scene, cam, clear) {
    const f = this.at; for (const m of this.movers) { m.was = m.o.material; m.o.material = m.d; if (m.o.isSkinnedMesh) { const e = m.o.matrixWorld.elements; m.o.layers.mask = m.o.userData.only ? 4 : Math.hypot(e[12] - f.x, e[14] - f.z) < 19 ? 5 : 1; } } this.draw(t, scene, cam, clear); for (const m of this.movers) m.o.material = m.was; }
  // focus - вокруг кого тени, torch - прожектор, own - чей фонарик: сам себе он свет не загораживает
  update(scene, focus, torch, own, all) {
    this.at = focus; this.roll(focus);
    const n = this.n++, lit = this.lamp && torch.intensity > 0, K = this.key;
    if (this.fresh) { this.fresh = false; this.r.setRenderTarget(this.one); this.r.clear(true, true, false); }
    // белая больница: тень от потолочной лампы через кадр, луна и фонарик делят остальные. Лунная тень живых нужна только у окон
    if (K) {
      if (all || (n & 1 && K.k > 0)) this.lampOver(scene, K); const moon = K.moon && (!lit || n % 8 === 0);
      if (this.blank) { this.blank = false; this.r.setRenderTarget(this.lamp); this.r.clear(true, true, false); }
      if (!K.moon && this.moonOn !== false) { this.moonOn = false; this.r.setRenderTarget(this.dyn); this.r.clear(true, true, false); }
      if (all || (!(n & 1) && moon)) { this.moonOn = true; this.moonlit(scene, focus); } else if (lit && !(n & 1)) this.beam(scene, torch, own);
      return;
    }
    // still: действие в одной комнате под лампой, луна туда не достаёт, стены никому свет не загораживают. Считаем тень только от людей и рук
    if (this.still) { if (this.still === 1) { this.still = 2; this.r.setRenderTarget(this.dyn); this.r.clear(true, true, false); } }
    else if (all || n < 4 || n & 1) this.moonlit(scene, focus);
    // пока свет не зажигали, картинка тени пуста, но она обязана существовать: иначе видеокарта не рисует ничего, что на неё смотрит
    if (this.blank) { this.blank = false; this.r.setRenderTarget(this.lamp); this.r.clear(true, true, false); }
    if (lit && (all || n < 4 || !(n & 1))) this.beam(scene, torch, own);
  }
  moonlit(scene, focus) {
    const [ax, ay, az] = this.ax, s = SPAN / this.dynSize; v.set(0, 0, 0).addScaledVector(ax, Math.round(focus.x * ax.x / s + focus.z * ax.z / s) * s).addScaledVector(ay, Math.round((focus.x * ay.x + focus.y * ay.y + focus.z * ay.z) / s) * s).addScaledVector(az, focus.x * az.x + focus.y * az.y + focus.z * az.z + 30);
    { this.place(this.dynCam, v); this.uSdM.copy(HALF).multiply(this.dynCam.projectionMatrix).multiply(this.dynCam.matrixWorldInverse); this.people(this.dyn, scene, this.dynCam, true); }
  }
  beam(scene, torch, own) {
    const c = this.torchCam; c.fov = Math.min(100, torch.angle * 2 * 57.3 + 3); c.updateProjectionMatrix(); c.position.copy(torch.position); c.up.set(0, 1, 0); c.lookAt(torch.target.position); c.updateMatrix(); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrix).invert(); this.uStM.copy(HALF).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const m = c.layers.mask; if (this.still) { this.r.setRenderTarget(this.lamp); this.r.clear(true, true, false); } else this.draw(this.lamp, this.fixed, c, true); c.layers.set(2); const vis = own?.visible; if (own) own.visible = false; this.people(this.lamp, scene, c, false); if (own) own.visible = vis; c.layers.mask = m;
  }
  // K: x, y, z - лампа, tx, ty, tz - на кого смотрит, r - размах того, кто отбрасывает тень
  lampOver(scene, K) {
    const c = this.keyCam, d = Math.hypot(K.x - K.tx, K.y - K.ty, K.z - K.tz) || 1; c.fov = Math.min(112, Math.max(28, 2 * Math.atan(K.r / d) * 57.3)); c.updateProjectionMatrix(); c.position.set(K.x, K.y, K.z); c.up.set(Math.abs(K.x - K.tx) + Math.abs(K.z - K.tz) < 0.4 ? 1 : 0, Math.abs(K.x - K.tx) + Math.abs(K.z - K.tz) < 0.4 ? 0 : 1, 0); c.lookAt(K.tx, K.ty, K.tz); c.updateMatrix(); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrix).invert();
    this.uKeyM.copy(HALF).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); const f = this.at, r = this.r, a = r.getClearAlpha(); r.getClearColor(this.cc ||= new THREE.Color()); r.setClearColor(0, 0); this.at = { x: K.tx, z: K.tz };
    for (const m of this.movers) m.d.colorWrite = true; this.people(this.one, scene, c, true); for (const m of this.movers) m.d.colorWrite = false; r.setClearColor(this.cc, a); this.at = f; this.keyCot = c.projectionMatrix.elements[5] * 0.5;
  }
}
