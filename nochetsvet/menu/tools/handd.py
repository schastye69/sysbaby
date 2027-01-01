# ладонь чудовища, прижатая к стеклу с той стороны: снято ровно, вплотную, с отметкой мест касания
from beast import *
N=int(sys.argv[1]); spp=int(sys.argv[2]); sc=bl.clear(); w=mh.macro('male',.35,.28,.2); w.update({'armslegs/l-hand-fingers-length-incr':1.9,'armslegs/r-hand-fingers-length-incr':1.9,'armslegs/l-hand-fingers-diameter-decr':.5}) ; d=mh.body({k:x for k,x in w.items()}); d=mh.curl(d,float(sys.argv[3]) if len(sys.argv)>3 else -6); v=mh.fit(d)
J=lambda n: mh.joint(v,n); wr=J('wrist.L____head'); i1=J('finger2-1.L____head'); p1=J('finger5-1.L____head'); m1=J('finger3-1.L____head'); el=J('lowerarm01.L____head')
up=m1-wr; up/=np.linalg.norm(up); sd=i1-p1; sd-=up*(sd@up); sd/=np.linalg.norm(sd); nr=np.cross(sd,up); c=(m1+wr)/2
q=(v-c); L=np.stack([q@sd,q@up,q@nr],1)   # x вбок, y вверх, z наружу
skin=flesh(tint=(.66,.62,.60),sat=.35,vein=1.,rough=.42,sss=.08); b,_=bl.person(v,[]); sub(b); rest(b); P=co(b); q=P-c; L=np.stack([q@sd,q@up,q@nr],1); R=np.linalg.norm(L*[1,1,1],axis=1)
tips=L[(L[:,1]>.06)&(np.abs(L[:,0])<.09)&(R<.2)]; pal=-1 if np.median(tips[:,2])*0<1 and abs(tips[:,2].min())>abs(tips[:,2].max()) else 1; print('диапазон по нормали',tips[:,2].min(),tips[:,2].max())
pal=int(sys.argv[4]) if len(sys.argv)>4 else pal
# правая система: x вправо, y вверх экрана, глубина от зрителя; ладонь к зрителю
X=L[:,0]*pal; Y=L[:,1]; D=-L[:,2]*pal; near=(R<.235)&(Y>-.16); 
# каждый палец ложится на стекло: вдоль руки плавно убираем изгиб
from scipy.spatial import cKDTree
idx=np.where(near)[0]; T=cKDTree(np.stack([X,Y],1)[idx]); fing=np.clip((Y-.035)/.03,0,1); th=np.clip((-.03-X)/.02,0,1)*np.clip((Y+.06)/.03,0,1); fing=np.maximum(fing,th); lo=np.zeros(len(D))
for i in idx:
    m1_=T.query_ball_point((X[i],Y[i]),.010); m2_=T.query_ball_point((X[i],Y[i]),.034); lo[i]=fing[i]*np.percentile(D[idx[m1_]],4)+(1-fing[i])*(np.percentile(D[idx[m2_]],1)*.8+.2*np.percentile(D[idx[m2_]],8))
m=idx; 
for _ in range(3): lo[idx]=np.array([lo[idx[q]].mean() for q in T.query_ball_point(np.stack([X,Y],1)[idx],.007)])
arm=np.clip((-.075-Y)/.05,0,1); D=D-lo+arm*.03*np.clip(-Y/.1,0,2); D[~near]=D[~near]+.02; 

ix=np.clip((X+.068)/.01,0,1); D=D-.010*np.clip((Y-.0)/.16,0,1)**2+.012*np.clip((-.02-Y)/.08,0,1.5)+.006*np.clip((-.045-X)/.05,0,1)*(Y>-.04); Y=Y+np.clip(Y-.03,0,None)*.34*ix
from mathutils.bvhtree import BVHTree
me=b.data; P2=np.stack([X,Y,-D],1); keep=(R<.24)&(Y>-.20); F=[list(p.vertices) for p in me.polygons]; F=[f for f in F if keep[f].all()]; B=BVHTree.FromPolygons([Vector(p) for p in P2],F); S=.44; M=np.full((N,N),-1.,'f4')
for j in range(N):
    for i in range(N):
        h=B.ray_cast(Vector((-.005+((i+.5)/N-.5)*S,.085-((j+.5)/N-.5)*S,1)),Vector((0,0,-1)),3)
        if h[0]: M[j,i]=1-h[3]
np.save('../menu/r/hand.npy',M); m=M>-1; print('кисть',M[m].min(),M[m].max()); from PIL import Image; Image.fromarray((np.clip((M-M[m].max()+.07)/.07,0,1)*255).astype('uint8')).save('../am/g2.png')
