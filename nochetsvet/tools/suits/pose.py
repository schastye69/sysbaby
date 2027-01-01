# поза: те же кости и те же веса, что потом в игре
import bpy,numpy as np,mh,bl,math
from mathutils.kdtree import KDTree
N=mh.NAMES
def _co(o): n=len(o.data.vertices); a=np.empty(n*3,np.float32); o.data.vertices.foreach_get('co',a); return bl.Y(a.reshape(-1,3).astype(float))
def weights(o,v,tree,ids):
    p=_co(o); W=np.zeros((len(p),16))
    if o.get('rig'): W[:,N.index(o['rig'])]=1; return W
    if o.name.startswith('body') and False: return W
    for i,q in enumerate(p):
        r=tree.find_n(q,8); w=np.array([1/(x[2]+.004)**2 for x in r]); W[i]=(mh.WG[ids[[x[1] for x in r]]]*w[:,None]).sum(0)/w.sum()
    me=o.data; e=np.empty(len(me.edges)*2,int); me.edges.foreach_get('vertices',e); e=e.reshape(-1,2); dg=np.bincount(e.ravel(),minlength=len(p)).clip(1)[:,None]
    for _ in range(4 if o.name.startswith(('body','shoes','glove','boot')) else 14):
        A=np.zeros_like(W); np.add.at(A,e[:,0],W[e[:,1]]); np.add.at(A,e[:,1],W[e[:,0]]); W=W*.5+A/dg*.5
    return W/W.sum(1,keepdims=True)
def mats(P):
    M={}; 
    for g in N:
        par,at=mh.RIG[g]; at=np.array(at); R=np.eye(3); 
        for ax,a in P.get(g,[]): R=mh.rot(ax,math.radians(a))@R
        R0,t0=M[par] if par else (np.eye(3),np.array(P.get('move',(0,0,0)),float)); M[g]=(R0@R,R0@(at-R@at)+t0)
    for s,sd in ((1,'L'),(-1,'R')):   # рука дотягивается до точки: два звена, локоть наружу и вниз
        if 'ik'+sd not in P: continue
        S,E,H=[np.array(mh.RIG[x+sd][1]) for x in('arm','fore','hand')]; Rc,tc=M['chest']; S2=Rc@S+tc; T=np.array(P['ik'+sd],float)*[s,1,1]; a,b=np.linalg.norm(E-S),np.linalg.norm(H-E); d=T-S2; l=min(np.linalg.norm(d),a+b-.004); d/=np.linalg.norm(d); x=(a*a-b*b+l*l)/(2*l); h=math.sqrt(max(0,a*a-x*x)); pole=np.array([s*.8,-.75,-.25]); pole-=d*(pole@d); pole/=np.linalg.norm(pole); E2=S2+d*x+pole*h; H2=S2+d*l; R1=mh.between(E-S,E2-S2); R2=mh.between(H-E,H2-E2)@mh.rot((H-E)/np.linalg.norm(H-E),math.radians(-s*P.get('twist',55))); M['arm'+sd]=(R1,S2-R1@S); M['fore'+sd]=(R2,E2-R2@E); R3=R2@mh.rot(X,math.radians(P.get('wrist',10))); M['hand'+sd]=(R3,H2-R3@H)
    return M
X,Y_,Z_=(1,0,0),(0,1,0),(0,0,1)
STAND={'armL':[(Z_,-25),(X,-6)],'armR':[(Z_,27),(X,4)],'foreL':[(X,-16)],'foreR':[(X,-24),(Y_,-8)],'legL':[(Z_,2)],'legR':[(Z_,-3),(X,-7)],'shinR':[(X,9)],'spine':[(X,2)],'chest':[(X,3),(Y_,-5)],'head':[(X,6),(Y_,7)]}
WARY={'armL':[(Z_,-22),(X,-28)],'armR':[(Z_,24),(X,14)],'foreL':[(X,-58),(Y_,14)],'foreR':[(X,-30)],'legL':[(X,-20)],'shinL':[(X,16)],'legR':[(X,13)],'shinR':[(X,14)],'spine':[(X,5)],'chest':[(X,6),(Y_,12)],'head':[(X,-2),(Y_,-14)]}
HOLD={'ikL':(.045,1.25,.2),'ikR':(.05,1.215,.215),'legR':[(X,-7)],'shinR':[(X,9)],'head':[(X,9)]}
def pose(O,v,P):
    ids=np.where(mh.B['regions']!=255)[0]; t=KDTree(len(ids)); [t.insert(v[i],k) for k,i in enumerate(ids)]; t.balance(); M=mats(P); R=np.array([M[g][0] for g in N]); T=np.array([M[g][1] for g in N])
    for o in O:
        if o.get('posed'): continue
        W=weights(o,v,t,ids); p=_co(o); q=np.einsum('vb,bij,vj->vi',W,R,p)+W@T; o.data.vertices.foreach_set('co',bl.Z(q).astype(np.float32).ravel()); o.data.update()
