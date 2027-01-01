import sys,numpy as np; from glassv import rd; from PIL import Image; O='/home/user/sysbaby/nochetsvet/menu/art/'; R='../menu/r/'
def enc(x): x=np.clip(x*1.0,0,None); y=x/(1+x); return (np.sqrt(np.clip(y*1.02/1.0,0,1))*255).round().clip(0,255).astype('uint8')
for k,f in (('none','none'),('far','far23'),('mid','mid23'),('near','near23')):
    try: w,r,z=rd(R+f+'-w.exr'),rd(R+f+'-r.exr'),np.load(R+f+'-z.npy')
    except Exception as e: print(k,'нет',e); continue
    w=w/(w.mean()+1e-6)*0+w; Image.fromarray(enc(w)).save(O+f'w-{k}.webp',quality=86,method=6); Image.fromarray(enc(r[...,0])).save(O+f'r-{k}.webp',quality=80,method=6); Image.fromarray((np.clip(z/12,0,1)*255).astype('uint8')).save(O+f'z-{k}.webp',quality=90,method=6); print(k,w.shape,w.mean(),w.max(),r[...,0].mean())
