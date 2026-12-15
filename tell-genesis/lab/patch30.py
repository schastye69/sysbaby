# patch30: герой «Плащ с капюшоном» из листа поз (lab/hero/sheet.png).
# Кадры вырезаны по готовой прозрачности листа (lab/hero/atlas.py) и уложены в атлас 1024×1024 (webp).
# В 3D-сцене герой — плоскость, всегда развёрнутая к камере: туман, отражение в лужах, контурный свет фонарей.
# Кадр выбирается по состоянию: стоит / идёт к камере / от камеры / бежит вбок / стойка / удар по зоне / блок / замах / попадание / падение / сидит.
import sys,json,base64
P='/home/user/sysbaby/tell-genesis/index.html'
H='/home/user/sysbaby/tell-genesis/lab/hero3/'   # атлас v2: циклы шага из третьего листа
s=open(P).read()
if 'patch30' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
J=json.load(open(H+'atlas.json'))
B64=base64.b64encode(open(H+'atlas.webp','rb').read()).decode()
R("/*TUNE-END*/","""/* patch30: герой из листа поз */
var HERO={};   /* герои из листов поз: атлас, кадры, свет */
function heroAdd(k,o){o.img=new Image();o.img.src=o.src;delete o.src;o.K=Object.assign({rim:.09,amb:2.2,base:.62,stride:1.8,strideRun:2.6,blend:.6},o.K||{});const N={};Object.keys(o.f).forEach(n=>{const q=n.replace(/\d+$/,'');N[q]=(N[q]||0)+1});o.N=N;HERO[k]=o}
heroAdd('cloak',{W:%d,H:%d,f:%s,cell:1,src:'data:image/webp;base64,%s'});   /* K.stride — метров на полный цикл шага (два шага), K.blend — доля кадра на перетекание */
/*TUNE-END*/""" % (J['W'],J['H'],json.dumps(J['f'],ensure_ascii=False,separators=(',',':')),B64))
# облик в списке выбора (поля худи — только для запасной 2D-отрисовки без WebGL)
R(" hood:{t:'Оверсайз-худи',"," cloak:{t:'Плащ с капюшоном',spr:'cloak',street:1,skin:'#d8b294',hair:'slick',hc:'#120f0d',hth:.1,top:'hoodie',topc:'#141416',coat:'#141416',under:'#1a1a1c',pants:'#121215',matteSole:1,shoe:'#2a2826',sole:'#1c1b1a',acc:'#3a3836',umb:null,cl:-2},\n hood:{t:'Оверсайз-худи',")
R(".looks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}",".looks{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}")
R("@media(max-width:600px){.looks{grid-template-columns:repeat(2,minmax(0,1fr))}","@media(max-width:600px){.looks{grid-template-columns:repeat(3,minmax(0,1fr))}")
# ---------- C3D: персонаж-кадр ----------
R("add(e){const c=mkChar(e.look);CS.set(e,c);return c}","add(e){const c=e.look&&e.look.spr&&window.HERO&&window.HERO[e.look.spr]?mkSpr(e.look):mkChar(e.look);CS.set(e,c);return c}")
R("c.ph=e.gph||0;pose(c,e,dt);if(O.post&&e.pz)","c.ph=e.gph||0;if(c.spr)sprPose(c,e,dt,X,Z);else pose(c,e,dt);if(O.post&&e.pz&&!c.spr)")
R("portrait(look,cv2){const c=mkChar(look);","portrait(look,cv2){if(look.spr&&window.HERO&&window.HERO[look.spr])return window.heroPortrait(look.spr,cv2);const c=mkChar(look);")
C3D=r"""
/* ---------- patch30: персонаж из листа поз ---------- */
const SPRT={};
function sprTex(k){if(SPRT[k])return SPRT[k];const Hh2=window.HERO[k],t=new THREE.Texture(Hh2.img);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
 const up=()=>{t.needsUpdate=true};if(Hh2.img.complete&&Hh2.img.naturalWidth)up();else Hh2.img.addEventListener('load',up);SPRT[k]=t;return t}
function mkSpr(L){const root=new THREE.Group(),rig=new THREE.Group();root.add(rig);
 const U={uRP:{value:3},uAmb:{value:new THREE.Color()},uL:{value:new THREE.Color()},uR:{value:new THREE.Color()},uT:{value:new THREE.Color()},uRim:{value:2.4},uDx:{value:new THREE.Vector2(.0025,.0025)},uRA:{value:new THREE.Vector4(0,0,1,1)},uRB:{value:new THREE.Vector4(0,0,1,1)},uMix:{value:0},uK:{value:new THREE.Vector3(.2,2.2,.55)}};
 const g=new THREE.PlaneGeometry(1,1);g.translate(0,.5,0);
 const m=new THREE.MeshBasicMaterial({map:sprTex(L.spr),transparent:false,alphaTest:.5,side:THREE.DoubleSide,depthWrite:true});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.fragmentShader='uniform vec3 uAmb,uL,uR,uT,uK;uniform vec2 uDx;uniform vec4 uRA,uRB;uniform float uMix;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  if(uMix>.001){vec2 t=(vMapUv-uRA.xy)/(uRA.zw-uRA.xy);vec4 B=texture2D(map,mix(uRB.xy,uRB.zw,t));float wa=diffuseColor.a*(1.-uMix),wb=B.a*uMix;diffuseColor=vec4((diffuseColor.rgb*wa+B.rgb*wb)/max(wa+wb,1e-3),wa+wb);}
  {float a=diffuseColor.a;float aL=texture2D(map,vMapUv-vec2(uDx.x,0.)).a,aR=texture2D(map,vMapUv+vec2(uDx.x,0.)).a,aT=texture2D(map,vMapUv+vec2(0.,abs(uDx.y))).a;
   float eL=clamp(a-aL,0.,1.),eR=clamp(a-aR,0.,1.),eT=clamp(a-aT,0.,1.);
   diffuseColor.rgb=diffuseColor.rgb*(uK.z+min(uAmb,vec3(.1))*uK.y)+min(uL*eL+uR*eR+uT*eT,vec3(2.))*uK.x;}`)};
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;rig.add(mesh);
 const bones={RightHand:new THREE.Object3D(),LeftHand:new THREE.Object3D(),Head:new THREE.Object3D(),Hips:new THREE.Object3D()};bones.RightHand.position.set(.25,1.25,.1);bones.LeftHand.position.set(-.25,1.25,.1);bones.Head.position.set(0,1.62,0);bones.Hips.position.set(0,.95,0);Object.values(bones).forEach(b=>root.add(b));
 const shadow=new THREE.Mesh(shGeo,new THREE.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false,opacity:1}));shadow.layers.set(1);shadow.renderOrder=-1;world.add(shadow);
 world.add(root);
 const c={spr:1,k:L.spr,root,rig,bones,U,shadow,mesh,meshes:[mesh],ph:0,it:Math.random()*3,fs:null,gest:null,fr:'idleF',ft:0,t:0};window.HERO_C=c;return c}
function sprFrame(c,e,dt){const fp=e.fp,dir=e.dir||1;c.t+=dt;let n='idleF',fx=0,face=dir,du=null;
 if(e.pz==='sitU')n='sit';
 else if(fp&&fp.m&&fp.m!=='relax'){const k=fp.k||0,m=fp.m;
  if(m==='strike'){const ex=k<.5?ease(k/.5):1-ease((k-.5)/.5);n=k<.16?'load':k<.74?'s'+(fp.z==null?1:fp.z):'guard';fx=.16*ex}
  else if(m==='block')n='block';else if(m==='load')n='load';
  else if(m==='hit'){n=k<.75?'hit':'guard';fx=-.08*Math.sin(Math.min(1,k)*Math.PI)}
  else if(m==='down')n=k<.4?'fall':'down';
  else n=Math.sin(c.t*1.3)>.92?'guard2':'guard'}
 else if((du=window.duelNow&&window.duelNow())&&(e.isMe||du.opp===e||(du.T&&e.busy)))n='guard';
 else{const sp=e.spd||0,v=e.view||'front',ph=(((e.p||0)/(2*Math.PI))%1+1)%1;
  const Hh2=window.HERO[c.k],N=Hh2.N,K=Hh2.K;
  if(sp>.2){const run=sp>2.4&&N.rr&&v==='side',set=v==='side'?(run?'rr':'r'):v==='back'?'wB':'wF',M=N[set];
   if(Hh2.cell){c.gp=((c.gp||0)+sp*dt/(run?K.strideRun:K.stride))%1;
    const q=c.gp*M,i0=Math.floor(q)%M,f=q-Math.floor(q),m=K.blend>0?Math.max(0,(f-(1-K.blend))/K.blend):0;n=set+i0;
    if(m>0)return{n,n2:set+((i0+1)%M),mix:m*m*(3-2*m),fx,face}}
   else n=set+(Math.floor(ph*M)%M)}
  else n=v==='side'?'idleS':v==='back'?'idleB':'idleF'}
 const F=window.HERO[c.k].f;if(!F[n])n='idleF';return{n,fx,face}}
function sprPose(c,e,dt,X,Z){const Hh2=window.HERO[c.k],K=Hh2.K,r=sprFrame(c,e,dt),f=Hh2.f[r.n],[x,y,w,h,px,HR,fc]=f;
 const flip=fc==='R'?r.face<0:fc==='L'?r.face>0:false;
 c.root.rotation.y=Math.atan2(-X,-Z);
 const u0=x/Hh2.W,u1=(x+w)/Hh2.W,v0=1-(y+h)/Hh2.H,v1=1-y/Hh2.H,a=c.mesh.geometry.attributes.uv,ua=flip?u1:u0,ub=flip?u0:u1;
 a.setXY(0,ua,v1);a.setXY(1,ub,v1);a.setXY(2,ua,v0);a.setXY(3,ub,v0);a.needsUpdate=true;
 const k=1.775/HR,breathe=(r.n==='idleF'||r.n==='idleS'||r.n==='idleB'||r.n.startsWith('guard'))?1+.007*Math.sin(c.t*2.3):1;
 c.mesh.scale.set(w*k,h*k*breathe,1);c.mesh.position.set((flip?-1:1)*(w/2-px)*k+r.fx*(r.face<0?-1:1),0,0);
 c.U.uRA.value.set(ua,v0,ub,v1);c.U.uMix.value=0;
 if(r.n2&&Hh2.f[r.n2]){const[x2,y2,w2,h2]=Hh2.f[r.n2],a0=x2/Hh2.W,a1=(x2+w2)/Hh2.W,b0=1-(y2+h2)/Hh2.H,b1=1-y2/Hh2.H;c.U.uRB.value.set(flip?a1:a0,b0,flip?a0:a1,b1);c.U.uMix.value=r.mix}
 c.U.uDx.value.set((flip?-1:1)*1.5/Hh2.W,1.5/Hh2.H);c.U.uK.value.set(K.rim,K.amb,K.base);c.fr=r.n;if(e.isMe)window.HERO_C=c}
"""
i=s.find('/* ---------- api ---------- */');assert i>0 and s.count('/* ---------- api ---------- */')==1
s=s[:i]+C3D+s[i:]
# портрет для выбора облика
JS=r"""
/* ---------- patch30: портрет героя-кадра ---------- */
window.duelNow=()=>duel;
window.heroPortrait=function(k,cv2){const H2=HERO[k],w=cv2.width,h=cv2.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),I=H2.img;
 if(!(I.complete&&I.naturalWidth)){I.addEventListener('load',()=>{PCs={};renderLooks()},{once:true});return x.getImageData(0,0,w,h)}
 const[fx,fy,fw,fh]=H2.f.idleF,sc=Math.min((h*.92)/fh,(w*.9)/fw),dw=fw*sc,dh=fh*sc;x.drawImage(I,fx,fy,fw,fh,(w-dw)/2,h-dh-6,dw,dh);
 x.globalCompositeOperation='source-atop';const r=x.createLinearGradient(w,0,w*.45,0);r.addColorStop(0,'rgba(255,190,120,.22)');r.addColorStop(1,'rgba(255,190,120,0)');x.fillStyle=r;x.fillRect(0,0,w,h);
 const l=x.createLinearGradient(0,0,w*.4,0);l.addColorStop(0,'rgba(140,160,220,.12)');l.addColorStop(1,'rgba(140,160,220,0)');x.fillStyle=l;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over';
 return x.getImageData(0,0,w,h)};
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
