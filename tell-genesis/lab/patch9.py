# patch9 «Ночь, которая помнит»: visible bolts;
# rain freezes on impact (KO = a full second of bullet-time); breath vapour; moths at the lamps; visible bolts; wet steps for everyone.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'function mkBolt(' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
JS=r"""/* ---------- Ночь, которая помнит ---------- */
let BOLT=null;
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
  const h=hS(e.y)*e.hf,sx=Math.sin(e.yaw||0),away=Math.cos(e.yaw||0)<-.35;for(let k=0;k<(fight?6:4);k++)BR.push({x:e.x+sx*h*.1,y:e.y-h*.835,vx:sx*h*rnd(.08,.16)+rnd(-2,2),vy:-h*rnd(.02,.06),h,t:-k*.05,l:rnd(1.3,1.9)*(fight?1.15:1),k:away?.3:1})}}
 for(let i=BR.length-1;i>=0;i--){const p=BR[i];p.t+=dt;if(p.t>p.l){BR.splice(i,1);continue}if(p.t<0)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.35,dt);
  const u=p.t/p.l,r=p.h*(.03+u*.09),L=lum(lm(p.x,p.y));ctx.globalAlpha=Math.min(.34,.26*Math.pow(Math.sin(Math.PI*Math.min(1,u*1.6+.02)*.5+Math.PI*.5*Math.max(0,u*1.6-1)/1.6),1)*Math.pow(1-u,1.2)*(.55+L*2.4))*p.k;ctx.drawImage(PUFF,p.x-r,p.y-r,r*2,r*2)}ctx.globalAlpha=1}
function koCheck(def,dmg){if(!duel)return false;const hp=def===me?duel.hp[0]:duel.hp[1];if(hp-dmg>0)return false;
 setTimeout(()=>{nextL=0},1150);return true}
"""
R("function glows(t,dt){",JS+"function glows(t,dt){")
# moths + bolt drawn with the lamp glows (image space)
R("ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}\nfunction frame(","ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';moths(t,dt);drawBolt()}\nfunction frame(")
R("function lightning(t){LP=[[t,1],[t+.09,.35],[t+.2,.9],[t+.5,.25]];","function lightning(t){LP=[[t,1],[t+.09,.35],[t+.2,.9],[t+.5,.25]];BOLT=mkBolt();")
# rain obeys the time scale: impacts freeze it into beads
R("const rip=[],leaves=[];","const rip=[],leaves=[];let RT=1;")
R("function atmosphere(dt,t){","function atmosphere(dt,t){RT=TS<1?Math.max(.015,RT-dt*40):Math.min(1,RT+dt*2.4);")
R("d.y+=d.v*dt;d.x-=d.v*dt*.08;","d.y+=d.v*dt*RT;d.x-=d.v*dt*.08*RT;")
R("ctx.lineTo(d.x+d.len*.08,d.y-d.len)}ctx.stroke()});","ctx.lineTo(d.x+d.len*.08*(.06+.94*RT),d.y-d.len*(.06+.94*RT))}ctx.stroke()});breath(dt);")
R("const r=rip[i];r.t+=dt;","const r=rip[i];r.t+=dt*(.2+.8*RT);")
# a knockout holds time for a second, then the sky answers
R("hitstop(big2?150:110)","hitstop(koCheck(def,dmg)?1050:big2?150:110);def.brT=.06;att.brT=.25")
# everyone leaves wet steps, not only you
R("if(ph!==e.lph&&moved){e.lph=ph;if(e.isMe){rip.push(","if(ph!==e.lph&&moved){e.lph=ph;if(!e.isMe)rip.push({x:e.x+rnd(-6,6),y:e.y+2,t:0,s:hS(e.y)/170});if(e.isMe){rip.push(")
open(P,'w').write(s);print('patched',len(s))
