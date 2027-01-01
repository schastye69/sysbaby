# «Кровоток»: карта течения (путь от левого шланга, глубина в трубке) и снимки. flowpack.py map | art
import sys,os,heapq,numpy as np; from glassv import rd; from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
O='/home/user/sysbaby/nochetsvet/menu/art/'
if sys.argv[1]=='map':
    m=rd('../menu/r/tbm.exr')[...,0]; H,W=m.shape; k=m>.5; D=edt(k); hw,hh=W//2,H//2
    # путь по самой трубке, срезать угол по стенке дороже
    dist=np.full((H,W),np.inf); q=[(0.,y,0) for y in range(H) if k[y,0]]; 
    for _,y,x in q: dist[y,x]=0
    heapq.heapify(q); nb=[(-1,0,1),(1,0,1),(0,-1,1),(0,1,1),(-1,-1,1.4142),(-1,1,1.4142),(1,-1,1.4142),(1,1,1.4142)]; cost=1/np.clip(D/9,.28,1)**.7; K=k.tolist(); C=cost.tolist(); dl=dist.tolist()
    while q:
        d,y,x=heapq.heappop(q)
        if d>dl[y][x]: continue
        for a,b,c in nb:
            v,u=y+a,x+b
            if 0<=v<H and 0<=u<W and K[v][u]:
                e=d+c*C[v][u]
                if e<dl[v][u]: dl[v][u]=e; heapq.heappush(q,(e,v,u))
    dist=np.array(dl); print('недоступно точек',int((k&~np.isfinite(dist)).sum()),'длина',dist[np.isfinite(dist)].max()); ok=np.isfinite(dist); s=dist/dist[ok].max(); i=edt(~ok,return_distances=False,return_indices=True); s=s[i[0],i[1]]
    q=(s*65535).round().astype(int); im=np.stack([q>>8,q&255,(np.clip(D/12.,0,1)*255).round().astype(int)],-1).astype('uint8')[::2,::2]; Image.fromarray(im).save(O+'t-map.webp',lossless=True,method=6); Image.fromarray((np.clip(m,0,1)*255).astype('uint8')).save(O+'t-mask.webp',quality=90,method=6)
    col=lambda u0,u1:(round(float(s[:,int(u0*W):int(u1*W)][ok[:,int(u0*W):int(u1*W)]].min()),4),round(float(s[:,int(u0*W):int(u1*W)][ok[:,int(u0*W):int(u1*W)]].max()),4))
    print('infecti.',col(.0,.54),'on',col(.5397,.7192),'line',col(.7192,1)); print(os.path.getsize(O+'t-map.webp')//1024,os.path.getsize(O+'t-mask.webp')//1024); Image.fromarray((np.where(ok,s,0)*255).astype('uint8')).save('../am/g.png')
else:
    t=0
    for l in 'wb':
        for i in range(4):
            f=f'../menu/r/tb-{l}{i}.exr'
            if not os.path.exists(f) or rd(f).shape[1]!=1536: f=f'../menu/r/tlo/tb-{l}{i}.exr'
            if not os.path.exists(f): print('нет',f); continue
            a=np.clip(rd(f),0,None); a=np.sqrt(a/(1+a)); im=Image.fromarray((a*255).round().astype('uint8')); im=im.resize((1536,750),3) if im.width!=1536 else im; p=O+f't-{l}{i}.webp'; im.save(p,quality=84,method=6); t+=os.path.getsize(p)//1024
    print('КБ',t)
    a=np.clip(rd('../menu/r/tb-bx.exr'),0,None); a=np.sqrt(a/(1+a)); im=Image.fromarray((a*255).round().astype('uint8')); im=im.resize((1536,750),3) if im.width!=1536 else im; im.save(O+'t-x.webp',quality=86,method=6); print('вплотную',os.path.getsize(O+'t-x.webp')//1024)
