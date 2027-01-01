# быстрый показ запечённой сетки: mview.py <id> <челюсть 0..1> <вид>
import sys,numpy as np; from PIL import Image
i=sys.argv[1]; z=np.load(f'game/{i}-m.npz'); P=z['p'].copy(); N=z['n'].copy(); I=z['i'].reshape(-1,3); uv=z['uv']; x=z['x']; C=np.asarray(Image.open(f'game/{i}-c.png').convert('RGB')).astype(float)/255; R=C.shape[0]; D=np.asarray(Image.open(f'game/{i}-d.png')).astype(float)/255
py,pz=z['piv']; a=-(1-float(sys.argv[2]))*float(z['gape'])*x[:,0]; c,s=np.cos(a),np.sin(a); Y,Z=P[:,1]-py,P[:,2]-pz; P[:,1]=py+Y*c-Z*s; P[:,2]=pz+Y*s+Z*c; n1,n2=N[:,1]*c-N[:,2]*s,N[:,1]*s+N[:,2]*c; N[:,1]=n1;N[:,2]=n2
T=z['t'][:,:3]; B=np.cross(N,T)*z['t'][:,3:]
def shot(cx,cy,h,yaw,S):
    W=int(S*.8); cyw,syw=np.cos(yaw),np.sin(yaw); M=np.array([[cyw,0,-syw],[0,1,0],[syw,0,cyw]]); Q=(P-[cx,cy,0])@M.T; s=S/h; X=Q[:,0]*s+W/2; Yp=S/2-Q[:,1]*s; zb=np.full((S,W),-9.); im=np.full((S,W,3),.32); L=np.array([.35,.55,.75]); L/=np.linalg.norm(L)
    for t in I:
        xs,ys=X[t],Yp[t]; x0,x1,y0,y1=int(max(0,xs.min())),int(min(W-1,xs.max()+1)),int(max(0,ys.min())),int(min(S-1,ys.max()+1))
        if x0>x1 or y0>y1: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); d=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
        if abs(d)<1e-9: continue
        a=((ys[1]-ys[2])*(gx-xs[2])+(xs[2]-xs[1])*(gy-ys[2]))/d; b=((ys[2]-ys[0])*(gx-xs[2])+(xs[0]-xs[2])*(gy-ys[2]))/d; c=1-a-b; m=(a>=-1e-3)&(b>=-1e-3)&(c>=-1e-3)
        if not m.any(): continue
        zz=a*Q[t[0],2]+b*Q[t[1],2]+c*Q[t[2],2]; m&=zz>zb[gy,gx]
        if not m.any(): continue
        g=np.stack([a[m],b[m],c[m]],1); u=g@uv[t]; n=g@N[t]; tt=g@T[t]; bb=g@B[t]; ix=np.clip((u[:,0]*R).astype(int),0,R-1); iy=np.clip((u[:,1]*R).astype(int),0,R-1); nx=D[iy,ix]*2-1; ny=D[iy,ix+R]*2-1; rg=D[iy+R,ix]; n=tt*nx[:,None]+bb*ny[:,None]+n*np.sqrt(np.clip(1-nx**2-ny**2,.05,1))[:,None]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; n=n@M.T; n[n[:,2]<0]*=-1; l=np.clip(n@L,0,1); h_=np.clip(n@((L+[0,0,1])/np.linalg.norm(L+[0,0,1])),0,1); k=C[iy,ix]**2.2; o=k*(.22+l[:,None]*1.1)+(h_**(2/np.maximum(rg,.1)**4*.5+2)*.25*(1-rg))[:,None]
        zb[gy[m],gx[m]]=zz[m]; im[gy[m],gx[m]]=np.clip(o,0,1)**(1/2.2)
    return im
S=820; Image.fromarray((np.hstack([shot(0,.95,2.05,0,S),shot(0,1.68,.56,0,S),shot(0,1.66,.6,.9,S),shot(0,.95,2.05,3.14,S)])*255).astype(np.uint8)).save('mview.png')
