# patch6: feint — the opponent sees your wind-up (not your guard) and reacts to it; slide to another zone late = feint. Runs after patch5.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'd.read=rd' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
# wind-up history: the opponent can only react to a wind-up that was visible for 350 ms (human reaction time)
R("FP={z:h.z,id:ev.pointerId,off:false};","FP={z:h.z,id:ev.pointerId,off:false,hist:[{z:h.z,t:performance.now()}]};fHint('Отпусти — удар · веди палец — финт');")
R("if(FH.z!==FP.z){FP.z=FH.z;me.anim={m:'load',z:FH.z,t:.2,dur:.5}}","if(FH.z!==FP.z){FP.z=FH.z;FP.hist.push({z:FH.z,t:performance.now()});me.anim={m:'load',z:FH.z,t:.06,dur:.5};loadSnd()}")
R("d.s=f.z;FFX.push({k:'s',t:0,z:f.z,x:ev.clientX,y:ev.clientY});",
  "const now=performance.now();let rd=null;for(const q of f.hist)if(now-q.t>=350)rd=q.z;d.read=rd;d.s=f.z;FFX.push({k:'s',t:0,z:f.z,x:ev.clientX,y:ev.clientY});")
# opponent bites on the visible wind-up with a personal probability
R("const ms=d.s,mg=d.g,myHit=","if(d.read!=null&&Math.random()<(a.read??.5)){const z=d.read;og=z===0?0:z===4?3:(Math.random()<.5?z-1:z)}d.fk=d.read!=null&&d.read!==d.s;if(d.fk)ST.fe=(ST.fe||0)+1;d.read=null;\n const ms=d.s,mg=d.g,myHit=")
R("big(myHit?(d1>5?'Рана открылась':'Попадание'):'Блок',","big(myHit?(d.fk?'Финт':d1>5?'Рана открылась':'Попадание'):(d.fk?'Финт прочитан':'Блок'),")
R("if(a.lowWhenBehind)L.push('Когда проигрывает, закрывает низ.');return L}",
  "if(a.lowWhenBehind)L.push('Когда проигрывает, закрывает низ.');if(a.read>=.6)L.push('Ведётся на замах: закрывает, куда ты замахнулся.');else if(a.read<=.4)L.push('На замах почти не реагирует.');return L}")
R("L.push(`Бил в одну зону дважды подряд: ${ST.rep} раз.`);","L.push(`Бил в одну зону дважды подряд: ${ST.rep} раз.`);if(ST.fe)L.push(`Финтов: ${ST.fe} из ${ST.n} ударов.`);")
R("function start(){buildLM();","const READ={vesna:.7,oskar:.35,lucia:.55,amara:.5,kaito:.8,mei:.45};\nfunction start(){E.forEach(e=>{if(e.data&&e.data.ai)e.data.ai.read=READ[e.id]??.5});buildLM();")
# Прицел shows what the opponent can see right now
R("FFX.forEach(f=>{if(f.k==='s'){const r=zRect(o,f.z),k=1-f.t*.6;br(",
  "if(FP&&!FP.off&&FP.hist){const now=performance.now();let rd=null;for(const q of FP.hist)if(now-q.t>=350)rd=q.z;if(rd!=null){const r=zRect(o,rd),hh=Math.max(r.h,r.w*1.2)*1.3;fcx.save();fcx.setLineDash([3,4]);fcx.strokeStyle='rgba(255,255,255,.5)';fcx.lineWidth=1;fcx.strokeRect(r.x-r.w*2,r.y-hh/2,r.w*4,hh);fcx.restore();fLabel('видит соперник',r.x-r.w*2,r.y-hh/2-7,'#ffffff',.6,1)}}\n  FFX.forEach(f=>{if(f.k==='s'){const r=zRect(o,f.z),k=1-f.t*.6;br(")
R("let FUI=1,","let FUI=3,")
open(P,'w').write(s);print('patched',len(s))
