# атлас толпы: тело крупно (яркость и прозрачность), тень вдвое мельче. crpack.py папка клетка
import sys,bpy,numpy as np; from PIL import Image
R,C=sys.argv[1],int(sys.argv[2]); O='/home/user/sysbaby/nochetsvet/menu/art/'; import os
def rd4(p): im=bpy.data.images.load(os.path.abspath(p)); w,h=im.size; a=np.empty(w*h*im.channels,'f4'); im.pixels.foreach_get(a); return a.reshape(h,w,im.channels)[::-1].copy()
m,s=rd4(R+'cr-man.exr'),rd4(R+'cr-sh.exr'); print(m.shape); H,W=m.shape[:2]; rows,cols=H//C,16; A=m[...,3]; L=np.where(A[...,None]>.02,m[...,:3]/np.maximum(A,.02)[...,None],0); S=s[...,:3].mean(-1); S=1-np.clip(S/np.percentile(S,92),0,1)
# где в клетке тело: рамка по всем кадрам сразу
al=A.reshape(rows,C,cols,C).max((0,2)); ys=np.where(al.max(1)>.1)[0]; xs=np.where(al.max(0)>.1)[0]; print('рамка тела',ys[0]/C,ys[-1]/C,xs[0]/C,xs[-1]/C)
q=C//64; bw,bh=32*q,36*q; cx=(xs[0]+xs[-1])//2; cy=(ys[0]+ys[-1])//2; x0=int(np.clip(cx-bw//2,0,C-bw)); y0=int(np.clip(cy-bh//2,0,C-bh)); print('вырез',x0/C,y0/C,bw/C,bh/C)
def cut(X): k=X.shape[2:]; X=X.reshape(rows,C,cols,C,*k)[:,y0:y0+bh,:,x0:x0+bw]; return X.reshape(rows*bh,cols*bw,*k)
l,a=cut(L),cut(A); l=np.clip(l/1.15,0,1)**.5
from scipy.ndimage import maximum_filter; l=np.where(a[...,None]>.03,l,np.stack([maximum_filter(l[...,i],5) for i in range(3)],-1)*.9)
Image.fromarray((np.vstack([l,np.repeat(a[...,None],3,-1)])*255).round().clip(0,255).astype('uint8')).save(O+'c-man.webp',quality=88,method=6)
sh=Image.fromarray((S*255).clip(0,255).astype('uint8')).resize((cols*64,rows*64),Image.BOX); sh.save(O+'c-sh.webp',quality=84,method=6); print([os.path.getsize(O+f)//1024 for f in('c-man.webp','c-sh.webp')],l.shape)
