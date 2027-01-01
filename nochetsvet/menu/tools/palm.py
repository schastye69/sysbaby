# ладонь чудовища, прижатая к стеклу с той стороны: снято ровно, вплотную, с отметкой мест касания
from beast import *
N=int(sys.argv[1]); spp=int(sys.argv[2]); sc=bl.clear(); w=mh.macro('male',.35,.28,.2); w.update({'armslegs/l-hand-fingers-length-incr':1.9,'armslegs/r-hand-fingers-length-incr':1.9,'armslegs/l-hand-fingers-diameter-decr':.5}) ; d=mh.body({k:x for k,x in w.items()}); d=mh.curl(d,float(sys.argv[3]) if len(sys.argv)>3 else -6); v=mh.fit(d)
J=lambda n: mh.joint(v,n); wr=J('wrist.L____head'); i1=J('finger2-1.L____head'); p1=J('finger5-1.L____head'); m1=J('finger3-1.L____head'); el=J('lowerarm01.L____head')
up=m1-wr; up/=np.linalg.norm(up); sd=i1-p1; sd-=up*(sd@up); sd/=np.linalg.norm(sd); nr=np.cross(sd,up); c=(m1+wr)/2
q=(v-c); L=np.stack([q@sd,q@up,q@nr],1)   # x вбок, y вверх, z наружу
skin=flesh(tint=(.66,.62,.60),sat=.35,vein=1.,rough=.42,sss=.08); b,_=bl.person(v,[]); sub(b); rest(b); P=co(b); q=P-c; L=np.stack([q@sd,q@up,q@nr],1); R=np.linalg.norm(L*[1,1,1],axis=1)
tips=L[(L[:,1]>.06)&(np.abs(L[:,0])<.09)&(R<.2)]; pal=-1 if np.median(tips[:,2])*0<1 and abs(tips[:,2].min())>abs(tips[:,2].max()) else 1; print('диапазон по нормали',tips[:,2].min(),tips[:,2].max())
pal=int(sys.argv[4]) if len(sys.argv)>4 else pal
# правая система: x вправо, y вверх экрана, глубина от зрителя; ладонь к зрителю
X=L[:,0]*pal; Y=L[:,1]; D=-L[:,2]*pal; near=(R<.235)&(Y>-.16); 
# каждый палец ложится на стекло: вдоль руки плавно убираем изгиб
from scipy.spatial import cKDTree
idx=np.where(near)[0]; T=cKDTree(np.stack([X,Y],1)[idx]); fing=np.clip((Y-.035)/.03,0,1); th=np.clip((-.03-X)/.02,0,1)*np.clip((Y+.06)/.03,0,1); fing=np.maximum(fing,th); lo=np.zeros(len(D))
for i in idx:
    m1_=T.query_ball_point((X[i],Y[i]),.010); m2_=T.query_ball_point((X[i],Y[i]),.034); lo[i]=fing[i]*np.percentile(D[idx[m1_]],4)+(1-fing[i])*(np.percentile(D[idx[m2_]],1)*.8+.2*np.percentile(D[idx[m2_]],8))
m=idx; 
for _ in range(3): lo[idx]=np.array([lo[idx[q]].mean() for q in T.query_ball_point(np.stack([X,Y],1)[idx],.007)])
arm=np.clip((-.075-Y)/.05,0,1); D=D-lo+arm*.03*np.clip(-Y/.1,0,2); D[~near]=D[~near]+.02; 
ix=np.clip((X+.068)/.01,0,1); Y=Y+np.clip(Y-.03,0,None)*.42*ix; tb=near*np.clip(-.056-X,0,None); X=X-tb*.45; Y=Y+tb*.4
y0=.0045; cont=np.clip(1-(D-y0)/.0022,0,1); D2=np.where(D<y0,y0-(y0-D)*.02,D)
spread=1+np.clip(y0-D,0,.01)*6; setco(b,np.stack([X*spread,Y,-D2],1)) if False else setco(b,np.stack([X*spread,Y,-D2],1)); attr(b,'press',cont)
me=b.data; import bmesh; bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[x for i,x in enumerate(bm.verts) if R[i]>.27 or Y[i]<-.2],context='VERTS'); bm.to_mesh(me); bm.free()
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=.46; o=bpy.data.objects.new('c',cam); o.location=(-.005,-1,.085); o.rotation_euler=(pi/2,0,0); sc.collection.objects.link(o); sc.camera=o
W=bpy.data.worlds.new('w'); sc.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[1].default_value=.25
for p,e,s,cc in [((-.25,-.7,.55),5,.35,(1,1,1)),((.5,-.4,.1),2,.3,(1,1,1)),((0,.5,.5),9,.5,(1,1,1))]:
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=s; l.color=cc; k=bpy.data.objects.new('l',l); k.location=p; k.rotation_euler=(Vector((0,0,0))-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(k)
sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=N; sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'; sc.render.filepath='../menu/r/palm-c.png'; bpy.ops.render.render(write_still=True)
m=bpy.data.materials.new('pr'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='press'; e=nt.nodes.new('ShaderNodeEmission'); u=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(a.outputs['Fac'],e.inputs[0]); nt.links.new(e.outputs[0],u.inputs[0]); me.materials.clear(); me.materials.append(m); sc.cycles.samples=8; sc.view_settings.view_transform='Raw'; sc.render.filepath='../menu/r/palm-p.png'; bpy.ops.render.render(write_still=True)
