# рентген груди: толщина кости и мягких тканей вдоль луча, посчитано из анатомии (метры). Каналы хранят ослабление, свет считает шейдер
import numpy as np; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter as gf, map_coordinates; from PIL import Image
W,H=1600,1000; S=.56/W; X0,Y0=-.28,.095   # кадр 0.56 x 0.35 м; x вправо, y вверх; T1 в нуле
xx=(X0+(np.arange(W)+.5)*S)[None].repeat(H,0); yy=(Y0-(np.arange(H)+.5)*S)[:,None].repeat(W,1); PX=np.stack([xx,yy],-1); rng=np.random.default_rng(8)
def tube(P,R,Rz,cort=.0011,core=.30):   # P (n,3), R полувысота в плоскости, Rz полутолщина вдоль луча
    P=np.asarray(P,float); n=len(P); t=np.gradient(P,axis=0); L=np.linalg.norm(t,axis=1)+1e-9; obl=np.clip(L/(np.linalg.norm(t[:,:2],axis=1)+1e-9),1,2.3); out=np.zeros((H,W)); R=np.broadcast_to(R,(n,)).astype(float); Rz=np.broadcast_to(Rz,(n,)).astype(float); m=R.max()+.001
    x0,x1=P[:,0].min()-m,P[:,0].max()+m; y0,y1=P[:,1].min()-m,P[:,1].max()+m; i0,i1=max(0,int((x0-X0)/S)),min(W,int((x1-X0)/S)+1); j0,j1=max(0,int((Y0-y1)/S)),min(H,int((Y0-y0)/S)+1)
    if i1<=i0 or j1<=j0: return out
    d,k=cKDTree(P[:,:2]).query(PX[j0:j1,i0:i1],distance_upper_bound=m); ok=np.isfinite(d); k=np.where(ok,k,0); r,z,o=R[k],Rz[k],obl[k]; q=d/r; f=2*z*np.sqrt(np.clip(1-q*q,0,1)); ri=np.maximum(r-cort,1e-5); qi=d/ri; zi=np.maximum(z-cort,1e-5); g=2*zi*np.sqrt(np.clip(1-qi*qi,0,1)); v=np.where(ok&(q<1),(f-g*(1-core))*o,0); out[j0:j1,i0:i1]=v; return out
def spline(C,n=260):
    C=np.asarray(C,float); Q=np.vstack([2*C[0]-C[1],C,2*C[-1]-C[-2]]); o=[]
    for i in range(1,len(Q)-2):
        t=np.linspace(0,1,n//(len(C)-1),endpoint=False)[:,None]; a,b,c,d=Q[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.vstack(o+[C[-1:]])
# рёбра
A=[.058,.088,.108,.122,.131,.138,.142,.144,.143,.138,.128,.10]; D=[.050,.070,.085,.096,.103,.108,.111,.112,.110,.102,.09,.07]; DR=[.034,.060,.080,.094,.104,.110,.113,.112,.108,.098,.07,.03]; TH=[150,150,149,147,145,142,138,133,127,118,95,62]
back=np.zeros((H,W)); front=np.zeros((H,W))
for i in range(12):
    for s in(-1,1):
        th=np.radians(np.linspace(7,TH[i],700)); j=1+rng.normal(0,.012); x=s*A[i]*np.sin(th)**.86*j; z=-D[i]*np.cos(th); y=-.0238*i+.004+.010*np.sin(np.clip(th/1.1,0,1)*np.pi)*(1-i*.05)-DR[i]*((1-np.cos(th))/2)**1.12*(1+rng.normal(0,.02))
        P=np.stack([x,y,z],1); hh=np.interp(th,[0,.5,1.5,2.7],[.0042,.0050,.0058,.0066])*(1.12 if i==0 else 1)*(1-.02*i); hz=np.interp(th,[0,.5,1.5,2.7],[.0036,.0034,.0031,.0030]); c=min(np.argmax(s*x),len(P)-4); b_=tube(P[:c+1],hh[:c+1],hz[:c+1]); f=tube(P[c:],hh[c:],hz[c:],core=.26); nr_=np.clip(1-(np.hypot(xx-P[c,0],yy-P[c,1])-.006)/.006,0,1); ov=np.minimum(b_,f)*nr_; back+=b_; front+=f-ov/.82*1.0
ribs=back+front*.82
# позвоночник
sp=np.zeros((H,W)); ys=[]; y=.100
def rr(cx,cy,w,h,r): q=np.stack([np.abs(xx-cx)-w+r,np.abs(yy-cy)-h+r]); return np.linalg.norm(np.maximum(q,0),axis=0)+np.minimum(q.max(0),0)-r
def blob(d,z,c=.0012,core=.35): a=np.sqrt(np.clip(-d/.006,0,1))*z; b=np.sqrt(np.clip((-d-c)/.006,0,1))*(z-2*c); return np.maximum(a-b*(1-core),0)*(d<0)
V=[(-i,.0165,.012) for i in range(5,0,-1)]+[(i,.0148+i*.0007,.0205+i*.0006) for i in range(0,12)]+[(12,.0225,.030)]
y=.092
for k,(i,w,h) in enumerate(V):
    cy=y-h/2; y-=h+ (.0038 if i>=0 else .0032); cx=rng.normal(0,.0005); j=np.abs(yy-cy)/(h/2); ww=w*(.90+.10*np.clip(j,0,1)**2); q=np.stack([np.abs(xx-cx)-ww+.003,np.abs(yy-cy)-h/2+.003]); d=np.linalg.norm(np.maximum(q,0),axis=0)+np.minimum(q.max(0),0)-.003; sp+=blob(d,.026 if i>=0 else .018,.0013,.30)
    sp+=.006*np.exp(-((np.abs(yy-cy)-h/2+.0009)/.0007)**2)*(d<0)
    for s in(-1,1):
        e=np.hypot((xx-cx-s*w*.66)/.0042,(yy-cy-h*.17)/.0056); sp+=.008*np.exp(-((e-.85)/.22)**2)-.003*np.exp(-(e/.6)**2); P=spline([(cx+s*w*.7,cy+h*.1,0),(cx+s*(w+.008),cy+h*.16,0),(cx+s*(w+.017-.0006*max(i,0)),cy+h*.12,0)],60); sp+=tube(P,np.linspace(.004,.0032,len(P)),.004)*.8
    e=rr(cx,cy-h*.42,.0026,h*.34,.0025); sp+=blob(e,.016,.001,.5)*.75
# ключицы, лопатки, плечо
sh=np.zeros((H,W))
for s in(-1,1):
    P=spline([(s*.016,-.014,.05),(s*.045,-.004,.055),(s*.085,.006,.045),(s*.125,.016,.02),(s*.158,.018,0)],400); u=np.linspace(0,1,len(P)); sh+=tube(P,.0062+.0022*np.abs(2*u-1)**3+.001*(u>.8),.0062+.002*np.abs(2*u-1)**3,.0015,.28)
    poly=np.array([(.088,-.012),(.100,-.040),(.108,-.085),(.113,-.128),(.119,-.140),(.126,-.133),(.137,-.100),(.150,-.062),(.158,-.040),(.150,-.018),(.128,.004)]); pp=spline(np.vstack([poly,poly[:1]]).tolist() if 0 else np.column_stack([np.vstack([poly,poly[:1]])*[s,1],np.zeros(len(poly)+1)]),900)[:,:2]
    from matplotlib.path import Path; ins=Path(pp).contains_points(PX.reshape(-1,2)).reshape(H,W); d,_=cKDTree(pp).query(PX,distance_upper_bound=.02); d=np.minimum(d,.02); sh+=ins*(.0022+.0055*np.exp(-d/.0016)+.004*np.exp(-d/.006))
    P=spline([(s*.128,.002,-.03),(s*.150,.012,-.03),(s*.172,.012,-.01),(s*.182,.004,0)],200); sh+=tube(P,np.linspace(.0055,.0085,len(P)),.006)*.8; P=spline([(s*.140,-.010,.02),(s*.150,.002,.03),(s*.163,-.004,.035)],120); sh+=tube(P,.0055,.007)*.9
    P=spline([(s*.172,-.030,0),(s*.184,-.050,0),(s*.196,-.110,0),(s*.205,-.20,0),(s*.212,-.30,0)],500); u=np.linspace(0,1,len(P)); sh+=tube(P,np.interp(u,[0,.12,.3,1],[.021,.018,.0115,.0108]),np.interp(u,[0,.12,.3,1],[.020,.017,.0115,.0108]),.0026,.10); e=np.hypot(xx-s*.170,yy+.026); sh+=blob(e-.0235,.040,.0012,.26)*.9
P=spline([(0,-.006,.06),(0,-.03,.065),(0,-.055,.07)],100); sh+=tube(P,np.linspace(.024,.013,len(P)),.005,.001,.3)*.55
# губчатая кость: тонкая сетка перекладин внутри
def tex(s1,s2): n=rng.normal(size=(H,W)); a=gf(n,s1)-gf(n,s2); return a/a.std()
tr=tex(1.0,2.6)*.6+tex(1.8,5)*.4; bone=lambda b:b*(1+.16*np.clip(tr,-2.5,2.5)); ribs,sp,sh=map(bone,(ribs,np.maximum(sp,0),sh))
# мягкие ткани: сечение тела эллипсом, лёгкие воздухом
yv=yy[:,0]; I=lambda p:gf(np.interp(np.concatenate([yv[0]+S*np.arange(60,0,-1),yv,yv[-1]-S*np.arange(1,61)]),*zip(*sorted(p))),26)[60:-60][:,None]
Ab=I([(.095,.060),(.055,.064),(.030,.085),(.012,.150),(-.01,.196),(-.05,.205),(-.1,.178),(-.16,.168),(-.25,.166)]); Bb=I([(.095,.058),(.04,.06),(.0,.075),(-.05,.098),(-.12,.112),(-.25,.115)]); body=2*Bb*np.sqrt(np.clip(1-(xx/Ab)**2,0,1))
arm=np.zeros((H,W))
for s in(-1,1): P=spline([(s*.150,-.006,0),(s*.183,-.040,0),(s*.200,-.11,0),(s*.208,-.2,0),(s*.214,-.34,0)],500); u=np.linspace(0,1,len(P)); arm=np.maximum(arm,tube(P,np.interp(u,[0,.15,.35,1],[.030,.046,.049,.046]),np.interp(u,[0,.15,.35,1],[.04,.05,.046,.043]),0,1))
arm=gf(arm,5)
lung=np.zeros((H,W))
for s in(-1,1):
    top=.006; bot=-.238 if s<0 else -.252; w=I([(.012,.004),(.004,.022),(-.02,.040),(-.06,.054),(-.12,.062),(-.2,.066),(-.3,.068)]); cx=s*I([(.01,.045),(-.02,.050),(-.06,.060),(-.12,.067),(-.2,.072),(-.3,.074)]); q=(xx-cx)/w; dome=bot-.0+.018*(1-((xx-s*.062)/.07)**2)-.05*np.clip(np.abs(xx)-.115,0,1)/.03; lung=np.maximum(lung,2*I([(.01,.03),(-.05,.066),(-.12,.082),(-.25,.084)])*np.clip(1-np.abs(q)**3.2,0,1)**.5*(1/(1+np.exp(-(yy-dome)/.0011)))*(yy<top+.01))
tra=np.zeros((H,W)); P=spline([(0,.10,0),(.0012,.02,0),(.001,-.05,0),(.001,-.072,0)],300); tra+=tube(P,.0088,.0088,0,1); 
for s,e in((-1,(-.036,-.100)),(1,(.045,-.098))): tra+=tube(spline([(.001,-.066,0),(e[0]*.45,-.085,0),(*e,0)],200),np.linspace(.0075,.005,201)[:len(spline([(.001,-.066,0),(e[0]*.45,-.085,0),(*e,0)],200))],.0055,0,1)
ell=lambda cx,cy,a,b,r=0: np.hypot(((xx-cx)*np.cos(r)+(yy-cy)*np.sin(r))/a,(-(xx-cx)*np.sin(r)+(yy-cy)*np.cos(r))/b)
def ball(e,z): return z*np.sqrt(np.clip(1-e*e,0,1))
heart=np.maximum.reduce([ball(ell(.030,-.196,.060,.042,-.55),.085),ball(ell(-.010,-.180,.036,.050,.1),.07),ball(ell(.022,-.140,.030,.036),.055)]); med=np.maximum.reduce([ball(ell(.026,-.066,.017,.018),.04),ball(ell(0,-.05,.030,.10),.035),ball(ell(-.018,-.10,.018,.05),.035)]); heart=gf(heart,2.2); med=gf(med,3)
bel=1/(1+np.exp((yy+.243)/.004)); gas=ball(ell(.072,-.272,.030,.017,-.2),.05)
# сосуды лёгких: дерево от корня, каждая ветвь тоньше матери
ves=np.zeros((H,W)); import sys; sys.setrecursionlimit(5000)
def grow(p,a,r,L,lim,dep=0):
    if r<.00032 or dep>11: return
    n=max(6,int(L/.0009)); b=a+np.cumsum(rng.normal(0,.045,n)); st=L/n; q=p+np.cumsum(np.stack([np.cos(b),np.sin(b)],1)*st,0); 
    if not (abs(q[-1,0])<.128 and -.246<q[-1,1]<.002): return
    global ves; PP=np.column_stack([np.vstack([p,q]),np.zeros(n+1)]); ves=np.maximum(ves,tube(PP,np.linspace(r,r*.86,n+1),r*1.1,0,1)); k=2 if rng.random()<.86 else 3
    for c in range(k): grow(q[-1],b[-1]+(c-(k-1)/2)*rng.uniform(.55,1.0)+rng.normal(0,.12),r*rng.uniform(.66,.84),L*rng.uniform(.72,.98),lim,dep+1)
for s,hx,hy in((-1,-.030,-.108),(1,.036,-.100)):
    for a in np.radians([62,28,2,-22,-44,-66,-82]): an=a if s>0 else np.pi-a; grow(np.array([hx,hy]),an+rng.normal(0,.06),rng.uniform(.0031,.0044),.026,0)
ves=gf(ves,.7); print('сосуды',ves.max())
O='/home/user/sysbaby/nochetsvet/menu/art/'; q=lambda a,m:np.clip(a/m,0,1)**.5
np.savez_compressed('r/film.npz',ribs=ribs.astype('f4'),sp=sp.astype('f4'),sh=sh.astype('f4'),ves=ves.astype('f4'),heart=heart.astype('f4'),med=med.astype('f4'),body=body.astype('f4'),arm=arm.astype('f4'),lung=lung.astype('f4'),tra=tra.astype('f4'),bel=bel.astype('f4'),gas=gas.astype('f4')); print({k:round(float(v.max()),4) for k,v in dict(ribs=ribs,sp=sp,sh=sh,heart=heart,body=body,lung=lung).items()})
def show(br=0):
    so=body*(1-.0)-lung*.80*(1-np.clip((heart+med)/.05,0,1)*.9)-tra*.6+bel*.05*np.clip(body*6,0,1)-gas*.5+heart*.35; so=np.maximum(so,arm*(np.abs(xx)>.13)*1.0) if 0 else np.sqrt(np.maximum(so,0)**2+(arm*.9)**2); so=np.maximum(so,0); mu=so*9.5+(ribs+sp*.75+sh*.9)*42+ves*26*(lung>0); return mu
m=show(); v=np.clip((1-np.exp(-m*.62))*1.08-.02,0,1)**1.25; Image.fromarray((v*255).astype('uint8')).save('../am/g.png')

Image.fromarray((np.stack([q(ribs,.036),q(sp*.75+sh*.9,.060),q(ves,.0105)],-1)*255).round().astype('uint8')).save(O+'x-bone.webp',quality=90,method=6)
lg=lung*.80*(1-np.clip((heart+med)/.05,0,1)*.9)+tra*.6+gas*.5; st=np.sqrt(np.maximum(body+bel*.05*np.clip(body*6,0,1),0)**2+(arm*.9)**2)
Image.fromarray((np.stack([q(gf(heart*.35+med*.15,2),.045),q(gf(st,2),.30),q(gf(lg,1.2),.16)],-1)*255).round().astype('uint8')).resize((1000,625),Image.LANCZOS).save(O+'x-soft.webp',quality=94,method=6)
import os; print([os.path.getsize(O+f) for f in('x-bone.webp','x-soft.webp')])
