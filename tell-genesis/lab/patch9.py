# patch9 «Ночь, которая помнит»: lightning shows the fights the plaza remembers (pale statues, no shadow);
# rain freezes on impact (KO = a full second of bullet-time); breath vapour; moths at the lamps; visible bolts; wet steps for everyone.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'function remember(' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
JS=r"""/* ---------- Ночь, которая помнит ---------- */
const pale=h=>{if(typeof h!=='string'||h[0]!=='#'||h.length!==7)return h;const n=parseInt(h.slice(1),16),l=((n>>16)*.3+(n>>8&255)*.55+(n&255)*.15)/255,v=.46+l*.4;
 return '#'+[v*.92,v*.97,v*1.07].map(c=>Math.round(cl(c,0,1)*255).toString(16).padStart(2,'0')).join('')};
function ghostLook(L){const o={};for(const k in L)o[k]=pale(L[k]);o.umb=null;return o}
const GH=[],MEM=[],GLT={amb:[.72,.76,.88],rl:.22,rr:.22,cL:[190,205,255],cR:[190,205,255],top:.22,cT:[225,232,255]};let LT=-99,BOLT=null,LASTZ=0;
function remember(L,Rr,leftHits,z,x,y,cap){if(!G3)return;
 if(MEM.length>=3){const old=MEM.shift();old.g.forEach(g=>{G3.remove(g);GH.splice(GH.indexOf(g),1)})}
 const mkG=(src,dx,yaw,fp,mir)=>{const g={x:x+dx,y,yaw,hf:src.hf||1,gph:0,spd:0,amp:0,p:0,dir:dx<0?1:-1,view:'side',mir,look:ghostLook(src.look),fp,umb:false,ghost:1};
  g.c=G3.add(g);g.c.root.rotation.y=yaw;g.c.root.visible=false;if(g.c.shadow)g.c.shadow.visible=false;if(g.c.umb)g.c.umb.visible=false;GH.push(g);return g};
 const st={m:'strike',z,k:.42},hi={m:'hit',z,k:.3};
 MEM.push({g:[mkG(L,-75,Math.PI/2,leftHits?st:hi,false),mkG(Rr,75,-Math.PI/2,leftHits?hi:st,true)],x,y,cap})}
function seedMem(){const f=id=>E.find(e=>e.id===id);if(!f('kaito')||!f('vesna')||!f('oskar'))return;
 remember(f('kaito'),f('vesna'),true,0,1030,722,['KAITO — ВЕСНА','3 ДНЯ НАЗАД · В ГОЛОВУ']);
 remember(f('vesna'),f('oskar'),true,1,470,745,['ВЕСНА — OSKAR','ВЧЕРА · ЦВЕТА ДОМА ДО УТРА'])}
function ghostsVis(){const on=FL>.12;for(const g of GH){const near=E.some(e=>Math.abs(e.x-g.x)<42&&Math.abs(e.y-g.y)<26);g.c.root.visible=on&&!near;g.L=GLT}}
function memCaps(ts){const a0=ts-LT;if(a0<0||a0>5)return;const a=(a0<.5?a0/.5:Math.max(0,1-(a0-.5)/4.5))*.8;if(a<=0)return;
 ctx.save();ctx.textAlign='center';ctx.font="500 10px 'IBM Plex Mono',ui-monospace,monospace";ctx.letterSpacing='.18em';ctx.shadowColor='rgba(0,0,0,.9)';ctx.shadowBlur=8;
 for(const m of MEM){if(m.g.some(g=>E.some(e=>Math.abs(e.x-g.x)<42&&Math.abs(e.y-g.y)<26)))continue;const h=hS(m.y),X=m.x*V+OX,Y=(m.y-h*1.22)*V+OY;
  ctx.globalAlpha=a;ctx.fillStyle='#dfe6f2';ctx.fillText(m.cap[0],X,Y);ctx.globalAlpha=a*.6;ctx.fillText(m.cap[1],X,Y+15);
  ctx.globalAlpha=a*.35;ctx.fillRect(X-.5,Y+22,1,h*.12*V)}
 ctx.restore()}
function mkBolt(){const pts=[];let x=rnd(900,1300),y=-30;const end=rnd(120,200);pts.push([x,y]);while(y<end){y+=rnd(14,30);x+=rnd(-22,22);pts.push([x,y])}
 const br=[];for(let k=0;k<3;k++){const i=1+Math.floor(Math.random()*(pts.length-3));let [bx,by]=pts[i];const b=[[bx,by]],dx=rnd(-1,1)>0?1:-1;for(let j=0;j<4+Math.random()*4;j++){bx+=dx*rnd(6,22);by+=rnd(8,20);b.push([bx,by])}br.push(b)}
 return{pts,br}}
function drawBolt(){if(!BOLT||FL<.05)return;const a=Math.min(1,FL*1.15),line=(p,w,c)=>{ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()};
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineJoin='round';ctx.globalAlpha=a*.25;line(BOLT.pts,9,'#9fb6ff');BOLT.br.forEach(b=>line(b,5,'#9fb6ff'));
 ctx.globalAlpha=a*.9;line(BOLT.pts,1.6,'#f4f7ff');ctx.globalAlpha=a*.55;BOLT.br.forEach(b=>line(b,.9,'#e8eeff'));ctx.restore()}
const MOTH=[];
function moths(t,dt){if(!MOTH.length)LAMPS.forEach(([x,y,s],i)=>{if(s<.36)return;for(let k=0;k<Math.round(3+s*4);k++)MOTH.push({i,a:rnd(0,TAU),w:rnd(1.8,3.4)*(Math.random()<.5?-1:1),r:rnd(10,30)*s,b:rnd(0,TAU),d:0,px:null,py:null})});
 ctx.globalCompositeOperation='lighter';for(const m of MOTH){const [lx,ly,s]=LAMPS[m.i];m.a+=m.w*dt;if(Math.random()<dt*.3)m.d=1;m.d*=Math.pow(.06,dt);
  const r=m.r*(1-.72*m.d),x=lx+Math.cos(m.a)*r+Math.sin(t*9+m.b)*1.5,y=ly+Math.sin(m.a*1.31+m.b)*r*.62+Math.sin(t*6.3+m.b)*2,f=.5+.5*Math.sin(t*41+m.b*7),z=(.9+f*.7)*Math.max(.7,s);
  const zz=z*2.1;ctx.globalAlpha=.16;ctx.fillStyle='#ffcf96';ctx.beginPath();ctx.arc(x,y,zz*2.4,0,TAU);ctx.fill();if(m.px!=null){ctx.globalAlpha=.22;ctx.strokeStyle='#ffe2b8';ctx.lineWidth=zz*.5;ctx.beginPath();ctx.moveTo(m.px,m.py);ctx.lineTo(x,y);ctx.stroke()}m.px=x;m.py=y;ctx.globalAlpha=.55+.45*f;ctx.fillStyle='#fff4e2';ctx.beginPath();ctx.ellipse(x,y,zz*(.35+.65*f),zz*.45,0,0,TAU);ctx.fill()}
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
const PUFF=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(225,232,245,.9)');g.addColorStop(.5,'rgba(215,224,240,.35)');g.addColorStop(1,'rgba(210,220,240,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return c})();
const BR=[];
function breath(dt){for(const e of E){if(e.brT==null)e.brT=rnd(0,4);e.brT-=dt;if(e.brT<=0){const fight=duel&&(e===me||e===duel.opp);e.brT=fight?rnd(1.2,1.7):rnd(3.2,4.8);
  const h=hS(e.y)*e.hf,sx=Math.sin(e.yaw||0),away=Math.cos(e.yaw||0)<-.35;for(let k=0;k<(fight?6:4);k++)BR.push({x:e.x+sx*h*.085,y:e.y-h*.875,vx:sx*h*rnd(.08,.16)+rnd(-2,2),vy:-h*rnd(.02,.06),h,t:-k*.05,l:rnd(1.3,1.9)*(fight?1.15:1),k:away?.3:1})}}
 for(let i=BR.length-1;i>=0;i--){const p=BR[i];p.t+=dt;if(p.t>p.l){BR.splice(i,1);continue}if(p.t<0)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.35,dt);
  const u=p.t/p.l,r=p.h*(.03+u*.09),L=lum(lm(p.x,p.y));ctx.globalAlpha=Math.min(.34,.26*Math.pow(Math.sin(Math.PI*Math.min(1,u*1.6+.02)*.5+Math.PI*.5*Math.max(0,u*1.6-1)/1.6),1)*Math.pow(1-u,1.2)*(.55+L*2.4))*p.k;ctx.drawImage(PUFF,p.x-r,p.y-r,r*2,r*2)}ctx.globalAlpha=1}
function koCheck(def,dmg){if(!duel)return false;const hp=def===me?duel.hp[0]:duel.hp[1];if(hp-dmg>0)return false;
 setTimeout(()=>{nextL=0},1150);return true}
"""
R("function glows(t,dt){",JS+"function glows(t,dt){")
# moths + bolt drawn with the lamp glows (image space)
R("ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}\nfunction frame(","ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';moths(t,dt);drawBolt()}\nfunction frame(")
R("function lightning(t){LP=[[t,1],[t+.09,.35],[t+.2,.9],[t+.5,.25]];","function lightning(t){LP=[[t,1],[t+.09,.35],[t+.2,.9],[t+.5,.25]];LT=t;BOLT=mkBolt();")
# ghosts ride along in the 3D pass, visible only inside the flash
R("if(G3){ctx.clearRect(0,0,cv.width,cv.height);for(const e of E)e.L=light(e);G3.render(E,[OX,OY,V,CW,CH],dt,ts,FL,Q>0)}",
  "if(G3){ctx.clearRect(0,0,cv.width,cv.height);for(const e of E)e.L=light(e);ghostsVis();G3.render(FL>.12&&GH.length?E.concat(GH):E,[OX,OY,V,CW,CH],dt,ts,FL,Q>0)}")
R("G3=g;E.forEach(e=>G3.add(e));","G3=g;E.forEach(e=>G3.add(e));seedMem();")
R("const fightOn=$('#fight').classList.contains('on');","memCaps(ts);const fightOn=$('#fight').classList.contains('on');")
# rain obeys the time scale: impacts freeze it into beads
R("const rip=[],leaves=[];","const rip=[],leaves=[];let RT=1;")
R("function atmosphere(dt,t){","function atmosphere(dt,t){RT=TS<1?Math.max(.015,RT-dt*40):Math.min(1,RT+dt*2.4);")
R("d.y+=d.v*dt;d.x-=d.v*dt*.08;","d.y+=d.v*dt*RT;d.x-=d.v*dt*.08*RT;")
R("ctx.lineTo(d.x+d.len*.08,d.y-d.len)}ctx.stroke()});","ctx.lineTo(d.x+d.len*.08*(.06+.94*RT),d.y-d.len*(.06+.94*RT))}ctx.stroke()});breath(dt);")
R("const r=rip[i];r.t+=dt;","const r=rip[i];r.t+=dt*(.2+.8*RT);")
# a knockout holds time for a second, then the sky answers
R("hitstop(big2?150:110)","hitstop(koCheck(def,dmg)?1050:big2?150:110);LASTZ=z;def.brT=.06;att.brT=.25")
R("const loser=res==='w'?o:res==='l'?me:null,winner=loser===o?me:loser===me?o:null;",
  "const loser=res==='w'?o:res==='l'?me:null,winner=loser===o?me:loser===me?o:null;if(winner)setTimeout(()=>remember(me,o,winner===me,LASTZ,662,778,[`${winner.name.toUpperCase()} — ${loser.name.toUpperCase()}`,`СЕГОДНЯ · ${d.hp[0]}:${d.hp[1]}`]),1800);")
# everyone leaves wet steps, not only you
R("if(ph!==e.lph&&moved){e.lph=ph;if(e.isMe){rip.push(","if(ph!==e.lph&&moved){e.lph=ph;if(!e.isMe)rip.push({x:e.x+rnd(-6,6),y:e.y+2,t:0,s:hS(e.y)/170});if(e.isMe){rip.push(")
open(P,'w').write(s);print('patched',len(s))
