// Белая больница: свой, лёгкий расчёт света и сам свет.
// Поверхности здесь гладкие, поэтому карта неровностей, карта шероховатости и отражение окружения не нужны: на точку уходит втрое меньше работы.
// Освободившееся время отдано тени: ближняя к герою потолочная лампа отбрасывает настоящую тень людей и чудовища, со щупальцами.
import * as THREE from '../vendor/three.min.js';
import { U, LGT, SHADOW, FOGF, AMB, KEYSH } from './gfx.js';

const f3 = (v) => `vec3(${v.map((q) => q.toFixed(3)).join(',')})`;
// o: map, ro - шероховатость, tint, kind: wall | floor | ceil | item, metal, matte. inst - много одинаковых вещей за один раз: место у каждой своё, краска в вершинах
export function cleanMaterial(o) {
  const ro = o.ro ?? 0.4, gl = (1 - ro) * (1 - ro), kind = o.kind || 'item', shine = kind === 'floor', gloss = gl > 0.12, metal = o.metal || 0;
  const m = new THREE.ShaderMaterial({ toneMapped: false, vertexColors: true, uniforms: { map: { value: o.map }, uLF: U.uLF, uMap: U.uMap, uCut: U.uCut, uPan: U.uPan, uReg: U.uReg, ...LGT },
    vertexShader: 'uniform vec4 uCut; varying vec2 vUv; varying vec3 vP,vN; ' + (o.inst || o.rgb ? 'varying vec3 vC;' : 'varying float vC;') + ' void main(){ vUv=uv; ' + (o.inst ? 'vC=color; mat4 mm=modelMatrix*instanceMatrix;' : o.rgb ? 'vC=color; mat4 mm=modelMatrix;' : 'vC=mix(1.,color.r,.38); mat4 mm=modelMatrix;') + ' vN=mat3(mm)*normal; vec4 p=mm*vec4(position,1.); if(uCut.w>0.&&normal.y>.5&&abs(p.y-uCut.w)<.006&&max(abs(p.x-uCut.x),abs(p.z-uCut.y))<uCut.z) p.xyz=vec3(uCut.x,uCut.w-.5,uCut.y); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `precision highp float; uniform sampler2D map,uLF,uPan,uReg; uniform vec2 uMap; uniform vec3 uMD,uMC,uTP,uTD,uTC,uHS,uHG; uniform float uEI; uniform vec2 uTK; ${SHADOW} ${FOGF} uniform vec4 uPP[3]; uniform vec3 uPC[3];
      varying vec2 vUv; varying vec3 vP,vN; varying ${o.inst || o.rgb ? 'vec3' : 'float'} vC;
      ${AMB} ${KEYSH}
      float win(float d,float c){ float q=d/c; q*=q; q=max(0.,1.-q*q); return q*q; }
      void main(){
        vec3 V=cameraPosition-vP; float vd=length(V); V/=vd; vec3 alb=texture2D(map,vUv).rgb*vC${o.tint ? '*' + f3(o.tint) : ''}, N=normalize(${o.two ? 'gl_FrontFacing?vN:-vN' : 'vN'}); float nv=max(dot(N,V),0.), hy=max(vP.y,0.), ks=keySh(vP,N);
        vec4 lf=textureLod(uLF,(vP.xz+N.xz*.9)/uMap,0.); float fall=1.-.10*max(hy-2.6,0.);
        ${kind === 'ceil' ? 'float k1=2.7/(1.+.8*lf.g); ks=mix(1.,ks,.6);' : kind === 'floor' ? 'float k1=.86;' : 'float k1=mix(1.18,N.y>0.?1.05:.6,abs(N.y))+N.x*.045-N.z*.03;'}
        vec3 D=vec3(0.),S=vec3(0.); float nl;
        ${gloss ? `const float al=${Math.max(ro * ro, 0.0064).toFixed(4)}, a2=${(Math.max(ro * ro, 0.0064) ** 2).toFixed(6)}; vec3 H; float nh,lh,g;
        #define SPEC(L,c) H=normalize(L+V); nh=max(dot(N,H),0.); lh=max(dot(L,H),0.); g=nh*nh*(a2-1.)+1.00001; S+=(c)*(a2/(g*g*max(.1,lh*lh)*${(ro * ro * 4 + 2).toFixed(3)}));` : '#define SPEC(L,c)'}
        ${kind === 'ceil' ? '' : 'nl=dot(N,uMD); if(nl>0.) D+=uMC*(nl*shMoon(vP,N,vd));'}
        if(uTC.r>0.){ vec3 q=uTP-vP; float d=length(q); vec3 L=q/d; float cn=smoothstep(uTK.x,uTK.y,dot(L,uTD)); nl=dot(N,L); if(cn>0.&&nl>0.){ vec3 c=uTC*(cn*(.45+1.1*cn*cn)*nl*shTorch(vP,N)*win(d,24.)/max(d*sqrt(d),.62)); D+=c; SPEC(L,c) } }
        for(int i=0;i<3;i++){ vec3 q=uPP[i].xyz-vP; float d2=dot(q,q),r=uPP[i].w; if(d2<r*r&&uPC[i].r>.003){ float d=sqrt(d2); vec3 L=q/d; nl=dot(N,L); if(nl>0.){ vec3 c=uPC[i]*(nl*win(d,r)/max(d*sqrt(d),.02)); D+=c; SPEC(L,c) } } }
        float ao=mix(.62,1.,smoothstep(.36,.95,lf.a)); ${kind === 'ceil' || kind === 'floor' ? '' : 'if(abs(N.y)<.35){ float e=max(0.,1.-hy*2.6), u=max(0.,1.-(4.1-hy)*1.6); ao*=(1.-.38*e*e)*(1.-.2*u*u); } else if(hy>.2&&hy<3.9) ao=1.;'}
        vec3 amb=(mix(uHG,uHS,N.y*.5+.5)*.3183+envAmb(N.y)*uEI)*mix(1.,lf.a,1./(1.+hy)), li=lf.rgb*(fall*ks);
        vec3 col=alb*ao*(D*.3183+amb+li*(.3183*k1));
        ${gl > 0.02 ? `vec3 R=reflect(-V,N); float p5=1.-nv; p5*=p5*p5*p5*p5; float fr=.04+.8*p5; col+=S*${metal ? `mix(vec3(.013),alb,${metal.toFixed(2)})` : '.013'}*.8; col+=(textureLod(uLF,(vP.xz+R.xz*3.4)/uMap,0.).rgb*(fall*mix(1.,ks,.7))+envAmb(R.y)*uEI*2.)*(${gl.toFixed(3)}*fr${metal ? `+${(metal * 0.22).toFixed(3)}*gl_FrontFacing_` : ''})*ao;`.replace(/\+[\d.]+\*gl_FrontFacing_/, metal ? `+${(metal * 0.2).toFixed(3)}` : '') : ''}
        ${shine ? 'if(R.y>.03&&vP.y<.05){ float tt=4.08/R.y; vec2 hp=vP.xz+R.xz*tt; if(hp.x>0.&&hp.y>0.&&hp.x<uMap.x&&hp.y<uMap.y){ vec2 a=texelFetch(uReg,ivec2(hp),0).rg; if(abs(a.r-texelFetch(uReg,ivec2(vP.xz),0).r)<.002){ float pn=textureLod(uPan,hp/uMap,clamp(log2(1.+tt*' + (ro * 4.2).toFixed(2) + '),0.,6.)).r; col+=vec3(.95,1.,1.05)*(pn*a.g*a.g*(.05+.95*p5)*3.6); } } }' : ''}
        vec4 ff=fogF(); gl_FragColor=vec4(col*ff.a+ff.rgb,1.); }` });
  if (o.two) { m.side = THREE.DoubleSide; m.fragmentShader = m.fragmentShader.replace('texture2D(map,vUv).rgb', 'mix(vec3(1.),vec3(.5,.004,.004),smoothstep(.22,.55,1.-texture2D(map,vUv).g))').replaceAll('nl=dot(N,L);', 'nl=dot(N,L); nl=nl>0.?nl:-nl*.45;').replace('li=lf.rgb*(fall*ks);', 'li=mix(lf.rgb,textureLod(uLF,(vP.xz-N.xz*.9)/uMap,0.).rgb,.3)*(fall*ks);'); }   // тонкая ткань просвечивает: свет с той стороны виден и с этой
  m.userData.fx = 1; return m;
}

// Светодиодная линия: горит, пока жива лампа над ней. Без тока переходит на аварийный красный
export function glowMaterial(live, spare) {
  const m = new THREE.ShaderMaterial({ toneMapped: false, vertexColors: true, uniforms: { uReg: U.uReg, uLF: U.uLF, uMap: U.uMap, ...LGT }, vertexShader: 'varying vec3 vP,vN; varying float vC; void main(){ vC=color.r; vN=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `precision highp float; uniform sampler2D uReg; ${FOGF} varying vec3 vP,vN; varying float vC; void main(){ float k=texelFetch(uReg,ivec2(vP.xz+vN.xz*.4),0).g; vec4 ff=fogF(); gl_FragColor=vec4((${f3(live)}*(k*k)+${f3(spare)}*(1.-k))*(vC*ff.a)+ff.rgb,1.); }` });
  m.userData.fx = 1; return m;
}

// Пятна под ногами: рисуются только там, где стоят, а не считаются для каждой точки стен
export class Feet {
  constructor(scene, n = 12) {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m = this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 v; varying float k; void main(){ v=position.xz; k=instanceColor.r; vec4 p=viewMatrix*instanceMatrix*vec4(position,1.); k*=clamp(1.4+p.z*.04,0.,1.); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 v; varying float k; void main(){ float r=1.-dot(v,v); if(r<=0.) discard; gl_FragColor=vec4(vec3(1.-k*r*r),1.); }' }), n);
    m.material.userData.fx = 1; m.frustumCulled = false; m.renderOrder = 1; m.userData.mine = true; m.setColorAt(0, new THREE.Color(1, 1, 1)); m.count = 0; scene.add(m); this.n = n; this.t = new THREE.Matrix4(); this.c = new THREE.Color();
  }
  set(L) { const m = this.m; let n = 0; for (const o of L) { if (n >= this.n) break; const r = o.r > 2 ? 1.35 : 0.5; m.setMatrixAt(n, this.t.makeScale(r, 1, r).setPosition(o.x, o.y + 0.012, o.z)); m.setColorAt(n++, this.c.setScalar(o.r > 2 ? 0.72 : 0.6)); } m.count = n; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
}
