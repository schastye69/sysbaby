# быстрая проба: рельеф лица, на него ложится ткань, свет как в меню
import numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter as gf
D=np.load('../menu/r/face.npy'); D[D>.055]=-1; hi,lo=D[D>-1].max(),-.115; f0=np.clip((np.where(D>-1,D,lo)-lo)/(hi-lo),0,1); n,w=f0.shape; yy,xx=np.mgrid[0:n,0:w]; u=(xx+.5)/w; v=(yy+.5)/n; G=lambda cx,cy,a,b:np.exp(-((u-cx)/a)**2-((v-cy)/b)**2); E=lambda cx,cy,a,b:G(cx,cy,a,b)+G(1-cx,cy,a,b); S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def face(tilt=.6,low=.0,sock=.11,brow=.04,chk=.03,mouth=.12,flat=.8,mw=.07,chin=.10,wj=.13,pj=3.2,sm=0):
    m=(f0>.02)&(np.abs(u-.5)<.215); e=np.hypot((u-.5)/mw,(v-.605)/.098); mo=S(1.06,.80,e)
    # всё, где был рот внутри, сначала затянуть ровной щекой, потом вырезать свой рот с губой и подбородком
    inn=(np.abs(u-.5)<wj-.03)&(v>.455)&(v<.76); f=f0.copy(); base=.93-.30*S(.50,.80,v)-pj*(u-.5)**2-14*np.clip(np.abs(u-.5)-.07,0,1)**2; lim=f+1.2*np.clip((v-.455)/.07,0,1); f=np.where(inn,np.clip(np.maximum(np.minimum(f,1),base),None,np.maximum(lim,f)),f); b_=gf(np.where(m,f,0),7)/np.maximum(gf(m*1.,7),.2); k=S(wj+.01,wj-.04,np.abs(u-.5))*S(.47,.52,v); f=f*(1-k)+b_*k
    f=np.where(v<.47,f+tilt*(.47-v),f+low*(v-.47)); rim=np.exp(-((e-1.08)/.16)**2); f=f+.035*rim+chin*G(.5,.745,.085,.045)-mo*(mouth+.05*S(.55,.66,v)*0)
    sd=S(.09,.14,np.abs(u-.5))*S(.40,.56,v); fs=gf(np.where(m,f,0),sm)/np.maximum(gf(m*1.,sm),.3) if sm else f; f=f*(1-sd)+fs*sd
    f+=brow*G(.5,.345,.15,.035)+chk*E(.385,.485,.055,.045)-sock*E(.41,.415,.055,.040); f=np.where(m,1-(1-f)*flat,0); f=np.clip(f,0,None)/f.max(); vv=v+3.2*(u-.5)**2; f*=S(.87,.77,vv); return gf(f,1.8)
def drape(ob,k=.0024,it=2600):
    h=np.maximum(ob,0)
    for i in range(it): a=(np.roll(h,1,0)+np.roll(h,-1,0)+np.roll(h,1,1)+np.roll(h,-1,1))/4; h=np.maximum(ob,h+1.0*(a-h)-k/4*h-.000004); h=np.maximum(h,0)
    return h
def shade(h,L=(-.25,.55,.40),H=1/1.06):
    px=H/h.shape[0]; gy,gx=np.gradient(gf(h,.8)/px); gy=-gy; N=np.stack([-gx,-gy,np.ones_like(gx)],-1); N/=np.linalg.norm(N,axis=-1,keepdims=True); Y,X=np.mgrid[0:h.shape[0],0:h.shape[1]]; P=np.stack([(X/h.shape[1]-.5)*H*.8,(.5-Y/h.shape[0])*H,0*h],-1); l=np.array(L)-P; l/=np.linalg.norm(l,axis=-1,keepdims=True); d=np.clip((N*l).sum(-1),0,1); ao=np.clip(1-(gf(h,10)-h)*9,.3,1); sh=np.ones_like(h); lx,ly,lz=L
    for i in range(1,26): t=i*.007; sx=(-lx)/np.hypot(lx,ly)*t/px; sy=(ly)/np.hypot(lx,ly)*t/px; q=np.roll(np.roll(h,int(round(sy)),0),int(round(sx)),1); sh=np.minimum(sh,1-np.clip((q-h-t*lz/np.hypot(lx,ly))/(t*.16+.002),0,1))
    return np.clip((d*(.2+.8*sh)*.95+.05)*ao,0,1)**(1/1.6)
if __name__=='__main__':
    R=[]
    B=dict(tilt=.95,flat=.72,sock=.18,low=.3,mw=.066,wj=.18,pj=1.2,sm=12,chk=.06,mouth=.14,brow=.02)
    for kw in [B,{**B,'sm':16,'sock':.24,'chk':.10,'pj':2},{**B,'sm':14,'sock':.21,'flat':.8,'mouth':.18,'pj':2.4,'chk':.09}]:
        f=face(**kw); ob=(f-1)*.42*1.06+.135; ob[f<.02]=-.3; R.append(shade(drape(ob)))
    Image.fromarray((np.hstack(R)*255).astype('uint8')).save('../am/g.png')
