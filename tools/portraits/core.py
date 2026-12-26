import bpy, numpy as np, math, os
MH='/tmp/ext/makehuman/makehuman/data/'; T=MH+'targets/'
V0=[];F={};g=None
for l in open(MH+'3dobjs/base.obj'):
    if l.startswith('v '):V0.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '):g=l.split()[1]
    elif l.startswith('f '):F.setdefault(g,[]).append([int(x.split('/')[0])-1 for x in l.split()[1:]])
V0=np.array(V0); _tc={}
def target(n):
    if n not in _tc:
        d=np.zeros_like(V0)
        for l in open(T+n+'.target'):
            p=l.split()
            if len(p)==4 and p[0][0]!='#': d[int(p[0])]=[float(x) for x in p[1:]]
        _tc[n]=d
    return _tc[n]
def both(n,w): return [(n.replace('*','l'),w),(n.replace('*','r'),w)]
def shape(race=(1,0,0),old=0.0,muscle=.6,fat=.2,extra=()):
    V=V0.copy()
    for r,w in zip(('caucasian','asian','african'),race):
        if w: V+=w*((1-old)*target(f'macrodetails/{r}-male-young')+old*target(f'macrodetails/{r}-male-old'))
    for a,wa in (('young',1-old),('old',old)):
        if not wa: continue
        for m,wm in (('averagemuscle',1-muscle),('maxmuscle',muscle)):
            for f,wf in (('averageweight',1-fat),('maxweight',fat)):
                if wm*wf: V+=wa*wm*wf*target(f'macrodetails/universal-male-{a}-{m}-{f}')
    for n,w in extra:
        for k in ([n.replace('*','l'),n.replace('*','r')] if '*' in n else [n]): V+=w*target(k)
    return V
def center(V,g): return V[sorted({i for f in F[g] for i in f})].mean(0)
# MH (x sağ, y yukarı, z öne) -> Blender (x, -z, y)
def B(p): p=np.asarray(p,float); return np.stack([p[...,0],-p[...,2],p[...,1]],-1)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(name,verts,faces,mat=None,smooth=True,sub=0,attrs=None):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in verts],[],[tuple(f) for f in faces]); m.update()
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    for k,a in (attrs or {}).items():
        a=np.asarray(a,float)
        if a.ndim==1: at=m.attributes.new(k,'FLOAT','POINT'); at.data.foreach_set('value',a.astype('f'))
        else: at=m.attributes.new(k,'FLOAT_VECTOR','POINT'); at.data.foreach_set('vector',a.astype('f').ravel())
    o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o)
    if mat: m.materials.append(mat)
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    return o
def sub_mesh(V,faces):
    ids=sorted({i for f in faces for i in f}); mp={i:k for k,i in enumerate(ids)}
    return np.array(ids),[[mp[i] for i in f] for f in faces]
def srgb(h):
    if len(h)==4: h='#'+''.join(x*2 for x in h[1:])
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return tuple([x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1])
class N:
    """kısa düğüm yazımı"""
    def __init__(s,name):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.p=next(n for n in s.t.nodes if n.type=='BSDF_PRINCIPLED')
    def n(s,ty,**k):
        x=s.t.nodes.new('ShaderNode'+ty)
        for a,b in k.items():
            if a=='i':
                for q,v in b.items(): s.set(x,q,v)
            else: setattr(x,a,b)
        return x
    def set(s,x,q,v):
        i=x.inputs[q]
        if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,i)
        else: i.default_value=v
    def P(s,**k):
        for q,v in k.items(): s.set(s.p,q.replace('_',' '),v)
    def math(s,op,a,b=0.0,c=False): x=s.n('Math',operation=op,use_clamp=c); s.set(x,0,a); s.set(x,1,b); return x.outputs[0]
    def mix(s,f,a,b,bt='MIX'): x=s.n('MixRGB',blend_type=bt); s.set(x,0,f); s.set(x,1,a); s.set(x,2,b); return x.outputs[0]
    def noise(s,sc,det=4,ro=.5,vec=None):
        x=s.n('TexNoise'); s.set(x,'Scale',sc); s.set(x,'Detail',det); s.set(x,'Roughness',ro); s.set(x,'Vector',vec or s.pos()); return x.outputs[0]
    def pos(s): return s.n('TexCoord').outputs['Object']
    def attr(s,k): return s.n('Attribute',attribute_name=k).outputs['Fac']
    def ramp(s,f,a,b,c0=0.,c1=1.):
        x=s.n('MapRange'); s.set(x,0,f); s.set(x,1,a); s.set(x,2,b); s.set(x,3,c0); s.set(x,4,c1); return x.outputs[0]
    def bump(s,h,st,d=.02): x=s.n('Bump'); s.set(x,'Height',h); s.set(x,'Strength',st); s.set(x,'Distance',d); s.set(s.p,'Normal',x.outputs[0])
def light(loc,to,size,power,col):
    d=bpy.data.lights.new('L','AREA'); d.size=size; d.energy=power; d.color=col; o=bpy.data.objects.new('L',d); bpy.context.scene.collection.objects.link(o)
    from mathutils import Vector
    o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def camera(loc,to,lens,res):
    from mathutils import Vector
    c=bpy.data.cameras.new('C'); c.lens=lens; o=bpy.data.objects.new('C',c); bpy.context.scene.collection.objects.link(o)
    o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); s=bpy.context.scene; s.camera=o; s.render.resolution_x=s.render.resolution_y=res
def render(path,spp=64):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.device='CPU'; s.cycles.max_bounces=6
    try: s.cycles.denoiser='OPENIMAGEDENOISE'
    except Exception as e: print(e)
    s.view_settings.view_transform='AgX'; s.render.filepath=path; s.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)
