window.C3D=function(THREE,AN,O){
const {F,HC,IW,IH,HZ}=O;
const V3=THREE.Vector3,Q4=THREE.Quaternion,TAU=Math.PI*2;
const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
/* ---------- clips ---------- */
const BN=AN.bones,NB=BN.length,BI={};BN.forEach((b,i)=>BI[b]=i);
const CL={};
for(const k in AN.clips){const c=AN.clips[k],s=atob(c.q),n=s.length>>1,f=new Float32Array(n);
 for(let i=0;i<n;i++){let v=s.charCodeAt(2*i)|(s.charCodeAt(2*i+1)<<8);if(v>32767)v-=65536;f[i]=v/32767}
 CL[k]={n:c.n,q:f,h:new Float32Array(c.h)}}
const ACC=new Float32Array(NB*4),ACH=new Float32Array(3);
function sample(name,u,w){const c=CL[name],fi=(((u%1)+1)%1)*c.n,a=fi|0,b=(a+1)%c.n,t=fi-a;
 for(let i=0;i<NB;i++){const ia=(a*NB+i)*4,ib=(b*NB+i)*4,o=i*4;let x=c.q[ia]*(1-t)+c.q[ib]*t,y=c.q[ia+1]*(1-t)+c.q[ib+1]*t,z=c.q[ia+2]*(1-t)+c.q[ib+2]*t,ww=c.q[ia+3]*(1-t)+c.q[ib+3]*t;
  if(ACC[o]*x+ACC[o+1]*y+ACC[o+2]*z+ACC[o+3]*ww<0){x=-x;y=-y;z=-z;ww=-ww}
  ACC[o]+=x*w;ACC[o+1]+=y*w;ACC[o+2]+=z*w;ACC[o+3]+=ww*w}
 for(let k=0;k<3;k++)ACH[k]+=(c.h[a*3+k]*(1-t)+c.h[b*3+k]*t)*w}
/* ---------- bind pose ---------- */
const EXT={HeadTop_End:'Head',LeftToe_End:'LeftToeBase',RightToe_End:'RightToeBase',LeftHandMiddle1:'LeftHand',RightHandMiddle1:'RightHand'};
const PAR={};BN.forEach((b,i)=>PAR[b]=AN.parent[i]);Object.assign(PAR,EXT);
const BP={};const bp=n=>BP[n]||(BP[n]=PAR[n]?bp(PAR[n]).clone().add(new V3(...AN.rest[n])):new V3(...AN.rest[n]));
[...BN,...Object.keys(EXT)].forEach(bp);
const CH={Hips:'Spine',Spine:'Spine1',Spine1:'Spine2',Spine2:'Neck',Neck:'Head',Head:'HeadTop_End'};
for(const s of['Left','Right'])Object.assign(CH,{[s+'Shoulder']:s+'Arm',[s+'Arm']:s+'ForeArm',[s+'ForeArm']:s+'Hand',[s+'Hand']:s+'HandMiddle1',[s+'UpLeg']:s+'Leg',[s+'Leg']:s+'Foot',[s+'Foot']:s+'ToeBase',[s+'ToeBase']:s+'Toe_End'});
const _a=new V3(),_b=new V3();
function dseg(p,b){const A=BP[b],B=BP[CH[b]];_a.subVectors(B,A);_b.subVectors(p,A);const t=cl(_b.dot(_a)/_a.lengthSq(),0,1);return _b.sub(_a.multiplyScalar(t)).length()}
function skin(p,cands,pw=4){const r=cands.map(b=>[BI[b],1/(Math.pow(dseg(p,b),pw)+1e-9)]).sort((a,b)=>b[1]-a[1]).slice(0,4);const s=r.reduce((a,x)=>a+x[1],0);return r.map(x=>[x[0],x[1]/s])}
/* ---------- geometry builder ---------- */
const col=h=>new THREE.Color(h);
function GB(){return{P:[],C:[],SI:[],SW:[],I:[],n:0}}
function addV(g,p,c,ws){g.P.push(p.x,p.y,p.z);g.C.push(c.r,c.g,c.b);for(let k=0;k<4;k++){const w=ws[k];g.SI.push(w?w[0]:0);g.SW.push(w?w[1]:0)}return g.n++}
function tri(g,a,b,c,keep,pts){if(keep&&!(keep(pts[a])&&keep(pts[b])&&keep(pts[c])))return;g.I.push(a,b,c)}
// rings: [{c:V3,t:V3(tangent),a,b}] front ref Z
function tube(g,rings,K,c,wf,o={}){const base=g.n,pts={};const fr=o.front||new V3(0,0,1);
 rings.forEach(r=>{const t=r.t.clone().normalize(),v=fr.clone().sub(t.clone().multiplyScalar(fr.dot(t))).normalize(),u=new V3().crossVectors(t,v);
  rings.indexOf(r);for(let j=0;j<K;j++){const an=j/K*TAU,sn=Math.sin(an),m=o.rf?o.rf(rings.indexOf(r),an,r):1,p=r.c.clone().addScaledVector(u,r.a*Math.cos(an)*m).addScaledVector(v,(sn>0?r.b:(r.bb||r.b))*sn*m);const ws=wf(p);const i=addV(g,p,r.col||c,ws);pts[i]=p}});
 for(let k=0;k<rings.length-1;k++)for(let j=0;j<K;j++){const a=base+k*K+j,b=base+k*K+(j+1)%K,c2=base+(k+1)*K+j,d=base+(k+1)*K+(j+1)%K;tri(g,a,c2,d,o.keep,pts);tri(g,a,d,b,o.keep,pts)}
 const cap=(k,dir)=>{const r=rings[k],ci=addV(g,r.c,r.col||c,wf(r.c));pts[ci]=r.c;for(let j=0;j<K;j++){const a=base+k*K+j,b=base+k*K+(j+1)%K;dir?tri(g,ci,b,a,o.keep,pts):tri(g,ci,a,b,o.keep,pts)}};
 if(o.capA)cap(0,true);if(o.capB)cap(rings.length-1,false)}
function ellip(g,c,r,c0,wf,o={}){const NL=o.nl||10,NJ=o.nj||14,base=g.n,pts={};
 for(let i=0;i<=NL;i++){const th=i/NL*Math.PI;for(let j=0;j<NJ;j++){const ph=j/NJ*TAU,q=new V3(r.x*Math.sin(th)*Math.cos(ph),r.y*Math.cos(th),r.z*Math.sin(th)*Math.sin(ph));if(o.rot)q.applyEuler(o.rot);if(o.d)q.multiplyScalar(o.d(th,ph));const p=q.add(c);pts[addV(g,p,c0,wf(p))]=p}}
 for(let i=0;i<NL;i++)for(let j=0;j<NJ;j++){const a=base+i*NJ+j,b=base+i*NJ+(j+1)%NJ,c2=base+(i+1)*NJ+j,d=base+(i+1)*NJ+(j+1)%NJ;tri(g,a,b,d,o.keep,pts);tri(g,a,d,c2,o.keep,pts)}}
const vr=(y,a,b,z=0,x=0)=>({c:new V3(x,y,z),t:new V3(0,1,0),a,b});
const W1=b=>()=>[[BI[b],1]];
/* ---------- body from look ---------- */
const TORSO=['Hips','Spine','Spine1','Spine2','LeftShoulder','RightShoulder','LeftArm','RightArm','LeftUpLeg','RightUpLeg'];
function body(L){const g=GB(),gl=GB();
 const skinC=col(L.skin),hairC=col(L.hc),coatC=col(L.coat),pantC=col(L.pants),shoeC=col(L.shoe),dark=col('#1a1210');
 const leather=L.hoodie||L.leather;const cg=leather?gl:g;
 const sw=L.sw||1,puff=L.hair==='hood'?.022:0;
 const hem=cl(1-(L.cl+5)*.021,.4,.97);
 // legs
 for(const s of[1,-1]){const S=s>0?'Left':'Right',x=BP[S+'UpLeg'].x;
  const rs=[[1.0,.088],[.9,.082],[.72,.072],[.55,.06],[.38,.054],[.2,.049],[.11,.047]].map(([y,r])=>{const t=(y-.084)/(.972-.084);return{c:new V3(lerp(BP[S+'Foot'].x,x,t),y,lerp(BP[S+'Foot'].z,BP[S+'UpLeg'].z,t)+.005),t:new V3(0,-1,0),a:r,b:r*1.02}});
  tube(g,rs,12,pantC,p=>skin(p,['Hips',S+'UpLeg',S+'Leg',S+'Foot']));
  ellip(gl,new V3(x,.05,.052),new V3(.042,.052,.112),shoeC.clone().lerp(col('#3b3633'),.3),p=>skin(p,[S+'Foot',S+'ToeBase']),{keep:p=>p.y>-.004,nl:8,nj:12})}
 // torso
 const tor=[[.93,.155,.112,.01],[1.0,.163,.118,.01],[1.08,.158,.114,.005],[1.16,.15,.108,0],[1.25,.158,.118,-.01],[1.33,.172*sw,.124,-.018],[1.395,.186*sw,.12,-.026],[1.44,.178*sw,.104,-.034],[1.468,.13,.085,-.036],[1.49,.07,.062,-.036]];
 const tw=p=>skin(p,TORSO);
 if(leather){tube(g,tor.map(([y,a,b,z])=>vr(y,a,b,z)),16,col(L.hoodie||L.coat),tw)}
 const open=leather?p=>!(p.z>.02&&Math.abs(p.x)<.05+(.5-cl(p.y-1,0,.5))*.02&&p.y<1.47):null;
 tube(cg,tor.map(([y,a,b,z])=>vr(y,a+.014+puff,b+.014+puff,z)),16,coatC,tw,{keep:open});
 // skirt
 if(hem<.93){const n=5,rs=[];for(let i=0;i<=n;i++){const y=lerp(.95,hem,i/n),f=i/n;rs.unshift(vr(y,.172+puff+f*(.05+puff),.128+puff+f*.04,.01-f*.005))}
  tube(cg,rs,18,coatC,p=>{const h=lerp(1,.3,cl((.95-p.y)/(.95-hem),0,1)),w=skin(p,['LeftUpLeg','RightUpLeg','LeftLeg','RightLeg'],3).map(x=>[x[0],x[1]*(1-h)]);w.unshift([BI.Hips,h]);return w.slice(0,4)},{keep:open})}
 if(L.belt)tube(cg,[vr(.975,.18+puff,.134+puff,.01),vr(1.015,.18+puff,.134+puff,.01)],16,col(L.belt),tw);
 // collar
 tube(cg,[vr(1.42,.1,.085,-.035),vr(1.47,.088,.08,-.03),vr(1.51,.078,.074,-.025)],14,coatC,p=>skin(p,['Spine2','Neck']),{keep:open?p=>!(p.z>.04&&p.y<1.45):null});
 // arms
 for(const s of[1,-1]){const S=s>0?'Left':'Right',A=BP[S+'Arm'],H=BP[S+'Hand'];
  const rs=[[.14,.062],[.2,.058],[.32,.053],[.44,.047],[.56,.044],[.66,.04],[.71,.038]].map(([x,r])=>{const t=(x-A.x*s)/(H.x*s-A.x*s);return{c:new V3(s*x,lerp(A.y,H.y,cl(t,0,1))+(x<.16?-.008:0),lerp(A.z,H.z,cl(t,0,1))),t:new V3(s,0,0),a:r+.008+puff*.6,b:r+.006+puff*.6}});
  tube(cg,rs,12,coatC,p=>skin(p,[S+'Shoulder',S+'Arm',S+'ForeArm',S+'Hand','Spine2']),{capB:true});
  ellip(g,new V3(s*.765,H.y-.004,H.z+.004),new V3(.06,.024,.044),skinC,W1(S+'Hand'),{nl:6,nj:10});
  ellip(g,new V3(s*.735,H.y-.002,H.z+.04),new V3(.03,.016,.016),skinC,W1(S+'Hand'),{nl:5,nj:8})}
 // neck & head
 tube(g,[vr(1.44,.047,.05,-.035),vr(1.53,.045,.048,-.03),vr(1.62,.048,.052,-.01)],12,skinC,p=>skin(p,['Spine2','Neck','Head']));
 const hw=W1('Head');
 ellip(g,new V3(0,1.672,.028),new V3(.078,.104,.095),skinC,hw,{nl:12,nj:16});
 ellip(g,new V3(0,1.61,.05),new V3(.058,.05,.068),skinC,hw,{nl:8,nj:12});
 ellip(g,new V3(0,1.655,.118),new V3(.014,.024,.022),skinC,hw,{nl:6,nj:8});
 for(const s of[1,-1]){ellip(g,new V3(s*.077,1.664,.018),new V3(.012,.026,.018),skinC,hw,{nl:5,nj:8});
  ellip(g,new V3(s*.031,1.69,.101),new V3(.014,.008,.006),skinC.clone().multiplyScalar(.35),hw,{nl:5,nj:8});
  ellip(g,new V3(s*.033,1.708,.104),new V3(.021,.006,.008),skinC.clone().lerp(hairC,.6),hw,{nl:4,nj:8})}
 ellip(g,new V3(0,1.617,.104),new V3(.02,.004,.005),skinC.clone().multiplyScalar(.62),hw,{nl:4,nj:8});
 const H=L.hair;
 if(H==='hood'){ellip(cg,new V3(0,1.668,.0),new V3(.106,.13,.122),coatC,p=>skin(p,['Head','Neck','Spine2'],5),{keep:p=>!(p.z>.02&&Math.abs(p.x)<.072&&p.y<1.765&&p.y>1.5),nl:12,nj:18});
  ellip(g,new V3(0,1.69,.02),new V3(.082,.1,.098),hairC,hw,{keep:p=>p.y>1.735,nl:10,nj:14})}
 else{const cap=H==='beanie',buzz=H==='buzz';
  ellip(g,new V3(0,1.684,.014),new V3(buzz?.081:.086,buzz?.1:.104,buzz?.098:.104),hairC,hw,{keep:p=>p.y>(p.z>.035?1.732:p.z>-.01?1.67:1.6),nl:12,nj:16});
  if(cap)ellip(g,new V3(0,1.704,.01),new V3(.091,.1,.106),col(L.cap),hw,{keep:p=>p.y>1.69,nl:10,nj:16});
  if(H==='long')ellip(g,new V3(0,1.55,-.045),new V3(.088,.15,.055),hairC,p=>skin(p,['Head','Neck','Spine2']),{keep:p=>p.z<.02,nl:10,nj:14});
  if(H==='bun')ellip(g,new V3(0,1.745,-.085),new V3(.042,.04,.04),hairC,hw,{nl:6,nj:10})}
 if(L.hoodie)ellip(g,new V3(0,1.49,-.1),new V3(.11,.055,.06),col(L.hoodie),p=>skin(p,['Spine2','Neck']),{nl:6,nj:12});
 return[g,gl]}
const _tube=tube,_ellip=ellip;
function street(L,VO){const g=GB(),gl=GB();const tube=(G,r,K,c,w,o)=>_tube(G,r,Math.round(K*1.6),c,w,o),ellip=(G,c0,r,cc,w,o={})=>_ellip(G,c0,r,cc,w,Object.assign({},o,{nl:Math.round((o.nl||10)*1.4),nj:Math.round((o.nj||14)*1.4)}));
 const skinC=col(L.skin).multiplyScalar(VO.skinK??1),hairC=col(L.hc),fem=!!L.fem,sw=fem?.9:(L.sw||1.04);
 const ring=(y,a,bf,bb,z,add=0)=>({c:new V3(0,y,z),t:new V3(0,1,0),a:a+add,b:bf+add,bb:bb+add});
 const tw=p=>skin(p,TORSO);
 const fold=(n,amp,from,to)=>(k,an,r)=>{const f=cl((from-r.c.y)/(from-to),0,1);return 1+amp*f*(Math.sin(an*n+k*.7)*.7+Math.sin(an*(n*2+1)+k)*.3)};
 const top=L.top||'hoodie',jk=L.jacket,topC=col(L.topc||'#141416'),jkC=col(L.jkc||'#0e0e10'),pantC=col(L.pants||'#141417');
 // ---------- pants: wide cargo ----------
 for(const s of[1,-1]){const S=s>0?'Left':'Right',x=BP[S+'UpLeg'].x;const W=fem?.94:1;
  const prof=[[1.0,.102,.1,.104],[.9,.1,.098,.1],[.78,.096,.094,.094],[.66,.09,.09,.088],[.56,.086,.088,.084],[.46,.086,.088,.086],[.36,.087,.088,.088],[.26,.088,.089,.089],[.18,.09,.092,.092],[.12,.092,.096,.096],[.085,.094,.1,.1]];
  const rs=prof.map(([y,a,bf,bb])=>{const t=(y-.084)/(.972-.084);return{c:new V3(lerp(BP[S+'Foot'].x,x,t)*(y<.5?1.08:1),y,lerp(BP[S+'Foot'].z,BP[S+'UpLeg'].z,t)+.006),t:new V3(0,-1,0),a:a*W,b:bf*W,bb:bb*W}});
  const lw=p=>skin(p,['Hips',S+'UpLeg',S+'Leg',S+'Foot']);
  tube(g,rs,16,pantC,lw,{rf:(k,an)=>1+(k>=7?.07*Math.sin(an*4+k*2.1)*(k-6)/4:.03*Math.sin(an*3+k*1.3))});
  // cargo pocket + flap on outer thigh
  const px=lerp(BP[S+'Foot'].x,x,(.6-.084)/(.888))+s*.086*W;
  ellip(g,new V3(px,.6,.01),new V3(.026,.075,.068),pantC.clone().multiplyScalar(.9),lw,{nl:6,nj:10});
  ellip(g,new V3(px+s*.006,.672,.01),new V3(.022,.014,.07),pantC.clone().multiplyScalar(.8),lw,{nl:4,nj:10});
  if(L.straps)ellip(gl,new V3(px+s*.012,.55,.06),new V3(.004,.07,.004),col('#2a2a2c'),lw,{nl:3,nj:6});
  // chunky sneakers
  const up=col(L.shoe||'#e9e7e3'),so=col(L.sole||'#dcdad6');const fw=p=>skin(p,[S+'Foot',S+'ToeBase']);const fx=BP[S+'Foot'].x*1.04;
  ellip(L.matteSole?g:gl,new V3(fx,.064,.052),new V3(.052,.052,.124),up,fw,{keep:p=>p.y>.03,nl:9,nj:16});
  ellip(L.matteSole?g:gl,new V3(fx,.022,.052),new V3(.058,.024,.134),so,fw,{nl:5,nj:16});
  ellip(gl,new V3(fx+s*.047,.062,.06),new V3(.006,.016,.065),col(L.acc||'#2a2b2e'),fw,{rot:new THREE.Euler(.25,0,0),nl:3,nj:8});
  ellip(gl,new V3(fx,.104,.098),new V3(.026,.01,.052),up.clone().multiplyScalar(.92),fw,{rot:new THREE.Euler(-.35,0,0),nl:4,nj:10})}
 // ---------- torso ----------
 const T=fem?[[.92,.15,.105,.125,.015],[.98,.152,.1,.12,.012],[1.05,.138,.09,.1,.008],[1.12,.124,.084,.092,.004],[1.2,.13,.094,.092,-.002],[1.27,.142,.112,.098,-.008],[1.33,.152,.118,.104,-.015],[1.38,.165,.11,.108,-.022],[1.42,.172,.094,.104,-.03],[1.45,.15,.076,.09,-.035],[1.475,.1,.062,.072,-.036],[1.495,.06,.052,.058,-.035]]
  :[[.92,.158,.11,.122,.015],[.98,.165,.11,.126,.012],[1.05,.156,.1,.11,.008],[1.12,.144,.096,.1,.004],[1.2,.15,.106,.1,-.002],[1.27,.163,.126,.106,-.008],[1.33,.174*sw,.132,.112,-.015],[1.38,.184*sw,.12,.116,-.022],[1.42,.19*sw,.1,.11,-.03],[1.45,.165,.08,.095,-.035],[1.475,.11,.065,.075,-.036],[1.495,.065,.055,.06,-.035]];
 const band=(lo,hi,add)=>T.filter(r=>r[0]>=lo&&r[0]<=hi).map(r=>ring(...r,add));
 const bust=(c,add)=>{if(false)for(const s of[1,-1])ellip(g,new V3(s*.056,1.325,.078+add),new V3(.058,.052,.046),c,tw,{nl:7,nj:12})};
 let armSkin=false,sleeve=0,sleeveC=topC;
 if(top==='crop'||top==='cropw'){ // bare midriff + fitted crop top
  tube(g,band(.9,1.24,0),20,skinC,tw);
  ellip(gl,new V3(0,1.075,.094),new V3(.006,.009,.004),skinC.clone().multiplyScalar(.35),tw,{nl:3,nj:6});
  tube(g,band(1.18,1.5,.004).map((r,i)=>(i===0&&(r.a+=.004),r)),20,topC,tw,{rf:fold(8,.008,1.3,1.18)});bust(topC,.004);
  if(top==='crop'){armSkin=true}else{sleeve=.004}}
 else if(top==='turtle'){tube(g,band(.9,1.5,.006),20,topC,tw,{rf:fold(8,.01,1.15,.95)});bust(topC,.006);sleeve=.006;
  tube(g,[ring(1.46,.07,.066,.066,-.03),ring(1.53,.058,.06,.058,-.026),ring(1.585,.056,.058,.058,-.016)],16,topC,p=>skin(p,['Spine2','Neck','Head']),{rf:(k,an)=>1+.05*Math.sin(an*7+k)})}
 else{ // oversized hoodie / sweatshirt
  const add=.034,rs=[ring(.84,.17,.13,.14,.016,add-.012),ring(.88,.172,.132,.142,.016,add)].concat(band(.92,1.5,add));
  tube(g,rs,22,topC,tw,{rf:fold(7,.035,1.32,.86)});bust(topC,add);sleeve=.034;
  tube(g,[ring(.83,.168,.128,.138,.016,add-.016),ring(.865,.168,.128,.138,.016,add-.014)],22,topC.clone().multiplyScalar(.85),tw);
  if(top==='hoodie'){ellip(g,new V3(0,1.0,.142),new V3(.1,.055,.012),topC.clone().multiplyScalar(.96),tw,{nl:5,nj:12});
   ellip(g,new V3(0,1.51,-.095),new V3(.15,.082,.092),topC,p=>skin(p,['Spine2','Neck']),{nl:8,nj:16,d:(t,p)=>1+.07*Math.sin(p*5)+.04*Math.sin(t*7)});
   for(const s of[1,-1])tube(gl,[{c:new V3(s*.034,1.46,.142),t:new V3(0,-1,0),a:.0035,b:.0035},{c:new V3(s*.038,1.33,.152),t:new V3(0,-1,0),a:.0035,b:.0035},{c:new V3(s*.04,1.27,.156),t:new V3(0,-1,0),a:.005,b:.005}],5,col(L.str||'#8a8884'),tw)}
  else tube(g,[ring(1.47,.085,.074,.08,-.034),ring(1.5,.075,.068,.072,-.034)],16,topC.clone().multiplyScalar(.85),p=>skin(p,['Spine2','Neck']));
  if(L.under)tube(g,[ring(.81,.17,.13,.14,.016,add-.02),ring(.85,.17,.13,.14,.016,add-.02)],22,col(L.under),tw)}
 // ---------- open jacket over ----------
 if(jk){const add=.045,open=p=>!(p.z>.03&&Math.abs(p.x)<.05+(1.5-p.y)*.06&&p.y<1.47);const JG=L.jkMatte?g:gl;
  tube(JG,[ring(.9,.18,.13,.14,.016,add)].concat(band(.98,1.48,add)),24,jkC,tw,{keep:open,rf:fold(6,.04,1.38,.92)});
  tube(JG,[ring(1.43,.13,.1,.11,-.036,.02),ring(1.47,.115,.09,.1,-.04,.02),ring(1.5,.108,.085,.098,-.042,.016)],16,jkC,p=>skin(p,['Spine2','Neck']),{keep:p=>p.z<-.01});
  for(const s of[1,-1]){if(!L.jkMatte)ellip(JG,new V3(s*.1,1.33,.15),new V3(.055,.012,.02),jkC.clone().multiplyScalar(.75),tw,{rot:new THREE.Euler(-.2,0,0),nl:3,nj:10});
   if(!L.jkMatte)for(let i=0;i<3;i++)ellip(gl,new V3(s*(.075+.004*i),1.4-i*.15,.165),new V3(.007,.007,.004),col('#9a9aa0'),tw,{nl:3,nj:6})}
  sleeve=.042;sleeveC=jkC;armSkin=false}
 // ---------- shoulders ----------
 for(const s of[1,-1]){const S=s>0?'Left':'Right';if(armSkin){ellip(g,new V3(s*.15,1.43,-.03),new V3(.05,.045,.05),skinC,p=>skin(p,[S+'Shoulder',S+'Arm','Spine2']),{nl:7,nj:10})}
  else ellip(sleeveC===jkC&&!L.jkMatte?gl:g,new V3(s*(.17+sleeve*.5)*sw,1.41,-.03),new V3(.06+sleeve*.6,.055+sleeve*.4,.066+sleeve*.6),sleeveC,p=>skin(p,[S+'Shoulder',S+'Arm','Spine2']),{nl:8,nj:12})}
 // ---------- arms ----------
 for(const s of[1,-1]){const S=s>0?'Left':'Right',A=BP[S+'Arm'],H=BP[S+'Hand'];const aw=p=>skin(p,[S+'Shoulder',S+'Arm',S+'ForeArm',S+'Hand','Spine2']);
  const prof=fem?[[.15,.048,.05],[.2,.046,.048],[.27,.043,.046],[.36,.038,.039],[.43,.035,.035],[.5,.036,.035],[.6,.031,.028],[.665,.027,.024]]:[[.15,.058,.06],[.2,.055,.057],[.27,.052,.056],[.36,.046,.047],[.43,.043,.043],[.5,.045,.044],[.6,.039,.036],[.665,.034,.03]];
  if(armSkin){const rs=prof.map(([x,a,b])=>{const t=(x-A.x*s)/(H.x*s-A.x*s);return{c:new V3(s*x,lerp(A.y,H.y,cl(t,0,1)),lerp(A.z,H.z,cl(t,0,1))),t:new V3(s,0,0),a,b}});tube(g,rs,12,skinC,aw)}
  else{const big=sleeve>.04,G2=big&&!L.jkMatte?gl:g;const rs=prof.map(([x,a,b],i)=>{const t=(x-A.x*s)/(H.x*s-A.x*s);const cuff=i>=prof.length-2?(big?.006:.012):0;return{c:new V3(s*x,lerp(A.y,H.y,cl(t,0,1)),lerp(A.z,H.z,cl(t,0,1))),t:new V3(s,0,0),a:a+.008+sleeve*.55+cuff,b:b+.008+sleeve*.55+cuff}});
   tube(G2,rs,14,sleeveC,aw,{capB:true,rf:(k,an)=>1+(k>=4?.07*Math.sin(an*4+k*1.7):.02*Math.sin(an*6))})}
  tube(g,[{c:new V3(s*.65,H.y,H.z),t:new V3(s,0,0),a:fem?.025:.03,b:fem?.022:.026},{c:new V3(s*.72,H.y,H.z),t:new V3(s,0,0),a:fem?.024:.028,b:fem?.021:.024}],10,skinC,W1(S+'Hand'));
  if(L.watch&&s>0)tube(gl,[{c:new V3(s*.69,H.y,H.z),t:new V3(s,0,0),a:.033,b:.03},{c:new V3(s*.705,H.y,H.z),t:new V3(s,0,0),a:.033,b:.03}],10,col('#1a1a1c'),W1(S+'Hand'));
  if(L.bracelet&&s<0)tube(gl,[{c:new V3(s*.69,H.y,H.z),t:new V3(s,0,0),a:.031,b:.028},{c:new V3(s*.697,H.y,H.z),t:new V3(s,0,0),a:.031,b:.028}],10,col('#b8b8bc'),W1(S+'Hand'));
  const hw=W1(S+'Hand'),hs=fem?.88:1;ellip(g,new V3(s*.755,H.y-.002,H.z+.003),new V3(.046*hs,.017*hs,.042*hs),skinC,hw,{nl:6,nj:12});
  [.028,.01,-.008,-.025].forEach((dz,i)=>{const len=[.075,.083,.078,.062][i]*hs,r0=[.0098,.0102,.0096,.0085][i]*hs;const pts=[0,.45,1].map(f=>new V3(s*(.79+len*f),H.y-.004-f*f*.03,H.z+dz*hs-f*.004*(i-1.5)));
   tube(g,pts.map((p,j)=>({c:p,t:new V3(s,-(j?.4:0),0),a:r0*(1-j*.18),b:r0*(1-j*.18)})),7,skinC,hw,{capB:true})});
  tube(g,[{c:new V3(s*.735,H.y-.006,H.z+.03),t:new V3(s*.6,-.2,.8),a:.012*hs,b:.012*hs},{c:new V3(s*.765,H.y-.016,H.z+.062),t:new V3(s*.6,-.3,.8),a:.0105*hs,b:.0105*hs},{c:new V3(s*.79,H.y-.024,H.z+.08),t:new V3(s*.5,-.3,.8),a:.009*hs,b:.009*hs}],7,skinC,hw,{capB:true})}
 // ---------- belt ----------
 if(L.belt){tube(gl,[ring(.97,.152,.105,.122,.014,.01),ring(1.01,.152,.105,.122,.014,.01)],20,col('#0c0c0d'),tw);ellip(gl,new V3(0,.99,.122),new V3(.026,.02,.006),col('#b0b0b4'),tw,{nl:3,nj:8})}
 // ---------- neck, chain, earrings ----------
 tube(g,[ring(1.44,fem?.044:.05,fem?.046:.052,.05,-.032),ring(1.53,fem?.04:.046,fem?.044:.05,.046,-.026),ring(1.6,fem?.042:.047,fem?.043:.048,.05,-.012)],14,skinC.clone().multiplyScalar(VO.face?1:(VO.headK??1)*1.3),p=>skin(p,['Spine2','Neck','Head']));
 if(L.chain){const n=18,pts=[];for(let i=0;i<=n;i++){const a=Math.PI*(i/n);pts.push({c:new V3(Math.cos(a)*.075,1.33+ (1-Math.sin(a))*.13,.08+Math.sin(a)*.065),t:new V3(-Math.sin(a),Math.cos(a)*.3,0),a:.0022,b:.0022})}tube(gl,pts,4,col('#c8c8cc'),tw)}
 const hw=W1('Head');if(L.ear)for(const s of[1,-1])ellip(gl,new V3(s*.094,1.628,-.03),new V3(.004,.007,.004),col('#c8c4b8'),hw,{nl:3,nj:6});
 // ---------- hair extras (around facecap head: centre ~(0,1.665,0), r .093/.115/.115) ----------
 const H=L.hair;const hc=hairC;let sd=11;
 const headC=skinC.clone().multiplyScalar(VO.headK??1);if(!VO.face){const hh=W1('Head');ellip(g,new V3(0,1.687,.008),new V3(.08,.1,.097),headC,hh,{nl:14,nj:18});ellip(g,new V3(0,1.642,.046),new V3(.07,.083,.081),headC,hh,{nl:12,nj:16});
  ellip(g,new V3(0,1.598,.052),new V3(fem?.054:.06,.04,.066),headC,hh,{nl:8,nj:14});ellip(g,new V3(0,1.578,.098),new V3(.021,.019,.018),headC,hh,{nl:6,nj:10});
  tube(g,[{c:new V3(0,1.7,.1),t:new V3(0,-.4,1),a:.0085,b:.008},{c:new V3(0,1.672,.112),t:new V3(0,-.6,1),a:.0105,b:.01},{c:new V3(0,1.654,.12),t:new V3(0,-.8,1),a:.012,b:.012}],8,headC,hh);ellip(g,new V3(0,1.65,.121),new V3(.0135,.012,.013),headC,hh,{nl:6,nj:10});
  for(const s of[1,-1])ellip(g,new V3(s*.08,1.668,.008),new V3(.011,.029,.019),headC,hh,{nl:6,nj:10});
  const th=H==='hightop'?.004:H==='bun'?.006:.012,lg=H==='long'||H==='longw';
  ellip(g,new V3(0,1.69,.004),new V3(.083+th,.103+th,.103+th),hairC,hh,{keep:p=>p.y>(p.z>.04?1.735:p.z>-.005?1.67+(Math.abs(p.x)>.07?0:.03):lg?1.56:1.6),nl:14,nj:20,d:(t,p)=>1+.03*Math.sin(p*11+t*5)*Math.sin(t*2.)})}
const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const strand=(pts,w,th,c,fr,tp=.5)=>{const rs=pts.map((p,i)=>{const f=i/(pts.length-1),nx=i<pts.length-1?pts[i+1].clone().sub(p):p.clone().sub(pts[i-1]);return{c:p,t:nx.normalize(),a:th*(1-f*.55),b:w*(1-f*tp)}});
  tube(g,rs,6,c,p=>p.y>1.6?[[BI.Head,1]]:skin(p,['Head','Neck','Spine2']),{front:fr||new V3(0,0,1),capB:true})};
 if(H==='long'||H==='longw'){const wav=H==='longw'?.016:.006,len=L.len||1.18;
  const HXK=VO.face?1:.93,hx=y=>HXK*.093*Math.sqrt(Math.max(0,1-((y-1.665)/.115)**2)),hz=y=>HXK*.116*Math.sqrt(Math.max(0,1-((y-1.665)/.118)**2));
  const RR=y=>{if(y>1.6)return[hx(y)+.006,hz(y)+.01];const t=cl((1.6-y)/.16,0,1),e=t*t*(3-2*t);return[lerp(hx(1.6)+.006,.124,e),lerp(hz(1.6)+.01,.16,e)]};
  for(let i=0;i<48;i++){const u=i/47,a=Math.PI*(-.08+u*1.16),ph=rn()*6,c=hc.clone().multiplyScalar(.8+rn()*.32),ln=len+(rn()-.5)*.14;const pts=[];
   for(let k=0;k<=10;k++){const f=k/10,y=lerp(1.748,ln,f),[rx,rz]=RR(y);let x=Math.cos(a)*rx,z=-Math.sin(a)*rz;if(y<1.52)z=Math.min(z,-.075-.03*cl((1.52-y)/.2,0,1));
    x+=Math.sin(f*9+ph)*wav*f;z+=Math.cos(f*7+ph)*wav*f*.5;pts.push(new V3(x,y,z))}
   strand(pts,.05,.006,c,new V3(Math.sin(a),0,Math.cos(a)),.55)}
  for(let i=0;i<7;i++){const a=Math.PI*(-.05+rn()*1.1),ph=rn()*6,ln=len+(rn()-.3)*.18,o=.012+rn()*.022;const pts=[];for(let k=0;k<=8;k++){const f=k/8,y=lerp(1.7,ln,f),[rx,rz]=RR(y);let x=Math.cos(a)*(rx+o*f),z=-Math.sin(a)*(rz+o*f);if(y<1.52)z=Math.min(z,-.08);pts.push(new V3(x+Math.sin(f*11+ph)*.012*f,y,z))}strand(pts,.007,.003,hc,new V3(Math.sin(a),0,Math.cos(a)),.9)}
  for(const s of[1,-1])for(let j=0;j<(L.front??4);j++){const ph=rn()*6,c=hc.clone().multiplyScalar(.8+rn()*.3),ln=len+.08+(rn()-.5)*.05;const pts=[];
   for(let k=0;k<=10;k++){const f=k/10,y=lerp(1.735,ln,f);const t=cl((1.58-y)/.14,0,1),e=t*t*(3-2*t);
    const x=s*lerp(hx(Math.max(y,1.56))+.006+.004*j,.1+.01*j,e),z=lerp(.045-.012*j,.085-.01*j,e);
    pts.push(new V3(x+Math.sin(f*8+ph)*wav*f*1.3,y,z+Math.cos(f*6+ph)*wav*f*.4))}strand(pts,.026,.007,c,new V3(s*.2,0,.98))}}
 if(H==='bun'){ellip(g,new V3(0,1.81,-.045),new V3(.045,.042,.044),hc,hw,{nl:8,nj:12,d:(t,p)=>1+.08*Math.sin(p*7+t*5)});for(let i=0;i<3;i++){const s=i?(i===1?1:-1):0;strand([new V3(s*.08,1.71,.06),new V3(s*.095,1.66,.07),new V3(s*.1,1.6,.08)],.012,.004,hc)}}
 if(H==='hightop')ellip(g,new V3(0,1.795,-.008),new V3(.088,.052,.1),hc,hw,{keep:p=>p.y>1.75,nl:9,nj:16,d:(t,p)=>1+.05*Math.sin(p*17)*Math.sin(t*13)});
 if(H==='wavy'||H==='fringe'){const n=H==='wavy'?13:7;
  for(let i=0;i<n;i++){const a=rn()*TAU,r=rn()*.07,c=hc.clone().multiplyScalar(.8+rn()*.35);const x=Math.cos(a)*r,z=Math.sin(a)*r*.9+.0;const y=1.756+Math.sqrt(Math.max(0,1-(r/.1)**2))*.01+(rn()-.4)*.012;
   ellip(g,new V3(x,y-.006,z),new V3(.034,.011,.046),c,hw,{rot:new THREE.Euler(H==='slick'?-.3:-.6+rn()*.5,rn()*.6,rn()*.4),nl:5,nj:9,d:(t,p)=>1+.12*Math.sin(p*5+t*4)})}
  if(H==='fringe')for(let i=0;i<4;i++){const x=(i-1.5)*.03+(rn()-.5)*.01;strand([new V3(x,1.765,.065),new V3(x*1.1,1.745,.1),new V3(x*1.2+.01,1.715,.112)],.016,.007,hc)}}
 return[g,gl]}

function body2(L,VO){const g=GB(),gl=GB();
 const skinC=col(L.skin),hairC=col(L.hc),coatC=col(L.coat),pantC=col(L.pants),shoeC=col(L.shoe).lerp(col('#3b3633'),.25);
 const lipC=skinC.clone().multiply(col('#c98a80')).multiplyScalar(1.15),darkC=skinC.clone().multiplyScalar(.28);
 const leather=L.hoodie||L.leather;const cg=leather?gl:g;
 const sw=L.sw||1,puff=L.hair==='hood'||L.puffy?.024:0,hem=cl(1-(L.cl+5)*.021,.4,.97);
 const wetK=VO.wet?1:0;
 const shadeY=(c,p)=>{if(!wetK)return c;const w=cl((1.43-p.y)/.06,0,1)*cl((p.y-1.36)/.04,0,1)+cl((hem+.12-p.y)/.12,0,1)*.7;return c.clone().multiplyScalar(1-.35*w)};
 const tw=p=>skin(p,TORSO);
 const fold=(n,amp,from,to)=>(k,an,r)=>{const f=cl((from-r.c.y)/(from-to),0,1);return 1+amp*f*(Math.sin(an*n+k*.7)*.7+Math.sin(an*(n*2+1)+k)*.3)};
 // ---- legs ----
 for(const s of[1,-1]){const S=s>0?'Left':'Right',x=BP[S+'UpLeg'].x;
  const prof=[[1.0,.092,.09,.095],[.92,.088,.086,.09],[.8,.082,.08,.084],[.68,.072,.07,.072],[.58,.064,.064,.062],[.52,.06,.062,.058],[.44,.06,.058,.068],[.35,.061,.055,.07],[.25,.052,.048,.056],[.16,.046,.045,.048],[.1,.048,.05,.05]];
  const rs=prof.map(([y,a,bf,bb])=>{const t=(y-.084)/(.972-.084);return{c:new V3(lerp(BP[S+'Foot'].x,x,t),y,lerp(BP[S+'Foot'].z,BP[S+'UpLeg'].z,t)+.004),t:new V3(0,-1,0),a:a+.006,b:bf+.008,bb:bb+.006}});
  tube(g,rs,14,pantC,p=>skin(p,['Hips',S+'UpLeg',S+'Leg',S+'Foot']),{rf:(k,an)=>1+.025*Math.sin(an*5+k*1.3)*(k>7?1:.3)});
  ellip(gl,new V3(x,.052,.05),new V3(.043,.046,.112),shoeC,p=>skin(p,[S+'Foot',S+'ToeBase']),{keep:p=>p.y>.014,nl:9,nj:14});
  ellip(gl,new V3(x,.013,.05),new V3(.047,.014,.122),shoeC.clone().multiplyScalar(.55),p=>skin(p,[S+'Foot',S+'ToeBase']),{nl:5,nj:14})}
 // ---- body under clothes (torso) ----
 const tor=[[.92,.158,.11,.122,.015],[.98,.165,.11,.126,.012],[1.05,.156,.1,.11,.008],[1.12,.144,.096,.1,.004],[1.2,.15,.106,.1,-.002],[1.27,.163,.126,.106,-.008],[1.33,.174*sw,.132,.112,-.015],[1.38,.184*sw,.12,.116,-.022],[1.42,.19*sw,.1,.11,-.03],[1.45,.165,.08,.095,-.035],[1.475,.11,.065,.075,-.036],[1.495,.065,.055,.06,-.035]];
 const ring=(y,a,bf,bb,z,add=0)=>({c:new V3(0,y,z),t:new V3(0,1,0),a:a+add,b:bf+add,bb:bb+add});
 if(leather)tube(g,tor.map(r=>ring(...r,.006)),20,col(L.hoodie||L.coat),tw,{rf:fold(6,.02,1.3,.9)});
 const open=leather?p=>!(p.z>.02&&Math.abs(p.x)<.05+(.5-cl(p.y-1,0,.5))*.03&&p.y<1.47):null;
 const quilt=puff?(k,an,r)=>1+.035*Math.abs(Math.sin(r.c.y*48)):null;
 const coatRing=tor.map(r=>ring(...r,.016+puff));
 tube(cg,coatRing,22,coatC,tw,{keep:open,rf:quilt||fold(7,.012,1.3,.95)});
 // deltoids / shoulder pads
 for(const s of[1,-1]){const S=s>0?'Left':'Right';ellip(cg,new V3(s*.172*sw,1.415,-.032),new V3(.066+puff,.06+puff*.6,.07+puff),coatC,p=>skin(p,[S+'Shoulder',S+'Arm','Spine2']),{nl:8,nj:12})}
 // skirt with drape folds
 if(hem<.93){const n=7,rs=[];for(let i=0;i<=n;i++){const y=lerp(.95,hem,i/n),f=i/n;rs.unshift(ring(y,.172+puff+f*(.055+puff),.13+puff+f*.045,.136+puff+f*.05,.012-f*.004))}
  tube(cg,rs,26,coatC,p=>{const h=lerp(1,.3,cl((.95-p.y)/(.95-hem),0,1)),w=skin(p,['LeftUpLeg','RightUpLeg','LeftLeg','RightLeg'],3).map(x=>[x[0],x[1]*(1-h)]);w.unshift([BI.Hips,h]);return w.slice(0,4)},
   {keep:open,rf:(k,an)=>{const f=1-k/n;return 1+(.05*Math.sin(an*9+1.3)+.025*Math.sin(an*17))*f*f+(Math.abs(Math.sin(an))<.18&&Math.sin(an)>0?-.0:0)}})
  // pockets & front seam
  for(const s of[1,-1])ellip(cg,new V3(s*.15,.9,.11),new V3(.055,.012,.02),coatC.clone().multiplyScalar(.82),p=>skin(p,['Hips',s>0?'LeftUpLeg':'RightUpLeg']),{rot:new THREE.Euler(0,s*.55,0),nl:4,nj:8})}
 if(!leather&&!puff){ // lapels + buttons
  for(const s of[1,-1])tube(cg,[{c:new V3(s*.035,1.44,.11),t:new V3(s*.35,-1,.08),a:.03,b:.005},{c:new V3(s*.06,1.33,.128),t:new V3(s*.1,-1,0),a:.042,b:.005},{c:new V3(s*.035,1.2,.132),t:new V3(-s*.3,-1,0),a:.012,b:.004}],8,coatC.clone().multiplyScalar(.82),tw);
  for(let i=0;i<4;i++)ellip(gl,new V3(.012,1.24-i*.09,.13+(i>1?-.004:0)),new V3(.009,.009,.005),coatC.clone().multiplyScalar(.45),tw,{nl:3,nj:6})}
 if(L.belt){tube(cg,[ring(.975,.18+puff,.135,.14,.012),ring(1.02,.18+puff,.135,.14,.012)],20,col(L.belt),tw);ellip(gl,new V3(0,.998,.142),new V3(.022,.02,.008),col('#8a7a5a'),tw,{nl:3,nj:8})}
 if(leather){tube(gl,[ring(1.0,.02,.006,.006,.128),ring(1.45,.02,.006,.006,.128)],6,col('#0b0b0c'),tw)}
 // collar (raised)
 tube(cg,[ring(1.42,.1,.088,.09,-.035),ring(1.47,.09,.083,.085,-.032),ring(1.53,.082,.08,.08,-.03)],16,coatC.clone().multiplyScalar(.95),p=>skin(p,['Spine2','Neck']),{keep:open?p=>!(p.z>.04&&p.y<1.45):p=>!(p.z>.07&&p.y>1.47)});
 // scarf (wardrobe)
 if(L.scarf){tube(g,[ring(1.44,.098,.1,.092,-.025),ring(1.48,.092,.095,.088,-.025),ring(1.52,.084,.088,.082,-.022)],18,col(L.scarf),p=>skin(p,['Spine2','Neck']),{rf:(k,an)=>1+.06*Math.sin(an*5+k)});
  ellip(g,new V3(.05,1.32,.135),new V3(.035,.12,.015),col(L.scarf),tw,{rot:new THREE.Euler(.1,0,.12),nl:6,nj:8})}
 // ---- arms ----
 for(const s of[1,-1]){const S=s>0?'Left':'Right',A=BP[S+'Arm'],H=BP[S+'Hand'];
  const prof=[[.15,.058,.06],[.2,.055,.057],[.27,.052,.056],[.36,.046,.047],[.43,.043,.043],[.5,.045,.044],[.6,.039,.036],[.665,.034,.03]];
  const rs=prof.map(([x,a,b],i)=>{const t=(x-A.x*s)/(H.x*s-A.x*s);const sl=i>=prof.length-2?.012:0;return{c:new V3(s*x,lerp(A.y,H.y,cl(t,0,1)),lerp(A.z,H.z,cl(t,0,1))),t:new V3(s,0,0),a:a+.014+puff*.6+sl,b:b+.012+puff*.6+sl}});
  tube(cg,rs,14,coatC,p=>skin(p,[S+'Shoulder',S+'Arm',S+'ForeArm',S+'Hand','Spine2']),{capB:true,rf:(k,an)=>1+(k===4||k===5?.06*Math.sin(an*4+k):.012*Math.sin(an*6))});
  // wrist
  tube(g,[{c:new V3(s*.66,H.y,H.z),t:new V3(s,0,0),a:.03,b:.026},{c:new V3(s*.72,H.y,H.z),t:new V3(s,0,0),a:.028,b:.024}],10,skinC,W1(S+'Hand'));
  // hand: palm + fingers + thumb
  const hw=W1(S+'Hand');ellip(g,new V3(s*.755,H.y-.002,H.z+.003),new V3(.046,.017,.042),skinC,hw,{nl:6,nj:12});
  [.028,.01,-.008,-.025].forEach((dz,i)=>{const len=[.075,.083,.078,.062][i],r0=[.0098,.0102,.0096,.0085][i];const pts=[0,.45,1].map(f=>new V3(s*(.79+len*f),H.y-.004-f*f*.03,H.z+dz-f*.004*(i-1.5)));
   tube(g,pts.map((p,j)=>({c:p,t:new V3(s,-(j?.4:0)*1,0),a:r0*(1-j*.18),b:r0*(1-j*.18)})),7,skinC,hw,{capB:true})});
  tube(g,[{c:new V3(s*.735,H.y-.006,H.z+.03),t:new V3(s*.6,-.2,.8),a:.012,b:.012},{c:new V3(s*.765,H.y-.016,H.z+.062),t:new V3(s*.6,-.3,.8),a:.0105,b:.0105},{c:new V3(s*.79,H.y-.024,H.z+.08),t:new V3(s*.5,-.3,.8),a:.009,b:.009}],7,skinC,hw,{capB:true})}
 // ---- neck ----
 tube(g,[ring(1.44,.05,.052,.05,-.032),ring(1.53,.043,.046,.044,-.026),ring(1.6,.042,.044,.046,-.012)].concat(VO.face||VO.scan?[ring(1.625,.042,.05,.045,-.004),ring(1.645,.036,.045,.04,.0)]:[]),14,skinC,p=>skin(p,['Spine2','Neck','Head']));
 const hw=W1('Head');
 // ---- head ----
 if(!VO.scan&&!VO.face){
  ellip(g,new V3(0,1.687,.008),new V3(.077,.098,.094),skinC,hw,{nl:14,nj:18});                       // cranium
  ellip(g,new V3(0,1.643,.046),new V3(.068,.082,.08),skinC,hw,{nl:12,nj:16});                         // face mass
  ellip(g,new V3(0,1.598,.052),new V3(.058,.04,.066),skinC,hw,{nl:8,nj:14});                          // jaw
  ellip(g,new V3(0,1.578,.098),new V3(.022,.019,.018),skinC,hw,{nl:6,nj:10});                         // chin
  for(const s of[1,-1]){
   ellip(g,new V3(s*.046,1.66,.086),new V3(.026,.017,.02),skinC,hw,{nl:6,nj:10});                     // cheekbone
   ellip(g,new V3(s*.031,1.689,.088),new V3(.0125,.0125,.0125),col('#cfc6bb').multiplyScalar(.75),hw,{nl:6,nj:10}); // eyeball
   ellip(gl,new V3(s*.031,1.689,.0995),new V3(.0062,.0062,.0018),col(L.eye||'#3a2a1e'),hw,{nl:4,nj:10});  // iris
   ellip(gl,new V3(s*.031,1.689,.1012),new V3(.0028,.0028,.001),col('#050505'),hw,{nl:3,nj:8});        // pupil
   ellip(g,new V3(s*.031,1.6925,.09),new V3(.0152,.0105,.0142),skinC.clone().multiplyScalar(.93),hw,{keep:p=>p.y>1.6905,nl:7,nj:12}); // upper lid
   ellip(g,new V3(s*.031,1.6865,.0895),new V3(.0148,.007,.0138),skinC.clone().multiplyScalar(.96),hw,{keep:p=>p.y<1.6855,nl:6,nj:12}); // lower lid
   ellip(g,new V3(s*.034,1.7055,.098),new V3(.022,.0045,.008),skinC.clone().lerp(hairC,.75),hw,{rot:new THREE.Euler(0,0,s*-.12),nl:4,nj:8}); // brow
   ellip(g,new V3(s*.078,1.668,.008),new V3(.011,.029,.019),skinC,hw,{nl:6,nj:10});                   // ear
   ellip(g,new V3(s*.0835,1.668,.01),new V3(.004,.018,.011),skinC.clone().multiplyScalar(.6),hw,{nl:4,nj:8});
   ellip(g,new V3(s*.0115,1.645,.11),new V3(.0095,.0085,.0105),skinC,hw,{nl:5,nj:8})}                // nostril wing
  ellip(g,new V3(0,1.708,.098),new V3(.062,.012,.016),skinC,hw,{nl:5,nj:12});                         // brow ridge
  tube(g,[{c:new V3(0,1.7,.1),t:new V3(0,-.4,1),a:.0085,b:.008},{c:new V3(0,1.672,.112),t:new V3(0,-.6,1),a:.0105,b:.01},{c:new V3(0,1.654,.12),t:new V3(0,-.8,1),a:.012,b:.012}],8,skinC,hw);
  ellip(g,new V3(0,1.65,.121),new V3(.0135,.012,.013),skinC,hw,{nl:6,nj:10});                          // nose tip
  ellip(g,new V3(0,1.6225,.105),new V3(.0205,.0058,.0085),lipC,hw,{nl:5,nj:12});                       // upper lip
  ellip(g,new V3(0,1.6135,.1035),new V3(.019,.0068,.0085),lipC.clone().multiplyScalar(1.05),hw,{nl:5,nj:12});
  ellip(gl,new V3(0,1.618,.1045),new V3(.019,.0011,.006),darkC,hw,{nl:3,nj:10});                       // mouth line
  if(L.stubble)ellip(g,new V3(0,1.605,.05),new V3(.0605,.046,.07),skinC.clone().lerp(hairC,.32),hw,{keep:p=>p.z>.03&&p.y<1.632&&!(p.y>1.6&&Math.abs(p.x)<.024&&p.z>.09),nl:9,nj:16});
 }
 // ---- hair ----
 const H=L.hair,hairM=hairC;
 if(H==='hood'){ellip(cg,new V3(0,1.668,VO.face?-.02:-.005),new V3(VO.face?.118:.108,VO.face?.14:.132,VO.face?.135:.124),coatC,p=>skin(p,['Head','Neck','Spine2'],5),{keep:p=>!(p.z>.03&&Math.abs(p.x)<.07&&p.y<1.765&&p.y>1.5),nl:14,nj:20,d:(t,p)=>1+.03*Math.sin(p*7+t*3)});
  if(L.fur)tube(g,[0,1,2,3,4,5,6,7,8,9,10,11,12].map(i=>{const a=i/12*TAU;return{c:new V3(Math.cos(a)*.074,1.632+Math.sin(a)*.128,.11-Math.abs(Math.sin(a))*.0),t:new V3(-Math.sin(a),Math.cos(a),0),a:.02,b:.02}}).concat([]),7,col(L.fur),hw,{rf:(k,an)=>1+.35*Math.sin(an*5+k*3)});
  ellip(g,new V3(0,1.705,.03),new V3(.08,.09,.095),hairM,hw,{keep:p=>p.y>1.74,nl:10,nj:14})}
 else if(L.hoodUp){ellip(g,new V3(0,1.672,VO.face?-.022:-.01),new V3(VO.face?.116:.106,VO.face?.136:.128,VO.face?.132:.12),col(L.hoodie),p=>skin(p,['Head','Neck','Spine2'],5),{keep:p=>!(p.z>.04&&Math.abs(p.x)<.068&&p.y<1.76&&p.y>1.52),nl:14,nj:20,d:(t,p)=>1+.025*Math.sin(p*6+t*4)})}
 else{const buzz=H==='buzz';
  const FZ=VO.face?1:0;if(!FZ)ellip(g,new V3(0,FZ?1.668:1.69,FZ?-.004:.006),new V3((buzz?.08:.086)+FZ*.002,(buzz?.1:.106)+FZ*.006,(buzz?.098:.106)+FZ*.002),hairM,hw,{keep:p=>p.y>(p.z>.04?1.733-FZ*.005:p.z>-.005?1.668+(Math.abs(p.x)>.07?.0:.03):1.6),nl:14,nj:18,d:buzz?null:(t,p)=>1+.035*Math.sin(p*11+t*5)*Math.sin(t*2.)});
  if(!VO.face&&(H==='short'||H==='bun'))ellip(g,new V3(.012,VO.face?1.745:1.752,VO.face?.055:.06),new V3(.07,.024,.045),hairM,hw,{rot:new THREE.Euler(-.35,0,-.12),nl:6,nj:12});
  if(H==='long'){ellip(g,new V3(0,1.56,VO.face?-.07:-.045),new V3(.092,.16,.058),hairM,p=>skin(p,['Head','Neck','Spine2']),{keep:p=>p.z<.02,nl:12,nj:16,d:(t,p)=>1+.04*Math.sin(p*13)});
   for(const s of[1,-1])ellip(g,new V3(s*(VO.face?.088:.072),1.625,VO.face?-.01:.02),new V3(.022,.1,.05),hairM,hw,{nl:8,nj:10,d:(t,p)=>1+.06*Math.sin(t*9)});
   if(!VO.face)ellip(g,new V3(-.02,1.745,.07),new V3(.068,.03,.045),hairM,hw,{rot:new THREE.Euler(-.4,0,.2),nl:6,nj:12})}
  if(H==='bun')ellip(g,new V3(0,1.75,VO.face?-.115:-.088),new V3(.044,.042,.042),hairM,hw,{nl:8,nj:12,d:(t,p)=>1+.06*Math.sin(p*9+t*7)});
  if(H==='beanie'||L.beanie)ellip(g,new V3(0,1.71,VO.face?-.02:.008),new V3(VO.face?.1:.093,.102,VO.face?.118:.108),col(L.cap),hw,{keep:p=>p.y>1.695,nl:12,nj:18,d:(t,p)=>1+.012*Math.sin(p*24)});
  if(L.flatcap){ellip(g,new V3(0,1.73,-.012),new V3(.102,.06,.12),col(L.flatcap),hw,{keep:p=>p.y>1.715,nl:10,nj:18});ellip(g,new V3(0,1.722,.1),new V3(.075,.008,.06),col(L.flatcap).multiplyScalar(.85),hw,{nl:4,nj:14})}}
 if(L.hoodie&&!L.hoodUp)ellip(g,new V3(0,1.49,-.1),new V3(.115,.058,.065),col(L.hoodie),p=>skin(p,['Spine2','Neck']),{nl:7,nj:14,d:(t,p)=>1+.06*Math.sin(p*5)});
 // raindrops beading on shoulders / hair / hood
 if(VO.wet){let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;const dc=col('#c9d4e2');
  for(let i=0;i<70;i++){const a=rn()*TAU;let p;if(i<44){const s=rn()<.5?1:-1;p=new V3(s*(.06+rn()*.17),1.45+rn()*.03-Math.max(0,(Math.abs(s*(.06+rn()*.17))-.15))*.6,-.03+(rn()-.5)*.17)}else p=new V3(Math.cos(a)*.07*rn(),1.775+.002-rn()*.02,Math.sin(a)*.08*rn());
   ellip(gl,p,new V3(.0035+rn()*.003,.003+rn()*.0025,.0035+rn()*.003),dc,i<44?tw:hw,{nl:3,nj:6})}}
 return[g,gl]}

function toGeo(g){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(g.P,3));G.setAttribute('color',new THREE.Float32BufferAttribute(g.C,3));
 G.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(g.SI,4));G.setAttribute('skinWeight',new THREE.Float32BufferAttribute(g.SW,4));G.setIndex(g.I);G.computeVertexNormals();return G}
/* ---------- renderer ---------- */
const R=new THREE.WebGLRenderer({canvas:O.canvas,antialias:!!O.aa,alpha:false,powerPreference:'high-performance',stencil:false});
R.outputColorSpace=THREE.SRGBColorSpace;R.autoClear=false;R.setClearColor(0x050608,1);
const scene=new THREE.Scene(),world=new THREE.Group();scene.add(world);
scene.fog=new THREE.Fog(0x1b1f2a,10,95);
const cam=new THREE.PerspectiveCamera(2*Math.atan(HZ/F)*180/Math.PI,IW/(2*HZ),.1,300);cam.position.set(0,HC,0);
const hemi=new THREE.HemisphereLight(0x56607a,0x2a2018,.3);scene.add(hemi);
const moon=new THREE.DirectionalLight(0xaebdf0,1.1);moon.position.set(9,14,-24);scene.add(moon);scene.add(moon.target);
const MIR={value:0};
const tex=new THREE.Texture(O.bg);tex.colorSpace=THREE.NoColorSpace;tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;
const UB={uSoft:{value:0},tBg:{value:tex},uOff:{value:new THREE.Vector2()},uV:{value:1},uRS:{value:1},uH:{value:1},uFlash:{value:0},uDof:{value:0},uFoc:{value:6},uLin:{value:0}};
const tri3=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));return g};
const VS='void main(){gl_Position=vec4(position.xy,0.,1.);}';
const bgM=new THREE.ShaderMaterial({uniforms:UB,vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:`uniform float uSoft;uniform sampler2D tBg;uniform vec2 uOff;uniform float uV,uRS,uH,uFlash,uDof,uFoc,uLin;
void main(){vec2 fc=vec2(gl_FragCoord.x,uH-gl_FragCoord.y)/uRS;vec2 uv=(fc-uOff)/uV/vec2(${IW}.,${IH}.);
if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){gl_FragColor=vec4(.02,.023,.03,1.);return;}
vec3 c=texture2D(tBg,vec2(uv.x,1.-uv.y)).rgb;
if(uDof>0.){float iy=uv.y*${IH}.;float iD=iy>${HZ}.?(iy-${HZ}.)/(${F}.*${HC}):0.;float coc=uDof*clamp(abs(iD-1./uFoc)*uFoc*1.4,0.,1.)/uV/${IW}.;
 vec3 acc=c;float n=1.;for(int i=1;i<48;i++){float fi=float(i);float r=sqrt(fi/48.)*coc;float a=fi*2.39996;vec2 o=vec2(cos(a),sin(a)*1.777)*r;vec3 s2=texture2D(tBg,vec2(uv.x,1.-uv.y)+o).rgb;float lm=dot(s2,vec3(.3,.6,.1));float w=uSoft>.5?exp(-2.2*fi/48.)*(1.+lm*.25):(i<24?1.+lm*2.:0.);acc+=s2*w;n+=w;}c=acc/n;}float sky=smoothstep(.75,.2,uv.y);c=c*(1.+uFlash*(.5+sky*1.6))+uFlash*vec3(.16,.18,.26)*sky;if(uLin>.5)c=pow(c,vec3(2.2));gl_FragColor=vec4(c,1.);}`});
const bgScene=new THREE.Scene(),oc=new THREE.Camera();const bgQ=new THREE.Mesh(tri3(),bgM);bgQ.frustumCulled=false;bgScene.add(bgQ);
let rt=new THREE.WebGLRenderTarget(4,4,{depthBuffer:true});let GR=null;
const UR={tR:{value:rt.texture},uRes:{value:new THREE.Vector2(1,1)},uT:{value:0},uStr:{value:.42},uLin:{value:0}};
const rM=new THREE.ShaderMaterial({uniforms:UR,vertexShader:VS,transparent:true,depthTest:false,depthWrite:false,fragmentShader:`uniform sampler2D tR;uniform vec2 uRes;uniform float uT,uStr,uLin;
void main(){vec2 uv=gl_FragCoord.xy/uRes;float y=gl_FragCoord.y;float wob=(sin(y*.11+uT*2.3)*1.6+sin(y*.27-uT*3.7)*.9+sin(gl_FragCoord.x*.05+uT)*.6)/uRes.x;
vec4 s=vec4(0.);float tw=0.;for(int i=-4;i<=4;i++){float w=1.-abs(float(i))/5.;s+=texture2D(tR,uv+vec2(wob*(1.+abs(float(i))*.3),float(i)*2.2/uRes.y))*w;tw+=w;}s/=tw;
vec3 c=uLin>.5?s.rgb:pow(max(s.rgb,0.),vec3(1./2.2));gl_FragColor=vec4(c*1.05,s.a*uStr);}`});
const rScene=new THREE.Scene();const rQ=new THREE.Mesh(tri3(),rM);rQ.frustumCulled=false;rScene.add(rQ);
const shTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(.5,'rgba(0,0,0,.4)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);return t})();
const shGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
/* ---------- characters ---------- */
function mat(U,rough,coat,sheen,P){const m=new THREE[(coat||sheen)?'MeshPhysicalMaterial':'MeshStandardMaterial'](Object.assign({vertexColors:!P,roughness:rough,metalness:0},coat?{clearcoat:1,clearcoatRoughness:.08}:{},sheen?{sheen:1,sheenRoughness:.35,sheenColor:new THREE.Color(.5,.52,.58)}:{},P||{}));
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uMir:MIR});
  s.vertexShader='varying float vWY;\n'+s.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>\nvWY=(modelMatrix*vec4(transformed,1.)).y;');
  s.fragmentShader='uniform vec3 uAmb,uL,uR,uT;uniform float uMir,uRim,uRP;varying float vWY;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
vec3 nV=normal;if(uMir>.5)nV.y=-nV.y;
vec3 irr=uAmb*(.34+.3*nV.y+.16*nV.z)+(uL*pow(max(-nV.x,0.),2.)+uR*pow(max(nV.x,0.),2.))*.3+uT*pow(max(nV.y,0.),2.)*.5;
float fr=pow(1.-clamp(abs(nV.z),0.,1.),uRP);
vec3 rimc=(uL*max(-nV.x,0.)+uR*max(nV.x,0.)+uT*max(nV.y,0.)*.9+uAmb*.5)*fr*uRim;
totalEmissiveRadiance+=diffuseColor.rgb*irr+rimc*(.08+diffuseColor.rgb*1.3);`).replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(uMir>.5)gl_FragColor.a=exp(vWY*1.5);')};
 m.customProgramCacheKey=()=>'c3d'+(coat?1:0)+(sheen?1:0)+(P?1:0);return m}
const BMAP={};
function hairShell(FS,th,style){const key=th+style;FS.hc=FS.hc||{};if(FS.hc[key])return FS.hc[key];
 let hm=null;FS.scene.updateMatrixWorld(true);FS.scene.traverse(m=>{if(m.isMesh&&m.morphTargetDictionary&&m.morphTargetDictionary.jawOpen!=null)hm=m});
 const sp=hm.geometry.attributes.position,n=sp.count,P=new Float32Array(n*3),v=new V3();for(let i=0;i<n;i++){v.fromBufferAttribute(sp,i).applyMatrix4(hm.matrixWorld);P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setIndex(hm.geometry.index.clone());G.computeVertexNormals();const N=G.attributes.normal;
 const sst=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
 const hl=(x,z)=>{const ax=Math.abs(x);const f=.98-.22*sst(.25,.7,ax),sd=.55,bk=(style==='long'?-.95:-.36);return z>.2?f:z>-.35?sd+(f-sd)*sst(-.35,.2,z):sd+(bk-sd)*sst(-.35,-1.0,z)};
 const sf=(x,y,z)=>{const ax=Math.abs(x);let s=y-hl(x,z);if(ax>.7&&y<.7&&y>-.5&&z>-1.05&&z<-.3)s=Math.min(s,-.2);return s};
 let VP=[],VN=[];for(let i=0;i<n;i++){VP.push(P[i*3],P[i*3+1],P[i*3+2]);VN.push(N.getX(i),N.getY(i),N.getZ(i))}
 const idx=G.index.array;let T=[];for(let i=0;i<idx.length;i+=3){const a=idx[i],b=idx[i+1],c=idx[i+2];if(Math.max(sf(VP[a*3],VP[a*3+1],VP[a*3+2]),sf(VP[b*3],VP[b*3+1],VP[b*3+2]),sf(VP[c*3],VP[c*3+1],VP[c*3+2]))>-.1)T.push(a,b,c)}
 for(let lv=0;lv<2;lv++){const em=new Map(),nt=[];const mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;let m=em.get(k);if(m==null){m=VP.length/3;for(let j=0;j<3;j++){VP.push((VP[a*3+j]+VP[b*3+j])/2);VN.push((VN[a*3+j]+VN[b*3+j])/2)}em.set(k,m)}return m};
  for(let i=0;i<T.length;i+=3){const a=T[i],b=T[i+1],c=T[i+2],ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);nt.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca)}T=nt}
 const m2=VP.length/3,S=new Float32Array(m2);for(let i=0;i<m2;i++)S[i]=sf(VP[i*3],VP[i*3+1],VP[i*3+2]);
 const ni=[];for(let i=0;i<T.length;i+=3){if(S[T[i]]>-.03&&S[T[i+1]]>-.03&&S[T[i+2]]>-.03)ni.push(T[i],T[i+1],T[i+2])}
 const Q=new Float32Array(m2*3);for(let i=0;i<m2;i++){const x=VP[i*3],y=VP[i*3+1],z=VP[i*3+2];let nx=VN[i*3],ny=VN[i*3+1],nz=VN[i*3+2];const nl=Math.hypot(nx,ny,nz)||1;const cl2=1+.22*Math.sin(x*23+y*7)*Math.sin(z*19+y*11)+(y>1.0?.15:0);const t=(.008+th*sst(-.03,.25,S[i]))*cl2/nl;Q[i*3]=x+nx*t;Q[i*3+1]=y+ny*t;Q[i*3+2]=z+nz*t}
 const H=new THREE.BufferGeometry();H.setAttribute('position',new THREE.BufferAttribute(Q,3));H.setIndex(ni);H.computeVertexNormals();FS.hc[key]=H;return H}
function mkChar(L){
 const bones={},list=[];
 for(const n of BN){const b=new THREE.Bone();b.name=n;const p=PAR[n];b.position.set(...AN.rest[n]);if(p)bones[p].add(b);bones[n]=b;list.push(b)}
 const root=new THREE.Group(),rig=new THREE.Group();root.add(rig);rig.add(bones.Hips);
 const sk=new THREE.Skeleton(list);
 const U={uRP:{value:3},uAmb:{value:new THREE.Color()},uL:{value:new THREE.Color()},uR:{value:new THREE.Color()},uT:{value:new THREE.Color()},uRim:{value:2.4}};
 const RP=L.rpm&&O.v&&O.v.rpm;const [g,gl]=RP?[{I:[]},{I:[]}]:O.v?(L.street?street(L,O.v):body2(L,O.v)):body(L);const meshes=[];const wet=O.v&&O.v.wet;
 for(const [gg,r] of[[g,wet?.62:.82],[gl,wet?.14:.42]]){if(!gg.I.length)continue;const m=new THREE.SkinnedMesh(toGeo(gg),mat(U,r,wet&&r<.3?1:0,wet&&r>.3?1:0));m.frustumCulled=false;rig.add(m);meshes.push(m)}
 if(O.v&&O.v.face&&!RP){const FS=O.v.face,fg=FS.scene.clone(true),lin=c=>new THREE.Color(L.skin);const sk2=new THREE.Color(L.skin);
  fg.traverse(m=>{if(!m.isMesh)return;const om=m.material,isHead=m.morphTargetDictionary&&m.morphTargetDictionary.jawOpen!=null;m.material=mat(U,isHead?.48:.15,0,0,{map:om.map,color:isHead?new THREE.Color(sk2.r/.3,sk2.g/.3,sk2.b/.3).multiplyScalar(O.faceK??1):new THREE.Color(.75,.72,.7).multiplyScalar(O.faceK??1)});m.frustumCulled=false;
   if(isHead&&L.expr){m.morphTargetInfluences=m.morphTargetInfluences.slice();for(const k in L.expr){const i=m.morphTargetDictionary[k];if(i!=null)m.morphTargetInfluences[i]=L.expr[k]}}});
  const hs=L.hoodUp||L.hair==='hood'?null:hairShell(FS,L.hth||(L.hair==='buzz'?.03:L.hair==='long'?.11:.075),L.hair==='longw'?'long':L.hair);if(hs){const hmm=mat(U,.55,0,0,{color:new THREE.Color(L.hc)});hmm.polygonOffset=true;hmm.polygonOffsetFactor=-2;hmm.polygonOffsetUnits=-4;const hm2=new THREE.Mesh(hs,hmm);hm2.frustumCulled=false;fg.add(hm2)}
  const k=FS.k;fg.scale.setScalar(k);if(L.fs)fg.scale.set(k*L.fs[0],k*L.fs[1],k*L.fs[2]);fg.position.set(0,1.775-FS.top*k-BP.Head.y+FS.dy,FS.dz-BP.Head.z);bones.Head.add(fg)}
 if(O.v&&O.v.scan&&!RP){const S=O.v.scan,sk2=new THREE.Color(L.skin),ref=new THREE.Color('#d6a48a');
  const hm=mat(U,.5,0,0,{map:S.map,normalMap:S.nmap,color:new THREE.Color(Math.min(1.2,sk2.r/ref.r),Math.min(1.2,sk2.g/ref.g),Math.min(1.2,sk2.b/ref.b))});
  const h=new THREE.Mesh(S.geo,hm);h.frustumCulled=false;const k=S.k;h.scale.setScalar(k);h.position.set(0,1.775-S.top*k-BP.Head.y+S.dy,S.dz-BP.Head.z);bones.Head.add(h)}

 let rpm=null;if(RP){const src=O.v.rpm,sc=O.v.SU.clone(src.scene),o=L.rpm;rig.add(sc);sc.updateMatrixWorld(true);
  const rb={};sc.traverse(m=>{if(m.isBone)rb[m.name]=m});
  const hy=new V3();rb.Hips.getWorldPosition(hy);const k=BP.Hips.y/hy.y*(o.h||1);sc.scale.multiplyScalar(k);sc.updateMatrixWorld(true);
  sc.traverse(m=>{if(!m.isMesh)return;m.frustumCulled=false;const n=m.name,om=m.material;
   if(n.includes('Headwear')&&o.hat===0){m.visible=false;return}if(n.includes('Beard')&&o.beard===0){m.visible=false;return}
   const skin=n.includes('Head')&&!n.includes('Headwear')||n.includes('Body')||n.includes('Teeth'),eye=n.includes('Eye');
   let c=new THREE.Color(1,1,1);if(n.includes('Outfit_Top')&&o.top)c=new THREE.Color(o.top);if(n.includes('Outfit_Bottom')&&o.bot)c=new THREE.Color(o.bot);if(n.includes('Headwear')&&o.hatc)c=new THREE.Color(o.hatc);if(skin&&o.skin)c=new THREE.Color(o.skin);if(n.includes('Beard')&&o.bc)c=new THREE.Color(o.bc);
   const nm=mat(U,eye?.12:skin?.5:.82,0,0,{map:om.map,color:c,normalMap:om.normalMap||null});m.material=nm;
   if(m.morphTargetDictionary&&o.smile!=null){const i=m.morphTargetDictionary.mouthSmile;if(i!=null){m.morphTargetInfluences=m.morphTargetInfluences.slice();m.morphTargetInfluences[i]=o.smile}}});
  const rq=new Q4();rig.getWorldQuaternion(rq);const rqi=rq.clone().invert();const R={};
  for(const b of BN){const rbn=rb[b];if(!rbn)continue;const wq=new Q4();rbn.getWorldQuaternion(wq);const ch=CH[b]&&rb[CH[b]]&&bones[CH[b]]?rb[CH[b]].position.clone():null;R[b]={rel:rqi.clone().multiply(wq),loc:rbn.quaternion.clone(),ch}}
  const hp=new V3();rb.Hips.getWorldPosition(hp);rig.worldToLocal(hp);rpm={sc,rb,R,hp,ratio:hp.y/BP.Hips.y}}
 root.updateMatrixWorld(true);sk.calculateInverses();meshes.forEach(m=>m.bind(sk,m.matrixWorld));
 let umb=null;
 if(L.umb){umb=new THREE.Group();const clear=L.umb==='clear';
  const cm=new THREE.MeshStandardMaterial({color:clear?0xc8d2e0:L.umb,roughness:clear?.15:.35,metalness:0,transparent:clear,opacity:clear?.32:1,side:THREE.DoubleSide,depthWrite:!clear});
  const cg=new THREE.ConeGeometry(.56,.2,8,1,true);cg.translate(0,.68,0);const canopy=new THREE.Mesh(cg,cm);
  const sh=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.74,5),new THREE.MeshStandardMaterial({color:0x151515,roughness:.4}));sh.position.y=.33;
  const hd=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.1,6),new THREE.MeshStandardMaterial({color:0x0e0e0e,roughness:.6}));hd.position.y=-.02;
  umb.add(canopy,sh,hd);umb.traverse(o=>o.frustumCulled=false);world.add(umb)}
 const shadow=new THREE.Mesh(shGeo,new THREE.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false,opacity:1}));shadow.layers.set(1);shadow.renderOrder=-1;world.add(shadow);
 world.add(root);
 return{root,rig,bones,U,umb,shadow,meshes,rpm,ph:Math.random(),it:Math.random()*3,fs:null,gest:null}}

const _rq=new Q4(),_rw=new Q4(),_pw=new Q4(),_d1=new V3(),_d2=new V3(),_d3=new V3();
function retarget(c){const P=c.rpm;if(!P)return;c.root.updateMatrixWorld(true);c.rig.getWorldQuaternion(_rq);
 {const B=c.bones.Hips,ex=_d1.copy(B.position).sub(new V3(...AN.rest.Hips)).multiplyScalar(P.ratio);const p=_d2.copy(P.hp).add(ex);c.rig.localToWorld(p);P.rb.Hips.parent.worldToLocal(p);P.rb.Hips.position.copy(p)}
 for(const b of BN){const r=P.R[b];if(!r)continue;const ob=c.bones[b],pb=P.rb[b];ob.getWorldQuaternion(_rw);
  const nw=_rw.clone().premultiply(_rq.clone().invert()).multiply(r.rel).premultiply(_rq);
  if(r.ch){ob.getWorldPosition(_d1);c.bones[CH[b]].getWorldPosition(_d2);_d2.sub(_d1).normalize();_d3.copy(r.ch).normalize().applyQuaternion(nw);_q.setFromUnitVectors(_d3,_d2);nw.premultiply(_q)}
  pb.parent.getWorldQuaternion(_pw);pb.quaternion.copy(_pw.invert().multiply(nw));pb.updateMatrixWorld(true)}}
/* ---------- IK ---------- */
const _q=new Q4(),_q2=new Q4(),_v=new V3(),_v2=new V3(),_v3=new V3(),_S=new V3(),_E=new V3(),_T=new V3(),_P=new V3(),_m=new THREE.Matrix4();
function aim(bone,child,worldDir){bone.parent.getWorldQuaternion(_q).invert();_v.copy(worldDir).applyQuaternion(_q).normalize();_v2.copy(child.position).normalize();bone.quaternion.setFromUnitVectors(_v2,_v);bone.updateMatrixWorld(true)}
function ik(a,b,c,target,pole){a.getWorldPosition(_S);const sc=a.parent.getWorldScale(_v3).x;const l1=b.position.length()*sc,l2=c.position.length()*sc;
 _T.copy(target).sub(_S);let d=_T.length();const dd=cl(d,Math.abs(l1-l2)+1e-3,l1+l2-1e-3);_T.normalize();
 const x=(l1*l1-l2*l2+dd*dd)/(2*dd),h=Math.sqrt(Math.max(0,l1*l1-x*x));
 _P.copy(pole).addScaledVector(_T,-pole.dot(_T)).normalize();
 _E.copy(_S).addScaledVector(_T,x).addScaledVector(_P,h);
 aim(a,b,_v3.copy(_E).sub(_S));_v3.copy(_S).addScaledVector(_T,dd);aim(b,c,_v3.sub(_E))}
function footFlat(ch,f,yaw){f.parent.getWorldQuaternion(_q).invert();_q2.setFromAxisAngle(_v.set(0,1,0),yaw);f.quaternion.copy(_q).multiply(_q2);f.updateMatrixWorld(true)}
const eu=new THREE.Euler();
function rotB(b,x,y,z){eu.set(x,y,z,'YXZ');_q.setFromEuler(eu);b.quaternion.multiply(_q)}
/* ---------- fight poses (local, facing +Z, metres) ---------- */
function fpose(fp,mir){
 const k=fp.k,m=fp.m,z=fp.z,e=Math.sin(Math.min(1,k)*Math.PI);
 const P={hy:.95,yaw:-.32,lean:.12,tw:.0,hp:0,hyaw:.25,lh:[.07,1.34,.32],rh:[-.08,1.38,.17],lf:[.13,0,.2],rf:[-.13,0,-.2],ro:0,rx:0,lp:null,rp:null,hr:0};
 if(m==='strike'){const ex=k<.5?ease(k/.5):1-ease((k-.5)/.5);P.ro=.14*ex;
  if(z===0){P.rh=[lerp(-.08,.0,ex),lerp(1.46,1.56,ex),lerp(.16,.74,ex)];P.tw=.5*ex;P.lean+=.1*ex;P.lh=[.1,1.5,.2]}
  else if(z===1){P.rh=[lerp(-.08,.0,ex),lerp(1.46,1.34,ex),lerp(.16,.76,ex)];P.tw=.5*ex;P.lean+=.14*ex;P.lh=[.1,1.5,.2]}
  else if(z===2){P.lh=[lerp(.07,.02,ex),lerp(1.43,1.12,ex),lerp(.3,.66,ex)];P.hy-=.06*ex;P.lean+=.22*ex;P.tw=-.25*ex}
  else if(z===3){P.rf=[lerp(-.13,.02,ex),lerp(0,1.0,ex),lerp(-.2,.72,ex)];P.yaw=lerp(-.32,-1.0,ex);P.lean=lerp(.12,-.3,ex);P.hy=lerp(.95,.98,ex);P.rp=[-1,.2,.4];P.ro=.1*ex}
  else{P.rf=[lerp(-.13,.02,ex),lerp(0,.46,ex),lerp(-.2,.68,ex)];P.yaw=lerp(-.32,-.8,ex);P.lean=lerp(.12,-.12,ex);P.rp=[-1,0,.5];P.ro=.12*ex}}
 else if(m==='block'){const r=ease(Math.min(1,k*3.5));const T=[[[.07,1.57,.2],[-.07,1.57,.19],.18,0],[[.09,1.38,.22],[-.09,1.38,.2],.2,0],[[.09,1.14,.24],[-.08,1.16,.22],.34,-.04],[[.12,1.3,.25],[-.1,1.44,.18],.1,0]][z];
  P.lh=P.lh.map((v,i)=>lerp(v,T[0][i],r));P.rh=P.rh.map((v,i)=>lerp(v,T[1][i],r));P.lean=lerp(P.lean,T[2],r);P.hy+=T[3]*r;if(z===3){P.lf=[.13,lerp(0,.42,r),lerp(.2,.36,r)];P.lp=[0,.3,1]}}
 else if(m==='hit'){P.ro=-.18*e;
  if(z===0){P.hr=-.6*e;P.lean-=.32*e;P.hyaw=.25+.5*e;P.rh=[-.14,1.38,.1];P.lh=[.14,1.36,.16]}
  else if(z===4){P.hy-=.09*e;P.lf=[.13,0,lerp(.2,.05,e)];P.lean+=.1*e}
  else{P.lean+=.42*e;P.hr=.3*e;P.hy-=.05*e;P.lh=[lerp(.07,.06,e),lerp(1.43,1.08+z*-.0,e),lerp(.3,.2,e)];P.rh=[lerp(-.08,-.04,e),lerp(1.46,1.12,e),lerp(.16,.2,e)]}}
 else if(m==='down'){const d=ease(Math.min(1,k));P.hy=lerp(.95,.56,d);P.lf=[.13,0,lerp(.2,.32,d)];P.rf=[-.13,lerp(0,.06,d),lerp(-.2,-.42,d)];P.rp=[0,0,1];P.lean=lerp(.12,.5,d);P.hr=.45*d;P.yaw=lerp(-.32,0,d);
  P.lh=[lerp(.07,.13,d),lerp(1.43,.66,d),lerp(.3,.36,d)];P.rh=[lerp(-.08,-.2,d),lerp(1.46,.5,d),lerp(.16,.0,d)];P.hyaw=lerp(.25,0,d)}
 else if(m==='load'){const r=ease(Math.min(1,k*5));P.ro=-.05*r;P.yaw=lerp(-.32,-.55,r);P.tw=-.3*r;P.lean=.12+.05*r;P.hy-=.03*r;P.lh=[.1,1.5,.24];
  if(z===0){P.rh=[lerp(-.08,-.15,r),lerp(1.46,1.6,r),lerp(.16,.02,r)];P.hr=-.08*r}
  else if(z===1){P.rh=[lerp(-.08,-.19,r),lerp(1.46,1.36,r),lerp(.16,-.02,r)];P.tw=-.4*r}
  else if(z===2){P.lh=[lerp(.07,.15,r),lerp(1.43,1.16,r),lerp(.3,.06,r)];P.rh=[-.08,1.48,.18];P.hy-=.05*r;P.lean=.12+.12*r;P.tw=.15*r;P.yaw=lerp(-.32,-.2,r)}
  else if(z===3){P.rf=[-.13,lerp(0,.3,r),lerp(-.2,.02,r)];P.lean=.12-.08*r;P.rp=[0,.3,1]}
  else{P.rf=[-.13,lerp(0,.05,r),lerp(-.2,-.4,r)];P.hy-=.06*r;P.lean=.12-.04*r;P.yaw=lerp(-.32,-.7,r)}}
 else if(m==='relax')P.relax=1;
 if(mir){const mx=v=>v&&[-v[0],v[1],v[2]];const a=mx(P.lh),b=mx(P.rh),c=mx(P.lf),d=mx(P.rf),lp=mx(P.lp),rp=mx(P.rp);P.lh=b;P.rh=a;P.lf=d;P.rf=c;P.lp=rp;P.rp=lp;P.yaw=-P.yaw;P.tw=-P.tw;P.hyaw=-P.hyaw;P.mir=1}
 return P}
const FK=['hy','yaw','lean','tw','hyaw','ro','hr'],FV=['lh','rh','lf','rf'];
const _t=new V3(),_pole=new V3(),UP=new V3(0,1,0);
function pose(c,e,dt){const B=c.bones;
 // base locomotion
 ACC.fill(0);ACH.fill(0);const sp=e.spd||0;
 const wr=cl((sp-1.8)/1.6,0,1),ww=cl(sp/.5,0,1)*(1-wr),wi=1-cl(sp/.5,0,1);
 if(wi>0){c.it+=dt;sample('idle',c.it/2.5,wi)}
 if(ww>0)sample('walk',c.ph,ww);if(wr>0)sample('run',c.ph,wr);
 for(let i=0;i<NB;i++){const o=i*4,n=Math.hypot(ACC[o],ACC[o+1],ACC[o+2],ACC[o+3])||1;B[BN[i]].quaternion.set(ACC[o]/n,ACC[o+1]/n,ACC[o+2]/n,ACC[o+3]/n)}
 B.Hips.position.set(ACH[0]*.3,ACH[1],ACH[2]*.3+.01);
 // gestures (upper body)
 if(c.gest){const G=c.gest;G.t+=dt;const d=G.n==='agree'?1.83:2.57;if(G.t>d)c.gest=null;else{const w=Math.min(1,G.t*4,(d-G.t)*4);ACC.fill(0);ACH.fill(0);sample(G.n,G.t/d,1);
  for(const n of['Spine1','Spine2','Neck','Head']){const i=BI[n]*4;_q.set(ACC[i],ACC[i+1],ACC[i+2],ACC[i+3]).normalize();B[n].quaternion.slerp(_q,w)}}}
 // fight
 if(e.fp&&e.fp.m!=='relax'){const P=fpose(e.fp,e.mir);
  if(!c.fs){c.fs={w:0};FK.forEach(k=>c.fs[k]=P[k]);FV.forEach(k=>c.fs[k]=P[k].slice())}
  const S=c.fs,a=1-Math.exp(-dt*(e.fp.m==='strike'?40:16));FK.forEach(k=>S[k]=lerp(S[k],P[k],a));FV.forEach(k=>{for(let i=0;i<3;i++)S[k][i]=lerp(S[k][i],P[k][i],a)});S.w=Math.min(1,S.w+dt*3);S.lp=P.lp;S.rp=P.rp;
  const w=S.w;
  c.rig.position.set(0,0,S.ro);
  B.Hips.position.y=lerp(B.Hips.position.y,S.hy,w);B.Hips.position.x*=1-w;B.Hips.position.z*=1-w;
  B.Hips.quaternion.slerp(_q.setFromEuler(eu.set(S.lean*.35,S.yaw,0,'YXZ')),w);
  for(const [n,f] of[['Spine',.3],['Spine1',.35],['Spine2',.35]])B[n].quaternion.slerp(_q.setFromEuler(eu.set(S.lean*f*.65,(S.tw-S.yaw*.6)*f*1.6,0,'YXZ')),w);
  B.Neck.quaternion.slerp(_q.setFromEuler(eu.set(S.hr*.4,S.hyaw*.5,0,'YXZ')),w);B.Head.quaternion.slerp(_q.setFromEuler(eu.set(S.hr*.6-S.lean*.3+.14,S.hyaw*.5,0,'YXZ')),w);
  c.root.updateMatrixWorld(true);
  const yaw=c.root.rotation.y;
  const L2W=v=>_t.set(v[0],v[1],v[2]).applyMatrix4(c.rig.matrixWorld);
  const LD=(v,d)=>_pole.set(...(v||d)).transformDirection(c.rig.matrixWorld);
  for(const [s,f,pl] of[['Left',S.lf,S.lp],['Right',S.rf,S.rp]]){const tgt=L2W(f).clone();if(w<1){B[s+'Foot'].getWorldPosition(_v2);tgt.lerp(_v2,1-w)}ik(B[s+'UpLeg'],B[s+'Leg'],B[s+'Foot'],tgt,LD(pl,[0,.2,1]).clone());footFlat(c,B[s+'Foot'],yaw+(s==='Left'?.25:-.6)*(e.mir?-1:1)*(f[1]<.2?1:.2))}
  for(const [s,h,px] of[['Left',S.lh,1],['Right',S.rh,-1]]){const tgt=L2W(h).clone();if(w<1){B[s+'Hand'].getWorldPosition(_v2);tgt.lerp(_v2,1-w)}ik(B[s+'Arm'],B[s+'ForeArm'],B[s+'Hand'],tgt,LD([px*.6,-1,-.2]).clone())}
 }else{if(c.fs){c.fs.w-=dt*2.5;if(c.fs.w<=0)c.fs=null}c.rig.position.set(0,0,0);c.root.updateMatrixWorld(true)}
 // umbrella arm
 if(c.umb&&e.umb&&!e.fp){B.Spine2.updateMatrixWorld(true);const tgt=_v3.set(-.13,.02,.3).applyMatrix4(B.Spine2.matrixWorld).clone();
  ik(B.RightArm,B.RightForeArm,B.RightHand,tgt,_pole.set(-.5,-1,-.3).transformDirection(c.root.matrixWorld).clone());B.RightHand.getWorldPosition(_v);
  c.umb.visible=true;c.umb.position.copy(_v);c.umb.scale.setScalar(c.root.scale.x);c.umb.rotation.set(-(e.spd||0)*.06,0,0);c.umb.rotation.y=0;
  _q.setFromEuler(eu.set(-(Math.min(e.spd||0,2))*.07,c.root.rotation.y,0,'YXZ'));c.umb.quaternion.copy(_q)}
 else if(c.umb)c.umb.visible=false}
/* ---------- api ---------- */
let fogTmp=null;const CS=new Map();let W=1,Hh=1,RSv=1,t0=0;
const img2w=(x,y)=>{const z=F*HC/Math.max(y-HZ,1);return[(x-IW/2)*z/F,-z]};
return{
 THREE,R,cam,setShadow(o){shTex.dummy=0;CS.forEach(c=>c.shadow.material.opacity=o)},
 remove(e){const c=CS.get(e);if(!c)return;world.remove(c.root,c.shadow);if(c.umb)world.remove(c.umb);c.meshes.forEach(m=>{m.geometry.dispose();m.material.dispose()});CS.delete(e)},
 portrait(look,cv2){const c=mkChar(look);world.remove(c.root,c.shadow);if(c.umb)world.remove(c.umb);const ps=new THREE.Scene();ps.add(c.root);if(c.umb)ps.add(c.umb);
  ps.add(new THREE.HemisphereLight(0x6a7590,0x2a2018,.5));const dl=new THREE.DirectionalLight(0xb8c6f0,1.2);dl.position.set(3,4,-4);ps.add(dl);
  c.U.uAmb.value.setRGB(.05,.045,.045);c.U.uL.value.setRGB(1.1,.62,.3);c.U.uR.value.setRGB(.25,.3,.45);c.U.uT.value.setRGB(.18,.14,.1);
  c.root.rotation.y=.35;c.it=.6;pose(c,{spd:0,umb:!!look.umb},0);c.root.updateMatrixWorld(true);
  if(c.umb){c.bones.RightHand.getWorldPosition(_v);c.umb.position.copy(_v);c.umb.visible=true}
  const w=cv2.width,h=cv2.height,pc=new THREE.PerspectiveCamera(24,w/h,.1,50);pc.position.set(0,1.12,5.9);pc.lookAt(0,1.1,0);
  const t=new THREE.WebGLRenderTarget(w,h,{samples:4});t.texture.colorSpace=THREE.SRGBColorSpace;R.setRenderTarget(t);R.setClearColor(0,0);R.clear();R.render(ps,pc);
  const px=new Uint8Array(w*h*4);R.readRenderTargetPixels(t,0,0,w,h,px);R.setRenderTarget(null);R.setClearColor(0x050608,1);t.dispose();
  const id=new ImageData(w,h);for(let y=0;y<h;y++)id.data.set(px.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);
  c.meshes.forEach(m=>{m.geometry.dispose();m.material.dispose()});return id},
 resize(cw,ch,rs){RSv=rs;W=Math.round(cw*rs);Hh=Math.round(ch*rs);R.setPixelRatio(1);R.setSize(W,Hh,false);rt.setSize(Math.max(2,W>>1),Math.max(2,Hh>>1));UR.uRes.value.set(W,Hh);UB.uH.value=Hh;UB.uRS.value=rs},
 add(e){const c=mkChar(e.look);CS.set(e,c);return c},
 gesture(e,n){const c=CS.get(e);if(c)c.gest={n,t:0}},
 handPos(e,s){const c=CS.get(e);if(!c)return null;const b=c.bones[(s||'Right')+'Hand'];b.getWorldPosition(_v);return _v.clone()},
 project(p){_v.copy(p).project(cam);return[(_v.x*.5+.5)*W/RSv,(-_v.y*.5+.5)*Hh/RSv]},
 render(E,view,dt,t,flash,refl,op={}){if(O.grade&&!op.target){if(!GR){GR={rt:new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:O.aa?4:0}),m:new THREE.ShaderMaterial({uniforms:{tD:{value:null},uRes:{value:new THREE.Vector2()}},vertexShader:VS,depthTest:false,depthWrite:false,
   fragmentShader:`uniform sampler2D tD;uniform vec2 uRes;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec2 px=gl_FragCoord.xy,vUv=px/uRes,d=vUv-.5;float r2=dot(d,d);vec3 c=texture2D(tD,vUv).rgb;float l=dot(c,vec3(.3,.6,.1));
   c=mix(c,vec3(l)*vec3(.5,.66,.95),.45*smoothstep(.22,0.,l));c=mix(c,c*vec3(1.2,.97,.78),smoothstep(.12,.85,l)*.5);c+=vec3(.008,.012,.02)*smoothstep(.75,.35,vUv.y)*smoothstep(.05,.45,vUv.y);c=max(c-.003,0.);c=pow(c,vec3(1.12))*1.15;c*=1.-r2*1.1;
   c+=(h(px+.37)-.5)*.011*(.4+sqrt(max(l,0.)));c=max(c,0.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}`})}};GR.s=GR.s||(()=>{const sc=new THREE.Scene(),q=new THREE.Mesh(tri3(),GR.m);q.frustumCulled=false;sc.add(q);return sc})();
   if(GR.rt.width!==W||GR.rt.height!==Hh)GR.rt.setSize(W,Hh);GR.m.uniforms.uRes.value.set(W,Hh);this.render(E,view,dt,t,flash,refl,Object.assign({},op,{target:GR.rt,clear:0x050608}));R.setRenderTarget(null);GR.m.uniforms.tD.value=GR.rt.texture;R.render(GR.s,oc);return}
UB.uDof.value=op.dof||0;UB.uSoft.value=op.soft?1:0;UB.uFoc.value=op.foc||6;UB.uLin.value=UR.uLin.value=op.target?1:0;
  const [OX,OY,V,CW,CHh]=view;cam.setViewOffset(IW,2*HZ,-OX/V,-OY/V,CW/V,CHh/V);
  UB.uOff.value.set(OX,OY);UB.uV.value=V;UB.uFlash.value=flash||0;UR.uT.value=t;
  for(const e of E){const c=CS.get(e);if(!c)continue;const [X,Z]=img2w(e.x,e.y);
   c.root.position.set(X,0,Z);const s=1.75/1.775*e.hf;c.root.scale.setScalar(s);
   let d=(e.yaw||0)-c.root.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));c.root.rotation.y+=d*Math.min(1,dt*(e.fp?14:9));
   c.ph=e.gph||0;pose(c,e,dt);if(O.post&&e.pz){c.root.updateMatrixWorld(true);O.post(c,e,{ik,rotB,aim,footFlat,V3,Q4})}if(c.rpm)retarget(c);
   const L=e.L;if(L){const k=O.gain||1;const lin=v=>Math.pow(v,2.2);
    const fl=(flash||0)*.6;c.U.uAmb.value.setRGB(lin(L.amb[0])*.6*k+fl*.7,lin(L.amb[1])*.6*k+fl*.78,lin(L.amb[2])*.62*k+fl);
    const sc=(cc,w,o)=>o.setRGB(lin(cc[0]/255)*w*3,lin(cc[1]/255)*w*3,lin(cc[2]/255)*w*3);
    const br=c=>{const m=Math.max(c[0],c[1],c[2],1);return c.map(v=>v*255/m)};
    sc(br(L.cL),L.rl*k,c.U.uL.value);sc(br(L.cR),L.rr*k,c.U.uR.value);sc(br(L.cT),L.top*k,c.U.uT.value);c.U.uAmb.value.multiplyScalar(O.ambK??1);c.U.uL.value.multiplyScalar(O.rimK??1);c.U.uR.value.multiplyScalar(O.rimK??1);c.U.uT.value.multiplyScalar(O.topK??1);c.U.uRim.value=O.rimF??2.4;c.U.uRP.value=O.rimP??3}
   c.shadow.position.set(X,.004,Z);c.shadow.scale.set(.9*s,1,.7*s)}
  // mirror pass
  if(refl){R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();world.scale.y=-1;MIR.value=1;cam.layers.set(0);fogTmp=scene.fog;scene.fog=null;
   R.render(scene,cam);scene.fog=fogTmp;world.scale.y=1;MIR.value=0;R.setClearColor(0x050608,1)}
  R.setRenderTarget(op.target||null);if(op.clear)R.setClearColor(op.clear,1);R.clear();if(!op.noBg)R.render(bgScene,oc);if(refl)R.render(rScene,oc);cam.layers.enableAll();R.render(scene,cam)}
};
};
