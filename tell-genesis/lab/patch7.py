# patch7: Прицел — защита кольцом спереди тела (не уголками на спине); у финта есть цена. Runs after patch6.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'gBand(' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
# guard = a band around the body; its front half (toward the opponent, away from the camera) is solid, the back half barely visible
R("  if(gd!=null){const r=gRect(me,gd);br(r.x+dir*r.w*.3,r.y,r.w*3,r.h,'#9fe6da',.9);fLabel('ЗАЩИТА',r.x-r.w*1.2,r.y-r.h/2-8,'#9fe6da',.85,1)}\n  if(hov&&hov.who==='me'&&hov.g!==gd){const r=gRect(me,hov.g);br(r.x+dir*r.w*.3,r.y,r.w*3,r.h,'#9fe6da',.4);fLabel(`${ZN[PAIRS[hov.g][0]]} + ${ZN[PAIRS[hov.g][1]]}`.toUpperCase(),r.x-r.w*1.4,r.y+r.h/2+16,'#9fe6da',.75,1)}",
  """  const gBand=(g,al,lab)=>{const r=gRect(me,g),t0=r.y-r.h/2+2,t1=r.y+r.h/2-2,x0=me.x*V+OX+dir*r.w*1.25,b=dir*Math.max(10,r.w*.55);
   fcx.save();fcx.globalAlpha=al;const gr=fcx.createLinearGradient(x0,0,x0+b*1.4,0);gr.addColorStop(0,'rgba(159,230,218,0)');gr.addColorStop(1,'rgba(159,230,218,.22)');
   fcx.fillStyle=gr;fcx.beginPath();fcx.moveTo(x0,t0);fcx.quadraticCurveTo(x0+b*2,r.y,x0,t1);fcx.quadraticCurveTo(x0+b*1.1,r.y,x0,t0);fcx.fill();
   fcx.strokeStyle='#9fe6da';fcx.lineWidth=1.5;fcx.shadowColor='rgba(159,230,218,.8)';fcx.shadowBlur=8;fcx.beginPath();fcx.moveTo(x0,t0);fcx.quadraticCurveTo(x0+b*2,r.y,x0,t1);fcx.stroke();
   fcx.shadowBlur=0;fcx.lineWidth=1;fcx.beginPath();[t0,t1].forEach(y=>{fcx.moveTo(x0-dir*5,y);fcx.lineTo(x0+dir*3,y)});fcx.stroke();fcx.restore();
   if(lab){const lx=dir>0?x0-6:x0-130;fLabel(lab[0],lx,t1+18,'#9fe6da',.9*al,1);fLabel(lab[1],lx,t1+32,'#cfe9e4',.55*al,1)}};
  if(gd!=null)gBand(gd,1,['ЗАЩИТА',`${ZN[PAIRS[gd][0]]} + ${ZN[PAIRS[gd][1]]} · не видна`]);
  if(hov&&hov.who==='me'&&hov.g!==gd)gBand(hov.g,.45,[`${ZN[PAIRS[hov.g][0]]} + ${ZN[PAIRS[hov.g][1]]}`.toUpperCase(),'нажми — поставить']);""")
# feint price 1: the strike after a feint is weaker (4 instead of 5)
R("const d1=myHit?5+(d.wound[1][ms]?2:0):0,","const d1=myHit?(d.fk?4:5)+(d.wound[1][ms]?2:0):0,")
# feint price 2: a known feinter is believed less — opponents bite on the wind-up half as often
R("if(d.read!=null&&Math.random()<(a.read??.5)){","const fkr=ST.n>=4&&(ST.fe||0)/ST.n>.4;if(d.read!=null&&Math.random()<(a.read??.5)*(fkr?.5:1)){")
R("if(ST.fe)L.push(`Финтов: ${ST.fe} из ${ST.n} ударов.`);","if(ST.fe)L.push(`Финтов: ${ST.fe} из ${ST.n} ударов.`+(ST.n>=4&&ST.fe/ST.n>.4?' Замаху перестают верить.':''));")
open(P,'w').write(s);print('patched',len(s))
s=open(P).read()
a="fLabel('видит соперник',r.x-r.w*2,r.y-hh/2-7,"
assert s.count(a)==1
s=s.replace(a,"fLabel('видит соперник',r.x-r.w*2,r.y+hh/2+14,");open(P,'w').write(s);print('label moved')
