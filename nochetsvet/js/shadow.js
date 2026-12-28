// Тени. Оранжерея неподвижна, поэтому её лунная тень считается один раз и сразу на всю карту.
// Каждый кадр рисуется только одно из двух: тени людей и чудовища от луны или всё, что попало в луч фонарика.
import * as THREE from '../vendor/three.min.js';
import { W, H } from './map.js';

const target = (w, h) => {
  const d = new THREE.DepthTexture(w, h, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
  return new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthTexture: d });
};
const HALF = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const SPAN = 30, v = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();

export class Shadows {
  constructor(r, moonDir) {
    this.r = r; this.dir = moonDir; this.fixed = new THREE.Scene(); this.fixed.matrixWorldAutoUpdate = false; this.movers = []; this.seen = new Set(); this.n = 0;
    this.solid = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    Z.copy(moonDir); X.set(1, 0, 0).addScaledVector(Z, -Z.x).normalize(); Y.crossVectors(Z, X); this.basis = new THREE.Matrix4().makeBasis(X.clone(), Y.clone(), Z.clone()); this.ax = [X.clone(), Y.clone(), Z.clone()];
    this.moonCam = new THREE.OrthographicCamera(); this.dynCam = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 1, 60); this.torchCam = new THREE.PerspectiveCamera(60, 1, 0.22, 24);
    for (const c of [this.moonCam, this.dynCam, this.torchCam]) { c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; }
    this.torchCam.layers.set(1); this.dynCam.layers.set(2);
    this.uShM = new THREE.Matrix4(); this.uSdM = new THREE.Matrix4(); this.uStM = new THREE.Matrix4();
  }
  // неподвижное: near - видно ли фонарику (кровлю ему показывать незачем)
  add(geo, near) { const m = new THREE.Mesh(geo, this.solid); m.matrixAutoUpdate = false; if (near) m.layers.enable(1); this.fixed.add(m); return m; }
  leaves(im, mat, near) { mat.colorWrite = false; const m = new THREE.InstancedMesh(im.geometry, mat, 1); m.instanceMatrix = im.instanceMatrix; m.count = im.count; m.boundingSphere = im.boundingSphere; m.matrixAutoUpdate = false; if (near) m.layers.enable(1); this.fixed.add(m); im.userData.twin = m; return m; }
  // подвижное: всё, у чего стоит castShadow
  scan(scene) {
    scene.traverse((o) => { if (o.isLight) o.layers.enable(2); if (!o.castShadow || !o.isMesh || this.seen.has(o)) return; this.seen.add(o); o.layers.enable(2); const s = o.material.side; const d = o.customDepthMaterial || (s === THREE.DoubleSide ? (this.md2 ||= new THREE.MeshDepthMaterial({ side: s, colorWrite: false })) : (this.md1 ||= new THREE.MeshDepthMaterial({ side: THREE.BackSide, colorWrite: false }))); d.colorWrite = false; this.movers.push({ o, d }); });
  }
  place(cam, pos) { cam.matrix.copy(this.basis).setPosition(pos); cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrix).invert(); }
  // один раз: луна сквозь переплёты, кроны и листву на всю карту
  bake(size) {
    const [ax, ay, az] = this.ax, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const x of [2, W - 2]) for (const y of [-0.6, 16]) for (const z of [2, H - 2]) { v.set(x, y, z); [ax, ay, az].forEach((a, i) => { const q = v.dot(a); lo[i] = Math.min(lo[i], q); hi[i] = Math.max(hi[i], q); }); }
    const w = hi[0] - lo[0], h = hi[1] - lo[1], c = this.moonCam; c.left = -w / 2; c.right = w / 2; c.top = h / 2; c.bottom = -h / 2; c.near = 0.5; c.far = hi[2] - lo[2] + 1; c.updateProjectionMatrix();
    v.set(0, 0, 0).addScaledVector(ax, (lo[0] + hi[0]) / 2).addScaledVector(ay, (lo[1] + hi[1]) / 2).addScaledVector(az, hi[2] + 0.75); this.place(c, v);
    this.uShM.copy(HALF).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); this.map?.dispose(); const n = Math.min(size, this.r.capabilities.maxTextureSize); this.map = target(n, Math.round(n * h / w)); this.tx = [0.75 / this.map.width, 0.75 / this.map.height];
    this.draw(this.map, this.fixed, c, true);
  }
  resize(q) { this.dyn?.dispose(); this.lamp?.dispose(); this.dyn = target(q.dyn, q.dyn); this.lamp = q.torch ? target(q.torch, q.torch) : null; this.dynSize = q.dyn; this.n = 0; }
  draw(t, scene, cam, clear) { const r = this.r, a = r.autoClear; r.setRenderTarget(t); r.autoClear = false; if (clear) r.clear(true, true, false); r.render(scene, cam); r.autoClear = a; }
  people(t, scene, cam, clear) {
    const f = this.at; for (const m of this.movers) { m.was = m.o.material; m.o.material = m.d; if (m.o.isSkinnedMesh) { const e = m.o.matrixWorld.elements; m.o.layers.mask = m.o.userData.only ? 4 : Math.hypot(e[12] - f.x, e[14] - f.z) < 19 ? 5 : 1; } } this.draw(t, scene, cam, clear); for (const m of this.movers) m.o.material = m.was; }
  // focus - вокруг кого тени, torch - прожектор, own - чей фонарик: сам себе он свет не загораживает
  update(scene, focus, torch, own, all) {
    this.at = focus;
    const n = this.n++, lit = this.lamp && torch.intensity > 0;
    if (all || n < 4 || n & 1) {
      const [ax, ay, az] = this.ax, s = SPAN / this.dynSize; v.set(0, 0, 0).addScaledVector(ax, Math.round(focus.x * ax.x / s + focus.z * ax.z / s) * s).addScaledVector(ay, Math.round((focus.x * ay.x + focus.y * ay.y + focus.z * ay.z) / s) * s).addScaledVector(az, focus.x * az.x + focus.y * az.y + focus.z * az.z + 30);
      { this.place(this.dynCam, v); this.uSdM.copy(HALF).multiply(this.dynCam.projectionMatrix).multiply(this.dynCam.matrixWorldInverse); this.people(this.dyn, scene, this.dynCam, true); }
    }
    if (lit && (all || n < 4 || !(n & 1))) {
      const c = this.torchCam; c.fov = Math.min(100, torch.angle * 2 * 57.3 + 3); c.updateProjectionMatrix(); c.position.copy(torch.position); c.up.set(0, 1, 0); c.lookAt(torch.target.position); c.updateMatrix(); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrix).invert(); this.uStM.copy(HALF).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      const m = c.layers.mask; this.draw(this.lamp, this.fixed, c, true); c.layers.set(2); const vis = own?.visible; if (own) own.visible = false; this.people(this.lamp, scene, c, false); if (own) own.visible = vis; c.layers.mask = m;
    }
  }
}
