
import numpy as np; from PIL import Image,ImageFilter
a=np.asarray(Image.open('../menu/r/palm-c.png').convert('RGBA')).astype(float)/255; b=np.asarray(Image.open('../menu/r/palm-p.png').convert('RGBA')).astype(float)/255
al=a[...,3]; L=(a[...,:3]@[.5,.35,.15]); n=L.shape[0]; yy=np.linspace(0,1,n)[:,None]; fade=np.clip((.97-yy)/.16,0,1); al=al*fade*fade*(3-2*fade)
m=al>.5; L=np.where(a[...,3]>.02,L,0); L=(L/ (np.percentile(L[m],99.5)*1.05+1e-6)).clip(0,1); pr=b[...,0]*b[...,3]*fade; B=lambda x,r: np.asarray(Image.fromarray((x*255).clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)/255; r=np.random.default_rng(2); nz=B(r.random((n,n)),n/90); nz=(nz-nz.min())/(nz.max()-nz.min()); pr=(B(pr,n/110)**2*(.72+.5*(nz-.5)*1.6)).clip(0,1)
# прозрачный PNG в webp теряет цвет под нулевой альфой: храним альфу в зелёном
im=Image.fromarray((np.stack([L,al,pr],-1)*255).astype('uint8')).resize((512,512),Image.LANCZOS); im.save('/home/user/sysbaby/nochetsvet/menu/art/palm.webp',quality=90,method=6); Image.fromarray((np.concatenate([L*al,pr],1)*255).astype('uint8')).resize((1000,500)).save('../am/g.png')
