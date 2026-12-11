# patch12: the bag (inventory) is reachable any time; visual pass — light you can feel:
# volumetric cones under the street lamps with rain visible only where the light falls, halation bloom,
# anamorphic flares on the lamps, edge chromatic aberration, low drifting mist at two depths; streak and moon shafts run in a quarter-res pass and switch off on slow devices.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch12' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
# ---------- bag ----------
R('<button class="b hide" data-em="*кивает*">Кивнуть</button>','<button class="b" id="bBag">Сумка</button><button class="b hide" data-em="*кивает*">Кивнуть</button>')
R("""${isMe&&me.inj?'<button class="go" id="dInj">Восстановление</button>':''}""","""${isMe?`<button class="go" id="dInj">${me.inj?'Восстановление':'Сумка'}</button>`:''}""")
# ---------- grade: halation bloom, anamorphic flare, chromatic edge ----------
R("float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec2 px=gl_FragCoord.xy,vUv=px/uRes,d=vUv-.5;float r2=dot(d,d);vec3 c=texture2D(tD,vUv).rgb;",
  "float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}vec3 bri(vec3 c,float t){float m=max(c.r,max(c.g,c.b));return c*max(m-t,0.)/max(m,.0001);}void main(){vec2 px=gl_FragCoord.xy,vUv=px/uRes,d=vUv-.5;float r2=dot(d,d);vec2 ca=d*r2*.012;vec3 c=vec3(texture2D(tD,vUv+ca).r,texture2D(tD,vUv).g,texture2D(tD,vUv-ca).b);"
  "${R.capabilities.isWebGL2?`vec3 bl=bri(textureLod(tB,vUv,1.).rgb,.6)*.1+bri(textureLod(tB,vUv,2.).rgb,.48)*.3+bri(textureLod(tB,vUv,3.).rgb,.38)*.55+bri(textureLod(tB,vUv,4.).rgb,.32)*.75;float own=max(c.r,max(c.g,c.b));c+=bl*vec3(1.,.6,.36)*.6*(1.-smoothstep(.25,.9,own));"
  "c+=texture2D(tF,vUv).rgb*uFx;`:``}")
R("uniform sampler2D tD;uniform vec2 uRes;float h(vec2 p)","uniform sampler2D tD,tF,tB;uniform vec2 uRes,uM;uniform float uFx;float h(vec2 p)")
R("uniforms:{tD:{value:null},uRes:{value:new THREE.Vector2()}},vertexShader:VS","uniforms:{tD:{value:null},tF:{value:null},tB:{value:null},uFx:{value:1},uRes:{value:new THREE.Vector2()},uM:{value:new THREE.Vector2(.8,.9)}},vertexShader:VS")
R("GR.m.uniforms.uRes.value.set(W,Hh);","GR.m.uniforms.uRes.value.set(W,Hh);{const [ox,oy,vv,cw,chh]=view;GR.m.uniforms.uM.value.set((1143*vv+ox)/cw,1-(98*vv+oy)/chh)}")
# streak + moon shafts live in a quarter-res pass (1/16 of the pixels), the final grade samples it once
FXS="uniform sampler2D tD;uniform vec2 uRes,uM;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}vec3 bri(vec3 c,float t){float m=max(c.r,max(c.g,c.b));return c*max(m-t,0.)/max(m,.0001);}void main(){vec2 px=gl_FragCoord.xy,vUv=px/uRes;vec3 sk=vec3(0.);float jt=h(px*.71+3.1)-.5;for(int i=-12;i<=12;i++){float fi=float(i)+jt;sk+=bri(textureLod(tD,vUv+vec2(fi*.007,0.),2.).rgb,.16)*exp(-abs(fi)*.2)*.7+bri(textureLod(tD,vUv+vec2(fi*.016,0.),3.).rgb,.12)*exp(-abs(fi)*.16);}vec3 o=sk*vec3(.36,.58,1.)*.07;vec2 mv=uM-vUv,ar=vec2(uRes.x/uRes.y,1.);if(length(mv*ar)<1.1){vec3 gr=vec3(0.);float jr=h(px+11.3);for(int i=0;i<24;i++){float f=(float(i)+jr)/24.;vec2 q=vUv+mv*(.1+f*.5);gr+=bri(textureLod(tD,q,1.).rgb,.3)*(1.-f)*smoothstep(.16,0.,length((q-uM)*ar));}o+=gr*vec3(.55,.64,.95)*.05*smoothstep(1.1,.06,length(mv*ar));}gl_FragColor=vec4(o,1.);}"
R("GR.s=GR.s||(","if(R.capabilities.isWebGL2&&!GR.fs){GR.fx=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType});GR.fm=new THREE.ShaderMaterial({uniforms:{tD:{value:null},uRes:{value:new THREE.Vector2()},uM:{value:new THREE.Vector2(.8,.9)}},vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:'"+FXS+"'});GR.ds=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});GR.dm=new THREE.ShaderMaterial({uniforms:{tD:{value:null},uRes:{value:new THREE.Vector2()},uT:{value:new THREE.Vector2()}},vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:'uniform sampler2D tD;uniform vec2 uRes,uT;void main(){vec2 u=gl_FragCoord.xy/uRes;gl_FragColor=vec4((texture2D(tD,u+uT*vec2(-1.,-1.)).rgb+texture2D(tD,u+uT*vec2(1.,-1.)).rgb+texture2D(tD,u+uT*vec2(-1.,1.)).rgb+texture2D(tD,u+uT).rgb)*.25,1.);}'});GR.dS=new THREE.Scene();const dq=new THREE.Mesh(tri3(),GR.dm);dq.frustumCulled=false;GR.dS.add(dq);GR.fs=new THREE.Scene();const fq=new THREE.Mesh(tri3(),GR.fm);fq.frustumCulled=false;GR.fs.add(fq)}GR.s=GR.s||(")
R("R.setRenderTarget(null);GR.m.uniforms.tD.value=GR.rt.texture;R.render(GR.s,oc);return}","if(GR.fs){const fw=Math.max(1,W>>2),fh=Math.max(1,Hh>>2);if(GR.fx.width!==fw||GR.fx.height!==fh)GR.fx.setSize(fw,fh);if(GR.ds.width!==fw||GR.ds.height!==fh)GR.ds.setSize(fw,fh);{const du=GR.dm.uniforms;du.tD.value=GR.rt.texture;du.uRes.value.set(fw,fh);du.uT.value.set(1/W,1/Hh)}R.setRenderTarget(GR.ds);R.render(GR.dS,oc);GR.m.uniforms.tB.value=GR.ds.texture;const fon=window.TELL_FX!==0;GR.m.uniforms.uFx.value=fon?1:0;if(fon){const fu=GR.fm.uniforms;fu.tD.value=GR.ds.texture;fu.uRes.value.set(fw,fh);fu.uM.value.copy(GR.m.uniforms.uM.value);R.setRenderTarget(GR.fx);R.render(GR.fs,oc);GR.m.uniforms.tF.value=GR.fx.texture}}R.setRenderTarget(null);GR.m.uniforms.tD.value=GR.rt.texture;R.render(GR.s,oc);return}")
# ---------- lamps: remember each lamp's live brightness, then draw cones ----------
R("const r=170*s;ctx.globalAlpha=a;ctx.drawImage(GLOW,x-r,y-r,r*2,r*2)});","const r=170*s;LA[i]=a;ctx.globalAlpha=a;ctx.drawImage(GLOW,x-r,y-r,r*2,r*2)});cones(t,dt);")
# low mist at three depths (after the high fog band)
R("if(Q>0)for(let i=0;i<2;i++){const x=(ts*.12*(i+1)*10+i*700)%(IW+800)-400;ctx.drawImage(FOG,x-420,150+i*30,840,840)}",
  "if(Q>0)for(let i=0;i<2;i++){const x=(ts*.12*(i+1)*10+i*700)%(IW+800)-400;ctx.drawImage(FOG,x-420,150+i*30,840,840)}if(Q>0)mist(ts);")

CSS=r"""<style>/* patch12 */
#bar .b{flex-basis:18%}
#inj .cnt{margin-left:auto;font:500 10px 'IBM Plex Mono',monospace;letter-spacing:.12em;color:rgba(242,236,226,.55)}
#inj .itm .ih{flex:1}
@media (max-width:760px){#bar .b{letter-spacing:.14em}}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch12: сумка и свет ---------- */
var INV={ice:1,plast:2,band:0,pk:0};
function renderBag(){const el=$('#inj');
 el.innerHTML=`<h3>Сумка</h3><p class="sub">ты в форме · жетоны ${WALLET}</p><div class="lab"><span>Предметы</span><span>в сумке</span></div>
 ${ITEMS.map(it=>{const fx=it.k==='fix',own=fx?(FIX?1:0):(INV[it.k]||0),can=WALLET>=it.p&&!(fx&&FIX);return `<div class="itm"><div class="ih"><svg viewBox="0 0 26 26" aria-hidden="true">${it.ic}</svg><h4>${it.n}</h4><span class="cnt">${fx?(FIX?'надет':'—'):'× '+own}</span></div><button class="go" data-buy="${it.k}"${can?'':' disabled'}>${fx&&FIX?'навсегда':'Купить · '+it.p}</button><p>${it.d}</p></div>`}).join('')}
 <p class="note">Купленное лежит в сумке. После боя применяешь его без доплаты.</p><div class="btns"><button class="b" id="iC">Закрыть</button></div>`;
 el.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>buyIt(b.dataset.buy));$('#iC').onclick=()=>el.classList.remove('on')}
function buyIt(k){const it=ITEMS.find(i=>i.k===k);if(!it||WALLET<it.p||(k==='fix'&&FIX))return;WALLET-=it.p;if(k==='fix'){FIX=true;try{syncB()}catch(_){}}else INV[k]=(INV[k]||0)+1;meCard();snd('block');renderBag()}
{const _ri=renderInj;renderInj=function(){if(!me.inj)return renderBag();_ri()}}
{const _is=itemState;itemState=function(it){const j=me.inj;if(j&&it.k!=='fix'&&(INV[it.k]||0)>0&&!j.used[it.k]&&!(it.k==='ice'&&j.age>ICEW))return['из сумки · '+INV[it.k],false];return _is(it)}}
{const _ui=useItem;useItem=function(k){const it=ITEMS.find(i=>i.k===k),j=me.inj;if(j&&k!=='fix'&&(INV[k]||0)>0&&!j.used[k]&&!(k==='ice'&&j.age>ICEW)){INV[k]--;WALLET+=it.p}_ui(k)}}
$('#bBag').onclick=()=>{if(duel)return;closeSpot();openInj()};
addEventListener('keydown',ev=>{if(ev.key&&ev.key.toLowerCase()==='i'&&started&&!duel&&!(document.activeElement&&document.activeElement.tagName==='INPUT')){closeSpot();openInj()}});
/* свет фонарей: объём и дождь, который видно только в свете */
var LA=[],CONE=null,CDROP=[];
function mkCone(){const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d'),im=x.createImageData(128,256);
 for(let v=0;v<256;v++){const fv=v/255,w=.12+.88*fv;for(let u=0;u<128;u++){const fu=Math.abs(u/127-.5)*2;let a=Math.pow(1-fv,1.5)*Math.max(0,1-Math.pow(fu/w,2.4))*Math.min(1,fv*10+.15);const k=(v*128+u)*4;im.data[k]=255;im.data[k+1]=206;im.data[k+2]=146;im.data[k+3]=Math.round(a*255)}}
 x.putImageData(im,0,0);return c}
function lampGeo(x,y,s){const D=900*(4.2-1.296)/Math.max(30,585-y),gy=Math.min(IH,585+900*1.296/D);return{gy,top:y+7*s,hw:(gy-y)*.46}}
function cones(t,dt){if(!CONE)CONE=mkCone();ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 LAMPS.forEach(([x,y,s],i)=>{if(s<.36)return;const g=lampGeo(x,y,s),a=Math.min(1.2,(LA[i]??.5)*2),h=g.gy-g.top;
  ctx.globalAlpha=Math.min(1,.3*a*(1+FL*.4));ctx.drawImage(CONE,x-g.hw,g.top,g.hw*2,h);
  ctx.globalAlpha=Math.min(1,.14*a);ctx.drawImage(CONE,x-g.hw*.45,g.top,g.hw*.9,h*.8);
  let P=CDROP[i];if(!P)P=CDROP[i]=[...Array(Math.round(30+s*34))].map(()=>({u:rnd(-1,1),v:Math.random(),sp:rnd(.75,1.3)}));
  const len=Math.max(5,22*s);ctx.lineWidth=Math.max(.7,1.1*s);ctx.strokeStyle='#ffe3bd';
  for(const p of P){p.v+=dt*p.sp*RT*(700/h);if(p.v>1){p.v-=1;p.u=rnd(-1,1)}const w=.12+.88*p.v,L=Math.pow(1-p.v,1.3)*Math.max(0,1-Math.pow(Math.abs(p.u),2.2))*a;if(L<.04)continue;
   const xx=x+p.u*w*g.hw*.92,yy=g.top+p.v*h,l2=len*(.06+.94*RT)*(.6+p.v*.8);ctx.globalAlpha=Math.min(.85,L*.75);ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx+l2*.08,yy-l2);ctx.stroke()}
  const pr=g.hw*.9;ctx.globalAlpha=Math.min(1,.05*a);ctx.drawImage(GLOW,x-pr,g.gy-pr*.16,pr*2,pr*.32)});
 ctx.restore()}
/* низкий туман на трёх глубинах: ближний движется быстрее */
function mist(ts){ctx.save();ctx.globalCompositeOperation='screen';[[606,.08,7,1.6],[648,.05,13,2.2]].forEach(([y,al,sp,sc],i)=>{const w=900*sc*.6,h=120*sc*.5;for(let k=0;k<3;k++){const x=((ts*sp+k*(IW+w)/3+i*300)%(IW+w))-w/2;ctx.globalAlpha=al;ctx.drawImage(FOG,x-w/2,y-h/2,w,h)}});ctx.restore()}
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
R('fT.length=0;\n  if(avg>.022&&Q>0)','fT.length=0;if(avg>.03)window.TELL_FX=0;\n  if(avg>.022&&Q>0)')
open(P,'w').write(s);print('patched',len(s))
