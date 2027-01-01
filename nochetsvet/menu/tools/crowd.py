# «Толпа»: человек в химзащите сверху наискось, 16 поворотов, шаги. Всё одним снимком: тела отдельно, тени отдельно. crowd.py клетка spp
import bpy,bl,math,sys,time,numpy as np; from mathutils import Vector
C,SPP=int(sys.argv[1]),int(sys.argv[2]); OUT='../menu/r/'; bl.clear(); sc=bpy.context.scene; col=sc.collection; DIR=16
with bpy.data.libraries.load('out/p33.blend') as(a,b): b.objects=a.objects
O=[o for o in b.objects if o and o.type=='MESH']; V,F,MI,mats,k=[],[],[],[],0
for o in O:
    M=np.array(o.matrix_basis); n=len(o.data.vertices); v=np.empty(n*3); o.data.vertices.foreach_get('co',v); V.append(v.reshape(-1,3)@M[:3,:3].T+M[:3,3]); lm=list(o.data.materials) or [None]
    for p in o.data.polygons: F.append([i+k for i in p.vertices]); m=lm[min(p.material_index,len(lm)-1)]; mats.append(m) if m not in mats else 0; MI.append(mats.index(m))
    k+=n
blk=bl.mat('blk',color=(.006,.007,.009),rough=.25); mats=[blk if m and m.name.split('.')[0] in('vz','void','dark','can') else m for m in mats]; V=np.vstack(V); print('вершин',len(V),'граней',len(F),V.min(0),V.max(0))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def rx(v,w,a,py,pz): an=w*a; c,s=np.cos(an),np.sin(an); y,z=v[:,1]-py,v[:,2]-pz; v[:,1]=py+y*c-z*s; v[:,2]=pz+y*s+z*c     # +угол: низ уходит назад (лицо смотрит в -y), верх вперёд наоборот
def man(kind,ph):
    v=V.copy(); x0=V[:,0].copy(); z0=V[:,2].copy(); run=kind=='run'; inf=kind=='inf'; r=np.random.default_rng(7)
    # руки: опустить, согнуть локоть, махнуть
    for i,s in enumerate((1,-1)):
        px,pz=.175*s,1.43; x,z=(V[:,0]-px)*s,V[:,2]-pz; t=x*.72-z*.69; q=np.abs(x*.69+z*.72); w=ss(-.01,.14,t)*np.clip((.27-q)/.08,0,1)*(x>-.03)*ss(.60,.68,V[:,2]); a=w*math.radians(36 if not inf else 30); ca,sa=np.cos(a),np.sin(a); k_=w>0; v[k_,0]=(px+(x*ca+z*sa)*s)[k_]; v[k_,2]=(pz-x*sa+z*ca)[k_]
        el=ss(.24,.32,t)*(w>.5); sw=math.sin(ph+(0 if s>0 else math.pi)); ey,ez=np.median(v[(t>.25)&(t<.33)&(w>.5),1]),np.median(v[(t>.25)&(t<.33)&(w>.5),2])
        bend=math.radians({'idle':6,'run':78,'inf':38+20*i,'dead':20}[kind]); rx(v,el,bend*-1,ey,ez); sh={'idle':0.03*i,'run':-.95*sw+.15,'inf':-1.15-.35*sw*(1 if i else .4),'dead':0}[kind]; rx(v,w*ss(0,.1,t),sh,0,1.43)
    leg=ss(.97,.84,z0)*(np.abs(x0)<.34)
    for i,s in enumerate((1,-1)):
        sd=ss(-.012,.02,x0*s)*leg; sw=math.sin(ph+(math.pi if s>0 else 0)); cs=math.cos(ph+(math.pi if s>0 else 0)); A={'idle':.04*(1 if i else -1),'run':.80*sw,'inf':.50*sw*(1 if i else .6),'dead':0}[kind]; kn={'idle':.03,'run':.25+1.05*max(0,cs),'inf':.35+.5*max(0,cs),'dead':.1+.5*i}[kind]
        rx(v,sd*ss(.56,.44,z0),kn,.0,.50); rx(v,sd,-A+(.12 if run else 0),.0,.92)
        if kind in('idle','dead'): v[:,0]+=sd*s*(.03+.10*(kind=='dead'))*ss(.9,.1,z0)
    up=ss(.90,1.25,z0); rx(v,up,{'idle':-.02,'run':.24,'inf':.62,'dead':0}[kind]*1.,0,.95); hd=ss(1.48,1.56,z0)
    if inf: v[:,0]+=.08*up*math.sin(ph)
    v[:,2]-=v[:,2].min() if kind!='run' else v[:,2].min()-.05*abs(math.sin(ph))
    if kind=='dead': y,z=v[:,1].copy(),v[:,2].copy(); v[:,1],v[:,2]=-z+.9,y-y.min()
    return v
FR=[('idle',0),('idle',1)]+[('run',i/8*2*math.pi) for i in range(8)]+[('inf',i/8*2*math.pi) for i in range(8)]+[('dead',0)]; TH=math.radians(42); CM=4.4; GY=CM/math.cos(TH)
for j,(kd,ph) in enumerate(FR):
    me=bpy.data.meshes.new('m'); me.from_pydata(man(kd,ph).tolist(),[],F); [me.materials.append(m) for m in mats]; me.polygons.foreach_set('material_index',MI); me.polygons.foreach_set('use_smooth',[True]*len(F)); me.update()
    for i in range(DIR):
        o=bpy.data.objects.new('p',me); col.objects.link(o); o.location=((i-DIR/2+.5)*CM,-(j-len(FR)/2+.5)*GY,0); o.rotation_euler=(0,0,i/DIR*2*math.pi)
sun=bpy.data.lights.new('s','SUN'); sun.energy=4.2; sun.angle=math.radians(1.6); sun.color=(1,1,1); so=bpy.data.objects.new('s',sun); col.objects.link(so); so.rotation_euler=Vector((.80,-.62,-.62)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=.22
g=bpy.data.meshes.new('g'); R=90; g.from_pydata([(-R,-R,0),(R,-R,0),(R,R,0),(-R,R,0)],[],[(0,1,2,3)]); gm=bl.mat('snow',color=(.8,.8,.8),rough=.9); g.materials.append(gm); go=bpy.data.objects.new('g',g); col.objects.link(go)
c=bpy.data.cameras.new('c'); c.type='ORTHO'; co=bpy.data.objects.new('c',c); col.objects.link(co); co.rotation_euler=(TH,0,0); d=Vector((0,-math.sin(TH),math.cos(TH))); co.location=d*120+Vector((0,0,0)); c.clip_end=400; sc.camera=co
W,H=DIR*C,len(FR)*C; c.ortho_scale=max(DIR,len(FR))*CM; co.location+=Vector((.55,-.25,0))   # место под тень справа снизу
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SPP; sc.cycles.use_denoising=True; sc.cycles.max_bounces=3; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGBA'; sc.render.image_settings.color_depth='16'; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'
P=[o for o in sc.objects if o.name.startswith('p')]
def shot(t): sc.render.filepath=OUT+f'cr-{t}.exr'; q=time.time(); bpy.ops.render.render(write_still=True); print(t,round(time.time()-q,1),W,H,flush=True)
go.visible_camera=False; shot('man'); go.visible_camera=True
for o in P: o.visible_camera=False
shot('sh')
