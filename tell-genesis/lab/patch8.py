# patch8: «Прожектор» — dossier on the plaza (city dims around the person), same language in the fight,
# strike reticle «Фокус» (AF box, the rest of the frame softens), win streak levels Замечен → Разыскивается → Вне закона. Runs after patch7.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'function openSpot' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
R("family=Inter:wght@400;500;600","family=Inter:wght@100;200;300;400;500;600&family=IBM+Plex+Mono:wght@500")
CSS=r"""<style>
:root{--ink:#f2ece2;--mono:'IBM Plex Mono',ui-monospace,Menlo,monospace}
/* Прожектор */
#spot{position:fixed;inset:0;z-index:8;pointer-events:none;opacity:0;transition:opacity .45s ease;--x:50%;--y:50%;--rx:110px;--ry:200px}
#spot.on{opacity:1}
#spot .sd{position:absolute;inset:0;backdrop-filter:blur(3.5px) brightness(.42) saturate(.55);-webkit-backdrop-filter:blur(3.5px) brightness(.42) saturate(.55);
 mask-image:radial-gradient(ellipse var(--rx) var(--ry) at var(--x) var(--y),transparent 55%,#000 100%);-webkit-mask-image:radial-gradient(ellipse var(--rx) var(--ry) at var(--x) var(--y),transparent 55%,#000 100%)}
.lite #spot .sd{backdrop-filter:brightness(.42) saturate(.55);-webkit-backdrop-filter:brightness(.42) saturate(.55)}
#spot .sl{position:absolute;width:340px;color:var(--ink);text-shadow:0 1px 12px rgba(0,0,0,.6)}
#spot .sl.rt{text-align:right}#spot .sl.rt .nums,#spot .sl.rt .rib{justify-content:flex-end}
#spot .nm{font:100 64px/1 Inter,sans-serif;letter-spacing:-.02em}
#spot .k{font:400 10px Inter,sans-serif;letter-spacing:.3em;color:rgba(242,236,226,.5);text-transform:uppercase;margin:14px 0 0}
.bdg{display:inline-block;font:500 9.5px Inter,sans-serif;letter-spacing:.32em;text-transform:uppercase;margin-top:10px}
.bdg:before{content:"";display:inline-block;width:5px;height:5px;transform:rotate(45deg);background:currentColor;margin:0 9px 1px 0;box-shadow:0 0 8px currentColor}
.bdg.l1{color:#e9d7a8}.bdg.l2{color:#f1a85e}.bdg.l3{color:#ff6f5c}
#spot .nums{display:flex;gap:34px;margin:24px 0 22px}#spot .nums div{font:400 9.5px Inter,sans-serif;letter-spacing:.3em;color:rgba(242,236,226,.5)}
#spot .nums b{display:block;font:100 34px/1 Inter,sans-serif;color:var(--ink);letter-spacing:0;margin-bottom:8px;font-variant-numeric:tabular-nums}
#spot .rib{display:flex;gap:5px;align-items:flex-end;height:22px}
#spot .rib i{display:block;width:1px;background:var(--ink);box-shadow:0 0 6px rgba(255,235,210,.45)}
#spot .rc{font:400 9px Inter,sans-serif;letter-spacing:.28em;color:rgba(242,236,226,.42);margin:9px 0 20px;text-transform:uppercase}
#spot .ln{font:300 13.5px/1.6 Inter,sans-serif;color:rgba(242,236,226,.86)}
#spot .sb{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 34px);transform:translateX(-50%);display:flex;pointer-events:auto}
#spot .sb button{width:min(200px,31vw);background:none;border:0;border-top:1px solid rgba(242,236,226,.16);padding:16px 0;font:500 10px Inter,sans-serif;letter-spacing:.42em;color:rgba(242,236,226,.55);cursor:pointer;transition:color .2s,border-color .2s}
#spot .sb button:hover{color:var(--ink)}#spot .sb button.go{color:#f1d39a;border-top-color:#f1d39a}#spot .sb button:disabled{color:rgba(242,236,226,.25);border-top-color:rgba(242,236,226,.08);cursor:default}
body.spoton .hud{opacity:0!important;pointer-events:none!important}
@media (max-width:760px){#spot .sl,#spot .sl.rt{left:24px!important;right:24px;top:calc(env(safe-area-inset-top) + 40px)!important;width:auto;text-align:left}#spot .nm{font-size:46px}#spot .nums{gap:24px;margin:18px 0}#spot .sl.rt .nums,#spot .sl.rt .rib{justify-content:flex-start}}
/* бой — тот же язык */
#fvar{display:none!important}
#fsp,#ffoc{position:absolute;inset:0;pointer-events:none;--x:50%;--y:50%;--rx:300px;--ry:260px}
#fsp{backdrop-filter:brightness(.6) saturate(.7);-webkit-backdrop-filter:brightness(.6) saturate(.7);
 mask-image:radial-gradient(ellipse var(--rx) var(--ry) at var(--x) var(--y),transparent 58%,#000 100%);-webkit-mask-image:radial-gradient(ellipse var(--rx) var(--ry) at var(--x) var(--y),transparent 58%,#000 100%)}
#ffoc{opacity:0;transition:opacity .22s;backdrop-filter:blur(2.2px) brightness(.66);-webkit-backdrop-filter:blur(2.2px) brightness(.66);
 mask-image:radial-gradient(circle at var(--x) var(--y),transparent 0,transparent 110px,#000 290px);-webkit-mask-image:radial-gradient(circle at var(--x) var(--y),transparent 0,transparent 110px,#000 290px)}
#ffoc.on{opacity:1}.lite #ffoc{backdrop-filter:brightness(.62);-webkit-backdrop-filter:brightness(.62)}
#fhp{top:calc(6.5vh + 20px);width:min(820px,calc(100% - 40px));gap:30px;align-items:start}
.fs b{font:200 24px/1 Inter,sans-serif;letter-spacing:.005em;margin-bottom:12px;text-shadow:0 1px 12px rgba(0,0,0,.8)}
.fs .bdg{display:block;margin:-4px 0 12px}
.bar{height:2px;background:rgba(242,236,226,.16);border:0;transform:none!important}
.bar i{background:var(--ink);box-shadow:0 0 8px rgba(255,240,220,.45)}.bar u{background:rgba(255,122,102,.6)}
.fs .hpn{font:300 11px Inter,sans-serif;letter-spacing:.14em;color:rgba(242,236,226,.55);margin-top:8px;font-variant-numeric:tabular-nums}
.frd{font:100 40px/1 Inter,sans-serif;text-shadow:0 1px 12px rgba(0,0,0,.7);font-variant-numeric:tabular-nums}
.frd small{display:block;font:500 9px Inter,sans-serif;letter-spacing:.34em;color:rgba(242,236,226,.5);margin:0 0 6px}.frd small+small{display:none}
#fbig b{font:100 clamp(40px,6vw,78px)/1 Inter,sans-serif;letter-spacing:-.015em}
#fbig small{font:500 10.5px Inter,sans-serif;letter-spacing:.32em;text-transform:uppercase;margin-top:12px;color:rgba(242,236,226,.7)}
#fread{display:block!important;top:auto;bottom:calc(6.5vh + 112px);font:300 12px/1.65 Inter,sans-serif;letter-spacing:.02em;color:rgba(242,236,226,.6);text-shadow:0 1px 8px rgba(0,0,0,.9);width:min(560px,calc(100% - 40px))}#fread b{font-weight:500;color:rgba(242,236,226,.85)}
@media (max-width:760px){.fs b{font-size:18px}.frd{font-size:30px}}
</style>
</head>"""
R("</head>",CSS)
R('<div class="panel" id="dos"></div>','<div id="spot"><div class="sd"></div><div class="sl" id="sL"></div><div class="sb"><button class="go" id="sCall">ВЫЗВАТЬ</button><button id="sDos">ДОСЬЕ</button><button id="sX">МИМО</button></div></div>\n <div class="panel" id="dos"></div>')
R('<div id="fight">','<div id="fight"><div id="fsp"></div><div id="ffoc"></div>')
# name tags off while the spotlight is on
R("for(const e of order){if(!started||","for(const e of order){if(SPOT||!started||")
# tapping: a person opens the spotlight (yourself: the full dossier); empty ground closes it
R("const e=hit(x,y);if(e){openDos(e);return}","const e=hit(x,y);if(e){e.isMe?openDos(e):openSpot(e);return}if(SPOT){closeSpot();return}")
JS=r"""
/* ---------- Прожектор: the city dims around the person you look at ---------- */
var SPOT;
function LVL(n){return n>=10?[3,'Вне закона']:n>=6?[2,'Разыскивается']:n>=3?[1,'Замечен']:null}
function bdg(n){const l=LVL(n);return l?`<span class="bdg l${l[0]}">${l[1]} · ${n} подряд</span>`:''}
function seedHist(e){const [W,L]=String(e.rec).split('–').map(Number),ws=e.ws,n=Math.min(23,W+L);let w=W-ws,l=L;const out=[];let r=0;for(const ch of e.id)r=(r*31+ch.charCodeAt(0))%9973;
 const rnd2=()=>{r=(r*7919+17)%9973;return r/9973};for(let i=0;i<n-ws;i++){const pw=w/(w+l||1);if(l>0&&(i===n-ws-1||rnd2()>pw)){out.push(0);l--}else{out.push(1);w--}}for(let i=0;i<ws;i++)out.push(1);return out.slice(-23)}
function recAdd(e,win){const [W,L]=String(e.rec).split('–').map(Number);e.rec=win?`${W+1}–${L}`:`${W}–${L+1}`;e.hist.push(win?1:0);if(e.hist.length>23)e.hist.shift();e.ws=win?e.ws+1:0}
function spotHTML(e){const a=e.data.ai,h=HOUSES[e.house],[W,L]=String(e.rec).split('–'),sum=a.sw.reduce((p,q)=>p+q,0),zi=a.sw.indexOf(Math.max(...a.sw)),pc=Math.round(a.sw[zi]/sum*100);
 const ln=e.data.noFight?e.data.noFight:(npcLines(a)[0]||'');
 return `<div class="nm">${esc(e.name)}</div><div class="k"><span style="color:${h.c}">${h.n}</span> · Круг ${e.circle}</div>${bdg(e.ws)}
 <div class="nums"><div><b>${W}</b>ПОБЕДЫ</div><div><b>${L}</b>ПОРАЖЕНИЯ</div><div><b>${pc}</b>% ${ZA[zi].toUpperCase()==='ГОЛОВУ'?'В ГОЛОВУ':'В '+ZA[zi].toUpperCase()}</div></div>
 <div class="rib">${e.hist.map(w=>`<i style="height:${w?22:8}px;opacity:${w?1:.42}"></i>`).join('')}</div><div class="rc">${e.hist.length} ${e.hist.length===1?'бой':e.hist.length<5?'боя':'боёв'} · высокая — победа</div>
 <div class="ln">${esc(ln)}</div>`}
function openSpot(e){if(duel)return;SPOT=e;$('#dos').classList.remove('on');document.body.classList.add('spoton');$('#sL').innerHTML=spotHTML(e);
 const c=$('#sCall'),nf=!!e.data.noFight;c.disabled=nf;c.textContent=nf?'НЕ ДЕРЁТСЯ':'ВЫЗВАТЬ';c.classList.toggle('go',!nf);
 $('#spot').classList.add('on');if(typeof snd==='function')try{tick()}catch(err){}}
function closeSpot(){SPOT=null;$('#spot').classList.remove('on');document.body.classList.remove('spoton')}
$('#sX').onclick=closeSpot;$('#sDos').onclick=()=>{const e=SPOT;closeSpot();if(e)openDos(e)};
$('#sCall').onclick=()=>{const e=SPOT;if(!e||e.data.noFight)return;closeSpot();if(!canFight()||e.inj)return openDos(e);openTerms(e)};
addEventListener('keydown',ev=>{if(ev.key==='Escape'&&SPOT)closeSpot()});
if(matchMedia('(pointer:coarse)').matches)document.documentElement.classList.add('lite');
(function spotLoop(){requestAnimationFrame(spotLoop);const e=SPOT;if(!e)return;if(duel){closeSpot();return}
 const sp=$('#spot'),h=hS(e.y)*e.hf*V,X=e.x*V+OX,Yt=(e.y-hS(e.y)*e.hf)*V+OY,Yf=e.y*V+OY,rx=Math.max(70,h*.55),ry=h*.66;
 sp.style.setProperty('--x',X+'px');sp.style.setProperty('--y',(Yt+Yf)/2+'px');sp.style.setProperty('--rx',rx+'px');sp.style.setProperty('--ry',ry+'px');
 const L=$('#sL'),right=X+rx+380<innerWidth;L.classList.toggle('rt',!right);L.style.left=(right?X+rx*.95:X-rx*.95-340)+'px';L.style.top=cl(Yt-8,70,innerHeight-430)+'px'})();
"""
R("function openDos(e){",JS+"\nfunction openDos(e){")
R("function start(){E.forEach(e=>{","function start(){E.forEach(e=>{if(!e.isMe&&e.data){e.ws={vesna:3,kaito:11,mei:6,lucia:1,oskar:0,amara:1}[e.id]??0;e.hist=seedHist(e)}});E.forEach(e=>{")
# my streak + opponents' records
R("if(res==='w')ST.w++;else if(res==='l')ST.l++;else ST.d++;meCard();",
  "if(res==='w')ST.w++;else if(res==='l')ST.l++;else ST.d++;ST.hist=ST.hist||[];if(res!=='d'){ST.hist.push(res==='w'?1:0);const pl=LVL(ST.ws||0);ST.ws=res==='w'?(ST.ws||0)+1:0;const nl=LVL(ST.ws);if(nl&&(!pl||nl[0]>pl[0]))setTimeout(()=>toast(`Серия ${ST.ws}: ${nl[1]}`,4200),3200);if(o.hist)recAdd(o,res==='l')}meCard();")
R("$('#meS').textContent=(ST.n?`без Дома · ${ST.w}–${ST.l}`:'без Дома · досье пусто')+` · ${WALLET} жет.`}",
  "$('#meS').textContent=(ST.n?`без Дома · ${ST.w}–${ST.l}`:'без Дома · досье пусто')+(LVL(ST.ws||0)?` · ${LVL(ST.ws)[1]}`:'')+` · ${WALLET} жет.`}")
# fight HUD in the same language
R("""$('#fhp').innerHTML=`<div class="fs"><b>${esc(me.name)}</b><div class="bar"><i style="width:${d.hp[0]*5}%"></i><u style="width:${d.hp[0]*5}%"></u></div></div><div class="frd">Размен ${Math.min(d.round+1,7)}<small>из 7</small></div><div class="fs r"><b>${esc(o.name)}</b><div class="bar"><i style="width:${d.hp[1]*5}%"></i><u style="width:${d.hp[1]*5}%"></u></div></div>`;""",
  """$('#fhp').innerHTML=`<div class="fs"><b>${esc(me.name)}</b>${bdg(ST.ws||0)}<div class="bar"><i style="width:${d.hp[0]*5}%"></i><u style="width:${d.hp[0]*5}%"></u></div><div class="hpn">${d.hp[0]} / 20</div></div><div class="frd"><small>РАЗМЕН</small>${Math.min(d.round+1,7)}<small>из 7</small></div><div class="fs r"><b>${esc(o.name)}</b>${bdg(o.ws||0)}<div class="bar"><i style="width:${d.hp[1]*5}%"></i><u style="width:${d.hp[1]*5}%"></u></div><div class="hpn">${d.hp[1]} / 20</div></div>`;""")
# Фокус: AF box on the target; no pulsing circle in this mode
R("if(FP&&!FP.off){const r=zRect(o,FP.z),pl=","if(FP&&!FP.off&&FUI!==3){const r=zRect(o,FP.z),pl=")
OLD_HOV="""  if(hov&&hov.who==='op'){const r=zRect(o,hov.z),k=1+.06*Math.sin(fTm*6),a=gd==null?.4:1,h2=Math.max(r.h,r.w*1.2);br(r.x,r.y,r.w*3.2*k,h2*k,'#ff7a66',a);
   const tx=r.x+r.w*2.2;fLabel(ZN[hov.z].toUpperCase(),tx,r.y-2,'#ffb3a6',a);fLabel(gd==null?'сначала защита':`по досье закрывает ${Math.round(gp[hov.z]*200)}%`,tx,r.y+13,gd==null?'#ff8a77':'#cfc6b8',.85,1)}"""
NEW_HOV="""  const tz=FP&&!FP.off?FP.z:(hov&&hov.who==='op'?hov.z:null);
  if(tz!=null){const r=zRect(o,tz),fb=cl(r.w*3.3,44,r.H*.3),now=performance.now(),hold=FP&&!FP.off,k=hold?1-.14*Math.min(1,(now-FP.hist[0].t)/320):1+.035*Math.sin(fTm*5),hb=fb/2*k,L=Math.min(12,hb*.45),col=gd==null?'#ff8a77':'#f6e3c4';
   let rd=null;if(hold)for(const q of FP.hist)if(now-q.t>=350)rd=q.z;const fk=rd!=null&&rd!==tz,dm=(fk?4:5)+(d.wound[1][tz]?2:0);
   fcx.strokeStyle='rgba(255,255,255,.07)';fcx.lineWidth=1;fcx.beginPath();fcx.moveTo(0,r.y);fcx.lineTo(W,r.y);fcx.moveTo(r.x,0);fcx.lineTo(r.x,H);fcx.stroke();
   fcx.strokeStyle=col;fcx.lineWidth=1.3;fcx.beginPath();[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([sx,sy])=>{const X=r.x+sx*hb,Y=r.y+sy*hb;fcx.moveTo(X,Y-sy*L);fcx.lineTo(X,Y);fcx.lineTo(X-sx*L,Y)});
   fcx.moveTo(r.x-5,r.y);fcx.lineTo(r.x+5,r.y);fcx.moveTo(r.x,r.y-5);fcx.lineTo(r.x,r.y+5);fcx.stroke();
   const mono=(t,x,y,c,al)=>{fcx.save();fcx.globalAlpha=al;fcx.font="500 10.5px "+getComputedStyle(document.documentElement).getPropertyValue('--mono');fcx.letterSpacing='.08em';fcx.fillStyle=c;fcx.shadowColor='rgba(0,0,0,.9)';fcx.shadowBlur=6;fcx.fillText(t,x,y);fcx.restore()};
   mono(hold?(fk?'AF · ФИНТ':'AF · ЗАМАХ'):'AF',r.x-hb,r.y-hb-9,col,.55);
   mono(gd==null?'СНАЧАЛА ЗАЩИТА':`${ZN[tz].toUpperCase()}  ·  ${Math.round(gp[tz]*200)}%  ·  −${dm}`,r.x-hb,r.y+hb+18,col,1)}
  const ff=$('#ffoc');if(tz!=null){const r=zRect(o,tz);ff.style.setProperty('--x',r.x+'px');ff.style.setProperty('--y',r.y+'px')}ff.classList.toggle('on',tz!=null&&!busy);"""
R(OLD_HOV,NEW_HOV)
R("FFX.forEach(f=>{if(f.k==='s'){const r=zRect(o,f.z),k=1-f.t*.6;br(r.x,r.y,r.w*3.2*k,Math.max(r.h,r.w*1.2)*k,'#ff7a66',1-f.t)}",
  "FFX.forEach(f=>{if(f.k==='s'){const r=zRect(o,f.z),hb=cl(r.w*3.3,44,r.H*.3)/2*(.86-.5*f.t);fcx.save();fcx.globalAlpha=1-f.t;fcx.strokeStyle='#ff7a66';fcx.lineWidth=1.6;fcx.beginPath();[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([sx,sy])=>{const X=r.x+sx*hb,Y=r.y+sy*hb,L=Math.min(12,hb*.45);fcx.moveTo(X,Y-sy*L);fcx.lineTo(X,Y);fcx.lineTo(X-sx*L,Y)});fcx.stroke();fcx.restore()}")
# 'видит соперник' only while you are actually feinting
R("if(rd!=null){const r=zRect(o,rd),hh=","if(rd!=null&&rd!==FP.z){const r=zRect(o,rd),hh=")
# spotlight on both fighters, every frame
R(" const hov=busy?null:FH,gd=d.g,ai=o.data.ai,gp=guardOf(ai);",
  " const hov=busy?null:FH,gd=d.g,ai=o.data.ai,gp=guardOf(ai);{const fs=$('#fsp'),hh=hS(o.y)*o.hf*V,x1=me.x*V+OX,x2=o.x*V+OX,yc=((me.y+o.y)/2)*V+OY-hh*.5;fs.style.setProperty('--x',(x1+x2)/2+'px');fs.style.setProperty('--y',yc+'px');fs.style.setProperty('--rx',Math.abs(x2-x1)/2+hh*.55+'px');fs.style.setProperty('--ry',hh*.85+'px')}")
open(P,'w').write(s);print('patched',len(s))
