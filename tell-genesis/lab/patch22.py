# patch22: ТЗ-2 · 3 — Посмертная награда. The bounty grows while a streak-holder doesn't fight. Hiding with a streak doesn't pay.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch22' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var BOUNTY_IDLE=.25,BOUNTY_CAP=3,BOUNTY_DODGE2=.10,BOUNTY_AWAY_EVERY=[2,3],BOUNTY_HUNT_MS=[30e3,90e3];
/*TUNE-END*/""")
# every place that shows or pays a bounty now asks bntOf(e): base by streak × growth while hiding
R("BNT(e.ws||0)","bntOf(e)",5)
R("d.bnt=BNT(o.ws||0);d.myBnt=BNT(ST.ws||0)","d.bnt=bntOf(o);d.myBnt=bntOf(me)")
R("const b=BNT(ST.ws||0);if(b)$('#meS')","const b=bntOf(me);if(b)$('#meS')")
R("const b=BNT(ST.ws||0);if(!b){HUNTC","const b=bntOf(me);if(!b){HUNTC")
R("bb=BNT(e.isMe?(ST.ws||0):(e.ws||0))","bb=bntOf(e)")

JS=r"""
/* ---------- patch22: ПОСМЕРТНАЯ НАГРАДА ---------- */
function bmul(e){return SS(e).bmul||1}
function bntOf(e){const b=BNT(wsOf(e));return b?Math.round(b*bmul(e)/5)*5:0}
function bGrow(e,k){const s=SS(e);s.bmul=Math.min(BOUNTY_CAP,(s.bmul||1)*(1+k))}
/* серия оборвалась — рост обнуляется; бой — рост на эту ночь остановлен */
RESH.push((w,l,m,draw)=>{if(!draw)SS(l).bmul=1;[w,l].forEach(x=>{SS(x).idle=false});if(w.isMe||l.isMe)CITY.dodgeRun=0});
/* рассвет: кто с серией не провёл ни одного боя — награда +25% от текущей, до ×3 */
CITY.dodgeRun=0;CITY.dodgeSeen=0;CITY.awayIn=Math.round(rnd(...BOUNTY_AWAY_EVERY));
DAWNH.push(()=>{const n=CITY.night-1,F=CITY.fn[n]||{};const out=[];
 rated().forEach(e=>{if(!BNT(wsOf(e))||(!e.isMe&&!e.away))return;   /* NPC на площади принимает вызовы — не прячется */
  const s=SS(e);if(F[key(e)]){s.idle=false;return}
  if(!s.idle){s.idle=true;s.hid=(s.hid||0)+1}bGrow(e,BOUNTY_IDLE);if(e.isMe&&!CITY.seen[n])s.ret=1});
 /* NPC, пропадавший ночь, возвращается — с выросшей наградой; охотники идут на него */
 E.filter(e=>e.away).forEach(e=>{e.away=false;e.x=pick([60,1620]);e.y=rnd(760,830);e.busy=false;e.tx=null;const p=rpt();e.tx=p[0];e.ty=p[1];
  announce('ВЕРНУЛСЯ',`${e.name} · за голову ${bntOf(e)}`,3);try{rivalArrive(e)}catch(_){}CITY.retHunt={id:e.id,at:CITY.abs+rnd(...BOUNTY_HUNT_MS),n:0};out.push(`${e.name} ${gw(e,'вернулся','вернулась')}`)});
 CITY.dodgeRun=0;
 if(--CITY.awayIn<=0){CITY.awayIn=Math.round(rnd(...BOUNTY_AWAY_EVERY));const c=E.filter(e=>!e.isMe&&e.data&&!e.data.noFight&&BNT(wsOf(e))&&!(duel&&duel.opp===e)&&!(BOUT&&(BOUT.a===e||BOUT.b===e)));
  if(c.length){const e=pick(c);e.away=true;e.busy=true;e.tx=null;e.x=-400;e.y=760;e.bub.classList.remove('on')}}
 return out.join(' · ')});
/* «ВЕРНУЛСЯ»: игрок, которого не было ночь, заходит с выросшей наградой */
NIGHTH.push(dt=>{const s=SS(me);if(s.ret&&started&&onPlaza(me)&&!duel){s.ret=0;const b=bntOf(me);if(b)announce('ВЕРНУЛСЯ',`${me.name} · за голову ${b}`,3)}
 /* отказы: каждые 2 подряд за ночь = +10% */
 const dd=ST.dodge||0;if(dd>CITY.dodgeSeen){CITY.dodgeRun+=dd-CITY.dodgeSeen;CITY.dodgeSeen=dd;while(CITY.dodgeRun>=2){CITY.dodgeRun-=2;if(BNT(wsOf(me))){bGrow(me,BOUNTY_DODGE2);meCard();toast(`Два отказа подряд. За твою голову уже ${bntOf(me)}.`,3800)}}}
 const R2=CITY.retHunt;if(R2&&CITY.abs>=R2.at){const t=byId(R2.id);if(!t||!bntOf(t)||R2.n>=2){CITY.retHunt=null;return}const c=E.filter(e=>e!==t&&freeNPC(e));
  if(!c.length||!freeNPC(t)||duel){R2.at=CITY.abs+20e3;return}const h=pick(c);if(npcBout(h,t,{bounty:1,say:`За тебя дают ${bntOf(t)}. Выходи.`})){R2.n++;R2.at=CITY.abs+rnd(...BOUNTY_HUNT_MS)}else R2.at=CITY.abs+20e3}});
/* бой NPC с наградой: победитель забирает её */
RESH.push((w,l,m,draw,d)=>{if(d||draw||!m.bounty||w.isMe)return;const b=bntOf(l);if(b){w.purse=purse(w)+b;setTimeout(()=>announce('НАГРАДА СНЯТА',`${w.name} забирает ${b} за ${l.name}`,2),1500)}});
/* тех, кто пропал, нет на площади */
{const _op=onPlaza;onPlaza=function(e){return e.away?false:_op(e)}}
{const _fn=freeNPC;freeNPC=function(e){return!!e&&!e.away&&_fn(e)}}
{const _cc=chronCands;chronCands=function(){return _cc().filter(e=>!e.away)}}
{const _tr=trail;trail=function(by,of,full){if(by&&by.away)return;return _tr(by,of,full)}}
/* где это видно */
SPOTH.push(e=>{const k=bmul(e);if(k<=1.001||!BNT(wsOf(e)))return null;return[`Награда выросла ×${k.toFixed(2).replace('.',',')} · ${gw(e,'пропадал','пропадала')} с серией`,'rgba(241,211,154,.85)']});
function idleLines(e,L){const h=SS(e).hid;if(h)L.push(`${gw(e,'Пропадал','Пропадала')} с серией: ${h} ${plural(h,'раз','раза','раз')}.`)}
{const _ml=meLines;meLines=function(){const L=_ml();idleLines(me,L);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e)idleLines(e,L);return L}}
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
