# patch5: fight by touching the real people — tap yourself to guard, tap the opponent to strike. 3 visual variants. Runs after patch4.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'touch fight' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

CSS=r"""
#fov{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#fhit{position:absolute;inset:0;pointer-events:none;cursor:crosshair;-webkit-tap-highlight-color:transparent}
#fight.on.nv #fhit{pointer-events:auto}#fight.busy #fhit{pointer-events:none}
#fight.nv .fcol,#fight.nv #fgo{display:none}
#fhint{position:absolute;left:50%;bottom:calc(6.5vh + 26px);transform:translateX(-50%);font:500 11.5px Inter,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#d9d3c8;text-shadow:0 1px 8px #000;white-space:nowrap;transition:opacity .3s;pointer-events:none}
#fight:not(.nv) #fhint,#fight.busy #fhint{opacity:0}
#fhint.err{color:#ff8a77;animation:hs .45s}@keyframes hs{20%,60%{transform:translateX(calc(-50% - 6px))}40%,80%{transform:translateX(calc(-50% + 6px))}}
#ftm{position:absolute;left:50%;bottom:calc(6.5vh + 14px);transform:translateX(-50%);width:min(220px,40vw);height:1px;background:rgba(255,255,255,.12);pointer-events:none}
#fight:not(.nv) #ftm,#fight.busy #ftm{opacity:0}
#ftm i{display:block;height:100%;background:#e0503f;transform-origin:left;animation:tmx 12s linear forwards}@keyframes tmx{from{transform:scaleX(1)}to{transform:scaleX(0)}}
#fvar{position:absolute;right:14px;bottom:calc(6.5vh + 12px);display:flex;gap:4px;pointer-events:auto}
.fv{font:500 11px Inter,sans-serif;letter-spacing:.06em;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:6px 11px;color:#bdb6aa;min-height:30px}
.fv.on{color:#f1d39a;border-color:rgba(241,211,154,.7)}
@media(max-width:820px){#fvar{left:50%;right:auto;transform:translateX(-50%);bottom:calc(6.5vh + 46px)}#fhint{bottom:calc(6.5vh + 86px);font-size:10.5px}}
"""
R('</style>',CSS+'</style>')
R('<div class="fcol" id="fG"></div><div class="fcol" id="fS"></div>',
  '<canvas id="fov"></canvas><div id="fhit"></div><div class="fcol" id="fG"></div><div class="fcol" id="fS"></div><div id="fhint"></div><div id="ftm"><i></i></div><div id="fvar"><button class="fv" data-v="1">Тишина</button><button class="fv" data-v="2">Свет</button><button class="fv" data-v="3">Прицел</button><button class="fv" data-v="0">Старый</button></div>')

JS=r"""/* ---------- touch fight: tap yourself = guard, tap the opponent = strike ---------- */
let FUI=1,FH=null,FFX=[];
const ZLO=[.83,.64,.53,.42,0],ZHI=[1.0,.83,.64,.53,.42];
function zAt(e,cx,cy){const r=$('#st').getBoundingClientRect(),x=(cx-r.left-OX)/V,y=(cy-r.top-OY)/V,h=hS(e.y)*e.hf,u=(e.y-y)/h;
 if(u<-.02||u>1.04||Math.abs(x-e.x)>h*.2)return null;const z=u>.83?0:u>.64?1:u>.53?2:u>.42?3:4;return{z,f:cl((u-ZLO[z])/(ZHI[z]-ZLO[z]),0,1)}}
const gFrom=h=>h.z===0?0:h.z===4?3:h.f>.5?h.z-1:h.z;
function fHint(t,err){const el=$('#fhint');el.textContent=t;el.classList.remove('err');if(err){void el.offsetWidth;el.classList.add('err')}}
function fState(){const d=duel;if(!d||d.busy)return;fHint(d.g==null?'Нажми на себя — поставь защиту':'Нажми на соперника — удар')}
function fHitTest(ev){const d=duel;if(!d)return null;let h=zAt(d.opp,ev.clientX,ev.clientY);if(h)return{who:'op',z:h.z};h=zAt(me,ev.clientX,ev.clientY);if(h)return{who:'me',z:h.z,g:gFrom(h)};return null}
let FP=null,ZTB=1.9;
const hap=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
function guardSnd(){const a=AC;if(!a||a.state!=='running')return;const t=a.currentTime;nz(a,t,.09,'bandpass',900,1.2,.22,2400);tone(a,t+.05,.07,'triangle',210,120,.18)}
function loadSnd(){const a=AC;if(!a||a.state!=='running')return;nz(a,a.currentTime,.16,'bandpass',500,1.6,.12,1300)}
$('#fhit').addEventListener('pointermove',ev=>{FH=fHitTest(ev);$('#fhit').style.cursor=FH?'pointer':'crosshair';
 if(FP){if(FH&&FH.who==='op'){if(FH.z!==FP.z){FP.z=FH.z;me.anim={m:'load',z:FH.z,t:.2,dur:.5}}FP.off=false}else FP.off=true}});
$('#fhit').addEventListener('pointerleave',()=>{if(!FP)FH=null});
$('#fhit').addEventListener('pointerdown',ev=>{const d=duel;if(!d||d.busy||!FUI)return;ac();const h=fHitTest(ev);FFX.push({k:'press',t:0,x:ev.clientX,y:ev.clientY});if(!h)return;
 if(h.who==='me'){const same=d.g===h.g;d.g=h.g;me.anim={m:'block',z:d.g,t:0,dur:.18};guardSnd();hap(12);shake(1.5);if(!same)FFX.push({k:'g',t:0,g:d.g});fState();return}
 if(d.g==null){fHint('Сначала защита — нажми на себя',true);FFX.push({k:'need',t:0});hap([20,40,20]);snd('block');return}
 FP={z:h.z,id:ev.pointerId,off:false};me.anim={m:'load',z:h.z,t:0,dur:.5};loadSnd();hap(8);ZT=ZTB*1.035;try{$('#fhit').setPointerCapture(ev.pointerId)}catch(e){}});
function fRelease(ev,cancel){const d=duel;if(!FP||!d)return;const f=FP;FP=null;ZT=ZTB;try{$('#fhit').releasePointerCapture(f.id)}catch(e){}
 if(cancel||f.off||d.busy){me.anim={m:'block',z:d.g,t:0,dur:.2};fHint('Удар отменён');setTimeout(fState,900);return}
 d.s=f.z;FFX.push({k:'s',t:0,z:f.z,x:ev.clientX,y:ev.clientY});FH=null;exchange()}
$('#fhit').addEventListener('pointerup',ev=>fRelease(ev,false));$('#fhit').addEventListener('pointercancel',ev=>fRelease(ev,true));
document.querySelectorAll('.fv').forEach(b=>b.onclick=()=>{FUI=+b.dataset.v;if(duel)renderFight()});
function zRect(e,z){const h=hS(e.y)*e.hf,cy=e.y-h*(ZLO[z]+ZHI[z])/2;return{x:e.x*V+OX,y:cy*V+OY,h:h*(ZHI[z]-ZLO[z])*V,w:h*.13*V,H:h*V}}
function gRect(e,g){const h=hS(e.y)*e.hf,top=e.y-h*ZHI[g],bot=e.y-h*ZLO[g+1];return{x:e.x*V+OX,y:(top+bot)/2*V+OY,h:(bot-top)*V,w:h*.13*V,H:h*V}}
const fcv=$('#fov'),fcx=fcv.getContext('2d');let fTm=0,fLast=0;
function fLabel(t,x,y,col,al,sm){fcx.save();fcx.globalAlpha=al;fcx.font=`500 ${sm?10:11}px Inter,sans-serif`;fcx.letterSpacing=sm?'.12em':'.22em';fcx.fillStyle=col;fcx.shadowColor='rgba(0,0,0,.9)';fcx.shadowBlur=6;fcx.fillText(t,x,y);fcx.restore()}
function fdraw(ts){requestAnimationFrame(fdraw);const on=duel&&$('#fight').classList.contains('on')&&FUI;const dt=Math.min(.05,(ts-fLast)/1000||0);fLast=ts;fTm+=dt;
 const W=fcv.clientWidth,H=fcv.clientHeight,dp=Math.min(2,devicePixelRatio||1);if(fcv.width!==Math.round(W*dp)){fcv.width=Math.round(W*dp);fcv.height=Math.round(H*dp)}
 fcx.setTransform(dp,0,0,dp,0,0);fcx.clearRect(0,0,W,H);if(!on){FFX.length=0;return}
 const d=duel,o=d.opp,busy=d.busy,dir=me.x<o.x?1:-1;FFX.forEach(f=>f.t+=dt);FFX=FFX.filter(f=>f.t<1);
 const hov=busy?null:FH,gd=d.g,ai=o.data.ai,gp=guardOf(ai);
 FFX.forEach(f=>{if(f.k==='press'){const r=6+20*ease(Math.min(1,f.t/.35));fcx.strokeStyle=`rgba(255,255,255,${.45*(1-Math.min(1,f.t/.35))})`;fcx.lineWidth=1;fcx.beginPath();fcx.arc(f.x,f.y,r,0,7);fcx.stroke()}});
 if(FP&&!FP.off){const r=zRect(o,FP.z),pl=.5+.5*Math.sin(fTm*14);fcx.strokeStyle=`rgba(255,122,102,${.35+.3*pl})`;fcx.lineWidth=1;fcx.beginPath();fcx.arc(r.x,r.y,Math.max(8,r.w*.9)*(1-.12*pl),0,7);fcx.stroke()}
 if(FUI===1){ // Тишина: hairlines and type, nothing else
  if(gd!=null){const r=gRect(me,gd),x=r.x+dir*r.w*1.6;fcx.strokeStyle='rgba(159,230,218,.85)';fcx.lineWidth=1;fcx.beginPath();fcx.moveTo(x-dir*5,r.y-r.h/2);fcx.lineTo(x,r.y-r.h/2);fcx.lineTo(x,r.y+r.h/2);fcx.lineTo(x-dir*5,r.y+r.h/2);fcx.stroke()}
  if(hov&&hov.who==='me'&&hov.g!==gd){const r=gRect(me,hov.g),x=r.x+dir*r.w*1.6;fcx.strokeStyle='rgba(159,230,218,.4)';fcx.setLineDash([2,3]);fcx.beginPath();fcx.moveTo(x,r.y-r.h/2);fcx.lineTo(x,r.y+r.h/2);fcx.stroke();fcx.setLineDash([]);
   fLabel(`${ZN[PAIRS[hov.g][0]]} · ${ZN[PAIRS[hov.g][1]]}`.toUpperCase(),dir>0?x+8:x-130,r.y+4,'#9fe6da',.8)}
  if(hov&&hov.who==='op'){const r=zRect(o,hov.z),a=gd==null?.35:.9,L=r.w*2.4;fcx.strokeStyle=`rgba(243,230,207,${a})`;fcx.lineWidth=1;fcx.beginPath();fcx.moveTo(r.x-L,r.y);fcx.lineTo(r.x+L,r.y);fcx.stroke();
   fcx.fillStyle=`rgba(243,230,207,${a})`;fcx.beginPath();fcx.moveTo(r.x,r.y-3);fcx.lineTo(r.x+3,r.y);fcx.lineTo(r.x,r.y+3);fcx.lineTo(r.x-3,r.y);fcx.fill();
   fLabel(ZN[hov.z].toUpperCase(),r.x+L+8,r.y+4,'#f3e6cf',a);if(gd==null)fLabel('сначала защита',r.x+L+8,r.y+18,'#ff8a77',.8,1)}
  FFX.forEach(f=>{if(f.k==='s'){const r=zRect(o,f.z),L=r.w*2.4*(1-f.t);fcx.strokeStyle=`rgba(255,138,119,${1-f.t})`;fcx.beginPath();fcx.moveTo(r.x-L,r.y);fcx.lineTo(r.x+L,r.y);fcx.stroke()}})}
 else if(FUI===2){ // Свет: soft volumetric light on the body
  fcx.globalCompositeOperation='lighter';
  const glow=(x,y,rx,ry,c,a)=>{fcx.save();fcx.translate(x,y);fcx.scale(1,ry/rx);const g=fcx.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,`rgba(${c},${a})`);g.addColorStop(.45,`rgba(${c},${a*.4})`);g.addColorStop(1,`rgba(${c},0)`);fcx.fillStyle=g;fcx.beginPath();fcx.arc(0,0,rx,0,7);fcx.fill();fcx.restore()};
  if(gd!=null){const r=gRect(me,gd),p=.75+.25*Math.sin(fTm*2.4);glow(r.x+dir*r.w*.9,r.y,r.w*2.2,r.h*.62,'120,200,255',.32*p)}
  if(hov&&hov.who==='me'&&hov.g!==gd){const r=gRect(me,hov.g);glow(r.x+dir*r.w*.9,r.y,r.w*2.1,r.h*.6,'120,200,255',.16)}
  if(hov&&hov.who==='op'){const r=zRect(o,hov.z),a=gd==null?.12:.34;glow(r.x,r.y,r.w*2.3,Math.max(r.h*.75,r.w*1.1),'255,165,105',a);glow(r.x,r.y,r.w*.9,Math.max(r.h*.35,r.w*.5),'255,215,170',a*.8)}
  FFX.forEach(f=>{if(f.k==='s'){const r=zRect(o,f.z);glow(r.x,r.y,r.w*(2+4*f.t),r.w*(2+4*f.t),'255,190,140',.55*(1-f.t))}if(f.k==='g'){const r=gRect(me,f.g);glow(r.x+dir*r.w,r.y,r.w*(2+2*f.t),r.h*(.6+.4*f.t),'150,215,255',.4*(1-f.t))}
   if(f.k==='need'){const r=gRect(me,1);glow(r.x,r.y,r.w*3,r.H*.5,'255,90,70',.3*(1-f.t))}});
  fcx.globalCompositeOperation='source-over';
  if(hov&&hov.who==='op'&&gd==null){const r=zRect(o,hov.z);fLabel('сначала защита',r.x+r.w*2,r.y+4,'#ff8a77',.8,1)}}
 else if(FUI===3){ // Прицел: corner brackets + dossier read
  const br=(x,y,w,h,c,a,k)=>{const L=Math.min(12,w*.5,h*.5);fcx.strokeStyle=c;fcx.globalAlpha=a;fcx.lineWidth=1.5;fcx.beginPath();
   [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([sx,sy])=>{const X=x+sx*w/2,Y=y+sy*h/2;fcx.moveTo(X-sx*L,Y);fcx.lineTo(X,Y);fcx.lineTo(X,Y-sy*L)});fcx.stroke();fcx.globalAlpha=1};
  if(gd!=null){const r=gRect(me,gd);br(r.x+dir*r.w*.3,r.y,r.w*3,r.h,'#9fe6da',.9);fLabel('ЗАЩИТА',r.x-r.w*1.2,r.y-r.h/2-8,'#9fe6da',.85,1)}
  if(hov&&hov.who==='me'&&hov.g!==gd){const r=gRect(me,hov.g);br(r.x+dir*r.w*.3,r.y,r.w*3,r.h,'#9fe6da',.4);fLabel(`${ZN[PAIRS[hov.g][0]]} + ${ZN[PAIRS[hov.g][1]]}`.toUpperCase(),r.x-r.w*1.4,r.y+r.h/2+16,'#9fe6da',.75,1)}
  if(hov&&hov.who==='op'){const r=zRect(o,hov.z),k=1+.06*Math.sin(fTm*6),a=gd==null?.4:1,h2=Math.max(r.h,r.w*1.2);br(r.x,r.y,r.w*3.2*k,h2*k,'#ff7a66',a);
   const tx=r.x+r.w*2.2;fLabel(ZN[hov.z].toUpperCase(),tx,r.y-2,'#ffb3a6',a);fLabel(gd==null?'сначала защита':`по досье закрывает ${Math.round(gp[hov.z]*200)}%`,tx,r.y+13,gd==null?'#ff8a77':'#cfc6b8',.85,1)}
  FFX.forEach(f=>{if(f.k==='s'){const r=zRect(o,f.z),k=1-f.t*.6;br(r.x,r.y,r.w*3.2*k,Math.max(r.h,r.w*1.2)*k,'#ff7a66',1-f.t)}if(f.k==='need'){const r=gRect(me,1);br(r.x,r.y,r.w*4,r.H*.9,'#ff7a66',.8*(1-f.t))}})}}
requestAnimationFrame(fdraw);

/* ---------- duel ---------- */"""
R('/* ---------- duel ---------- */',JS)
# renderFight: mode class, hint, timer bar
R("const go=$('#fgo');go.disabled=d.s==null||d.g==null||d.busy;$('#fight').classList.toggle('busy',!!d.busy);",
  "const go=$('#fgo');go.disabled=d.s==null||d.g==null||d.busy;$('#fight').classList.toggle('busy',!!d.busy);$('#fight').classList.toggle('nv',FUI>0);document.querySelectorAll('.fv').forEach(b=>b.classList.toggle('on',+b.dataset.v===FUI));fState();")
R("ZT=CW<820?1.45:1.9;$('#st').classList.add('fighting');","ZT=CW<820?1.45:1.9;ZTB=ZT;$('#st').classList.add('fighting');")
R("def.anim={m:'block',z:gp,t:0,dur:.6};await sleep(120);","def.anim={m:'block',z:gp,t:0,dur:.6};await sleep(att===me?25:120);")
R("fx(def,'−'+dmg,'');setTimeout(()=>snd('crowd'),120)}","fx(def,'−'+dmg,'');if(att===me)hap(28);setTimeout(()=>snd('crowd'),120)}")
R("fx(def,'блок','bl')}","fx(def,'блок','bl');if(att===me)hap([10,30,10])}")
R("tmr=setTimeout(()=>{","{const ti=$('#ftm i');if(ti){ti.style.animation='none';void ti.offsetWidth;ti.style.animation=''}}tmr=setTimeout(()=>{")
R("'WASD или стрелки — идти, Shift — бег. Клик по человеку — его досье.'","'Нажми на землю — идти. Нажми на человека — его досье.'")
R('#fov{position:absolute','#help{display:none!important}\n#fov{position:absolute')
open(P,'w').write(s);print('patched',len(s))
