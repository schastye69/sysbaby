# «Кровоток»: имя выдуто из лабораторного стекла. Один снимок на каждый свет и на каждую жидкость. tube.py жидкость(w|b) свет(0-3) W H spp | map
import bpy,bl,math,sys,time,random,numpy as np; from mathutils import Vector
LQ,LI,W,H,SPP=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]); OUT='../menu/r/'; bl.clear(); sc=bpy.context.scene; col=sc.collection; R=.158; random.seed(5)
def arc(cx,cy,rx,ry,a0,a1,n=22): return [(cx+rx*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+ry*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
# буква: (ширина, трубки, колбочки)
G={'i':(.20,[[(.1,0),(.1,1)]],[(.1,1.40,.135)]),'n':(.92,[[(.1,0),(.1,1.02)],[(.1,.60)]+arc(.46,.64,.36,.38,180,0)+[(.82,.4),(.82,0)]],[]),
 'f':(.66,[[(.62,1.48)]+arc(.56,1.20,.28,.30,80,180)+[(.28,.8),(.28,0)],[(.02,.98),(.60,.98)]],[]),'e':(.98,[[(.09,.53),(.89,.53)]+arc(.49,.51,.40,.51,3,318,34)],[]),
 'c':(.88,[arc(.49,.51,.40,.51,42,318,30)],[]),'t':(.66,[[(.26,1.38),(.26,.30)]+arc(.54,.28,.28,.28,180,270,10)+[(.62,.0)],[(.02,.98),(.58,.98)]],[]),
 '.':(.26,[],[(.13,.10,.15)]),'o':(.98,[arc(.49,.51,.40,.51,-90,270,44)],[]),'l':(.20,[[(.1,0),(.1,1.48)]],[])}
T,B,X=[],[],0; GAP=.25; spans=[]
for k,ch in enumerate('infecti.online'):
    w,ts,bs=G[ch]; spans.append((X,X+w)); T+=[[(x+X,y) for x,y in t] for t in ts]; B+=[(x+X,y,r) for x,y,r in bs]; X+=w+GAP
X-=GAP; OFF=-X/2; cap=[]
EX={'i':.10,'n':.10,'f':.38,'e':.44,'c':.36,'t':.10,'.':.13,'o':.44,'l':.10}; EN={'i':.10,'n':.10,'f':.28,'e':.45,'c':.45,'t':.26,'.':.13,'o':.45,'l':.10}
for a,b,ch,nx in zip(spans,spans[1:],'infecti.onlin','nfecti.online'): cap.append([(a[1]-EX[ch],.03),(b[0]+EN[nx],.03)])  # перемычки входят в тело букв
cap+=[[(-4.2,-.02),(-1.2,.0),(-.35,.03),(.06,.03)],[(X-.30,.03),(X+.5,.03),(X+4.5,-.02)]]; cap+=[[(x,1.02),(x,y-r)] for x,y,r in B if y>1]
PY=-.35; PLATE=[(-4.55,3.3),(.75,6.0)]; PH=1.25; Z0=1.95  # имя парит на штативах над столом
def tube(pts,r,mat,name,z=0):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=7; c.use_fill_caps=True; s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,(x,y) in zip(s.points,pts): p.co=(x+OFF,z,y+Z0,1)
    s.use_smooth=True; o=bpy.data.objects.new(name,c); col.objects.link(o); c.materials.append(mat); return o
def ball(x,y,r,mat,name,z=0): bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=r,location=(x+OFF,z,y+Z0)); o=bpy.context.object; o.name=name; o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); o.data.materials.append(mat); return o
def arms(O,k):   # руки вдоль тела: поворот в плече, плавно, вместе с рукавом
    r=np.random.default_rng(k); A=[math.radians(r.uniform(33,40)),math.radians(r.uniform(33,40))]; hd=r.uniform(-.25,.25); fw=[r.uniform(-.05,.16) for _ in A]
    for o in O:
        if not o or o.type!='MESH': continue
        M=np.array(o.matrix_basis); n=len(o.data.vertices); v=np.empty(n*3); o.data.vertices.foreach_get('co',v); v=v.reshape(-1,3)@M[:3,:3].T+M[:3,3]
        for s_,a,g in((1,A[0],fw[0]),(-1,A[1],fw[1])):
            px,pz=.175*s_,1.43; x,z=(v[:,0]-px)*s_,v[:,2]-pz; t=x*.72-z*.69; q=np.abs(x*.69+z*.72); w=np.clip((t+.01)/.15,0,1); w=w*w*(3-2*w)*np.clip((.27-q)/.08,0,1)*(x>-.03)*np.clip((v[:,2]-.62)/.05,0,1); an=w*a; ca,sa=np.cos(an),np.sin(an); nx=x*ca+z*sa; nz=-x*sa+z*ca; v[:,0]=px+nx*s_; v[:,2]=pz+nz; v[:,1]-=g*w*np.clip(t,0,1)
        h=np.clip((v[:,2]-1.50)/.06,0,1)*hd; c_,s__=np.cos(h),np.sin(h); vx,vy=v[:,0].copy(),v[:,1].copy(); v[:,0]=vx*c_-vy*s__; v[:,1]=vx*s__+vy*c_
        Mi=np.linalg.inv(M); v=v@Mi[:3,:3].T+Mi[:3,3]; o.data.vertices.foreach_set('co',v.ravel().astype('f4')); o.data.update()
def pr(n,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
if LQ=='map':  # маска трубок для течения: что внутри, то белое
    wm=bpy.data.materials.new('wm'); wm.use_nodes=True; nt=wm.node_tree; nt.nodes.clear(); e=nt.nodes.new('ShaderNodeEmission'); u=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],u.inputs[0]); glass=liq=wm
else:
    glass=pr('glass',Base_Color=(1,1,1,1),Roughness=.0,IOR=1.47,Transmission_Weight=1.); liq=pr('serum',Base_Color=(.90,.94,.96,1),Roughness=.06,Subsurface_Weight=.5,Subsurface_Scale=.10,Subsurface_Radius=(1,1,1),IOR=1.34,Transmission_Weight=.58,Coat_Weight=.0) if LQ=='w' else pr('blood',Base_Color=(.155,.0022,.004,1),Roughness=.10,Subsurface_Weight=.12,Subsurface_Scale=.05,Subsurface_Radius=(1,.10,.06),IOR=1.36)
def thin(m):   # сквозь стекло свет проходит на содержимое, иначе в трубке темно
    nt=m.node_tree; b=nt.nodes['Principled BSDF']; u=nt.nodes['Material Output']; lp=nt.nodes.new('ShaderNodeLightPath'); tr=nt.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.94,.96,.97,1); mx=nt.nodes.new('ShaderNodeMixShader'); ad=nt.nodes.new('ShaderNodeMath'); ad.operation='MAXIMUM'; nt.links.new(lp.outputs['Is Shadow Ray'],ad.inputs[0]); nt.links.new(lp.outputs['Is Diffuse Ray'],ad.inputs[1]); nt.links.new(ad.outputs[0],mx.inputs[0]); nt.links.new(b.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],u.inputs[0])
if LQ!='map': thin(glass)
def fuse(k,kb,rc,mat,name):   # трубки, колбочки и перемычки сплавляются в одно тело, без швов внутри
    O=[]
    for i,t in enumerate(T):
        O.append(tube(t,R*k,mat,'q')); O+=[ball(p[0],p[1],R*k,mat,'q') for p in(t[0],t[-1])]
        for a,b,c in zip(t,t[1:],t[2:]):
            u,v=(b[0]-a[0],b[1]-a[1]),(c[0]-b[0],c[1]-b[1])
            if abs(math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]))>.6: O.append(ball(b[0],b[1],R*k,mat,'q'))
    O+=[ball(x,y,r*kb,mat,'q') for x,y,r in B]+[tube(t,rc,mat,'q') for t in cap]
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in O]; bpy.context.view_layer.objects.active=O[0]; bpy.ops.object.convert(target='MESH'); O=list(bpy.context.selected_objects); bpy.context.view_layer.objects.active=O[0]; bpy.ops.object.join(); o=bpy.context.object; o.name=name
    m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=.0125; m.use_smooth_shade=True; c=o.modifiers.new('s','CORRECTIVE_SMOOTH') if 0 else o.modifiers.new('s','SMOOTH'); c.factor=.5; c.iterations=6; o.data.materials.clear(); o.data.materials.append(mat); return o
if LQ=='map': fuse(1,1,.042,liq,'lq')
else: thin(liq) if LQ=='w' else 0; fuse(.52,.60,.024,liq,'lq'); fuse(1,1,.046,glass,'gl')
if LQ!='map':
    bub=pr('bub',Base_Color=(1,1,1,1),Roughness=0,IOR=.76,Transmission_Weight=1.); thin(bub)
    for i in range(260):   # пузырьки у стенки струи
        t=random.choice(T); k=random.randrange(len(t)-1); a=random.random(); x=t[k][0]*(1-a)+t[k+1][0]*a; y=t[k][1]*(1-a)+t[k+1][1]*a; ball(x+random.uniform(-.045,.045),y+random.uniform(-.045,.045),random.uniform(.009,.026),bub,'bu',-R*random.uniform(.12,.40))
    steel=pr('steel',Base_Color=(.42,.43,.45,1),Metallic=1.,Roughness=.28); dk=pr('dk',Base_Color=(.018,.019,.021,1),Roughness=.5)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.045,depth=X+1.2,location=(0,.10,Z0-.22),rotation=(0,math.pi/2,0)); bpy.context.object.data.materials.append(steel); bpy.ops.object.shade_smooth()
    for x in(-X/2-.35,-1.97,X/2+.35):
        bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.055,depth=Z0-.2,location=(x,.10,(Z0-.2)/2)); bpy.context.object.data.materials.append(steel); bpy.ops.object.shade_smooth(); bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.22,depth=.06,location=(x,.10,.03)); q=bpy.context.object; q.data.materials.append(steel); bv=q.modifiers.new('b','BEVEL'); bv.width=.015; bv.segments=3
    for k,(a,b) in enumerate(spans):
        for x in ([(a+b)/2] if b-a<.5 else [a+.12,b-.12] if 'infecti.online'[k] in 'n' else [(a+b)/2]): bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=.020,depth=.20,location=(x+OFF,.06,Z0-.13)); bpy.context.object.data.materials.append(steel)
    # стол: чёрная мокрая сталь, капли
    bench=pr('bench',Base_Color=(.012,.013,.015,1),Roughness=.16,Metallic=.0,Specular_IOR_Level=.7); nt=bench.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.55; n.inputs['Detail'].default_value=7; rr=nt.nodes.new('ShaderNodeMapRange'); rr.inputs[1].default_value=.35; rr.inputs[2].default_value=.7; rr.inputs[3].default_value=.045; rr.inputs[4].default_value=.20; nt.links.new(tc.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs[0],rr.inputs[0]); nt.links.new(rr.outputs[0],nt.nodes['Principled BSDF'].inputs['Roughness'])
    bpy.ops.mesh.primitive_plane_add(size=60,location=(0,-27.4,0)); bpy.context.object.data.materials.append(bench)
    bpy.ops.mesh.primitive_plane_add(size=80,location=(0,20,-3)); bpy.context.object.data.materials.append(bench)
    water=pr('water',Base_Color=(1,1,1,1),Roughness=.0,IOR=1.33,Transmission_Weight=1.); gore=pr('gore',Base_Color=(.20,.003,.005,1),Roughness=.06,IOR=1.37)
    for i in range(230):
        x,y,r=random.uniform(-7.4,7.4),random.uniform(-7,2.2),random.uniform(.012,.06)*(1 if random.random()<.85 else 1.9); red=x<1 and random.random()<.55; bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=10,radius=r,location=(x,y,0)); o=bpy.context.object; o.scale=(1,random.uniform(.8,1.2),.42); o.data.materials.append(gore if red else water); bpy.ops.object.shade_smooth()
    pl=pr('plate',Base_Color=(.93,.98,.97,1),Roughness=.03,IOR=1.5,Transmission_Weight=1.); thin(pl)
    for x,w_ in PLATE:
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,PY,PH/2+.02),rotation=(-.05,0,0)); o=bpy.context.object; o.scale=(w_,.14,PH); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); bv=o.modifiers.new('b','BEVEL'); bv.width=.018; bv.segments=3; o.data.materials.append(pl)
        for sx in(-1,1): bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=.10,depth=.06,location=(x+sx*w_*.36,PY,.03)); bpy.context.object.data.materials.append(steel)
    tile=pr('tile',Base_Color=(.62,.66,.68,1),Roughness=.22); nt=tile.node_tree; br=nt.nodes.new('ShaderNodeTexBrick'); br.offset=0; br.inputs['Color1'].default_value=br.inputs['Color2'].default_value=(.62,.66,.68,1); br.inputs['Mortar'].default_value=(.16,.17,.18,1); br.inputs['Scale'].default_value=1; br.inputs['Brick Width'].default_value=1.2; br.inputs['Row Height'].default_value=1.2; br.inputs['Mortar Size'].default_value=.03; tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],br.inputs['Vector']); nt.links.new(br.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color']); bpy.ops.mesh.primitive_plane_add(size=70,location=(0,12.5,8),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(tile)
    # позади, вне резкости: белый человек или то, что за ним пришло
    for f,x,y,rz in [('p33',1.95,5.2,0),('p31',-3.6,7.2,-.2)] if LQ=='w' else [('m23',1.95,1.55 if LI=='x' else 4.9,0)]:
        with bpy.data.libraries.load(f'out/{f}.blend') as(a,b): b.objects=a.objects
        e=bpy.data.objects.new('e',None); col.objects.link(e); e.location=(x,y,-2.05); e.scale=(3.9 if f=='m23' else 3.7,)*3; e.rotation_euler=(0,0,rz)
        for o in b.objects:
            if o and o.type=='MESH': col.objects.link(o); o.parent=e if o.parent is None else o.parent
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); col.objects.link(co); cam.lens=50; cam.sensor_width=36; asp=W/H; D=(X+1.15)/36*50; co.location=(0,-D,2.6); tg=Vector((0,0,1.50)); co.rotation_euler=(tg-co.location).to_track_quat('-Z','Y').to_euler(); cam.shift_y=-.005; sc.camera=co
if LI=='x': co.location=(1.15,-6.4,2.75); tg=Vector((1.9,1.0,3.55)); co.rotation_euler=(tg-co.location).to_track_quat('-Z','Y').to_euler(); co.rotation_euler.y+=.05
if LQ!='map': cam.dof.use_dof=True; cam.dof.focus_distance=(tg-co.location).length; cam.dof.aperture_fstop=.42 if LI!='x' else .9
def area(loc,at,sx,sy,e,c=(1,1,1),sp=110):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=c; o=bpy.data.objects.new('a',l); col.objects.link(o); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; l.spread=math.radians(sp); return o
if LQ!='map':
    # четыре света, каждый снимается отдельно: палец потом ведёт их живьём
    if LI=='x': area((.2,-3.4,1.5),(1.95,1.2,3.9),.8,.8,95,(.93,.97,1)); area((5.4,2.6,5.6),(1.95,1.4,3.8),.5,2.5,260); area((-2.2,2.4,5.2),(1.95,1.4,3.8),.5,2.5,160)
    if LI=='0': area((-9.5,1.9,4.2),(-2.5,-1.2,1.6),1.0,5.0,1100)
    if LI=='1': area((0,2.3,6.9),(0,-.3,1.6),12,.6,900)
    if LI=='2': area((9.5,1.9,4.2),(2.5,-1.2,1.6),1.0,5.0,1100)
    if LI=='3': area((0,-5.0,8.5),(0,.2,1.8),12,1.0,750); area((1.9,7.8,7.5),(1.9,5.2,1.0),4,1.0,500)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SPP if LQ!='map' else 4; sc.cycles.use_denoising=LQ!='map'; sc.cycles.max_bounces=12; sc.cycles.transmission_bounces=10; sc.cycles.glossy_bounces=4; sc.cycles.diffuse_bounces=2; sc.cycles.transparent_max_bounces=8; sc.cycles.sample_clamp_indirect=6; sc.cycles.caustics_refractive=False; sc.cycles.caustics_reflective=False; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGB'; sc.view_settings.view_transform='Standard'
sc.render.filepath=OUT+f'tb-{LQ}{LI}.exr'; q=time.time(); bpy.ops.render.render(write_still=True); from bpy_extras.object_utils import world_to_camera_view as wc
on=spans[8][0]-GAP/2,spans[9][1]+GAP/2; print(LQ,LI,round(time.time()-q,1),'имя',[round(wc(sc,co,Vector((x+OFF,0,y+Z0)))[i],4) for x,y in((0,0),(X,1.5)) for i in(0,1)],'пластины',[round(wc(sc,co,Vector((x+k*w_/2,PY-.05,z)))[i],4) for x,w_ in PLATE for k,z in((-1,.02),(1,PH)) for i in(0,1)],'on',[round(wc(sc,co,Vector((x+OFF,0,Z0)))[0],4) for x in on],flush=True)
