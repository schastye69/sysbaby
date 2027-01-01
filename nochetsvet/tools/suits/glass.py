# стёкла масок: рельеф на них сглаживается. Луч запекания цепляет оправу и лицо за стеклом, и на гладком выходит мятая фольга
import sys,numpy as np; from PIL import Image; from scipy import ndimage as nd
for i in sys.argv[1:]:
    q=np.asarray(Image.open(f'game/{i}-d.png').convert('L')).astype(float)/255; R=q.shape[0]//2; nx,ny,ro=q[:R,:R]*2-1,q[:R,R:]*2-1,q[R:,:R]; m=nd.binary_opening(ro<.13,iterations=2); L,n=nd.label(nd.binary_dilation(m,iterations=3)); a=nd.sum(m,L,range(1,n+1)); print(i,'стекло, точек',m.sum(),'лоскутов',n,[int(x) for x in sorted(a)[::-1][:6]],'разброс',nx[m].std().round(3),ny[m].std().round(3))
    for k in range(1,n+1):
        M=m&(L==k); ys,xs=np.where(M)
        if len(ys)<60: continue
        # гладкая поверхность: рельеф на стекле - плавная функция места, берётся плоскость с изгибом по надёжным точкам
        y,x=(ys-ys.mean())/R*8,(xs-xs.mean())/R*8; A=np.stack([np.ones_like(x),x,y,x*x,x*y,y*y],1)
        for c in (nx,ny):
            v=c[M]; w=np.ones(len(v)); 
            for _ in range(6): s=np.linalg.lstsq(A*w[:,None],v*w,rcond=None)[0]; r=np.abs(v-A@s); w=1/np.sqrt(1+(r/.08)**2)
            c[M]=A@s
    print('   стало',nx[m].std().round(3),ny[m].std().round(3)); k=np.maximum(1,np.hypot(nx,ny)/.97); nx/=k; ny/=k; q[:R,:R]=nx*.5+.5; q[:R,R:]=ny*.5+.5; Image.fromarray((q*255+.5).clip(0,255).astype(np.uint8)).save(f'game/{i}-d.png')
