// Укус на теле: рваная ткань, под ней бледная кожа с двумя дугами зубов, рваное мясо, кровь и чёрные вены, которые ползут дальше.
// Рисуется прямо в шейдере одежды по месту на теле в позе покоя, поэтому одинаково виден и себе, и другим.
import * as THREE from '../vendor/three.min.js';
import { BITES } from './config.js';
import { REDLIT } from './gfx.js';

const V = THREE.Vector3;
// c - середина и размер, n - куда смотрит рана и насколько зашла зараза (0 - укуса нет), u - вдоль кости и рисунок, w - куда течёт кровь и глубина слоя
export const wound = () => ({ uBc: { value: new THREE.Vector4() }, uBn: { value: new THREE.Vector4() }, uBu: { value: new THREE.Vector4() }, uBw: { value: new THREE.Vector4(0, 1, 0.2, 0) } });
const a = new V(), b = new V(), n = new V(), t = new V();
export function place(w, g) {
  const m = g?.mark; if (!m || g.risen) { w.uBn.value.w = 0; w.of = null; return; }
  if (w.of !== m) {
    w.of = m; const q = BITES[m.k]; a.set(...q.a); b.set(...q.b); a.x *= m.side; b.x *= m.side; const c = w.uBc.value; b.sub(a); c.set(a.x + b.x * m.at, a.y + b.y * m.at, a.z + b.z * m.at, m.r); b.normalize(); if (b.y > 0) b.negate();
    n.set(Math.sin(m.turn) * m.side, 0, Math.cos(m.turn)); n.addScaledVector(b, -n.dot(b)).normalize(); t.crossVectors(n, b); const s = Math.sin(m.roll), k = Math.cos(m.roll);
    w.uBn.value.set(n.x, n.y, n.z, 0); w.uBu.value.set(b.x * k + t.x * s, b.y * k + t.y * s, b.z * k + t.z * s, m.seed * 37); w.uBw.value.set(-s, k, m.key === 'arm' || m.key === 'shoulder' ? 0.12 : m.key === 'neck' ? 0.2 : 0.27, 0);
  }
  w.uBn.value.w = 0.02 + 0.98 * Math.min(1, 1 - g.bit / g.bit0);
}
export const HEAD = `uniform vec4 uBc,uBn,uBu,uBw; float bh(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
  float bnz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(bh(i),bh(i+vec2(1,0)),f.x),mix(bh(i+vec2(0,1)),bh(i+vec2(1,1)),f.x),f.y); }
  float biH=0.,biR=-1.,biS=0.;
`;
// цвет: идёт после всей остальной окраски ткани
export const COLOR = `if(uBn.w>0.){ vec3 bd=vBP-uBc.xyz; float bw=dot(bd,uBn.xyz); vec2 q=vec2(dot(bd,cross(uBn.xyz,uBu.xyz)),dot(bd,uBu.xyz))/uBc.w; float px=length(fwidth(q)),fn=1.-smoothstep(.025,.14,px);
  if(bw>.004&&bw<uBw.z&&max(abs(q.x),abs(q.y))<5.){ float sd=uBu.w,k=uBn.w,R=length(q); vec2 s2=q+sd; float n1=bnz(s2*2.1),n2=bnz(s2*5.7+7.),n3=mix(.5,bnz(s2*17.+3.),fn),n4=mix(.5,bnz(s2*43.),fn);
    vec2 dn=uBw.xy; float al=dot(q,dn),ac=dot(q,vec2(dn.y,-dn.x));
    // кровь впиталась в ткань и стекла вниз: у самой дыры мокрая, по краю пятна уже подсохла
    float st=smoothstep(2.+k*.5,.85,R+(n1-.5)*1.7+(n2-.5)*.6+(n3-.5)*.25); float dc=ac*2.1+(bnz(vec2(al*1.1,sd))-.5)*1.3,di=floor(dc),dr=bh(vec2(di,sd)),dl=1.2+dr*3.6; float dp=smoothstep(.34+.1*n2,.16,abs(fract(dc)-.5)+al*.02)*step(.34,dr)*step(abs(di+.5),2.5)*smoothstep(dl,dl-.5,al)*step(0.,al); float wt=max(st,dp);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.04,.03)+vec3(.25,.0042,.0045)*(.45+n2),wt*.97); biR=mix(-1.,.5-.12*st,step(.35,wt)); biS=wt*.4;
    // дыра: ткань рвали вбок, край лохматый
    vec2 dg=vec2(cos(sd),sin(sd)),dq=vec2(dot(q,dg),dot(q,vec2(-dg.y,dg.x))); float e=length(dq*vec2(.86,1.13))+(n1-.5)*.85+(n2-.5)*.4+(n3-.5)*.2+(n4-.5)*.08, ho=smoothstep(1.03,1.03-max(.05,px*1.5),e), rim=smoothstep(1.32,1.05,e)*(1.-ho);
    diffuseColor.rgb*=1.-rim*.45;
    if(ho>0.){ // кожа: серая от холода, вокруг зубов синяк, от раны расползаются чёрные вены
      float dk=smoothstep(.55,1.,e); vec3 sk=mix(vec3(.3,.2,.155),vec3(.235,.135,.11),n2)*(.86+.28*n4); sk=mix(sk,vec3(.13,.05,.062),smoothstep(1.05,.45,R+(n1-.5)*.8)*.8); sk=mix(sk,vec3(.075,.062,.085),smoothstep(.45,1.,R+(n2-.5)*.4)*(.2+k*.55));
      float va=abs(bnz(vec2(atan(q.y,q.x)*2.4+sd+(n2-.5)*1.2,R*1.9+sd))-.5)+(n3-.5)*.06; float ve=smoothstep(.055,.012,va)*smoothstep(.3,.6,R+k*.4)*(.25+k*.75); sk=mix(sk,vec3(.014,.01,.02),ve*.9);
      // две дуги зубов. Каждый вошёл отдельно, потом голову дёрнули, и следы вытянуло в одну сторону
      float pt=0.,ri=0.,up=step(0.,q.y),N=up>.5?4.2:3.8; vec2 ab=up>.5?vec2(.7,.56):vec2(.58,.5); float ta=atan(q.y/ab.y,q.x/ab.x),i0=floor(ta*N/3.14159*1.9);
      for(int j=-1;j<=1;j++){ float id=i0+float(j),a1=(id+.5)*3.14159/(N*1.9),hz=bh(vec2(id,sd+2.)),h2=bh(vec2(id+9.,sd)); if(abs(sin(a1))<.2||hz<.13) continue; vec2 c1=ab*vec2(cos(a1),sin(a1))*(.93+.17*h2),d1=q-c1; float cn=step(.55,abs(sin(a1)))*step(abs(sin(a1)),.86),l=dot(d1,dg),s1=(.055+.03*hz+.03*cn)*(1.+(n3-.5)*.5); vec2 e1=vec2(l*(l>0.?.34+.3*h2:1.1),dot(d1,vec2(-dg.y,dg.x))*1.15); float v1=length(e1); pt=max(pt,smoothstep(s1,s1*.45,v1)); ri=max(ri,smoothstep(s1*2.3,s1*.9,v1)); }
      // между дугами вырвано мясо
      float gl=length((dq-vec2(.06,-.02))/vec2(.62,.3))+(n1-.5)*.9+(n2-.5)*.5,gu=smoothstep(1.,.72,gl),fb=mix(.5,bnz(vec2(dq.x*5.,dq.y*30.)+sd),fn);
      sk=mix(sk,vec3(.34,.018,.018),ri*.85); sk=mix(sk,mix(vec3(.42,.022,.018),vec3(.17,.004,.004),fb),gu); sk=mix(sk,vec3(.05,.001,.0012),max(pt,gu*smoothstep(.62,.2,gl)*.5));
      float cl=smoothstep(.52,.66,bnz(s2*2.9+11.)*.8+n3*.2+max(gu,ri)*.24+max(0.,al)*.1-R*.05); sk=mix(sk,vec3(.27,.004,.0045),cl*.92);
      diffuseColor.rgb=mix(diffuseColor.rgb,sk*(1.-dk*.55),ho); biR=mix(biR,mix(.6,.32,max(max(gu,cl),pt)),ho); biS=mix(biS,.6,ho); biH=((1.-ho)*.055*wt+ho*(ri*.02-pt*.07-gu*(.05+fb*.02)+cl*.012+n4*.004))*uBc.w*fn; }
    else biH=(.055*wt+(n3-.5)*.012*wt)*uBc.w*fn; } }`;
// рельеф и мокрый блеск: после расчёта нормали. Наклон ограничен, чтобы края не искрили
export const EMIT = `if(uBn.w>0.){ if(biR>=0.){ roughnessFactor=biR; ${REDLIT} } vec3 sX=dFdx(-vViewPosition),sY=dFdy(-vViewPosition),r1=cross(sY,normal),r2=cross(normal,sX); float dt9=dot(sX,r1)*faceDirection; vec3 g9=sign(dt9)*(dFdx(biH)*r1+dFdy(biH)*r2)*1.5; g9*=min(1.,abs(dt9)*.6/(length(g9)+1e-12)); normal=normalize(abs(dt9)*normal-g9); }`;
