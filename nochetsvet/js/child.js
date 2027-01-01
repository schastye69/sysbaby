// Четвёртое чудовище: Подкидыш. Ребёнок в грязной ночной рубашке, которого носят над полом
// щупальца, выросшие из его спины. Тело вылеплено в sculpt.js, щупальца - Tubes из beasts.js.
import * as THREE from '../vendor/three.min.js';
import { surf as lit, U, LGT, REDLIT } from './gfx.js';
const surf = (m, o = {}) => lit(m, { kin: 0.25, ...o });   // в белой больнице Подкидыш остаётся темнее людей
import { smin, cap, ell, n3, sculpt, easyGrid, keep } from './sculpt.js';
import { Beast, Tubes, NOISE, floor } from './beasts.js';
import { spotOf } from './hold.js';
import { Crawl } from './motion.js';

const V = THREE.Vector3, PI = Math.PI, hyp = Math.hypot, mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smax = (a, b, k) => -smin(-a, -b, k), rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const SIZE = 1.12, HINGE = [0, 0.074, 0.004], NECK = 0.775;

// ---- голова: начало координат в основании черепа, лицо смотрит в +z
const grin = (x) => 0.036 + 4.9 * x * x + 0.006 * Math.sin(x * 60);            // линия рваной улыбки
function skull(x, y, z) {
  const ax = Math.abs(x); let d = smin(ell(x, y, z, [0, 0.156, -0.012], [0.11, 0.112, 0.126]), ell(x, y, z, [0, 0.092, 0.034], [0.078, 0.092, 0.082]), 0.05);
  d = smin(d, ell(x, y, z, [0, 0.022, 0.062], [0.044, 0.03, 0.044]), 0.045);                                   // подбородок
  d = smin(d, ell(ax, y, z, [0.057, 0.09, 0.08], [0.023, 0.013, 0.02]), 0.022);                                 // скулы
  d = smin(d, cap(ax, y, z, [0.012, 0.143, 0.111], [0.066, 0.151, 0.084], 0.0105, 0.009), 0.022);               // надбровья
  d = smax(d, -ell(ax, y, z, [0.066, 0.052, 0.088], [0.018, 0.026, 0.02]), 0.03);                                // впалые щёки
  d = smin(d, ell(x, y, z, [-0.066, 0.216, -0.012], [0.05, 0.046, 0.06]) + n3(x * 46, y * 46, z * 46) * 0.004, 0.03);   // нарост на темени
  d = smin(d, ell(x, y, z, [-0.03, 0.253, -0.045], [0.026, 0.022, 0.028]), 0.024);
  const ear = Math.max(ell(ax, y, z, [0.112, 0.103, -0.006], [0.012, 0.031, 0.02]), -ell(ax, y, z, [0.121, 0.104, 0.004], [0.009, 0.02, 0.011])); d = smin(d, ear, 0.012);
  d = smin(d, cap(x, y, z, [0, 0.03, -0.02], [0, -0.09, -0.018], 0.031, 0.034), 0.035);                          // шея
  d = smax(d, -ell(ax, y, z, [0.043, 0.111, 0.119], [0.029, 0.0245, 0.033]), 0.013);                             // глубокие глазницы
  { const [ex, ey, ez, r] = EYE[x > 0 ? 0 : 1], lid = Math.max(hyp(x - ex, y - ey, z - ez) - r - 0.0034, -ell(x, y + (x - ex) * (x > 0 ? 0.25 : -0.45), z, [ex, ey - 0.0008, ez + r], [r * 0.93, r * 0.64, r * 0.9])); d = smin(d, lid, 0.007); }   // веки
  d = smin(d, cap(x, y, z, [0, 0.12, 0.112], [0, 0.083, 0.126], 0.0065, 0.0095), 0.012); d = smax(d, -ell(ax, y, z, [0.0062, 0.074, 0.134], [0.0036, 0.0055, 0.006]), 0.003);
  return d;
}
const EYE = [[0.0418, 0.1115, 0.0815, 0.0176], [-0.0412, 0.1095, 0.081, 0.0152]];   // x, y, z, радиус; левый больше
const mouth = (x, y, z) => { const ax = Math.abs(x), k = ax / 0.083, h = k < 1 ? 0.0042 * Math.sqrt(1 - k * k) : -0.01; const slot = Math.max(Math.abs(y - grin(x)) - h, ax - 0.083, 0.02 - z); return smin(slot, ell(x, y, z, [0, 0.046, 0.052], [0.056, 0.021, 0.055]), 0.01); };
const head = (x, y, z) => {
  let d = skull(x, y, z); const near = Math.abs(d) < 0.03;
  if (near) { const e = Math.abs(Math.abs(y - grin(x)) - 0.0085); if (z > 0.02 && Math.abs(x) < 0.09) d -= 0.0032 * Math.exp(-((e / 0.0045) ** 2)) * (0.6 + 0.6 * n3(x * 90, y * 60, z * 60)); d += n3(x * 34, y * 34, z * 34) * 0.0016 + Math.sin((y - Math.abs(x) * 0.35) * 330) * 0.0007 * ss(0.15, 0.18, y) * ss(0, 0.06, z); }
  return smax(d, -mouth(x, y, z), 0.003);
};
const jawW = (x, y, z) => cl((grin(x) - y) / 0.005 + 0.5) * ss(-0.03, 0.045, z) * (1 - ss(0.07, 0.1, Math.abs(x))) * ss(-0.05, -0.012, y + z * 0.4);

// ---- рубашка: мешком с узких плеч, подол рваный, на животе дыра
const HOLE = [0.012, 0.47, 0.1];
function gown(x, y, z) {
  const an = Math.atan2(z, x), t = cl((0.72 - y) / 0.44), fold = Math.sin(an * 7 + y * 3) * 0.6 + Math.sin(an * 12 + 1.3 - y * 5) * 0.4 + n3(x * 9, y * 5, z * 9) * 0.8, rx = 0.078 + 0.1 * t + fold * (0.003 + 0.015 * t), rz = 0.058 + 0.092 * t + fold * (0.003 + 0.016 * t), k = hyp(x / rx, z / rz), body = (k - 1) * Math.min(rx, rz) * 0.8;
  const hem = 0.3 + 0.045 * n3(Math.cos(an) * 3, 1, Math.sin(an) * 3) + 0.03 * Math.abs(Math.sin(an * 8.5)); let d = Math.max(body, y - 0.735, hem - y); d = Math.max(d, -Math.max((k - 1) * Math.min(rx, rz) * 0.8 + 0.011, y - 0.6));
  const ax = Math.abs(x); d = smin(d, cap(ax, y, z, [0.02, 0.716, -0.004], [0.098, 0.7, -0.002], 0.047, 0.041), 0.035); const sl = Math.max(cap(ax, y, z, [0.098, 0.7, -0.002], [0.142, 0.57, 0], 0.041, 0.05) + Math.sin(an * 5 + y * 40) * 0.002, -cap(ax, y, z, [0.13, 0.606, 0], [0.153, 0.53, 0], 0.036, 0.046)); d = smin(d, Math.max(sl, 0.566 + 0.02 * n3(x * 40, 3, z * 40) - y + (ax - 0.142) * 0.3), 0.02);
  d = smax(d, -ell(x, y, z, HOLE, [0.03 + 0.01 * n3(x * 50, y * 50, 2), 0.045, 0.07]), 0.004); return Math.max(d, -cap(x, y, z, [0, 0.76, -0.004], [0, 0.72, 0.004], 0.047, 0.04)) + n3(x * 26, y * 20, z * 26) * 0.0022;
}
// ---- рука и нога: вдоль -y, сгиб делает шейдер
function arm(x, y, z) { let d = smin(cap(x, y, z, [0, 0.01, 0], [0, -0.17, 0], 0.0235, 0.0165), cap(x, y, z, [0, -0.17, 0], [0, -0.34, 0], 0.0175, 0.0115), 0.012); d = smin(d, ell(x, y, z, [0, -0.17, -0.004], [0.0175, 0.019, 0.019]), 0.014); d = smin(d, ell(x, y, z, [0, -0.375, 0], [0.022, 0.032, 0.0105]), 0.014); for (let j = 0; j < 4; j++) { const q = j - 1.5, l = 1 - Math.abs(q) * 0.09, a = [q * 0.0118, -0.4, 0], b = [q * 0.017, -0.4 - 0.062 * l, 0.004], c = [q * 0.0185, -0.4 - 0.122 * l, 0.022]; d = smin(d, smin(cap(x, y, z, a, b, 0.0062, 0.0056), cap(x, y, z, b, c, 0.006, 0.0022), 0.003), 0.004); } return smin(d, cap(x, y, z, [0.02, -0.365, 0.002], [0.046, -0.42, 0.018], 0.0066, 0.0026), 0.007) + n3(x * 60, y * 40, z * 60) * 0.0011; }
function leg(x, y, z) { let d = smin(cap(x, y, z, [0, 0.03, 0], [0, -0.17, 0], 0.038, 0.0235), cap(x, y, z, [0, -0.17, 0], [0, -0.335, -0.004], 0.0235, 0.0145), 0.016); d = smin(d, ell(x, y, z, [0, -0.17, 0.008], [0.024, 0.024, 0.02]), 0.016); d = smin(d, cap(x, y, z, [0, -0.35, -0.012], [0, -0.362, 0.066], 0.0175, 0.013), 0.018); for (let j = 0; j < 5; j++) d = smin(d, cap(x, y, z, [(j - 2) * 0.0078, -0.363, 0.066], [(j - 2) * 0.0088, -0.367, 0.09 - Math.abs(j - 1.4) * 0.0045], 0.0062, 0.0046), 0.004); return Math.max(d, -0.374 - y) + n3(x * 50, y * 40, z * 50) * 0.0012; }

// ---- кожа: бледная, в пятнах, сквозь неё видны вены; грязь и мокрый блеск
const BUMP = 'float px1(){ return length(fwidth(vViewPosition)); } vec3 bmp(vec3 n,float h,float k){ vec3 p=-vViewPosition,sx=dFdx(p),sy=dFdy(p),r1=cross(sy,n),r2=cross(n,sx); float d=dot(sx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2)*k/max(abs(d),1e-12); float l=length(g); g*=min(1.,.75/max(l,1e-6))*smoothstep(.04,.42,abs(dot(n,normalize(vViewPosition)))); return normalize(n-g); }\n';
// чужая кровь: uGore - сколько её за ночь набралось, uGm - где: рот и подбородок, грудь, руки
const GOREC = `float gr=0.; if(uGore>.01&&uGm.w>0.){ float gd=length((vB-uGm.xyz)*vec3(1.,vB.y<uGm.y?.55:1.,1.))/uGm.w+(sn(vB*21.)-.5)*.9+(sn(vB*67.)-.5)*.35; gr=smoothstep(uGore*1.15,uGore*1.15-.18,gd); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.006,.007)*(.45+.8*sn(vB*48.)),gr*.94); }`, GOREE = `if(gr>.01){ roughnessFactor=mix(roughnessFactor,.16,gr); ${REDLIT} }`;
const SKINH = 'uniform float uHeat,uPulse,uGone,uGore; uniform vec4 uGm; varying vec3 vB,vD;\n' + NOISE + `float vein(vec3 p){ vec3 q=p+(vec3(sn(p*1.7),sn(p*1.7+7.),sn(p*1.7+13.))-.5)*1.1; float a=abs(sn(q)-.5),b=abs(sn(q*2.3+5.)-.5); return max(smoothstep(.045,.0,a),.6*smoothstep(.05,.0,b)); }\n`;
const SKINC = `if(sn(vWP*12.)<uGone) discard; float ve=vein(vB*17.), bl=sn(vB*22.)*.6+sn(vB*61.)*.4, dr=smoothstep(.48,.78,sn(vB*13.+4.)*.65+sn(vB*70.)*.35); vec3 sk=mix(vec3(.40,.385,.36),vec3(.225,.235,.265),smoothstep(.3,.75,bl)); sk=mix(sk,vec3(.085,.075,.135),ve*.6); sk=mix(sk,vec3(.105,.02,.02),vD.y*.9); sk*=mix(1.,.22,dr*.85); diffuseColor.rgb*=sk*2.; ${GOREC}`;
const SKINE = (wet) => `float po=sn(vB*340.)*.5+sn(vB*120.)*.5; { float f1=px1(); normal=bmp(normal,po*.0011*smoothstep(.0045,.0008,f1)+ve*.0016*smoothstep(.012,.002,f1),1.); } roughnessFactor=mix(${wet ? '.46,.74' : '.42,.7'},po)-vD.x*.2; { vec3 vv=normalize(vViewPosition); float sr=pow(1.-max(dot(vv,normal),0.),2.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.55,.5)*uSky*(.3+1.4*sr); } totalEmissiveRadiance+=vec3(.5,.05,.02)*vD.y*(.01+uHeat*.05)*(.6+.4*uPulse); ${GOREE}`;
const BEND = 'uniform float uB,uJ; attribute vec3 aD; varying vec3 vB,vD;\n';
const skin = (o, uni, x = {}) => surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.8, ...o }), { uniforms: uni, vhead: 'attribute vec3 aD; varying vec3 vB,vD;\n', vert: 'vB=position; vD=aD;', fhead: SKINH, color: SKINC, emit: SKINE(1), rim: 0.5, ...x });
// bmp использует vViewPosition, а она объявлена позже: вставляем функцию перед main
const late = (m) => { const h = m.onBeforeCompile; m.onBeforeCompile = (s) => { h(s); s.fragmentShader = s.fragmentShader.replace('void main() {', BUMP + 'void main() {'); }; const k = m.customProgramCacheKey; m.customProgramCacheKey = () => k() + 'bmp'; return m; };

// кожа щупалец одна на всех: и у самого Подкидыша, и у тех, что лезут из рукава за столом жребия
// рельеф соразмерен толщине (rk): на тонком кончике те же бугры были бы мельче точки экрана и рябили
export function feelers(scene, n, seg, rad, uni) {
  const T = new Tubes(scene, n, seg, rad, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, envMapIntensity: 1.3 }), { np: 8, plane: true, uniforms: uni, fhead: 'uniform float uHeat,uPulse,uGone;\n' + NOISE, rim: 0.6,
      color: 'if(sn(vWP*9.)<uGone) discard; vec3 tp=vec3(cos(vA)*1.6,sin(vA)*1.6,vT*(vR<8.?26.:9.)+vR*7.); float und=smoothstep(.15,.75,-cos(vA)), mo=sn(tp*1.3)*.6+sn(tp*4.)*.4; vec2 sc=vec2(abs(vA-3.1416)-.42,fract(vT*(vR<8.?30.:14.))-.5); sc.x*=1.25; float sd=length(sc), cup=smoothstep(.40,.33,sd)-smoothstep(.27,.12,sd)*1.5; cup*=step(abs(vA-3.1416),1.0)*smoothstep(.02,.12,vT); vec3 tc=mix(vec3(.018,.011,.016),vec3(.062,.034,.042),mo); tc=mix(tc,vec3(.17,.115,.11),und*.8); tc=mix(tc,vec3(.05,.01,.012),smoothstep(.24,.16,sd)*und); tc=mix(tc,vec3(.15,.085,.08),smoothstep(.1,.0,vT)*.6); if(vR>11.5) tc=mix(tc,vec3(.2,.075,.075),.5); diffuseColor.rgb=tc;',
      emit: '{ float f1=px1(), rk=clamp(vRad/.05,.02,1.), f2=f1/rk; normal=bmp(normal,rk*((cup*.0085*(vR<8.?1.:.35)+sin(vT*(vR<8.?150.:60.))*.0012)*smoothstep(.016,.003,f2)+sn(tp*7.)*.0026*smoothstep(.006,.0015,f2)+mo*.006*smoothstep(.024,.006,f2)),1.); roughnessFactor=.3+mo*.3+smoothstep(.003,.012,f1)*.12; } { float sr=pow(1.-max(dot(normalize(vViewPosition),normal),0.),2.); totalEmissiveRadiance+=vec3(.4,.2,.22)*uSky*sr*.3; }' });
  late(T.mesh.material); return T;
}

export class ChildView extends Beast {
  constructor(scene, tex) {
    super(scene); const uni = { uHeat: this.heat, uPulse: this.pulse, uGone: this.gone, uGore: this.gore = { value: 0 }, uGm: { value: new THREE.Vector4(0, 0, 0, 0) } }, R = rnd(77), at = (x, y, z, r) => ({ value: new THREE.Vector4(x, y, z, r) }); this.root.scale.setScalar(SIZE);
    this.tw = 0; this.twT = 0; this.tilt = 0.35; this.tiltT = 0.35; this.next = 1; this.lift = 0; this.dang = new V(); this.jaw = { value: 0 };
    this.foot = new Crawl(4, (i) => (i === 0 || i === 3 ? 0 : 1), (i) => (i % 2 ? -1 : 1)); this.im = new THREE.Matrix4(); this.qx = new THREE.Quaternion(); this.qz = new THREE.Quaternion(); this.look = [0, NECK + 0.125, 0.185]; this.armK = [0.17, 0.31]; this.back = [0.04, 0.62, -0.055]; this.fat = this.wavy = 1; this.kid = KID;
    if (new.target !== ChildView) { this.form(uni, scene); return; }   // «Утопленник» и «Кости»: те же повадки, своя плоть (wretch.js)
    const mesh = (g, m, p) => { const q = new THREE.Mesh(g, m); q.castShadow = true; q.frustumCulled = false; p.add(q); return q; };

    // тело
    this.body = new THREE.Group(); this.root.add(this.body);
    // рубашка в начале ночи грязная, но без крови: кровь ложится только от добычи (uGore)
    const cloth = (x, y, z) => { const st = Math.max(0, n3(x * 11, y * 9, z * 11)), low = ss(0.5, 0.3, y), w = 0.62 * (1 - Math.min(0.55, st * 1.1)) * (1 - low * 0.72) * (0.9 + 0.2 * n3(x * 60, y * 60, z * 60)); return [w, w * 1.04, w * (1.1 - st * 0.3), 0.97 - low * 0.2, 0, 0]; };
    mesh(sculpt(gown, [-0.23, 0.24, -0.21], [0.23, 0.78, 0.21], 0.0105, cloth), late(surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.3, side: THREE.DoubleSide }), { uniforms: { ...uni, uGm: at(0, 0.7, 0.14, 0.24), uTv: U.uTime }, vhead: 'uniform float uTv; attribute vec3 aD; varying vec3 vB,vD;\n', vert: 'vB=position; vD=aD; transformed.xz+=vec2(sin(uTv*1.9+position.y*11.),cos(uTv*1.5+position.x*9.))*.008*smoothstep(.6,.3,position.y);', fhead: 'uniform float uGone,uGore; uniform vec4 uGm; varying vec3 vB,vD;\n' + NOISE, color: 'if(sn(vWP*12.)<uGone) discard; float an1=atan(vB.z,vB.x); float wv=sin(an1*260.)*sin(vB.y*1300.); { float s1=sn(vB*15.)*.6+sn(vB*41.)*.4, s2=sn(vec3(an1*4.,vB.y*5.,3.)); diffuseColor.rgb*=mix(vec3(1.),vec3(.30,.24,.17),smoothstep(.46,.72,s1)*.9); diffuseColor.rgb*=mix(1.,.45,smoothstep(.55,.85,s2)); diffuseColor.rgb*=.86+.28*sn(vB*160.); }' + GOREC, emit: '{ float f1=px1(); normal=bmp(normal,wv*.00022*smoothstep(.0014,.0004,f1)+(sn(vB*70.)*.0016+sn(vB*190.)*.0007)*smoothstep(.006,.001,f1)+(sn(vec3(an1*9.,vB.y*7.,1.))*.005+sn(vec3(an1*17.,vB.y*19.+an1*3.,5.))*.0035),1.); } roughnessFactor=vD.x;' + GOREE, rim: 0.35 })), this.body);

    // голова
    this.hd = new THREE.Group(); this.body.add(this.hd); this.hd.position.y = NECK;
    const face = (x, y, z, a, b, c) => { const ax = Math.abs(x), L = x > 0 ? 1.2 : 1, eye = z > 0.03 ? Math.exp(-((Math.max(0, hyp((ax - 0.043) / L, (y - 0.112) / L) - 0.022) / 0.014) ** 2)) : 0, g = Math.abs(y - grin(x)), lip = z > 0.015 && ax < 0.096 ? Math.exp(-((g / 0.012) ** 2)) : 0, inside = skull(x, y, z) < -0.0045 ? 1 : 0; if (inside) return [0.09, 0.02, 0.02, 1, 0.5, jawW(x, y, z)]; const s = 1 - 0.55 * eye - 0.3 * lip, drip = z > 0.03 && y < grin(x) && ax < 0.07 ? Math.max(0, n3(x * 130, y * 9, 5)) : 0; return [0.62 * s, 0.6 * s * (1 - eye * 0.25), 0.6 * s, 0.35 + 0.6 * lip, Math.min(1, lip * 0.95 + eye * 0.45 + drip * 0.8), jawW(x, y, z)]; };
    const JAW = 'uniform float uJaw; const vec3 HG=vec3(' + HINGE.map((v) => v.toFixed(4)).join(',') + '); vec3 jaw(vec3 p,float w){ float a=uJaw*w,c=cos(a),s=sin(a); vec3 q=p-HG; return vec3(q.x*(1.-.12*uJaw*w),q.y*c-q.z*s,q.y*s+q.z*c)+HG; }\n';
    mesh(sculpt(head, [-0.15, -0.1, -0.16], [0.15, 0.29, 0.16], 0.0052, face), late(skin({}, { ...uni, uGm: at(0, 0.03, 0.1, 0.14), uJaw: this.jaw }, { vhead: JAW + 'attribute vec3 aD; varying vec3 vB,vD;\n', vnorm: 'objectNormal=jaw(objectNormal+HG,aD.z)-HG;', vert: 'vB=position; vD=vec3(aD.xy,0.); transformed=jaw(transformed,aD.z);' })), this.hd);

    // глаза: мутный белок в сосудах, точечный зрачок
    this.eyes = [1, -1].map((s) => { const e = mesh(new THREE.SphereGeometry(EYE[s > 0 ? 0 : 1][3], 28, 20), late(surf(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.06, envMapIntensity: 1.6 }), { uniforms: { ...uni, uIR: LGT.uIR }, vhead: 'varying vec3 vB;\n', vert: 'vB=normalize(position);', fhead: 'uniform float uHeat,uPulse,uGone,uIR; varying vec3 vB;\n' + NOISE, color: 'float ea=acos(clamp(vB.z,-1.,1.)), ang=atan(vB.y,vB.x); float ves=smoothstep(.09,.0,abs(sn(vec3(vB.xy*9.,2.)+sn(vB*5.)*1.3)-.5))*smoothstep(.35,.95,ea); vec3 wh=mix(vec3(.36,.33,.27),vec3(.24,.02,.015),ves*.8+smoothstep(.75,1.4,ea)*.6); float ir=smoothstep(.60,.55,ea), pu=smoothstep(.15,.12,ea); vec3 ic=mix(vec3(.52,.56,.54),vec3(.2,.24,.25),sn(vec3(ang*9.,ea*6.,1.)))*smoothstep(.62,.45,ea); diffuseColor.rgb=mix(mix(wh,ic,ir),vec3(.0),pu);', emit: 'totalEmissiveRadiance+=vec3(.75,.74,.6)*(ir*(1.-pu)*.8+.06)*(.02+uHeat*.2)*(1.-uGone); if(uIR>0.) totalEmissiveRadiance+=vec3(7.,7.4,6.6)*uIR*smoothstep(.05,.8,dot(normal,normalize(vViewPosition)))*smoothstep(1.25,.5,ea);' })), this.hd); e.castShadow = false; e.position.set(...EYE[s > 0 ? 0 : 1].slice(0, 3)); return e; });

    // зубы: мелкие, частые, вкривь и вкось; нижние ходят с челюстью
    this.jw = new THREE.Group(); this.jw.position.set(...HINGE); this.hd.add(this.jw); const tg = new THREE.ConeGeometry(0.0031, 0.017, 6, 3); { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * 0.7 + (p.getY(i) + 0.0085) ** 2 * -9); tg.translate(0, 0.0085, 0); tg.computeVertexNormals(); }
    const front = (x, y) => { let z = 0.17; while (z > 0 && skull(x, y, z) > 0) z -= 0.0015; return z; }, tm = surf(new THREE.MeshStandardMaterial({ color: 0x847a60, roughness: 0.28, envMapIntensity: 1.2 }), { rim: 0.2 });
    for (const up of [1, 0]) { const L = keep(() => { const L = []; for (let row = 0; row < 2; row++) for (let i = 0; i < 21; i++) { if (R() < 0.1) continue; const x = (i - 10) / 10 * 0.074 + (R() - 0.5) * 0.003, y = grin(x), z = front(x, y) - 0.0075 - row * 0.009, k = (1 - Math.abs(x) * 5) * (0.62 + R() * 0.75) * (row ? 0.8 : 1); L.push([x, y + (up ? 0.0075 : -0.0075), z, k]); } return L; }); const q = new THREE.InstancedMesh(tg, tm, L.length), o = new THREE.Object3D(); L.forEach(([x, y, z, k], i) => { o.position.set(x, y, z); if (!up) o.position.sub(this.jw.position); o.rotation.set((up ? PI : 0) + (R() - 0.5) * 0.5 + (up ? -0.12 : 0.12), (R() - 0.5) * 0.9, (R() - 0.5) * 0.5); o.scale.set(0.8 + R() * 0.5, k, 1); o.updateMatrix(); q.setMatrixAt(i, o.matrix); }); q.frustumCulled = false; (up ? this.hd : this.jw).add(q); }

    // волосы: редкие мокрые пряди, стекают по черепу и закрывают часть лица
    { const g = keep(() => { const P = [], N = [], I = [], C = [], n = 9; for (let c = 0; c < 78; c++) { let a = R() * PI * 2, h = 0.2 + R() * 0.8; const fr = Math.sin(a) > 0.45; if (fr && c % 3) a += PI; const c0 = new V(Math.cos(a) * Math.sqrt(1 - h * h), h, Math.sin(a) * Math.sqrt(1 - h * h) - 0.12), len = (0.2 + R() * 0.24) * (Math.sin(a) > 0.45 ? 0.8 : 1), tip = (R() - 0.5) * 0.05;
      for (let s = 0; s < 8; s++) { const d = c0.clone().add(new V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.2)).normalize(), p = new V(0, 0.15, -0.01).addScaledVector(d, 0.2); while (skull(p.x, p.y, p.z) > 0.002) p.addScaledVector(d, -0.002); const dir = d.clone().multiplyScalar(0.35).add(new V(d.x * 0.5, -0.1, d.z * 0.5)), l = len * (0.7 + R() * 0.5), b = P.length / 3, w = 0.0009 + R() * R() * 0.0024, ph = R() * 9; let q = p.clone();
        for (let i = 0; i <= n; i++) { const e = i / n; const nx = new V(q.x, 0, q.z + 0.01).normalize(), sd = new V(0, 1, 0).cross(nx).normalize(), ww = w * (1 - e * 0.85); for (const g of [-1, 1]) { P.push(q.x + sd.x * ww * g, q.y, q.z + sd.z * ww * g); N.push(nx.x + sd.x * g * 0.5, 0.25, nx.z + sd.z * g * 0.5); C.push(e * e); } if (i < n) { const v = b + i * 2; I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } dir.lerp(new V(Math.sin(ph + e * 7) * 0.12 + tip * e * 3, -1, Math.cos(ph * 2 + e * 5) * 0.1), 0.42).normalize(); q = q.clone().addScaledVector(dir, l / n); for (let k = 0; k < 14; k++) { const f = skull(q.x, q.y, q.z); if (f > 0.004) break; const o = new V(q.x, (q.y - 0.12) * 0.3, q.z + 0.005).normalize(); q.addScaledVector(o, 0.0035); } } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I); return easyGrid(g, Array.from({ length: 78 * 8 }, (_, r) => [r * (n + 1) * 2, n, 1])); }); this.hv = { value: new V() };
      mesh(g, surf(new THREE.MeshStandardMaterial({ color: 0x070505, roughness: 0.5, side: THREE.DoubleSide, envMapIntensity: 0.35 }), { uniforms: { ...uni, uHV: this.hv }, vhead: 'attribute float aH; uniform vec3 uHV;\n', vert: 'transformed+=uHV*aH;', rim: 0.12 }), this.hd).castShadow = false; }

    // руки и ноги
    const limb = (f, lo, hi, cell, J, dirt) => { const g = sculpt(f, lo, hi, cell, (x, y, z) => { const e = ss(dirt[0], dirt[1], y), v = 0.6 * (1 - 0.6 * e); return [v, v * (1 - e * 0.08), v * (1 - e * 0.14), 0.35 - e * 0.35, e * 0.28 * Math.max(0, n3(x * 60, y * 40, z * 60) + 0.4), 0]; }); return () => { const b = { value: 0 }; const m = late(skin({}, { ...uni, uGm: dirt[0] < -0.2 ? at(-1.19, -1.86, -1.19, 0.4) : at(0, 0, 0, 0), uB: b, uJ: { value: J } }, { vhead: BEND, vnorm: 'float bw=uB*smoothstep(uJ+.03,uJ-.03,position.y),bc=cos(bw),bs=sin(bw); objectNormal=vec3(objectNormal.x,objectNormal.y*bc-objectNormal.z*bs,objectNormal.y*bs+objectNormal.z*bc);', vert: 'vB=position*1.2+uJ*7.; vD=aD; transformed.y-=uJ; transformed=vec3(transformed.x,transformed.y*bc-transformed.z*bs,transformed.y*bs+transformed.z*bc); transformed.y+=uJ;' })); const G = new THREE.Group(), q = mesh(g, m, G); q.castShadow = false; this.body.add(G); return { g: G, b }; }; };
    const mkA = limb(arm, [-0.05, -0.54, -0.035], [0.06, 0.045, 0.05], 0.0062, -0.17, [-0.22, -0.44]), mkL = limb(leg, [-0.055, -0.385, -0.05], [0.055, 0.075, 0.11], 0.0075, -0.17, [-0.12, -0.36]);
    this.arms = [1, -1].map((s) => { const q = mkA(); q.g.position.set(0.128 * s, 0.685, 0); q.g.scale.x = s; q.s = s; return q; }); this.legs = [1, -1].map((s) => { const q = mkL(); q.g.position.set(0.062 * s, 0.374, -0.005); q.g.scale.x = s; q.s = s; return q; });

    // щупальца: 8 больших из спины, 4 из дыры в животе, 5 изо рта
    this.T = feelers(scene, 17, 40, 11, uni); this.extra.push(this.T.mesh);
    this.face = [this.hd];
  }
  update(m, a, dt, t, prey) {
    const B = this.base(m, a, dt, t, prey), { x, z, yaw, sp, sy, cy, rise, k } = B, H = this.heat.value, O = this.open.value, rc = Math.max(0, this.reach), wd = Math.max(0, -this.reach), mv = Math.min(1, sp / 2.5);
    // спокойный стоит на полу босиком; в движении и на охоте его поднимают щупальца
    const own = this.own, E = this.eye; this.T.own.value = own ? 1 : 0; this.lift = Math.max(0, this.sp1.rise.to(Math.max(mv * 0.72, cl(O * 1.35), own ? 0.66 : 0) * this.wake, dt)); const up = this.lift, bob = up * (Math.sin(t * 2.3) * 0.03 + this.foot.drop.x * 2.4);
    this.root.position.set(x, this.y + up * 1.02 + bob + (m.eat > 0 ? 0.12 : 0) - rc * 0.22 - this.stun * 0.25 - (1 - rise) * 0.5, z); this.root.rotation.y = yaw + Math.sin(t * 0.9) * 0.08;
    this.body.rotation.set((up * 0.16 + this.lean * (m.eat > 0 ? 0.35 : 0.75)) * (own ? 0.4 : 1) + (1 - rise) * 0.5 + this.dangF * up * 0.5, this.twist + Math.sin(t * 1.3) * 0.06 * up, this.bank + this.dangS * up * -0.5 + this.foot.roll.x * 1.8 * up + Math.sin(t * 1.05) * 0.04 + this.stun * Math.sin(t * 43) * 0.16); if (own) this.body.rotation.y += Math.atan2(Math.sin(E.yaw - this.root.rotation.y), Math.cos(E.yaw - this.root.rotation.y)) * 0.8 - this.twist;
    // голова живёт отдельно: замирает набок, срывается, мелко трясётся
    this.next -= dt; if (this.next <= 0) { this.next = 0.25 + Math.random() * (H > 0.5 ? 1.1 : 2.6); this.tiltT = (Math.random() - 0.5) * (Math.random() < 0.35 ? 2.3 : 1.1); this.twT = Math.random() < 0.45 ? 0.35 : 0; } this.twT -= dt; this.tilt += (this.tiltT * (1 - rc) - this.tilt) * k(26);
    const sh = this.twT > 0 ? Math.sin(t * 71) * 0.13 : 0, gig = Math.max(0, Math.sin(t * 0.8)) ** 3 * Math.sin(t * 24) * 0.02 * (1 - H * 0.5); this.hd.rotation.set(-up * 0.16 - this.lean * 0.6 + gig * 4 + Math.abs(this.tilt) * 0.12, this.headY * 0.85 + sh, this.tilt * 0.62 + sh * 0.5); this.body.position.y = gig;
    const HG = this.grasp(m, a, dt), hb = this.hb || 0, snap = ss(0.84, 0.97, hb), gape = hb > 0.05 ? ss(0.05, 0.7, hb) * (1 - snap) * 0.75 - snap * (0.05 + O * 0.2) : 0;
    this.jaw.value += ((0.05 + O * 0.34 + rc * 0.55 + (m.eat > 0 ? 0.5 : 0) + Math.max(0, gig) * 7 + gape) - this.jaw.value) * k(hb > 0.8 ? 34 : 14); this.jw.rotation.x = this.jaw.value; this.hv.value.set(Math.sin(t * 1.7) * 0.012 - Math.sin(this.tilt * 0.62) * 0.1, 0, -0.02 * mv * up - this.lean * 0.05);
    const lock = Math.max(O - 0.25, 0) * 1.3; this.eyes.forEach((e, i) => { const j = Math.floor(t * (i ? 3.1 : 2.3) + i * 5), r = (q) => { const v = Math.sin((j + i * 17) * q) * 4375.85; return v - Math.floor(v) - 0.5; }; e.rotation.set(mix(r(12.9) * 0.9 + (i ? -0.25 : 0.05), 0.12, cl(lock)), mix(r(7.7) * 0.9 + (i ? 0.2 : -0.12), 0, cl(lock)) + Math.sin(t * 60) * 0.02 * H, 0); });
    this.root.updateMatrixWorld(true); { const e0 = new V(...this.look).applyMatrix4(this.body.matrixWorld); this.seen(e0, x, z); if (own) { this.root.position.x += E.p.x - e0.x; this.root.position.z += E.p.z - e0.z; this.root.updateMatrixWorld(true); } }
    // руки: теребят воздух, на охоте тянутся к добыче
    this.arms.forEach((q, i) => { const o = i * 2.1, f = Math.max(H * 0.75, rc); q.g.rotation.set(-0.12 - f * 1.25 - wd * 0.9 + Math.sin(t * 1.9 + o) * 0.09 + Math.sin(t * 13 + o) * 0.03 * H, 0, q.s * (0.12 + 0.3 * up * (1 - f) + wd * 0.9 + Math.sin(t * 1.3 + o) * 0.05)); q.b.value = -(0.35 + 0.55 * (1 - rc) * f + Math.max(0, Math.sin(t * 2.6 + o * 2)) * 0.35 * (1 - f) + wd * 0.8); if (own) this.grab(q, i, dt, m, t); });
    // ноги болтаются, как у куклы
    const s = Math.sin(yaw), c = Math.cos(yaw), lf = this.vel.x * s + this.vel.z * c, ls = this.vel.x * c - this.vel.z * s; this.dang.x = cl(lf * 0.05 - this.dangF * 1.5, -0.9, 1); this.dang.y = cl(ls * 0.03 - this.dangS * 1.2, -0.5, 0.5); this.legs.forEach((q, i) => { const o = i * PI; q.g.rotation.set(up * (this.dang.x - 0.1 + Math.sin(t * 2.1 + o) * 0.13 + Math.sin(this.phase * 2.4 + o) * 0.2 * mv) - this.body.rotation.x * (1 - up), 0, -this.dang.y * up - q.s * 0.03); q.b.value = up * (0.38 + Math.sin(t * 1.7 + o) * 0.16 + this.dang.x * 0.5); });
    if (HG && hb > 0) {   // тянется ртом к шее или плечу: шея вытягивается, насколько может, дальше тело подносят щупальца
      this.root.updateMatrixWorld(true); const w = ss(0.1, 0.82, hb), s2 = HG.side; this.bitAt(HG, 0.2 * s2, 1.42, 0.07, B1); this.body.worldToLocal(B1); this.hh ||= this.hd.position.clone(); B2.copy(B1).sub(this.hh); const d = B2.length(); QB.setFromUnitVectors(ZZ, B2.normalize()); this.hd.quaternion.slerp(QB, w * 0.9); this.hd.position.copy(this.hh).addScaledVector(B2, Math.min(0.2, Math.max(0, d - 0.17)) * w + 0.02 * Math.sin(t * 38) * snap);
    } else if (this.hh) this.hd.position.copy(this.hh);
    this.root.updateMatrixWorld(true); this.maw.set(0, 0.06, 0.13).applyMatrix4(this.hd.matrixWorld); if (own) this.lamp();

    const F = new V(sy, 0, cy), X = new V(cy, 0, -sy), T = this.T, W = (q) => q.applyMatrix4(this.body.matrixWorld), y0 = this.y, P = new V(), fl = (p, r) => { if (p.y < y0 + r) p.y = y0 + r; return p; };
    // четыре опорных: переступают, кончик волочится по полу
    const O2 = this.wo || (this.wo = { slow: 0.34 }), st = 0.62 + up * 0.5; O2.x = x; O2.y = y0; O2.z = z; O2.vx = m.vx; O2.vz = m.vz; O2.reach = 0.85 + up * 0.5; O2.lift = 0.22 + Math.min(0.26, sp * 0.03); this.foot.update(dt, O2, (i, v) => v.set(x, y0, z).addScaledVector(X, (i % 2 ? -1 : 1) * st * (i > 1 ? 0.95 : 1.12)).addScaledVector(F, i > 1 ? -st * 1.05 : st * 0.7), floor);
    for (let i = 0; i < 4; i++) {
      const g = i % 2 ? -1 : 1, bk = i > 1 ? 1 : 0, f = this.foot.f[i];
      const A = W(new V(this.back[0] * g, this.back[1] - bk * 0.1, this.back[2])), D = f.p, out = P.set(D.x - A.x, 0, D.z - A.z).normalize().clone(), sd = new V(-out.z, 0, out.x), ap = A.y + (0.2 + up * 0.36) * rise - bk * 0.05, w = (n) => Math.sin(t * 2.4 + i * 1.9 - n) * 0.03 * this.wavy, b1 = A.clone().addScaledVector(F, -0.13).addScaledVector(X, g * 0.08); b1.y += 0.05;
      const p2 = A.clone().lerp(D, 0.24).addScaledVector(F, -0.1); p2.y = ap - 0.03; const p3 = A.clone().lerp(D, 0.58).addScaledVector(sd, w(2)); p3.y = mix(ap, D.y, 0.1); const p4 = A.clone().lerp(D, 0.9).addScaledVector(sd, w(3)); p4.y = mix(ap, D.y, 0.52); const p5 = fl(D.clone().addScaledVector(out, 0.03), 0.035), cu = i * 1.7 + 0.6, p6 = fl(D.clone().addScaledVector(out, 0.3).addScaledVector(sd, 0.09 * g + w(5) * 2), 0.02), p7 = fl(D.clone().addScaledVector(out, 0.4 + 0.08 * Math.cos(cu)).addScaledVector(sd, 0.24 * g + w(6) * 3), 0.012);
      [A, b1, p2, p3, p4, p5, p6, p7].forEach((p, n) => T.set(i, n, p, [0.05, 0.062, 0.056, 0.047, 0.04, 0.032, 0.02, 0.003][n] * SIZE * this.fat));
    }
    // рвёт штору или щиток: цель, край и доля усилия
    { const box = m.focus?.k === 'wires' ? m.focus : null, d = m.act > 0 ? m.gate || box : null, G = this.rip ||= { w: 0, x: 0, y: 1.2, z: 0, h: 0.5 }; if (d) { G.x = d.x; G.z = d.z; G.y = d === box && !m.gate ? 1.45 : 1.15; G.h = d === box && !m.gate ? 0.16 : 0.5; } G.w += ((d ? 1 : 0) - G.w) * k(d ? 9 : 6); }
    // четыре свободных: в покое лежат змеями, на охоте встают короной и целятся
    for (let i = 0; i < 4; i++) {
      const g = i % 2 ? -1 : 1, hi = i > 1 ? 1 : 0, A = W(new V(this.back[0] * 0.75 * g, this.back[1] + 0.06 - hi * 0.12, this.back[2] - 0.005)), L = 1.55 + hi * 0.35;
      const CL = HG && !hi ? this.coil(i, g, HG, A, X, F, t) : null;
      for (let n = 0; n < 8; n++) { const e = n / 7, wv = Math.sin(t * (1.7 + H * 1.8) + i * 2.3 - e * 5.5) * e * this.wavy, wu = Math.cos(t * (1.4 + H) + i * 1.3 - e * 4.5) * e * this.wavy; if (!n) { T.set(4 + i, 0, A, 0.042 * SIZE * this.fat); continue; }
        // покой: дуга назад и на пол
        const ca = A.clone().addScaledVector(X, g * (0.12 + L * 0.62 * e * (hi ? 0.45 : 1)) + wv * 0.14).addScaledVector(F, -0.12 - L * 0.55 * e * (hi ? 1.1 : 0.35) + wu * 0.08); ca.y = Math.max(y0 + 0.03, A.y + 0.22 * Math.sin(Math.min(1, e * 2.4) * PI) - Math.max(0, e - 0.2) * 1.5);
        // охота: дугой над головой, кончик нацелен вперёд и подкручен
        const cr = e > 0.62 ? (e - 0.62) * 2.4 : 0, hu = A.clone().addScaledVector(X, g * (0.85 - hi * 0.42) * Math.sin(e * 2.3) + wv * 0.16).addScaledVector(F, -0.5 * Math.sin(Math.min(1, e * 1.7) * PI) * (1 - e * 0.5) + e * e * (1.0 + hi * 0.25) - Math.sin(cr * 3) * 0.12); hu.y = A.y + (0.95 + hi * 0.4) * Math.sin(e * 2.15) + wu * 0.12 - (e > 0.7 ? (e - 0.7) * 0.5 : 0);
        const lu = A.clone().addScaledVector(X, g * (0.3 * Math.sin(e * PI) + 0.1) + wv * 0.05).addScaledVector(F, -0.1 + L * 1.35 * e); lu.y = A.y + 0.35 * Math.sin(e * PI) - e * 0.35 + wu * 0.05; const ba = A.clone().addScaledVector(X, g * 1.1 * e + wv * 0.1).addScaledVector(F, -0.75 * Math.sin(e * 2.4)); ba.y = A.y + 1.15 * Math.sin(e * 2.2);
        const sn = g === this.snS && !hi ? this.sn : 0; P.copy(ca).lerp(hu, ss(0.1, 0.75, O)).lerp(ba, Math.max(wd, -sn)).lerp(lu, Math.max(rc, sn)); if (CL) P.lerp(CL[n], this.clw); const G = this.rip; if (G.w > 0.01) { const q = (t * 1.35 + i * 0.27) % 1, hit = q < 0.3 ? ss(0, 0.3, q) : 1 - ss(0.42, 1, q), b = Math.sin(e * PI), C = B1.set(G.x, y0 + G.y + (hi ? G.h : -G.h * 0.7), G.z).addScaledVector(X, g * (0.14 + G.h * 0.45)).addScaledVector(F, -0.5 * (1 - hit) - (e > 0.86 ? 0.06 : 0)); C.y += (1 - hit) * 0.22; C.lerp(A, 1 - Math.min(1, e * 1.12)); C.y += b * (hi ? 0.5 : 0.22); C.addScaledVector(X, g * 0.34 * b); P.lerp(C, G.w * Math.min(1, e * 2)); } T.set(4 + i, n, fl(P, 0.02), CL && n > 2 ? L3([0, 0.048, 0.045, 0.039, 0.032, 0.024, 0.014, 0.002][n], CR[n], this.clw) * SIZE : [0, 0.048, 0.045, 0.039, 0.032, 0.024, 0.014, 0.002][n] * SIZE * this.fat); }
    }
    // из живота и изо рта
    if (!this.few) for (let i = 0; i < 9; i++) { const be = i < 4, j = be ? i : i - 4, an = be ? j * 1.57 + 0.5 : (j - 2) * 0.62, A = be ? W(new V(HOLE[0] + Math.cos(an) * 0.012, HOLE[1] + Math.sin(an) * 0.022, 0.05)) : new V(Math.sin(an) * 0.03, 0.038 - this.jaw.value * 0.02, 0.06).applyMatrix4(this.hd.matrixWorld), L = be ? 0.2 + 0.1 * (j % 2) + H * 0.14 : (0.05 + 0.4 * ss(0.3, 0.9, O) + rc * 0.45) * (0.75 + 0.25 * ((j * 3) % 4) / 3), r0 = be ? 0.0125 : 0.0082; for (let n = 0; n < 8; n++) { const e = n / 7, w = Math.sin(t * (3.2 + H * 3) + i * 1.7 - e * 5) * e, u = Math.cos(t * 2.7 + i * 2.1 - e * 4) * e; P.copy(A).addScaledVector(F, L * e * (be ? 0.75 : 0.95) + (be ? 0.05 : 0.035) * Math.min(1, e * 3)).addScaledVector(X, (be ? Math.cos(an) * 0.45 * L * e : Math.sin(an) * L * 0.42 * e) + w * L * 0.28); P.y += (be ? Math.sin(an) * 0.3 * L * e : 0) - L * e * e * (be ? 0.7 : 0.6 * (1 - rc)) + u * L * 0.2; T.set(8 + i, n, P, r0 * SIZE * (1 - e ** 1.6 * 0.88) * (be ? 1 : 0.3 + 0.7 * ss(0.12, 0.4, O))); } }
    T.up();
  }
  // щупальце-хват: доходит до тела и делает виток. Первое держит, второе страхует: за бедро, за вторую ногу, за другую руку
  coil(i, g, H, A, X, F, t) {
    const k = H.k, main = g === H.side || k === 'chest' || k === 'back', s = H.side, Q = (this.co ||= [0, 1].map(() => Array.from({ length: 8 }, () => new V())))[i]; let x, y, z, R, Rz, a0;
    if (k === 'head') { if (!main) return null; x = 0; y = 1.655; z = 0.02; R = 0.13; Rz = 0.15; }
    else if (k === 'waist') { if (main) { x = 0; y = 1.04; z = 0; R = 0.21; Rz = 0.175; } else { x = -s * 0.1; y = 0.66; z = 0.02; R = Rz = 0.095; } }
    else if (k === 'leg' || k === 'drag') { if (main) { x = s * 0.1; y = 0.17; z = 0.01; R = Rz = 0.075; } else { x = s * 0.1; y = 0.4; z = -0.01; R = Rz = 0.08; } }
    else if (k === 'arm') { if (main) { x = s * 0.42; y = 1.72; z = 0.09; R = Rz = 0.055; } else { x = 0; y = 1.0; z = 0; R = 0.21; Rz = 0.175; } }
    else { x = 0; y = main && g > 0 ? 1.28 : 1.0; z = 0; R = 0.225; Rz = 0.18; }
    if (!main && H.ph === 'hold' && k === 'waist' && Math.sin(t * 0.9) > 0.6) return null; const C = this.at(i, x, y, z, B1), ax = this.ax(0, 1, 0, B2), r = B3.copy(A).sub(C); r.addScaledVector(ax, -r.dot(ax)).normalize(); const u = B4.crossVectors(ax, r).multiplyScalar(g), bx = this.ax(1, 0, 0, B5), sq = 0.012 * Math.sin(t * 5 + i);
    a0 = 0.25; for (let n = 3; n < 8; n++) { const th = a0 + (n - 3) * 1.12, al = (n - 5) * 0.045 * (R > 0.12 ? 1 : 0.6), P = Q[n].copy(r).multiplyScalar(Math.cos(th)).addScaledVector(u, Math.sin(th)), e = Math.abs(P.dot(bx)); P.multiplyScalar(R * e + Rz * (1 - e) + CR[n] * SIZE * 0.8 + sq).addScaledVector(ax, al).add(C); }
    Q[0].copy(A); for (let n = 1; n < 3; n++) { const e = n / 3; Q[n].copy(A).lerp(Q[3], e).addScaledVector(X, g * 0.2 * Math.sin(e * PI)).addScaledVector(F, -0.1 * (1 - e)); Q[n].y += 0.2 * Math.sin(e * PI) * (k === 'drag' ? 0.3 : 1); } return Q;
  }
  // своя рука перед глазами: две кости по цели
  grab(q, i, dt, m, t) {
    const E = this.eye, w = this.gw || (this.gw = new V()), d = this.paw(i, dt, m, t, this.kid, w); w.applyMatrix4(this.im.copy(this.body.matrixWorld).invert()).sub(q.g.position); d.x *= q.s; const [l1, l2] = this.armK, L = cl(w.length(), Math.max(0.16, Math.abs(l1 - l2) + 0.02), l1 + l2 - 0.004), c = cl((L * L - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1), b = Math.acos(c); q.b.value = -b;
    const a0 = Math.atan2(l2 * Math.sin(b), l1 + l2 * c); w.normalize(); const p = Math.asin(cl(w.z, -1, 1)), r = Math.atan2(w.x, -w.y); q.g.rotation.set(0, 0, 0); this.qx.setFromAxisAngle(XA, -(p - a0)); this.qz.setFromAxisAngle(ZA, r); q.g.quaternion.copy(this.qz).multiply(this.qx); if (q.s < 0) { q.g.quaternion.y *= -1; q.g.quaternion.z *= -1; } void E;
  }
}
const B1 = new V(), B2 = new V(), B3 = new V(), B4 = new V(), B5 = new V(), ZZ = new V(0, 0, 1), QB = new THREE.Quaternion(), CR = [0, 0, 0, 0.037, 0.033, 0.028, 0.021, 0.006], L3 = (a, b, w) => a + (b - a) * w;
const XA = new V(1, 0, 0), ZA = new V(0, 0, 1), KID = { x: 0.2, y: -0.2, z: 0.36, r: 0.18, tip: 0.08 };
