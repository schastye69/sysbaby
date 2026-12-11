# patch16: mechanic 4 — Заказ. Pay tokens anonymously so that someone beats a given person before dawn.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch16' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var CONTRACT_STAKES=[25,50,100],CONTRACT_REFUND=.5,CONTRACT_NPC_P=.4,CONTRACT_HUNT_MS=[60e3,150e3],CONTRACT_BOUT_MS=[40e3,120e3],CONTRACT_CITY_P=.5;
/*TUNE-END*/""")
R('<button id="sX">МИМО</button>','<button id="sOrd">ЗАКАЗАТЬ</button><button id="sX">МИМО</button>')

CSS=r"""<style>/* patch16 */
#spot .sb button{width:min(170px,23.5vw)}
@media (max-width:760px){#spot .sb button{letter-spacing:.26em}}
#dos .buy{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:6px}
#dos .buy span{font:300 13.5px/1.6 Inter,sans-serif;color:#ff9a86}
#dos .buy button{background:none;border:0;border-top:1px solid #f1d39a;padding:10px 0 0;font:500 10px Inter,sans-serif;letter-spacing:.34em;color:#f1d39a;cursor:pointer}
#dos .buy button:disabled{color:rgba(242,236,226,.3);border-top-color:rgba(242,236,226,.12);cursor:default}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch16: ЗАКАЗ ---------- */
/* Кто заказал — не хранится нигде, кроме самого заказа, и не показывается ни в одном окне. */
CITY.contracts=[];CITY.cHunt={};CITY.cHuntMe=rnd(...CONTRACT_HUNT_MS);
function bounty2(e){return CITY.contracts.filter(c=>c.target===key(e)).reduce((a,c)=>a+c.amt,0)}
function canOrder(e){return!!e&&!e.isMe&&!newbie(e)&&!(e.house!=='none'&&e.house===me.house)}
function placeOrder(by,e,amt){CITY.contracts.push({target:key(e),amt,by:key(by),night:CITY.night});const s=SS(e);s.ordered=(s.ordered||0)+1;
 announce('ЗАКАЗ',`За ${e.name} дают ${bounty2(e)}`,2);if(e.isMe)meCard();if(e.isMe)setTimeout(()=>toast(`Тебя заказали · ${bounty2(e)}`,4500),600);else if(!CITY.cHunt[e.id])CITY.cHunt[e.id]=CITY.abs+rnd(...CONTRACT_BOUT_MS)}
function openOrder(e){closeSpot();const t=$('#terms'),opts=CONTRACT_STAKES.filter(v=>v<=WALLET);let st=opts.includes(50)?50:opts[opts.length-1]||0;
 const r=()=>{const cur=bounty2(e);t.innerHTML=`<h3>Заказ: ${esc(e.name)}</h3><p class="sub">Анонимно · до рассвета</p>
 <div class="stk"><b>${st}</b><small>${st?'жетонов · списываются сразу':'жетонов не хватает'}</small></div>
 ${opts.length?`<div class="stkr">${opts.map(v=>`<button class="sv${v===st?' sel':''}" data-v="${v}">${v}</button>`).join('')}</div>`:''}
 ${cur?`<div class="lab bt"><span>Уже заказан</span><span>${cur}</span></div>`:''}${BNT(e.ws||0)?`<div class="lab bt"><span>Награда за голову</span><span>+${BNT(e.ws||0)}</span></div>`:''}
 <p class="note">Кто первым победит ${esc(e.name)} до рассвета — заберёт сумму. Не выполнят — тебе вернётся ${Math.round(CONTRACT_REFUND*100)}%, остальное забирает город. Кто заказал, не узнает никто, даже ${esc(e.name)}.</p>
 <div class="btns"><button class="go" id="tGo"${st?'':' disabled'}>Заказать${st?' · '+st:''}</button><button class="b" id="tX">Отмена</button></div>`;
  t.querySelectorAll('.sv').forEach(x=>x.onclick=()=>{st=+x.dataset.v;try{tick()}catch(_){}r()});$('#tX').onclick=()=>t.classList.remove('on');
  $('#tGo').onclick=()=>{if(!st||WALLET<st)return;WALLET-=st;meCard();t.classList.remove('on');sfx('coin');placeOrder(me,e,st);toast(`Заказ принят. За ${e.name} дают ${bounty2(e)}.`,3500)}};r();t.classList.add('on')}
$('#sOrd').onclick=()=>{const e=SPOT;if(canOrder(e))openOrder(e)};
{const _os=openSpot;openSpot=function(e){_os(e);const b=$('#sOrd'),ok3=canOrder(e)&&WALLET>=CONTRACT_STAKES[0];b.disabled=!ok3;b.title=newbie(e)?'Новичка заказать нельзя':''}}
RESH.push((w,l,m,draw)=>{if(draw)return;const amt=bounty2(l);if(!amt)return;CITY.contracts=CITY.contracts.filter(c=>c.target!==key(l));delete CITY.cHunt[l.id];
 const s=SS(w);s.contractsDone=(s.contractsDone||0)+1;if(w.isMe){WALLET+=amt;meCard();m.pay&&m.pay.push([`Заказ · ${l.name}`,amt])}else{w.purse=purse(w)+amt;if(l.isMe)m.notes&&m.notes.push(`${w.name} забирает и заказ на тебя: ${amt}.`)}
 setTimeout(()=>announce('ЗАКАЗ ВЫПОЛНЕН',`${w.name} забирает ${amt} за ${l.name}`,2),w.isMe||l.isMe?0:1500)});
/* побил NPC — он может заказать тебя */
RESH.push((w,l,m,draw)=>{if(draw||!w.isMe||l.isMe||!l.data||newbie(me))return;if(Math.random()>=CONTRACT_NPC_P)return;const a=[50,25].find(v=>v<=purse(l));if(!a)return;l.purse-=a;setTimeout(()=>placeOrder(l,me,a),7000)});
DAWNH.push(()=>{if(!CITY.contracts.length)return'';CITY.contracts.forEach(c=>{const by=byId(c.by),back=Math.round(c.amt*CONTRACT_REFUND);if(!by)return;if(by.isMe){WALLET+=back;meCard();setTimeout(()=>toast(`Заказ не выполнен. Вернулось ${back}.`,4000),4800)}else by.purse=purse(by)+back});
 CITY.contracts=[];CITY.cHunt={};return'Невыполненные заказы сняты'});
DAWNH.push(()=>{if(Math.random()<CONTRACT_CITY_P)setTimeout(cityOrder,rnd(20e3,60e3));return''});
function cityOrder(){const c=E.filter(e=>!e.isMe&&e.data&&canOrder(e)&&!e.inj);if(c.length<2)return;const t=pick(c),by=pick(E.filter(e=>!e.isMe&&e.data&&e!==t)),a=pick([25,50]);if(purse(by)<a)return;by.purse-=a;placeOrder(by,t,a)}
setTimeout(()=>{if(Math.random()<CONTRACT_CITY_P)cityOrder()},rnd(90e3,180e3));
/* заказанного NPC вызывают другие; на заказанного игрока охотятся — слабые чаще */
NIGHTH.push(dt=>{for(const id in CITY.cHunt){if(CITY.abs<CITY.cHunt[id])continue;const t=byId(id);if(!bounty2(t)){delete CITY.cHunt[id];continue}
  const ob=CITY.contracts.filter(c=>c.target===id).map(c=>c.by),c=E.filter(e=>e!==t&&freeNPC(e)&&!ob.includes(e.id));if(!freeNPC(t)||!c.length||duel){CITY.cHunt[id]=CITY.abs+20e3;continue}
  const h=c.sort((a,b)=>bStr(a)-bStr(b))[Math.random()<.6?0:Math.floor(Math.random()*c.length)];if(npcBout(h,t,{contract:1,say:`За тебя дают ${bounty2(t)}. Выходи.`}))CITY.cHunt[id]=CITY.abs+rnd(...CONTRACT_BOUT_MS);else CITY.cHunt[id]=CITY.abs+20e3;break}
 const amt=bounty2(me);if(!amt)return;CITY.cHuntMe-=dt;if(CITY.cHuntMe>0)return;CITY.cHuntMe=rnd(...CONTRACT_HUNT_MS);
 const ob=CITY.contracts.filter(c=>c.target==='me').map(c=>c.by),c=E.filter(e=>freeNPC(e)&&!ob.includes(e.id));if(!c.length)return;const w=c.map(e=>1/bStr(e)**2);let r=Math.random()*w.reduce((a,b)=>a+b,0),i=0;for(;i<w.length-1;i++){r-=w[i];if(r<=0)break}const h=c[i];
 if(!npcCall(h,{sub:'вызывает тебя · заказ',say2:`За тебя дают ${amt}. Заберу.`,stake:Math.min(25,WALLET,purse(h)),lines:[['За тебя дают',String(amt),'bt']],
  note:`Проиграешь — заказ уйдёт к ${h.name}. Уклонишься — в досье появится «уклонился».`,m:{why:'Охота по заказу.'},refuse:()=>{ST.dodge=(ST.dodge||0)+1;say(h,'Так и запишем.',2600)}}))CITY.cHuntMe=20e3});
TAGH.push(e=>{const a=bounty2(e);return a?['◆ ЗАКАЗАН · '+a,'#ff9a86']:null});
SPOTH.push(e=>{const a=bounty2(e);return a?[`Заказан · ${a}`,'#ff9a86']:null});
DOSH.push(e=>{const a=bounty2(e);if(!a)return null;if(!e.isMe)return`<ul class="tl rd"><li class="dbt">Заказан · ${a}. Кто победит до рассвета — заберёт.</li></ul>`;
 return{h:`<div class="lab"><span>Заказ</span><span></span></div><div class="buy"><span>Тебя заказали · ${a}</span><button id="dBuy"${WALLET<a?' disabled':''}>Выкупить · ${a}</button></div>`,
  bind:()=>{$('#dBuy').onclick=()=>{const v=bounty2(me);if(WALLET<v)return;WALLET-=v;CITY.contracts=CITY.contracts.filter(c=>c.target!=='me');meCard();sfx('coin');toast(`Заказ снят. Заплачено ${v}.`,3500);openDos(me)}}}});
{const _mc=meCard;meCard=function(){_mc();const a=bounty2(me);if(a)$('#meS').textContent+=' · заказан '+a}}
function contractLines(e,L){const s=SS(e);if(s.ordered)L.push(`Заказывали: ${s.ordered} ${plural(s.ordered,'раз','раза','раз')}.`);if(s.contractsDone)L.push(`Выполнил заказов: ${s.contractsDone}.`)}
{const _ml=meLines;meLines=function(){const L=_ml();contractLines(me,L);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e)contractLines(e,L);return L}}
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
