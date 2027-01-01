# модель -> лёгкая сетка с картами для игры: gbake.py <id> <треугольников вблизи> <вдали> <карта, px>
import sys,os,time,math; import numpy as np, bpy, bl, mh; from view import *; from scipy import ndimage as ni; from scipy.spatial import cKDTree; from skimage.measure import marching_cubes
from PIL import Image
GO='./game/'
t0=time.time(); say=lambda *a: print(*a,round(time.time()-t0,1),flush=True)
DIRT={31:(.8,.05),32:(.85,.06),33:(.35,.0),34:(.6,.05),35:(.85,.05)}
def tris(o): me=o.data; me.calc_loop_triangles(); t=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',t); return t.reshape(-1,3)
def sample(p,t,step,rng):
    a,b,c=p[t[:,0]],p[t[:,1]],p[t[:,2]]; A=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2; n=np.maximum(1,np.ceil(A/step**2*1.6)).astype(int); i=np.repeat(np.arange(len(t)),n); u,v=rng.random(len(i)),rng.random(len(i)); f=u+v>1; u[f],v[f]=1-u[f],1-v[f]; return np.concatenate([a[i]+(b[i]-a[i])*u[:,None]+(c[i]-a[i])*v[:,None],p[np.unique(t)]])
def shell(P,h=.004,grow=1,keep=.55,see=2,creep=4):   # наружная оболочка: наружу считается только то, откуда видно улицу; полость под костюмом отбрасывается
    lo=P.min(0)-h*6; n=np.ceil((P.max(0)+h*6-lo)/h).astype(int); g=np.zeros(n,bool); i=((P-lo)/h).astype(int); g[i[:,0],i[:,1],i[:,2]]=True; d=ni.binary_dilation(g,iterations=grow) if grow else g; free=~d; cnt=np.zeros(n,np.uint8)
    for dx in (-1,0,1):
        for dy in (-1,0,1):
            for dz in (-1,0,1):
                D3=(dx,dy,dz)
                if D3==(0,0,0): continue
                ax=next(k for k in range(3) if D3[k]); s=D3[ax]; F_=np.moveaxis(free,ax,0); o=[D3[k] for k in range(3) if k!=ax]; m=len(F_); V_=np.empty_like(F_); cur=np.ones(F_.shape[1:],bool)
                for k in (range(m) if s>0 else range(m-1,-1,-1)):
                    sh=np.ones_like(cur); a,b=o; A=slice(max(0,a),cur.shape[0]+min(0,a)),slice(max(0,b),cur.shape[1]+min(0,b)); B_=slice(max(0,-a),cur.shape[0]+min(0,-a)),slice(max(0,-b),cur.shape[1]+min(0,-b)); sh[A]=cur[B_]; cur=sh&F_[k]; V_[k]=cur
                cnt+=np.moveaxis(V_,0,ax)
    seen=cnt>=see; L,_=ni.label(seen); seen=L==L[0,0,0]; out=ni.binary_dilation(seen,iterations=creep,mask=free) if creep else seen; f=ni.distance_transform_edt(~out)-ni.distance_transform_edt(out); f=ni.gaussian_filter(f.astype(np.float32),.8); V,F,_,_=marching_cubes(f,grow+keep); return V*h+lo+h*.5,F[:,::-1],f,lo
def big(V,F):   # мелкие отдельные пузыри не нужны
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; n=len(V); _,l=connected_components(coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(n,n)),False); c=np.bincount(l); k=c[l]>1500; F=F[k[F[:,0]]]; u,i=np.unique(F,return_inverse=True); return V[u],i.reshape(-1,3)
def charts(o,R,cost=6.,pad=4):   # развёртка: крупные лоскуты с малым растяжением
    import xatlas; P=coz(o); o.data.calc_loop_triangles(); T=tris(o); a=xatlas.Atlas(); a.add_mesh(P.astype(np.float32),T.astype(np.uint32)); c=xatlas.ChartOptions(); c.max_cost=cost; c.max_iterations=4; c.normal_deviation_weight=1.; c.roundness_weight=.01; c.straightness_weight=3.; c.normal_seam_weight=1.; p=xatlas.PackOptions(); p.resolution=R; p.padding=pad; p.bilinear=True; p.bruteForce=True; a.generate(c,p); vm,ix,uv=a[0]; print('лоскутов',a.chart_count,'занято',round(a.utilization,3),a.width,a.height)
    l=o.data.uv_layers.new(name='uv'); l.data.foreach_set('uv',uv[ix.ravel()].astype(np.float32).ravel())   # треугольники в том же порядке, что и грани
def mk(name,V,F): me=bpy.data.meshes.new(name); me.from_pydata(V.tolist(),[],F.tolist()); me.update(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o
def act(o,sel=()): bpy.ops.object.select_all(action='DESELECT'); [s.select_set(True) for s in sel]; o.select_set(True); bpy.context.view_layer.objects.active=o
def apply(o): act(o); [bpy.ops.object.modifier_apply(modifier=m.name) for m in list(o.modifiers)]
def dec(o,n):
    k=len(o.data.polygons); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,n/k); m.use_collapse_triangulate=True; apply(o)
def coz(o): a=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('co',a); return a.reshape(-1,3).astype(float)
def emit(o,what):   # то, что печём, светится само: так попадает ровно цвет, без света и теней
    for m in o.data.materials:
        N=m.node_tree.nodes; L=m.node_tree.links; out=next(n for n in N if n.type=='OUTPUT_MATERIAL'); p=next((n for n in N if n.type=='BSDF_PRINCIPLED'),None); e=N.get('bk') or N.new('ShaderNodeEmission'); e.name='bk'; c=e.inputs[0]
        for l in list(c.links): L.remove(l)
        glass=any(n.type in ('BSDF_TRANSPARENT','BSDF_GLASS') for n in N) or m.name.startswith(('lens','vz','visor'))
        if what=='col':
            s=p.inputs['Base Color'] if p else None
            if glass: c.default_value=(.006,.007,.008,1)
            elif s.is_linked: L.new(s.links[0].from_socket,c)
            else: c.default_value=s.default_value
        else:
            k=dict(rough='Roughness',metal='Metallic')[what]; s=p.inputs[k] if p else None
            if glass: q=.06 if what=='rough' else 0; c.default_value=(q,q,q,1)
            elif s.is_linked: L.new(s.links[0].from_socket,c)
            else: q=s.default_value; c.default_value=(q,q,q,1)
        L.new(e.outputs[0],out.inputs[0])
def bake(hi,lo,kind,R,spp=1):
    im=bpy.data.images.get('bk') or None
    if im: bpy.data.images.remove(im)
    im=bpy.data.images.new('bk',R,R,alpha=True,float_buffer=True); im.colorspace_settings.name='Non-Color'; im.generated_color=(0,0,0,0)
    m=lo.data.materials[0]; t=m.node_tree.nodes.get('bki') or m.node_tree.nodes.new('ShaderNodeTexImage'); t.name='bki'; t.image=im; m.node_tree.nodes.active=t; act(lo,[hi]); sc=bpy.context.scene; sc.cycles.samples=spp; b=sc.render.bake; b.use_selected_to_active=True; b.cage_extrusion=EXT; b.max_ray_distance=EXT*2.6; b.margin=0; b.use_clear=True; b.margin_type='EXTEND'
    bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=EXT,max_ray_distance=EXT*2.6,margin=0,use_clear=True,**(dict(normal_space='TANGENT') if kind=='NORMAL' else {}))
    a=np.empty(R*R*4,np.float32); im.pixels.foreach_get(a); return a.reshape(R,R,4)
def cover(lo,R):   # какие точки карты принадлежат сетке
    from skimage.draw import polygon
    me=lo.data; uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,3,2)*R; M=np.zeros((R,R),bool)
    for q in uv: r,c=polygon(q[:,1]-.5,q[:,0]-.5,(R,R)); M[r,c]=True
    return M
def spread(a,M):   # за край островка тянется ближайшая краска: мипы не хватают пустоту
    i=ni.distance_transform_edt(~M,return_distances=False,return_indices=True); return a[i[0],i[1]]
def down(a,M):   # усреднение вдвое только по занятым точкам
    w=M[...,None].astype(np.float32); s=lambda x:(x[0::2,0::2]+x[1::2,0::2]+x[0::2,1::2]+x[1::2,1::2]); W=s(w); return s(a*w)/np.maximum(W,1e-6),W[...,0]>0
def export(lo,W,path,col=None):
    me=lo.data; me.calc_tangents(uvmap=me.uv_layers.active.name); n=len(me.loops); g=lambda k,d,s=None: (lambda a:(me.loops.foreach_get(k,a),a.reshape(-1,d))[1])(np.empty(n*d,np.float32)); vi=np.empty(n,np.int32); me.loops.foreach_get('vertex_index',vi); N_,T_=g('normal',3),g('tangent',3); S=g('bitangent_sign',1)[:,0]; uv=np.empty(n*2,np.float32); me.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,2); P=coz(lo)
    key=np.concatenate([vi[:,None],np.round(uv*16384).astype(int),np.round(N_*60).astype(int),np.round(T_*12).astype(int),S[:,None].astype(int)],1); _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); order=np.argsort(first); rank=np.empty_like(order); rank[order]=np.arange(len(order)); I=rank[inv]; f=first[order]; Yx=lambda a: np.stack([a[:,0],a[:,2],-a[:,1]],1)
    V=Yx(P[vi[f]]); q=np.argsort(-W[vi[f]],1)[:,:4]; w=np.take_along_axis(W[vi[f]],q,1); w/=w.sum(1,keepdims=True); w8=np.round(w*255).astype(int); w8[:,0]+=255-w8.sum(1)
    np.savez(path,p=V,n=Yx(N_[f]),t=np.concatenate([Yx(T_[f]),S[f,None]],1),uv=uv[f],si=q.astype(np.uint8),sw=w8.astype(np.uint8),i=I.astype(np.uint32),**({} if col is None else dict(c=col[vi[f]]))); return len(f),len(I)//3
if __name__=='__main__':
    ID=int(sys.argv[1]); NT,FT,R=int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); EXT=.014
    v=np.load(OUT+f'p{ID}-v.npy'); bpy.ops.wm.open_mainfile(filepath=OUT+f'p{ID}.blend'); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; O=[o for o in sc.objects if o.type=='MESH' and not o.hide_render]; d,w=DIRT[ID]
    for o in O: rest(o)
    ids=np.where(mh.B['regions']!=255)[0]; tr=KDTree(len(ids)); [tr.insert(v[i],k) for k,i in enumerate(ids)]; tr.balance(); HW=[]; HP=[]; SP=[]; rng=np.random.default_rng(1)
    CH,HD=[__import__('pose').N.index(k) for k in('chest','head')]
    def bind(o):   # баллон жёсткий и держится за грудь; шланг у маски идёт за головой, у баллона и сумки - за туловищем
        W=weights(o,v,tr,ids); n=o.name.split('.')[0]
        if n in('tank','valve'): W[:]=0; W[:,CH]=1
        if n=='hose': q=np.clip((coz(o)[:,2]-1.27)/.2,0,1); q=q*q*(3-2*q); o.pop('rig',None); B=weights(o,v,tr,ids); B[:,[HD]+[__import__('pose').N.index(k) for k in('armL','armR','foreL','foreR','handL','handR')]]=0; B[:,CH]+=1e-6; B/=B.sum(1,keepdims=True); W=B*(1-q[:,None]); W[:,HD]+=q
        return W
    for o in O:
        HW.append(bind(o)); p=coz(o); HP.append(p); SP.append(sample(p,tris(o),.0024,rng));
        if o.name.startswith('apron'):   # фартук висит отдельно и виден с двух сторон: тонкий лист сетка потеряла бы, поэтому ему даётся сантиметр толщины
            nr_=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('normal',nr_); nr_=nr_.reshape(-1,3); SP+=[sample(p+nr_*q,tris(o),.0024,rng) for q in(-.006,-.003,.003,.006)]
        weather(o,d*(.35 if o.name.startswith(('body','hair')) else 1),0,w,ID)
    say('кости'); HP=np.concatenate(HP); HW=np.concatenate(HW); V,F,_,_=shell(np.concatenate(SP),see=int(__import__('os').environ.get('SEE','2')),creep=int(__import__('os').environ.get('CREEP','4'))); V,F=big(V,F); say('оболочка',len(F))
    lo=mk('low',V,F); m=lo.modifiers.new('s','SMOOTH'); m.iterations=3; m.factor=.5; apply(lo); dec(lo,NT); say('сетка',len(lo.data.polygons))
    lo.data.polygons.foreach_set('use_smooth',np.ones(len(lo.data.polygons),bool)); charts(lo,R)
    lo.data.materials.append(bl.mat('low',color=(.5,.5,.5))); act(O[0],O); bpy.ops.object.join(); hi=bpy.context.view_layer.objects.active; hi.visible_camera=True
    for k in ('visible_diffuse','visible_glossy','visible_shadow','visible_transmission','visible_camera'): setattr(lo,k,False)
    Mk=cover(lo,R*2); nr=bake(hi,lo,'NORMAL',R*2); say('рельеф'); w_=bpy.data.worlds.new('w'); sc.world=w_; w_.light_settings.distance=.25; ao=bake(hi,lo,'AO',R,48)[...,0]; say('тени'); emit(hi,'col'); co_=bake(hi,lo,'EMIT',R*2); emit(hi,'rough'); ro=bake(hi,lo,'EMIT',R*2); emit(hi,'metal'); me_=bake(hi,lo,'EMIT',R*2); say('краска')
    hit=Mk&(nr[...,3]>.5) if nr[...,3].min()<.5 else Mk; hit&=np.linalg.norm(nr[...,:3],axis=2)>.3; print('попало',hit.sum()/Mk.sum()); nr[...,:3]=nr[...,:3]*2-1; A=np.concatenate([nr[...,:3],co_[...,:3],ro[...,:1],me_[...,:1]],2); A=spread(A,hit); B,H=down(A,Mk); ao=ni.median_filter(ao,3); H2=H; aoM=(ni.uniform_filter(H2.astype(float),3)>.99)|H2; ao=spread(ao[...,None],H2)[...,0]
    n3=B[...,:3]; n3/=np.linalg.norm(n3,axis=2,keepdims=True)+1e-9; B=spread(B,H); k=(.18+.82*np.clip(ao,0,1)**1.15)[...,None]; c=np.clip(B[...,3:6]*k,0,1); c=np.where(c<.0031308,c*12.92,1.055*c**(1/2.4)-.055); up=lambda a:(np.clip(a,0,1)*255+.5).astype(np.uint8)
    Image.fromarray(up(c)).save(GO+f'{ID}-c.png'); q=np.zeros((R*2,R*2),np.uint8); q[:R,:R]=up(B[...,0]*.5+.5); q[:R,R:]=up(B[...,1]*.5+.5); q[R:,:R]=up(B[...,6]); q[R:,R:]=up(B[...,7]); Image.fromarray(q).save(GO+f'{ID}-d.png'); Image.fromarray(up(ao)).save(GO+f'{ID}-ao.png')
    def wt(o,it=2):
        p=coz(o); D_,J=cKDTree(HP).query(p,8); w=1/(D_+.003)**2; W=(HW[J]*w[:,:,None]).sum(1)/w.sum(1)[:,None]; e=np.empty(len(o.data.edges)*2,int); o.data.edges.foreach_get('vertices',e); e=e.reshape(-1,2); dg=np.bincount(e.ravel(),minlength=len(p)).clip(1)[:,None]; hd=W[:,N.index('head')]>.97
        for _ in range(it): A=np.zeros_like(W); np.add.at(A,e[:,0],W[e[:,1]]); np.add.at(A,e[:,1],W[e[:,0]]); Q=W*.5+A/dg*.5; W=np.where(hd[:,None],W,Q)
        return W/W.sum(1,keepdims=True)
    print('вблизи',export(lo,wt(lo),GO+f'{ID}-near.npz')); far=lo.copy(); far.data=lo.data.copy(); sc.collection.objects.link(far); dec(far,FT)
    vu=np.zeros((len(far.data.vertices),2)); vi=np.empty(len(far.data.loops),np.int32); far.data.loops.foreach_get('vertex_index',vi); uv=np.empty(len(vi)*2,np.float32); far.data.uv_layers.active.data.foreach_get('uv',uv); vu[vi]=uv.reshape(-1,2); lin=ni.uniform_filter(np.clip(B[...,3:6]*k,0,1),(9,9,1)); ix=np.clip((vu*R).astype(int),0,R-1); print('вдали',export(far,wt(far,1),GO+f'{ID}-far.npz',lin[ix[:,1],ix[:,0]])); say('готово',ID)
