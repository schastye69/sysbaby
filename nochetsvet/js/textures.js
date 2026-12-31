// Материалы считаются на видеокарте при запуске: ни одного скачанного снимка, полное разрешение и мип-уровни.
import * as THREE from '../vendor/three.min.js';

const NOISE = /* glsl */`
precision highp float;
varying vec2 vUv;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n=h21(p); return vec2(n,h21(p+n+3.1)); }
// шум с периодом P: плитка сходится без швов
float vn(vec2 p,float P){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  float a=h21(mod(i,P)),b=h21(mod(i+vec2(1,0),P)),c=h21(mod(i+vec2(0,1),P)),d=h21(mod(i+vec2(1,1),P));
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float vn2(vec2 u,vec2 P){ vec2 p=u*P,i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(mod(i,P)),h21(mod(i+vec2(1,0),P)),f.x),mix(h21(mod(i+vec2(0,1),P)),h21(mod(i+vec2(1,1),P)),f.x),f.y); }
float fbm(vec2 u,float P,int o){ float s=0.,a=.5; for(int i=0;i<8;i++){ if(i>=o)break; s+=a*vn(u*P,P); P*=2.; a*=.5; u+=.137; } return s; }
float ridge(vec2 u,float P,int o){ float s=0.,a=.5; for(int i=0;i<8;i++){ if(i>=o)break; s+=a*(1.-abs(2.*vn(u*P,P)-1.)); P*=2.; a*=.5; u+=.173; } return s; }
vec3 vor(vec2 u,float P){ vec2 p=u*P,i=floor(p),f=fract(p); float a=9.,b=9.,id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h22(mod(i+g,P)); float d=length(g+o-f); if(d<a){b=a;a=d;id=h21(mod(i+g,P)+7.);}else if(d<b)b=d; }
  return vec3(a,b-a,id); }
float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
`;

// Каждый материал: height(u) и surf(u,h) -> цвет и шероховатость
const M = {
  // Викторианская плитка: квадраты с ромбами на углах, сколы, вода в швах
  tile: `
float cell(vec2 u,out vec2 id,out float dia){ vec2 p=u*4.; id=floor(p); vec2 f=fract(p)-.5; vec2 c=abs(f)-.5; dia=.155-(abs(c.x)+abs(c.y)); return min(min(-c.x,-c.y),abs(dia)*.7); }
float height(vec2 u){ vec2 id; float dia; float w=(fbm(u,16.,3)-.44)*.02; float e=cell(u+w*.35,id,dia); float k=h21(mod(id,4.)+(dia>0.?9.:0.));
  float t=smoothstep(.008,.034,e); vec3 v=vor(u+fbm(u,8.,3)*.05,5.); float cr=smoothstep(.0,.022,v.y+step(.45,k)*.2);
  return t*(.6+k*.12)*mix(.62,1.,cr)+fbm(u,24.,4)*.13+(fbm(u,3.,3)-.5)*.35; }
vec4 surf(vec2 u,float h){ vec2 id; float dia; float e=cell(u,id,dia); float k=h21(mod(id,4.)); float t=smoothstep(.006,.03,e);
  vec3 a=mix(vec3(.30,.27,.22),vec3(.20,.20,.18),k); if(mod(id.x+id.y,2.)<.5) a=mix(vec3(.105,.115,.115),vec3(.07,.085,.085),k); if(dia>0.) a=vec3(.17,.055,.035);
  float d=fbm(u,6.,6); a*=.55+d*.85; a=mix(vec3(.028,.026,.02),a,t); float mo=smoothstep(.52,.72,fbm(u+.3,5.,6)+(1.-t)*.2); a=mix(a,vec3(.035,.052,.018)*(0.6+d),mo*.85);
  float wet=smoothstep(.56,.42,h); return vec4(a*(1.-.35*wet),mix(mix(.42,.7,d),.07,wet)+mo*.2); }`,
  // Кирпич с выкрошенным швом, копотью и мхом
  brick: `
float br(vec2 u,out vec2 id){ vec2 p=u*vec2(4.,12.); p.x+=.5*mod(floor(p.y),2.); id=mod(floor(p),vec2(4.,12.)); vec2 f=(fract(p)-.5)*vec2(3.,1.); return -box(f,vec2(1.43,.43),.09); }
float height(vec2 u){ vec2 id; vec2 w=vec2(fbm(u,20.,3),fbm(u+.5,20.,3))-.44; float e=br(u+w*.012,id); float k=h21(id+3.);
  float t=smoothstep(-.03,.1,e-(fbm(u,14.,4)-.4)*.22); return t*(.55+k*.3)+fbm(u,30.,5)*.24-smoothstep(.62,.78,fbm(u,9.,5))*.25*t; }
vec4 surf(vec2 u,float h){ vec2 id; vec2 w=vec2(fbm(u,20.,3),fbm(u+.5,20.,3))-.44; float e=br(u+w*.012,id); float k=h21(id+3.),t=smoothstep(-.03,.1,e-(fbm(u,14.,4)-.4)*.22);
  vec3 a=mix(vec3(.20,.085,.055),vec3(.115,.06,.048),k); a=mix(a,vec3(.27,.14,.09),step(.86,k)); a*=.5+fbm(u,18.,5)*1.1; a=mix(vec3(.105,.1,.088)*(.6+fbm(u,30.,3)*.8),a,t);
  float soot=smoothstep(.35,.7,fbm(u+.7,3.,5)); a*=mix(1.,.42,soot); float mo=smoothstep(.55,.75,fbm(u+.2,4.,6)+(1.-t)*.16); a=mix(a,vec3(.04,.062,.02),mo*.8); return vec4(a,.86-soot*.2); }`,
  // Сырая земля с камешками и прелыми листьями
  soil: `
float height(vec2 u){ vec3 v=vor(u+fbm(u,8.,3)*.04,22.); vec3 b=vor(u+.31,9.); float st=smoothstep(.36,.12,b.x)*step(.72,b.z); return fbm(u,7.,7)*.7+(1.-v.x)*.16+st*.4+ridge(u,12.,4)*.12; }
vec4 surf(vec2 u,float h){ vec3 b=vor(u+.31,9.); float st=smoothstep(.36,.16,b.x)*step(.72,b.z),d=fbm(u,9.,6); vec3 a=mix(vec3(.034,.023,.014),vec3(.095,.066,.041),d);
  vec3 l=vor(u*1.+fbm(u,6.,2)*.08,15.); float lf=step(.66,l.z)*smoothstep(.4,.3,l.x); a=mix(a,mix(vec3(.10,.052,.02),vec3(.055,.045,.02),fract(l.z*9.)),lf*.75); a=mix(a,vec3(.12,.115,.105)*(.6+d),st);
  float mo=smoothstep(.5,.7,fbm(u+.6,4.,6)); a=mix(a,vec3(.028,.045,.014)*(.7+d),mo*.8); float wet=smoothstep(.5,.34,h); return vec4(a*(1.-.4*wet),mix(.95,.16,wet)); }`,
  sand: `
float height(vec2 u){ float w=fbm(u,4.,4)*1.4; return .5+.16*sin((u.y*14.+w*2.2)*6.2831)*(.5+.5*fbm(u+.4,3.,3))+fbm(u,40.,4)*.24+fbm(u,5.,5)*.4; }
vec4 surf(vec2 u,float h){ float d=fbm(u,12.,6); vec3 a=mix(vec3(.16,.115,.07),vec3(.30,.225,.145),d)*(.62+.4*h); vec3 b=vor(u,17.); a=mix(a,vec3(.12,.1,.085),step(.86,b.z)*smoothstep(.3,.18,b.x)); return vec4(a,.93); }`,
  // Доски
  wood: `
float height(vec2 u){ float p=u.x*6.,i=floor(p),f=fract(p); float k=h21(vec2(i,2.)); float e=smoothstep(0.,.05,min(f,1.-f)); vec2 g=vec2(u.x*1.,u.y+k); float gr=ridge(vec2(g.x*1.,g.y*.125+k),48.,3); return e*(.62+k*.16)+gr*.2+fbm(vec2(u.x,u.y),20.,4)*.12; }
vec4 surf(vec2 u,float h){ float p=u.x*6.,i=floor(p),f=fract(p); float k=h21(vec2(i,2.)); float e=smoothstep(0.,.05,min(f,1.-f)); float gr=ridge(vec2(u.x,u.y*.125+k),48.,3),d=fbm(u,5.,6);
  vec3 a=mix(vec3(.085,.055,.034),vec3(.19,.135,.088),k*.6+gr*.4)*(.5+d); a*=mix(.16,1.,e); return vec4(a,mix(.62,.9,d)); }`,
  // Крашеное железо, из-под краски ржавчина
  iron: `
float height(vec2 u){ float r=smoothstep(.47,.6,fbm(u,5.,7)); return .6-r*.14+r*fbm(u,40.,4)*.3+fbm(u,24.,3)*.05; }
vec4 surf(vec2 u,float h){ float r=smoothstep(.47,.6,fbm(u,5.,7)),d=fbm(u,16.,5); vec3 p=vec3(.05,.072,.064)*(.7+d*.6); vec3 q=mix(vec3(.10,.036,.013),vec3(.23,.095,.034),d); return vec4(mix(p,q,r),mix(.36,.92,r)); }`,
  // Кора и корни: борозды вдоль, слизь в глубине
  bark: `
float height(vec2 u){ vec2 w=vec2(fbm(u,5.,4),fbm(u+.4,5.,4))*.16; float g=ridge(vec2(u.x+w.x,u.y*.25+w.y),9.,5); return pow(g,1.7)*1.1+fbm(u,28.,4)*.22; }
vec4 surf(vec2 u,float h){ float d=fbm(u,9.,6); vec3 a=mix(vec3(.018,.013,.011),vec3(.115,.082,.06),smoothstep(.25,1.,h))*(.6+d*.8); float mo=smoothstep(.56,.74,fbm(u+.3,4.,6)); a=mix(a,vec3(.04,.058,.02),mo*.6); return vec4(a,mix(.22,.88,smoothstep(.2,.75,h))); }`,
  // Прорезиненная ткань плаща: складки, потёртости
  cloth: `
float height(vec2 u){ return ridge(u+vec2(fbm(u,3.,3),0.)*.12,4.,4)*.7+vn(u*120.,120.)*.05+fbm(u,12.,4)*.3; }
vec4 surf(vec2 u,float h){ float d=fbm(u,6.,6),w=smoothstep(.5,.75,fbm(u+.4,8.,6)); return vec4(vec3(.62+d*.5)*mix(1.,.5,w*.7),mix(.34,.74,d)); }`,
  // Мятая вощёная ткань: острые заломы и мелкая рябь складок
  crease: `
float height(vec2 u){ vec2 w=vec2(fbm(u,4.,3),fbm(u+.37,4.,3))*.16; return ridge(u+w,3.,2)*.5+ridge(vec2(u.y,u.x)+w.yx+.3,6.,3)*.3+fbm(u+w,18.,4)*.22+vn(u*160.,160.)*.03; }
vec4 surf(vec2 u,float h){ float s=fbm(vec2(u.x,u.y*.5),12.,4),d=fbm(u,5.,6); float wet=smoothstep(.5,.66,d*.6+s*.45); return vec4(vec3(d),mix(.72,.2,wet)); }`,
  stone: `
float height(vec2 u){ vec3 v=vor(u+fbm(u,5.,4)*.12,4.); return fbm(u,5.,8)*.9+smoothstep(0.,.09,v.y)*.18+ridge(u,9.,5)*.15; }
vec4 surf(vec2 u,float h){ float d=fbm(u,8.,7); vec3 a=mix(vec3(.062,.06,.054),vec3(.21,.198,.176),d*h*1.5); float mo=smoothstep(.48,.68,fbm(u+.3,4.,7)); a=mix(a,vec3(.042,.06,.021)*(.6+d),mo*.75); return vec4(a,.88-.3*smoothstep(.5,.3,h)); }`,
  // ---- больница ----
  // Масляная краска по штукатурке: блёклая зелень, пузыри и отвалившиеся лоскуты
  oil: `
float peel(vec2 u){ return smoothstep(.545,.585,fbm(u+.21,3.,7)*.74+fbm(u,11.,4)*.28); }
float height(vec2 u){ float p=peel(u); vec3 v=vor(u+fbm(u,6.,4)*.09,6.); float cr=smoothstep(.0,.018,v.y+step(.4,v.z)*.2); return .62-p*.26+(fbm(u,5.,3)-.5)*.1+(1.-p)*(fbm(u,34.,3)-.45)*.05*step(.0,p)+p*fbm(u,36.,4)*.18-(1.-cr)*.2*(1.-p)+smoothstep(.0,.5,p)*(1.-smoothstep(.5,1.,p))*.2; }
vec4 surf(vec2 u,float h){ float p=peel(u),d=fbm(u,7.,6),e=fbm(u+.6,3.,5); vec3 v=vor(u+fbm(u,6.,4)*.09,6.); float cr=1.-smoothstep(.0,.02,v.y+step(.4,v.z)*.2);
  vec3 a=mix(vec3(.066,.112,.082),vec3(.108,.158,.118),d); a*=.72+.5*e; vec3 b=mix(vec3(.17,.155,.125),vec3(.30,.275,.225),fbm(u,18.,5)); a=mix(a,b,p); a*=1.-cr*.65*(1.-p); float gr=smoothstep(.5,.72,fbm(u+.45,4.,6)); a=mix(a,vec3(.045,.038,.026),gr*.55); return vec4(a,mix(mix(.3,.5,d),.92,p)+gr*.12); }`,
  // Побелка: потёки, трещины, отставшие пласты
  lime: `
float fl(vec2 u){ return smoothstep(.6,.63,fbm(u+.4,3.,7)*.7+fbm(u,9.,4)*.32); }
float height(vec2 u){ float p=fl(u); vec3 v=vor(u+fbm(u,5.,5)*.14,4.); float cr=smoothstep(.0,.014,v.y+step(.5,v.z)*.2); return .62-p*.3+fbm(u,22.,5)*.12+p*fbm(u,40.,4)*.2-(1.-cr)*.24; }
vec4 surf(vec2 u,float h){ float p=fl(u),d=fbm(u,6.,6); vec3 v=vor(u+fbm(u,5.,5)*.14,4.); float cr=1.-smoothstep(.0,.016,v.y+step(.5,v.z)*.2); vec3 a=mix(vec3(.215,.205,.175),vec3(.36,.345,.30),d);
  float s=fbm(u+.13,2.,6),ri=smoothstep(.05,.0,abs(s-.52))*.5+smoothstep(.52,.66,s)*.55; a=mix(a,vec3(.15,.105,.055),ri*.62); a=mix(a,mix(vec3(.085,.08,.07),vec3(.16,.15,.13),fbm(u,24.,4)),p); a*=1.-cr*.7; float mo=smoothstep(.6,.76,fbm(u+.7,4.,6)); a=mix(a,vec3(.024,.03,.02),mo*.75); return vec4(a,.9); }`,
  // Белая глазурованная плитка: сетка трещин в глазури, выпавшие квадраты
  glaze: `
float cell(vec2 u,out vec2 id){ vec2 p=u*12.; id=floor(p); vec2 f=abs(fract(p)-.5); return .5-max(f.x,f.y); }
float gone(vec2 id){ return step(.955,h21(id+2.7)); }
float height(vec2 u){ vec2 id; float e=cell(u,id),k=h21(id+5.),g=gone(id); float t=smoothstep(.018,.05,e); float r=t*(.56+k*.07)*(1.-g)+fbm(u,30.,4)*(.03+g*.3); vec3 v=vor(u+fbm(u,9.,3)*.03,9.); return r-(1.-smoothstep(.0,.02,v.y+step(.3,v.z)*.2))*.16*t; }
vec4 surf(vec2 u,float h){ vec2 id; float e=cell(u,id),k=h21(id+5.),g=gone(id),t=smoothstep(.02,.04,e),d=fbm(u,6.,6); vec3 a=mix(vec3(.31,.32,.29),vec3(.43,.435,.40),k)*(.7+d*.5); vec3 c=vor(u,46.); a*=1.-(1.-smoothstep(.0,.05,c.y))*.13; vec3 v=vor(u+fbm(u,9.,3)*.03,9.); float cr=1.-smoothstep(.0,.018,v.y+step(.3,v.z)*.2); a*=1.-cr*.7;
  a=mix(vec3(.045,.038,.028)*(.6+d),a,t); a=mix(a,vec3(.12,.11,.095)*(.6+fbm(u,30.,4)),g); float s=smoothstep(.5,.74,fbm(u+.33,3.,6)); a=mix(a,vec3(.13,.082,.035),s*.6); float mo=smoothstep(.58,.76,fbm(u+.71,5.,6)+(1.-t)*.12); a=mix(a,vec3(.018,.022,.014),mo*.7); return vec4(a,mix(.62,mix(.1,.3,d),t*(1.-g))+s*.2+mo*.3); }`,
  // Метлахская плитка на полу: шашка, стёртая ногами
  metl: `
float cell(vec2 u,out vec2 id){ vec2 p=u*12.; id=floor(p); vec2 f=abs(fract(p)-.5); return .5-max(f.x,f.y); }
float height(vec2 u){ vec2 id; float e=cell(u+(fbm(u,14.,3)-.44)*.004,id),k=h21(id+1.3); float t=smoothstep(.012,.05,e); float g=step(.965,h21(id+8.1)); vec3 v=vor(u+fbm(u,8.,3)*.06,5.); float cr=smoothstep(.0,.016,v.y+step(.42,v.z)*.2); return t*(.5+k*.1)*(1.-g*.8)*mix(.6,1.,cr)+fbm(u,26.,4)*.1+(fbm(u,3.,3)-.5)*.22; }
vec4 surf(vec2 u,float h){ vec2 id; float e=cell(u+(fbm(u,14.,3)-.44)*.004,id),k=h21(id+1.3),t=smoothstep(.014,.045,e),d=fbm(u,5.,6); vec3 a=mod(id.x+id.y,2.)<.5?mix(vec3(.235,.21,.16),vec3(.17,.155,.12),k):mix(vec3(.085,.036,.025),vec3(.05,.03,.026),k); a*=.6+d*.8; a=mix(vec3(.022,.019,.014),a,t); float g=step(.965,h21(id+8.1)); a=mix(a,vec3(.075,.068,.055),g*t);
  float dirt=smoothstep(.42,.7,fbm(u+.4,4.,6)); a=mix(a,vec3(.03,.026,.018),dirt*.66); return vec4(a,mix(mix(.22,.5,d),.85,dirt)); }`,
  // Белая эмаль по железу: сколы с ржавым краем
  enamel: `
float chip(vec2 u){ return smoothstep(.64,.665,fbm(u+.31,7.,7)*.8+fbm(u,24.,3)*.25); }
float height(vec2 u){ float c=chip(u); return .6-c*.2+c*fbm(u,40.,4)*.2+(fbm(u,3.,3)-.5)*.12+fbm(u,60.,2)*.012; }
vec4 surf(vec2 u,float h){ float c=chip(u),d=fbm(u,8.,6),r=smoothstep(.56,.655,fbm(u+.31,7.,7)*.8+fbm(u,24.,3)*.25); vec3 a=vec3(.36,.37,.335)*(.62+d*.6); a=mix(a,vec3(.17,.075,.026),r*.6); a=mix(a,mix(vec3(.05,.022,.012),vec3(.13,.055,.02),d),c); float s=smoothstep(.5,.75,fbm(vec2(u.x*2.,u.y)+.2,6.,5)); a*=1.-s*.35; return vec4(a,mix(mix(.2,.42,d),.92,c)); }`,
  // Нержавейка: царапины вдоль, матовые пятна
  steel: `
float height(vec2 u){ return .5+vn2(u,vec2(6.,220.))*.05+fbm(u,5.,4)*.08; }
vec4 surf(vec2 u,float h){ float d=fbm(u,6.,6),l=vn2(u,vec2(5.,240.)); vec3 a=mix(vec3(.19,.195,.195),vec3(.33,.335,.33),d*.7+l*.3); float s=smoothstep(.55,.7,fbm(u+.27,5.,6)); a=mix(a,vec3(.10,.07,.045),s*.6); return vec4(a,mix(.24+l*.12,.72,s)+d*.08); }`,
  // Полотно шторы: стальные ламели, краска стёрта по гребням, ржавчина из стыков
  slat: `
float height(vec2 u){ float f=fract(u.y*40.); float r=sqrt(max(0.,1.-pow(abs(f-.5)*2.,2.6))); return r*.55+fbm(u,36.,4)*.08-smoothstep(.62,.7,fbm(u+.2,9.,6))*.05; }
vec4 surf(vec2 u,float h){ float f=fract(u.y*40.),d=fbm(u,13.,6),j=smoothstep(.16,.0,min(f,1.-f)); vec3 a=mix(vec3(.052,.062,.058),vec3(.098,.106,.098),d); float w=smoothstep(.75,1.,1.-abs(f-.5)*2.)*smoothstep(.4,.6,fbm(u+.6,17.,5)); a=mix(a,vec3(.15,.15,.142),w*.45); float r=smoothstep(.48,.72,fbm(vec2(u.x*2.,u.y)+.1,7.,7)*.8+fbm(u,26.,3)*.2+j*.14); a=mix(a,mix(vec3(.048,.022,.012),vec3(.105,.05,.026),d),r*.8); a*=1.-j*.8; return vec4(a,mix(.38,.86,r)); }`,
  // ---- белая больница: всё новое, вымыто, ни пятна ----
  // Моющаяся краска: след валика виден только вплотную
  paint: `
float height(vec2 u){ return .5+(fbm(u,64.,3)-.5)*.16+(fbm(u,5.,3)-.5)*.05; }
vec4 surf(vec2 u,float h){ vec2 f=.5-abs(fract(u)-.5); float s=min(f.x,f.y); return vec4(vec3(.815,.83,.84)*(.985+.03*fbm(u,3.,3))*(1.-.34*smoothstep(.0021,.0011,s)),.46); }`,
  // Светлый дуб: поручни, скамьи, стойки
  oak: `
float height(vec2 u){ return .5; }
vec4 surf(vec2 u,float h){ float w=fbm(u*vec2(1.,1.)+vec2(0.,fbm(u,2.,3)*.05),4.,3), g=vn2(vec2(u.x+w*.02,u.y),vec2(4.,150.)), r=sin((u.y*11.+w*3.6)*6.283)*.5+.5; vec3 a=mix(vec3(.46,.335,.215),vec3(.60,.465,.325),g*.55+r*.3); a*=1.-.10*smoothstep(.75,.95,vn2(u,vec2(9.,260.))); return vec4(a,.4); }`,
  // Бесшовный медицинский линолеум: мелкая крошка, раз в два метра сварной шов
  vinyl: `
float height(vec2 u){ return .5+(fbm(u,4.,3)-.5)*.10+(vn(u*190.,190.)-.5)*.018-smoothstep(.0016,.0,abs(u.x-.5))*.05; }
vec4 surf(vec2 u,float h){ vec3 a=mix(vec3(.665,.69,.70),vec3(.72,.742,.75),fbm(u,5.,4)); float c=h21(floor(u*230.)); a*=1.-.045*step(.92,c); return vec4(a,.15); }`,
  // Крупная белая плитка с тонким светлым швом
  tilew: `
float cell(vec2 u){ vec2 p=u*vec2(4.,8.), f=(.5-abs(fract(p)-.5))/vec2(4.,8.); return min(f.x,f.y); }
float height(vec2 u){ return smoothstep(.0006,.0032,cell(u))*.5+(fbm(u,3.,3)-.5)*.05; }
vec4 surf(vec2 u,float h){ float t=smoothstep(.0008,.0018,cell(u)),k=h21(floor(u*vec2(4.,8.))+3.); return vec4(mix(vec3(.47,.49,.50),vec3(.80,.82,.83)*(.97+.05*k),t),mix(.7,.09,t)); }`,
  // Потолок: большие гладкие панели с тонким швом
  ceil: `
float height(vec2 u){ return .5; }
vec4 surf(vec2 u,float h){ vec2 f=.5-abs(fract(u*vec2(2.,1.))-.5); float e=min(f.x*.5,f.y); return vec4(vec3(.82,.83,.835)*(1.-.30*smoothstep(.0022,.0012,e)),.9); }`,
  // Порошковая эмаль и пластик
  gloss: `
float height(vec2 u){ return .5+(fbm(u,48.,3)-.5)*.05+(fbm(u,3.,3)-.5)*.04; }
vec4 surf(vec2 u,float h){ return vec4(vec3(.78,.797,.81)*(.985+.03*fbm(u,5.,3)),.25+.06*fbm(u,12.,3)); }`,
  // Чистая нержавейка: только шлифовка
  inox: `
float height(vec2 u){ return .5+vn2(u,vec2(6.,220.))*.035; }
vec4 surf(vec2 u,float h){ float l=vn2(u,vec2(5.,240.)); return vec4(mix(vec3(.50,.515,.525),vec3(.61,.62,.625),l),.2+l*.12); }`,
  // Выглаженное бельё
  linen: `
float height(vec2 u){ return fbm(u,3.,4)*.5+ridge(u+vec2(fbm(u,3.,3))*.1,2.,2)*.14+vn(u*180.,180.)*.03; }
vec4 surf(vec2 u,float h){ return vec4(vec3(.79,.80,.80)*(.96+.07*fbm(u,6.,4)),.86); }`,
  // Белая рольставня: ровные ламели
  slatw: `
float height(vec2 u){ float f=fract(u.y*40.); return sqrt(max(0.,1.-pow(abs(f-.5)*2.,2.6)))*.55; }
vec4 surf(vec2 u,float h){ float f=fract(u.y*40.),j=smoothstep(.14,.0,min(f,1.-f)); return vec4(vec3(.70,.718,.73)*(.985+.03*fbm(u,6.,3))*(1.-j*.62),.32); }`,
};
const DEPTH = { oak: 0.4, paint: 0.5, vinyl: 0.22, tilew: 1.1, ceil: 1.4, gloss: 0.3, inox: 0.4, linen: 2.2, slatw: 5,  tile: 2.2, brick: 4.2, soil: 4.5, sand: 2.4, wood: 2.6, iron: 1.6, bark: 6.5, cloth: 1.5, crease: 2.6, stone: 4.2, oil: 2.4, lime: 2.2, glaze: 2, metl: 1.8, enamel: 1.3, steel: 0.7, slat: 5 };

export function makeTextures(renderer, size = 1024, aniso = 8, scans = {}) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const out = {};
  const SMALL = new Set(['oak', 'gloss', 'inox', 'linen', 'slatw']);   // ровным поверхностям хватает половины: четверть памяти
  const target = (srgb, size) => {
    const t = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    t.texture.anisotropy = aniso; if (srgb) t.texture.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  // рисуется при первом обращении: чего на этой карте нет, то не занимает ни времени, ни памяти
  for (const k in M) Object.defineProperty(out, k, { enumerable: true, configurable: true, get() { const v = scans[k] || draw(k); Object.defineProperty(out, k, { value: v, enumerable: true }); return v; } });
  const draw = (k) => {
    const sz = SMALL.has(k) ? size >> 1 : size, prev = renderer.getRenderTarget(), pass = (main, srgb) => {
      const t = target(srgb, sz);
      quad.material = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: NOISE + M[k] + main, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
      renderer.setRenderTarget(t); renderer.render(scene, cam); quad.material.dispose();
      return t.texture;
    };
    let nm, om; const later = (f) => { const was = renderer.getRenderTarget(), t = f(); renderer.setRenderTarget(was); return t; }; const map = pass('void main(){ float h=height(vUv); vec4 s=surf(vUv,h); gl_FragColor=vec4(max(s.rgb,0.),1.); }', true);
    // нормаль + шероховатость + затенение впадин в одном снимке
    const nrm = () => pass(`void main(){ float e=1./${sz}.; float h=height(vUv),a=height(vUv+vec2(e,0.)),b=height(vUv+vec2(0.,e)); vec3 n=normalize(vec3((h-a)*${DEPTH[k].toFixed(1)}*24.,(h-b)*${DEPTH[k].toFixed(1)}*24.,8.)); gl_FragColor=vec4(n*.5+.5,1.); }`);
    const orm = () => pass('void main(){ float h=height(vUv); vec4 s=surf(vUv,h); gl_FragColor=vec4(smoothstep(-.1,.62,h),clamp(s.a,.04,1.),0.,1.); }');
    renderer.setRenderTarget(prev); return { map, get normalMap() { return (nm ||= later(nrm)); }, get orm() { return (om ||= later(orm)); } };   // неровности и блеск считаются, только если их спросят
  };
  return out;
}

// Атлас листвы 4x4: рисуется кистью, край сглаживается через alpha-to-coverage
export const LEAF = { frond: 0, broad: 1, grass: 2, hedge: 3, palm: 4, vine: 5, orchid: 6, dead: 7, seed: 8, reed: 9, ivy: 10, petal: 11, fir: 12, stalk: 13 };
export function makeLeafAtlas(aniso = 8) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S * 4;
  const x = c.getContext('2d'); let s = 7;
  const R = (a = 1, b = 0) => { s = (s * 16807) % 2147483647; return b + (a - b) * (s / 2147483647); };
  const col = (h, sat, l, a = 1) => `hsla(${h},${sat}%,${l}%,${a})`;
  const cell = (i, f) => { x.save(); x.beginPath(); x.rect((i % 4) * S + 2, (i >> 2) * S + 2, S - 4, S - 4); x.clip(); x.translate((i % 4) * S + S / 2, ((i >> 2) + 1) * S); f(); x.restore(); };
  const leaf = (px, py, len, wid, ang, h, sat, l, vein = true) => {
    x.save(); x.translate(px, py); x.rotate(ang);
    const g = x.createLinearGradient(-wid, 0, wid, 0); g.addColorStop(0, col(h, sat, l * 0.72)); g.addColorStop(0.5, col(h, sat, l)); g.addColorStop(1, col(h + 6, sat, l * 1.22));
    x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-wid, -len * 0.3, -wid * 0.8, -len * 0.75, 0, -len); x.bezierCurveTo(wid * 0.8, -len * 0.75, wid, -len * 0.3, 0, 0); x.fill();
    if (vein) { x.strokeStyle = col(h, sat * 0.7, l * 1.6, 0.55); x.lineWidth = Math.max(1, wid * 0.07); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -len * 0.95); x.stroke(); }
    x.restore();
  };
  cell(LEAF.frond, () => {
    x.strokeStyle = col(48, 30, 16); x.lineWidth = 7; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -500); x.stroke();
    for (let i = 0; i < 42; i++) { const t = i / 42, y = -18 - t * 476, l = 215 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.86)) + 12, dry = R() < 0.14; for (const d of [-1, 1]) leaf(0, y, l * R(1.02, 0.86), 9 + 5 * (1 - t), d * (1.24 - t * 0.5) + R(0.06, -0.06), dry ? 36 : 104 + R(14, -8), dry ? 38 : 34, dry ? 20 : R(21, 13)); }
  });
  cell(LEAF.broad, () => {
    const g = x.createLinearGradient(-180, 0, 180, 0); g.addColorStop(0, col(130, 32, 11)); g.addColorStop(0.5, col(118, 36, 18)); g.addColorStop(1, col(110, 34, 14));
    x.fillStyle = g; x.beginPath(); x.moveTo(0, -4); x.bezierCurveTo(-230, -90, -215, -350, 0, -506); x.bezierCurveTo(215, -350, 230, -90, 0, -4); x.fill();
    for (let i = 0; i < 13; i++) { const y = -40 - i * 33; x.strokeStyle = col(95, 28, 27, 0.6); x.lineWidth = 3; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(0, y); x.quadraticCurveTo(d * 90, y - 40, d * 190, y - 85); x.stroke(); } }
    x.strokeStyle = col(80, 30, 32); x.lineWidth = 9; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -480); x.stroke();
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 16; i++) { const d = R() < 0.5 ? -1 : 1; x.beginPath(); x.ellipse(d * R(165, 60), -R(430, 90), R(26, 8), R(13, 4), d * 0.6, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 40; i++) { x.fillStyle = col(34, 45, R(18, 8), 0.4); x.beginPath(); x.arc(R(220, -220), -R(500), R(22, 4), 0, 7); x.fill(); }
  });
  const blades = (n, h, sat, l, wid, top) => { for (let i = 0; i < n; i++) { const bx = R(210, -210), t = R(1, 0.55) * top, lean = R(150, -150); const g = x.createLinearGradient(0, 0, 0, -t); g.addColorStop(0, col(h - 10, sat, l * 0.35)); g.addColorStop(0.6, col(h + R(10, -10), sat, l)); g.addColorStop(1, col(h - 28, sat, l * 1.35)); x.fillStyle = g; const w = R(wid, wid * 0.5); x.beginPath(); x.moveTo(bx - w, 0); x.quadraticCurveTo(bx - w * 0.8 + lean * 0.2, -t * 0.6, bx + lean, -t); x.quadraticCurveTo(bx + w + lean * 0.25, -t * 0.55, bx + w, 0); x.fill(); } };
  cell(LEAF.grass, () => blades(46, 88, 28, 21, 9, 500));
  cell(LEAF.hedge, () => { for (let i = 0; i < 210; i++) { const a = R(6.28), r = Math.sqrt(R()) * 218; leaf(Math.cos(a) * r, -256 + Math.sin(a) * r, R(62, 34), R(17, 10), R(6.28), 112 + R(20, -14), 30, R(19, 6)); } });
  cell(LEAF.palm, () => { x.strokeStyle = col(50, 26, 20); x.lineWidth = 8; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -505); x.stroke(); for (let i = 0; i < 58; i++) { const t = i / 58; for (const d of [-1, 1]) leaf(0, -10 - t * 480, (232 * Math.sin(Math.PI * (0.2 + t * 0.72)) + 20) * R(1.05, 0.8), 6, d * (1.02 - t * 0.55) + R(0.1, -0.1), R() < 0.22 ? 40 : 96, 30, R(20, 10), false); } });
  cell(LEAF.vine, () => { for (let k = 0; k < 4; k++) { let px = R(120, -120), py = -510; x.strokeStyle = col(40, 25, 11); x.lineWidth = 5; for (let i = 0; i < 26; i++) { const nx = px + R(16, -16), ny = py + 19; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); if (R() < 0.85) { const d = R() < 0.5 ? -1 : 1, dry = R() < 0.3, a = d * R(2.7, 1.7), l = R(58, 24); leaf(nx + Math.sin(a) * 9, ny - Math.cos(a) * 9, l, l * R(0.3, 0.19), a, dry ? 38 : 100 + R(16, -20), dry ? 34 : 27, R(24, 11)); if (R() < 0.35) leaf(nx, ny, l * 0.6, l * 0.15, -a, 104, 26, R(18, 9)); } px = nx; py = ny; } } });
  cell(LEAF.orchid, () => { x.strokeStyle = col(96, 30, 18); x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-90, -280, 70, -440); x.stroke(); for (let i = 0; i < 6; i++) leaf(0, -4, R(250, 150), 32, R(1.5, -1.5), 118, 34, R(17, 11)); for (let i = 0; i < 7; i++) { const t = 0.42 + i * 0.09, px = -90 * 2 * t * (1 - t) + 70 * t * t, py = -280 * 2 * t * (1 - t) - 440 * t * t; for (let k = 0; k < 5; k++) { leaf(px + 26 * (i % 2 ? 1 : -1), py, 46, k % 5 === 1 || k % 5 === 4 ? 21 : 14, k * 1.256 + i, 336, 14, R(50, 36)); } x.fillStyle = col(350, 48, 26); x.beginPath(); x.arc(px + 26 * (i % 2 ? 1 : -1), py, 9, 0, 7); x.fill(); } });
  cell(LEAF.dead, () => { for (let i = 0; i < 24; i++) leaf(R(200, -200), -R(480, 30), R(90, 50), R(26, 14), R(6.28), 30 + R(10, -10), 40, R(20, 9)); });
  cell(LEAF.seed, () => { for (let k = 0; k < 9; k++) { const px = -208 + k * 52; x.strokeStyle = col(92, 28, 22); x.lineWidth = 5; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + R(14, -14), -250); x.stroke(); for (let i = 0; i < 9; i++) leaf(px, -60 - i * 26, R(74, 40), 13, (i % 2 ? 1 : -1) * R(1.25, 0.6), 102, 32, R(23, 13)); } });
  cell(LEAF.reed, () => { blades(24, 70, 26, 22, 8, 500); for (let i = 0; i < 6; i++) { const px = R(170, -170), t = R(470, 330); x.strokeStyle = col(48, 28, 20); x.lineWidth = 5; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, -t); x.stroke(); x.fillStyle = col(24, 42, 13); x.beginPath(); x.ellipse(px, -t + 20, 12, 46, 0, 0, 7); x.fill(); } });
  // лист плюща: пять долей, светлые жилки, тень на листьях под ним, местами подсох
  const ivy = (px, py, k, ang, h, sat, l) => {
    const P = [[2.75, 0.3], [2.1, 0.62], [1.62, 0.44], [1.05, 0.86], [0.55, 0.5], [0, 1.12], [-0.55, 0.5], [-1.05, 0.86], [-1.62, 0.44], [-2.1, 0.62], [-2.75, 0.3]].map(([a, r]) => [Math.sin(a) * r * k * R(1.08, 0.92), -Math.cos(a) * r * k]);
    const path = () => { x.beginPath(); x.moveTo(0, k * 0.12); P.forEach((q, i) => { const n = P[i + 1] || [0, k * 0.12]; if (i % 2) x.quadraticCurveTo(q[0], q[1], (q[0] + n[0]) / 2, (q[1] + n[1]) / 2); else x.lineTo((q[0] * 2 + n[0]) / 3, (q[1] * 2 + n[1]) / 3); }); x.closePath(); };
    x.save(); x.translate(px, py); x.rotate(ang); x.translate(k * 0.08, k * 0.14); x.fillStyle = 'rgba(3,6,3,.55)'; path(); x.fill(); x.translate(-k * 0.08, -k * 0.14);
    const g = x.createLinearGradient(-k * 0.7, k * 0.2, k * 0.7, -k); g.addColorStop(0, col(h, sat, l * 0.62)); g.addColorStop(0.55, col(h, sat, l)); g.addColorStop(1, col(h - 10, sat * 0.9, l * 1.3)); x.fillStyle = g; path(); x.fill();
    x.strokeStyle = col(h - 28, sat * 0.6, l * 2, 0.55); x.lineCap = 'round'; for (const [a, r] of [[0, 1], [1.05, 0.74], [-1.05, 0.74], [2.1, 0.5], [-2.1, 0.5]]) { x.lineWidth = Math.max(0.8, k * (a ? 0.035 : 0.055)); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.sin(a) * r * k, -Math.cos(a) * r * k); x.stroke(); }
    if (R() < 0.3) { x.fillStyle = col(32, 42, l * 0.8, 0.6); x.beginPath(); x.arc(P[5][0] * 0.8, P[5][1] * 0.8, k * R(0.34, 0.15), 0, 7); x.fill(); } x.restore();
  };
  cell(LEAF.ivy, () => { x.lineCap = 'round'; for (let k = 0; k < 7; k++) { let px = R(150, -150), py = 0; x.strokeStyle = col(30, 24, R(17, 11)); for (let i = 0; i < 24; i++) { const nx = px + R(26, -26), ny = py - 21; x.lineWidth = 6 - i * 0.2; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; } }
    for (let q = 0; q < 2; q++) for (let i = 0; i < 135; i++) { const px = R(222, -222), py = -R(494, 14); if (Math.abs(px) > 80 + 142 * Math.sin(py * 0.0135 + 0.4) ** 2) continue; const dry = R() < 0.1; ivy(px, py, R(30, 15), R(0.9, -0.9) + (R() < 0.3 ? 3 : 0), dry ? 40 : 108 + R(20, -16), dry ? 34 : 28, (q ? R(29, 16) : R(15, 8))); } });
  cell(LEAF.petal, () => { const g = x.createLinearGradient(0, 0, 0, -512); g.addColorStop(0, '#b03a4a'); g.addColorStop(0.4, '#5d1022'); g.addColorStop(1, '#16060c'); x.fillStyle = g; x.fillRect(-256, -512, 512, 512); for (let i = 0; i < 46; i++) { x.strokeStyle = `rgba(${R(235, 120) | 0},40,60,${R(0.5, 0.12)})`; x.lineWidth = R(5, 1); let px = R(60, -60), py = 0, dir = px / 60; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 14; k++) { px += dir * 15 + R(13, -13); py -= 38; x.lineTo(px, py); } x.stroke(); } for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(8,2,5,${R(0.5, 0.1)})`; x.beginPath(); x.arc(R(256, -256), -R(512), R(12, 1), 0, 7); x.fill(); } });
  // сухой бурьян из-под снега: тонкие ломаные стебли и чёрные зонтики
  cell(LEAF.stalk, () => {
    x.lineCap = 'round'; for (let k = 0; k < 26; k++) { let px = R(170, -170), py = 0, a = R(0.3, -0.3), w = R(6, 3); const top = R(470, 130), umb = R() < 0.34, l = R(24, 12); x.strokeStyle = col(32 + R(10, -8), 24, l); while (-py < top) { const nx = px + Math.sin(a) * 26, ny = py - Math.cos(a) * 26; x.lineWidth = w *= 0.965; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; a += R(0.13, -0.13); if (R() < 0.13) { const d = R() < 0.5 ? -1 : 1, L = R(60, 22); x.lineWidth = w * 0.6; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + d * L * 0.7, py - L * 0.5, px + d * L, py + L * 0.2); x.stroke(); } }
      if (umb) { const n = 9, q = R(52, 28); for (let i = 0; i <= n; i++) { const b = (i / n - 0.5) * 2.5, ex = px + Math.sin(b) * q, ey = py - Math.cos(b) * q * 0.8; x.lineWidth = 2.4; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke(); x.fillStyle = col(28, 20, l * 0.8); for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(ex + R(7, -7), ey + R(4, -6), R(4.5, 2), 0, 7); x.fill(); } x.fillStyle = col(212, 14, 58, 0.8); x.beginPath(); x.ellipse(ex, ey - 6, 5, 2.4, 0, 0, 7); x.fill(); } } }
  });
  // еловая лапа: веточки в две стороны, хвоя штрихами, сверху комья снега
  cell(LEAF.fir, () => {
    x.lineCap = 'round'; const twig = (px, py, ex, ey, w) => { x.strokeStyle = col(26, 26, 9); x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke(); const n = Math.hypot(ex - px, ey - py) / 4.2; for (let i = 0; i < n; i++) { const t = i / n, a = px + (ex - px) * t, b = py + (ey - py) * t, an = Math.atan2(ey - py, ex - px); for (const d of [-1, 1]) { const e = an + d * R(1.15, 0.6), l = R(27, 15); x.strokeStyle = col(118 + R(24, -14), R(26, 14), R(13, 5)); x.lineWidth = 2.6; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(e) * l, b + Math.sin(e) * l); x.stroke(); } } };
    twig(0, 0, 0, -500, 11); for (let i = 0; i < 15; i++) { const t = i / 15, y = -26 - t * 440, l = 228 * Math.sin(Math.PI * Math.min(1, 0.3 + t * 0.68)) + 14; for (const d of [-1, 1]) twig(0, y, d * l * R(1, 0.82), y - l * R(0.62, 0.4), 5); }
    for (let i = 0; i < 64; i++) { const py = -R(480, 20), w = 196 * Math.sin(Math.PI * Math.min(1, 0.26 - py / 500 * 0.72)), px = R(w, -w), d = Math.sign(px) || 1, L = R(30, 10), an = -d * 0.5; for (let q = 0; q < 34; q++) { const t = R(1, -1), o = (1 - t * t) * R(7, -3), r = R(4.6, 1.2); x.fillStyle = col(212, 14, R(60, 30), R(0.8, 0.3)); x.beginPath(); x.arc(px + t * L * Math.cos(an) - o * Math.sin(an) * d, py - Math.abs(px) * 0.42 + t * L * Math.sin(an) * d * d - o, r, 0, 7); x.fill(); } }
  });
  // цвет под прозрачным краем, иначе по контуру листьев идёт чёрная кайма
  const d = x.getImageData(0, 0, S * 4, S * 4), p = d.data;
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 8) { p[i] = 26; p[i + 1] = 34; p[i + 2] = 18; }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.premultiplyAlpha = false;
  return t;
}
export const leafUV = (i, u, v) => [((i % 4) + 0.01 + u * 0.98) / 4, 1 - ((i >> 2) + 1 - (0.01 + v * 0.98)) / 4];
