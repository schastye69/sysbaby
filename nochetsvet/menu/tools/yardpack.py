# двор в атлас: тело цветом и прозрачность стопкой, тени отдельно
import bpy,os,json,numpy as np; from PIL import Image
O='/home/user/sysbaby/nochetsvet/menu/art/'; R='../menu/r/'
def rd4(p): im=bpy.data.images.load(os.path.abspath(p)); w,h=im.size; a=np.empty(w*h*im.channels,'f4'); im.pixels.foreach_get(a); return a.reshape(h,w,im.channels)[::-1].copy()
m=rd4(R+'yd-man.exr'); A=m[...,3]; L=np.where(A[...,None]>.02,m[...,:3]/np.maximum(A,.02)[...,None],0); l=np.clip(L/1.15,0,1)**.5; Image.fromarray((np.vstack([l,np.repeat(A[...,None],3,-1)])*255).round().clip(0,255).astype('uint8')).save(O+'y-man.webp',quality=86,method=6)
s=rd4(R+'yd-sh.exr')[...,:3].mean(-1); s=1-np.clip(s/np.percentile(s,95),0,1); Image.fromarray((s*255).astype('uint8')).save(O+'y-sh.webp',quality=86,method=6)
a,b=json.load(open(R+'yard.json')),json.load(open(R+'yards.json')); print('const YARD = '+json.dumps({k:[[round(q,4) for q in a['it'][k][:4]]+a['it'][k][4:],[round(q,4) for q in b['it'][k][:4]]+b['it'][k][4:]] for k in a['it']})); print([os.path.getsize(O+f)//1024 for f in('y-man.webp','y-sh.webp')],m.shape,s.shape)
