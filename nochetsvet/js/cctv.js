// Пост охраны. Камеры висят на самом деле, у каждой свой объектив и привод; на стене живая картинка со всех, за пультом любую можно открыть на весь экран.
// Картинка ничем не подменена: это та же больница, снятая из того места, где висит камера. Чего камера не видит, того нет и на мониторе.
import * as THREE from '../vendor/three.min.js';
import { surf, U, LGT, FOGF } from './gfx.js';
import { cleanMaterial } from './clean.js';
import { Sight } from './sight.js';
import { Bake, STEEL } from './rigs.js';
import { CAM, clampPan } from './cams.js';
import { CEIL } from './hospital.js';
import { T } from './map.js';

const PI = Math.PI, hyp = Math.hypot, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), v3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
const PALE = [0.9, 0.92, 0.92], INK = [0.02, 0.022, 0.026], SHOTS = { turbo: [12, 192, 108], low: [18, 224, 126], medium: [26, 288, 162], high: [34, 384, 216] };   // снимков в секунду на всю стену и размер снимка
// стена: девять мониторов по четыре картинки. Ряды сверху вниз, столбцы слева направо, как их видит человек у пульта
export const WALL = { w: 1.42, h: 0.81, y: 3.06, z: -0.2 };
const spots = (p) => Array.from({ length: 9 }, (_, i) => ({ y: WALL.y - Math.floor(i / 3) * WALL.h, z: p.z + WALL.z - ((i % 3) - 1) * WALL.w }));

// Мебель поста: низкие шкафы с записью под мониторами, сами мониторы и пульт. Работает и в старой больнице, и в новой
export function furnish(KIND, { kit, cyl }, M) {
  KIND.deck = (p) => {
    const o = kit(p), { w } = o, y = p.h, at = (z) => p.z1 - z; o.b('locker', 0.02, 0.06, 0.03, w - 0.02, y - 0.03, 0.58); o.b('enamel', 0, y - 0.03, 0.01, w, y, 0.62); o.b('coal', 0.04, 0, 0.08, w - 0.04, 0.06, 0.54);
    for (let i = 0; i < 8; i++) { const u = 0.04 + i * (w - 0.08) / 8, d = (w - 0.08) / 8; o.b('coal', u + 0.02, 0.12, 0.58, u + d - 0.02, y - 0.09, 0.592); for (let k = 0; k < 5; k++) o.b('steel', u + 0.07, 0.2 + k * 0.085, 0.592, u + d - 0.07, 0.212 + k * 0.085, 0.597, 0.7); }
    for (const s of spots(M.post)) { const u = at(s.z); o.b('coal', u - WALL.w / 2 + 0.003, s.y - WALL.h / 2 + 0.003, 0.03, u + WALL.w / 2 - 0.003, s.y + WALL.h / 2 - 0.003, 0.092); }
    // щиток связи слева от мониторов и кабель-канал
    const u = at(p.z0 + 0.95); o.b('enamel', u - 0.42, 1.25, 0.0, u + 0.42, 2.25, 0.16); o.b('coal', u - 0.37, 1.3, 0.16, u + 0.37, 2.2, 0.168); for (let k = 0; k < 7; k++) o.b('steel', u - 0.33, 1.38 + k * 0.115, 0.168, u + 0.33, 1.44 + k * 0.115, 0.176, 0.8); o.b('enamel', u - 0.05, 2.25, 0, u + 0.05, CEIL, 0.05);
  };
  KIND.post = (p) => {
    const o = kit(p), { w, d } = o, y = p.h; o.b('enamel', 0.01, y - 0.035, 0.1, w - 0.01, y, d - 0.02); o.b('coal', 0.01, y - 0.05, 0.1, w - 0.01, y - 0.035, d - 0.02); o.b('locker', 0.03, 0.05, 0.14, w - 0.03, y - 0.05, 0.17); for (const u of [0.03, w - 0.07]) o.b('locker', u, 0, 0.14, u + 0.04, y - 0.05, d - 0.1);
    o.b('coal', 0.06, y, 0.12, w - 0.06, y + 0.05, 0.2); const m = w / 2; o.b('coal', m - 0.3, y + 0.14, 0.26, m + 0.3, y + 0.49, 0.285); o.b('steel', m - 0.03, y, 0.2, m + 0.03, y + 0.3, 0.26); o.b('steel', m - 0.12, y, 0.16, m + 0.12, y + 0.012, 0.36);   // настольный монитор
    o.b('coal', m - 0.22, y, 0.62, m + 0.22, y + 0.018, 0.78); for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) o.b('steel', m - 0.205 + k * 0.032, y + 0.018, 0.632 + r * 0.035, m - 0.18 + k * 0.032, y + 0.024, 0.66 + r * 0.035, 0.5);
    const j = m - 0.52; o.b('coal', j - 0.14, y, 0.58, j + 0.14, y + 0.035, 0.84); o.g('steel', cyl(0.035, 0.045, 0.02, 14), j, y + 0.045, 0.72); o.g('coal', cyl(0.009, 0.012, 0.09, 8).rotateX(-0.18), j, y + 0.1, 0.715); o.g('coal', new THREE.SphereGeometry(0.022, 12, 9), j, y + 0.15, 0.707); for (let k = 0; k < 6; k++) o.b('steel', j - 0.12 + k * 0.042, y + 0.035, 0.6, j - 0.092 + k * 0.042, y + 0.042, 0.628, 0.9);   // рукоять поворота камер
    o.g('enamel', cyl(0.042, 0.036, 0.095, 16), m + 0.55, y + 0.048, 0.5 + p.s * 0.2); o.b('coal', m + 0.42, y, 0.66, m + 0.64, y + 0.05, 0.86); o.b('coal', m + 0.44, y + 0.05, 0.67, m + 0.5, y + 0.085, 0.85);   // кружка и телефон
  };
}

export class Cctv {
  constructor(gfx, M, lf, neat) {
    this.g = gfx; this.M = M; this.lf = lf; this.L = M.cams; this.pan = this.L.map(() => ({ yaw: 0, pitch: 0, ty: 0, tp: 0 })); this.sight = new Sight(M, 5); this.eye = new THREE.PerspectiveCamera(CAM.fov, 16 / 9, 0.1, 90); this.state = this.L.map(() => ({ lum: 1, night: 0, dark: 0, exp: 1.4, at: -99, hot: 0 })); this.now = 2; this.on = false; this.mark = -1; this.turnOf = 0; this.cred = 0; this.t = 0; const scene = gfx.world;
    const n = this.L.length, white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
    const mat = neat ? cleanMaterial({ map: white, ro: 0.3, inst: true }) : surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, color: 0xb0aca0 }), {}), inst = (g, m) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.userData.mine = true; scene.add(o); return o; };
    { const B = new Bake(); B.add(new THREE.CylinderGeometry(0.075, 0.08, 0.035, 20), PALE, 0, CEIL - CAM.y - 0.018, 0); B.add(new THREE.CylinderGeometry(0.017, 0.017, CEIL - CAM.y - 0.07, 10), PALE, 0, (CEIL - CAM.y + 0.07) / 2, 0); B.add(new THREE.CylinderGeometry(0.034, 0.03, 0.05, 14), STEEL, 0, 0.085, 0, 0.7); this.stem = inst(B.done(0), mat); }
    { const B = new Bake(); B.add(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 22).rotateX(PI / 2), PALE, 0, 0, -0.02); B.add(new THREE.SphereGeometry(0.055, 20, 8, 0, PI * 2, 0, PI / 2).rotateX(-PI / 2), PALE, 0, 0, -0.12); B.add(new THREE.BoxGeometry(0.122, 0.006, 0.25), PALE, 0, 0.06, 0.005); B.add(new THREE.CylinderGeometry(0.05, 0.05, 0.006, 22).rotateX(PI / 2), INK, 0, 0, 0.082); B.add(new THREE.CylinderGeometry(0.023, 0.026, 0.016, 18).rotateX(PI / 2), [0.1, 0.11, 0.12], 0, 0, 0.088); B.add(new THREE.SphereGeometry(0.02, 14, 8).scale(1, 1, 0.4), [0.03, 0.035, 0.06], 0, 0, 0.096); this.head = inst(B.done(0), mat); }
    // огоньки: красная точка «камера работает» и кольцо подсветки вокруг объектива. Подсветка невидимая, но диоды в темноте чуть тлеют
    { const L = [new THREE.CircleGeometry(0.0055, 10).translate(0.036, 0.026, 0.0865)]; for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; L.push(new THREE.CircleGeometry(0.0042, 8).translate(Math.cos(a) * 0.0365, Math.sin(a) * 0.0365, 0.0862)); } const P = [], C = [], I = []; L.forEach((g, k) => { const b = P.length / 3, p = g.attributes.position; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); C.push(k ? 1 : 0); } for (const i of g.index.array) I.push(i + b); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I);
      const m = new THREE.ShaderMaterial({ toneMapped: false, vertexShader: 'attribute float aK; varying float k,d; varying vec3 c; void main(){ k=aK; c=instanceColor; vec4 p=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); d=-p.z; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float k,d; varying vec3 c; void main(){ gl_FragColor=vec4(k<.5?vec3(4.5,.1,.06):vec3(.9,.03,.02)*c.r+.004,1.); }' }); m.userData.fx = 1; this.led = inst(g, m); this.led.setColorAt(0, col.setScalar(0)); }
    this.blank = new THREE.DataArrayTexture(new Uint8Array([86, 92, 96, 255]), 1, 1, 1); this.blank.needsUpdate = true;   // в камере, которая видит саму стену, экраны светят ровно: снимать снимок с самого себя нельзя
    this.size(gfx.key); this.screens(scene); this.reset();
  }
  reset() { for (const p of this.pan) p.yaw = p.pitch = p.ty = p.tp = 0; for (const s of this.state) { s.night = s.dark = s.hot = 0; s.at = -99; } this.on = false; this.cred = 0; this.near = 99; }
  size(k) { const [rate, w, h] = SHOTS[k] || SHOTS.medium; this.rate = rate; if (this.rt?.width === w) return; this.rt?.dispose(); this.rt = new THREE.WebGLArrayRenderTarget(w, h, this.L.length, { type: this.g.pack ? THREE.UnsignedInt101111Type : THREE.HalfFloatType, format: this.g.pack ? THREE.RGBFormat : THREE.RGBAFormat, depthBuffer: true, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); if (this.mat) this.mat.uniforms.uA.value = this.rt.texture; for (const s of this.state) s.at = -99; }

  // все экраны поста одной сеткой: 36 живых картинок, на пульте выбранная камера и план здания
  screens(scene) {
    const p = this.M.post, P = [], V = [], K = [], Ix = [], quad = (x, y, z, w, h, k) => { const b = P.length / 3; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y + c * h / 2, z - a * w / 2); V.push((a + 1) / 2, (c + 1) / 2); K.push(k); } Ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    spots(p).forEach((s, i) => { for (let j = 0; j < 4; j++) { const w = (WALL.w - 0.05) / 2, h = (WALL.h - 0.046) / 2, k = i * 4 + j; if (k < this.L.length) quad(p.wall + 0.0935, s.y + (j > 1 ? -1 : 1) * h / 2, s.z + (j % 2 ? -1 : 1) * w / 2, w - 0.005, h - 0.005, k); } });
    quad(p.x0 + 0.2865, 1.115, p.z + 1, 0.585, 0.33, 100); quad(p.x0 + 0.2865, 1.115, p.z - 1, 0.585, 0.33, 101);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(Ix);
    // подписи: номер и место, как их печатает регистратор
    const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d'), h = 1024 / 40; x.fillStyle = '#000'; x.fillRect(0, 0, 512, 1024); x.fillStyle = '#fff'; x.font = '600 19px Onest,"PT Sans",Arial,sans-serif'; x.textBaseline = 'middle'; this.L.forEach((q, i) => x.fillText(`${String(i + 1).padStart(2, '0')}  ${q.name}`, 8, (i + 0.5) * h, 500)); const names = new THREE.CanvasTexture(c); names.anisotropy = 4;
    this.map = this.plan(1024, 576); const plan = new THREE.CanvasTexture(this.map); plan.colorSpace = THREE.SRGBColorSpace; plan.anisotropy = 4;
    this.mat = new THREE.ShaderMaterial({ toneMapped: false, uniforms: { uA: { value: this.rt.texture }, uN: { value: names }, uP: { value: plan }, uS: { value: this.state.map(() => new THREE.Vector4(1, 0, 0, 0)) }, uNow: { value: 0 }, uOff: { value: 0 }, uTime: U.uTime, uLF: U.uLF, uMap: U.uMap, ...LGT },
      vertexShader: 'attribute float aK; varying vec2 v; varying vec3 w; varying float k; void main(){ v=uv; k=aK; w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `precision highp float; precision highp sampler2DArray; uniform sampler2DArray uA; uniform sampler2D uN,uP,uLF; uniform vec2 uMap; uniform vec4 uS[${this.L.length}]; uniform float uNow,uTime,uOff; ${FOGF} varying vec2 v; varying vec3 w; varying float k;
        float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        void main(){ vec3 c; if(k>100.5) c=texture2D(uP,v).rgb*.55; else { float i=k>99.5?uNow:floor(k+.5); vec4 s=uS[int(i)]; vec2 q=v*2.-1.; float r2=dot(q,q)*.5; vec2 u=.5+.5*q*(1.+.12*r2)/1.12;
            c=texture(uA,vec3(u,i)).rgb*s.x; float g=dot(c,vec3(.3,.59,.11)), red=clamp((c.r-max(c.g,c.b)*1.7)/max(c.r,.001)*1.6,0.,1.); c=mix(vec3(g),c,mix(1.-.45*s.y,1.1,red)); c=pow(max(c,0.)/(.55+max(c,0.)),vec3(1.7)); c+=(hs(floor(v*vec2(240.,135.))*.0173+fract(uTime*7.1)*31.)-.5)*(.012+.05*s.y); c*=1.-.45*r2*r2;
            vec2 l=vec2(v.x*1.02,v.y/.085); if(l.y<1.&&k<99.5){ float t=texture2D(uN,vec2(l.x,1.-(i+1.-l.y)/40.)).r; c=mix(c*.55,vec3(.95),t); } c=max(c,0.)*s.z; }
          c=c*1.15*(1.-uOff)+.003; c+=texture2D(uLF,(w.xz+vec2(.8,0.))/uMap).rgb*.004; vec4 ff=fogF(); gl_FragColor=vec4(c*ff.a+ff.rgb,1.); }` });
    this.mat.userData.fx = 1; this.wall = new THREE.Mesh(g, this.mat); this.wall.frustumCulled = true; this.wall.matrixAutoUpdate = false; this.wall.userData.mine = true; scene.add(this.wall);
  }
  // план здания: комнаты, проёмы и камеры. Людей и чудовища на нём нет: план не следит, следит человек
  plan(W, H) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), M = this.M, k = Math.min((W - 24) / 94, (H - 24) / 58); c.width = W; c.height = H; this.k = k; this.ox = (W - 94 * k) / 2 - 3 * k; this.oz = (H - 58 * k) / 2 - 3 * k; x.fillStyle = '#0a1216'; x.fillRect(0, 0, W, H);
    for (let z = 3; z < 61; z++) for (let a = 3; a < 97; a++) { const t = M.type[z * M.W + a], r = M.region[z * M.W + a], g = M.gate[z * M.W + a]; if (t === T.VOID || t === T.WALL) continue; x.fillStyle = g ? '#2f6f7c' : r === 20 ? '#1d343d' : a >= M.post.x0 - 3 && a < 71 && z >= 22 && z < 31 && r === M.region[(M.post.z | 0) * M.W + (M.post.x1 + 1 | 0)] ? '#3b5a3f' : '#284751'; x.fillRect(this.ox + a * k, this.oz + z * k, k + 0.6, k + 0.6); }
    return c;
  }
  // нарисовать план с выбранной камерой и тем, куда она сейчас смотрит
  chart(ctx, W, H) {
    const k0 = W / this.map.width, k = this.k * k0, X = (a) => (this.ox + a * this.k) * k0, Z = (b) => (this.oz + b * this.k) * k0; ctx.drawImage(this.map, 0, 0, W, H); const c = this.L[this.now], y = c.yaw + this.pan[this.now].yaw, f = Math.atan(16 / 9 * Math.tan(CAM.fov * PI / 360));
    // поле зрения обрывается о стены: что закрашено, то камера и видит
    ctx.fillStyle = 'rgba(255,196,92,.34)'; ctx.beginPath(); ctx.moveTo(X(c.x), Z(c.z)); for (let i = 0; i <= 40; i++) { const a = y - f + i / 40 * 2 * f, s = Math.sin(a), o = Math.cos(a); let d = 0.3; while (d < 40) { const j = ((c.z + o * d) | 0) * this.M.W + ((c.x + s * d) | 0), g = this.M.gate[j]; if (this.M.type[j] === T.WALL && this.M.top[j] > 5 || this.M.type[j] === T.VOID || g && g.y < 0.06) break; d += 0.25; } ctx.lineTo(X(c.x + s * d), Z(c.z + o * d)); } ctx.fill();
    // шторы: опущенные красным. Пока держат кнопку отсека, видно, какие двери он закроет
    for (const d of this.M.doors) { const m = this.mark >= 0 && d.zone?.includes(this.mark), shut = d.y < 1.2; if (!m && !shut) continue; ctx.fillStyle = m ? '#ff9a3c' : '#ff4331'; const e = m ? 0.35 : 0; ctx.fillRect(X(d.x0 - e), Z(d.z0 - e), (d.x1 - d.x0 + e * 2) * k, (d.z1 - d.z0 + e * 2) * k); }
    // где нет света и какой щит порван
    if (this.grid) { const { cut, off } = this.grid; if (cut.includes(true)) { ctx.fillStyle = 'rgba(2,5,8,.62)'; for (const p of this.M.parts) if (off[p.id]) ctx.fillRect(X(p.x0), Z(p.z0), (p.x1 - p.x0) * k, (p.z1 - p.z0) * k); } for (const s of this.M.shields) { const c = cut[s.id], r = 2 * k; if (c && this.t % 1 > 0.6) continue; ctx.fillStyle = c ? '#ff4331' : '#5fe08a'; const x = X(s.x + s.nx * 0.6), z = Z(s.z + s.nz * 0.6); ctx.beginPath(); ctx.moveTo(x + r * 0.35, z - r * 1.3); ctx.lineTo(x - r * 0.75, z + r * 0.2); ctx.lineTo(x - r * 0.05, z + r * 0.2); ctx.lineTo(x - r * 0.35, z + r * 1.3); ctx.lineTo(x + r * 0.75, z - r * 0.2); ctx.lineTo(x + r * 0.05, z - r * 0.2); ctx.fill(); } }
    for (const o of this.L) { const on = o.id === this.now, a = o.yaw + this.pan[o.id].yaw, r = (on ? 1.25 : 0.72) * k; ctx.save(); ctx.translate(X(o.x), Z(o.z)); ctx.rotate(PI - a); ctx.fillStyle = on ? '#ffc45c' : '#9fd3dd'; ctx.beginPath(); ctx.moveTo(0, -r * 1.5); ctx.lineTo(r, r); ctx.lineTo(-r, r); ctx.fill(); ctx.restore(); }
    return { k, X, Z };
  }
  where(px, pz, W) { const k0 = W / this.map.width; return [(px / k0 - this.ox) / this.k, (pz / k0 - this.oz) / this.k]; }

  select(i) { const n = this.L.length; this.now = ((i % n) + n) % n; this.fresh = true; }
  // палец ведёт рукоять, привод догоняет с настоящей скоростью
  turn(dy, dp) { const p = this.pan[this.now], t = { yaw: p.ty + dy, pitch: p.tp + dp }; clampPan(this.L[this.now], t); p.ty = t.yaw; p.tp = t.pitch; }
  aim(i, cam = this.eye) { const c = this.L[i], p = this.pan[i]; cam.position.set(c.x, c.y, c.z); cam.position.x += Math.sin(c.yaw + p.yaw) * 0.11; cam.position.z += Math.cos(c.yaw + p.yaw) * 0.11; cam.quaternion.setFromEuler(e.set(c.pitch + p.pitch, c.yaw + p.yaw + PI, 0)); return cam; }
  // экспонометр: сколько света в том, что видит объектив. Мало - диафрагма открыта, матрица усиливает, включается прожектор
  meter(i, dt) {
    const A = this.lf.acc, s = this.state[i], c = this.L[i], y = c.yaw + this.pan[i].yaw; if (!A) return s; let v = 0, n = 0; for (const d of [2.5, 5, 8, 12]) for (const o of [-0.45, 0, 0.45]) { const x = c.x + Math.sin(y + o) * d, z = c.z + Math.cos(y + o) * d, j = (z | 0) * this.M.W + (x | 0); if (this.M.type[j] === T.WALL || this.M.type[j] === T.VOID || !this.sightOf(c, x, z)) continue; v += A[((z * 2 | 0) * this.lf.w + (x * 2 | 0)) * 3 + 1]; n++; }
    s.lum = n ? v / n : 0; s.dark = s.lum < (s.night ? 0.3 : 0.17) ? s.dark + dt : 0; s.night = s.dark > 0.25 ? 1 : 0; s.exp = s.night ? 1.3 : cl(1.35 * (1 / (s.lum + 0.08)) ** 0.62, 0.55, 2.6); return s;
  }
  sightOf(c, x, z) { const n = Math.ceil(hyp(x - c.x, z - c.z) / 0.8); for (let i = 1; i < n; i++) { const t = i / n, j = ((c.z + (z - c.z) * t) | 0) * this.M.W + ((c.x + (x - c.x) * t) | 0); if (this.M.type[j] === T.WALL && this.M.top[j] > 5) return false; } return true; }

  // каждый кадр: приводы, модели рядом, огоньки. eyes - откуда смотрят, see(x, z) - видно ли
  update(dt, eyes, see) {
    if (this.qk !== this.g.key) this.size(this.qk = this.g.key); this.t += dt; const L = this.L; let n = 0; for (let i = 0; i < L.length; i++) {
      const p = this.pan[i], m = CAM.rate * dt; p.yaw += cl(p.ty - p.yaw, -m, m); p.pitch += cl(p.tp - p.pitch, -m, m); const c = L[i]; if (this.on && i === this.now || hyp(c.x - eyes.x, c.z - eyes.z) > 34 || !see(c.x, c.z)) continue;
      this.stem.setMatrixAt(n, m4.makeTranslation(c.x, c.y, c.z)); this.head.setMatrixAt(n, m4.compose(v3.set(c.x, c.y, c.z), q.setFromEuler(e.set(-(c.pitch + p.pitch), c.yaw + p.yaw, 0)), one)); this.led.setMatrixAt(n, m4); this.led.setColorAt(n, col.setScalar(this.state[i].night)); n++;
    }
    for (const o of [this.stem, this.head, this.led]) { o.count = n; o.visible = n > 0; if (n) o.instanceMatrix.needsUpdate = true; } if (n) this.led.instanceColor.needsUpdate = true;
    const w = this.mat.uniforms; w.uOff.value = this.dead ? 1 : 0; w.uNow.value = this.now; this.state.forEach((s, i) => w.uS.value[i].set(s.exp, s.night, s.at < 0 ? 0 : 1, 0));
  }
  // видит ли стену тот, кто смотрит: тогда она живёт. Рядом, за дверью, обновляется изредка, чтобы вошедший не увидел вчерашнее
  lively(eyes, see) { const p = this.M.post, dx = p.wall - eyes.x, dz = p.z - eyes.z, d = hyp(dx, dz); this.near = d; this.live = d < 16 && dx < 0 && (dx * Math.sin(eyes.yaw) + dz * Math.cos(eyes.yaw)) / (d || 1) > (d < 3 ? -0.4 : 0.15) && see(p.wall + 0.6, p.z); this.wall.visible = see(p.wall + 1.5, p.z); return this.live; }
  // чья очередь сниматься в этом кадре, или -1. Там, где кто-то движется, снимают чаще: так работают и настоящие регистраторы
  due(dt, k = 1) {
    if (this.dead) return -1;
    const r = this.live ? this.rate * k : this.near < 24 ? 4 : 0; this.cred = Math.min(1.5, this.cred + dt * r); if (this.cred < 1) return -1; this.cred -= 1; const S = this.state, n = S.length; this.odd = !this.odd;
    if (this.odd) { let b = -1, o = 1e9; for (let i = 0; i < n; i++) if (S[i].hot && S[i].at < o) { o = S[i].at; b = i; } if (b >= 0) return b; } let b = 0; for (let i = 1; i < n; i++) if (S[i].at < S[b].at) b = i; return b;
  }
  shoot(i) { const s = this.meter(i, Math.min(0.5, this.t - s0(this.state[i].at, this.t))), u = this.mat.uniforms.uA; u.value = this.blank; this.g.shot(this.eye, this.rt, i, this.sight, s.night ? NIGHT : 0); u.value = this.rt.texture; s.at = this.t; }
}
const s0 = (at, t) => (at < 0 ? t - 0.5 : at);
export const NIGHT = 15;   // сила ночного прожектора камеры
