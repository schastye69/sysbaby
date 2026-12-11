# patch23: ТЗ-2 · 4 — Отпечаток. The winner sees one hidden habit of the loser. NPC hidden habits really drive their fighting.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch23' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var IMPRINT_MIN=5,IMPRINT_RATE=.6,IMP_LOWHP=5,IMP_PRICES=[0,10,25,50];   /* LOWHP: при 20 HP и ударах по 5 порог «3 HP» почти не встречается */
/* скрытые привычки NPC: [вид, зона (для low — пара защиты), вероятность, наблюдений до демо]. Они реально управляют боем. */
var IMP_NPC={vesna:[['low',0,.9,7],['first',0,.8,9],['rival',2,.75,6],['dbl5',0,.8,5]],
 kaito:[['gswap',0,.85,8],['dark',4,.7,6],['feint',1,.8,7],['dbl5',0,.9,6]],
 mei:[['first',2,.75,8],['low',3,.85,6],['gswap',0,.8,5]],
 lucia:[['feint',0,.8,6],['first',4,.8,7],['dark',3,.65,5]],
 oskar:[['dbl5',0,.95,7],['first',1,.85,9],['low',1,.8,5]],
 amara:[['first',0,.6,1],['gswap',0,.7,1]]};
/*TUNE-END*/""")
# NPC strike: hidden habits bend the zone; planned (dark) strikes already went through them
R("if(d.pOs!=null){os=d.pOs;d.pOs=null}else if(a.repeatOnHit","const fromP=d.pOs!=null;if(fromP){os=d.pOs;d.pOs=null}else if(a.repeatOnHit")
R("{os=wpick(a.sw);d.dbl=false}\n let og;","{os=wpick(a.sw);d.dbl=false}\n if(!fromP)os=impOs(d,o,os);let og;")
R("d.read=null;\n const ms=d.s,mg=d.g,","d.read=null;\n og=impOg(d,o,og);\n const ms=d.s,mg=d.g,")
R("d.myLast=ms;d.myHitLast=oppHit;","d.myLast=ms;d.myHitLast=oppHit;impTrack(d,o,ms,mg);")
R("d.lastOs=os;d.lastOppHit=myHit;","d.lastOs=os;d.lastOppHit=myHit;d.lastOg=og;d.npcHit=oppHit;d.prevMg=mg;d.pfk=d.fk;")

CSS=r"""<style>/* patch23 */
#duel .imp{margin:22px 0 4px;padding:14px 0 0;border-top:1px solid rgba(201,160,255,.45)}
#duel .imp small{display:block;font:500 9.5px Inter,sans-serif;letter-spacing:.32em;color:#c9a0ff}
#duel .imp b{display:block;margin-top:10px;font:300 17px/1.45 Inter,sans-serif;color:#f2ece2}
#duel .imp.no b{font-size:13.5px;color:rgba(242,236,226,.55)}
.tl.rd li.imp{border-left-color:rgba(201,160,255,.6)!important}
.tl.rd li.imp em{font-style:normal;font:500 8.5px Inter,sans-serif;letter-spacing:.25em;color:rgba(242,236,226,.4);margin-left:8px}
.tl.rd li.imp button{background:none;border:0;padding:0;margin-left:10px;font:500 8.5px Inter,sans-serif;letter-spacing:.28em;color:#c9a0ff;cursor:pointer}
#terms .rcp{display:flex;flex-wrap:wrap;gap:0;margin:16px 0 4px}
#terms .rcp button{flex:1 0 30%;background:none;border:0;border-top:1px solid rgba(242,236,226,.14);padding:12px 0 2px;font:400 12.5px Inter,sans-serif;color:rgba(242,236,226,.6);cursor:pointer}
#terms .rcp button.sel{color:#c9a0ff;border-top-color:#c9a0ff}
#terms .impq{font:300 16px/1.5 Inter,sans-serif;color:#f2ece2;border-left:1px solid #c9a0ff;padding-left:14px;margin:18px 0 0}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch23: ОТПЕЧАТОК ---------- */
/* CITY.imp[кто видит][о ком] = [{t,z,txt,season}] — видит только тот, кто получил */
CITY.imp={};CITY.impObs={};
var ZPAIR=['голову и грудь','грудь и живот','живот и пояс','пояс и ноги'];
function impTxt(t,z,p,subj){return t==='low'?`При ${IMP_LOWHP} HP и меньше всегда закрывает ${ZPAIR[z]}.`:t==='feint'?(subj&&subj.isMe?`После своего финта бьёт в ${ZA[z]}.`:`После финта соперника бьёт в ${ZA[z]}.`):
 t==='dark'?`Во тьме бьёт в ${ZA[z]} в ${Math.round(p*100)}% разменов.`:t==='dbl5'?'Если проигрывает больше 5 HP — удваивает банк.':t==='lastnf'?'В последнем размене никогда не финтит.':
 t==='first'?`Первый удар боя — в ${ZA[z]} в ${Math.round(p*100)}% боёв.`:t==='gswap'?'После своего попадания меняет зону защиты.':t==='rival'?`Против заклятого врага бьёт в ${ZA[z]}.`:''}
function hab(e,t){return(IMP_NPC[e&&e.id]||[]).find(h=>h[0]===t)}
function obs(e,t,did){const O=CITY.impObs[e.id]||(CITY.impObs[e.id]={}),o=O[t]||(O[t]={n:0,k:0});o.n++;if(did)o.k++}
function pairOf(z){return z===0?0:z===4?3:(Math.random()<.5?z-1:z)}
function impsOn(v,subj){return((CITY.imp[key(v)]||{})[key(subj)]||[])}
/* удар NPC: первый удар, после финта, во тьме, против заклятого врага */
function impOs(d,o,os){if(!o||!o.data)return os;let r=os;const tryH=(t,cond)=>{const h=hab(o,t);if(!h||!cond)return false;const f=Math.random()<h[2];obs(o,t,f);if(f){r=h[1];return true}return false};
 tryH('first',d.round===0)||tryH('feint',!!d.fk&&d.round>0)||tryH('dark',!!(d.m&&d.m.dark))||tryH('rival',rivals(o,me));return r}
{const _po=planOs;planOs=function(d,a){return impOs(d,entOf(a),_po(d,a))}}
/* защита NPC: при малом HP закрывает своё; после своего попадания меняет; знает твой первый удар, если снял с тебя отпечаток */
function impOg(d,o,og){if(!o||!o.data)return og;let h=hab(o,'low');if(h&&d.hp[1]<=IMP_LOWHP){const f=Math.random()<h[2];obs(o,'low',f);if(f)og=h[1]}
 h=hab(o,'gswap');if(h&&d.npcHit&&d.lastOg!=null){let f=og!==d.lastOg;if(!f&&Math.random()<h[2]){og=(d.lastOg+1+Math.floor(Math.random()*3))%4;f=true}obs(o,'gswap',f)}
 if(d.round===0){const k=impsOn(o,me).find(x=>x.t==='first');if(k&&Math.random()<.8)og=pairOf(k.z)}return og}
{const _ad=aiDouble;aiDouble=function(){const d=duel;if(d&&!d.pend&&canDbl()&&d.cubeOwner!=='me'&&d.round>=1&&d.round<=5&&d.hp[0]-d.hp[1]>5){const h=hab(d.opp,'dbl5');if(h){const f=Math.random()<h[2];obs(d.opp,'dbl5',f);if(f){const D=DBL(d.opp);offerTheirs(D);D.n++;D.b++;return true}}}return _ad()}}
/* твои скрытые привычки считаются из твоих разменов — их увидит тот, кто тебя победит */
function impTrack(d,o,ms,mg){const P=SS(me).ph||(SS(me).ph={first:[0,0,0,0,0],low:[0,0,0,0],af:[0,0,0,0,0],dk:[0,0,0,0,0],rv:[0,0,0,0,0],lastN:0,lastK:0,gsN:0,gsK:0});
 if(d.round===0)P.first[ms]++;if(d.hp[0]<=IMP_LOWHP)P.low[mg]++;if(d.pfk)P.af[ms]++;if(d.m&&d.m.dark)P.dk[ms]++;if(rivals(me,o))P.rv[ms]++;
 if(d.round===6){P.lastN++;if(!d.fk)P.lastK++}if(d.lastOppHit&&d.prevMg!=null){P.gsN++;if(mg!==d.prevMg)P.gsK++}}
function sum(a){return a.reduce((x,y)=>x+y,0)}
function hiddenOf(e,viewer){const L=[];if(e.isMe){const P=SS(me).ph;if(!P)return L;const top=(a,t)=>{const n=sum(a);if(!n)return;const z=a.indexOf(Math.max(...a));L.push({t,z,n,rate:a[z]/n,txt:impTxt(t,z,a[z]/n,me)})};
  top(P.low,'low');top(P.af,'feint');top(P.dk,'dark');top(P.first,'first');if(viewer&&rivals(me,viewer))top(P.rv,'rival');
  if(P.lastN)L.push({t:'lastnf',z:0,n:P.lastN,rate:P.lastK/P.lastN,txt:impTxt('lastnf')});if(P.gsN)L.push({t:'gswap',z:0,n:P.gsN,rate:P.gsK/P.gsN,txt:impTxt('gswap')});return L}
 (IMP_NPC[e.id]||[]).forEach(([t,z,p,n0])=>{if(t==='rival'&&!(viewer&&rivals(e,viewer)))return;const o=(CITY.impObs[e.id]||{})[t]||{n:0,k:0},n=n0+o.n,k=Math.round(p*n0)+o.k;L.push({t,z,n,rate:n?k/n:0,txt:impTxt(t,z,p,e)})});return L}
function readable(h){return h.n>=IMPRINT_MIN&&h.rate>=IMPRINT_RATE}
function takeImp(v,subj){const H=hiddenOf(subj,v),have=impsOn(v,subj),fresh=H.filter(h=>readable(h)&&!have.some(x=>x.t===h.t));
 if(!fresh.length)return H.some(readable)?{none:1,txt:'Нового нет: всё, что видно в его боях, ты уже знаешь.'}:{none:1,txt:'Отпечаток не прочитан: мало боёв.'};
 const h=fresh.sort((a,b)=>b.rate-a.rate)[0],I={t:h.t,z:h.z,txt:h.txt,season:CITY.season.n,night:CITY.night};const M=CITY.imp[key(v)]||(CITY.imp[key(v)]={});(M[key(subj)]=M[key(subj)]||[]).push(I);return I}
RESH.push((w,l,m,draw)=>{if(draw)return;const I=takeImp(w,l);if(w.isMe){m.imp=I;if(!I.none){const s=SS(me);s.imps=(s.imps||0)+1}}});
{const _ph=payHTML;payHTML=function(d,res,P,o){let h=_ph(d,res,P,o);const I=d.m&&d.m.imp;if(res==='w'&&I)h+=`<div class="imp${I.none?' no':''}"><small>ОТПЕЧАТОК · только ты видишь это</small><b>${esc(I.txt)}</b></div>`;return h}}
/* «Твои отпечатки»: в Прожекторе и досье этого человека — только у тебя */
function oldTag(I){return I.season<CITY.season.n?'<em>старый</em>':''}
SPOTH.push(Object.assign(e=>{const L=impsOn(me,e);if(!L.length)return null;return[`Твои отпечатки: ${L.length}${L.some(I=>I.season<CITY.season.n)?' · есть старые':''}`,'#c9a0ff']},{dos:1}));
DOSH.push(Object.assign(e=>{if(e.isMe)return null;const L=impsOn(me,e);if(!L.length)return null;
 return{h:`<div class="lab"><span>Твои отпечатки</span><span>только ты видишь</span></div><ul class="tl rd">${L.map((I,i)=>`<li class="imp">${esc(I.txt)}${oldTag(I)}<button data-imp="${i}">ПЕРЕДАТЬ</button></li>`).join('')}</ul>`,
  bind:()=>document.querySelectorAll('#dos [data-imp]').forEach(b=>b.onclick=()=>{$('#dos').classList.remove('on');openGive(e,L[+b.dataset.imp])})}},{dos:1}));
/* передать: бесплатно или за жетоны — получатель видит цену и решает */
function openGive(subj,I){const t=$('#terms'),C=E.filter(x=>!x.isMe&&x.data&&x!==subj&&onPlaza(x));let to=C[0],pr=IMP_PRICES[1]||0;
 const r=()=>{t.innerHTML=`<h3>Передать</h3><p class="sub">отпечаток · ${esc(subj.name)}</p><p class="impq">${esc(I.txt)}${I.season<CITY.season.n?' <em style="font-style:normal;color:rgba(242,236,226,.4)">· старый</em>':''}</p>
 <div class="lab"><span>Кому</span><span></span></div><div class="rcp">${C.map(x=>`<button data-to="${x.id}" class="${x===to?'sel':''}">${esc(x.name)}</button>`).join('')}</div>
 <div class="lab"><span>Цена</span><span>${pr?pr+' жетонов':'даром'}</span></div><div class="stkr">${IMP_PRICES.map(v=>`<button class="sv${v===pr?' sel':''}" data-v="${v}">${v||'ДАРОМ'}</button>`).join('')}</div>
 <p class="note">Получатель видит привычку и цену. Отпечаток останется и у тебя.</p><div class="btns"><button class="go" id="tGo">Предложить</button><button class="b" id="tX">Отмена</button></div><p class="note err" id="tErr"></p>`;
  t.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>{to=byId(b.dataset.to);try{tick()}catch(_){}r()});t.querySelectorAll('.sv').forEach(b=>b.onclick=()=>{pr=+b.dataset.v;try{tick()}catch(_){}r()});
  $('#tX').onclick=()=>t.classList.remove('on');
  $('#tGo').onclick=()=>{if(!to)return;const has=impsOn(to,subj).some(x=>x.t===I.t);let no=null;if(has)no='Это я и так знаю.';else if(purse(to)<pr)no='Таких денег у меня нет.';
   else if(pr&&Math.random()>cl(.9-pr/70+(rivals(to,subj)?.35:0)+(bizWith(subj)?.1:0),.1,.97))no=pr>=25?`${pr}? Дорого за одну привычку.`:'Не нужно.';
   if(no){say(to,no,3000);$('#tErr').textContent=`${to.name}: «${no}»`;snd('block');return}
   const M=CITY.imp[to.id]||(CITY.imp[to.id]={});(M[key(subj)]=M[key(subj)]||[]).push(Object.assign({},I,{from:'me'}));if(pr){WALLET+=pr;to.purse-=pr;meCard();sfx('coin')}
   const s=SS(me);s.impGiven=(s.impGiven||0)+1;t.classList.remove('on');say(to,pr?'Беру. Пригодится.':'Спасибо. Запомню.',3000);toast(`${to.name} ${gw(to,'получил','получила')} отпечаток${pr?` · +${pr}`:''}.`,3500)}};
 closeSpot();r();t.classList.add('on')}
function impLines(e,L){const s=SS(e);if(s.imps)L.push(`Снято отпечатков: ${s.imps}.`)}
{const _ml=meLines;meLines=function(){const L=_ml();impLines(me,L);return L}}
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
