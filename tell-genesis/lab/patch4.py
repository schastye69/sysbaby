# patch4: pushing people (physics stagger, falls, NPC reactions) + fight without a challenge after a push. Runs after patch3.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'push & stagger' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R('<button class="b" id="bRun">Бег</button><button class="b" id="bUmb">Зонт</button>',
  '<button class="b" id="bRun">Бег</button><button class="b" id="bUmb">Зонт</button><button class="b" id="bPush" title="F" disabled>Толкнуть</button><button class="b" id="bAns" style="display:none;border-color:var(--red);color:#ff8a77">Ответить</button>')
R('<kbd>U</kbd> — зонт ·','<kbd>U</kbd> — зонт · <kbd>F</kbd> — толкнуть ·')

JS=r"""/* ---------- push & stagger ---------- */
/* Толчок: импульс ~100 Н·с от рук + 35% импульса тела толкающего, если он шёл на человека.
   Скорость отлёта v = импульс / масса (58–72 кг × рост³); сзади ×1,25 (не успел упереться), спереди ×0,85.
   Человек отшатывается шагами и тормозит с ускорением 2,3 м/с²: обычный толчок — 0,3–0,6 м, с разбега — 1,5 м и падение. */
const massOf=e=>(e.look&&e.look.fem?58:72)*Math.pow(e.hf||1,3);
const fdir=e=>[Math.sin(e.yaw||0),-Math.cos(e.yaw||0)];
const wdist=(a,b)=>{const[X1,D1]=i2w(a.x,a.y),[X2,D2]=i2w(b.x,b.y);return Math.hypot(X2-X1,D2-D1)};
function stepW(e,ux,uD,s){const[X,D]=i2w(e.x,e.y),p=w2i(X+ux*s,D+uD*s);if(ok(p[0],p[1])){e.x=p[0];e.y=p[1];return true}return false}
let RIGHT=null;
const PERS={vesna:{l1:'Руки убрал.',l2:'Ещё раз — и пожалеешь.',l3:'Сам напросился.',inj:'Я ранена. Серьёзно?'},
 oskar:{aggr:1,l1:'Was soll das?',l2:'Na warte.',l3:'Jetzt reicht’s!',inj:'Ich bin verletzt, Idiot.'},
 lucia:{l1:'¡Oye! ¿Qué haces?',l2:'¡No me toques!',l3:'¡Basta ya!',inj:'¿En serio? Estoy herida.'},
 amara:{l1:'Hey! What’s your problem?',l2:'Don’t touch me.',l3:'Okay. You asked for it.',inj:'I’m hurt. Back off.'},
 kaito:{l1:'Seriously?',l2:'Don’t.',l3:'Not worth it.',inj:'Really?'},
 mei:{shy:1,l1:'ちょっと…',l2:'やめて。',l3:'やめて！',inj:'いたい…'}};
const PDEF={l1:'Эй!',l2:'Не трогай.',l3:'Сам напросился.',inj:'Я ранен.'};
const WIT=['Ого.','Эй, полегче!','Что тут происходит?','¡Uy!','Whoa.','Сейчас начнётся.'];
function shoveSnd(h){const a=AC;if(!a||a.state!=='running')return;const t=a.currentTime;tone(a,t,.16,'sine',95,48,.5*h);nz(a,t,.1,'bandpass',420,1.2,.45*h);nz(a,t,.07,'highpass',2600,.6,.18)}
function scuff(){const a=AC;if(!a||a.state!=='running')return;nz(a,a.currentTime,.09,'bandpass',rnd(1200,1900),1.4,.09)}
function thudSnd(){const a=AC;if(!a||a.state!=='running')return;const t=a.currentTime;tone(a,t,.3,'sine',70,32,.8);nz(a,t,.25,'lowpass',600,.6,.5)}
function pickTarget(){let best=null,bs=9;const f=fdir(me);for(const e of E){if(e.isMe||e.stg)continue;const d=wdist(me,e);if(d>2.6)continue;const[X1,D1]=i2w(me.x,me.y),[X2,D2]=i2w(e.x,e.y),dot=((X2-X1)*f[0]+(D2-D1)*f[1])/(d||1),sc=d-dot*.6;if(sc<bs){bs=sc;best=e}}return best}
function tryPush(){if(!started||duel||me.shv||me.stg)return;if(!canFight()){toast('С травмой лучше не лезть: ответят — драться не сможешь.');return}
 const t=pickTarget();if(!t){toast('Рядом никого.');return}ac();$('#dos').classList.remove('on');
 const d=wdist(me,t);if(d<=.9){doPush(me,t);return}
 const[X1,D1]=i2w(me.x,me.y),[X2,D2]=i2w(t.x,t.y),k=(d-.7)/d,p=w2i(X1+(X2-X1)*k,D1+(D2-D1)*k);me.tx=p[0];me.ty=p[1];me.onArrive=()=>{if(wdist(me,t)<1.15)doPush(me,t)}}
function doPush(a,b){if(duel||a.stg||a.shv||!b||b.stg)return false;const[X1,D1]=i2w(a.x,a.y),[X2,D2]=i2w(b.x,b.y),d=Math.hypot(X2-X1,D2-D1)||1,ux=(X2-X1)/d,uD=(D2-D1)/d;
 const f=fdir(a),vp=Math.max(0,(a.spd||0)*(f[0]*ux+f[1]*uD)),ny=Math.atan2(ux,-uD),turn=Math.abs(Math.atan2(Math.sin(ny-(a.yaw||0)),Math.cos(ny-(a.yaw||0))));
 a.yaw=ny;a.tx=null;a.onArrive=null;a.shv={t:turn>1?-.2:0,tg:b,ux,uD,vp,hy:1.3*(b.hf||1)/(a.hf||1)};return true}
function contact(a,b,S){if(!b||duel||b.stg)return;const d=wdist(a,b);if(d>1.15){if(a===me)toast('Не дотянулся.');return}
 const[X1,D1]=i2w(a.x,a.y),[X2,D2]=i2w(b.x,b.y),ux=(X2-X1)/d,uD=(D2-D1)/d,fb=fdir(b),behind=fb[0]*ux+fb[1]*uD>.35;
 let v=(100+.35*massOf(a)*S.vp)/massOf(b)*(behind?1.25:.85)*(b.inj?1.2:1)*rnd(.92,1.08);
 const fall=v>2.3||(behind&&v>1.65&&Math.random()<.4)||(b.inj&&v>1.3&&Math.random()<.5);
 stagger(b,ux,uD,v,fall,behind,a);shoveSnd(Math.min(1.4,v/1.4));
 if(a===me||b===me){shake(b===me?7:4);if(b===me){flash('pulse');try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}}}}
function stagger(b,ux,uD,v,fall,behind,by){const y=b.yaw||0,wx=ux,wz=-uD,lx=wx*Math.cos(y)-wz*Math.sin(y),lz=wx*Math.sin(y)+wz*Math.cos(y);
 b.tx=null;b.onArrive=null;b.bub.classList.remove('on');
 b.stg={vx:ux*v,vD:uD*v,a:fall?3.0:2.3,t:0,lx,lz,A:Math.min(.6,.22+v*.14),Fa:Math.min(1,.45+v*.3),fall,behind,by,min:fall?2.3:.55,v0:v};
 if(fall){if(behind)b.anim={m:'down',t:0,dur:.5};else{b.pz0=b.pz;b.pz='sitU'}}}
function pushTick(e,dt){if(!e.stg&&!e.shv)return false;dt*=TS;
 if(e.shv){const S=e.shv;S.t+=dt;if(S.t>.1&&S.t<.22)stepW(e,S.ux,S.uD,.75*dt);if(!S.done&&S.t>=.17){S.done=1;contact(e,S.tg,S)}if(S.t>.85){e.shv=null;if(!e.isMe)e.busy=false}}
 let mv=0;
 if(e.stg){const G=e.stg;G.t+=dt;const v=Math.hypot(G.vx,G.vD);
  if(v>0){const nv=Math.max(0,v-G.a*dt),st=(v+nv)/2*dt,ux=G.vx/v,uD=G.vD/v;
   if(stepW(e,ux,uD,st)){mv=st;G.vx=ux*nv;G.vD=uD*nv;const f=fdir(e),sg=f[0]*ux+f[1]*uD<0?-1:1;e.gph+=sg*st/.75;const ph=Math.floor(e.gph*2);if(ph!==e.lph){e.lph=ph;if(wdist(e,me)<9)scuff()}
    for(const o of E){if(o===e||o===G.by||o.stg||o.shv)continue;const[ox,oD]=i2w(o.x,o.y),[X,D]=i2w(e.x,e.y),dx=ox-X,dD=oD-D,dd=Math.hypot(dx,dD);
     if(dd<.55&&dx*ux+dD*uD>0){stagger(o,ux,uD,nv*.45,false,false,e);G.vx*=.45;G.vD*=.45;shoveSnd(.6)}}}
   else{G.vx=G.vD=0;G.A*=1.3;shoveSnd(.5)}
   if(G.fall&&!G.thud&&G.t>.42){G.thud=1;thudSnd();if(e===me)shake(9)}}
  e.spd=G.fall?Math.min(1.2,v*.7):Math.min(1.4,v*.85+(v>0?.25:0));
  if(v===0&&G.t>G.min){
   if(G.fall&&!G.gu){G.gu=.001;if(e.anim&&e.anim.m==='down')e.anim=null}
   if(G.gu){G.gu+=dt;const u=G.gu/.7;e.spd=.55*Math.sin(Math.PI*Math.min(1,u));if(e.pz0&&u>.5){e.pz=e.pz0;e.pz0=null}if(u>=1){e.stg=null;e.spd=0;react(e,G)}}
   else{e.stg=null;react(e,G)}}}
 else e.spd*=Math.pow(.002,dt);
 e.amp+=((mv?1:0)-e.amp)*Math.min(1,dt*8);
 if(e.anim){const A=e.anim;if(A.dur)A.t+=dt;e.fp={m:A.m,z:A.z,k:A.dur?Math.min(1,A.t/A.dur):0}}else e.fp=null;
 return true}
function walkAway(b,a){const[X1,D1]=i2w(a.x,a.y),[X2,D2]=i2w(b.x,b.y),d=Math.hypot(X2-X1,D2-D1)||1;let p=w2i(X2+(X2-X1)/d*3.2,D2+(D2-D1)/d*3.2),n=0;
 while(!ok(p[0],p[1])&&n++<20){const r=rpt();p=[(p[0]+r[0])/2,(p[1]+r[1])/2]}if(ok(p[0],p[1])){b.tx=p[0];b.ty=p[1];b.wait=rnd(8,14)}}
function approachPush(b,a){if(duel||b.stg)return;const d=wdist(b,a);if(d<=.9){b.busy=true;doPush(b,a);return}
 const[X1,D1]=i2w(b.x,b.y),[X2,D2]=i2w(a.x,a.y),k=(d-.7)/d,p=w2i(X1+(X2-X1)*k,D1+(D2-D1)*k);b.busy=true;b.tx=p[0];b.ty=p[1];
 b.onArrive=()=>{if(wdist(b,a)<1.15&&!duel)doPush(b,a);else b.busy=false};setTimeout(()=>{if(b.tx!=null&&b.busy&&!b.shv){b.tx=null;b.busy=false}},4000)}
function react(b,G){const a=G.by;if(!a)return;
 if(b.isMe){if(a.isMe)return;faceTo(me,a.x,a.y);RIGHT={e:a,until:Date.now()+20000};
  toast(`${a.name} толкнул(а) тебя. 20 секунд можно ответить: бой без вызова.`,5000);return}
 faceTo(b,a.x,a.y);
 if(!a.isMe){say(b,pick(['Осторожнее!','Эй, смотри куда летишь.','Hey!']),2200);return}
 b.pushN=(b.pushN||0)+1;ST.push=(ST.push||0)+1;meCard();
 if(!b.pushRec){b.pushRec=1;b.data.recent.unshift(`Сегодня: стычка с ${me.name} — толчок на площади.`)}
 const ws=E.filter(w=>w!==b&&!w.isMe&&!w.busy&&!w.stg&&wdist(w,b)<7);ws.forEach(w=>faceTo(w,b.x,b.y));
 if(ws.length&&Math.random()<.75)setTimeout(()=>say(pick(ws),b.inj?'Человек ранен, ты что!':pick(WIT),2400),700);
 const T=PERS[b.id]||PDEF,n=b.pushN+(G.fall?1:0),lvl=T.aggr?n+1:n;
 if(b.inj){say(b,T.inj,3000);return}
 if(T.shy){say(b,n>1?T.l2:T.l1,2500);setTimeout(()=>walkAway(b,me),600);return}
 if(lvl<=1){say(b,T.l1,2800);if(G3)G3.gesture(b,'headShake')}
 else if(lvl===2){say(b,T.l2,2200);setTimeout(()=>approachPush(b,me),550)}
 else{if(b.data.noFight){say(b,T.l3,2500);setTimeout(()=>walkAway(b,me),600);return}
  if(!canFight()){say(b,'Скажи спасибо, что ты ранен.',3000);return}
  say(b,T.l3,2200);setTimeout(()=>{if(!duel&&canFight()&&!b.inj)startDuel(b,0,'npc')},900)}}
setInterval(()=>{const bp=$('#bPush');if(!bp)return;const t=started&&!duel?pickTarget():null;bp.disabled=!t||!!me.shv||!!me.stg;bp.title=t?'F — толкнуть: '+t.name:'F — рядом никого';
 const ba=$('#bAns');if(RIGHT&&(Date.now()>RIGHT.until||duel||RIGHT.e.inj))RIGHT=null;
 if(RIGHT&&started){ba.style.display='';ba.textContent=`Ответить ${RIGHT.e.name} · ${Math.ceil((RIGHT.until-Date.now())/1000)}`;ba.disabled=!canFight()}else ba.style.display='none'},200);
$('#bPush').onclick=()=>tryPush();
$('#bAns').onclick=()=>{if(RIGHT&&!duel&&canFight()){const o=RIGHT.e;RIGHT=null;startDuel(o,0,'me')}};
function lw(c,H,x,y,z){return c.root.localToWorld(new H.V3(x,y,z))}
function armTo(c,H,s,tgt,w){const B=c.bones,h=B[s+'Hand'].getWorldPosition(new H.V3());h.lerp(tgt,w);const px=s==='Left'?1:-1;H.ik(B[s+'Arm'],B[s+'ForeArm'],B[s+'Hand'],h,new H.V3(px*.6,-1,-.2).transformDirection(c.root.matrixWorld))}
function PUSHP(c,e,H){const B=c.bones;
 if(e.shv&&!e.fp&&e.shv.t>=0){const t=e.shv.t;let w,x;if(t<.1){w=t/.1;x=0}else if(t<.22){w=1;x=ease((t-.1)/.12)}else if(t<.32){w=1;x=1}else{w=Math.max(0,1-(t-.32)/.5);x=1-.4*ease(Math.min(1,(t-.32)/.3))}
  const ln=.28*x*w;H.rotB(B.Spine,ln*.4,0,0);H.rotB(B.Spine1,ln*.35,0,0);H.rotB(B.Spine2,ln*.25,0,0);H.rotB(B.Head,-ln*.45,0,0);c.root.updateMatrixWorld(true);
  const hy=cl(e.shv.hy,1.1,1.45);for(const[s,px]of[['Left',1],['Right',-1]])armTo(c,H,s,lw(c,H,px*lerp(.15,.19,x),lerp(1.24,hy,x),lerp(.2,.6,x)),w);c.root.updateMatrixWorld(true)}
 if(e.stg&&!e.fp){const G=e.stg,t=G.t,gw=G.gu?Math.max(0,1-G.gu/.4):1;
  const L=gw*(G.A*(t<.09?t/.09:Math.exp(-(t-.09)*4.5))-(t>.35?G.A*.22*Math.sin(Math.min(Math.PI,(t-.35)*3)):0)),F=gw*Math.min(1,t/.12)*Math.exp(-Math.max(0,t-.3)*2.6)*G.Fa,lx=G.lx,lz=G.lz;
  H.rotB(B.Spine,lz*L*.45,0,-lx*L*.4);H.rotB(B.Spine1,lz*L*.35,0,-lx*L*.3);H.rotB(B.Spine2,lz*L*.25,0,-lx*L*.2);H.rotB(B.Neck,-lz*L*.5,0,lx*L*.3);c.root.updateMatrixWorld(true);
  if(F>.02){armTo(c,H,'Left',lw(c,H,.44+Math.max(0,lx)*.1,1.18+.12*F,-lz*.24+.08),F*.85);armTo(c,H,'Right',lw(c,H,-.44+Math.min(0,lx)*.1,1.16+.12*F,-lz*.24+.08),F*.85);c.root.updateMatrixWorld(true)}}}
function POSTF(c,e,H){STPOSE(c,e,H);PUSHP(c,e,H)}

/* ---------- loop ---------- */"""
R('/* ---------- loop ---------- */',JS)
R('post:STPOSE,','post:POSTF,')
R("function update(dt){\n for(const e of E){\n  let ix=0,iz=0,sp=0;","function update(dt){\n for(const e of E){\n  if(pushTick(e,dt))continue;\n  let ix=0,iz=0,sp=0;")
R("if(k==='u'&&me.look.umb){me.umb=!me.umb;syncB()}","if(k==='u'&&me.look.umb){me.umb=!me.umb;syncB()}\n if((k==='f'||k==='а')&&started&&!ev.repeat){tryPush();return}")
# fight without a challenge
R("function startDuel(o,stake){","function startDuel(o,stake,forced){")
R("say(me,`Вызываю. Ставка: ${STAKES[stake][0].toLowerCase()}.`,3000);setTimeout(()=>say(o,'Принято. Площадь смотрит.',3000),1100);",
  "$('#terms').classList.remove('on');$('#inj').classList.remove('on');if(forced==='me'){say(me,'Сам напросился.',2500);setTimeout(()=>say(o,'Ну давай.',2500),900)}else if(forced==='npc'){toast(`${o.name} начинает бой без вызова: ответ на твой толчок.`,4000)}else{say(me,`Вызываю. Ставка: ${STAKES[stake][0].toLowerCase()}.`,3000);setTimeout(()=>say(o,'Принято. Площадь смотрит.',3000),1100)}")
R("duel={opp:o,stake,","duel={opp:o,stake,forced,")
R("<p class=\"note\" style=\"margin-top:2px\">Ставка: ${STAKES[d.stake][0].toLowerCase()}. Хроника записала бой.</p>",
  "<p class=\"note\" style=\"margin-top:2px\">${d.forced?'Бой без вызова: ответ на толчок.':`Ставка: ${STAKES[d.stake][0].toLowerCase()}.`} Хроника записала бой.</p>")
R("if(!ST.n)return['Ни одного боя. Первая же дуэль начнёт запись — и её увидят все.'];",
  "if(!ST.n)return['Ни одного боя. Первая же дуэль начнёт запись — и её увидят все.',...(ST.push?[`Толчков на площади: ${ST.push}.`]:[])];")
R("L.push(`Бил в одну зону дважды подряд: ${ST.rep} раз.`);return L}","L.push(`Бил в одну зону дважды подряд: ${ST.rep} раз.`);if(ST.push)L.push(`Толчков на площади: ${ST.push}.`);return L}")
open(P,'w').write(s);print('patched',len(s))
