# patch24: ТЗ-2 · 5 — Единственные вещи: Фонарь в руке, Маска без лица, Кастет. One of each in the world; the owner must accept fights for it.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch24' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var ITEM_STAKE=50,ITEM_FIGHTS_PER_NIGHT=3,ITEM_NPC_MS=[150e3,300e3],ITEM_BOUT_MS=[180e3,420e3];
var BRASS_ON=true,BRASS_TELL=100,BRASS_DMG=1;   /* кастет — единственная вещь с силой; выключатель BRASS_ON */
var LANTERN_R_M=3,LANTERN_LIFT=.8;
var ITEM_START={lantern:'kaito',mask:'oskar',brass:'vesna'};
/*TUNE-END*/""")
# Кастет: +1 к попаданию владельца; соперник читает его замах на 100 мс раньше
R("const d1=myHit?(d.fk?4:5)+(d.wound[1][ms]?2:0):0,d2=oppHit?5+(d.wound[0][os]&&BAND!==os?2:0):0;","const d1=myHit?(d.fk?4:5)+(d.wound[1][ms]?2:0)+brassB(me):0,d2=oppHit?5+(d.wound[0][os]&&BAND!==os?2:0)+brassB(o):0;")
R("now-q.t>=350","now-q.t>=RDT()",3)
R("dm=(fk?4:5)+(d.wound[1][tz]?2:0);","dm=(fk?4:5)+(d.wound[1][tz]?2:0)+brassB(me);")
R("const fk=Math.random()<(FEINT_DARK[o.id]??.25);","const fk=Math.random()<(FEINT_DARK[o.id]??.25)*(brassOn(o)?.5:1);")
# Фонарь: во тьме соперник владельца освещён
R("if(d.m&&d.m.dark&&!d.flashSeen){","if(d.m&&d.m.dark&&!d.flashSeen&&!lanternOn(o)){")
R("${DARKF()?'?':Math.round(gp[tz]*200)+'%'}","${DARKF()&&!lanternOn(me)?'?':Math.round(gp[tz]*200)+'%'}")
R("if(FP&&!FP.off&&FP.hist&&!DARKF()){","if(FP&&!FP.off&&FP.hist&&!(DARKF()&&!lanternOn(me))){")
R("const lift=Math.max(DREV,Math.min(1,FL*1.3))","const lift=Math.max(DREV,Math.min(1,FL*1.3),lanternOn(me)?LANTERN_LIFT:0)")
R("seasonFX(dt,ts);","seasonFX(dt,ts);itemFX(dt,ts);")

CSS=r"""<style>/* patch24 */
#spot .msk{margin:22px 0 18px;font:300 15px/1.5 Inter,sans-serif;color:rgba(242,236,226,.62);border-left:1px solid rgba(216,212,204,.5);padding-left:14px}
#dos .msk{font:300 13.5px/1.6 Inter,sans-serif;color:rgba(242,236,226,.6);margin:12px 0 0;border-left:1px solid rgba(216,212,204,.5);padding-left:14px}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch24: ЕДИНСТВЕННЫЕ ВЕЩИ ---------- */
var UQ={lantern:{n:'Фонарь',N:'ФОНАРЬ',acc:'фонарь',full:'Фонарь в руке',mv:'ПЕРЕШЁЛ',gl:'✧',c:'#ffd08a'},
 mask:{n:'Маска',N:'МАСКА',acc:'маску',full:'Маска без лица',mv:'ПЕРЕШЛА',gl:'◯',c:'#ddd8cf'},
 brass:{n:'Кастет',N:'КАСТЕТ',acc:'кастет',full:'Кастет',mv:'ПЕРЕШЁЛ',gl:'◆',c:'#bfc9da'}};
CITY.items=Object.assign({},ITEM_START);CITY.itemSince={lantern:-2,mask:-6,brass:0};CITY.itemN={kaito:{lantern:3},oskar:{mask:7},vesna:{brass:1}};CITY.itemF={};CITY.maskOff={};CITY.itemCall=rnd(...ITEM_NPC_MS);CITY.itemBout=rnd(...ITEM_BOUT_MS);
function itemOf(e){return e?Object.keys(CITY.items).find(k=>CITY.items[k]===key(e))||null:null}
function itemsPowered(){return true}
function masked(e){return itemOf(e)==='mask'&&CITY.maskOff[key(e)]!==CITY.night}
function brassOn(e){const m=duel&&duel.m;return BRASS_ON&&itemsPowered()&&itemOf(e)==='brass'&&!(m&&(m.name||m.chron))}
function brassB(e){return brassOn(e)?BRASS_DMG:0}
function RDT(){return 350-(duel&&brassOn(me)?BRASS_TELL:0)}
function lanternOn(e){return DARKF()&&itemsPowered()&&itemOf(e)==='lantern'}
function itemFights(e){return(CITY.itemF[CITY.night]||{})[key(e)]||0}
function heldNights(k){return Math.max(0,CITY.night-CITY.itemSince[k])}
/* бой на вещь: вызывающий ставит ITEM_STAKE жетонов, владелец — вещь; до ITEM_FIGHTS_PER_NIGHT боёв за ночь отказать нельзя */
TOPT.push({k:'item',avail:e=>!!itemOf(e)&&WALLET>=ITEM_STAKE,
 label:e=>'НА '+UQ[itemOf(e)].N,big:e=>UQ[itemOf(e)].N,small:e=>`ставишь ${ITEM_STAKE} · ${e.name} ставит ${UQ[itemOf(e)].acc}`,
 sub:e=>`Победишь — ${UQ[itemOf(e)].full.toLowerCase()} твой${itemOf(e)==='mask'?'а':''}`,
 note:e=>{const left=ITEM_FIGHTS_PER_NIGHT-itemFights(e);return`${left>0?`${e.name} не может отказать: сегодня ещё ${left} из ${ITEM_FIGHTS_PER_NIGHT}.`:`${e.name} уже ${ITEM_FIGHTS_PER_NIGHT} раза дрался за вещь сегодня — может отказать.`} Проиграешь — ${ITEM_STAKE} жетонов уходят ${e.name}. Удвоения нет.${itemOf(me)?` У тебя уже ${UQ[itemOf(me)].n.toLowerCase()} — победишь, и он${itemOf(me)==='mask'?'а':''} уйдёт к ${e.name}.`:''}`},
 go:e=>`На ${UQ[itemOf(e)].acc} · ${ITEM_STAKE}`,
 m:e=>({item:itemOf(e),owner:key(e),itemCaller:'me',nodbl:true,why:`Бой на ${UQ[itemOf(e)].acc}.`,tag:UQ[itemOf(e)].N,tagSub:`против ${ITEM_STAKE} жетонов`,callSay:`${UQ[itemOf(e)].n}. Ставлю ${ITEM_STAKE}.`}),
 consent:(e,m)=>itemFights(e)<ITEM_FIGHTS_PER_NIGHT?null:(Math.random()<.5?null:'Хватит на сегодня. Завтра.')});
function escrow(m,sign){const c=byId(m.itemCaller);if(!c)return;if(c.isMe){WALLET+=sign*ITEM_STAKE;meCard()}else c.purse=purse(c)+sign*ITEM_STAKE}
{const _sd=startDuel;startDuel=function(o,st,f){_sd(o,st,f);const m=duel&&duel.opp===o&&duel.m;if(m&&m.item&&!m.esc){m.esc=1;escrow(m,-1)}}}
{const _nb=npcBout;npcBout=function(a,b,m){const r=_nb(a,b,m);if(r&&m&&m.item&&!m.esc){m.esc=1;escrow(m,-1)}return r}}
function giveItem(k,to,from){const had=itemOf(to);if(had&&had!==k){CITY.items[had]=key(from);CITY.itemSince[had]=CITY.night}CITY.items[k]=key(to);CITY.itemSince[k]=CITY.night;delete CITY.maskOff[key(to)];
 announce(`${UQ[k].N} ${UQ[k].mv}`,`${nm(to)} забирает у ${nm(from)}${had&&had!==k?` · ${UQ[had].n.toLowerCase()} уходит ${nm(from)}`:''}`,2);if(to.isMe||from.isMe)meCard();if(SPOT)openSpot(SPOT)}
RESH.push((w,l,m,draw)=>{if(m.item){const F=CITY.itemF[CITY.night]||(CITY.itemF[CITY.night]={});F[m.owner]=(F[m.owner]||0)+1;const c=byId(m.itemCaller),own=byId(m.owner),k=m.item;
  if(draw||CITY.items[k]!==m.owner){escrow(m,1);return}
  if(w===c){escrow(m,1);giveItem(k,w,l);if(m.notes&&(w.isMe||l.isMe))m.notes.push(w.isMe?`${UQ[k].full} теперь твой${k==='mask'?'а':''}. Принимать бой на ${UQ[k].acc} — обязанность: до ${ITEM_FIGHTS_PER_NIGHT} раз за ночь.`:`${w.name} ${gw(w,'забрал','забрала')} ${UQ[k].acc}.`);return}
  if(own.isMe){WALLET+=ITEM_STAKE;meCard();m.pay&&m.pay.push([`Ставка ${c.name} · бой на ${UQ[k].acc}`,ITEM_STAKE])}else{own.purse=purse(own)+ITEM_STAKE;if(c.isMe&&m.pay)m.pay.push([`Бой на ${UQ[k].acc} · ставка`,-ITEM_STAKE])}return}
 /* маска слетает с проигравшего в любом бою — до рассвета */
 if(!draw&&masked(l)){CITY.maskOff[key(l)]=CITY.night;setTimeout(()=>announce('МАСКА СОРВАНА',nm(l),2),w.isMe||l.isMe?0:1500);if(m.notes&&(w.isMe||l.isMe))m.notes.push(l.isMe?'Маска слетела до рассвета: твоё досье снова видно.':`Маска ${l.name} слетела до рассвета: досье снова видно.`)}});
DAWNH.push(()=>{for(const k in CITY.items){const h=CITY.items[k],N=CITY.itemN[h]||(CITY.itemN[h]={});N[k]=(N[k]||0)+1}CITY.maskOff={};return''});
/* NPC приходят за твоей вещью; NPC забирают вещи друг у друга */
NIGHTH.push(dt=>{const k=itemOf(me);if(k){CITY.itemCall-=dt;if(CITY.itemCall<=0){CITY.itemCall=rnd(...ITEM_NPC_MS);const c=E.filter(e=>freeNPC(e)&&purse(e)>=ITEM_STAKE&&!newbie(e));if(c.length){const h=pick(c),must=itemFights(me)<ITEM_FIGHTS_PER_NIGHT;
  if(!npcCall(h,{sub:`вызывает · бой на ${UQ[k].acc}`,big:UQ[k].N,bigSub:`${h.name} ставит ${ITEM_STAKE} жетонов`,noRefuse:must,ref:'Отказать',say2:`${UQ[k].n}. Ставлю ${ITEM_STAKE}.`,
   lines:[['Сегодня',`${itemFights(me)} из ${ITEM_FIGHTS_PER_NIGHT}`]],note:must?`Владелец обязан принять бой на ${UQ[k].acc}: сегодня ещё ${ITEM_FIGHTS_PER_NIGHT-itemFights(me)}. Удвоения нет.`:'Сегодня ты уже отстоял вещь трижды — можешь отказать.',
   m:{item:k,owner:'me',itemCaller:h.id,nodbl:true,why:`Бой на ${UQ[k].acc}.`,tag:UQ[k].N,tagSub:`против ${ITEM_STAKE} жетонов`},refuse:()=>say(h,'Завтра.',2200)}))CITY.itemCall=30e3}}}
 CITY.itemBout-=dt;if(CITY.itemBout>0)return;CITY.itemBout=rnd(...ITEM_BOUT_MS);const ks=Object.keys(CITY.items).filter(k=>{const o=byId(CITY.items[k]);return o&&!o.isMe&&freeNPC(o)});if(!ks.length)return;
 const k2=pick(ks),own=byId(CITY.items[k2]),c=E.filter(e=>e!==own&&freeNPC(e)&&purse(e)>=ITEM_STAKE&&!newbie(e)&&itemFights(own)<ITEM_FIGHTS_PER_NIGHT);if(!c.length)return;
 const ch=pick(c);npcBout(ch,own,{item:k2,owner:own.id,itemCaller:ch.id,say:`${UQ[k2].n}. Мой.`})});
/* видно на площади: значок у имени, строка в Прожекторе и досье */
TAGH.push(e=>{const k=itemOf(e);if(!k)return null;if(k==='mask'&&!masked(e))return['МАСКА СОРВАНА','rgba(221,216,207,.55)'];return[`${UQ[k].gl} ${UQ[k].N}`,UQ[k].c]});
SPOTH.push(e=>{const k=itemOf(e);if(!k)return null;const n=heldNights(k);return[`Носит ${UQ[k].full.toLowerCase()} · ${n?nl(n):'с этой ночи'}${k==='mask'&&!masked(e)?' · сорвана до рассвета':''}`,UQ[k].c]});
DOSH.push(e=>{const k=itemOf(e);if(!k)return null;const left=Math.max(0,ITEM_FIGHTS_PER_NIGHT-itemFights(e));return`<ul class="tl rd"><li style="border-left-color:${UQ[k].c}!important">${UQ[k].full} · ${heldNights(k)?nl(heldNights(k)):'с этой ночи'}. Обязан${e.look&&e.look.fem&&!e.isMe?'а':''} принять бой на вещь: сегодня ещё ${left} из ${ITEM_FIGHTS_PER_NIGHT}.</li></ul>`});
function itemLines(e,L){const N=CITY.itemN[key(e)]||{};for(const k in N)if(N[k])L.push(`${gw(e,'Держал','Держала')} ${UQ[k].n.toLowerCase()}: ${nl(N[k])}.`);if(itemOf(e)==='brass'&&BRASS_ON)L.push('Дерётся с кастетом.')}
{const _ml=meLines;meLines=function(){const L=_ml();itemLines(me,L);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e)itemLines(e,L);return L}}
{const _mc=meCard;meCard=function(){_mc();const k=itemOf(me);if(k)$('#meS').textContent+=' · '+UQ[k].n.toLowerCase()}}
SEASONT.push(e=>{const k=itemOf(e);return k?[UQ[k].full]:[]});
/* Маска без лица: досье, следы, отпечатки, рейтинг скрыты ото всех; имя видно */
SPOTH.forEach(f=>{if(/Читал твоё досье/.test(String(f)))f.dos=1});DOSH.forEach(f=>{if(/Сегодня читали/.test(String(f)))f.dos=1});
const hideDos=(A)=>{A.forEach=function(cb){return Array.prototype.forEach.call(this,f=>cb(f.dos?(e=>e&&!e.isMe&&masked(e)?null:f(e)):f))}};hideDos(SPOTH);hideDos(DOSH);
{const _sh=spotHTML;spotHTML=function(e){let h=_sh(e);if(masked(e))h=h.replace(/<div class="nums">[\s\S]*?<div class="ln">[\s\S]*?<\/div>/,'<div class="msk">Досье скрыто маской.</div>');return h}}
{const _od=openDos;openDos=function(e){_od(e);if(!masked(e))return;const d=$('#dos');if(e.isMe){d.querySelector('.btns').insertAdjacentHTML('beforebegin','<p class="msk">Ты в маске: досье, следы и рейтинг скрыты ото всех. Проиграешь любой бой — маска слетит до рассвета.</p>');return}
 d.querySelectorAll('.zr').forEach(x=>x.remove());const ul=d.querySelector('ul.tl');if(ul)ul.remove();const lab=d.querySelector('.lab');if(lab)lab.outerHTML='<p class="msk">Досье скрыто маской. Привычки, следы, отпечатки и рейтинг не видны. Победи владельца в любом бою — маска слетит до рассвета.</p>'}}
{const _rf=renderFight;renderFight=function(){_rf();const o=duel&&duel.opp;if(o&&masked(o))$('#fread').innerHTML=`<b>${esc(o.name)}:</b> досье скрыто маской.`}}
/* на 3D-фигуре: фонарь в левой руке, гладкая маска на лице */
ATTH.push((c,e,T)=>{const k=itemOf(e);
 const L=attach(c,'lantern','LeftHand',T=>{const g=new T.Group(),glass=new T.Mesh(new T.BoxGeometry(.055,.075,.055),new T.MeshBasicMaterial({color:0xffc070})),cap=new T.Mesh(new T.BoxGeometry(.07,.014,.07),new T.MeshBasicMaterial({color:0x14110e}));
  glass.position.set(0,.13,.02);cap.position.set(0,.094,.02);const h=new T.Mesh(new T.TorusGeometry(.02,.004,6,12,Math.PI),new T.MeshBasicMaterial({color:0x14110e}));h.position.set(0,.08,.02);h.rotation.z=Math.PI;g.add(glass,cap,h);return g});
 if(L)L.visible=k==='lantern';
 const M=attach(c,'mask','Head',T=>{const m=new T.Mesh(new T.SphereGeometry(1,20,14),new T.MeshBasicMaterial({color:0x9a958d}));m.scale.set(.074,.098,.04);m.position.set(0,.075,.085);return m});
 if(M)M.visible=masked(e)});
/* свет фонаря: тёплый круг ~3 м вокруг владельца */
function lanternPos(e){if(G3&&G3.handPos){const p=G3.handPos(e,'Left');if(p){const q=G3.project(p);return[(q[0]-OX)/V,(q[1]-OY)/V+8]}}return[e.x+(e.dir||1)*8,e.y-hS(e.y)*e.hf*.42]}
function itemFX(dt,ts){const o=byId(CITY.items.lantern);if(!o||!started||o.away)return;const[x,y]=lanternPos(o),D=i2w(o.x,o.y)[1],r=LANTERN_R_M*F/D,fl=.9+.1*Math.sin(ts*13)*Math.sin(ts*7.3);
 ctx.save();ctx.globalCompositeOperation='lighter';let g=ctx.createRadialGradient(x,y,0,x,y,r*.32);g.addColorStop(0,`rgba(255,200,120,${.5*fl})`);g.addColorStop(.2,`rgba(255,160,80,${.14*fl})`);g.addColorStop(1,'rgba(255,140,60,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
 ctx.translate(o.x,o.y);ctx.scale(1,.28);g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgba(255,175,95,${.3*fl})`);g.addColorStop(1,'rgba(255,150,70,0)');ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore()}
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
