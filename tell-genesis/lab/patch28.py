# patch28: ТЗ-2 · 9 — Память на плитке. Свечи топ-3 сезона в точке их лучшего боя; нажал — короткий призрачный повтор.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch28' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var MEM_SEASONS=3,MEM_TOP=3,MEM_MIN_M=1,MEM_STEP_S=1.05,MEM_STRIKES=5,MEM_TAP_PX=22,
 MEM_COL=[[255,204,112],[214,224,240],[226,146,84]];   /* пламя: золото · серебро · бронза */
/* прошлый сезон: три свечи уже стоят — механику видно сразу */
var MEM_SEED=[{s:1,p:1,who:'kaito',opp:'vesna',n:26,x:600,y:772},{s:1,p:2,who:'vesna',opp:'mei',n:19,x:905,y:806},{s:1,p:3,who:'oskar',opp:'kaito',n:11,x:1125,y:764}];
/*TUNE-END*/""")
# запись разменов: дуэль игрока — оба удара размена; бой NPC — каждый удар
R("d.lastOs=os;d.lastOppHit=myHit;d.lastOg=og;","(d.rec=d.rec||[]).push({a:'me',z:ms,g:og,hit:myHit,fk:!!d.fk});if(d.hp[1]>0||!myHit)d.rec.push({a:key(o),z:os,g:mg,hit:oppHit});\n d.lastOs=os;d.lastOppHit=myHit;d.lastOg=og;")
R("if(hit){df.anim={m:'hit',z,t:0,dur:.55};burst(df,z,'255,240,220',8);snd('hit')}","(B.m.rec=B.m.rec||[]).push({a:key(at),z,g:Math.min(z,3),hit});if(hit){df.anim={m:'hit',z,t:0,dur:.55};burst(df,z,'255,240,220',8);snd('hit')}")
R("rateFight(w,l,draw,pos,d&&d.rec?d.rec.slice():null)","rateFight(w,l,draw,pos,d&&d.rec?d.rec.slice():m&&m.rec?m.rec.slice():null)")
R("itemFX(dt,ts);","itemFX(dt,ts);memFX(dt,ts);")

CSS=r"""<style>/* patch28 */
#mcap{position:absolute;left:50%;top:calc(env(safe-area-inset-top) + 118px);transform:translateX(-50%);text-align:center;pointer-events:none;opacity:0;transition:opacity .6s;white-space:nowrap;z-index:6}
#mcap.on{opacity:1}
#mcap small{display:block;font:500 8.5px Inter,sans-serif;letter-spacing:.36em;color:rgba(242,236,226,.5);text-transform:uppercase;margin-bottom:10px}
#mcap b{display:block;font:200 19px Inter,sans-serif;color:rgba(242,236,226,.9);letter-spacing:.01em;text-shadow:0 1px 14px rgba(0,0,0,.8)}
@media (max-width:700px){#mcap b{font-size:15px;white-space:normal;width:86vw}}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch28: ПАМЯТЬ НА ПЛИТКЕ ---------- */
/* Свечи — один массив, до MEM_SEASONS сезонов × MEM_TOP мест. */
CITY.mem=[];
function memFit(x,y){x=cl(x,380,1200);y=cl(y,700,850);const far=(a,b)=>{const[X1,D1]=i2w(a[0],a[1]),[X2,D2]=i2w(b[0],b[1]);return Math.hypot(X2-X1,D2-D1)>=MEM_MIN_M};
 for(let k=0;k<14;k++){if(CITY.mem.every(c=>far([c.x,c.y],[x,y])))break;const[X,D]=i2w(x,y),q=w2i(X+(k%2?-1:1)*MEM_MIN_M*1.2*Math.ceil((k+1)/2),D);x=cl(q[0],380,1200);y=q[1]}return[x,y]}
function memAdd(c){const[x,y]=memFit(c.x,c.y);c.x=x;c.y=y;c.ph=Math.random()*9;CITY.mem.push(c)}
MEM_SEED.forEach(c=>memAdd(Object.assign({rec:null},c)));
/* на рассвете последней ночи сезона: топ-3 получают место памяти; старше MEM_SEASONS — гаснут */
SEASONH.push((L,n)=>{L.slice(0,MEM_TOP).forEach((e,i)=>{const b=RATE(e).best;memAdd({s:n,p:i+1,who:key(e),opp:b?b.opp:null,n:b?b.night-CITY.season.start+1:null,x:b?b.x:rnd(420,1160),y:b?b.y:rnd(720,830),rec:b&&b.rec?b.rec:null})});
 const S=[...new Set(CITY.mem.map(c=>c.s))].sort((a,b)=>a-b);while(S.length>MEM_SEASONS){const o=S.shift();CITY.mem=CITY.mem.filter(c=>c.s!==o);announce(`ПАМЯТЬ СЕЗОНА ${rom(o)} УШЛА`,'свечи погасли','s')}
 if(MREP&&!CITY.mem.includes(MREP.c))memStop()});
/* свеча на плитке */
function memFX(dt,ts){if(!started)return;for(const c of CITY.mem){const px=hS(c.y)/1.8,col=MEM_COL[c.p-1],fl=.82+.1*Math.sin(ts*11+c.ph)+.08*Math.sin(ts*23.7+c.ph*2),on=MREP&&MREP.c===c;
  ctx.save();ctx.translate(c.x,c.y);
  ctx.globalCompositeOperation='lighter';let g=ctx.createRadialGradient(0,-px*.24,0,0,-px*.24,px*(on?.9:.6));g.addColorStop(0,`rgba(${col},${.34*fl})`);g.addColorStop(.25,`rgba(${col},${.09*fl})`);g.addColorStop(1,`rgba(${col},0)`);ctx.fillStyle=g;ctx.fillRect(-px,-px*1.2,px*2,px*2);
  ctx.save();ctx.scale(1,.3);g=ctx.createRadialGradient(0,0,0,0,0,px*.5);g.addColorStop(0,`rgba(${col},${.3*fl})`);g.addColorStop(1,`rgba(${col},0)`);ctx.fillStyle=g;ctx.fillRect(-px*.5,-px*.5,px,px);ctx.restore();
  ctx.globalCompositeOperation='source-over';const w=px*.05,h=px*.16;ctx.fillStyle='rgba(226,218,204,.85)';ctx.fillRect(-w/2,-h,w,h);ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-w/2,-h*.25,w,h*.25);
  ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(${col},${.95*fl})`;ctx.beginPath();ctx.ellipse(Math.sin(ts*3+c.ph)*px*.004,-h-px*.035,px*.018,px*.04*fl,0,0,TAU);ctx.fill();
  ctx.fillStyle=`rgba(255,250,235,${.8*fl})`;ctx.beginPath();ctx.ellipse(0,-h-px*.025,px*.007,px*.016,0,0,TAU);ctx.fill();
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.42;ctx.font=`500 ${Math.max(7,px*.075)}px Inter,sans-serif`;ctx.textAlign='center';ctx.fillStyle=`rgb(${col})`;ctx.fillText(rom(c.s),0,px*.09);ctx.restore()}
 if(MREP)memGhosts(dt,ts)}
/* повтор — только по нажатию */
var MREP=null;$('#st').insertAdjacentHTML('beforeend','<div id="mcap"></div>');
function memSynth(c){const R=[],W=c.who,Lo=c.opp||'?';for(let i=0;i<MEM_STRIKES;i++){const a=i%2?Lo:W,last=i===MEM_STRIKES-1;R.push({a,z:Math.floor(Math.random()*5),g:Math.floor(Math.random()*4),hit:last?a===W:a===W?Math.random()<.6:i===1})}if(R[R.length-1].a!==W)R.push({a:W,z:0,g:3,hit:true});return R}
function memCap(c){const w=byId(c.who),o=c.opp&&byId(c.opp);return`Сезон ${rom(c.s)} · ${c.p}-е место · ${w?nm(w):'—'}${o?` · победа над ${o.isMe?me.name:insName(o)}`:''}${c.n?` · ${c.n} ночь`:''}`}
function memPlay(c){const w=byId(c.who);if(!w)return;let r=(c.rec&&c.rec.length?c.rec:(c.syn=c.syn||memSynth(c))).filter(x=>x.a===c.who||x.a===c.opp);if(!r.length)r=c.syn=memSynth(c);r=r.slice(-MEM_STRIKES);
 const o=c.opp&&byId(c.opp);MREP={c,t:0,t0:performance.now(),r,A:w,B:o,dur:.8+r.length*MEM_STEP_S+1.6};const m=$('#mcap');m.innerHTML=`<small>память на плитке</small><b>${esc(memCap(c))}</b>`;m.classList.add('on');try{tick()}catch(_){}}
function memStop(){MREP=null;$('#mcap').classList.remove('on')}
const GC=document.createElement('canvas'),GX=GC.getContext('2d');
function ghost(e,x,y,dir,f,al){if(!e||!e.look)return;const h=hS(y)*(e.hf||1),k=2,w=Math.ceil(h*1.1*k),hh=Math.ceil(h*1.4*k),fy=hh-h*.04*k;if(GC.width!==w||GC.height!==hh){GC.width=w;GC.height=hh}
 GX.setTransform(1,0,0,1,0,0);GX.globalCompositeOperation='source-over';GX.clearRect(0,0,w,hh);GX.setTransform(h*k/100,0,0,h*k/100,w/2,fy);
 figure(GX,e.look,{view:'side',dir,p:0,amp:0,f});GX.setTransform(1,0,0,1,0,0);GX.globalCompositeOperation='source-atop';GX.fillStyle='rgba(196,212,236,.7)';GX.fillRect(0,0,w,hh);
 ctx.save();ctx.globalAlpha=al;ctx.shadowColor='rgba(170,195,235,.9)';ctx.shadowBlur=14;ctx.drawImage(GC,x-w/2/k,y-fy/k,w/k,hh/k);ctx.restore()}
function memGhosts(dt,ts){const M=MREP;M.t=(performance.now()-M.t0)/1000;if(M.t>=M.dur){memStop();return}const c=M.c,px=hS(c.y)/1.8,xa=c.x-px*.55,xb=c.x+px*.55,y=c.y-2;
 const fade=Math.min(1,M.t/.6,(M.dur-M.t)/.6),al=.4*fade*(.88+.12*Math.sin(ts*7));let pa={m:'guard',z:0,k:0},pb={m:'guard',z:0,k:0};const t=M.t-.8;
 if(t>=0){const i=Math.floor(t/MEM_STEP_S),u=t-i*MEM_STEP_S;if(i<M.r.length){const s=M.r[i],aIsW=s.a===c.who,st={m:'strike',z:s.z,k:Math.min(1,u/.46)},
   df=s.hit&&u>=.21?{m:'hit',z:s.z,k:Math.min(1,(u-.21)/.55)}:{m:'block',z:Math.min(3,s.g??0),k:Math.min(1,u/.6)};if(aIsW){pa=st;pb=df}else{pb=st;pa=df}}
  else{const u2=t-M.r.length*MEM_STEP_S;pa={m:'relax',z:0,k:1};pb={m:'down',z:0,k:Math.min(1,u2/1.1)}}}
 ghost(M.B,xb,y,-1,pb,al*.85);ghost(M.A,xa,y,1,pa,al)}
{const _tp=tap;tap=function(cx,cy){const[x,y]=toImg(cx,cy);if(MREP){memStop();return}let best=null,bd=1e9;for(const c of CITY.mem){const px=hS(c.y)/1.8,d=Math.hypot(x-c.x,(y-(c.y-px*.12))*1.4);if(d<Math.max(MEM_TAP_PX,px*.3)&&d<bd){bd=d;best=c}}
 if(best&&!SPOT){memPlay(best);return}return _tp(cx,cy)}}
/* бой или открытое окно — повтор гаснет */
NIGHTH.push(()=>{if(MREP&&(duel||document.querySelector('.panel.on:not(#intro)')))memStop()});
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
