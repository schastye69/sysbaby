# patch19: ТЗ-2 · 1 — Сезоны и рейтинг. Elo, ranks, last night of the season, Book of the season, soft reset, status rewards.
# Also: hidden debug skip (Shift+N / Shift+W / Shift+L / Shift+S, or long press on the clock) — night, week, last night, season end.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch19' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var SEASON_WEEKS=4,RATING_START=1000,RATING_K=32,RATING_K_NEW=48,RATING_K_NEW_N=10,SAME_OPP_LIMIT=3,RATING_SOFT=.5;
var SEASON_TOP=10,SEASON_SIGN_N=10,SEASON_SCARF_R=1400,SEASON_SIM_N=3;   /* SIM: сколько боёв NPC между собой город проводит за ночь вне площади */
var RANKS=[[900,'Пепел'],[1100,'Камень'],[1250,'Бронза'],[1400,'Серебро'],[1550,'Золото'],[1e9,'Ключ']];
var RATING_SEED={kaito:1525,vesna:1335,mei:1185,lucia:1095,oskar:1150,amara:1000},SEASON_SEED_N={kaito:9,vesna:8,mei:6,lucia:5,oskar:6,amara:1};
var SEASON_COL=['#9fe6da','#f1d39a','#c9a0ff','#ff9a86','#cfd8e6','#a8e08f'];
/*TUNE-END*/""")
# name frame of the season (top-10 of the previous season)
R("ctx.fillText(N.t,X+5,Y);","ctx.fillText(N.t,X+5,Y);if(N.fr){ctx.save();ctx.shadowBlur=0;ctx.strokeStyle=N.fr;ctx.globalAlpha=.55;ctx.lineWidth=.7;ctx.strokeRect(X+5-w/2-7,Y-12,w+14,16);ctx.restore()}")
# last night of the season: heavier rain, water rises toward dawn
R("atmosphere(dt,ts);darkFX(dt,ts);","atmosphere(dt,ts);darkFX(dt,ts);seasonFX(dt,ts);")

CSS=r"""<style>/* patch19 */
#ann.ls b{color:#f6efe0}#ann.ls i{background:linear-gradient(90deg,transparent,#f1d39a 30%,#cfd8e6 70%,transparent)}#ann.ls em{color:#e8dcc4}
#dos .tb{background:none;border:0;padding:0 14px 0 0;font:inherit;letter-spacing:inherit;text-transform:inherit;color:rgba(242,236,226,.38);cursor:pointer}
#dos .tb.on{color:#f1d39a}
#dos .szb[hidden]{display:none}
#loc{pointer-events:auto;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#dbg{position:fixed;left:calc(env(safe-area-inset-left) + 20px);top:calc(env(safe-area-inset-top) + 74px);z-index:12;display:none;flex-direction:column;gap:2px;background:rgba(6,7,10,.86);padding:10px 14px;border-left:1px solid #f1d39a}
#dbg.on{display:flex}
#dbg button{background:none;border:0;padding:8px 0;text-align:left;font:500 9.5px Inter,sans-serif;letter-spacing:.3em;color:rgba(242,236,226,.75);cursor:pointer}
#dbg button:hover{color:#f1d39a}
#dbg small{font:400 9px Inter,sans-serif;letter-spacing:.2em;color:rgba(242,236,226,.4);margin-bottom:4px}
</style>
</head>"""
R('</head>',CSS)
R('<div id="spot">','<div id="dbg"><small>ОТЛАДКА · ВРЕМЯ</small><button data-k="n">+1 НОЧЬ · SHIFT+N</button><button data-k="w">+7 НОЧЕЙ · SHIFT+W</button><button data-k="f">ДО ПЯТНИЦЫ · SHIFT+F</button><button data-k="l">ПОСЛЕДНЯЯ НОЧЬ СЕЗОНА · SHIFT+L</button><button data-k="s">КОНЕЦ СЕЗОНА · SHIFT+S</button><button data-k="x">ЗАКРЫТЬ</button></div><div id="spot">')

JS=r"""
/* ---------- patch19: СЕЗОНЫ И РЕЙТИНГ ---------- */
var SEASON_NIGHTS=SEASON_WEEKS*WEEK_NIGHTS,ROM=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV'];
/* демо начинается во втором сезоне: первый уже в Книге */
CITY.season={n:2,start:1};CITY.rate={};CITY.book={};CITY.honors={};CITY.frame={};CITY.scarf={};CITY.pairN={};CITY.fn={};
var SEASONH=[],SEASONT=[];   /* SEASONH(list,n) — конец сезона; SEASONT(e,n) — прозвища в Книгу */
function rom(n){return ROM[n]||String(n)}
function scol(n){return SEASON_COL[(n-1)%SEASON_COL.length]}
function fmtN(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,' ')}
function seasonNight(){return CITY.night-CITY.season.start+1}
function lastNight(){return seasonNight()>=SEASON_NIGHTS}
function RATE(e){const k=key(e);let r=CITY.rate[k];if(!r){const n=e.isMe?0:(SEASON_SEED_N[k]||0),[W,L]=e.isMe?[0,0]:String(e.rec).split('–').map(Number),w=Math.round(n*W/Math.max(1,W+L));
  r=CITY.rate[k]={r:e.isMe?RATING_START:(RATING_SEED[k]||RATING_START),n,w,l:n-w,d:0,best:null}}return r}
function rankOf(r){return RANKS.find(x=>r<x[0])[1]}
function rated(){return E.filter(e=>(e.isMe?started:!!e.data&&!e.data.noFight))}
function placeOf(e){const L=rated().sort((a,b)=>RATE(b).r-RATE(a).r);return L.indexOf(e)+1}
function fightsTonight(e){return(CITY.fn[CITY.night]||{})[key(e)]||0}
function eloK(r){return r.n<RATING_K_NEW_N?RATING_K_NEW:RATING_K}
/* Эло: победа над сильным даёт много, над слабым — почти ничего. С одним соперником в зачёт идут первые SAME_OPP_LIMIT боёв за ночь. */
function rateFight(w,l,draw,pos,rec,sim){const A=RATE(w),B=RATE(l),pk=[key(w),key(l)].sort().join('|'),PN=CITY.pairN[CITY.night]||(CITY.pairN[CITY.night]={});
 if(!sim){const fn=CITY.fn[CITY.night]||(CITY.fn[CITY.night]={});[w,l].forEach(x=>fn[key(x)]=(fn[key(x)]||0)+1)}
 PN[pk]=(PN[pk]||0)+1;if(PN[pk]>SAME_OPP_LIMIT)return null;
 const ea=1/(1+Math.pow(10,(B.r-A.r)/400)),sa=draw?.5:1,ra=A.r,rb=B.r,da=Math.round(eloK(A)*(sa-ea)),db=-Math.round(eloK(B)*(sa-ea));
 A.r+=da;B.r+=db;A.n++;B.n++;if(draw){A.d++;B.d++}else{A.w++;B.l++;if(!A.best||rb>A.best.oppR)A.best={opp:key(l),oppR:rb,night:CITY.night,season:CITY.season.n,x:pos[0],y:pos[1],rec:rec||null}}
 return{w:[ra,A.r,da],l:[rb,B.r,db]}}
RESH.push((w,l,m,draw,d)=>{const pos=d?[662,778]:[(w.x+l.x)/2,Math.max(w.y,l.y)];const R2=rateFight(w,l,draw,pos,d&&d.rec?d.rec.slice():null);if(!m.notes)return;
 const meIn=w.isMe||l.isMe;if(!meIn)return;const o=w.isMe?l:w;
 if(!R2){m.notes.push(`Рейтинг не изменился: с ${o.name} в зачёт идут только первые ${SAME_OPP_LIMIT} ${plural(SAME_OPP_LIMIT,'бой','боя','боёв')} за ночь.`);return}
 const [a,b,dl]=w.isMe?R2.w:R2.l;m.notes.push(`Рейтинг ${fmtN(a)} → ${fmtN(b)} (${dl>=0?'+':'−'}${Math.abs(dl)}) · ${placeOf(me)}-е место · ${rankOf(b)}.`)});
/* город живёт и без тебя: NPC дерутся между собой вне площади */
function seasonSim(){const C=E.filter(e=>!e.isMe&&e.data&&!e.data.noFight&&!newbie(e)&&!e.away);for(let i=0;i<SEASON_SIM_N&&C.length>1;i++){const a=pick(C),b=pick(C.filter(x=>x!==a)),aw=Math.random()<bStr(a)/(bStr(a)+bStr(b));
 rateFight(aw?a:b,aw?b:a,false,[rnd(380,1180),rnd(700,840)],null,1)}}
/* Книга сезона и награды — только статус */
function honor(e,t){(CITY.honors[key(e)]=CITY.honors[key(e)]||[]).push(t)}
function seasonEnd(){const n=CITY.season.n,L=rated().filter(e=>RATE(e).n>0).sort((a,b)=>RATE(b).r-RATE(a).r);
 announce(`СЕЗОН ${rom(n)} ЗАВЕРШЁН`,`${L.length} ${plural(L.length,'боец','бойца','бойцов')} · Книга сезона закрыта`,'s');
 [2,1,0].forEach(i=>{const e=L[i];if(e)announce(`${i+1}-Е МЕСТО`,`${e.isMe?me.name:e.name} · ${fmtN(RATE(e).r)} · ${rankOf(RATE(e).r)}`,'s')});
 L.forEach((e,i)=>{const r=RATE(e),tt=[];SEASONT.forEach(f=>{try{(f(e,n)||[]).forEach(x=>tt.push(x))}catch(_){}});
  (CITY.book[key(e)]=CITY.book[key(e)]||[]).push({n,place:i+1,r:r.r,w:r.w,l:r.l,rank:rankOf(r.r),tt});
  if(i<3)honor(e,`Сезон ${rom(n)} · ${i+1}-е место.`);if(i<SEASON_TOP)CITY.frame[key(e)]=n;
  if(r.r>=SEASON_SCARF_R){CITY.scarf[key(e)]=n;honor(e,`Шарф сезона ${rom(n)}.`)}if(r.n>=SEASON_SIGN_N)honor(e,`Знак сезона ${rom(n)}.`)});
 SEASONH.forEach(f=>{try{f(L,n)}catch(err){console.warn(err)}});
 Object.values(CITY.rate).forEach(r=>{r.r=Math.round(RATING_START+(r.r-RATING_START)*RATING_SOFT);r.n=r.w=r.l=r.d=0;r.best=null});
 CITY.season={n:n+1,start:CITY.night};CITY.pairN={};if(SPOT)openSpot(SPOT)}
DAWNH.push(()=>{seasonSim();if(CITY.night-1>=CITY.season.start+SEASON_NIGHTS-1){seasonEnd();return`сезон ${rom(CITY.season.n)} начался`}
 if(lastNight()){announce('ПОСЛЕДНЯЯ НОЧЬ',`сезон ${rom(CITY.season.n)} · рейтинг закроется на рассвете`,'s');return'последняя ночь сезона'}return''});
/* прошлый сезон — уже в Книге */
(function(){const S1=[['kaito',1,1565,17,3],['vesna',2,1445,12,5],['oskar',3,1310,3,1],['mei',4,1240,9,7],['lucia',5,1170,5,4]];
 S1.forEach(([k,p,r,w,l])=>{CITY.book[k]=[{n:1,place:p,r,w,l,rank:rankOf(r),tt:k==='kaito'?['Ключ площади']:[]}];CITY.frame[k]=1;CITY.honors[k]=[];if(p<=3)CITY.honors[k].push(`Сезон I · ${p}-е место.`);
  if(r>=SEASON_SCARF_R){CITY.scarf[k]=1;CITY.honors[k].push('Шарф сезона I.')}if(w+l>=SEASON_SIGN_N)CITY.honors[k].push('Знак сезона I.')})})();
/* где это видно: Прожектор, досье, рамка имени */
{const _tn=tagName;tagName=function(e){const N=_tn(e),f=CITY.frame[key(e)];if(f&&f===CITY.season.n-1)N.fr=scol(f);return N}}
{const _sh=spotHTML;spotHTML=function(e){let h=_sh(e);const f=CITY.frame[key(e)];if(f&&f===CITY.season.n-1)h=h.replace('<div class="nm','<div style="display:inline-block;outline:1px solid '+scol(f)+'99;outline-offset:8px;padding:0 6px" class="nm');return h}}
SPOTH.push(Object.assign(e=>{const r=RATE(e);return[`${rankOf(r.r)} · ${fmtN(r.r)} · ${placeOf(e)}-е место`,'rgba(241,211,154,.85)']},{dos:1}));
function bookHTML(e){const B=CITY.book[key(e)]||[];if(!B.length)return'<p class="nb">Первый сезон. Книга пока пуста.</p>';
 return`<ul class="tl rd">${B.slice().reverse().map(b=>`<li><b style="color:${scol(b.n)}">Сезон ${rom(b.n)}</b> · ${b.place}-е место · ${fmtN(b.r)} · ${b.w}–${b.l} · ${b.rank}${b.tt.length?` · ${esc(b.tt.join(', '))}`:''}</li>`).join('')}</ul>`}
DOSH.push(Object.assign(e=>{if(!e.isMe&&(!e.data||e.data.noFight))return null;const r=RATE(e),n=CITY.season.n,left=SEASON_NIGHTS-seasonNight(),b=r.best;
 const cur=`<ul class="tl rd"><li><b>${fmtN(r.r)}</b> · ${placeOf(e)}-е место · ${rankOf(r.r)}</li><li>Боёв в сезоне: ${r.n}${r.n?` · ${r.w}–${r.l}${r.d?'–'+r.d:''}`:''}</li>
  ${b?`<li>Лучший бой: победа над ${esc(byId(b.opp).isMe?me.name:byId(b.opp).name)} (${fmtN(b.oppR)}) · ночь ${b.night-CITY.season.start+1}</li>`:''}<li>Ночь ${seasonNight()} из ${SEASON_NIGHTS}${left>0?` · до конца сезона ${nl(left)}`:' · последняя ночь'}</li></ul>`;
 return{h:`<div class="lab"><span><button class="tb on" data-t="s">Сезон ${rom(n)}</button><button class="tb" data-t="b">Книга сезона</button></span><span>${rankOf(r.r)}</span></div><div class="szb" data-t="s">${cur}</div><div class="szb" data-t="b" hidden>${bookHTML(e)}</div>`,
  bind:()=>{document.querySelectorAll('#dos .tb').forEach(x=>x.onclick=()=>{document.querySelectorAll('#dos .tb').forEach(y=>y.classList.toggle('on',y===x));document.querySelectorAll('#dos .szb').forEach(z=>z.hidden=z.dataset.t!==x.dataset.t);try{tick()}catch(_){}})}}},{dos:1}));
function honorLines(e,L){(CITY.honors[key(e)]||[]).forEach(t=>L.push(t))}
{const _ml=meLines;meLines=function(){const L=_ml();honorLines(me,L);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e)honorLines(e,L);return L}}
/* вещи облика на 3D-фигуре: шарф сезона (и всё, что повесят следующие механики) */
var ATTH=[];
{const _pf=POSTF;POSTF=function(c,e,H){_pf(c,e,H);if(!G3)return;for(const f of ATTH){try{f(c,e,G3.THREE)}catch(err){}}}}
function attach(c,name,bone,mk){c.att=c.att||{};if(!(name in c.att)){const T=G3.THREE,b=c.bones[bone];let m=null;if(b){m=mk(T);if(m){const ws=b.getWorldScale(new T.Vector3()),k=1/(ws.x||1);m.userData.k=k;m.scale.multiplyScalar(k);m.position.multiplyScalar(k);b.add(m)}}c.att[name]=m}return c.att[name]}
ATTH.push((c,e,T)=>{const n=CITY.scarf[key(e)];const m=attach(c,'scarf','Neck',T=>{const g=new T.Group(),mt=new T.MeshBasicMaterial({color:0xffffff});
  const t=new T.Mesh(new T.TorusGeometry(.064,.017,8,24),mt);t.rotation.x=Math.PI/2;t.position.y=.03;g.add(t);[-1,1].forEach(k=>{const tl=new T.Mesh(new T.BoxGeometry(.032,.12,.01),mt);tl.position.set(.022*k,-.03,.075);tl.rotation.z=.1*k;g.add(tl)});g.userData.mt=mt;return g});
 if(!m)return;m.visible=!!n;if(n&&m.userData.n!==n){m.userData.n=n;const c2=new T.Color(scol(n));m.userData.mt.color.copy(c2).multiplyScalar(.28)}});
/* последняя ночь: ливень сильнее, вода на площади поднимается к рассвету */
var RAIN2=[...Array(RM?60:260)].map(()=>({x:rnd(-100,IW+100),y:rnd(-200,IH),z:Math.random()})),RIP2=[];
function seasonFX(dt,ts){if(!started||!lastNight())return;const k=nightFrac(),W=.35+.65*k;ctx.save();
 ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(180,196,228,.22)';ctx.lineWidth=1;ctx.beginPath();
 for(const d of RAIN2){const v=1500+d.z*900,len=26+d.z*40;d.y+=v*dt;d.x-=v*dt*.12;if(d.y>IH){d.y=rnd(-260,-20);d.x=rnd(-100,IW+200)}if(Math.random()<W){ctx.moveTo(d.x,d.y);ctx.lineTo(d.x+len*.12,d.y-len)}}ctx.stroke();
 const top=IH-120-k*170,g=ctx.createLinearGradient(0,top,0,IH);g.addColorStop(0,'rgba(60,80,120,0)');g.addColorStop(1,`rgba(70,95,140,${.05+.13*k})`);ctx.globalCompositeOperation='screen';ctx.fillStyle=g;ctx.fillRect(0,top,IW,IH-top);
 ctx.globalCompositeOperation='lighter';LAMPS.forEach(([x,y,s],i)=>{if(s<.3)return;const G=lampGeo(x,y,s),len=(40+k*160)*s,a=(.08+.22*k)*s*(LA[i]??.5);const gg=ctx.createLinearGradient(0,G.gy,0,G.gy+len);gg.addColorStop(0,`rgba(255,196,120,${a})`);gg.addColorStop(1,'rgba(255,196,120,0)');ctx.fillStyle=gg;ctx.fillRect(x-7*s-k*6,G.gy,14*s+k*12,len)});
 if(Math.random()<dt*(10+30*k))RIP2.push({x:rnd(150,1550),y:rnd(690,930),t:0});ctx.strokeStyle='rgba(200,215,240,.5)';for(let i=RIP2.length-1;i>=0;i--){const r=RIP2[i];r.t+=dt;if(r.t>1){RIP2.splice(i,1);continue}const R=2+r.t*16*(r.y/800);ctx.globalAlpha=(1-r.t)*.35*W;ctx.beginPath();ctx.ellipse(r.x,r.y,R,R*.3,0,0,TAU);ctx.stroke()}
 ctx.restore()}
/* отладка: промотка ночи, недели, сезона (Shift+N/W/L/S или долгое нажатие на часы) */
var SKIP=0;
{const _an=announce;announce=function(t,sub,lv){if(SKIP&&lv!=='s')return;return _an(t,sub,lv)}}
function skipTo(n){let k=0;while(CITY.night<n&&k++<500){SKIP=CITY.night<n-1?1:0;CITY.abs+=NIGHT_MS-CITY.t;CITY.t=NIGHT_MS;dawn()}SKIP=0;locTxt();if(SPOT)openSpot(SPOT);meCard();toast(`Промотано · ${isFriday()?'пятница':'ночь '+CITY.night} · сезон ${rom(CITY.season.n)}, ночь ${seasonNight()} из ${SEASON_NIGHTS}`,3500)}
function dbgDo(k){if(!started)return;if(k==='n')skipTo(CITY.night+1);else if(k==='w')skipTo(CITY.night+WEEK_NIGHTS);else if(k==='f'){let n=CITY.night+1;while(!isFriday(n))n++;skipTo(n)}else if(k==='l'){const t=CITY.season.start+SEASON_NIGHTS-1;if(CITY.night<t)skipTo(t)}else if(k==='s')skipTo(CITY.season.start+SEASON_NIGHTS);$('#dbg').classList.remove('on')}
addEventListener('keydown',ev=>{if(!ev.shiftKey||ev.ctrlKey||ev.metaKey||ev.altKey)return;const k={KeyN:'n',KeyW:'w',KeyF:'f',KeyL:'l',KeyS:'s'}[ev.code];if(!k||/INPUT|TEXTAREA/.test((ev.target||{}).tagName||''))return;ev.preventDefault();dbgDo(k)});
$('#dbg').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.k==='x')$('#dbg').classList.remove('on');else dbgDo(b.dataset.k)});
{let lp=null;const L=$('#loc');L.addEventListener('pointerdown',()=>{clearTimeout(lp);lp=setTimeout(()=>{$('#dbg').classList.add('on');try{tick()}catch(_){}},1200)});['pointerup','pointerleave','pointercancel'].forEach(t=>L.addEventListener(t,()=>clearTimeout(lp)));L.addEventListener('contextmenu',ev=>ev.preventDefault())}
{const _lt=locTxt;locTxt=function(){_lt();const el=$('#loc span');if(el&&CITY.season)el.innerHTML+=` · сезон ${rom(CITY.season.n)}${lastNight()?' · последняя ночь':''}`}}
locTxt();
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
