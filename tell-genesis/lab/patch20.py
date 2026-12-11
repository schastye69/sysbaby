# patch20: ТЗ-2 · 2 — Заклятые враги. After RIVAL_FIGHTS fights between two people the rivalry becomes official.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch20' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var RIVAL_FIGHTS=10,RIVAL_NEAR_M=6,RIVAL_CALL_AT=[.15,.6],RIVAL_CROWD_MS=1100,RIVAL_COL='#ff8f7a';
/*TUNE-END*/""")

JS=r"""
/* ---------- patch20: ЗАКЛЯТЫЕ ВРАГИ ---------- */
/* все бои пары за всё время; счёт за сезон — отдельно */
CITY.pairs={};CITY.rivCall={};
function pk(a,b){return[key(a),key(b)].sort().join('|')}
function PR(a,b){const k=pk(a,b);return CITY.pairs[k]||(CITY.pairs[k]={n:0,w:{},s:{},last:0,rival:false})}
function rivals(a,b){const p=CITY.pairs[pk(a,b)];return!!(p&&p.rival)}
function rivalsOf(e){const k=key(e),L=[];for(const id in CITY.pairs){const p=CITY.pairs[id];if(!p.rival)continue;const[a,b]=id.split('|');if(a===k||b===k){const o=byId(a===k?b:a);if(o)L.push({o,p})}}return L.sort((x,y)=>y.p.last-x.p.last)}
function score(e,o){const p=PR(e,o);return[p.w[key(e)]||0,p.w[key(o)]||0]}
function nm(e){return e.isMe?me.name:e.name}
function scoreTxt(a,b){let[x,y]=score(a,b);if(y>x){[a,b]=[b,a];[x,y]=[y,x]}return`${nm(a)} ${x} : ${y} ${nm(b)}`}
/* Весна и Kaito — заклятые враги с самого начала: история уже есть в репликах */
(function(){const p=PR(byId('vesna'),byId('kaito'));p.n=14;p.w={kaito:9,vesna:5};p.s={2:{kaito:2,vesna:1}};p.rival=true;p.last=-1})();
RESH.push((w,l,m,draw)=>{const p=PR(w,l),was=p.rival;p.n++;p.last=CITY.abs;if(!draw){p.w[key(w)]=(p.w[key(w)]||0)+1;const S=p.s[CITY.season.n]||(p.s[CITY.season.n]={});S[key(w)]=(S[key(w)]||0)+1}
 const late=w.isMe||l.isMe?0:1600;
 if(!was&&p.n>=RIVAL_FIGHTS){p.rival=true;setTimeout(()=>announce('ЗАКЛЯТЫЕ ВРАГИ',`${nm(w)} и ${nm(l)} · ${scoreTxt(w,l)}`,3),late);if(m.notes&&(w.isMe||l.isMe))m.notes.push(`${p.n}-й бой между вами. Теперь вы заклятые враги: счёт виден над головами, бои идут в Хронику.`)}
 else if(was)setTimeout(()=>announce('ЗАКЛЯТЫЕ ВРАГИ',scoreTxt(w,l),2),late)});
/* над обоими, когда они ближе RIVAL_NEAR_M метров, — общий счёт */
TAGH.push(e=>{if(!onPlaza(e)||e.away)return null;const r=rivalsOf(e).find(x=>onPlaza(x.o)&&!x.o.away&&wdist(e,x.o)<RIVAL_NEAR_M);return r?[scoreTxt(e,r.o),RIVAL_COL]:null});
SPOTH.push(e=>{const r=rivalsOf(e)[0];if(!r)return null;const[x,y]=score(e,r.o);return[`Заклятый враг: ${r.o.isMe?'ты':esc(r.o.name)} · ${x} : ${y}`,RIVAL_COL]});
DOSH.push(e=>{const L=rivalsOf(e);if(!L.length)return null;return`<ul class="tl rd"><li style="border-left-color:${RIVAL_COL}!important">Заклятые враги: ${L.map(r=>{const[x,y]=score(e,r.o);return`${esc(r.o.isMe?'ты':r.o.name)} (${x}:${y})`}).join(', ')}</li></ul>`});
BIZH.push(e=>rivals(e,me));
/* «Kaito здесь»: заклятый враг на площади, когда ты заходишь */
function rivalHere(){if(!started)return;const L=rivalsOf(me).filter(r=>!r.o.away).map(r=>r.o.name);if(L.length)toast(`${L.join(', ')} ${L.length>1?'здесь':'здесь'}`,3200)}
function rivalArrive(e){if(started&&onPlaza(me)&&rivals(e,me))toast(`${e.name} здесь`,3200)}
$('#enter').addEventListener('click',()=>setTimeout(rivalHere,2500));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(rivalHere,600)});
/* бой заклятых врагов: площадь смотрит вдвое громче */
setInterval(()=>{const d=duel;if(!d||!$('#fight').classList.contains('on')||!rivals(me,d.opp)||(d.m&&d.m.dark))return;const w=E.filter(e=>!e.isMe&&e!==d.opp&&!e.away);if(w.length)say(pick(w),pick(['Опять они.','Заклятые!','Счёт, счёт!','Давно ждали.','Ну наконец.',...REACT]),1500)},RIVAL_CROWD_MS);
{const _cr=crowd;crowd=function(L){_cr(L);if(duel&&rivals(me,duel.opp))setTimeout(()=>_cr(L),700)}}
/* конец сезона: кто ведёт в счёте за сезон, тот «взял сезон» */
SEASONH.push((L,n)=>{for(const id in CITY.pairs){const p=CITY.pairs[id];if(!p.rival||!p.s[n])continue;const[a,b]=id.split('|').map(byId),x=p.s[n][key(a)]||0,y=p.s[n][key(b)]||0;if(x===y)continue;const W=x>y?a:b,Lo=x>y?b:a;
 honor(W,`${gw(W,'Взял','Взяла')} сезон ${rom(n)}: ${nm(W)} ${Math.max(x,y)} : ${Math.min(x,y)} ${nm(Lo)}.`)}});
SEASONT.push(e=>rivalsOf(e).map(r=>'заклятый враг '+nm(r.o)));
/* NPC — заклятый враг игрока — вызывает не реже раза за ночь */
NIGHTH.push(dt=>{const n=CITY.night,C=CITY.rivCall[n]||(CITY.rivCall[n]={});for(const r of rivalsOf(me)){const h=r.o,k=h.id;if(h.isMe||C[k]==='done')continue;
  if(!C[k])C[k]=CITY.abs-CITY.t+NIGHT_MS*rnd(...RIVAL_CALL_AT);if(CITY.abs<C[k])continue;
  if(((CITY.pairN[n]||{})[pk(h,me)]||0)>0){C[k]='done';continue}
  const[x,y]=score(h,me),ok5=npcCall(h,{sub:'заклятый враг · вызывает',say1:pick(['Эй. Ты.','Вот и ты.']),say2:`${x} : ${y}. Продолжим?`,stake:Math.min(25,WALLET,purse(h)),stakes:[0,10,25,50],
   lines:[['Счёт',`${h.name} ${x} : ${y} ${me.name}`]],note:'Можно уклониться — в досье появится «уклонился», его увидят все.',m:{why:'Заклятый враг.'},refuse:()=>{ST.dodge=(ST.dodge||0)+1;say(h,'Сбежал. Так и запишем.',2600)},fail:()=>{C[k]=CITY.abs+30e3}});
  C[k]=ok5?'done':CITY.abs+20e3;break}});
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
