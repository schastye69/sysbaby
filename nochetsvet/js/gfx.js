// Конвейер кадра. Дорогой свет заменён световой картой: стены честно отбрасывают тень
// от каждой лампы, а стоит это одну выборку текстуры на пиксель.
import * as THREE from '../vendor/three.min.js';
import { W, H, R as ROOM, DOME, T } from './map.js';

// Настроено под планшеты: у чипов Apple сглаживание почти бесплатно, а полноэкранные проходы - нет
export const QUALITY = {
  low:    { name: 'Скорость', dpr: 1,    msaa: 2, vol: 5,  volScale: 0.18, ao: false, shadow: 768,  shadowEvery: 3, far: 30, leafFar: 19, aniso: 2, foliage: 0.42, tex: 512,  bloom: 4 },
  medium: { name: 'Баланс',   dpr: 1.3,  msaa: 2, vol: 7,  volScale: 0.2,  ao: false, shadow: 1024, shadowEvery: 2, far: 38, leafFar: 25, aniso: 4, foliage: 0.62, tex: 1024, bloom: 5 },
  high:   { name: 'Красота',  dpr: 1.7,  msaa: 4, vol: 14, volScale: 0.34, ao: true,  shadow: 2048, shadowEvery: 2, far: 52, leafFar: 34, aniso: 8, foliage: 0.9,  tex: 1024, bloom: 6 },
};

export const MOON_DIR = new THREE.Vector3(-0.42, 0.8, -0.38).normalize();
const LW = W * 2, LH = H * 2;

export class Lightfield {
  constructor(map) {
    this.map = map;
    this.data = new Uint16Array(LW * LH * 4);
    this.tex = new THREE.DataTexture(this.data, LW, LH, THREE.RGBAFormat, THREE.HalfFloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.wrapS = this.tex.wrapT = THREE.ClampToEdgeWrapping;
    this.base = new Float32Array(LW * LH * 3); this.sky = new Float32Array(LW * LH);
    this.masks = []; this.levels = []; this.last = [];
    this.occlusion();
  }
  blocked(x, z) { const tx = x | 0, tz = z | 0; if (tx < 0 || tz < 0 || tx >= W || tz >= H) return true; const i = tz * W + tx; return this.map.sight[i] > 2.2; }
  // Маска одной лампы: затухание, умноженное на видимость с мягким краем
  mask(lx, lz, rad) {
    const out = new Float32Array(LW * LH), c = this.map;
    const x0 = Math.max(0, ((lx - rad) * 2) | 0), x1 = Math.min(LW - 1, ((lx + rad) * 2) | 0), z0 = Math.max(0, ((lz - rad) * 2) | 0), z1 = Math.min(LH - 1, ((lz + rad) * 2) | 0);
    const src = [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]];
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const x = (i + 0.5) / 2, z = (j + 0.5) / 2, d = Math.hypot(x - lx, z - lz);
      if (d > rad) continue;
      let v = 0;
      for (const [ox, oz] of src) {
        const n = Math.ceil(d / 0.45); let ok = 1;
        for (let s = 1; s < n; s++) { const t = s / n, px = lx + ox + (x - lx - ox) * t, pz = lz + oz + (z - lz - oz) * t; if (this.blocked(px, pz)) { ok = 0; break; } }
        v += ok;
      }
      const f = 1 - d / rad;
      out[j * LW + i] = v / src.length * f * f / (0.35 + d * d * 0.055);
    }
    return out;
  }
  add(x, z, rad, r, g, b) { const m = this.mask(x, z, rad), o = this.base; for (let i = 0; i < m.length; i++) if (m[i]) { o[i * 3] += m[i] * r; o[i * 3 + 1] += m[i] * g; o[i * 3 + 2] += m[i] * b; } }
  lamp(x, z, rad, color) { this.masks.push({ m: this.mask(x, z, rad), c: color, x0: Math.max(0, ((x - rad) * 2) | 0), x1: Math.min(LW - 1, ((x + rad) * 2) | 0), z0: Math.max(0, ((z - rad) * 2) | 0), z1: Math.min(LH - 1, ((z + rad) * 2) | 0) }); this.levels.push(0); this.last.push(-1); }
  // Затенение у стен и под мебелью + сколько неба видно из комнаты
  occlusion() {
    const M = this.map;
    for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) {
      const x = (i + 0.5) / 2, z = (j + 0.5) / 2; let near = 9;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        const tx = (x | 0) + dx, tz = (z | 0) + dz; if (tx < 0 || tz < 0 || tx >= W || tz >= H) continue;
        const h = M.top[tz * W + tx], ty = M.type[tz * W + tx]; if (h < 0.7 && ty !== T.VOID) continue;
        const cx = Math.max(tx, Math.min(x, tx + 1)) - x, cz = Math.max(tz, Math.min(z, tz + 1)) - z; near = Math.min(near, Math.hypot(cx, cz) + (h < 2 && ty !== T.VOID ? 0.35 : 0));
      }
      const r = M.region[(z | 0) * W + (x | 0)], dark = r === ROOM.SHED || r === ROOM.BOILER ? 0.22 : r === ROOM.PASS ? 0.6 : 1;
      this.sky[j * LW + i] = dark * (0.38 + 0.62 * Math.min(1, near / 1.5));
    }
    const a = this.sky.slice(), s = this.sky;   // смягчить границы комнат
    for (let j = 2; j < LH - 2; j++) for (let i = 2; i < LW - 2; i++) { let v = 0; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) v += a[(j + q) * LW + i + p]; s[j * LW + i] = v / 25; }
  }
  update(force) {
    const D = this.data, half = THREE.DataUtils.toHalfFloat, b = this.base, A = (this.acc ||= new Float32Array(LW * LH * 3)); let dirty = force;
    if (force) { A.set(b); this.last.fill(0); for (let i = 0; i < LW * LH; i++) { D[i * 4] = half(b[i * 3]); D[i * 4 + 1] = half(b[i * 3 + 1]); D[i * 4 + 2] = half(b[i * 3 + 2]); D[i * 4 + 3] = half(this.sky[i]); } }
    for (let k = 0; k < this.levels.length; k++) {
      const v = this.levels[k], dv = v - Math.max(0, this.last[k]); if (Math.abs(dv) <= 0.012 && !(v === 0 && dv) && !(v === 1 && dv)) continue;
      const { m, c, x0, x1, z0, z1 } = this.masks[k]; this.last[k] = v; dirty = true;
      for (let j = z0; j <= z1; j++) for (let i = j * LW + x0, e = j * LW + x1; i <= e; i++) { const w = m[i] * dv; if (w) for (let q = 0; q < 3; q++) D[i * 4 + q] = half(Math.max(0, (A[i * 3 + q] += w * c[q]))); }
    }
    if (dirty) this.tex.needsUpdate = true;
  }
}

// Общие для всех материалов значения
export const U = {
  uLF: { value: null }, uMap: { value: new THREE.Vector2(W, H) }, uTime: { value: 0 }, uDawn: { value: 0 },
  uPush: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, -99, 0, 1)) }, uSky: { value: new THREE.Color(0.1, 0.14, 0.2) },
};

const VARY = 'varying vec3 vWP;\n';
const WIND = /* glsl */`
uniform float uTime; uniform vec4 uPush[5]; attribute float aBend;
vec3 sway(vec3 wp,float k){ float t=uTime; float g=sin(t*.7+wp.x*.21+wp.z*.17)*.5+sin(t*1.9+wp.x*.9+wp.z*1.3)*.22; vec3 d=vec3(g,0.,g*.6+sin(t*1.3+wp.z)*.15)*.075*k;
  for(int i=0;i<5;i++){ vec3 q=wp-uPush[i].xyz; float r=uPush[i].w, l=length(q.xz); float f=smoothstep(r,.1,l)*step(abs(q.y-.6),2.2); d.xz+=q.xz/max(l,.08)*f*.62*k; d.y-=f*.34*k; }
  return d; }
`;

// Свой расчёт света вместо стандартного: стандартный занимал 95% кадра.
// Луна с тенью, фонарик, три точечных, небо и одно отражение; у листвы только рассеянный свет.
const LIGHTS = `
float spc(vec3 L,vec3 V,vec3 N,float al,float a2){ vec3 H=normalize(L+V); float nh=max(dot(N,H),0.),lh=max(dot(L,H),.0),d=nh*nh*(a2-1.)+1.00001; return a2/(d*d*max(.1,lh*lh)*(al*4.+2.))*RECIPROCAL_PI; }
float win(float d,float c){ float q=d/c; q*=q; q=max(0.,1.-q*q); return q*q; }
`;
const lighting = (leaf) => `
  vec3 V1=normalize(vViewPosition), P1=-vViewPosition, alb1=material.diffuseContribution*RECIPROCAL_PI;
  ${leaf ? '' : 'float al1=max(roughnessFactor*roughnessFactor,.0064), a21=al1*al1; vec3 f01=mix(vec3(.04),diffuseColor.rgb,metalnessFactor), S1=vec3(0.);'}
  vec3 D1=vec3(0.);
  { vec3 L=directionalLights[0].direction; float nl=${leaf ? 'dot(normal,L)*.6+.4' : 'dot(normal,L)'}; if(nl>0.){ float sh=1.;
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0 && defined(SHADOWMAP_TYPE_PCF)
      vec3 sc=vDirectionalShadowCoord[0].xyz; sc.z+=directionalLightShadows[0].shadowBias;
      if(receiveShadow && all(greaterThan(sc,vec3(0.))) && all(lessThan(sc,vec3(1.)))){ ${leaf ? 'sh=texture(directionalShadowMap[0],sc);' : 'vec2 tx=.75/directionalLightShadows[0].shadowMapSize; sh=(texture(directionalShadowMap[0],sc+vec3(tx.x,tx.y*.4,0.))+texture(directionalShadowMap[0],sc+vec3(-tx.x*.6,tx.y*.7,0.))+texture(directionalShadowMap[0],sc+vec3(-tx.x*.1,-tx.y,0.)))*.3333;'} }
    #endif
    vec3 c=directionalLights[0].color*(nl*sh); D1+=c; ${leaf ? '' : 'S1+=c*spc(L,V1,normal,al1,a21);'} } }
  { vec3 q=spotLights[0].position-P1; float d=length(q); vec3 L=q/d; float cn=smoothstep(spotLights[0].coneCos,spotLights[0].penumbraCos,dot(L,spotLights[0].direction)); if(cn>0.){ vec3 c=spotLights[0].color*(cn*max(${leaf ? 'dot(normal,L)*.6+.4' : 'dot(normal,L)'},0.)*win(d,24.)/max(d*sqrt(d),.01)); D1+=c; ${leaf ? '' : 'S1+=c*spc(L,V1,normal,al1,a21);'} } }
  for(int i=0;i<3;i++){ vec3 q=pointLights[i].position-P1; float d2=dot(q,q), c1=pointLights[i].distance; if(d2<c1*c1){ float d=sqrt(d2); vec3 L=q/d; vec3 c=pointLights[i].color*(max(${leaf ? 'dot(normal,L)*.6+.4' : 'dot(normal,L)'},0.)*win(d,c1)/max(pow(d,1.62),.01)); D1+=c; ${leaf ? '' : 'if(i>0) S1+=c*spc(L,V1,normal,al1,a21);'} } }
  reflectedLight.directDiffuse+=D1*alb1; ${leaf ? '' : 'reflectedLight.directSpecular+=S1*f01;'}
  reflectedLight.indirectDiffuse+=(ambientLightColor+mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,dot(normal,hemisphereLights[0].direction)*.5+.5))*alb1;
  ${leaf ? '' : `
  #ifdef ENVMAP_TYPE_PMREM
  { vec3 R=inverseTransformDirection(reflect(-V1,normal),viewMatrix); vec4 k=roughnessFactor*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float nv=max(dot(normal,V1),0.); float a4=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y; vec2 ab=vec2(-1.04,1.04)*a4+k.zw;
    reflectedLight.indirectSpecular+=textureLod(envMap,envMapRotation*R,roughnessToMip(roughnessFactor)).rgb*envMapIntensity*(f01*ab.x+ab.y);
    reflectedLight.indirectDiffuse+=textureLod(envMap,envMapRotation*inverseTransformDirection(normal,viewMatrix),ENVMAP_MAX_LOD).rgb*envMapIntensity*material.diffuseContribution; }
  #endif`}
`;

// Свет для листвы: те же лампы, но посчитанные в вершинах. На пиксель остаётся одна выборка атласа.
const c3 = () => new THREE.Vector3();
export const LGT = {
  uMD: { value: MOON_DIR }, uMC: { value: c3() }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uShB: { value: -0.0006 }, uTP: { value: c3() }, uTD: { value: c3() }, uTC: { value: c3() }, uTK: { value: new THREE.Vector2(0.88, 0.97) },
  uPP: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uPC: { value: [c3(), c3(), c3()] }, uHS: { value: c3() }, uHG: { value: c3() }, uFar: { value: 25 }, uEnv: { value: null }, uEL: { value: 5 }, uEI: { value: 1 }, uTx: { value: 0.001 },
};
export function leafMaterial(atlas) {
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, toneMapped: false, uniforms: { map: { value: atlas }, uLF: U.uLF, uMap: U.uMap, uTime: U.uTime, uPush: U.uPush, uSky: U.uSky, ...LGT },
    vertexShader: `precision highp sampler2DShadow; ${WIND}
      uniform sampler2D uLF; uniform vec2 uMap; uniform vec3 uMD,uMC,uTP,uTD,uTC,uHS,uHG,uSky; uniform sampler2DShadow uSh; uniform mat4 uShM; uniform float uShB,uFar; uniform vec2 uTK; uniform vec4 uPP[3]; uniform vec3 uPC[3];
      varying vec2 vUv; varying vec3 vL;
      float win(float d,float c){ float q=d/c; q*=q; q=max(0.,1.-q*q); return q*q; }
      void main(){ vUv=uv; vec3 o=instanceMatrix[3].xyz, wp=(instanceMatrix*vec4(position,1.)).xyz; float od=distance(o.xz,cameraPosition.xz); wp=mix(o,wp,smoothstep(uFar,uFar*.8,od)); wp+=sway(wp,aBend);
        vec3 N=normalize(mix(normalize(mat3(instanceMatrix)*normal),vec3(0.,1.,0.),.45)), D=vec3(0.);
        vec4 sc=uShM*vec4(wp,1.); sc.z+=uShB; float sh=1.; if(all(greaterThan(sc.xyz,vec3(0.)))&&all(lessThan(sc.xyz,vec3(1.)))) sh=textureLod(uSh,sc.xyz,0.); D+=uMC*(max(dot(N,uMD)*.6+.4,0.)*sh);
        { vec3 q=uTP-wp; float d=length(q); vec3 L=q/d; D+=uTC*(smoothstep(uTK.x,uTK.y,dot(L,uTD))*max(dot(N,L)*.6+.4,0.)*win(d,24.)/max(d*sqrt(d),.01)); }
        for(int i=0;i<3;i++){ vec3 q=uPP[i].xyz-wp; float d=length(q); if(d<uPP[i].w) D+=uPC[i]*(max(dot(N,q/d)*.6+.4,0.)*win(d,uPP[i].w)/max(pow(d,1.62),.01)); }
        vec4 lf=textureLod(uLF,(wp.xz+N.xz)/uMap,0.); float hy=max(wp.y,0.); D+=mix(uHG,uHS,N.y*.5+.5)*mix(1.,lf.a,exp(-hy*.55))+lf.rgb*exp(-max(hy-2.4,0.)*.3);
        vL=D*RECIPROCAL_PI;
        #ifdef USE_INSTANCING_COLOR
          vL*=instanceColor;
        #endif
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }`.replace('RECIPROCAL_PI', '.31830989'),
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying vec3 vL; void main(){ vec4 t=texture2D(map,vUv); float a=clamp((t.a-.42)/max(fwidth(t.a),1e-4)+.5,0.,1.); if(a<.02) discard; gl_FragColor=vec4(t.rgb*vL,a); }' });
  return m;
}

// Стены, полы, стволы, железо: скан, карта высот, лужи, тени и отражения одним коротким шейдером.
// o: { map, orm, normalMap, metal, env, wet: [от, до, темнота] }
let dots; const noise64 = () => { if (!dots) { const d = new Uint8Array(4096); let s = 9; for (let i = 0; i < 4096; i++) { s = (s * 16807) % 2147483647; d[i] = s >> 8; } dots = new THREE.DataTexture(d, 64, 64, THREE.RedFormat, THREE.UnsignedByteType); dots.wrapS = dots.wrapT = THREE.RepeatWrapping; dots.minFilter = dots.magFilter = THREE.LinearFilter; dots.unpackAlignment = 1; dots.needsUpdate = true; } return dots; };
export function worldMaterial(o) {
  o.orm.anisotropy = 1; o.normalMap.anisotropy = Math.min(2, o.normalMap.anisotropy);
  const w = o.wet; return new THREE.ShaderMaterial({ toneMapped: false, vertexColors: true, uniforms: { map: { value: o.map }, orm: { value: o.orm }, nrm: { value: o.normalMap }, uNz: { value: noise64() }, uLF: U.uLF, uMap: U.uMap, ...LGT },
    vertexShader: 'varying vec2 vUv; varying vec3 vP,vN; varying float vC; void main(){ vUv=uv; vC=color.r; vN=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `precision highp float; precision highp sampler2DShadow;
      uniform sampler2D map,orm,nrm,uLF; uniform vec2 uMap; uniform vec3 uMD,uMC,uTP,uTD,uTC,uHS,uHG; uniform sampler2DShadow uSh; uniform mat4 uShM; uniform float uShB,uEL,uEI,uTx; uniform vec2 uTK; uniform vec4 uPP[3]; uniform vec3 uPC[3]; uniform samplerCube uEnv;
      varying vec2 vUv; varying vec3 vP,vN; varying float vC;
      float win(float d,float c){ float q=d/c; q*=q; q=max(0.,1.-q*q); return q*q; }
      ${w ? 'uniform sampler2D uNz; float wn(vec2 p){ vec2 i=floor(p),f=p-i; return textureLod(uNz,(i+f*f*(3.-2.*f)+.5)/64.,0.).r; }' : ''}
      void main(){
        vec3 V=cameraPosition-vP; float vd=length(V); V/=vd; vec3 alb=texture2D(map,vUv).rgb*vC, om=texture2D(orm,vUv).rgb; float cav=om.r, ro=om.g; vec3 N0=normalize(vN),N=N0;
        ${w ? `float wt=wn(vP.xz*.42)*.62+wn(vP.xz*1.7+vP.y)*.38; wt=smoothstep(${w[0]},${w[1]},wt); alb*=mix(1.,${w[2]},wt); ro=mix(ro,.07,wt);` : ''}
        vec3 m=texture2D(nrm,vUv).xyz*2.-1.; m.xy*=${w ? '1.-wt*.8' : '1.'};
        vec3 q0=dFdx(vP),q1=dFdy(vP); vec2 s0=dFdx(vUv),s1=dFdy(vUv); vec3 a1=cross(q1,N0),a0=cross(N0,q0),T=a1*s0.x+a0*s1.x,B=a1*s0.y+a0*s1.y; float dt=max(dot(T,T),dot(B,B)); if(dt>0.){ dt=inversesqrt(dt); N=normalize(T*(m.x*dt)+B*(m.y*dt)+N0*m.z); }
        float al=max(ro*ro,.0064), a2=al*al, nv=max(dot(N,V),0.); vec3 D=vec3(0.),S=vec3(0.),H; float nl,nh,lh,g;
        #define SPEC(L,c) H=normalize(L+V); nh=max(dot(N,H),0.); lh=max(dot(L,H),0.); g=nh*nh*(a2-1.)+1.00001; S+=(c)*(a2/(g*g*max(.1,lh*lh)*(al*4.+2.)));
        nl=dot(N,uMD); if(nl>0.){ vec4 sc=uShM*vec4(vP+N0*.035,1.); sc.z+=uShB; float sh=1.; if(all(greaterThan(sc.xyz,vec3(0.)))&&all(lessThan(sc.xyz,vec3(1.)))){ sh=textureLod(uSh,sc.xyz+vec3(uTx,uTx*.5,0.),0.); if(vd<18.) sh=(sh+textureLod(uSh,sc.xyz+vec3(-uTx*.8,uTx*.4,0.),0.)+textureLod(uSh,sc.xyz+vec3(-uTx*.1,-uTx,0.),0.))*.3333; } if(sh>0.){ vec3 c=uMC*(nl*sh); D+=c; SPEC(uMD,c) } }
        { vec3 q=uTP-vP; float d=length(q); vec3 L=q/d; float cn=smoothstep(uTK.x,uTK.y,dot(L,uTD)); nl=dot(N,L); if(cn>0.&&nl>0.){ vec3 c=uTC*(cn*nl*win(d,24.)/max(d*sqrt(d),.01)); D+=c; SPEC(L,c) } }
        for(int i=0;i<3;i++){ vec3 q=uPP[i].xyz-vP; float d2=dot(q,q),r=uPP[i].w; if(d2<r*r){ float d=sqrt(d2); vec3 L=q/d; nl=dot(N,L); if(nl>0.){ vec3 c=uPC[i]*(nl*win(d,r)/max(pow(d,1.62),.01)); D+=c; SPEC(L,c) } } }
        // световая карта: свет ламп, его направление и отсвет вдоль отражения
        const vec3 LU=vec3(.3,.6,.1); vec2 pu=(vP.xz+N.xz)/uMap; vec4 lf=textureLod(uLF,pu,0.); float hy=max(vP.y,0.), fall=exp(-max(hy-2.4,0.)*.3), occ=mix(1.,lf.a,exp(-hy*.55))*mix(.45,1.,cav), l0=dot(lf.rgb,LU), k1=.8;
        if(l0>.004){ vec2 gr=vec2(dot(textureLod(uLF,pu+vec2(.9,0.)/uMap,0.).rgb,LU),dot(textureLod(uLF,pu+vec2(0.,.9)/uMap,0.).rgb,LU))-l0; float gl1=length(gr); vec3 ld=normalize(vec3(gr.x,gl1*.55+1e-5,gr.y)); k1=mix(.8,pow(max(0.,dot(N,ld)*.62+.38),1.5)*1.75,smoothstep(0.,.05,gl1/(l0+.004))); }
        vec3 dc=alb*${(1 - (o.metal || 0)).toFixed(2)}, f0=mix(vec3(.04),alb,${(o.metal || 0).toFixed(2)}), R=reflect(-V,N);
        vec4 k=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a4=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y; vec2 ab=vec2(-1.04,1.04)*a4+k.zw;
        vec3 amb=mix(uHG,uHS,N.y*.5+.5)*.3183+textureLod(uEnv,N,uEL).rgb*uEI*${(o.env || 0.9).toFixed(2)};
        vec3 col=dc*(D*.3183+amb*occ+lf.rgb*(fall*.3183*k1*mix(.5,1.,cav)))+S*f0*.3183+textureLod(uEnv,R,uEL*ro*(2.-ro)).rgb*(uEI*${(o.env || 0.9).toFixed(2)}*occ*occ)*(f0*ab.x+ab.y);
        float gl=(1.-ro)*(1.-ro); if(gl>.02){ float fr=.045+.7*pow(1.-nv,4.); col+=textureLod(uLF,(vP.xz+R.xz*3.4)/uMap,0.).rgb*(fall*gl*fr)*${o.metal ? `mix(vec3(1.),alb*3.,${o.metal.toFixed(2)})` : '1.'}; }
        gl_FragColor=vec4(col,1.); }` });
}

// Стёкла: занимают пол-экрана, поэтому изморозь и потёки взяты из готовой картинки шума
export function glassMaterial() {
  const n = 512, d = new Uint8Array(n * n * 2), h = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x, y, px, py, s) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = h(i % px, j % py, s), b = h((i + 1) % px, j % py, s), c = h(i % px, (j + 1) % py, s), e = h((i + 1) % px, (j + 1) % py, s); return a + (b - a) * f + (c - a + (a - b - c + e) * f) * g; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, i = (y * n + x) * 2; d[i] = 255 * (vn(u * 24, v * 24, 24, 24, 1) * 0.5 + vn(u * 72, v * 72, 72, 72, 2) * 0.3 + vn(u * 216, v * 216, 216, 216, 3) * 0.2); d[i + 1] = 255 * vn(u * 112, v * 6, 112, 6, 4); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { nz: { value: t }, uLF: U.uLF, uMap: U.uMap, ...LGT },
    vertexShader: 'varying vec3 vP,vN; void main(){ vN=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `precision highp float; uniform sampler2D nz,uLF; uniform vec2 uMap,uTK; uniform vec3 uMD,uMC,uTP,uTD,uTC,uHS; uniform float uEL,uEI; uniform vec4 uPP[3]; uniform vec3 uPC[3]; uniform samplerCube uEnv; varying vec3 vP,vN;
      void main(){ vec3 V=cameraPosition-vP; float vd=length(V); V/=vd; vec3 N=normalize(vN); if(dot(N,V)<0.) N=-N; vec2 z=texture2D(nz,vec2(vP.x+vP.z,vP.y)*.125).rg;
        float fs=smoothstep(.42,.78,z.x+.16*smoothstep(3.,.9,vP.y)), a=.07+fs*.42+smoothstep(.62,.9,z.y)*.1; vec3 alb=mix(vec3(.12,.17,.16),vec3(.62,.72,.76),fs), D=uHS+uMC*max(dot(N,uMD),0.), S=vec3(0.);
        { vec3 q=uTP-vP; float d=length(q); vec3 L=q/d; float cn=smoothstep(uTK.x,uTK.y,dot(L,uTD))*max(dot(N,L),0.); if(cn>0.&&d<24.){ vec3 c=uTC*(cn/max(d*sqrt(d),.01)); D+=c; vec3 H=normalize(L+V); float nh=max(dot(N,H),0.),g=nh*nh*(.0006554-1.)+1.00001; S+=c*(.0006554/(g*g*max(.1,dot(L,H)*dot(L,H))*2.1)); } }
        for(int i=1;i<3;i++){ vec3 q=uPP[i].xyz-vP; float d2=dot(q,q),r=uPP[i].w; if(d2<r*r){ float d=sqrt(d2),w=1.-d/r; D+=uPC[i]*(abs(dot(N,q/d))*w*w/max(d*sqrt(d),.01)); } }
        vec4 lf=textureLod(uLF,(vP.xz+N.xz)/uMap,0.); D=D*mix(1.,lf.a,.4)+lf.rgb*exp(-max(vP.y-2.4,0.)*.3); float f=.04+.96*pow(1.-max(dot(N,V),0.),5.);
        gl_FragColor=vec4(alb*D*.3183+S*.0127+textureLod(uEnv,reflect(-V,N),uEL*.29).rgb*(uEI*1.6*f),a); }` });
}

// Встраивает световую карту в любой MeshStandardMaterial
export function surf(mat, o = {}) {
  const extra = o.uniforms || {};
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, extra);
    s.vertexShader = VARY + (o.wind ? WIND : '') + (o.vhead || '') + '\n' + s.vertexShader;
    if (o.wind) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wq=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; mat3 iMt=mat3(instanceMatrix); vec3 dSw=sway(wq,aBend); transformed+=(dSw*iMt)/vec3(dot(iMt[0],iMt[0]),dot(iMt[1],iMt[1]),dot(iMt[2],iMt[2]));
      #else
        transformed+=sway((modelMatrix*vec4(position,1.)).xyz,aBend);
      #endif`);
    if (o.vert) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vert);
    if (o.vnorm) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vnorm);
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w4=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        w4=instanceMatrix*w4;
      #endif
      vWP=(modelMatrix*w4).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', 'PhysicalMaterial material; material.diffuseColor=diffuseColor.rgb; material.diffuseContribution=diffuseColor.rgb*(1.-metalnessFactor);')
      .replace('#include <lights_fragment_begin>', lighting(!!o.leaf)).replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '').replace('void main() {', LIGHTS + 'void main() {');
    s.fragmentShader = VARY + `uniform sampler2D uLF; uniform vec2 uMap; uniform float uTime,uDawn; uniform vec3 uSky;\n` + (o.fhead || '') + '\n' + s.fragmentShader;
    if (o.orm) s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'vec4 ormT=texture2D(roughnessMap,vRoughnessMapUv); float roughnessFactor=roughness*ormT.g; float cav=ormT.r;');
    if (o.color) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.color);
    if (o.leaf) s.fragmentShader = s.fragmentShader.replace('float faceDirection', 'float faceDirection').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.45));');
    if (o.emit) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.emit);
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { vec3 nW=inverseTransformDirection(normal,viewMatrix);
        vec4 lf=texture2D(uLF,(vWP.xz+nW.xz*1.0)/uMap); float hy=max(vWP.y,0.);
        float fall=exp(-max(hy-2.4,0.)*.3); float occ=mix(1.,lf.a,exp(-hy*.55));
        ${o.orm ? 'occ*=mix(.45,1.,cav);' : ''}
        reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=occ*occ;
        vec3 lamp=lf.rgb*fall; vec3 alb=material.diffuseContribution*RECIPROCAL_PI;
        float shade1=1.;
        ${o.leaf ? '' : `{ const vec3 LU=vec3(.3,.6,.1); vec2 pu=(vWP.xz+nW.xz)/uMap; float l0=dot(lf.rgb,LU); vec2 gr=vec2(dot(texture2D(uLF,pu+vec2(.9,0.)/uMap).rgb,LU),dot(texture2D(uLF,pu+vec2(0.,.9)/uMap).rgb,LU))-l0; float gl1=length(gr); vec3 ld=normalize(vec3(gr.x,gl1*.55+1e-5,gr.y)); float st=smoothstep(.0,.05,gl1/(l0+.004)); shade1=mix(.8,pow(max(0.,dot(nW,ld)*.62+.38),1.5)*1.75,st); }`}
        reflectedLight.indirectDiffuse+=lamp*alb*shade1*${o.orm ? 'mix(.5,1.,cav)' : '1.'};
        ${o.leaf ? '' : `vec3 vW=normalize(cameraPosition-vWP), rW=reflect(-vW,nW); float gl=(1.-roughnessFactor); gl*=gl;
        vec3 far1=texture2D(uLF,(vWP.xz+rW.xz*3.4)/uMap).rgb;
        float fr=.045+.7*pow(1.-max(dot(nW,vW),0.),4.); reflectedLight.indirectSpecular+=far1*fall*gl*fr*mix(vec3(1.),diffuseColor.rgb*3.,metalnessFactor);`}
      }`);
    if (o.rim) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float rf=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.); outgoingLight+=uSky*rf*${o.rim.toFixed(2)}; }\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => JSON.stringify([o.wind, o.orm, o.leaf, o.rim, o.color, o.emit, o.vert, o.vnorm, o.fhead, o.vhead]);
  return mat;
}

// Что отражают мокрые поверхности: переплёт окон с луной за стеклом и тёплый отсвет лампы сбоку
export function makeEnv(renderer) {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 40), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uMoon: { value: MOON_DIR } }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 uMoon; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
    void main(){ vec3 n=normalize(d); vec2 q=vec2(atan(n.z,n.x)*3.1831,n.y*5.5); vec2 i=floor(q),f=fract(q); float pane=smoothstep(.05,.09,f.x)*smoothstep(.95,.91,f.x)*smoothstep(.06,.1,f.y)*smoothstep(.94,.9,f.y); float r=h(i); float m=max(0.,dot(n,uMoon)); float up=smoothstep(.02,.3,n.y);
      vec3 c=vec3(.004,.005,.006); c+=vec3(.16,.24,.36)*pane*up*(.12+.55*r*r)*(.25+1.7*pow(m,2.)); c+=vec3(1.6,2.1,2.9)*pow(m,60.)*pane; vec3 L=normalize(vec3(-.75,.28,.62)); c+=vec3(2.2,1.02,.34)*pow(max(0.,dot(n,L)),70.); c+=vec3(.05,.035,.02)*pow(max(0.,dot(n,L)),4.); gl_FragColor=vec4(c,1.); }` })));
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.012).texture;
}

const FS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (frag, uniforms, defines) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, uniforms, defines: defines || {}, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });

export class Gfx {
  constructor(canvas, q) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(72, 1, 0.08, 260);
    this.q = QUALITY[q]; this.scale = 1; this.frame = 0;
    this.moon = new THREE.DirectionalLight(0xa9c4ff, 1.5); this.moon.castShadow = true;
    const c = this.moon.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 90; this.moon.shadow.bias = -0.0006; this.moon.shadow.normalBias = 0.035; this.moon.shadow.radius = 2.2;
    this.hemi = new THREE.HemisphereLight(0x5a7396, 0x14100c, 0.5);
    this.torch = new THREE.SpotLight(0xffd9a2, 0, 24, 0.5, 0.75, 1.5);
    this.hero = new THREE.PointLight(0xffc896, 0, 8, 1.7); this.maw = new THREE.PointLight(0xff2438, 0, 13, 1.6); this.near = new THREE.PointLight(0xffb45e, 0, 12, 1.6);
    this.scene.add(this.moon, this.moon.target, this.hemi, this.torch, this.torch.target, this.hero, this.maw, this.near);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    this.fx = { fear: 0, hurt: 0, flash: new THREE.Color(0, 0, 0), sat: 1, fade: 1, sense: 0, exp: 1.25 };
    this.size = [0, 0]; this.pack = this.canPack(); this.setup();
  }
  // Цвет в 4 байтах вместо 8: вдвое меньше обмена с памятью, а на планшете кадр упирается именно в неё
  canPack() {
    const gl = this.r.getContext(); if (!gl.getExtension('EXT_color_buffer_float') || !THREE.UnsignedInt101111Type) return false;
    const b = gl.createRenderbuffer(), f = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 2, gl.R11F_G11F_B10F, 8, 8); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, b);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !gl.getError(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(b); return ok;
  }
  setQuality(k) { this.q = QUALITY[k]; this.scale = 1; this.dispose(); this.setup(); this.size = [0, 0]; if (this.moon.shadow.map) { this.moon.shadow.map.dispose(); this.moon.shadow.map = null; } this.moon.shadow.mapSize.set(this.q.shadow, this.q.shadow); }
  dispose() { for (const t of this.targets || []) t.dispose(); this.targets = []; }
  setup() {
    this.moon.shadow.mapSize.set(this.q.shadow, this.q.shadow);
    const v = (x) => ({ value: x });
    this.mVol = pass(`uniform sampler2D tD,uLF; uniform mat4 uInv; uniform vec3 uCam,uMoon,uFog,uSun,uTorchP,uTorchD,uMaw,uMawC; uniform vec2 uMap; uniform float uTime,uTorch,uMawI,uDens;
      float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 u=i.xy+i.z*37.; vec4 h=fract(sin(vec4(dot(u,vec2(127.1,311.7)),dot(u+vec2(1,0),vec2(127.1,311.7)),dot(u+vec2(0,1),vec2(127.1,311.7)),dot(u+vec2(1,1),vec2(127.1,311.7))))*43758.5); u+=37.; vec4 g=fract(sin(vec4(dot(u,vec2(127.1,311.7)),dot(u+vec2(1,0),vec2(127.1,311.7)),dot(u+vec2(0,1),vec2(127.1,311.7)),dot(u+vec2(1,1),vec2(127.1,311.7))))*43758.5); vec4 m=mix(h,g,f.z); vec2 q=mix(m.xz,m.yw,f.x); return mix(q.x,q.y,f.y); }
      // решётка крыши режет лунный свет на лучи
      float gobo(vec3 p){ vec2 q=p.xz+uMoon.xz/uMoon.y*(7.-p.y); vec2 a=abs(fract(q*.25)-.5)*4.; float b=smoothstep(.1,.35,a.x)*smoothstep(.1,.35,a.y); return b*smoothstep(.35,.7,n3(vec3(q*.16,2.))); }
      void main(){ float d=texture2D(tD,vUv).r; vec4 w=uInv*vec4(vUv*2.-1.,d*2.-1.,1.); w.xyz/=w.w; vec3 r=w.xyz-uCam; float L=length(r); r/=L; L=min(L,34.);
        ivec2 bp=ivec2(gl_FragCoord.xy)&3; int bi=((bp.x^bp.y)&1)*8+(bp.y&1)*4+(((bp.x^bp.y)>>1)&1)*2+((bp.y>>1)&1); float j=(float(bi)+.5)/16.; vec3 acc=vec3(0.); float T=1.;
        for(int i=0;i<STEPS;i++){ float q0=(float(i)+j)/float(STEPS), t=L*q0*q0, st=L*2.*q0/float(STEPS); vec3 p=uCam+r*t; float dn=uDens*exp(-max(p.y,0.)*.24)*(.35+1.3*n3(vec3(p.x*.22+uTime*.09,p.y*.5-uTime*.04,p.z*.22))); if(p.y<0.)dn*=.3;
          vec4 lf=texture2D(uLF,p.xz/uMap); vec3 l=uFog*lf.a+lf.rgb*exp(-max(p.y-2.2,0.)*.3)*.085+uSun*gobo(p)*lf.a*.8;
          vec3 q=p-uTorchP; float ql=length(q); float c=dot(q/max(ql,.01),uTorchD); l+=vec3(1.,.8,.55)*uTorch*smoothstep(.87,.985,c)/(1.+ql*ql*.05);
          vec3 m=p-uMaw; l+=uMawC*uMawI/(1.+dot(m,m)*.85);
          float a=exp(-dn*st); acc+=T*(1.-a)*l; T*=a; }
        gl_FragColor=vec4(acc,T); }`,
      { tD: v(null), uLF: U.uLF, uInv: v(new THREE.Matrix4()), uCam: v(new THREE.Vector3()), uMoon: v(MOON_DIR), uFog: v(new THREE.Color()), uSun: v(new THREE.Color()), uTorchP: v(new THREE.Vector3()), uTorchD: v(new THREE.Vector3()), uMaw: v(new THREE.Vector3()), uMawC: v(new THREE.Color(1, 0.07, 0.12)), uMap: U.uMap, uTime: U.uTime, uTorch: v(0), uMawI: v(0), uDens: v(0.075) }, { STEPS: this.q.vol });
    this.mBlur = pass(`uniform sampler2D t,tD; uniform vec2 px; float ld(vec2 u){ float d=texture2D(tD,u).r; return .08*260./(260.-d*(260.-.08)); }
      void main(){ float d0=ld(vUv),ws=0.; vec4 s=vec4(0.); for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 q=vUv+(vec2(x,y)+.5)*px*vec2(1.); vec2 qc=vUv+vec2(x,y)*px; float w=1./(.06+abs(min(ld(qc),34.)-min(d0,34.))/min(d0,34.)); s+=texture2D(t,qc)*w; ws+=w; } gl_FragColor=s/ws; }`, { t: v(null), tD: v(null), px: v(new THREE.Vector2()) });
    this.mAO = pass(`uniform sampler2D tD; uniform mat4 uIP,uP; uniform vec2 uPx;
      vec3 vp(vec2 u){ float d=texture2D(tD,u).r; vec4 p=uIP*vec4(u*2.-1.,d*2.-1.,1.); return p.xyz/p.w; }
      void main(){ vec3 p=vp(vUv); if(-p.z>45.){ gl_FragColor=vec4(1.); return; } vec3 a=vp(vUv+vec2(uPx.x,0.))-p,b=p-vp(vUv-vec2(uPx.x,0.)),c=vp(vUv+vec2(0.,uPx.y))-p,d=p-vp(vUv-vec2(0.,uPx.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831, R=.75, o=0.; vec2 s=vec2(uP[0][0],uP[1][1])*R/(-p.z)*.5;
        for(int i=0;i<11;i++){ float t=(float(i)+.5)/11., g=j+float(i)*2.39996; vec3 q=vp(vUv+vec2(cos(g),sin(g))*sqrt(t)*s)-p; float l=dot(q,q); o+=max(0.,dot(q,n)/sqrt(l+.0004)-.12)*smoothstep(R*R*1.6,0.,l); }
        gl_FragColor=vec4(vec3(pow(clamp(1.-o/11.*2.3,0.,1.),1.35)),1.); }`,
      { tD: v(null), uIP: v(new THREE.Matrix4()), uP: v(new THREE.Matrix4()), uPx: v(new THREE.Vector2()) });
    this.mDown = pass(`uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 s(vec2 o){ vec3 c=texture2D(t,vUv+o*px).rgb; if(first>.5){ c=min(c,vec3(30.)); float l=max(c.r,max(c.g,c.b)); c*=max(0.,l-.72)/max(l,.001); c/=1.+l*.06; } return c; }
      void main(){ vec3 c=s(vec2(0.))*4.+s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)); gl_FragColor=vec4(c/8.,1.); }`, { t: v(null), px: v(new THREE.Vector2()), first: v(0) });
    this.mUp = pass(`uniform sampler2D t,b; uniform vec2 px; uniform float k;
      void main(){ vec3 c=texture2D(t,vUv+vec2(-2.,0.)*px).rgb+texture2D(t,vUv+vec2(2.,0.)*px).rgb+texture2D(t,vUv+vec2(0.,2.)*px).rgb+texture2D(t,vUv+vec2(0.,-2.)*px).rgb+2.*(texture2D(t,vUv+vec2(-1.,1.)*px).rgb+texture2D(t,vUv+px).rgb+texture2D(t,vUv+vec2(1.,-1.)*px).rgb+texture2D(t,vUv-px).rgb);
        gl_FragColor=vec4(texture2D(b,vUv).rgb+c/12.*k,1.); }`, { t: v(null), b: v(null), px: v(new THREE.Vector2()), k: v(0.86) });
    this.mOut = pass(`uniform sampler2D tC,tV,tB,tA,tD; uniform vec2 vpx,apx; float ld(vec2 u){ float d=texture2D(tD,u).r; return .08*260./(260.-d*(260.-.08)); } uniform float uTime,uFear,uHurt,uSat,uFade,uSense,uDawn,uExp; uniform vec3 uFlash;
      vec3 aces(vec3 x){ x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081; x=a/b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
      float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      void main(){ vec2 c=vUv-.5; float r2=dot(c,c); vec2 u=vUv;
        float beat=uFear*.5; vec2 ca=c*r2*(.006+.03*beat+.05*uHurt);
        vec3 col=vec3(texture2D(tC,u+ca).r,texture2D(tC,u).g,texture2D(tC,u-ca).b);
        #ifdef AO
        float ao=0.; for(int y=0;y<2;y++)for(int x=0;x<2;x++) ao+=texture2D(tA,u+(vec2(x,y)*2.-1.)*apx).r; ao*=.25; float lm=dot(col,vec3(.3,.6,.1)); col*=mix(ao,1.,smoothstep(.3,2.2,lm));
        #endif
        float d0=ld(u), ws=0.; vec4 v=vec4(0.); for(int y=0;y<2;y++)for(int x=0;x<2;x++){ vec2 q=(floor(u/vpx-.5)+vec2(x,y)+.5)*vpx; vec2 fr=1.-abs(u/vpx-.5-floor(u/vpx-.5)-vec2(x,y)); float w=(fr.x*fr.y+.01)/(.05+abs(min(ld(q),34.)-min(d0,34.))/min(d0,34.)); v+=texture2D(tV,q)*w; ws+=w; } v/=ws;
        col=col*v.a+v.rgb; col+=texture2D(tB,u).rgb*.1; col+=uFlash;
        float g=dot(col,vec3(.3,.59,.11)); col=mix(vec3(g),col,uSat*(1.-.45*uFear)); col=mix(col,vec3(g*.9,g*1.0,g*1.25)+vec3(col.r,0.,col.b*.3)*.7,uSense*.8);
        col*=uExp; col=aces(col); col=pow(col,vec3(1./2.2));
        col=mix(col,col*col*(3.-2.*col),.42); col+=vec3(-.006,.0,.012)*(1.-smoothstep(0.,.35,g));
        float vg=1.-smoothstep(.12,.78,r2*(1.35+uFear*.9)); col*=mix(.16,1.,vg); col=mix(col,vec3(.32,0.,.035),uHurt*smoothstep(.06,.5,r2)*.75);
        col+=(hs(vUv*vec2(913.,717.)+fract(uTime)*7.)-.5)*(.028+.03*uFear); gl_FragColor=vec4(col*uFade,1.); }`,
      { tC: v(null), tV: v(null), tB: v(null), tA: v(null), tD: v(null), vpx: v(new THREE.Vector2()), apx: v(new THREE.Vector2()), uTime: U.uTime, uFear: v(0), uHurt: v(0), uSat: v(1), uFade: v(1), uSense: v(0), uExp: v(1.25), uDawn: U.uDawn, uFlash: v(new THREE.Color(0, 0, 0)) }, this.q.ao ? { AO: 1 } : {});
  }
  resize(w, h, dpr) {
    const s = Math.min(dpr, this.q.dpr) * this.scale, W2 = Math.max(2, Math.round(w * s)), H2 = Math.max(2, Math.round(h * s));
    if (this.size[0] === W2 && this.size[1] === H2) return;
    this.size = [W2, H2]; this.r.setPixelRatio(1); this.r.setSize(W2, H2, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dispose();
    const mk = (a, b, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: this.pack ? THREE.UnsignedInt101111Type : THREE.HalfFloatType, format: this.pack ? THREE.RGBFormat : THREE.RGBAFormat, depthBuffer: false, ...o }); this.targets.push(t); return t; };
    const dt = new THREE.DepthTexture(W2, H2, THREE.UnsignedIntType);
    this.tMain = mk(W2, H2, { depthBuffer: true, depthTexture: dt, samples: this.q.msaa });
    this.tVol = mk(W2 * this.q.volScale, H2 * this.q.volScale, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.tVol2 = mk(this.tVol.width, this.tVol.height, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    if (this.q.ao) this.tAO = mk(W2 / 2, H2 / 2, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat });
    this.dn = []; this.up = []; let a = W2 / 2, b = H2 / 2;
    for (let i = 0; i < this.q.bloom && Math.min(a, b) > 4; i++) { this.dn.push(mk(a, b)); if (i) this.up.push(mk(this.dn[i - 1].width, this.dn[i - 1].height)); a /= 2; b /= 2; }
  }
  // положение и цвет ламп для листвы
  lights() {
    const L = LGT, col = (v, l) => v.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.visible ? l.intensity : 0), sh = this.moon.shadow;
    col(L.uMC.value, this.moon); L.uSh.value = sh.map ? sh.map.depthTexture || sh.map.texture : null; L.uShM.value.copy(sh.matrix); L.uShB.value = sh.bias; L.uFar.value = this.q.leafFar; L.uTx.value = 0.75 / this.q.shadow; const ev = this.scene.environment; if (ev) { L.uEnv.value = ev; L.uEL.value = Math.max(1, (ev.mipmaps?.length || 6) - 1); L.uEI.value = this.scene.environmentIntensity; }
    L.uTP.value.copy(this.torch.position); L.uTD.value.copy(this.torch.position).sub(this.torch.target.position).normalize(); col(L.uTC.value, this.torch); L.uTK.value.set(Math.cos(this.torch.angle), Math.cos(this.torch.angle * (1 - this.torch.penumbra)));
    [this.hero, this.maw, this.near].forEach((l, i) => { L.uPP.value[i].set(l.position.x, l.position.y, l.position.z, l.distance); col(L.uPC.value[i], l); });
    const h = this.hemi, k = h.intensity; L.uHS.value.set(h.color.r, h.color.g, h.color.b).multiplyScalar(k); L.uHG.value.set(h.groundColor.r, h.groundColor.g, h.groundColor.b).multiplyScalar(k);
  }
  // Всё, что дальше тумана, не рисуется вовсе: туман к этому расстоянию уже непрозрачен
  cull() {
    if (!this.far) { this.far = []; this.scene.traverse((o) => { if (o.userData.cull) { if (!o.boundingSphere && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); this.far.push([o, o.boundingSphere || o.geometry.boundingSphere, o.userData.cull === 'leaf']); } }); }
    const { x, z } = this.cam.position, a = this.q.far, b = this.q.leafFar; for (const [o, s, leaf] of this.far) o.visible = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < (leaf ? b : a);
  }
  // Собрать все программы и отправить на видеокарту все текстуры до начала игры, чтобы не было рывков при первом появлении
  warm(objs) {
    const was = []; this.scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite) { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; } }); const g = (objs || []).map((o) => { const v = o.visible; o.visible = true; return [o, v]; });
    this.frame = 0; this.render(true); for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } for (const [o, v] of g) o.visible = v;
  }
  blit(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.qs, this.qc); }
  render(all) {
    const r = this.r, c = this.cam, q = this.q; this.frame++; r.info.reset(); if (!all && (this.frame & 3) === 1) this.cull(); this.lights();
    if (this.frame % q.shadowEvery === 0 || this.frame < 4) r.shadowMap.needsUpdate = true;
    r.setRenderTarget(this.tMain); r.render(this.scene, c); this.stats = { calls: r.info.render.calls, tris: r.info.render.triangles };
    const inv = this.mVol.uniforms.uInv.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse), vu = this.mVol.uniforms;
    vu.tD.value = this.tMain.depthTexture; vu.uCam.value.copy(c.position);
    vu.uTorchP.value.copy(this.torch.position); vu.uTorchD.value.copy(this.torch.target.position).sub(this.torch.position).normalize(); vu.uTorch.value = this.torch.intensity * 0.011;
    vu.uMaw.value.copy(this.maw.position); vu.uMawI.value = this.maw.intensity * 0.05;
    this.blit(this.mVol, this.tVol); { const b = this.mBlur.uniforms; b.t.value = this.tVol.texture; b.tD.value = this.tMain.depthTexture; b.px.value.set(1 / this.tVol.width, 1 / this.tVol.height); this.blit(this.mBlur, this.tVol2); }
    if (q.ao) { const a = this.mAO.uniforms; a.tD.value = this.tMain.depthTexture; a.uIP.value.copy(c.projectionMatrixInverse); a.uP.value.copy(c.projectionMatrix); a.uPx.value.set(1 / this.size[0], 1 / this.size[1]); this.blit(this.mAO, this.tAO); }
    let src = this.tMain;
    this.dn.forEach((t, i) => { const u = this.mDown.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.blit(this.mDown, t); src = t; });
    for (let i = this.up.length - 1; i >= 0; i--) { const u = this.mUp.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.b.value = this.dn[i].texture; this.blit(this.mUp, this.up[i]); src = this.up[i]; }
    const o = this.mOut.uniforms, f = this.fx; o.tC.value = this.tMain.texture; o.tV.value = this.tVol2.texture; o.tB.value = src.texture; o.tD.value = this.tMain.depthTexture; if (q.ao) o.tA.value = this.tAO.texture;
    o.vpx.value.set(1 / this.tVol.width, 1 / this.tVol.height); if (q.ao) o.apx.value.set(1 / this.tAO.width, 1 / this.tAO.height);
    o.uFear.value = f.fear; o.uHurt.value = f.hurt; o.uSat.value = f.sat; o.uFade.value = f.fade; o.uSense.value = f.sense; o.uExp.value = f.exp; o.uFlash.value.copy(f.flash);
    this.blit(this.mOut, null); void inv;
  }
}

// Держит частоту кадров. Плавность важнее чёткости: при просадке разрешение падает сразу,
// а вверх возвращается осторожно и с каждой неудачей реже. Найденный уровень запоминается.
const STEPS = [1, 0.88, 0.78, 0.69, 0.61, 0.54, 0.47];
export class Governor {
  constructor(gfx, onDrop, saved = 1, onStep) { this.g = gfx; this.a = []; this.fps = 60; this.onDrop = onDrop; this.onStep = onStep; this.on = true; this.best = 16.7; this.good = 0; this.wait = 8; this.skip = 30; this.tried = false; this.low = 0; this.set(saved); }
  set(i) { this.i = Math.max(0, Math.min(STEPS.length - 1, i)); this.g.scale = STEPS[this.i]; this.skip = 8; this.a.length = 0; this.onStep?.(this.i); }
  tick(ms) {
    if (ms > 250) { this.skip = 12; this.a.length = 0; return; }
    if (this.skip > 0) { this.skip--; return; }
    this.a.push(ms); if (this.a.length < 30) return;
    const s = this.a.slice().sort((x, y) => x - y), mid = s[15], slow = s[25], avg = this.a.reduce((x, y) => x + y, 0) / 30; this.a.length = 0; this.fps = 1000 / avg;
    this.best = Math.min(this.best, Math.max(6.9, s[3])); if (!this.on) return;
    // экран 120 Гц: держим 120, пока не слишком мутно, ниже этого порога довольствуемся ровными 60
    const fast = this.best < 10 && this.i < 4, goal = fast ? 8.34 : 16.7;
    if (mid > goal * 1.08 || slow > goal * 1.7) {
      this.good = 0; if (this.tried) { this.wait = Math.min(240, this.wait * 2.5); this.tried = false; }
      if (this.i < STEPS.length - 1) this.set(this.i + (mid > goal * 1.7 ? 2 : 1)); else if (++this.low > 2) { this.low = 0; this.onDrop?.(); }
    } else { this.low = 0; this.good += avg * 30 / 1000; if (this.tried && this.good > 3) this.tried = false; if (this.good > this.wait && this.i > 0) { this.good = 0; this.tried = true; this.set(this.i - 1); } }
  }
}
export { DOME };
