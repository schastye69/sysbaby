# пять вариантов химзащиты: haz.py <31..35>
import sys; s=open('people.py').read(); i=s.index("v,O=globals()[f'p{ID}']()"); exec(s[:i])
from mathutils import Vector
tape=F('dt','hessian_230',(.3,.31,.32),.34,m=14,ns=.5,coat=.3); seamc=lambda c,r=.4: M('sm'+str(c[0]),c,r,coat=.3)
NZ=float(np.array(mh.RIG['head'][1])[2])+.004
def hood2(hc,d,mat,kind='plastic',pad=.03,open_=(56,-62,31),cape=.15,frames=26,thick=.003,deep=.03,q=5,wide=(1.5,1.12),edgem=None,edger=.006):   # капюшон сшит спереди под подбородком: щели нет, пелерина лежит на плечах
    c,P=hc; nu,nv=96,46; th=np.linspace(D(18),D(342),nu); V=[]; A=[]; el=np.linspace(-58,89.6,nv-12)[::-1]
    for e in el:
        for t in th:
            q_=(e-(open_[1]+open_[2])/2)/((open_[2]-open_[1])/2); a0=D(open_[0])*math.sqrt(1-abs(q_)**2.6) if abs(q_)<1 else 0; a0=max(a0,D(.25)); tt=a0+(t-D(18))/(D(324))*(2*pi-2*a0); d3=np.array([math.sin(tt)*math.cos(D(e)),math.sin(D(e)),math.cos(tt)*math.cos(D(e))]); r=radial(hc,d3)[0]+pad; p=c+d3*r; fr=max(0,math.cos(tt)); kb=np.clip((open_[1]+5-e)/(63+open_[1]),0,1); kb=kb*kb*(3-2*kb); p[2]+=deep*fr**2*(1-kb); nk=np.array([math.sin(tt)*(.07+pad*.5),p[1]*.6+.4*1.5,NZ+math.cos(tt)*(.074+pad*.5)]); p=p*(1-kb)+nk*kb; V.append(p)
        A.append(a0>D(.3))
    V=np.array(V); last=V[-nu:].copy(); n=12
    for k in range(1,n+1): t=k/n; w=last+(last-c)*np.array([wide[0]*t**.8,0,wide[1]*t**.8]); w[:,1]=last[:,1]-cape*t*(.5+.5*t); V=np.concatenate([V,w]); A.append(False)
    A=np.array(A); o=obj('hood',V,grid(nu,nv)[:,::-1],mat,np.array([[t*.12,-j*.011] for j in range(nv) for t in th])); low=[j for j in range(nv) if not A[j] and j>5]; E=[(j*nu,j*nu+nu-1) for j in low]; me=o.data; n0=len(me.edges); me.edges.add(len(E)); [setattr(me.edges[n0+k],'vertices',e) for k,e in enumerate(E)]; me.update()
    pin=[(i,.35) for i in range(nu*2)]+[((nv-13)*nu+i,.45) for i in range(nu)]+[(j*nu+i,.5) for j in range(2,nv-13) for i in range(nu)]; drape(o,[d],kind,frames,self_=False,q=q,pin=pin,sew=6)
    v=co(o).reshape(nv,nu,3); 
    for j in low: m=(v[j,0]+v[j,-1])/2; v[j,0]=v[j,-1]=m
    for _ in range(8):
        z=v.copy(); L=np.roll(v[:,:-1],1,1); R=np.roll(v[:,:-1],-1,1); z[1:-1,:-1]=(v[:-2,:-1]+v[2:,:-1]+L[1:-1]+R[1:-1])/4; z[:,-1]=z[:,0]; w=np.clip((np.arange(nv)-(nv-18))/6,0,1)[:,None,None]; w[[j for j in range(nv) if A[j]]]=0; v=v*(1-w*.7)+z*w*.7
    import mathutils.noise as mn; seed=sum(ord(x) for x in mat.name)%50
    nr=np.cross(np.roll(v,-1,1)-np.roll(v,1,1),np.gradient(v,axis=0)); nr/=np.linalg.norm(nr,axis=2,keepdims=True)+1e-9; sg=np.sign((nr*(v-c)).sum(2).mean()); nr*=sg; ee=np.concatenate([el,np.full(n,-60.)]); 
    for j in range(2,nv-n+2):
        for i in range(nu):
            e=ee[j]; back=.5-.5*math.cos(th[i]); low=np.clip((18-e)/60,0,1); x=(th[i]-pi)*.105; y=v[j,i,1]; w_=min(1,i/5,(nu-1-i)/5) if A[j] else 1
            f1=mn.noise(Vector((x*34+y*9,y*5,seed)))                 # продольные складки от стяжки у шеи
            f2=mn.noise(Vector((x*9,y*46+x*14,seed+7)))             # поперечные, где ткань осела на затылке
            f3=mn.noise(Vector((x*19+3,y*19,seed+13)))
            rid=lambda q: (1-abs(q)*2.2)
            h=low*(.0085*(rid(f1)-.45))+(.35+.65*low)*back*.0062*(rid(f2)-.45)+.0042*f3*(1-.3*low); v[j,i]+=nr[j,i]*max(h,-.0035+.003*low)*w_*(1 if j<nv-n-1 else .5)
    v[:,-1]=np.where(np.array(A)[:,None],v[:,-1],v[:,0])
    op=[j for j in range(nv) if A[j]]; E_=np.concatenate([v[op,0][::-1],v[op,-1]]); E0=E_.copy()
    for _ in range(0): E_=(np.roll(E_,1,0)+2*E_+np.roll(E_,-1,0))/4
    dE=E_-E0; m_=len(op); dl,dr=dE[:m_][::-1],dE[m_:]
    for w_ in range(8): v[op,w_]+=dl*(1-w_/8); v[op,nu-1-w_]+=dr*(1-w_/8)
    setco(o,v.reshape(-1,3)); me=o.data; import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.delete(b,geom=[e for e in b.edges if not e.link_faces],context='EDGES'); bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0006); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
    op=[j for j in range(nv) if A[j]]; edge=np.concatenate([v[op,0][::-1],v[op,-1]]); return [solid(o,thick),tube('edge',edge,edger,8,edgem or mat,close=True)]
def rings(C,mat,long=.06,at=(('foreL',.72,.98),('foreR',.72,.98),('shinL',.30,.52),('shinR',.30,.52)),off=.0035):   # армированная лента вокруг манжет
    O=[]; 
    for bone,a,b in at: O+=limbwrap(C,mat,bone,a,b,off)
    return O
def front(C,mat,x=.02,y0=.86,y1=1.5,off=.0035):
    from scipy.ndimage import gaussian_filter
    from mathutils.bvhtree import BVHTree
    bv=BVHTree.FromPolygons([tuple(p) for p in co(C)],[tuple(p.vertices) for p in C.data.polygons]); nj,ni=int((y1-y0)/.006),7; Z=np.full((nj,ni),np.nan); ys=np.linspace(y1,y0,nj); xs=np.linspace(-x,x,ni)
    for a,y in enumerate(ys):
        for b,u in enumerate(xs):
            h=bv.ray_cast(Vector((u,y,.7)),Vector((0,0,-1)),1.2)
            if h[0] is not None: Z[a,b]=h[0][2]
    Z=np.where(np.isnan(Z),np.nanmean(Z),Z); Z=np.maximum(gaussian_filter(Z,(1.2,1)),Z*.35+gaussian_filter(Z,(1.2,1))*.65)+off; V=np.array([(u,y,Z[a,b]) for a,y in enumerate(ys) for b,u in enumerate(xs)]); o=obj('stripe',V,grid(ni,nj),mat,np.array([[u,y] for y in ys for u in xs])); return [solid(sub(o),.0035,0)]
def pano(hc,head,rub,visor,can,grill,mode='side',hose_to=None):   # полнолицевая маска: одно большое стекло, под ним ничего не видно
    def push(u,p): return np.stack([0*p[:,0],0*p[:,0],.016*np.exp(-((u[:,0]-.5)/.2)**2-((u[:,1]-.22)/.16)**2)],1)
    o,u=facepatch(hc,head,78,-76,44,.006,60,54,26,.007,push,'pan',rub); p=co(o).reshape(54,60,3); O=[solid(o,.006)]
    nu,nv=54,30; V=[]; 
    c=hc[0]
    for j in range(nv):
        y=(j/(nv-1)*2-1)
        for i in range(nu): x=(i/(nu-1)*2-1); r=math.sqrt(x*x+y*y) or 1e-9; m=max(abs(x),abs(y)); k=(abs(x)**3.2+abs(y)**3.2)**(1/3.2) or 1e-9; X_,Y=x*m/k,y*m/k; a=X_*D(63); e=D(7)+Y*D(27)*(1-.12*abs(X_)); V.append(c+np.array([math.sin(a)*.0985*(1-.12*max(0,-Y)),math.sin(e)*.135-.004,math.cos(a)*(.136-.012*Y*Y)*math.cos(e*.6)+.012]))
    V=np.array(V); g=obj('visor',V,grid(nu,nv)[:,::-1],visor); b=[V[i] for i in range(nu)]+[V[j*nu+nu-1] for j in range(1,nv)]+[V[(nv-1)*nu+i] for i in range(nu-2,-1,-1)]+[V[j*nu] for j in range(nv-2,0,-1)]; b=np.array(b); O+=[g,tube('rim',b,.0085,10,rub,close=True),tube('rim2',b*[1,1,1]+[0,0,.005],.0035,8,can,close=True)]
    bk=obj('gasbk',V*[.97,.985,1]-[0,0,.006],grid(nu,nv)[:,::-1],M('void',(.004,.004,.005),.9)); O.append(bk)
    lo=p[14,30]
    if mode=='side':
        for s in (-1,1): q=p[15,30+s*13]; O+=canister(q+np.array([s*.0,0,-.006]),(s*.8,-.25,.5),.043,can,grill)
        O.append(lathe('valve',[(.024,-.02),(.025,.006),(.022,.014),(.018,.018),(0,.019)],lo+[0,0,.004],(0,-.35,1),28,can)); O+=[lathe('vrib',[(0,.0),(.0195,.0),(.0195,.004),(0,.005)],lo+np.array([0,-.35,1])*.0175,(0,-.35,1),20,grill)]
    if mode=='front': O.append(lathe('snout',[(.03,-.02),(.032,.008),(.027,.016),(0,.017)],lo,(0,-.3,1),28,can)); O+=canister(lo+np.array([0,-.005,.012]),(.0,-.3,1),.048,can,grill)
    if mode=='hose':
        O.append(lathe('snout',[(.032,-.02),(.034,.012),(.03,.02),(.024,.03),(0,.031)],lo,(0,-.35,1),28,can)); O.append(lathe('knob',[(.014,0),(.016,.01),(.014,.018),(0,.019)],lo+[.03,0,.0],(1,-.1,.4),16,grill)); O+=hose(lo+np.array([0,-.012,.02]),hose_to,rub)
    st=plain('straps',(.03,.03,.033),.7)
    for el,a0 in ((38,60),(8,78),(-26,76)):
        a=np.linspace(D(a0),D(360-a0),36); O.append(tube('strap',[c+d*(radial(hc,d)[0]+.006) for d in [np.array([math.sin(t)*math.cos(D(el)),math.sin(D(el)),math.cos(t)*math.cos(D(el))]) for t in a]],.009,6,st,flat=.16))
    return O
def hose(a,pts,mat,r=.017):   # гофрированный шланг
    P=np.array([a]+[np.array(x,float) for x in pts]); t=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]); T=np.linspace(0,t[-1],int(t[-1]/.0055)); Q=np.array([np.interp(T,t,P[:,k]) for k in range(3)]).T
    for _ in range(60): Q[1:-1]=(Q[:-2]+2*Q[1:-1]+Q[2:])/4
    th=np.linspace(0,2*pi,18,endpoint=False); tg=np.gradient(Q,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True); up=np.array([0,0,1.]); V=[]
    for j,(q,g) in enumerate(zip(Q,tg)): up=up-g*(up@g); up/=np.linalg.norm(up); w=np.cross(g,up); rr=r*(1+.1*(j%2)); V+=[q+(up*math.cos(x)+w*math.sin(x))*rr for x in th]
    return [obj('hose',V,grid(18,len(Q),True),mat)]
def boots(v,mat,h=.33,off=.012,sole=None):
    R=mh.B['regions']; O=[]; so=M('sole',(.012,.012,.013),.6)
    for s in (-1,1):
        q=v[(R==9)&(v[:,0]*s>0)]; leg=v[(R==8)&(v[:,0]*s>0)]; cx=q[:,0].mean(); fz,bz=q[:,2].max()+.012,q[:,2].min()-.012; nu=56; th=np.linspace(0,2*pi,nu,endpoint=False); ys=np.concatenate([np.linspace(.02,.075,8),np.linspace(.085,.17,9),np.linspace(.185,h,12)]); V=[]
        def foot(x,f,y):   # след: пятка уже, в пучках шире, носок круглый
            m=(abs(x)**2.7+abs(f)**2.7)**(1/2.7); x,f=x/m,f/m; z=(fz+bz)/2+f*(fz-bz)/2; w=.0485*(1+.10*math.exp(-((z-(fz-.075))/.06)**2)-.2*max(0,-f)**2); b=1+.05*math.sin(min(1,max(0,(y-.02)/.055))*pi); return np.array([cx+s*.004*f+x*w*b,z+(0 if f<.3 else -.0)])
        for y in ys:
            t=np.clip((y-.062)/.1,0,1); near=leg[np.abs(leg[:,1]-max(y,.15))<.03]; rr=max(.05,(near[:,0].max()-near[:,0].min())/2)+off; c=near.mean(0)[[0,2]]
            for a in th:
                x,f=math.sin(a),math.cos(a); k=t*t*(3-2*t) if f<0 else t**.72; k=k if f<0 else np.clip(k,0,1); p=foot(x,f,y)*(1-k)+np.array([c[0]+x*rr,c[1]+f*rr*1.05])*k; V.append((p[0],y,p[1]))
        V=np.array(V); wr=np.clip((V[:,1]-.1)/.05,0,1)*np.clip((h-V[:,1])/.04,0,1); a=np.tile(th,len(ys)); V[:,2]+=.0045*np.sin(V[:,1]*150+np.cos(a)*1.3)*wr*(.4+.6*np.abs(np.cos(a))); o=obj('boot',V,grid(nu,len(ys),True),mat,np.array([[a_*.06,y] for y in ys for a_ in th])); sub(o); O.append(solid(o,.004)); O.append(tube('bootrim',[V[-nu+i] for i in range(nu)],.0055,8,mat,close=True))
        B=[foot(math.sin(a),math.cos(a),.02) for a in th]; c=np.mean(B,0); W=[]
        for y,k in ((0,1.0),(.004,1.03),(.014,1.035),(.016,1.02),(.018,1.06),(.027,1.06),(.029,1.0)): W+=[(c[0]+(b[0]-c[0])*k,y if not(y<.01 and abs(b[1]-(bz+.088))<.022) else y+.009,c[1]+(b[1]-c[1])*(1+(k-1)*.45)) for b in B]
        W=np.array(W+[[c[0],.0,c[1]]]); f=grid(nu,7,True).tolist(); o=obj('bootsole',W,f,so); import bmesh; b=bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); [b.faces.new((b.verts[i],b.verts[len(W)-1],b.verts[(i+1)%nu])) for i in range(nu)]; bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(o.data); b.free(); O.append(o)
    return O
def ribbon(P,c,w,mat,t=.003):   # плоская лента: ширина поперёк хода, изнанка к телу
    P=np.array(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N=P-np.array(c); N[:,0]*=.3; N-=T*(N*T).sum(1,keepdims=True); N/=np.linalg.norm(N,axis=1,keepdims=True); B=np.cross(T,N); V=np.stack([P-B*w,P-B*w*.4+N*.001,P+B*w*.4+N*.001,P+B*w],1); return solid(obj('strapR',V.reshape(-1,3),grid(4,len(P)),mat),t,0)
def harness(C,mat,x=.112,y0=1.02,y1=1.2,w=.021,over=()):   # лямки лежат на костюме, а не в нём
    bv=caster(C); BV=[bv]+[caster(o) for o in over]; O=[]
    for s in (-1,1):
        P=[]; 
        for a in np.linspace(D(-62),D(232),60): X_=s*(x-.02*math.cos(a)**2); o=np.array([X_,1.28,0]); e=np.array([0,math.sin(a),math.cos(a)]); r=[cast(b_,o,np.array([e]),.5)[0] for b_ in BV]; r=[q for q in r if not math.isnan(q)]; P.append(o+e*(max(r)+.009) if r else None)
        P=np.array([p for p in P if p is not None]); 
        for _ in range(40): P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
        O.append(ribbon(P,[0,1.28,0],w,mat))
    return O
LB=.085
def weld(C,H,mat,off=.0035,w=.03,tp=True):   # ворот костюма приварен к капюшону: щели нет, сверху лента
    from mathutils.bvhtree import BVHTree
    h=H[0]; hv=co(h); hf=[tuple(p.vertices) for p in h.data.polygons]; bv=BVHTree.FromPolygons([tuple(x) for x in hv],hf); hc_=hv[(hv[:,1]>1.44)&(hv[:,1]<1.56)&(np.abs(hv[:,0])<.14)].mean(0)
    n=len(C.data.vertices); a=C.data.attributes.get('cut'); cut=np.empty(n*3,np.float32); a.data.foreach_get('vector',cut); cut=cut.reshape(-1,3); cut=np.stack([cut[:,0],cut[:,2],-cut[:,1]],1); v=co(C); ax=np.array([0,0,cut[(cut[:,1]>1.47)&(np.abs(cut[:,0])<.12)][:,2].mean()]); h_=np.hypot(cut[:,0],cut[:,2]-ax[2]); an=np.arctan2(cut[:,0],cut[:,2]-ax[2]); near=(cut[:,1]>1.385)&(h_<.2); rimi=[]
    for t in np.linspace(-pi,pi,64,endpoint=False):
        q=np.where(near&(np.abs((an-t+pi)%(2*pi)-pi)<.06))[0]
        if len(q): rimi.append(q[np.argmin(h_[q])])
    from scipy.spatial import cKDTree
    k=1-np.clip(cKDTree(cut[rimi]).query(cut)[0]/.085,0,1); k=np.clip(k*1.25,0,1); k=k*k*(3-2*k); tg=v.copy()
    for i in np.where(k>0)[0]:
        q=v[i]; d=q-hc_; d[1]*=.0; L=np.linalg.norm(d) or 1e-9; d/=L; yy=min(max(q[1],1.478),1.55); o=Vector((hc_[0]+d[0]*.45,yy,hc_[2]+d[2]*.45)); hit=bv.ray_cast(o,Vector((-d[0],0,-d[2])),.45)
        if hit[0] is not None: tg[i]=np.array(hit[0])+d*off; tg[i][1]=yy
    v=v+(tg-v)*k[:,None]; setco(C,v); rim=np.where(k>.9)[0]; O=[]
    B2=[bv,caster_(C,v)]; c=np.array([0,1.485,NZ]); nu,nf=84,40; ph=np.linspace(D(48),D(-62),nf); R=np.zeros((nf,nu)); th=np.linspace(0,2*pi,nu,endpoint=False)
    for a,f in enumerate(ph):
        for b_,t in enumerate(th):
            d=np.array([math.sin(t)*math.cos(f),math.sin(f),math.cos(t)*math.cos(f)]); o=c+d*.34; z=0
            for B in B2:
                hit=B.ray_cast(Vector(o),Vector(-d),.30)
                if hit[0] is not None: z=max(z,.34-hit[3])
            R[a,b_]=z
    from scipy.ndimage import maximum_filter,gaussian_filter; R=np.where(R<.04,.06,R); R=maximum_filter(R,(5,5),mode=('nearest','wrap')); R=gaussian_filter(R,(1.6,1.8),mode=('nearest','wrap')); nv=12; P=np.zeros((nv,nu,3))
    for b_,t in enumerate(th):
        q=np.array([c+np.array([math.sin(t)*math.cos(f),math.sin(f),math.cos(t)*math.cos(f)])*(R[a,b_]+off*1.2) for a,f in enumerate(ph)]); i0=int(np.argmin(np.abs(ph-D(26 if math.cos(t)<.5 else 12)))); q=q[i0:]; l=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]); T=np.linspace(0,min(l[-1],LB*(.6+.62*max(0,math.cos(t))**2+.15*max(0,-math.cos(t)))),nv)
        for k_ in range(3): P[:,b_,k_]=np.interp(T,l,q[:,k_])
    for _ in range(5): P[1:]=(np.roll(P,1,1)[1:]+2*P[1:]+np.roll(P,-1,1)[1:])/4
    def snug(P,far):
        for a in range(nv):
            for b_ in range(nu):
                p=Vector(P[a,b_]); best=None
                for B in B2:
                    hit=B.find_nearest(p,.2)
                    if hit[0] is not None and (best is None or hit[3]<best[3]): best=hit
                if best is None: continue
                d=p-best[0]; q=c-np.array(best[0]); n_=best[1]; n_=n_ if n_.dot(Vector(q))<0 else -n_; g=min(d.length,far) if d.dot(n_)>0 else 0; P[a,b_]=np.array(best[0]+n_*(off*1.3+max(.0,g-.004)*(.0 if a<2 else 1)))
        return P
    for it in range(4):
        P=snug(P,.010); P[1:-1]=(P[:-2]+P[2:]+np.roll(P,1,1)[1:-1]+np.roll(P,-1,1)[1:-1]+2*P[1:-1])/6; P[-1]=(np.roll(P[-1],1,0)+2*P[-1]+np.roll(P[-1],-1,0))/4
    P=snug(P,.012)
    o=obj('bib',P.reshape(-1,3),grid(nu,nv,True),C.data.materials[0],np.array([[t*.12,a*.012] for a in range(nv) for t in th])); O.append(solid(sub(o),.003,0))
    if tp:   # лента приклеена поверх кромки: каждая точка поднята над тем, что под ней
        def lift_(p,h_):
            best=None
            for B in B2+[bb]:
                hit=B.find_nearest(Vector(p),.2)
                if hit[0] is None: continue
                n_=hit[1]; n_=n_ if n_.dot(hit[0]-Vector(c))>0 else -n_; z=(Vector(p)-hit[0]).dot(n_)
                if best is None or z<best[0]: best=(z,hit[0],n_)
            z,a_,n_=best; return np.array(p)+np.array(n_)*max(0,h_-z)
        bb=BVHTree.FromPolygons([tuple(x) for x in P.reshape(-1,3)],[tuple(f) for f in grid(nu,nv,True).tolist()])
        e=P[-1]; t_=P[-1]-P[-3]; t_/=np.linalg.norm(t_,axis=1,keepdims=True)+1e-9; Q=np.stack([e-t_*.017,e-t_*.008,e+t_*.001,e+t_*.010,e+t_*.018])
        for _ in range(3):
            for a in range(5):
                for b_ in range(nu): Q[a,b_]=lift_(Q[a,b_],.0055)
            Q=(np.roll(Q,1,1)+2*Q+np.roll(Q,-1,1))/4
        for a in range(5):
            for b_ in range(nu): Q[a,b_]=lift_(Q[a,b_],.005)
        o=obj('necktape',Q.reshape(-1,3),grid(nu,5,True),mat); O.append(solid(sub(o),.002,0))
    return O
_CB={}
def caster_(C,v):
    if C.name not in _CB:
        from mathutils.bvhtree import BVHTree
        _CB[C.name]=BVHTree.FromPolygons([tuple(x) for x in v],[tuple(p.vertices) for p in C.data.polygons])
    return _CB[C.name]
def tidy(C,v,h=.34,pad=.045,inn=.006):   # штанина не шире ноги плюс запас, а в сапоге лежит плотно
    R=mh.B['regions']; n=len(C.data.vertices); cut=np.empty(n*3,np.float32); C.data.attributes['cut'].data.foreach_get('vector',cut); cut=cut.reshape(-1,3); q=co(C)
    for s in (-1,1):
        leg=v[np.isin(R,[7,8])&(v[:,0]*s>0)]; idx=np.where((cut[:,0]*s>0)&(cut[:,2]<.82)&(np.abs(cut[:,0])<.35))[0]; ys=np.linspace(.08,.86,40); ax=[]; rr=[]
        for y in ys: L=leg[np.abs(leg[:,1]-max(y,.13))<.025]; c=L.mean(0)[[0,2]]; ax.append(c); rr.append(np.hypot(L[:,0]-c[0],L[:,2]-c[1]).max())
        ax=np.array(ax); rr=np.array(rr)
        for i in idx:
            y=q[i,1]; c=np.array([np.interp(y,ys,ax[:,0]),np.interp(y,ys,ax[:,1])]); b=np.interp(y,ys,rr); d=q[i,[0,2]]-c; l=np.hypot(*d); t=np.clip((y-(h-.05))/.07,0,1); lim=b+inn+(pad-inn)*t; 
            if l>lim: d*=(lim+.18*(l-lim)*t)/l; q[i,0],q[i,2]=c+d
            if y<.66 and q[i,0]*s<.006: q[i,0]=s*.006
    setco(C,q); return C
def belt(C,y,mat,h=.04,off=.006): return stripe(C,y,h,mat,lambda c:np.abs(c[:,0])<.3,off)
def dosi(at,rot=None): return [box(at,[.055,.085,.022],M('dos',(.03,.032,.035),.45),.005),box(np.array(at)+[0,.018,.0115],[.038,.026,.003],M('lcd',(.16,.2,.13),.12,coat=1),.001),box(np.array(at)+[.0,-.02,.0115],[.03,.012,.004],M('btn',(.5,.05,.02),.4),.002)]
def frontz(C,x,y): q=co(C); k=(np.abs(q[:,0]-x)<.025)&(np.abs(q[:,1]-y)<.025); return q[k][:,2].max()
BH=.37
WD=dict(cape=.075,wide=(.55,.42))
def h31():   # жёлтый герметичный: каждый стык проклеен
    v,hc,b,O=start(mu=.55,we=.5,parts=[]); d=dummy([b]+O); m=F('hz','scuba_suede',(.60,.42,.022),.4,m=3,ns=.55,coat=.3); C=suit(v,d,m,'plastic',.05,frames=34,shrink=-.07); tidy(C,v,BH); H=hood2(hc,d,m,'plastic',.028,(54,-44,30),frames=20,edgem=tape,edger=.0075,**WD); O+=[C]+H+weld(C,H,tape)+front(C,F('fl','scuba_suede',(.5,.34,.02),.35,m=3,coat=.35),.026,y1=1.42)+head_(gasmask(hc,b,rub,lens,can,dark))+[gloves(v,rub,True,.005)]+boots(v,M('bt',(.016,.02,.018),.4),BH,.018)+rings(C,tape,off=.007,at=(('foreL',.72,1.2),('foreR',.72,1.2),('shinL',.30,.52),('shinR',.30,.52))); z=frontz(C,.1,1.3); O+=dosi([.1,1.3,z+.012]); return v,O+[b]
def h32():   # старая армейская резина: шлем-маска на всё лицо, шланг в сумку
    v,hc,b,O=start('male',.55,.55,.55,parts=[]); d=dummy([b]+O); m=F('l1','scuba_suede',(.15,.165,.115),.36,m=3,ns=.6,coat=.45); C=J=suit(v,d,m,'rubber',.055,frames=34,shrink=-.06); gr=plain('gp',(.33,.335,.32),.42,coat=.25); O+=[J]; face=[balaclava(hc,b,gr,False,.009)]; G=gasmask(hc,b,gr,lens,M('ringm',(.2,.21,.2),.35,1),dark,True); G=[g for g in G if not g.name.startswith(('hose','ribs','strap'))]
    for g in [g for g in bpy.data.objects if g.name.startswith(('ribs','hose','strap'))]: bpy.data.objects.remove(g)
    sn=[g for g in G if g.name.startswith('snout')][0]; q=co(sn).mean(0); O+=head_(face,G); O+=hose(q+[0,-.012,.014],[q+[0,-.07,.045],[.05,1.4,.2],[.13,1.22,.215],[.205,1.06,.17],[.235,.98,.12]],M('hs',(.1,.105,.09),.5),.0185)
    tidy(C,v,BH); H=hood2(hc,d,m,'rubber',.034,(57,-46,34),frames=20,edgem=m,**WD); O+=H+weld(J,H,m,w=.05); bag=F('bag','hessian_230',(.14,.14,.085),m=5); O+=[box([.245,.93,.05],[.09,.24,.2],bag,.02),box([.262,.985,.05],[.075,.14,.205],bag,.018)]+belt(J,1.02,F('wb','hessian_230',(.2,.18,.11),m=9),.045)
    O.append(tube('strapS',curve3([[.24,1.04,.05],[.12,1.3,.16],[-.06,1.47,.1],[-.1,1.5,-.03],[-.02,1.36,-.15],[.16,1.1,-.14],[.24,1.03,-.02]],60),.02,8,bag,flat=.14)); O+=[gloves(v,M('gk',(.02,.022,.02),.4,coat=.2),True,.007)]+boots(v,M('bk2',(.05,.055,.04),.38,coat=.3),BH+.02,.02)+front(J,m,.022,.9,1.4)+rings(J,m,at=(('foreL',.8,.98),('foreR',.8,.98)),off=.007); return v,O+[b]
def curve3(P,n):
    P=np.array(P,float); t=np.linspace(0,1,len(P)); T=np.linspace(0,1,n); Q=np.array([np.interp(T,t,P[:,k]) for k in range(3)]).T
    for _ in range(30): Q[1:-1]=(Q[:-2]+2*Q[1:-1]+Q[2:])/4
    return Q
def h33():   # белый одноразовый, панорамная маска
    v,hc,b,O=start('female',.45,.5,.45,parts=[]); d=dummy([b]+O); m=F('ty','crepe_satin',(.78,.8,.81),.62,m=2,ns=.6); C=suit(v,d,m,'plastic',.05,frames=34,shrink=-.08); bl_=M('bs',(.03,.16,.36),.4,coat=.2); tidy(C,v,BH); H=hood2(hc,d,m,'plastic',.02,(58,-44,36),frames=20,deep=.02,edgem=m,edger=.005,**WD); O+=[C]+H+weld(C,H,bl_,w=.032)+front(C,bl_,.012,.88,1.42)+head_(pano(hc,b,rub,M('vz',(.006,.007,.009),.035,coat=1),can,dark,'side')); O+=[gloves(v,nit,True,.004)]+boots(v,F('bc','crepe_satin',(.74,.77,.79),.6,m=2),BH+.02,.022)+rings(C,bl_,at=(('foreL',.82,1.2),('foreR',.82,1.2)),off=.007); return v,O+[b]
def h34():   # полный скафандр: воздух внутри, окно вместо лица, горб от баллона
    v,hc,b,O=start('male',.5,.6,.6,parts=[]); pk=box([0,1.2,-.19],[.26,.5,.16],rub,.05); d=dummy([b,pk]+O); d0=dummy([b]); m=F('sk','scuba_suede',(.045,.15,.2),.3,m=3,ns=.5,coat=.55); C=suit(v,d,m,'plastic',.05,frames=34,shrink=-.07); bpy.data.objects.remove(pk); OP=(64,-34,40)
    tidy(C,v,BH); H=hood2(hc,d0,m,'plastic',.062,OP,frames=20,deep=.045,edgem=rub,edger=.011,cape=.06,wide=(.35,.3)); O+=[C]+H+weld(C,H,m,w=.05)
    nu,nv=61,45; c=hc[0]; V=np.zeros((nv,nu,3)); md,hf=(OP[1]+OP[2])/2,(OP[2]-OP[1])/2
    for j,y in enumerate(np.linspace(-1,1,nv)):
        for i,x in enumerate(np.linspace(-1,1,nu)):
            k=1.
            if x or y:
                lo,hi=0,2.
                for _ in range(30): k=(lo+hi)/2; lo,hi=(k,hi) if abs(x*k)**2+abs(y*k)**2.6<1 else (lo,k)
                k*=max(abs(x),abs(y))
            a,e=D(OP[0]+1)*x*k,D(md+(hf+1)*y*k); d3=np.array([math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)]); p=c+d3*(radial(hc,d3)[0]+.055); p[2]+=.045*max(0,math.cos(a))**2; V[j,i]=p
    for _ in range(400): V[1:-1,1:-1]=(V[:-2,1:-1]+V[2:,1:-1]+V[1:-1,:-2]+V[1:-1,2:])/4
    X2,Y2=np.meshgrid(np.linspace(-1,1,nu),np.linspace(-1,1,nv)); V[:,:,2]+=.045*(1-X2**2)*(1-Y2**2)
    O+=head_([obj('visor',V.reshape(-1,3),grid(nu,nv)[:,::-1],M('vz4',(.012,.014,.016),.03,coat=1))]); O+=front(C,M('zp',(.02,.022,.024),.4),.016,.86,1.4,off=.006)+[gloves(v,M('gl4',(.02,.022,.024),.35,coat=.3),True,.009)]+boots(v,M('b4',(.5,.42,.05),.4,coat=.3),BH,.022)+rings(C,rub,at=(('foreL',.84,.97),('foreR',.84,.97)),off=.008)
    for s in (-1,1): O.append(lathe('valve',[(0,.014),(.016,.014),(.02,.01),(.024,0),(.024,-.02)],[s*.16,1.34,frontz(C,s*.16,1.34)],(s*.3,0,1),24,dark))
    return v,O+[b]
def h35():   # ликвидатор: оранжевый костюм, свинцовый фартук, баллон и шланг
    v,hc,b,O=start('male',.6,.7,.6,parts=[]); d=dummy([b]+O); m=F('or','scuba_suede',(.55,.13,.012),.42,m=3,ns=.55,coat=.3); C=suit(v,d,m,'plastic',.05,frames=34,shrink=-.07); tidy(C,v,BH); H=hood2(hc,d,m,'plastic',.028,(58,-44,36),frames=20,edgem=rub,edger=.007,**WD); O+=[C]+H+weld(C,H,rub,tp=False); le=F('ld','fabric_leather_01',(.032,.034,.036),.42,m=3,coat=.25); O+=[o for o in sheetfront(v,dummy([b,C]),le,'rubber',.27,1.36,.5,28) if not o.name.startswith('neck')]; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith('neck') and not o.name.startswith('necktape')]; O+=head_(pano(hc,b,rub,M('vz',(.006,.007,.009),.035,coat=1),can,dark,'hose',[[.03,1.47,.2],[.09,1.33,.24],[.2,1.24,.17],[.235,1.2,.02],[.14,1.2,-.17],[.03,1.12,-.22]])); O+=[t for t in tank(M('tk5',(.34,.35,.33),.36,coat=.4),steel,rub) if not t.name.startswith('strapS')]+harness(C,M('web',(.022,.022,.022),.75),over=[o for o in O if o.name.startswith('bib')]); O+=[gloves(v,le,True,.008)]+boots(v,rub,BH,.018)+rings(C,tape,at=(('foreL',.72,1.2),('foreR',.72,1.2),('shinL',.30,.52),('shinR',.30,.52)),off=.007); z=frontz(C,-.1,1.4); q=np.array([-.1,1.4,z+.045]); O+=[lathe('lampb',[(0,-.03),(.024,-.03),(.027,0),(.027,.02),(.022,.024)],q,(-.1,-.1,1),24,dark),lathe('glow',[(0,.021),(.022,.021)],q,(-.1,-.1,1),24,lampm())]; return v,O+[b]
v,O=globals()[f'h{ID}']()
for o in O:
    if o.name.startswith('cloth'): o['posed']=1
if any(o.name.startswith('boot') for o in O): [noshoes(o) for o in O if o.name=='body']
print(ID,'собран',round(time.time()-t0,1),'тр.',sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in O))
for o in list(bpy.data.objects):
    if o.name.startswith('dummy'): bpy.data.objects.remove(o)
np.save(OUT+f'p{ID}-v.npy',v); bpy.ops.wm.save_as_mainfile(filepath=OUT+f'p{ID}.blend',compress=True); print(ID,round(time.time()-t0,1))
