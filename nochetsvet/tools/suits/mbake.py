# чудовище -> одна лёгкая сетка в позе покоя, карта и рельеф: mbake.py <23|24> <граней тела> <граней рубашки> <карта>
import sys; A0=sys.argv[:]; from gbake import *; from kit import grid; from beast import body,JW; from mathutils.bvhtree import BVHTree
ID,NB,NG,R=int(A0[1]),int(A0[2]),int(A0[3]),int(A0[4]); import gbake; gbake.EXT=EXT=.009
MK={23:lambda g:body(g,1.5,thin=.0,more={'head/head-fat-decr':0,'head/head-fat-incr':1,'head/head-round':.6}),24:lambda g:body(g,1.42,thin=.0)}[ID]; GAPE={23:62,24:58}[ID]; PIV={23:(1.66109,.02253),24:(1.65074,.02102)}[ID]
v=MK(GAPE); bpy.ops.wm.open_mainfile(filepath=OUT+f'm{ID}.blend'); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'
T={n:bpy.data.objects[n] for n in('body','garment','teeth','teeth.001','strands','eyes','tongue')}
for o in list(sc.objects):
    if o.type=='MESH' and o.name not in T: bpy.data.objects.remove(o)
for o in T.values():
    a=np.empty(len(o.data.vertices)*3,np.float32); o.data.attributes['rest'].data.foreach_get('vector',a); o.data.vertices.foreach_set('co',a); o.data.update(); o.hide_render=False
Yx=lambda a: np.stack([a[:,0],a[:,2],-a[:,1]],1); ids=np.where(mh.B['regions']!=255)[0]; tr=KDTree(len(ids)); [tr.insert(v[i],k) for k,i in enumerate(ids)]; tr.balance(); N=__import__('pose').N; HD=N.index('head')
from kit import sub; WC=weights(T['garment'],v,tr,ids); PB,PC=coz(T['body']),coz(T['garment'])
def twin(q): b,_=bl.person(q,[]); b.data.materials.clear(); sub(b); b.name='twin'; b.hide_render=True; return b
v0=MK(0); t1,t0_=twin(v),twin(v0); P1,P0=Yx(coz(t1)),Yx(coz(t0_)); assert len(P1)==len(PB); tr0=KDTree(len(ids)); [tr0.insert(v0[i],k) for k,i in enumerate(ids)]; tr0.balance(); t0_.name='body'; WB=weights(t0_,v0,tr0,ids)
pv=np.array(PIV); full=mh.rot([1,0,0],math.radians(-GAPE)); q=P1-[0,*pv]; d1=q@full.T-q; JB=np.clip(((P0-P1)*d1).sum(1)/np.maximum((d1**2).sum(1),1e-8),0,1); print('челюсть',(JB>.5).sum(),'сдвиг без неё',np.abs(P0-P1)[JB<.01].max()); [bpy.data.objects.remove(o) for o in(t1,t0_)]; say('кости')
# под рубашкой тела не видно: убираем то, откуда ни один луч не выходит наружу
def copy(o): c=o.copy(); c.data=o.data.copy(); sc.collection.objects.link(c); c.name='low'; return c
lb=copy(T['body']); cl=BVHTree.FromPolygons(PC.tolist(),[list(p.vertices) for p in T['garment'].data.polygons]); nb=np.empty(len(PB)*3,np.float32); lb.data.vertices.foreach_get('normal',nb); nb=nb.reshape(-1,3); rg=np.random.default_rng(0); D_=rg.normal(0,1,(40,3)); D_/=np.linalg.norm(D_,axis=1)[:,None]; cov=np.zeros(len(PB),bool); near=np.where((Yx(PB)[:,1]<1.56)&(Yx(PB)[:,1]>.2)&(np.abs(PB[:,0])<.36))[0]
for i in near:
    n=nb[i]; ok=True
    for d in D_:
        d=d if d@n>0 else -d
        if d@n<.12: continue
        if cl.ray_cast(Vector(PB[i]+n*.001),Vector(d),2.)[0] is None: ok=False; break
    cov[i]=ok
import bmesh; bm=bmesh.new(); bm.from_mesh(lb.data); bm.verts.ensure_lookup_table(); ly=bm.verts.layers.int.new('src'); [x.__setitem__(ly,x.index) for x in bm.verts]; bmesh.ops.delete(bm,geom=[f for f in bm.faces if all(cov[q.index] for q in f.verts)],context='FACES'); bm.to_mesh(lb.data); bm.free(); print('скрыто',cov.sum(),'осталось граней',len(lb.data.polygons))
for x in list(lb.data.uv_layers): lb.data.uv_layers.remove(x)
g=lb.vertex_groups.new(name='k'); P=Yx(coz(lb)); wy=np.clip((P[:,1]-1.5)/.06,0,1); hands=np.clip((np.abs(P[:,0])-.47)/.02,0,1)*(P[:,1]<1.05)
for i in range(len(P)): g.add([i],float(1-.72*max(wy[i],.7*hands[i])),'REPLACE')
m=lb.modifiers.new('d','DECIMATE'); m.ratio=NB/(len(lb.data.polygons)*2); m.vertex_group='k'; m.vertex_group_factor=2.; m.use_collapse_triangulate=True; apply(lb)
lg=copy(T['garment']); [lg.data.uv_layers.remove(x) for x in list(lg.data.uv_layers)]; dec(lg,NG); P=Yx(coz(lb)); print('тело',len(lb.data.polygons),'голова',int((P[:,1]>1.5).sum()),'верш из',len(P),'рубашка',len(lg.data.polygons)); say('сетка')
# общая развёртка: голове вдвое больше точек карты
import xatlas
def tri(o): o.data.calc_loop_triangles(); return tris(o)
Pb,Pg=coz(lb),coz(lg); k=1+.95*np.clip((Pb[:,2]-1.5)/.05,0,1); c0=np.array([0,0,1.5]); Sb=c0+(Pb-c0)*k[:,None]; hh=np.clip((np.abs(Pb[:,0])-.44)/.03,0,1)*(Pb[:,2]<1.1); Sb=Sb*(1+.35*hh[:,None]); a=xatlas.Atlas(); a.add_mesh(Sb.astype(np.float32),tri(lb).astype(np.uint32)); 
Tg=tri(lg); cg=Pg[Tg].mean(1); ng_=np.cross(Pg[Tg[:,1]]-Pg[Tg[:,0]],Pg[Tg[:,2]]-Pg[Tg[:,0]]); ng_/=np.linalg.norm(ng_,axis=1,keepdims=True)+1e-12; inn=np.array([(lambda h:h[0] is not None and h[3]<.3)(cl.ray_cast(Vector(x+n*.004),Vector(n),.3)) for x,n in zip(cg,ng_)]); print('изнанка',inn.mean()); a.add_mesh((Pg*.8).astype(np.float32),Tg[~inn].astype(np.uint32)); a.add_mesh((Pg*.25).astype(np.float32),Tg[inn].astype(np.uint32))
c=xatlas.ChartOptions(); c.max_cost=5.; c.max_iterations=4; c.normal_deviation_weight=1.; c.roundness_weight=.01; c.straightness_weight=3.; c.normal_seam_weight=1.; p=xatlas.PackOptions(); p.resolution=R; p.padding=4; p.bilinear=True; p.bruteForce=True; a.generate(c,p); W_,H_=a.width,a.height; print('лоскутов',a.chart_count,'занято',round(a.utilization,3),W_,H_)
BAND=64/R; sy=(1-BAND)*R/H_ if H_>R*(1-BAND) else 1.; sx=min(1.,R/W_); s_=min(sx,sy)   # нижняя полоса карты - краски для зубов, волос, глаз
for o,i in((lb,0),(lg,1)):
    vm,ix,uv=a[i]; q=uv[ix.ravel()].astype(np.float32)
    if i: q=np.zeros((len(Tg),3,2),np.float32); q[~inn]=uv[ix]; vm,ix,uv=a[2]; q[inn]=uv[ix]; q=q.reshape(-1,2)
    q=q*[W_/R*s_,H_/R*s_]+[0,BAND]; l=o.data.uv_layers.new(name='uv'); l.data.foreach_set('uv',q.astype(np.float32).ravel()); o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); o.data.materials.clear(); o.data.materials.append(bl.mat('low',color=(.5,.5,.5)))
    for k_ in ('visible_diffuse','visible_glossy','visible_shadow','visible_transmission','visible_camera'): setattr(o,k_,False)
say('развёртка'); w_=bpy.data.worlds.new('w'); sc.world=w_; w_.light_settings.distance=.2; ALL=np.zeros((R*2,R*2,8),np.float32); AO=np.ones((R,R),np.float32); AH=np.zeros((R,R),bool); HIT=np.zeros((R*2,R*2),bool); MK_=np.zeros((R*2,R*2),bool); hi={lb:T['body'],lg:T['garment']}
for lo in (lb,lg): h=hi[lo]; M=cover(lo,R*2); nr=bake(h,lo,'NORMAL',R*2); ao=bake(h,lo,'AO',R,64)[...,0]; emit(h,'col'); cc=bake(h,lo,'EMIT',R*2); h2=M&(cc[...,:3].max(2)>1e-5); ALL[h2,:3]=nr[h2][:,:3]*2-1; m1=cover(lo,R)&(h2[::2,::2]|h2[1::2,1::2]); AO[m1]=ao[m1]; AH|=m1; HIT|=h2; MK_|=M; print('попало',h2.sum()/M.sum())
say('рельеф'); 
for what,at in(('col',slice(3,6)),('rough',slice(6,7))):
    for lo in(lb,lg): emit(hi[lo],what); M=cover(lo,R*2); x=bake(hi[lo],lo,'EMIT',R*2); q=M&HIT; ALL[q,at]=x[q][:,:at.stop-at.start]
say('краска'); A=spread(ALL,HIT); B,H=down(A,MK_); AO=spread(AO[...,None],AH)[...,0]; AO=ni.median_filter(AO,3); n3=B[...,:3]; n3/=np.linalg.norm(n3,axis=2,keepdims=True)+1e-9; B=spread(B,H); k=(.1+.9*np.clip(AO,0,1)**1.2)[...,None]; C=np.clip(B[...,3:6]*k,0,1); Rg=B[...,6].copy(); NX,NY=B[...,0].copy(),B[...,1].copy()
# полоса красок: 0-.25 зубы (от корня к острию), .25-.5 волосы, .5-.625 язык, .625-.75 дёсны, .75-1 глаз
b=int(64); u=np.linspace(0,1,R); vv=np.linspace(0,1,b)[:,None]; rn=np.random.default_rng(3); ns=ni.gaussian_filter(rn.normal(0,1,(b,R)),2.2); ns/=ns.std(); S=np.zeros((b,R,3)); q=R//8; NX[:b]=0; NY[:b]=0
S[:,:2*q]=np.array([.13,.045,.03])*(1-vv[...,None])**1.5+np.array([.5,.41,.25])*(1-(1-vv[...,None])**1.5); Rg[:b,:2*q]=.22; S[:,2*q:4*q]={23:np.array([.016,.014,.011]),24:np.array([.05,.045,.04])}[ID]*(1+.5*np.sin(np.arange(2*q)*.9))[None,:,None]; Rg[:b,2*q:4*q]=.26; S[:,4*q:5*q]=(.2,.02,.022); S[:,5*q:6*q]=(.17,.014,.016); Rg[:b,4*q:6*q]=.2; S[:,4*q:6*q]*=(.02+.98*vv[...,None]**1.4); S[:,:6*q]*=(1+.22*ns[:,:6*q,None])
S[:,6*q:]={23:np.array([.5,.48,.43]),24:np.array([.006,.005,.005])}[ID]; Rg[:b,6*q:]=.05
if ID==23: ve=np.abs(ni.gaussian_filter(rn.normal(0,1,(b,2*q)),3)); ve=ve/ve.std(); S[:,6*q:]=S[:,6*q:]*(1-.75*np.clip(1-ve*6,0,1)[...,None]*[.3,1,1])
C[:b]=np.clip(S,0,1); k=(ID==23); Rg=np.clip(Rg,.2 if k else .3,1); up=lambda a:(np.clip(a,0,1)*255+.5).astype(np.uint8); c=np.where(C<.0031308,C*12.92,1.055*np.clip(C,1e-6,1)**(1/2.4)-.055); Image.fromarray(up(c)).save(GO+f'{ID}-c.png'); q4=np.zeros((R*2,R*2),np.uint8); q4[:R,:R]=up(NX*.5+.5); q4[:R,R:]=up(NY*.5+.5); q4[R:,:R]=up(Rg); Image.fromarray(q4).save(GO+f'{ID}-d.png')
# сборка: у каждой точки кости, вес челюсти, колыхание ткани, глаз, отставание волос
out=[]
def soft(W,o,it):
    e=np.empty(len(o.data.edges)*2,int); o.data.edges.foreach_get('vertices',e); e=e.reshape(-1,2); dg=np.bincount(e.ravel(),minlength=len(W)).clip(1)[:,None]
    for _ in range(it): A=np.zeros_like(W); np.add.at(A,e[:,0],W[e[:,1]]); np.add.at(A,e[:,1],W[e[:,0]]); W=W*.5+A/dg*.5
    return W
def near_(P0,X,P): D,J=cKDTree(P0).query(P,6); w=1/(D+.002)**2; return (X[J]*w[:,:,None]).sum(1)/w.sum(1)[:,None]
def take(lo,W,ex):
    f=GO+'tmp.npz'; export(lo,W,f); z=dict(np.load(f)); z['x']=ex[cKDTree(Yx(coz(lo))).query(z['p'])[1]]; out.append(z)
W=near_(PB,WB,coz(lb)); jb=near_(PB,JB[:,None],coz(lb))[:,0]; take(lb,W/W.sum(1,keepdims=True),np.stack([jb,jb*0,jb*0,jb*0],1)); W=soft(near_(PC,WC,coz(lg)),lg,2); y=coz(lg)[:,2]; sw=np.clip((1.25-y)/.95,0,1)**1.3; take(lg,W/W.sum(1,keepdims=True),np.stack([y*0,sw,y*0,y*0],1))
def rigid(P,F,uv,ex,nrm=None):   # всё, что сидит на голове: без запекания, краска из полосы
    P=Yx(P) if nrm is None else P; n=np.zeros_like(P)
    if nrm is None:
        fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
        for j in range(3): np.add.at(n,F[:,j],fn)
    else: n=nrm
    n=n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12); t=np.cross(n,[0.,1,0.02]); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; si=np.zeros((len(P),4),np.uint8); si[:,0]=HD; w=np.zeros((len(P),4),np.uint8); w[:,0]=255; out.append(dict(p=P,n=n,t=np.concatenate([t,np.ones((len(P),1))],1),uv=uv,si=si,sw=w,i=F.astype(np.uint32),x=ex))
U_=lambda a,b_,n,v_: np.stack([np.full(n,(a+b_)/2),v_*.8*BAND+.1*BAND],1)
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
def comps(o): F=tri(o); n=len(o.data.vertices); return connected_components(coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(n,n)),False)[1],F
_,pg,_,_=mh.proxy('teeth_teeth_base',v); r_=mh.pack('proxies/teeth_teeth_base.pack')[1]['refs'].reshape(-1,3)[:,0]; kg=cKDTree(pg)
# зубы: k=7 колец по 8 -> 4 кольца по 5
o=T['teeth.001']; P=coz(o); l,_=comps(o); nt=l.max()+1; jaw_=Yx(P); VB=v[ids]; kd=cKDTree(VB); V=[];F=[];UV=[];X=[];cnt=0
for c_ in range(nt):
    I=np.where(l==c_)[0]
    if len(I)!=56: continue
    Q=Yx(P[I]).reshape(7,8,3); root=Q[0].mean(0); low=JW[r_][kg.query(root)[1]]>.5; rows=[0,2,4,6]; ring=[0,2,3,5,6]; q=Q[rows][:,ring]; V.append(q.reshape(-1,3)); F.append(grid(5,4,True)[:,::-1]+cnt); cnt+=20; UV.append(U_(0,.25,20,np.repeat(np.array(rows)/6.,5))); X.append(np.tile([float(low),0,0,0],(20,1)))
q=np.concatenate(F); F=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]) if q.shape[1]==4 else q; rigid_=(np.concatenate(V),F); P3=rigid_[0]; rigid(np.stack([P3[:,0],-P3[:,2],P3[:,1]],1),F,np.concatenate(UV),np.concatenate(X)); print('зубов',nt,len(F))
for n_,(a_,b_),NN in(('teeth',(.625,.75),700),('tongue',(.5,.625),224)):
    o=copy(T[n_]); [o.data.uv_layers.remove(x) for x in list(o.data.uv_layers)]; dec(o,NN); P=coz(o); bd=BVHTree.FromPolygons(PB.tolist(),[list(p.vertices) for p in T['body'].data.polygons]); nn=np.empty(len(P)*3,np.float32); o.data.vertices.foreach_get('normal',nn); nn=nn.reshape(-1,3); ao_=np.array([np.mean([bd.ray_cast(Vector(x+n*.0015),Vector(d if d@n>0 else -d),.3)[0] is None for d in D_]) for x,n in zip(P,nn)]); F_=tri(o)
    if n_=='teeth': z_=P[F_][:,:,2].mean(1); up_=kg.query(Yx(P[F_].mean(1)))[1]; F_=F_[(JW[r_][up_]>.5)|(z_<1.618)]
    print(n_,'открыто',ao_.mean().round(3),len(F_)); j=JW[r_][kg.query(Yx(P))[1]] if n_=='teeth' else np.full(len(P),.92); rigid(P,F_,U_(a_,b_,len(P),np.clip(ao_*2.2,0,1)),np.stack([j,j*0,j*0,j*0],1))
o=T['eyes']; P=coz(o); s=Yx(P); u_=np.zeros((len(P),2))
for q in(-1,1): k=s[:,0]*q>0; c_=s[k]; e=(c_-c_.mean(0)); r=np.abs(e[:,:2]).max(); u_[k]=np.stack([.875+e[:,0]/r*.11,(.5+e[:,1]/r*.45)*BAND],1)
rigid(P,tri(o),u_,np.tile([0,0,1.,0],(len(P),1)))
# волосы: 22 звена -> 9, нормали от черепа, чтобы прядь ловила свет как волос, а не как лента
o=T['strands']; P=Yx(coz(o)); ns_=len(P)//44; rows=[0,2,4,7,10,13,16,19,21]; c_=np.array([0,1.72,.0]); V=[];F=[];UV=[];X=[];NN=[]
for i in range(ns_):
    Q=P[i*44:i*44+44].reshape(22,2,3); L_=np.r_[0,np.linalg.norm(np.diff(Q.mean(1),axis=0),axis=1).cumsum()]; q=Q[rows]; b0=len(V)*18; V.append(q.reshape(-1,3)); n=q-c_; n/=np.linalg.norm(n,axis=2,keepdims=True); sd=q[:,1]-q[:,0]; sd/=np.linalg.norm(sd,axis=1,keepdims=True)+1e-9; n[:,0]-=sd*.45; n[:,1]+=sd*.45; NN.append(n.reshape(-1,3)); t=(L_[rows]/max(L_[-1],1e-6)); UV.append(np.stack([np.tile([.26+(i%40)*.0058,.262+(i%40)*.0058],9),np.repeat(t,2)*.8*BAND+.1*BAND],1)); X.append(np.stack([np.zeros(18)]*3+[np.repeat(t**2,2)],1))
    for j in range(8): a_=b0+j*2; F+=[[a_,a_+1,a_+3],[a_,a_+3,a_+2]]
rigid(np.concatenate(V),np.array(F),np.concatenate(UV),np.concatenate(X),np.concatenate(NN))
# сначала грани головы: вид из собственных глаз их не рисует
Z={k:[] for k in('p','n','t','uv','si','sw','x')}; I=[]; n=0
for z in out: [Z[k].append(np.asarray(z[k])) for k in Z]; I.append(z['i'].astype(int).reshape(-1,3)+n); n+=len(z['p'])
Z={k:np.concatenate(x) for k,x in Z.items()}; I=np.concatenate(I); ng=len(out[0]['p']); nh=ng+len(out[1]['p']); w=np.where(Z['si']==HD,Z['sw'],0).sum(1)/255.; w[ng:nh]=0; hd=w[I].mean(1)>.55; I=np.concatenate([I[hd],I[~hd]]); np.savez(GO+f'{ID}-m.npz',**Z,i=I.astype(np.uint32),head=int(hd.sum()),gape=math.radians(GAPE),piv=np.array(PIV)); print('всего точек',n,'граней',len(I),'голова',hd.sum()); say('готово')
