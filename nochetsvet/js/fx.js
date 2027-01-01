// Частицы одним вызовом отрисовки + коконы, лампы, соль, пар.
import * as THREE from '../vendor/three.min.js';
import { puffTexture } from './scenery.js';
import { surf, U } from './gfx.js';
import { trunk } from './world.js';
import { n3 } from './sculpt.js';

const N = 680;
export class Particles {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); this.c = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); this.k = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2).setUsage(THREE.DynamicDrawUsage); this.v = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aS', this.a); g.setAttribute('aC', this.c); g.setAttribute('aK', this.k); g.setAttribute('aV', this.v); g.instanceCount = 0; this.g = g; this.p = [];
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uLF: U.uLF, uMap: U.uMap, uPf: { value: puffTexture() } },
      vertexShader: 'attribute vec4 aS,aC; attribute vec2 aK; attribute vec3 aV; varying float h; varying vec2 u; varying vec4 c; varying float k; varying vec2 w; void main(){ u=position.xy; c=aC; k=aK.y; h=aK.x*.37+aS.w*.12; w=aS.xz; float s=sin(aK.x),q=cos(aK.x); vec4 v=viewMatrix*vec4(aS.xyz,1.); vec2 e=position.xy; if(k>2.5){ vec2 d=(mat3(viewMatrix)*aV).xy; float l=length(d); d=l>.01?d/l:vec2(0.,1.); s=d.y; q=d.x; e.x*=1.+min(l*.55,4.5); } v.xy+=mat2(q,s,-s,q)*e*aS.w; gl_Position=projectionMatrix*v; c.a*=smoothstep(.3,1.1,-v.z); }',
      // k: 0 - дым (получает свет ламп), 1 - искра (светится сама), 2 - осколок/лист, 3 - капля крови: вытянута по полёту, алая под любой лампой
      fragmentShader: 'uniform sampler2D uLF,uPf; uniform vec2 uMap; varying float h; varying vec2 u; varying vec4 c; varying float k; varying vec2 w; void main(){ float r=length(u); vec3 l=k>.5&&k<1.5?vec3(1.):texture2D(uLF,w/uMap).rgb*.8+vec3(.09,.12,.16); if(k>2.5||c.r>c.g*8.) l=vec3(max(l.r,dot(l,vec3(.25,.6,.15)))); float a=k<.5?smoothstep(.12,.95,texture2D(uPf,u*.2+h).r*.75+(1.-r)*.55)*smoothstep(1.,.25,r):k<1.5?pow(max(0.,1.-r),2.6):k<2.5?step(abs(u.x)*1.6+abs(u.y),.9):smoothstep(1.,.8,r); a*=c.a; if(a<.0006) discard; vec3 o=c.rgb*l; if(k>2.5) o=o*(1.15-.5*r)+l*.16*smoothstep(.36,.0,length(u-vec2(.1,.42))); gl_FragColor=vec4(o*a,k>.5&&k<1.5?0.:a); }' }));
    m.frustumCulled = false; m.renderOrder = 7; scene.add(m);
  }
  add(o) { if (this.p.length >= N) this.p.shift(); this.p.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, d: 0, s: 0.1, gs: 0, r: Math.random() * 6, vr: 0, c: [1, 1, 1], a: 1, k: 0, l: 1, t: 0, f: 0, ...o }); }
  burst(n, f) { for (let i = 0; i < n; i++) this.add(f(i)); }
  update(dt) {
    const q = this.p; let j = 0;
    for (const p of q) { p.t += dt; if (p.t >= p.l) continue; p.vy -= p.g * dt; const d = Math.exp(-p.d * dt); p.vx *= d; p.vy *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.k === 3 && p.y < p.f + 0.02) { this.onland?.(p); continue; } if (p.f !== null && p.y < p.f + 0.02 && p.g) { p.y = p.f + 0.02; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; } p.r += p.vr * dt; q[j++] = p; }
    q.length = j;
    q.forEach((p, i) => { const e = p.t / p.l, al = p.k === 3 ? p.a : p.a * Math.min(1, e * 8) * (1 - e) ** 0.8; this.a.setXYZW(i, p.x, p.y, p.z, p.s + p.gs * p.t); this.c.setXYZW(i, p.c[0], p.c[1], p.c[2], al); this.k.setXY(i, p.r, p.k); this.v.setXYZ(i, p.vx, p.vy, p.vz); });
    this.g.instanceCount = q.length; if (q.length) this.a.needsUpdate = this.c.needsUpdate = this.k.needsUpdate = this.v.needsUpdate = true;
  }
}
const rn = (a, b) => a + Math.random() * (b - a), BLOOD = [0.44, 0.006, 0.008];
export const FX = {
  dust: (P, x, y, z, n = 5, s = 1) => P.burst(n, () => ({ x, y: y + 0.05, z, vx: rn(-1, 1) * s, vy: rn(0.2, 0.9) * s, vz: rn(-1, 1) * s, d: 3, s: 0.1, gs: 0.55, c: [0.5, 0.46, 0.4], a: 0.16, l: rn(0.4, 0.8), vr: rn(-1, 1) })),
  leaves: (P, x, y, z, n = 7) => P.burst(n, () => ({ x, y: y + rn(0.1, 0.5), z, vx: rn(-2, 2), vy: rn(1, 3), vz: rn(-2, 2), g: 5, d: 1.8, s: rn(0.03, 0.06), c: [0.24, 0.3, 0.12], k: 2, l: rn(0.7, 1.4), vr: rn(-9, 9), f: y })),
  splash: (P, x, z, n = 12, s = 1) => P.burst(n, () => ({ x, y: 0.08, z, vx: rn(-1.5, 1.5) * s, vy: rn(1.4, 3.6) * s, vz: rn(-1.5, 1.5) * s, g: 9.81, s: rn(0.02, 0.05), gs: 0.03, c: [0.75, 0.9, 1], a: 0.75, l: rn(0.35, 0.7), f: 0 })),
  ember: (P, x, y, z) => P.add({ x: x + rn(-0.25, 0.25), y, z: z + rn(-0.25, 0.25), vx: rn(-0.4, 0.8), vy: rn(0.9, 2.2), vz: rn(-0.4, 0.4), g: -0.3, d: 0.5, s: rn(0.012, 0.03), c: [4, 1.5, 0.35], k: 1, l: rn(0.8, 2), f: null }),
  sparks: (P, x, y, z, n = 40) => P.burst(n, () => ({ x, y, z, vx: rn(-3, 3), vy: rn(0, 5), vz: rn(-3, 3), g: 9.81, d: 0.8, s: rn(0.02, 0.05), c: [4, 1.9, 0.5], k: 1, l: rn(0.5, 1.5), f: null })),
  glass: (P, x, y, z, n = 40) => P.burst(n, () => ({ x, y, z, vx: rn(-5, 5), vy: rn(-1, 4), vz: rn(-5, 5), g: 9.81, s: rn(0.02, 0.08), c: [0.9, 1, 1], a: 0.8, k: 2, l: rn(0.7, 1.6), vr: rn(-14, 14), f: y - 2.4 })),
  // k: 3 летит каплей и оставляет пятно там, где упала. gush - толчок из раны, a - куда бьёт
  gush: (P, x, y, z, k = 1, a = Math.random() * 6.28, f = 0) => { const q = 0.45 + k; P.burst(16 + (k * 26 | 0), (i) => { const w = rn(0.55, 1.6) * q, e = i % 4 ? 0.22 : 0.9; return { x, y, z, vx: Math.sin(a) * w * 1.5 + rn(-e, e), vy: rn(0.9, 2.9) * q, vz: Math.cos(a) * w * 1.5 + rn(-e, e), g: 9.8, d: 0.25, s: rn(0.005, 0.02), c: BLOOD, k: 3, l: 2.4, f }; }); },
  blood: (P, x, y, z, n = 20, f = 0) => { P.burst(n * 1.7 | 0, () => { const v = rn(0.5, 1); return { x: x + rn(-0.08, 0.08), y: y + rn(-0.08, 0.08), z: z + rn(-0.08, 0.08), vx: rn(-3.9, 3.9) * v, vy: rn(-0.4, 3.8) * v, vz: rn(-3.9, 3.9) * v, g: 9.8, d: 0.4, s: Math.random() < 0.16 ? rn(0.024, 0.044) : rn(0.006, 0.022), c: BLOOD, k: 3, l: 2.4, f }; }); P.burst(3 + n / 9 | 0, () => ({ x, y, z, vx: rn(-1.3, 1.3), vy: rn(-0.2, 0.9), vz: rn(-1.3, 1.3), g: 1.2, d: 2.4, s: 0.1, gs: 0.9, c: [0.3, 0.005, 0.006], a: 0.5, l: rn(0.35, 0.8), vr: rn(-1, 1), f: null })); },
  drip: (P, x, y, z, f = 0) => P.burst(2, () => ({ x: x + rn(-0.12, 0.12), y: y + rn(-0.1, 0.1), z: z + rn(-0.12, 0.12), vx: rn(-0.3, 0.3), vy: rn(-0.4, 0.3), vz: rn(-0.3, 0.3), g: 9.8, s: rn(0.007, 0.016), c: BLOOD, k: 3, l: 2, f })),
  salt: (P, x, y, z) => { P.burst(46, () => ({ x, y, z, vx: rn(-5, 5), vy: rn(0, 5), vz: rn(-5, 5), g: 9.81, s: rn(0.02, 0.045), c: [2, 2.1, 2.3], k: 1, l: rn(0.4, 1), f: null })); P.burst(12, () => ({ x, y: y + 0.2, z, vx: rn(-2.4, 2.4), vy: rn(0, 1.4), vz: rn(-2.4, 2.4), d: 2.6, s: 0.4, gs: 0.9, c: [1.5, 1.6, 1.75], a: 0.34, l: rn(0.8, 1.6), vr: rn(-1, 1) })); },
  shadow: (P, x, y, z, n = 26) => P.burst(n, () => ({ x: x + rn(-0.3, 0.3), y: y + rn(0, 1.4), z: z + rn(-0.3, 0.3), vx: rn(-2.6, 2.6), vy: rn(0, 2.6), vz: rn(-2.6, 2.6), d: 2.6, s: 0.25, gs: 0.8, c: [0.01, 0.01, 0.015], a: 0.85, l: rn(0.6, 1.5), vr: rn(-2, 2) })),
  breath: (P, x, y, z, n = 3, dx = 0, dz = 0) => P.burst(n, () => ({ x, y, z, vx: dx * rn(0.35, 0.7) + rn(-0.12, 0.12), vy: rn(0.08, 0.3), vz: dz * rn(0.35, 0.7) + rn(-0.12, 0.12), d: 1.7, s: 0.05, gs: 0.26, c: [1.1, 1.2, 1.3], a: 0.17, l: rn(0.8, 1.5), vr: rn(-0.7, 0.7) })),
  steam: (P, b) => P.add({ x: rn(b[0], b[2]), y: rn(0.1, 0.6), z: rn(b[1], b[3]), vx: rn(-0.3, 0.3), vy: rn(0.6, 1.5), vz: rn(-0.3, 0.3), d: 0.4, s: 0.7, gs: 0.85, c: [1.25, 1.35, 1.45], a: 0.42, l: rn(1.1, 1.9), vr: rn(-0.6, 0.6) }),
};

// Кокон: чёрные корни вокруг силуэта, внутри пульсирует красным
export function podKit(tex) {
  const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), tw = Math.sin(a * 5 + y * 5) * 0.06 + Math.sin(a * 11 - y * 7) * 0.03 + n3(x * 4, y * 4, z * 4) * 0.05, w = (0.48 + 0.1 * Math.cos(y * 2.4)) * (1 + tw); p.setXYZ(i, x * w, 0.93 + y * 0.98, z * w); u.setXY(i, a * 0.64, y * 1.1); } g.computeVertexNormals();
  const roots = []; for (let k = 0; k < 8; k++) { const a = k * 0.785, s = k % 2 ? 1 : -1, P = (t, r, y) => [Math.cos(a + t * s) * r, y, Math.sin(a + t * s) * r]; roots.push(trunk([P(-0.5, 1.15, -0.02), P(0, 0.62, 0.12), P(0.9, 0.56, 0.62), P(1.9, 0.52, 1.2), P(2.8, 0.26, 1.75)], 0.065, 0.02, 22, 7, 0.15, k + 1, 2)); }
  const mk = (o) => surf(new THREE.MeshStandardMaterial({ color: 0x1a1413, normalMap: tex.bark.normalMap, roughness: 0.3, envMapIntensity: 0.9 }), o);
  return { shell: g, roots, mk };
}
export class PodView {
  constructor(scene, kit) {
    this.life = { value: 1 }; this.g = new THREE.Group(); this.k = 0;
    const mat = kit.mk({ uniforms: { uLife: this.life, uTint: (this.tint = { value: new THREE.Color() }) }, fhead: 'uniform float uLife; uniform vec3 uTint; float ph(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float pn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+vec3(1,1,1)),f.x),f.y),f.z); }\n', emit: 'float vn1=1.-abs(2.*pn(vWP*3.4)-1.); float bt=.55+.45*sin(uTime*(3.+(1.-uLife)*9.)); totalEmissiveRadiance+=uTint*(pow(vn1,14.)*1.6+.05)*bt*(.5+uLife);' });
    const s = new THREE.Mesh(kit.shell, mat); s.castShadow = true; this.g.add(s); const rm = kit.mk({ rim: 0.3 }); this.mats = [mat, rm]; for (const r of kit.roots) { const m = new THREE.Mesh(r, rm); m.castShadow = true; this.g.add(m); } this.g.visible = false; scene.add(this.g);
  }
  // изнутри видна не оболочка, а корни, которыми она стянута
  inside(on) { this.g.children[0].visible = !on; }
  paint(s) { for (const m of this.mats) { m.color.set(s.color); m.roughness = s.rough; } this.tint.value.setRGB(...s.glow); }
  update(g, dt, t) { const on = g.state === 'pod'; this.k += ((on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (on ? 9 : 14))); this.g.visible = this.k > 0.02; if (!this.g.visible) return; if (on) { this.g.position.set(g.x, g.y, g.z); this.life.value = g.podT / g.podMax; } const w = Math.sin(t * 9 + g.id) * 0.025 * (on ? 1 : 0); this.g.scale.set(this.k + w, this.k * (1 - w), this.k + w); this.g.rotation.z = Math.sin(t * 13) * 0.02; }
}

// Операционный светильник на стойке: крестовина на колёсах, штанга, наклонённая тарелка с пятью лампами
function surgery(scene, M, tex) {
  const V2 = (L) => L.map((p) => new THREE.Vector2(...p)), T0 = M.clean ? tex.gloss : tex.enamel, ST = M.clean ? tex.inox : tex.steel, enam = surf(new THREE.MeshStandardMaterial({ map: T0.map, normalMap: T0.normalMap, roughnessMap: T0.orm, roughness: 1, metalness: 0.15, side: THREE.DoubleSide }), { orm: true }), steel = surf(new THREE.MeshStandardMaterial({ map: ST.map, roughness: 0.3, metalness: M.clean ? 0.7 : 0.9 }), {}), rub = surf(new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.8 }), {});
  const dish = new THREE.LatheGeometry(V2([[0, 0.17], [0.12, 0.165], [0.3, 0.12], [0.43, 0.02], [0.45, -0.03], [0.43, -0.03], [0.41, 0.01], [0.28, 0.1], [0, 0.14]]), 36), cup = new THREE.LatheGeometry(V2([[0, 0.08], [0.05, 0.075], [0.085, 0.03], [0.09, -0.02], [0.08, -0.02], [0.07, 0.03], [0, 0.06]]), 18), pole = new THREE.CylinderGeometry(0.022, 0.03, 2.25, 14), foot = new THREE.CylinderGeometry(0.09, 0.13, 0.12, 20), leg = new THREE.BoxGeometry(0.44, 0.035, 0.05).translate(0.22, 0, 0), wheel = new THREE.CylinderGeometry(0.045, 0.045, 0.03, 14).rotateX(Math.PI / 2), yoke = new THREE.TorusGeometry(0.47, 0.014, 8, 26, Math.PI), bulbG = new THREE.SphereGeometry(0.045, 12, 9);
  const spr = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,244,218,1)'); g.addColorStop(0.16, 'rgba(255,206,128,.46)'); g.addColorStop(0.5, 'rgba(255,150,60,.11)'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  if (M.clean) return ringLamps(scene, M, { enam, steel, rub, spr });
  return M.lamps.map((l, n) => {
    const g = new THREE.Group(), yaw = n * 2.1 + 0.6, mesh = (q, m, p) => { const o = new THREE.Mesh(q, m); o.castShadow = true; (p || g).add(o); return o; }; g.position.set(l.x, l.y, l.z); g.rotation.y = yaw; mesh(pole, steel).position.set(-0.28, 1.2, 0); mesh(foot, enam).position.set(-0.28, 0.13, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, q = mesh(leg, enam); q.position.set(-0.28, 0.1, 0); q.rotation.y = a; mesh(wheel, rub).position.set(-0.28 + Math.cos(a) * 0.42, 0.045, -Math.sin(a) * 0.42); }
    const head = new THREE.Group(); head.position.set(0.12, 2.33, 0); head.rotation.set(0.12, 0, -0.42 - (n % 3) * 0.1); g.add(head); mesh(dish, enam, head); const y = mesh(yoke, steel, head); y.rotation.x = Math.PI / 2; y.rotation.z = Math.PI / 2; const core = new THREE.MeshBasicMaterial({ color: 0 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566, x = i ? 0 : 0; void x; const p = [Math.cos(a) * 0.24, 0.03, Math.sin(a) * 0.24]; mesh(cup, steel, head).position.set(...p); const b = new THREE.Mesh(bulbG, core); b.position.set(p[0], 0, p[2]); head.add(b); } { const b = new THREE.Mesh(bulbG, core); b.position.y = 0.05; b.scale.setScalar(1.5); head.add(b); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spr, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0 })); halo.position.set(0.1, 2.24, 0); halo.scale.setScalar(4); halo.renderOrder = 6; g.add(halo); scene.add(g); let v = 0;
    return { l, level: () => v, near: (on) => { g.visible = on || v > 0.02; }, update(s, dt, t) { const goal = s.lit ? (s.burn < 9 ? 0.55 + 0.45 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)) : 1) : s.prog * 0.26 * (0.6 + 0.4 * Math.sin(t * 21)); v += (goal - v) * (1 - Math.exp(-dt * (s.lit ? 7 : 12))); core.color.setRGB(8 * v + 0.03, 6 * v + 0.03, 3.4 * v + 0.03); halo.material.color.setRGB(v, v * 0.95, v * 0.9); } };
  });
}
// Белая больница: тонкая стойка, плоский диск, по кругу светодиоды
function ringLamps(scene, M, { enam, steel, rub, spr }) {
  const pole = new THREE.CylinderGeometry(0.018, 0.022, 2.25, 12), foot = new THREE.CylinderGeometry(0.27, 0.29, 0.05, 28), arm = new THREE.CylinderGeometry(0.014, 0.014, 0.36, 8).rotateZ(Math.PI / 2), disc = new THREE.CylinderGeometry(0.4, 0.42, 0.045, 36), ring = new THREE.TorusGeometry(0.31, 0.03, 6, 34).rotateX(Math.PI / 2), hub = new THREE.CylinderGeometry(0.1, 0.1, 0.02, 20), wheel = new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12).rotateX(Math.PI / 2);
  return M.lamps.map((l, n) => {
    const g = new THREE.Group(), mesh = (q, m, x, y, z, p) => { const o = new THREE.Mesh(q, m); o.position.set(x, y, z); o.castShadow = true; (p || g).add(o); return o; }; g.position.set(l.x, l.y, l.z); g.rotation.y = n * 2.1 + 0.6; mesh(pole, steel, -0.28, 1.2, 0); mesh(foot, enam, -0.28, 0.09, 0); mesh(arm, steel, -0.1, 2.3, 0); for (let i = 0; i < 4; i++) mesh(wheel, rub, -0.28 + Math.cos(i * 1.571 + 0.4) * 0.2, 0.035, Math.sin(i * 1.571 + 0.4) * 0.2);
    const head = new THREE.Group(); head.position.set(0.12, 2.3, 0); head.rotation.set(0.1, 0, -0.3); g.add(head); mesh(disc, enam, 0, 0, 0, head); const core = new THREE.MeshBasicMaterial({ color: 0 }), a = new THREE.Mesh(ring, core), b = new THREE.Mesh(hub, core); a.position.y = b.position.y = -0.026; head.add(a, b); const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spr, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0 })); halo.position.set(0.1, 2.24, 0); halo.scale.setScalar(3); halo.renderOrder = 6; g.add(halo); scene.add(g); let v = 0;
    return { l, level: () => v, near: (on) => { g.visible = on || v > 0.02; }, update(s, dt, t) { const goal = s.lit ? (s.burn < 9 ? 0.55 + 0.45 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)) : 1) : s.prog * 0.26 * (0.6 + 0.4 * Math.sin(t * 21)); v += (goal - v) * (1 - Math.exp(-dt * (s.lit ? 7 : 12))); core.color.setRGB(5.2 * v + 0.16, 5.6 * v + 0.17, 6 * v + 0.18); halo.material.color.setRGB(v * 0.55, v * 0.75, v); } };
  });
}
export function lampViews(scene, M, tex, ward) {
  if (ward) return surgery(scene, M, tex);
  const iron = surf(new THREE.MeshStandardMaterial({ map: tex.iron.map, normalMap: tex.iron.normalMap, metalness: 0.7, roughness: 0.55 }), {}), brass = surf(new THREE.MeshStandardMaterial({ color: 0x8a5e25, metalness: 1, roughness: 0.3 }), {});
  const post = new THREE.LatheGeometry([[0, 0], [0.52, 0], [0.54, 0.08], [0.4, 0.15], [0.34, 0.3], [0.16, 0.42], [0.1, 0.6], [0.085, 1.3], [0.12, 1.42], [0.085, 1.5], [0.11, 1.68], [0.3, 1.82], [0.34, 1.9], [0, 1.9]].map((p) => new THREE.Vector2(...p)), 28), ring = new THREE.TorusGeometry(0.47, 0.022, 8, 48), cap = new THREE.LatheGeometry([[0.3, 2.78], [0.33, 2.82], [0.2, 2.96], [0.06, 3.05], [0.04, 3.2], [0, 3.22]].map((p) => new THREE.Vector2(...p)), 28);
  const globe = new THREE.LatheGeometry(Array.from({ length: 33 }, (_, i) => { const a = i / 32 * Math.PI, st = 1 + 0.035 * ((i % 4) / 4); return new THREE.Vector2(Math.sin(a) * 0.4 * st + 0.001, 2.33 - Math.cos(a) * 0.46 * st); }), 40);
  const spr = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,205,1)'); g.addColorStop(0.18, 'rgba(255,196,110,.5)'); g.addColorStop(0.5, 'rgba(255,140,50,.12)'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  return M.lamps.map((l) => {
    const g = new THREE.Group(); g.position.set(l.x, l.y, l.z); const a = new THREE.Mesh(post, iron), c = new THREE.Mesh(cap, iron); a.castShadow = c.castShadow = true;
    const gm = surf(new THREE.MeshStandardMaterial({ color: 0x223034, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.5, envMapIntensity: 2 }), {}), gl = new THREE.Mesh(globe, gm); gl.renderOrder = 4; const core = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14).scale(1, 1.4, 1), new THREE.MeshBasicMaterial({ color: 0 })); core.position.y = 2.33;
    const r1 = new THREE.Mesh(ring, brass), r2 = new THREE.Mesh(ring, brass); r1.position.y = r2.position.y = 2.33; const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spr, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0 })); halo.position.y = 2.33; halo.scale.setScalar(4.2); halo.renderOrder = 6;
    g.add(a, c, gl, core, r1, r2, halo); scene.add(g); let v = 0;
    return { l, level: () => v, near: (on) => { g.visible = on || v > 0.02; }, update(s, dt, t) { const goal = s.lit ? (s.burn < 9 ? 0.55 + 0.45 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)) : 1) : s.prog * 0.26 * (0.6 + 0.4 * Math.sin(t * 21)); v += (goal - v) * (1 - Math.exp(-dt * (s.lit ? 7 : 12))); core.material.color.setRGB(9 * v + 0.02, 5.4 * v + 0.02, 2 * v + 0.02); halo.material.color.setRGB(v, v * 0.95, v * 0.9); gm.emissive.setRGB(1.2 * v, 0.62 * v, 0.22 * v); const w = t * (0.15 + v * 1.5) + (s.hands ? t * 2 : 0); r1.rotation.set(w, 0.4, 0); r2.rotation.set(0.5, w * 0.8, 0.9); } };
  });
}
export { rn };
