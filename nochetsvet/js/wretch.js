// «Утопленник» и «Кости»: во что превращает неизвестный вирус. Кто из двух, решает случай, выбора в игре нет.
// Тело собрано заранее (own/m*.js: анатомия, рубашка расчётом ткани, запечённые складки, вены и тени), кости те же шестнадцать, что у людей.
// Повадки, хват и шаг щупалец - общие с Подкидышем (child.js): здесь только новая плоть поверх того же скелета движений.
import * as THREE from '../vendor/three.min.js';
import { surf, LGT, REDLIT, U } from './gfx.js';
import { img, paint, quads } from './hands.js';
import { unpack } from './hazmat.js';
import { ChildView } from './child.js';
import { Tubes, NOISE } from './beasts.js';
import { RIG } from './gardener.js';

const V = THREE.Vector3, M4 = THREE.Matrix4, PI = Math.PI, cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const K = 0.56, at = (n) => new V(RIG[n][1], RIG[n][2], RIG[n][3]);   // во сколько раз тело меньше человеческого
// limb - чем ходит, wave - насколько гибко, calm - приоткрытый рот в покое, glow - каким светом подсвечено само
export const KINDS = {
  drown: { file: 'm23', limb: 'octo', name: 'Утопленник', voice: 'drown', wave: 1, calm: 0.34, glow: 0x8fa9b4, wake: 'Утопленник поднялся', rest: 'Вы лежите в темноте, полные воды. Поднимайтесь.' },
  bone: { file: 'm24', limb: 'bone', name: 'Кости', voice: 'bone', wave: 0.3, calm: 0.42, glow: 0xb89c78, wake: 'Кости зашевелились', rest: 'Вы лежите в темноте, сухие и голодные. Поднимайтесь.' },
};
export const kindOf = (rnd) => (rnd() < 0.5 ? 'drown' : 'bone');
const kits = {};
export async function loadWretch(q) {
  for (const k in KINDS) { if (kits[k]) continue; const f = KINDS[k].file, s = q.tex < 1024 ? 0.5 : 1, [m, c, d] = await Promise.all([import(`../own/${f}.js`), img(f + '-c'), img(f + '-d')]), o = m.default, g = unpack(o), h = new THREE.BufferGeometry(); for (const n in g.attributes) h.setAttribute(n, g.attributes[n]); h.setIndex(g.index); h.boundingSphere = g.boundingSphere;
    h.setDrawRange(0, o.head * 3); g.setDrawRange(o.head * 3, (o.t - o.head) * 3); kits[k] = { head: h, body: g, gape: o.gape, piv: o.piv, map: paint(c, s, q.aniso), data: quads(d, s, q.aniso) }; }
}

// ---- лапы. Форма задаёт силуэт, а не только рисунок: у щупалец подошва плоская, у костей суставы толще
const FORM = {
  octo: 'float shp(float r,float t,float a){ float c=max(0.,-cos(a)); return 1.-.2*c*c+.05*sin(t*90.+2.*sin(a)+r*3.)*(1.-c)+.03*sin(t*37.+r*5.); }\n',
  bone: 'float shp(float r,float t,float a){ float q=abs(sin(t*40.8+r*1.7)); q*=q; return .68+.62*q*q*q*(1.-.35*t)+.1*max(0.,-cos(a))*(1.-q)+.03*sin(a*3.+t*9.+r); }\n',
};
const PX = 'float px1(){ return length(fwidth(vViewPosition)); } vec3 bmp(vec3 n,float h,float k){ vec3 p=-vViewPosition,sx=dFdx(p),sy=dFdy(p),r1=cross(sy,n),r2=cross(n,sx); float d=dot(sx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2)*k/max(abs(d),1e-12); float l=length(g); g*=min(1.,.75/max(l,1e-6))*smoothstep(.04,.42,abs(dot(n,normalize(vViewPosition)))); return normalize(n-g); }\n';
const late = (m, t = PX) => { const h = m.onBeforeCompile; m.onBeforeCompile = (s) => { h(s); s.fragmentShader = s.fragmentShader.replace('void main() {', t + 'void main() {'); }; const k = m.customProgramCacheKey; m.customProgramCacheKey = () => k() + 'px'; return m; };
const HIDE = {
  // мокрая серая кожа: пятна, слизь, светлая подошва
  octo: { color: 'if(sn(vWP*9.)<uGone) discard; vec3 tp=vec3(cos(vA)*1.5,sin(vA)*1.5,vT*24.+vR*7.); float und=smoothstep(.1,.8,-cos(vA)), mo=sn(tp*1.25)*.5+sn(tp*3.7)*.3+sn(tp*11.)*.2; vec3 tc=mix(vec3(.05,.045,.042),mix(vec3(.17,.15,.14),vec3(.32,.285,.265),smoothstep(.5,.72,mo)),smoothstep(.33,.5,mo)); tc=mix(tc,vec3(.44,.38,.33)*(.7+.5*mo),und); tc=mix(tc,vec3(.16,.05,.05),smoothstep(.1,.0,vT)*.6); diffuseColor.rgb=tc;',
    emit: '{ float f1=px1(), rk=clamp(vRad/.05,.02,1.), f2=f1/rk; normal=bmp(normal,rk*(sin(vT*170.+sn(tp*2.)*5.)*.0011*smoothstep(.014,.003,f2)*(1.-und)+sn(tp*9.)*.0022*smoothstep(.005,.0012,f2)+mo*.006*smoothstep(.024,.006,f2)),1.); roughnessFactor=.2+mo*.22+smoothstep(.003,.012,f1)*.14; }' },
  // голая кость: светлая на суставах, бурая и в потёках между ними, продольные борозды
  bone: { color: 'if(sn(vWP*9.)<uGone) discard; float jq=abs(sin(vT*40.8+vR*1.7)); jq*=jq; float jn=jq*jq*jq; vec3 tp=vec3(cos(vA)*1.3,sin(vA)*1.3,vT*22.+vR*7.); float mo=sn(tp*1.3)*.55+sn(tp*4.)*.3+sn(tp*13.)*.15, gv=sn(vec3(cos(vA)*7.,sin(vA)*7.,vT*9.+vR)); vec3 tc=mix(vec3(.47,.385,.255),vec3(.2,.125,.075),smoothstep(.42,.68,mo)*(1.-.75*jn)); tc=mix(tc,vec3(.09,.05,.032),smoothstep(.62,.8,gv)*(1.-jn)*.75); tc=mix(tc,vec3(.13,.03,.022),smoothstep(.16,.0,vT)*.7); tc*=.75+.45*jn+.15*mo; diffuseColor.rgb=tc;',
    emit: '{ float f1=px1(), rk=clamp(vRad/.05,.02,1.), f2=f1/rk; normal=bmp(normal,rk*(gv*.0045*(1.-jn)*smoothstep(.016,.004,f2)+sn(tp*16.)*.0014*smoothstep(.005,.0012,f2)+mo*.004*smoothstep(.024,.006,f2)),1.); roughnessFactor=.42+mo*.25-jn*.12; }' },
};
// присоска: чаша с ободком. Шип: изогнутый конус. Сидят на той же кривой, что и сама лапа, поэтому не отстают от неё
function studs(kind, n) {
  const P = [], N = [], I = [], S = [], m = kind === 'octo' ? 8 : 5, pr = kind === 'octo' ? [[1, -0.35], [1.08, 0.18], [0.84, 0.46], [0.52, 0.08], [0, -0.02]] : [[1, -0.3], [0.62, 2.2], [0, 6]];
  pr.forEach(([r, h], i) => { const a = pr[Math.max(0, i - 1)], b = pr[Math.min(pr.length - 1, i + 1)], dr = b[0] - a[0], dh = b[1] - a[1], l = Math.hypot(dr, dh) || 1; for (let j = 0; j < m; j++) { const t = j / m * PI * 2, c = Math.cos(t), s = Math.sin(t); P.push(r * c, h, r * s); N.push(dh / l * c, -dr / l, dh / l * s); if (i) { const p = (i - 1) * m, q = i * m, k = (j + 1) % m; I.push(p + j, q + j, p + k, p + k, q + j, q + k); } } });
  let sd = 7; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let r = 0; r < n; r++) if (kind === 'octo') { let t = 0.1; while (t < 0.95) { const k = (1 - t) ** 0.8; for (const s of [-1, 1]) S.push(r, t, PI + s * 0.5, 0.37); t += Math.max(0.012, 0.043 * k); } }
    else for (let j = 2; j < 13; j++) { const t = ((j + 0.5) * PI - r * 1.7) / 40.8; if (t < 0.06 || t > 0.97) continue; for (const s of [-1, 0, 1]) if (R() > 0.22) S.push(r, t + (R() - 0.5) * 0.012, s * 0.85 + (R() - 0.5) * 0.5, 0.26 + R() * 0.16); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(S), 4)); g.setIndex(I); g.instanceCount = S.length / 4; return g;
}
export function limbs(scene, kind, n, uni) {
  const T = new Tubes(scene, n, kind === 'bone' ? 84 : 52, kind === 'bone' ? 11 : 13, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, envMapIntensity: kind === 'bone' ? 0.8 : 1.5 }), { np: 8, plane: true, shape: FORM[kind], uniforms: uni, fhead: 'uniform float uHeat,uPulse,uGone;\n' + NOISE, rim: kind === 'bone' ? 0.2 : 0.35, kin: 0.9, lift: 0.35, ...HIDE[kind] }); late(T.mesh.material);
  const o = kind === 'octo', m = late(surf(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: o ? 0.3 : 0.45, envMapIntensity: o ? 0.6 : 0.35 }), { uniforms: { ...uni, uPts: { value: T.tex }, uOwn: T.own }, kin: 0.9, rim: 0.06, mute: 1, lift: 0.35,
    vhead: T.curve + 'attribute vec4 aS; varying vec3 vQ;\n', vnorm: `float tt=aS.y,ta=aS.z; vec4 tC=crv(aS.x,tt); vec3 tD,tS,tU; fram(aS.x,tt,tD,tS,tU); vec3 tN=tS*cos(ta)+tU*sin(ta), tB=cross(tN,tD); float tR=max(tC.w,.001), tk=tR*aS.w; vec3 tQ=position; ${o ? '' : 'tQ.x+=tQ.y*tQ.y*.05+tQ.y*.3;'} vQ=vec3(position.y,length(position.xz),tt); objectNormal=normalize(tD*normal.x+tN*normal.y+tB*normal.z);`, vert: 'transformed=tC.xyz+tN*tR*shp(aS.x,tt,ta)*.97+(tD*tQ.x+tN*tQ.y+tB*tQ.z)*tk;',
    fhead: 'uniform float uGone; varying vec3 vQ;\n' + NOISE, color: 'if(sn(vWP*9.)<uGone) discard; ' + (o ? 'diffuseColor.rgb=mix(vec3(.14,.07,.06),vec3(.5,.43,.37),smoothstep(.35,.85,vQ.y))*(.8+.4*sn(vWP*60.));' : 'diffuseColor.rgb=mix(vec3(.34,.25,.15),vec3(.5,.43,.31),smoothstep(0.,5.,vQ.x))*(.75+.4*sn(vQ*9.));') }), '');
  const q = T.studs = new THREE.Mesh(studs(kind, n), m); q.frustumCulled = false; q.receiveShadow = true; scene.add(q); return T;
}

// ---- тело
const HEADV = `uniform float uJaw; uniform vec3 uHV,uPiv; attribute vec4 aD; varying vec3 vB; varying vec2 vE; vec3 jaw(vec3 p,float w){ float a=uJaw*w,c=cos(a),s=sin(a); return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); }\n`;
function hide(uni, x) {
  return surf(new THREE.MeshStandardMaterial({ roughness: 0.5, envMapIntensity: 1 }), { uniforms: { ...uni, ...x, uIR: LGT.uIR, uTv: U.uTime }, ownNormal: true, kin: 0.9, rim: 0.2, mute: 1, lift: 0.4,
    vhead: 'uniform float uTv;\n' + HEADV, vnorm: 'objectNormal=jaw(objectNormal,aD.x);\n#ifdef USE_TANGENT\n objectTangent=jaw(objectTangent,aD.x);\n#endif',
    vert: 'vB=position; vE=vec2(aD.z,aD.y); transformed=jaw(transformed-uPiv,aD.x)+uPiv; transformed+=uHV*aD.w; transformed.xz+=vec2(sin(uTv*1.9+position.y*6.),cos(uTv*1.5+position.x*5.))*.014*aD.y;',
    fhead: 'uniform float uHeat,uPulse,uGone,uGore,uIR; varying vec3 vB; varying vec2 vE;\n' + NOISE,
    // чужая кровь ложится только от добычи: рот и подбородок, грудь, руки
    color: 'if(sn(vWP*12.)<uGone) discard; float gr=0.; if(uGore>.01){ vec3 ab=vec3(abs(vB.x),vB.yz); float n1=(sn(vB*12.)-.5)*.9+(sn(vB*41.)-.5)*.4, g1=length((vB-vec3(0.,1.56,.12))*vec3(1.,vB.y<1.56?.5:1.3,1.))/.2, g2=length((vB-vec3(.03,1.3,.15))*vec3(1.,.55,1.))/.3, g3=length(ab-vec3(.52,.9,.06))/.24; gr=smoothstep(uGore*1.2,uGore*1.2-.16,min(min(g1,g2+.18),g3)+n1)*(1.-vE.x); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.006,.007)*(.5+.75*sn(vB*33.)),gr*.94); }',
    emit: `vec4 oD=texture2D(normalMap,vNormalMapUv); { vec2 on=oD.xy*2.-1.; normal=normalize(tbn*vec3(on,sqrt(max(.06,1.-dot(on,on))))); roughnessFactor=clamp(oD.b,.06,1.); } if(gr>.01){ roughnessFactor=mix(roughnessFactor,.15,gr); ${REDLIT} } { float ey=step(.5,vE.x), sr=pow(1.-max(dot(normalize(vViewPosition),normal),0.),2.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.6,.55)*uSky*(.25+1.1*sr)*(1.-ey)+diffuseColor.rgb*ey*(.02+uHeat*.1); if(uIR>0.) totalEmissiveRadiance+=vec3(7.,7.4,6.6)*uIR*ey*smoothstep(.05,.8,dot(normal,normalize(vViewPosition))); }` });
}
// кадр кости: вдоль неё и куда смотрит сгиб. По нему она поворачивается без случайного скручивания
const X1 = new V(), Y1 = new V(), Z1 = new V(), P1 = new V(), P2 = new V(), D1 = new V(), D2 = new V(), R1 = new V(), R2 = new V(), MA = new M4(), MB = new M4();
const basis = (d, r, o) => { X1.copy(d).normalize(); Z1.crossVectors(X1, r).normalize(); Y1.crossVectors(Z1, X1); return o.makeBasis(X1, Y1, Z1); };
const REST = {}; for (const [n, to] of [['armL', 'foreL'], ['foreL', 'handL'], ['armR', 'foreR'], ['foreR', 'handR'], ['legL', 'shinL'], ['shinL', 'footL'], ['legR', 'shinR'], ['shinR', 'footR']]) { const a = at(n), d = at(to).sub(a), L = d.length(); REST[n] = { a, L, inv: basis(d, new V(0, 0, 1), new M4()).clone().transpose().multiply(new M4().makeTranslation(-a.x, -a.y, -a.z)) }; }
for (const s of 'LR') { for (const [n, p] of [['hand', 'fore'], ['foot', 'shin']]) { const a = at(n + s), d = at(n + s).sub(at(p + s)); REST[n + s] = { a, L: 0, inv: basis(d, new V(0, 0, 1), new M4()).clone().transpose().multiply(new M4().makeTranslation(-a.x, -a.y, -a.z)) }; } }

export class Wretch extends ChildView {
  // новая плоть вместо лепной: вызывается из конструктора Подкидыша
  form(uni, scene) {
    this.neck = at('head').y * K; this.look = [0, this.neck + 0.118, 0.15]; this.armK = [REST.armL.L * K, (REST.foreL.L + 0.13) * K]; this.back = [0.045, 1.3 * K, -0.1]; this.fat = 1.12; this.kid = { x: 0.19, y: -0.155, z: 0.36, r: 0.17, tip: 0.1 }; this.gore = uni.uGore; this.few = true;
    const grp = (p) => { const g = new THREE.Group(); p.add(g); return g; }; this.body = grp(this.root); this.hd = grp(this.body); this.hd.position.set(0, this.neck, at('head').z * K); this.jw = grp(this.hd); this.eyes = []; this.hv = { value: new V() };
    const part = (n) => [1, -1].map((s) => { const g = grp(this.body), p = at(n + 'L'); g.position.set(p.x * K * s, p.y * K, p.z * K); g.scale.x = s; return { g, b: { value: 0 }, s }; }); this.arms = part('arm'); this.legs = part('leg');
    const bones = Object.keys(RIG).map((n) => { const b = new THREE.Bone(), [, x, y, z] = RIG[n]; b.name = n; b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; b.userData.a = new V(x, y, z); return b; }); this.by = Object.fromEntries(bones.map((b) => [b.name, b])); const inv = bones.map((b) => new M4());   // матрица кости сразу переводит покой в мир
    this.skel = new THREE.Skeleton(bones, inv); this.uj = { value: 0 }; this.uPiv = { value: new V() }; const m = this.mat = hide(uni, { uJaw: this.uj, uHV: this.uhv = { value: new V() }, uPiv: this.uPiv }); m.normalScale.set(1, 1);
    const first = kits.drown; m.map = first.map; m.normalMap = first.data;
    const mesh = (g, p) => { const q = new THREE.SkinnedMesh(g, m); q.bindMode = 'detached'; q.bind(this.skel, new M4()); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.matrixAutoUpdate = false; p.add(q); return q; };
    this.flesh = new THREE.Group(); this.flesh.matrixAutoUpdate = false; scene.add(this.flesh); this.mh = mesh(first.head, this.flesh); this.mb = mesh(first.body, this.flesh); this.face = [this.mh]; this.glim = new V(); this.extra.push(this.flesh);
    this.Ts = { octo: limbs(scene, 'octo', 8, uni), bone: limbs(scene, 'bone', 8, uni) }; for (const k in this.Ts) this.extra.push(this.Ts[k].mesh, this.Ts[k].studs); this.vis = false; this.wear('drown');
  }
  wear(kind) {
    const k = kits[kind], D = KINDS[kind]; this.kind = kind; this.D = D; this.kit = k; this.mh.geometry = k.head; this.mb.geometry = k.body; this.mat.map = k.map; this.mat.normalMap = k.data; this.uPiv.value.set(0, k.piv[0], k.piv[1]); this.wavy = D.wave; this.T = this.Ts[D.limb]; this.show(this.vis);
  }
  show(v) { this.vis = v; this.root.visible = this.flesh.visible = v; for (const k in this.Ts) { const on = v && this.Ts[k] === this.T; this.Ts[k].mesh.visible = on; this.Ts[k].studs.visible = on && !this.afar; } }
  // присоски и шипы издалека не разобрать: дальше девяти метров их рисует только шкура лапы
  near(d) { const a = d > 9.5; if (a !== this.afar) { this.afar = a; this.show(this.vis); } }
  // из собственных глаз плечи подаются вперёд: руки тянутся к добыче, а туловища всё равно не видно
  update(m, a, dt, t, prey) { for (const q of this.arms) { const p = at('armL'); q.g.position.set(p.x * K * q.s, p.y * K + (this.own ? 0.03 : 0), p.z * K + (this.own ? 0.16 : 0)); } super.update(m, a, dt, t, prey); this.drive(dt, t); }
  put(n, p, d, r, s) { const q = REST[n], b = this.by[n]; basis(d, r, MA); MB.makeScale(s, s, s).setPosition(p); b.matrixWorld.copy(MB).multiply(MA).multiply(q.inv); }
  drive(dt, t) {
    const B = this.by, W = this.body.matrixWorld, up = this.lift, O = this.open.value; this.root.updateMatrixWorld(true); const s = X1.setFromMatrixColumn(W, 0).length() * K;
    const jo = Math.min(this.kit.gape + 0.06, this.D.calm + Math.max(0, this.jaw.value - 0.05) * 1.15); this.uj.value = jo - this.kit.gape; this.uhv.value.copy(this.hv.value).divideScalar(K);
    // подсвечивает снизу и спереди, а не изнутри рта: иначе лицо выгорает добела
    if (this.own) this.glim.copy(this.maw); else this.glim.set(0, this.neck - 0.16, 0.72).applyMatrix4(W);
    // грудь держат щупальца, таз и ноги под ней висят и отстают
    B.chest.matrixWorld.makeScale(K, K, K).premultiply(W); const bend = (n, par, x, z) => { const q = B[n].matrixWorld, p = B[par].userData.a; MA.makeRotationX(x); MB.makeRotationZ(z); MA.multiply(MB); q.copy(B[par].matrixWorld).multiply(MB.makeTranslation(p.x, p.y, p.z)).multiply(MA).multiply(MB.makeTranslation(-p.x, -p.y, -p.z)); };
    const bx = up * (0.13 + this.dang.x * 0.22 + Math.sin(t * 1.35) * 0.03), bz = up * (this.dang.y * 0.25 + Math.sin(t * 0.9) * 0.025); bend('spine', 'chest', bx, bz); bend('hips', 'spine', bx * 1.2, bz * 1.2);
    { const a0 = B.head.userData.a; B.head.matrixWorld.makeTranslation(-a0.x, -a0.y, -a0.z).premultiply(MB.makeScale(K, K, K)).premultiply(this.hd.matrixWorld); }
    const rot = (d, r, b, D, R) => { const c = Math.cos(b), q = Math.sin(b); D.copy(d).multiplyScalar(c).addScaledVector(r, -q); R.copy(r).multiplyScalar(c).addScaledVector(d, q); };   // сгиб: вдоль кости и вперёд
    for (let i = 0; i < 2; i++) { const S = i ? 'R' : 'L', e = i ? -1 : 1;
      { const q = this.arms[i], G = q.g.matrixWorld, b = q.b.value, tw = this.own ? 0.95 : 0.55 + 0.5 * O; D1.set(0, -1, 0).transformDirection(G); R1.set(0, 0, 1).transformDirection(G); P1.setFromMatrixPosition(G); this.put('arm' + S, P1, D1, R1, s); P1.addScaledVector(D1, REST.armL.L * s); rot(D1, R1, b, D2, R2); Z1.crossVectors(D2, R2).multiplyScalar(e); R1.copy(R2).multiplyScalar(Math.cos(tw * 0.5)).addScaledVector(Z1, Math.sin(tw * 0.5)); this.put('fore' + S, P1, D2, R1, s); P1.addScaledVector(D2, REST.foreL.L * s); Z1.crossVectors(D2, R2).multiplyScalar(e); R1.copy(R2).multiplyScalar(Math.cos(tw)).addScaledVector(Z1, Math.sin(tw)); this.hand(i, P1, D2, R1, S, s, t); }
      { const q = this.legs[i], G = q.g.matrixWorld, b = Math.max(0, q.b.value); D1.set(0, -1, 0).transformDirection(G); R1.set(0, 0, 1).transformDirection(G); P1.copy(B['leg' + S].userData.a).applyMatrix4(B.hips.matrixWorld); this.put('leg' + S, P1, D1, R1, s); P1.addScaledVector(D1, REST.legL.L * s); rot(D1, R1, b, D2, R2); this.put('shin' + S, P1, D2, R2, s); P1.addScaledVector(D2, REST.shinL.L * s); rot(D2, R2, up * (0.55 + Math.sin(t * 1.6 + i * 2) * 0.1), D1, R1); this.put('foot' + S, P1, D1, R1, s); }
    }
  }
  hand(i, p, d, r, S, s, t) { X1.crossVectors(d, r); const w = Math.sin(t * 2.2 + i * 1.7) * 0.06 + (this.own ? -0.12 : 0.16), c = Math.cos(w), q = Math.sin(w), e = i ? -1 : 1; D1.copy(d).multiplyScalar(c).addScaledVector(X1, q * e); R1.copy(r); this.put('hand' + S, p, D1, R1, s); }
}
