# снимки «Вывески» в картинки: стопкой три света и близость, отдельно цвет, отдельно нормали. signpack.py папка ширина
import sys,numpy as np; from glassv import rd; from PIL import Image
R,W=sys.argv[1],int(sys.argv[2]); O='/home/user/sysbaby/nochetsvet/menu/art/'; import os
def enc(x): x=np.clip(x,0,None); return np.sqrt(np.clip(x/(1+x),0,1))
t=0
for s in 'abcd':
    l,a,n=rd(R+f'sg-{s}-l.exr')[...,:3],rd(R+f'sg-{s}-a.exr')[...,:3],rd(R+f'sg-{s}-n.exr')[...,:3]; h,w=l.shape[:2]; H=round(W*h/w); z=np.clip(n[...,2]*1.0,0,1)
    st=np.vstack([enc(l[...,i]) for i in range(3)]+[np.sqrt(z)]); im=Image.fromarray((st*255).round().astype('uint8')); im=im if w==W else im.resize((W,H*4),Image.LANCZOS); im.save(O+f'g-{s}-l.webp',quality=84,method=6)
    Image.fromarray((np.clip(a,0,1)**(1/2)*255).round().astype('uint8')).resize((W,H),Image.LANCZOS).save(O+f'g-{s}-a.webp',quality=82,method=6)
    Image.fromarray((np.clip(n[...,[0,1,1]]*[1,1,0],0,1)*255).round().astype('uint8')).resize((W//2,H//2),Image.LANCZOS).save(O+f'g-{s}-n.webp',quality=84,method=6)
    b=[os.path.getsize(O+f'g-{s}-{k}.webp')//1024 for k in 'lan']; t+=sum(b); print(s,b)
print('всего КБ',t)
