# patch15: mechanic 3 — Долг чести. A fight with no stake "в долг": the loser owes the winner one fight
# that cannot be refused, for DEBT_DAYS nights. Also: a call context registry (ВЗЫСКАТЬ, later ХРОНИКА).
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch15' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var DEBT_DAYS=7,DEBT_GRACE=2,DEBT_MAX=2,DEBT_LOW=25,DEBT_COLLECT_NIGHTS=3,DEBT_ADD_P=.3;
var DEBT_P={vesna:.8,kaito:.5,mei:.7,lucia:.9,oskar:1,amara:0};   /* готовность NPC драться в долг */
/*TUNE-END*/""")

CSS=r"""<style>/* patch15 */
.tl.rd li.dbt{border-left-color:rgba(255,154,122,.55)!important}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch15: ДОЛГ ЧЕСТИ ---------- */
/* Вызов может прийти с особым смыслом: взыскать долг, бой Хроники. Первый подходящий контекст побеждает. */
var CALLX=[];
function callCtx(e){for(const f of CALLX){const c=f(e);if(c)return c}return null}
$('#sCall').onclick=()=>{const e=SPOT;if(!e||e.data.noFight)return;closeSpot();if(!canFight()||e.inj)return openDos(e);openTerms(e,callCtx(e)||undefined)};
{const _os=openSpot;openSpot=function(e){_os(e);const c=callCtx(e),b=$('#sCall');if(c&&c.btn&&!b.disabled)b.textContent=c.btn}}
DOSH.push(e=>{const c=callCtx(e),b=$('#dCall');if(!b||e.isMe)return null;if(c&&c.btn)b.textContent=c.btn[0]+c.btn.slice(1).toLowerCase();b.onclick=()=>{if(!canFight()||e.inj)return openDos(e);$('#dos').classList.remove('on');openTerms(e,c||undefined)};return null});

CITY.debts=[];let DEBTN=0;
function openDebts(e){return CITY.debts.filter(d=>!d.done&&d.debtor===key(e))}
function owes(a,b){return CITY.debts.find(d=>!d.done&&d.debtor===key(a)&&d.creditor===key(b))}
function nightsLeft(d){return Math.max(0,d.until-CITY.night+1)}
function nl(n){return`${n} ${plural(n,'ночь','ночи','ночей')}`}
TOPT.push({k:'debt',
 avail:e=>(WALLET<DEBT_LOW||!!(me.inj&&me.inj.used.pk))&&!newbie(e)&&openDebts(me).length<DEBT_MAX&&!owes(me,e)&&!owes(e,me),
 label:e=>'В ДОЛГ',big:e=>'ДОЛГ',small:e=>'без ставки · проигравший должен бой',sub:e=>'Проигравший должен победителю один бой',
 note:e=>`Проиграешь — ${DEBT_DAYS} ночей ${e.name} может один раз вызвать тебя, и отказаться будет нельзя. Удвоения нет. Должным можно быть не больше чем ${DEBT_MAX} людям.`,
 go:e=>'Драться в долг',m:e=>({debt:true,nodbl:true,tag:'ДОЛГ',tagSub:'проигравший должен бой',why:'Бой в долг.',callSay:'В долг. Проиграю — должен.'}),
 consent:(e,m)=>{if(openDebts(e).length>=DEBT_MAX)return'Я и так в долгах.';return Math.random()<(DEBT_P[e.id]??.5)?null:'В долг не дерусь.'}});
CALLX.push(e=>{const d=owes(e,me);if(!d)return null;return{btn:'ВЗЫСКАТЬ',title:`Долг: ${e.name}`,sub:`${e.name} ${gw(e,'должен','должна')} тебе бой · отказаться нельзя`,stake:0,free:true,
 note:'Долг закроется этим боем, чем бы он ни кончился. Ставку можно добавить.',go:'Взыскать',m:{collect:d.id,why:'Возврат долга.'}}});
RESH.push((w,l,m,draw)=>{
 if(m.collect){const d=CITY.debts.find(x=>x.id===m.collect);if(d&&!d.done){d.done='paid';const db=byId(d.debtor),cr=byId(d.creditor),s=SS(db);s.debtPaid=(s.debtPaid||0)+1;
  announce('ДОЛГ ВОЗВРАЩЁН',`${db.name} и ${cr.name} в расчёте`,1);m.notes&&m.notes.push(`Долг закрыт: ${db.isMe?'ты':db.name} и ${cr.isMe?'ты':cr.name} в расчёте.`)}return}
 if(!m.debt)return;[w,l].forEach(x=>{const s=SS(x);s.debtFights=(s.debtFights||0)+1});if(draw){m.notes&&m.notes.push('Ничья — долга нет.');return}
 const d={id:++DEBTN,debtor:key(l),creditor:key(w),from:CITY.night,until:CITY.night+DEBT_DAYS-1,tries:0,absent:{},done:false,
  at:CITY.abs+Math.max(2*60e3,rnd(.1,DEBT_COLLECT_NIGHTS)*NIGHT_MS)};CITY.debts.push(d);
 if(l.isMe)m.notes&&m.notes.push(`Ты должен ${w.name} бой. ${DEBT_DAYS} ночей ${w.name} может вызвать тебя — отказаться нельзя.`);
 else m.notes&&m.notes.push(`${l.name} ${gw(l,'должен','должна')} тебе бой. Взыскать можно ${DEBT_DAYS} ночей — в Прожекторе «Взыскать».`)});
/* кредитор-NPC сам приходит за долгом */
NIGHTH.push(dt=>{for(const d of CITY.debts){if(d.done||d.debtor!=='me'||CITY.abs<d.at)continue;const cr=byId(d.creditor);
  if(!onPlaza(me)){d.tries++;d.absent[CITY.night]=1;d.at=CITY.abs-CITY.t+NIGHT_MS+rnd(.1,.5)*NIGHT_MS;continue}
  if(!freeNPC(cr)){d.at=CITY.abs+20e3;continue}
  const add=Math.random()<DEBT_ADD_P?Math.min(25,WALLET,purse(cr)):0;
  const ok2=npcCall(cr,{sub:'пришёл за долгом',noRefuse:true,say1:'Эй. Помнишь?',say2:'Ты должен мне бой. Сейчас.',stake:0,stakes:add?[0,add]:null,
   lines:[['Долг',`бой · осталось ${nl(nightsLeft(d))}`]],note:add?`${cr.name} предлагает ставку ${add}. Можно согласиться или драться без ставки. Отказаться от боя нельзя.`:'Отказаться нельзя. Бой без ставки закроет долг, чем бы он ни кончился.',
   m:{collect:d.id,why:'Возврат долга.'},fail:()=>{d.at=CITY.abs+60e3}});
  if(ok2){d.tries++;d.at=Infinity}else d.at=CITY.abs+15e3;break}});
DAWNH.push(()=>{for(const d of CITY.debts){if(d.done)continue;const db=byId(d.debtor),cr=byId(d.creditor);
  let run=0,mx=0;for(let n=d.from;n<CITY.night;n++){if(d.absent[n]){run++;mx=Math.max(mx,run)}else run=0}
  if(mx>DEBT_GRACE||(CITY.night>d.until&&d.tries>0)){d.done='unpaid';const s=SS(db);(s.unpaid=s.unpaid||[]).push(cr.name);announce('ДОЛГ НЕ ВОЗВРАЩЁН',`${db.name} · ${cr.name}`,3)}
  else if(CITY.night>d.until)d.done='lapsed';
  else if(d.debtor==='me'&&d.at===Infinity)d.at=CITY.abs+rnd(.1,.6)*NIGHT_MS}return''});
BIZH.push(e=>!!owes(e,me)||!!owes(me,e));
TAGH.push(e=>{const D=openDebts(e);if(!D.length)return null;return D.map(d=>{const c=byId(d.creditor);return[gw(e,'должен ','должна ')+(c.isMe&&!e.isMe?'тебе':c.name),'rgba(255,170,140,.9)',1,'chain']})});
SPOTH.push(e=>{const L=openDebts(e).map(d=>{const c=byId(d.creditor);return[`${gw(e,'Должен','Должна')} ${c.isMe?'тебе':esc(c.name)} · осталось ${nl(nightsLeft(d))}`,'rgba(255,170,140,.9)']});
 const o=owes(me,e);if(o)L.push([`Ты должен ${esc(e.name)} · осталось ${nl(nightsLeft(o))}`,'rgba(255,170,140,.9)']);return L.length?L:null});
DOSH.push(e=>{const L=[];openDebts(e).forEach(d=>{const c=byId(d.creditor);L.push(`${gw(e,'Должен','Должна')} ${c.isMe?'тебе':c.name} бой · осталось ${nl(nightsLeft(d))}`)});
 if(e.isMe)CITY.debts.filter(d=>!d.done&&d.creditor==='me').forEach(d=>L.push(`${byId(d.debtor).name} ${gw(byId(d.debtor),'должен','должна')} тебе бой · осталось ${nl(nightsLeft(d))}`));
 return L.length?`<div class="lab"><span>Долги чести</span><span></span></div><ul class="tl rd">${L.map(x=>`<li class="dbt">${esc(x)}</li>`).join('')}</ul>`:null});
var DEBT_HAB={oskar:{debtFights:3,debtPaid:2},lucia:{debtFights:1,debtPaid:1}};
function debtLines(e,L){const s=Object.assign({},DEBT_HAB[e.id]||{},SS(e));if(s.debtFights)L.push('Дерётся в долг.');const u=(s.unpaid||[]).length;
 if(s.debtPaid&&!u)L.push('Возвращает долги.');if(u){L.push(`Не вернул долг: ${u}.`);s.unpaid.forEach(n=>L.push(`Не вернул долг ${n}.`))}}
{const _ml=meLines;meLines=function(){const L=_ml();debtLines(me,L);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e)debtLines(e,L);return L}}
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
