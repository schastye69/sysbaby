const TWK=1.4;
function STP0(c,e,H){const B=c.bones,R=c.root,q=R.quaternion,W=(x,y,z)=>R.localToWorld(new H.V3(x,y,z)),D=(x,y,z)=>new H.V3(x,y,z).normalize().applyQuaternion(q);
 const hipsY=B.Hips.position.y,P=e.pz,up=()=>R.updateMatrixWorld(true);
 const arm=(s,t,pole)=>{const S=s>0?'Left':'Right';H.ik(B[S+'Arm'],B[S+'ForeArm'],B[S+'Hand'],W(...t),D(...pole))};
 const leg=(s,t,pole,yaw)=>{const S=s>0?'Left':'Right';H.ik(B[S+'UpLeg'],B[S+'Leg'],B[S+'Foot'],W(...t),D(...pole));H.footFlat(c,B[S+'Foot'],R.rotation.y+(yaw||0))};
 const pocket=s=>arm(s,[s*.19,.93,.05],[s*1,-.2,-.8]);
 if(P==='pockets'||P==='pocket1'||P==='hip'||P==='cross'||P==='neck'){H.rotB(B.Hips,0,0,(P==='hip'?.07:.03)*(e.x%2?1:-1));H.rotB(B.Spine1,0,0,P==='hip'?-.06:-.02);up();
  if(P==='pockets'){pocket(1);pocket(-1)}
  if(P==='pocket1'){pocket(-1);arm(1,[.2,.98,.1],[1,-.3,-.6])}
  if(P==='hip'){arm(1,[.2,1.0,.02],[1,0,-.3]);arm(-1,[-.2,.86,.06],[-1,-.3,-.4])}
  if(P==='cross'){arm(1,[-.12,1.22,.2],[1,-.6,.2]);up();arm(-1,[.13,1.25,.17],[-1,-.6,.3])}
  if(P==='neck'){arm(-1,[-.05,1.6,-.05],[-1,.2,.3]);arm(1,[.19,.94,.06],[1,-.2,-.8])}
  H.rotB(B.Head,-.04,0,(e.x%3-1)*.05)}
 if(P==='crouch'){B.Hips.position.set(0,.5,-.1);up();H.rotB(B.Hips,.55,0,0);H.rotB(B.Spine,.1,0,0);H.rotB(B.Spine2,-.05,0,0);up();
  leg(1,[.19,.1,.12],[.5,.2,1],.35);leg(-1,[-.19,.1,.06],[-.5,.2,1],-.35);up();
  arm(1,[.1,.48,.46],[1,-.5,-.2]);arm(-1,[-.12,.46,.44],[-1,-.5,-.2]);{const tw=TWK;H.rotB(B.LeftHand,tw,0,0);H.rotB(B.RightHand,-tw,0,0)}H.rotB(B.Neck,-.35,0,0);H.rotB(B.Head,-.3,0,0)}
 if(P==='sitK'){B.Hips.position.set(0,.14,0);up();H.rotB(B.Hips,-.05,0,0);H.rotB(B.Spine1,.18,0,.05);up();
  leg(1,[.06,.08,.55],[.3,1,.4],.1);leg(-1,[-.3,.08,.5],[-.3,1,.4],-.6);up();
  arm(-1,[-.075,.76,.11],[-.2,-1,.5]);arm(1,[.18,.2,.35],[1,-.2,-.4]);H.rotB(B.Head,.05,.1,.22)}
 if(P==='sitU'){B.Hips.position.set(0,.14,-.04);up();H.rotB(B.Hips,-.12,0,0);H.rotB(B.Spine1,.2,0,0);up();
  leg(1,[.2,.08,.46],[.3,1,.5],.2);leg(-1,[-.2,.08,.46],[-.3,1,.5],-.2);up();
  arm(1,[.14,.4,.58],[1,-.4,-.2]);arm(-1,[-.14,.4,.6],[-1,-.4,-.2]);{const tw=TWK;H.rotB(B.LeftHand,tw,0,0);H.rotB(B.RightHand,-tw,0,0)}H.rotB(B.Head,-.15,0,0)}}

const _SQ={};function STPOSE(c,e,H){const w=1-Math.min(1,Math.max(0,((e.spd||0)-.05)/.45));if(w<=0||(e.fp&&e.fp.m!=='relax')||c.gest)return;
 const B=c.bones,ks=Object.keys(B);if(w<1){ks.forEach(k=>{(_SQ[k]=_SQ[k]||new H.Q4()).copy(B[k].quaternion)});_SQ.hp=(_SQ.hp||new H.V3()).copy(B.Hips.position)}
 STP0(c,e,H);if(w<1){ks.forEach(k=>{const q=_SQ[k].clone();q.slerp(B[k].quaternion,w);B[k].quaternion.copy(q)});B.Hips.position.lerpVectors(_SQ.hp,B.Hips.position,w);c.root.updateMatrixWorld(true)}}
