import bpy, numpy as np, mh, os, math
from mathutils import Vector, Matrix
TX=mh.A+'textures/'
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; return sc
Z=lambda v: np.stack([v[:,0],-v[:,2],v[:,1]],1)   # Y вверх -> Z вверх
Y=lambda v: np.stack([v[:,0],v[:,2],-v[:,1]],1)
def mesh(name,v,sizes,fv,uv=None,fu=None,mat=None,smooth=True):
    me=bpy.data.meshes.new(name); n=len(sizes); st=np.concatenate([[0],np.cumsum(sizes)[:-1]]).astype(np.int32); me.vertices.add(len(v)); me.vertices.foreach_set('co',Z(v).astype(np.float32).ravel()); me.loops.add(len(fv)); me.loops.foreach_set('vertex_index',fv.astype(np.int32)); me.polygons.add(n); me.polygons.foreach_set('loop_start',st)
    if uv is not None: l=me.uv_layers.new(name='uv'); l.data.foreach_set('uv',uv[fu].astype(np.float32).ravel())
    me.update(calc_edges=True); me.validate(); 
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o
def mat(name,diff=None,nrm=None,rough=.8,metal=0,color=None,alpha=False,ns=1,mul=None,scale=None,spec=.5,sheen=0,coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal; p.inputs['Specular IOR Level'].default_value=spec; p.inputs['Sheen Weight'].default_value=sheen; p.inputs['Coat Weight'].default_value=coat
    vec=None
    if scale: tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3; L.new(tc.outputs['UV'],mp.inputs['Vector']); vec=mp.outputs['Vector']
    def im(f,data=False):
        t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f if f[0]=='/' else TX+f,check_existing=True); 
        if data: t.image.colorspace_settings.name='Non-Color'
        if vec: L.new(vec,t.inputs['Vector'])
        return t
    if diff:
        t=im(diff); c=t.outputs['Color']
        if mul: x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; L.new(c,x.inputs[6]); x.inputs[7].default_value=(*mul,1); c=x.outputs[2]
        L.new(c,p.inputs['Base Color']); 
        if alpha: L.new(t.outputs['Alpha'],p.inputs['Alpha'])
    elif color: p.inputs['Base Color'].default_value=(*color,1)
    if nrm: t=im(nrm,True); nm=N.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=ns; L.new(t.outputs['Color'],nm.inputs['Color']); L.new(nm.outputs['Normal'],p.inputs['Normal'])
    return m
def person(v,parts=(),skin='skin_middleage_caucasian_male.jpg',hide=True):
    gone=np.zeros(19158,bool); O=[]
    for n in parts:
        m,pv,a,_=mh.proxy(n,v); k=m['material']; M=mat(k['name'],k.get('diffuse'),k.get('normal'),k['roughness'],alpha=k['alpha']!='opaque')
        o=mesh(n,pv,a['faceSizes'],a['faceVerts'],a['uvs'].reshape(-1,2),a['faceUVs'],M); o['W']=0; O.append(o); gone[a['deleteVerts']]=True
    fv=mh.B['faceVerts'].reshape(-1,4); fu=mh.B['faceUVs'].reshape(-1,4); keep=~gone[fv].all(1) if hide else np.ones(len(fv),bool)
    b=mesh('body',v,np.full(keep.sum(),4),fv[keep].ravel(),mh.B['uvs'].reshape(-1,2),fu[keep].ravel(),mat('skin',skin,rough=.5)); return b,O
def light(kind='studio'):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.55,.6,1); w.node_tree.nodes['Background'].inputs[1].default_value=.35
    for p,e,s in [((2,-3,3.2),160,1.2),((-3,-1,2.5),60,2),((.5,3,3),90,1.5)]:
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=s; o=bpy.data.objects.new('l',l); o.location=p; o.rotation_euler=(Vector((0,0,1))-Vector(p)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
def shot(f,w=400,h=700,at=(0,0,.95),frm=(.9,-4.2,1.5),lens=70,spp=24):
    sc=bpy.context.scene; c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); o.location=frm; o.rotation_euler=(Vector(at)-Vector(frm)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); sc.camera=o
    sc.render.resolution_x=w; sc.render.resolution_y=h; sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.render.filepath=f; sc.view_settings.view_transform='AgX'; bpy.ops.render.render(write_still=True)
def extra(n,v,m): _,p,a,_=mh.proxy(n,v); return mesh(n.split('_')[0],p,a['faceSizes'],a['faceVerts'],a['uvs'].reshape(-1,2) if 'uvs' in a else None,a.get('faceUVs'),m)
