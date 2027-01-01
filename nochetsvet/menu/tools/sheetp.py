# рельеф лица и кисти в 16 бит: старший байт в R, младший в G, без потерь
import numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter as gf,zoom
O='/home/user/sysbaby/nochetsvet/menu/art/'
def sv(a,n): v=np.clip(a*65535,0,65535).round().astype(int); Image.fromarray(np.stack([v>>8,v&255,v*0],-1).astype('uint8')).save(O+n,lossless=True,quality=100,method=6)
from facet import face; f=face(tilt=.95,flat=.72,sock=.30,low=.3,mw=.066,wj=.18,pj=2,sm=16,chk=.10,mouth=.14,brow=.02); sv(zoom(f,(400/f.shape[0],320/f.shape[1]),order=1),'s-face.webp')
M=np.load('../menu/r/hand.npy'); hi=M[M>-1].max(); h=np.clip((np.where(M>-1,M,-1)-hi+.062)/.062,0,1); h=gf(h,2.3); n=h.shape[0]; yy=np.linspace(0,1,n)[:,None]; h=h*np.clip((.98-yy)/.25,0,1)**.7; sv(zoom(h,256/n,order=1),'s-hand.webp')
