// Как вещи выглядят в мире: те же модели, что в руке, в том же размере. Лежат там, где легли, и под каждой своя тень.
import * as THREE from '../vendor/three.min.js';
import { surf } from './gfx.js';
const V = THREE.Vector3, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), a = new V(), b = new V(), one = new V(1, 1, 1), hyp = Math.hypot, cl = (v, p = 0, r = 1) => Math.max(p, Math.min(r, v));
const NT = 9, NJ = 24;

// обожжённая глина: рыжие и белёсые пятна, тёмный сырой низ
let CL; const clay = () => (CL ||= (() => { const c = document.createElement('canvas'), W = 256; c.width = c.height = W; const x = c.getContext('2d'); x.fillStyle = '#6f4a36'; x.fillRect(0, 0, W, W); for (let i = 0; i < 900; i++) { const k = Math.random(); x.fillStyle = k < 0.4 ? `rgba(60,34,22,${0.05 + Math.random() * 0.1})` : k < 0.75 ? `rgba(150,116,90,${0.04 + Math.random() * 0.08})` : `rgba(206,196,176,${0.03 + Math.random() * 0.09})`; x.beginPath(); x.ellipse(Math.random() * W, Math.random() * W, 2 + Math.random() * 22, 1 + Math.random() * 9, Math.random() * 3, 0, 7); x.fill(); } for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(40,24,16,.12)'; x.fillRect(0, Math.random() * W, W, 1 + Math.random() * 2); } const g = x.createLinearGradient(0, W * 0.62, 0, W); g.addColorStop(0, 'rgba(24,18,14,0)'); g.addColorStop(1, 'rgba(24,20,16,.7)'); x.fillStyle = g; x.fillRect(0, 0, W, W); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t; })());
export const potGeo = () => new THREE.LatheGeometry([[0, -0.057], [0.036, -0.058], [0.041, -0.054], [0.0525, 0.016], [0.0545, 0.028], [0.063, 0.029], [0.066, 0.033], [0.066, 0.053], [0.063, 0.056], [0.058, 0.054], [0.0535, 0.03], [0.049, 0.008], [0.0375, -0.045], [0, -0.048]].map((p) => new THREE.Vector2(...p)), 26);
export const potMat = () => surf(new THREE.MeshStandardMaterial({ map: clay(), roughness: 0.96, metalness: 0, envMapIntensity: 0.5 }), {});

export class Things {
  constructor(scene, own) {
    this.scene = scene; const box = (this.root = new THREE.Group()); scene.add(box);
    this.torch = Array.from({ length: NT }, () => { const g = new THREE.Group(), glass = new THREE.Mesh(own.glass.geometry, new THREE.MeshBasicMaterial({ color: 0 })); g.add(new THREE.Mesh(own.kit.torch, own.kit.prop), glass); g.glass = glass; g.children[0].castShadow = true; g.visible = false; for (const o of g.children) o.frustumCulled = false; box.add(g); return g; });
    const inst = (geo, mat, n = NJ) => { const o = new THREE.InstancedMesh(geo, mat, n); o.count = 0; o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); box.add(o); return o; };
    own.jar.updateMatrixWorld(true); this.jar = own.jar.children.filter((o) => o.geometry.type !== 'TorusGeometry').map((o) => { const n = inst(o.geometry.clone().applyMatrix4(o.matrix), o.material); n.renderOrder = o.renderOrder; return n; }); this.jar[0].castShadow = true;
    this.pot = inst(potGeo(), potMat(), 40); this.pot.castShadow = true;
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.026, 0.001, -0.012, 0.022, 0.004, -0.019, 0.03, 0.001, 0.014, -0.006, 0.007, 0.024], 3)); g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 0, 2, 3, 0]); g.computeVertexNormals(); this.shard = inst(g, surf(new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0, envMapIntensity: 1.4, side: THREE.DoubleSide }), {}), 160); this.shard.setColorAt(0, new THREE.Color(1, 1, 1)); this.sn = -1; }
    // мягкая тень под вещью: без неё предмет кажется наклеенным на пол
    this.under = inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, map: blob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 60); this.under.renderOrder = 1;
    // зажжённый фонарик виден издалека: пятно света у самого стекла
    this.halo = Array.from({ length: 5 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xffdca6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.visible = false; s.renderOrder = 6; box.add(s); return s; });
    this.lit = null;
  }
  // sm - доля времени между тактами: без неё полёт дрожит. beam - луч игрока, чтобы стекло на полу блеснуло
  update(S, cam, dt, beam, far = 26) {
    const L = [], it = S.items || []; let nj = 0, np = 0, nt = 0, nu = 0, nh = 0; this.lit = null; let ld = 1e9; const near = (o) => hyp(o.x - cam.x, o.z - cam.z), shade = (x, y, z, r, k) => { if (nu >= 60) return; m4.makeScale(r * k, 1, r * k).setPosition(x, y, z); this.under.setMatrixAt(nu++, m4); };
    const floor = (o) => S.map.ground(o.x, o.z, 0.02, o.y + 0.05) + (o.y < 0.6 && S.map.skin ? S.map.skin(o.x, o.z) : 0), jar = (m) => { if (nj < NJ) { for (const o of this.jar) o.setMatrixAt(nj, m); nj++; } };
    for (const j of S.jars) if (j.on && near(j) < far) { const y = floor(j) + 0.0455; jar(m4.makeRotationY(j.id * 1.7).setPosition(j.x, y, j.z)); shade(j.x, y - 0.04, j.z, 0.17, 1); }
    for (const o of it) {
      if (o.held >= 0) continue; const d = near(o); if (o.k === 'torch' && (o.on ? d < 60 : d < 9)) L.push([o.on ? d : d + 60, o]); if (d > far) continue; q.set(...o.q); m4.compose(a.set(o.x, o.y, o.z), q, one);
      if (o.k === 'salt') jar(m4); else if (o.k === 'pot') { if (np < 40) this.pot.setMatrixAt(np++, m4); } else if (nt < NT) { const g = this.torch[nt++]; g.visible = true; g.position.copy(a); g.quaternion.copy(q); b.set(0, 0, 1).applyQuaternion(q); let k = 0; if (o.on) k = 1; else if (beam) { const dx = o.x - beam.p.x, dy = o.y - beam.p.y, dz = o.z - beam.p.z, l = hyp(dx, dy, dz) || 1, c = (dx * beam.d.x + dy * beam.d.y + dz * beam.d.z) / l; k = 0.05 * cl((c - 0.86) / 0.12) * cl(1 - (l - 6) / 8); } g.glass.material.color.setRGB(9 * k + 0.012, 7.4 * k + 0.014, 4.6 * k + 0.018); }
      const y = floor(o), h = o.y - y; if (h < 0.5) shade(o.x, y + 0.006, o.z, o.k === 'torch' ? 0.2 : o.k === 'pot' ? 0.24 : 0.17, 1 + h * 1.5);
    }
    for (const s of S.shots) { q.setFromEuler(E.set(s.t * 13, s.t * 7, 0)); jar(m4.compose(a.set(s.x, s.y, s.z), q, one)); }
    for (let i = nt; i < NT; i++) this.torch[i].visible = false;
    L.sort((p, r) => p[0] - r[0]); if (L.length && L[0][1].on) { this.lit = L[0][1]; ld = L[0][0]; } this.away = ld;
    for (const [d0, o] of L) { if (nh >= 5) break; q.set(...o.q); b.set(0, 0, 1).applyQuaternion(q); const d = o.on ? d0 : d0 - 60, s = this.halo[nh++]; if (!o.on) {   // выключенный выдаёт только стекло: на ходу в нём проскакивает холодный отблеск
        const w = Math.atan2(cam.x - o.x, cam.z - o.z) * 9 + d * 2.1 + (o.x * 7.3) % 6, k = Math.max(0, Math.sin(w)) ** 10 * cl((d - 0.8) / 1.2) * cl((9 - d) / 3); s.visible = k > 0.02; s.position.set(o.x, o.y + 0.006, o.z).addScaledVector(b, 0.078); s.scale.setScalar(0.05 + d * 0.012); s.material.color.setHex(0xbcd4ff); s.material.opacity = k * 0.5; continue; } s.material.color.setHex(0xffdca6); const f = ((cam.x - o.x) * b.x + (cam.y - o.y) * b.y + (cam.z - o.z) * b.z) / (hyp(d, cam.y - o.y) || 1); s.visible = true; s.position.set(o.x, o.y, o.z).addScaledVector(b, 0.09); const k = 0.1 + 0.9 * cl(f) ** 3; s.scale.setScalar(0.16 + 0.34 * k + d * 0.012); s.material.opacity = (0.1 + 0.8 * k) * cl((58 - d) / 20); }
    for (let i = nh; i < 5; i++) this.halo[i].visible = false;
    for (const o of this.jar) { o.count = nj; o.visible = nj > 0; o.instanceMatrix.needsUpdate = nj > 0; } this.pot.count = np; this.pot.visible = np > 0; this.pot.instanceMatrix.needsUpdate = np > 0; this.under.count = nu; this.under.visible = nu > 0; this.under.instanceMatrix.needsUpdate = nu > 0;
    if (this.sn !== (S.shardN || 0) || this.of !== S) { this.of = S; this.sn = S.shardN || 0; const c = new THREE.Color(); (S.shards || []).forEach((s, i) => { m4.makeRotationY(s.a).scale(b.setScalar(s.s * (s.k === 'pot' ? 1.5 : 1))).setPosition(s.x, s.y, s.z); this.shard.setMatrixAt(i, m4); this.shard.setColorAt(i, s.k === 'pot' ? c.setRGB(0.24, 0.1, 0.055).multiplyScalar(0.7 + s.i * 0.5) : c.setRGB(0.3, 0.36, 0.4)); }); this.shard.count = (S.shards || []).length; this.shard.visible = this.shard.count > 0; this.shard.instanceMatrix.needsUpdate = true; if (this.shard.instanceColor) this.shard.instanceColor.needsUpdate = true; }
  }
  // откуда и куда светит фонарик, лежащий на полу
  shine(p, d) { const o = this.lit; if (!o) return false; q.set(...o.q); d.set(0, 0, 1).applyQuaternion(q); p.set(o.x, o.y, o.z).addScaledVector(d, 0.082); return true; }
}
const E = new THREE.Euler();
const soft = (f) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); f(g); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
let BL, GW; export const blob = () => (BL ||= soft((g) => { g.addColorStop(0, 'rgba(0,0,0,.78)'); g.addColorStop(0.35, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); })); const glow = () => (GW ||= soft((g) => { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,240,215,.55)'); g.addColorStop(0.4, 'rgba(255,215,160,.12)'); g.addColorStop(1, 'rgba(255,200,140,0)'); }));

