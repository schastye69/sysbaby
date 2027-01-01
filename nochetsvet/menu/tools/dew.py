# роса: капли разных размеров вплотную друг к другу, картинка бесшовная. R,G наклон, B высота
import numpy as np; from PIL import Image
N=1024; r=np.random.default_rng(4); H=np.zeros((N,N),np.float32); NX=np.zeros((N,N),np.float32); NY=np.zeros((N,N),np.float32); occ=np.zeros((N,N),bool); k=0
for R,tries in ((26,26),(19,90),(14,300),(10,900),(7,3200),(5,8000),(3.4,20000),(2.3,42000)):
    for _ in range(tries):
        x,y=r.uniform(0,N,2); q=R*r.uniform(.8,1.15); a=int(q+2); X=np.arange(int(x)-a,int(x)+a+1); Y=np.arange(int(y)-a,int(y)+a+1); ix,iy=X%N,Y%N; dx=(X-x)[None]; dy=(Y-y)[:,None]; sx=r.uniform(.9,1.12); d=np.sqrt((dx*sx)**2+(dy/sx)**2)/q*(1+.06*np.sin(3*np.arctan2(dy,dx)+r.uniform(0,6))); m=d<1; g=np.ix_(iy,ix)
        if (occ[g]&(d<1.06)).any(): continue
        h=np.sqrt(np.clip(1-d*d,0,1))*(.45+.55*min(1,q/18)); s=occ[g]; s|=m; occ[g]=s; A=H[g]; A[m]=h[m]; H[g]=A; A=NX[g]; A[m]=(dx/q*np.ones_like(d))[m]; NX[g]=A; A=NY[g]; A[m]=(-dy/q*np.ones_like(d))[m]; NY[g]=A; k+=1
print(k,'капель, покрыто',occ.mean()); Image.fromarray((np.stack([NX*.5+.5,NY*.5+.5,H],-1)*255).clip(0,255).astype('uint8')).resize((768,768),Image.LANCZOS).save('/home/user/sysbaby/nochetsvet/menu/art/dew.webp',quality=88,method=6)
