# patch11: dead buttons fixed; walk up to the camera; token stake + doubling cube in the fight;
# automatic bounty on streaks (spotlight, name tags, terms, payout); hunters come for your head;
# the city announcer; payout roll-up. Tricks: Riot (shutdown bounty, announcer), Rockstar (bounty hunters
# come to you), Valve (slowing reveal of the win), backgammon doubling cube.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch11' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
# ---- dead buttons ----
R('id="bPush" title="F" disabled>','id="bPush" title="F">')
R('bp.disabled=!t||!!me.shv||!!me.stg;',"bp.classList.toggle('off',!t||!!me.shv||!!me.stg);")
R("$('#bRun').disabled=LIMP();$('#bRun').style.opacity=LIMP()?.4:1;","$('#bRun').classList.toggle('off',LIMP());")
R("$('#bUmb').disabled=!me.look.umb;$('#bUmb').style.opacity=me.look.umb?1:.4","$('#bUmb').style.display=me.look.umb?'':'none'")
R("$('#bRun').onclick=()=>{run=!run;syncB()};","$('#bRun').onclick=()=>{if(LIMP()){toast('С травмой ноги не побежишь — только шагом.');return}run=!run;syncB()};")
# ---- walk right up to the camera ----
R('if(x<20||x>IW-20||y<630||y>848)return false;','if(x<20||x>IW-20||y<630||y>930)return false;')
R('ty=cl(y,632,846)','ty=cl(y,632,928)')
# ---- Kaito fights: the bounty target must be reachable ----
R("ai:{sw:[.2,.2,.2,.2,.2]},noFight:'Не принимает вызовы до пятницы: готовится к титульному бою.',recent:['Держит титул «Ключ площади» 19 дней.']",
  "ai:{sw:[.3,.26,.14,.13,.17],switchOnHit:true},recent:['Держит титул «Ключ площади» 19 дней. 11 побед подряд.','За его голову город платит 310.']")
R('Ставка — цвета Дома до утра.','Банк — 80 жетонов.')
# ---- markup ----
R('<div id="ffoc"></div>','<div id="ffoc"></div><div id="fdim"></div>')
R('<div id="fbig"></div></div>','<div id="fbig"></div><div id="fpot"><small>БАНК</small><b id="fpotN">0</b><span class="cb" id="fpotC"></span><button id="fdbl"><span>УДВОИТЬ</span><em></em></button></div><div id="fdec"></div></div>')
R('<div class="toast" id="toast" style="opacity:0"></div>','<div class="toast" id="toast" style="opacity:0"></div><div id="ann"></div>')
# ---- terms: a stake in tokens ----
a=s.find('function openTerms(e){');b=s.find("startDuel(e,s)}};r();t.classList.add('on')}",a)
assert a>0 and b>a
b+=len("startDuel(e,s)}};r();t.classList.add('on')}")
s=s[:a]+r"""function openTerms(e){const t=$('#terms'),cap=Math.max(0,Math.min(WALLET,purse(e))),opts=[10,25,50,100].filter(v=>v<=cap);if(cap>0&&!opts.includes(cap))opts.push(cap);let st=opts.includes(25)?25:(opts[opts.length-1]||0);const bt=BNT(e.ws||0);
 const r=()=>{t.innerHTML=`<h3>Вызов: ${esc(e.name)}</h3><p class="sub">Победитель забирает банк</p>
 <div class="stk"><b>${st}</b><small>${st?'твоя ставка · жетонов':'жетонов нет · бой без ставки'}</small></div>
 ${opts.length?`<div class="stkr">${opts.map(v=>`<button class="sv${v===st?' sel':''}" data-v="${v}">${[10,25,50,100].includes(v)?v:'ВСЁ'}</button>`).join('')}</div>`:''}
 <div class="lab"><span>Банк</span><span>${st*2}</span></div>${bt?`<div class="lab bt"><span>Награда за голову</span><span>+${bt}</span></div>`:''}
 <p class="note">В бою любой из вас может удвоить банк. Не принял удвоение — проиграл.</p>
 <div class="btns"><button class="go" id="tGo">Вызвать${st?' · '+st:''}</button><button class="b" id="tX">Отмена</button></div>`;
 t.querySelectorAll('.sv').forEach(x=>x.onclick=()=>{st=+x.dataset.v;try{tick()}catch(_){}r()});$('#tX').onclick=()=>t.classList.remove('on');$('#tGo').onclick=()=>{t.classList.remove('on');if(!canFight()||e.inj)return toast('Сейчас бой невозможен: травма.');startDuel(e,st)}};r();t.classList.add('on')}"""+s[b:]
# ---- duel: pot, cube, bounty ----
R('function startDuel(o,stake,forced){',"function startDuel(o,stake,forced){if(forced&&forced!=='hunt')stake=Math.max(0,Math.min(10,WALLET,purse(o)));stake=+stake||0;")
R("else{say(me,`Вызываю. Ставка: ${STAKES[stake][0].toLowerCase()}.`,3000);setTimeout(()=>say(o,'Принято. Площадь смотрит.',3000),1100)}",
  "else{say(me,stake?`Вызываю. На ${stake}.`:'Вызываю.',3000);setTimeout(()=>say(o,stake>=50?`${stake}? Принято. Площадь смотрит.`:'Принято.',3000),1100)}")
R("if(forced==='me'){say(me,'Сам напросился.'","if(forced==='hunt'){say(me,'Принимаю.',2500);setTimeout(()=>say(o,'Площадь, смотрите.',2500),900)}else if(forced==='me'){say(me,'Сам напросился.'")
R('myHitLast:false,busy:true};','myHitLast:false,busy:true};{const d=duel;d.base=stake;d.cube=1;d.pot=2*stake;d.cubeOwner=null;d.bnt=BNT(o.ws||0);d.myBnt=BNT(ST.ws||0);WALLET-=stake;o.purse=purse(o)-stake;meCard()}')
R("return endDuel();\n d.busy=false;renderFight();startTimer()}","return endDuel();\n d.busy=false;renderFight();if(!aiDouble())startTimer()}")
R("const d=duel,o=d.opp,res=d.hp[0]>d.hp[1]?'w':d.hp[0]<d.hp[1]?'l':'d';","const d=duel,o=d.opp,res=d.fold?(d.fold==='me'?'l':'w'):d.hp[0]>d.hp[1]?'w':d.hp[0]<d.hp[1]?'l':'d',PAY=settle(d,res);")
R("if(nl&&(!pl||nl[0]>pl[0]))setTimeout(()=>toast(`Серия ${ST.ws}: ${nl[1]}`,4200),3200);","if(nl&&(!pl||nl[0]>pl[0]))announce(nl[1].toUpperCase(),'за твою голову — '+BNT(ST.ws)+' жетонов',nl[0]);")
R("""<h3 style="font-size:34px">${res==='w'?'Победа':res==='l'?'Поражение':'Ничья'} · ${d.hp[0]} : ${d.hp[1]}</h3><p class="note" style="margin-top:2px">${d.forced?'Бой без вызова: ответ на толчок.':`Ставка: ${STAKES[d.stake][0].toLowerCase()}.`} Хроника записала бой.</p>""",
  """<h3 style="font-size:34px">${res==='w'?'Победа':res==='l'?'Поражение':'Ничья'}${d.fold?'':` · ${d.hp[0]} : ${d.hp[1]}`}</h3><p class="note" style="margin-top:2px">${d.fold==='opp'?esc(o.name)+' сдался на удвоении. ':d.fold==='me'?'Ты сдался на удвоении. ':d.forced==='hunt'?'Охота за головой. ':d.forced?'Бой без вызова: ответ на толчок. ':''}Хроника записала бой.</p>${payHTML(d,res,PAY,o)}""")
R("$('#duel').classList.add('on');","$('#duel').classList.add('on');payRoll();")
# ---- name tags carry the bounty ----
R("ctx.fillText(e.name,X+5,Y);","ctx.fillText(e.name,X+5,Y);{const bb=BNT(e.isMe?(ST.ws||0):(e.ws||0));if(bb){ctx.font='500 8.5px Inter,sans-serif';ctx.fillStyle='rgba(241,211,154,.95)';try{ctx.letterSpacing='2.5px'}catch(_){}ctx.fillText('НАГРАДА '+bb,X+3,Y+14);try{ctx.letterSpacing='0px'}catch(_){}ctx.font='300 11.5px Inter,sans-serif'}}")

CSS=r"""<style>/* patch11 */
#spot:not(.on){visibility:hidden;transition:opacity .45s ease,visibility 0s linear .45s}#spot.on{visibility:visible}
#spot:not(.on) .sb,#spot:not(.on) .sb *{pointer-events:none!important}
#bar .b.off{color:rgba(242,236,226,.26);border-top-color:rgba(242,236,226,.08)}
#terms .stk{margin:26px 0 4px}#terms .stk b{display:block;font:100 96px/1 Inter,sans-serif;letter-spacing:-.03em;color:#f1d39a;font-variant-numeric:tabular-nums}
#terms .stk small{display:block;margin-top:10px;font:500 9.5px Inter,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:rgba(242,236,226,.45)}
#terms .stkr{display:flex;margin:22px 0 8px}#terms .sv{flex:1;background:none;border:0;border-top:1px solid rgba(242,236,226,.14);padding:14px 0 2px;font:400 13px Inter,sans-serif;letter-spacing:.12em;color:rgba(242,236,226,.6);cursor:pointer}
#terms .sv.sel{color:#f1d39a;border-top-color:#f1d39a}
.lab.bt,.lab.bt span{color:#f1d39a!important}
#spot .bty{margin-top:14px;font:500 9.5px Inter,sans-serif;letter-spacing:.3em;color:#f1d39a}#spot .bty b{font:200 24px Inter,sans-serif;letter-spacing:0;margin-left:12px;vertical-align:-4px}
#fdim{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .6s ease;background:radial-gradient(ellipse at 50% 46%,rgba(0,0,0,.12),rgba(0,0,0,.82));backdrop-filter:blur(3px) saturate(.45);-webkit-backdrop-filter:blur(3px) saturate(.45)}
#fight.dbl #fdim{opacity:1}#fight.dbl .lb{height:13vh!important}#fight.dbl #fhint,#fight.dbl #ftm,#fight.dbl #fread,#fight.dbl #fpot{opacity:0!important}
#fpot{position:absolute;left:50%;top:calc(6.5vh + 116px);transform:translateX(-50%);text-align:center;pointer-events:none;z-index:24;transition:opacity .3s;text-shadow:0 1px 12px rgba(0,0,0,.8)}
#fpot.no{display:none}#fight.busy #fpot,#fpot.hid{opacity:0!important}#fpot.hid #fdbl{pointer-events:none!important}#fpot small{display:block;font:500 9px Inter,sans-serif;letter-spacing:.42em;color:rgba(242,236,226,.45)}
#fpot b{display:block;font:200 30px/1.15 Inter,sans-serif;color:#f1d39a;font-variant-numeric:tabular-nums}#fpot .cb{display:block;font:500 9px Inter,sans-serif;letter-spacing:.3em;color:#f1d39a;opacity:.8}
#fdbl{margin-top:12px;pointer-events:none;opacity:0;background:none;border:0;border-top:1px solid #f1d39a;padding:13px 16px 2px;font:500 10px Inter,sans-serif;letter-spacing:.36em;color:#f1d39a;cursor:pointer;transition:opacity .3s;white-space:nowrap}
#fdbl.on{opacity:1;pointer-events:auto}#fdbl em{font-style:normal;color:rgba(242,236,226,.6);margin-left:6px;letter-spacing:.12em}#fdbl em:before{content:"→ "}
#fdec{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,calc(100% - 48px));text-align:center;opacity:0;pointer-events:none;transition:opacity .35s;z-index:26;text-shadow:0 2px 20px rgba(0,0,0,.8)}
#fdec.on{opacity:1}#fdec.on.ask{pointer-events:auto}
#fdec .k{font:500 10px Inter,sans-serif;letter-spacing:.5em;color:#f1d39a;transition:all .3s}
#fdec.res .k{font:200 34px Inter,sans-serif;letter-spacing:.32em;margin-bottom:-6px}
#fdec b{display:block;font:100 clamp(88px,15vw,150px)/1 Inter,sans-serif;letter-spacing:-.03em;color:#f2ece2;margin:14px 0 8px;font-variant-numeric:tabular-nums}
#fdec.gold b,#fdec.gold .k{color:#f1d39a}#fdec.red b,#fdec.red .k{color:#ff8a77}
#fdec .s{font:300 13px/1.6 Inter,sans-serif;color:rgba(242,236,226,.7)}
#fdec .tl2{margin:18px auto 0;display:inline-block;font:500 10.5px 'IBM Plex Mono',monospace;letter-spacing:.08em;color:rgba(242,236,226,.62);border-left:1px solid #f1d39a;padding:3px 0 3px 12px;text-align:left}
#fdec .btns{display:none!important}#fdec.ask .btns{display:flex!important}
#fdec .tm{height:1px;background:rgba(242,236,226,.12);margin-top:20px;display:none}#fdec.ask .tm{display:block}#fdec .tm i{display:block;height:1px;background:#f1d39a;transform-origin:left}
#fdec.ask .tm i{animation:dtm 10s linear forwards}@keyframes dtm{from{transform:scaleX(1)}to{transform:scaleX(0)}}
#duel .pay{margin:28px 0 2px}#duel .pay small,#duel .bt2 small{display:block;text-transform:uppercase;font:500 9.5px Inter,sans-serif;letter-spacing:.3em;color:rgba(242,236,226,.45)}
#duel .pay b,#duel .bt2 b{display:block;font:100 76px/1.05 Inter,sans-serif;letter-spacing:-.02em;color:#f1d39a;font-variant-numeric:tabular-nums;transition:text-shadow .6s}
#duel .pay.l b{color:#ff8a77}#duel .pay.d b{color:#f2ece2}#duel .pay em{font:500 9.5px Inter,sans-serif;font-style:normal;letter-spacing:.3em;color:#f1d39a}
#duel b.done{text-shadow:0 0 28px rgba(241,211,154,.6)}#duel .pay.l b.done{text-shadow:0 0 22px rgba(255,120,100,.45)}
#duel .bt2{margin-top:16px;opacity:0;transition:opacity .4s}#duel .bt2.on{opacity:1}#duel .bt2 b{font-size:52px}
#ann{position:fixed;left:0;right:0;top:30%;z-index:9;text-align:center;pointer-events:none;opacity:0;color:#f2ece2;text-shadow:0 2px 30px rgba(0,0,0,.9)}
#ann small{display:block;font:500 10px Inter,sans-serif;letter-spacing:.6em;color:rgba(242,236,226,.55)}
#ann b{display:block;font:100 clamp(40px,8.5vw,112px)/1.05 Inter,sans-serif;letter-spacing:.3em;margin:18px 0 18px .3em}
#ann i{display:block;height:1px;width:min(420px,70vw);margin:0 auto;background:#f1d39a;transform:scaleX(0)}
#ann em{display:block;margin-top:16px;font:500 10.5px Inter,sans-serif;font-style:normal;letter-spacing:.42em;color:#f1d39a;text-transform:uppercase}
#ann.l2 b{color:#f6c590}#ann.l3 b{color:#ff9a86}
#ann.on{animation:annA 4.6s ease forwards}#ann.on b{animation:annB 4.6s cubic-bezier(.2,.7,.2,1) forwards}#ann.on i{animation:annI 4.6s cubic-bezier(.2,.7,.2,1) forwards}
@keyframes annA{0%{opacity:0}8%{opacity:1}82%{opacity:1}100%{opacity:0}}
@keyframes annB{0%{letter-spacing:.9em;filter:blur(10px)}30%{letter-spacing:.3em;filter:blur(0)}100%{letter-spacing:.26em}}
@keyframes annI{0%,10%{transform:scaleX(0)}40%{transform:scaleX(1)}100%{transform:scaleX(1)}}
body:has(#ann.on) .toast{opacity:0!important}
@media (max-width:760px){#fpot{top:calc(6.5vh + 112px)}#terms .stk b{font-size:76px}}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch11: банк, удвоение, награда за голову, охотники, голос города ---------- */
var PURSE0={vesna:240,kaito:560,mei:220,lucia:150,oskar:90,amara:160},BLUFF={vesna:.2,kaito:.38,mei:.12,lucia:.25,oskar:0,amara:.15},TAKE={vesna:.24,kaito:.14,mei:.22,lucia:.3,oskar:.38,amara:.26},DBH={};
function purse(e){if(e.purse==null)e.purse=PURSE0[e.id]??150;return e.purse}
function BNT(n){return n>=3?Math.round(10*n*(1+n/6)/5)*5:0}
function DBL(e){if(!DBH[e.id]){let h=0;for(const c of e.id)h=(h*31+c.charCodeAt(0))%97;const n=3+h%7;DBH[e.id]={n,b:Math.round(n*(BLUFF[e.id]??.15))}}return DBH[e.id]}
function hap2(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(_){}}
function sfx(k,u){const a=ac();if(!a)return;const t=a.currentTime;
 if(k==='boom'){tone(a,t,2.6,'sine',62,36,.75);nz(a,t,1.4,'lowpass',160,.7,.4);tone(a,t+.04,2.2,'sine',523,520,.035);tone(a,t+.04,2.2,'sine',784,781,.025)}
 else if(k==='coin'){const f=2500-(u||0)*700;tone(a,t,.05,'triangle',f,f*.96,.06)}
 else if(k==='land'){[392,523,659,784].forEach((f,i)=>tone(a,t+i*.06,1.5-i*.15,'sine',f,f*1.001,.08));nz(a,t,.3,'highpass',5000,.5,.05)}
 else if(k==='low'){tone(a,t,1.3,'sine',98,58,.45)}
 else if(k==='rise'){nz(a,t,1.5,'bandpass',300,1.5,.14,2400);tone(a,t,1.5,'sine',110,220,.12)}}
function pWin(side){const d=duel,diff=side==='me'?d.hp[0]-d.hp[1]:d.hp[1]-d.hp[0],r=Math.max(1,7-d.round);return 1/(1+Math.exp(-1.7*diff/(4.2*Math.sqrt(r))))}
function canDbl(){const d=duel;return !!(d&&d.base>0&&d.cube<8&&d.round<6&&WALLET>=d.base*d.cube&&purse(d.opp)>=d.base*d.cube)}
function settle(d,res){const o=d.opp;let gain=0,bt=0;
 if(res==='w'){gain=d.pot;bt=d.bnt||0;WALLET+=gain+bt}
 else if(res==='l'){o.purse=purse(o)+d.pot;bt=d.myBnt||0;o.purse+=bt}
 else{WALLET+=d.pot/2;o.purse=purse(o)+d.pot/2}
 meCard();return{gain,bt}}
function payHTML(d,res,P,o){if(!d.pot&&!P.bt)return'';const v=res==='w'?P.gain:res==='l'?-d.pot/2:d.pot/2;
 return `${d.pot?`<div class="pay ${res}"><small>${res==='w'?'Банк твой':res==='l'?'Потеряно':'Ставки вернулись'}</small><b data-to="${v}">0</b>${d.cube>1?`<em>КУБ ×${d.cube}</em>`:''}</div>`:''}
 ${res==='w'&&P.bt?`<div class="bt2"><small>НАГРАДА ЗА ГОЛОВУ · ${esc(o.name).toUpperCase()}</small><b data-to="${P.bt}">0</b></div>`:''}
 ${res==='l'&&P.bt?`<p class="note">${esc(o.name)} забирает и награду за твою голову: ${P.bt}.</p>`:''}`}
function rollUp(el,to,ms,done){const t0=performance.now(),neg=to<0,T=Math.abs(to);let last=-1,lt=0;
 (function f(now){const u=Math.min(1,(now-t0)/ms),k=1-Math.pow(1-u,3.4),v=Math.round(T*k);if(v!==last){el.textContent=(neg?'−':'+')+v;if(now-lt>40){sfx('coin',u);lt=now}last=v}
  if(u<1)requestAnimationFrame(f);else{el.classList.add('done');sfx(neg?'low':'land');hap2(neg?[90]:[20,40,70]);done&&done()}})(t0)}
function payRoll(){const p=$('#duel .pay b'),q=$('#duel .bt2 b');const go2=()=>{if(!q)return;q.parentElement.classList.add('on');setTimeout(()=>rollUp(q,+q.dataset.to,1500,()=>{sfx('boom');announce('НАГРАДА СНЯТА',$('#duel .bt2 small').textContent.replace('НАГРАДА ЗА ГОЛОВУ · ','')+' · +'+q.dataset.to,2)}),350)};
 if(p){const to=+p.dataset.to;setTimeout(()=>rollUp(p,to,Math.min(2600,900+Math.abs(to)*9),go2),500)}else go2()}
/* голос города */
var ANNQ=[],ANNB=0;function announce(t,sub,lv){ANNQ.push([t,sub,lv||1])}
setInterval(()=>{if(ANNB||!ANNQ.length||!started||duel||SPOT||document.querySelector('.panel.on:not(#intro)'))return;const [t,sub,lv]=ANNQ.shift();ANNB=1;const a=$('#ann');
 a.innerHTML=`<small>ХРОНИКА</small><b>${esc(t)}</b><i></i><em>${esc(sub)}</em>`;a.className='';void a.offsetWidth;a.className='on l'+lv;sfx('boom');hap2([40,70,110]);setTimeout(()=>{a.className='';ANNB=0},4700)},300);
$('#enter').addEventListener('click',()=>setTimeout(()=>{const k=E.find(e=>e.id==='kaito');if(k&&BNT(k.ws))announce('ВНЕ ЗАКОНА',`${k.name} · ${k.ws} побед подряд · награда ${BNT(k.ws)}`,3)},6500));
/* удвоение */
var HBT=null;function hb(on){clearInterval(HBT);if(on){const f=()=>{snd('beat');hap2([25,140,18])};f();HBT=setInterval(f,860)}}
function dblFX(on){$('#fight').classList.toggle('dbl',on);TS=on?.3:1;if(on)sfx('rise')}
function rollTo(el,from,to,ms){const t0=performance.now();(function f(n){const u=Math.min(1,(n-t0)/ms),v=Math.round(from+(to-from)*(1-Math.pow(1-u,3)));el.textContent=v;if(u<1)requestAnimationFrame(f)})(t0)}
function decShow(k,from,to,sub,tell,ask){const f=$('#fdec');f.className='';f.innerHTML=`<div class="k" id="fdK">${k}</div><b id="fdN">${from}</b><div class="s">${sub}</div>${tell?`<div class="tl2">${tell}</div>`:''}<div class="btns"><button class="go" id="fdA">Принять</button><button id="fdF">Сдаться</button></div><div class="tm"><i></i></div>`;
 void f.offsetWidth;f.className='on'+(ask?' ask':'');setTimeout(()=>rollTo($('#fdN'),from,to,900),350)}
function decResult(t,c){const f=$('#fdec');f.className='on res '+c;$('#fdK').textContent=t}
function decHide(){$('#fdec').className=''}
function crowd(L){const w=E.filter(e=>!e.isMe&&duel&&e!==duel.opp);w.sort(()=>Math.random()-.5).slice(0,2).forEach((e,i)=>setTimeout(()=>say(e,pick(L),1900),250+i*500))}
async function offerMine(){const d=duel;if(!d||d.busy||d.pend||!canDbl()||d.cubeOwner==='opp'||d.round<1)return;d.pend=1;d.busy=true;clearTimeout(tmr);renderFight();
 const o=d.opp,add=d.base*d.cube,np=d.pot*2,behind=pWin('me')<.45;ST.dbl=(ST.dbl||0)+1;if(behind)ST.dblB=(ST.dblB||0)+1;
 dblFX(true);hb(true);say(me,'Удваиваю.',1800);decShow('ТЫ УДВАИВАЕШЬ',d.pot,np,`${esc(o.name)} решает: играть на ${np} или сдаться и отдать ${d.pot/2}.`,'',false);setTimeout(()=>say(o,'…',1800),1100);
 await sleep(2300+Math.random()*1400);hb(false);if(duel!==d)return;
 const acc=pWin('opp')>(TAKE[o.id]??.25)-(behind?.14:0)+rnd(-.06,.06);
 if(acc){WALLET-=add;o.purse=purse(o)-add;d.cube*=2;d.pot=np;d.cubeOwner='opp';meCard();decResult('ПРИНЯТО','gold');snd('gong');hap2([60]);say(o,pick(['Принимаю.',`На ${np}. Давай.`,'Не испугаешь.']),2200);crowd(['Удвоили!',`Банк ${np}!`,'Ох, рискуют.','Вот это да.']);
  await sleep(1700);decHide();dblFX(false);d.pend=0;d.busy=false;renderFight();startTimer()}
 else{decResult('ОТКАЗ','red');snd('crowd');say(o,pick(['Не сегодня.','Забирай.','Сдаюсь.']),2400);crowd(['Сдался!','Струсил?','Ну и ну.']);await sleep(1700);decHide();dblFX(false);d.pend=0;d.fold='opp';endDuel()}}
function aiDouble(){const d=duel;if(!d||d.pend||!canDbl()||d.cubeOwner==='me'||d.round<1||d.round>5)return false;const o=d.opp,p=pWin('opp'),b=BLUFF[o.id]??.15;
 let go=false,bl=false;if(p>.74&&Math.random()<.7)go=true;else if(p<.5&&Math.random()<b*.5){go=true;bl=true}
 if(!go)return false;const D=DBL(o);offerTheirs(D);D.n++;if(bl)D.b++;return true}
async function offerTheirs(D){const d=duel,o=d.opp,add=d.base*d.cube,np=d.pot*2;d.pend=1;d.busy=true;clearTimeout(tmr);renderFight();dblFX(true);hb(true);
 say(o,pick(['Удваиваю.','Поднимем?','Ставлю вдвое.']),2200);
 decShow(`${esc(o.name).toUpperCase()} УДВАИВАЕТ`,d.pot,np,`Примешь — бой на ${np}. Сдашься — теряешь ${d.pot/2}, бой окончен.`,`досье · удваивала ${D.n} раз, без перевеса — ${D.b}`,true);
 const ch=await new Promise(res=>{$('#fdA').onclick=()=>res(1);$('#fdF').onclick=()=>res(0);d.decT=setTimeout(()=>res(1),10000)});clearTimeout(d.decT);hb(false);if(duel!==d)return;
 if(ch){WALLET-=add;o.purse=purse(o)-add;d.cube*=2;d.pot=np;d.cubeOwner='me';meCard();decResult('ПРИНЯТО','gold');snd('gong');hap2([60]);say(me,'Принимаю.',1800);crowd(['Принял!',`Банк ${np}!`,'Вот это нервы.']);
  await sleep(1500);decHide();dblFX(false);d.pend=0;d.busy=false;renderFight();startTimer()}
 else{decResult('СДАЛСЯ','red');snd('crowd');say(o,'Так и думала.',2200);await sleep(1500);decHide();dblFX(false);d.pend=0;d.fold='me';endDuel()}}
$('#fdbl').onclick=ev=>{ev.stopPropagation();offerMine()};
setInterval(()=>{const d=duel,p=$('#fpot');if(!p)return;if(!d||!d.pot){p.classList.add('no');return}p.classList.remove('no');const fb=$('#fbig');p.classList.toggle('hid',!!fb&&+getComputedStyle(fb).opacity>.05);$('#fpotN').textContent=d.pot;$('#fpotC').textContent=d.cube>1?'куб ×'+d.cube:'';
 const on=!d.busy&&!d.pend&&canDbl()&&d.cubeOwner!=='opp'&&d.round>=1&&$('#fight').classList.contains('on');const b=$('#fdbl');b.classList.toggle('on',on);b.querySelector('em').textContent=d.pot*2},150);
/* досье помнит и удвоения */
{const _ml=meLines;meLines=function(){const L=_ml();if(ST.dbl)L.push(`Удваивал банк ${ST.dbl} раз${ST.dblB?`, без перевеса — ${ST.dblB}`:''}.`);if(ST.dodge)L.push(`Уклонился от вызова: ${ST.dodge}.`);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=E.find(x=>x.data&&x.data.ai===a);if(e){const D=DBL(e);L.push(`Удваивала банк ${D.n} раз, без перевеса — ${D.b}.`)}return L}}
{const _sh=spotHTML;spotHTML=function(e){const h=_sh(e),b=BNT(e.ws||0);return b?h.replace('<div class="nums">',`<div class="bty">НАГРАДА ЗА ГОЛОВУ<b>${b}</b></div><div class="nums">`):h}}
{const _mc=meCard;meCard=function(){_mc();const b=BNT(ST.ws||0);if(b)$('#meS').textContent+=' · за голову '+b}}
/* охотники: за твою голову приходят сами */
var HUNTC=0,HUNTING=null;
setInterval(()=>{if(!started||duel||SPOT||HUNTING||document.querySelector('.panel.on:not(#intro)')||!canFight())return;const b=BNT(ST.ws||0);if(!b){HUNTC=0;return}if(++HUNTC<24)return;HUNTC=0;
 const c=E.filter(e=>!e.isMe&&e.data&&!e.data.noFight&&!e.inj&&!e.busy&&purse(e)>=10);if(c.length)hunt(pick(c),b)},1000);
function hunt(h,b){HUNTING=h;h.busy=true;const[X1,D1]=i2w(me.x,me.y),[X2,D2]=i2w(h.x,h.y),dd=Math.hypot(X2-X1,D2-D1)||1;let p=w2i(X1+(X2-X1)/dd*1.4,D1+(D2-D1)/dd*1.4),k=0;while(!ok(p[0],p[1])&&k++<20)p=[p[0]+(me.x-p[0])*.15,p[1]+(me.y-p[1])*.15];
 h.tx=p[0];h.ty=p[1];say(h,pick(['Эй. Ты.','Стой.','Вот ты где.']),2200);let done=0;const go=()=>{if(done)return;done=1;if(duel||!started||!canFight()){h.busy=false;HUNTING=null;return}faceTo(h,me.x,me.y);say(h,`За тебя дают ${b}. Заберу.`,3200);setTimeout(()=>incoming(h,b),1300)};h.onArrive=go;setTimeout(go,9000)}
function incoming(h,b){if(duel){h.busy=false;HUNTING=null;return}closeSpot();document.querySelectorAll('.panel.on:not(#intro)').forEach(x=>x.classList.remove('on'));const t=$('#terms'),st=Math.max(0,Math.min(50,WALLET,purse(h)));
 t.innerHTML=`<h3>${esc(h.name)}</h3><p class="sub">вызывает тебя · охота за головой</p><div class="stk"><b>${st}</b><small>${st?'ставка · жетонов':'без ставки'}</small></div><div class="lab bt"><span>За твою голову</span><span>${b}</span></div><p class="note">Проиграешь — ${esc(h.name)} заберёт банк и награду. Уклонишься — в досье появится «уклонился». Его увидят все.</p><div class="btns"><button class="go" id="tGo">Принять</button><button class="b" id="tX">Уклониться</button></div>`;
 $('#tGo').onclick=()=>{t.classList.remove('on');HUNTING=null;startDuel(h,st,'hunt')};$('#tX').onclick=()=>{t.classList.remove('on');ST.dodge=(ST.dodge||0)+1;say(h,'Так и запишем.',2600);h.busy=false;HUNTING=null};t.classList.add('on');sfx('boom');hap2([50,80,50])}
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
