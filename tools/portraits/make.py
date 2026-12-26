import sys; sys.path.insert(0,'/tmp/por'); from core import *
from mathutils import Vector
rng=np.random.default_rng(5)
REF=shape((1,0,0),.25,.7,.1); X=np.abs(REF[:,0]);Y=REF[:,1];Z=REF[:,2]
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def band(x,a,b,s): return ss(a-s,a+s,x)*(1-ss(b-s,b+s,x))
ear=(X>.70)&(Y>7.65)&(Y<8.32)&(Z>.05)&(Z<.8)
lip=ss(1,.75,np.sqrt((X/.29)**2+((Y-7.465)/.105)**2))*(Z>1.3)
browy=8.225+.060*np.sin(np.clip((X-.06)/.44,0,1)*2.5)-.045*np.clip((X-.36)/.2,0,1)
brow=band(X,.10,.50,.03)*ss(.052,.012,np.abs(Y-browy))*(Z>.9)
must=ss(.42,.30,X)*band(Y+.25*X,7.555,7.66,.02)*(Z>1.2)
cheek=np.interp(X,[0,.27,.36,.50,.62,.70,.85],[7.33,7.36,7.50,7.62,7.85,8.15,8.2])
beard=ss(.03,-.03,Y-cheek)*ss(6.72,6.90,Y)*(Z>.25-.0)*(~ear)*(1-lip)
beard*=np.where((Y<7.02)&(Z<.75),ss(.45,.75,Z),1)
hl=np.interp(Z,[-.8,.0,.25,.6,.85,1.05,1.3,1.6],[7.35,7.45,8.2,8.22,8.45,8.74,8.86,8.9])
scalp=ss(-.03,.05,Y-hl)*(~ear)
red=ss(.30,.0,np.hypot(X-.42,(Y-7.72)*.9))*(Z>.9)*.8+ss(.16,.0,np.hypot(X,Y-7.74))*(Z>1.3)*.8+ear*.5
dark=ss(.20,.05,np.hypot((X-.29)*.8,(Y-8.10)*1.3))*(Z>.8)
fore=band(Y,8.38,8.72,.05)*ss(.55,.35,X)*(Z>1)
crow=ss(.16,.03,np.hypot(X-.56,Y-8.10))*(Z>.7)
def normals(V,faces):
    n=np.zeros_like(V)
    for f in faces:
        a=np.cross(V[f[1]]-V[f[0]],V[f[-1]]-V[f[0]]); 
        for i in f: n[i]+=a
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
# ---------- kıllar ----------
def hairmat(col,rough=.35):
    m=bpy.data.materials.new('kil'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); h=t.nodes.new('ShaderNodeBsdfHairPrincipled'); o=t.nodes.new('ShaderNodeOutputMaterial')
    h.parametrization='COLOR'; h.inputs['Color'].default_value=tuple([x**1.25*.62 for x in srgb(col)[:3]]+[1]); h.inputs['Roughness'].default_value=rough; h.inputs['Random Roughness'].default_value=.3
    try: h.inputs['Random Color'].default_value=.3
    except Exception: pass
    t.links.new(h.outputs[0],o.inputs[0]); return m
def strands(P,D,L,mat,k=7,grav=(0,-1,0),g=.25,curl=.0,rad=.0055,clump=0.,noise=.12):
    """P kök, D yön (MH uzayı), L boy"""
    n=len(P); 
    if n==0: return
    pts=np.zeros((n,k,3)); d=D/np.linalg.norm(D,axis=1,keepdims=True); p=P.copy(); pts[:,0]=p; gv=np.array(grav,float); ph=rng.random((n,1))*6.28; r1=rng.normal(size=(n,3))*noise
    side=np.cross(d,gv)+1e-6; side/=np.linalg.norm(side,axis=1,keepdims=True)
    for j in range(1,k):
        d=d+gv*g+r1/k*2+side*np.sin(ph+j*1.7)*curl; d/=np.linalg.norm(d,axis=1,keepdims=True); p=p+d*(L[:,None]/(k-1)); pts[:,j]=p
    if clump:
        c=rng.choice(n,max(1,n//45),replace=False); from scipy.spatial import cKDTree
        q=c[cKDTree(P[c]).query(P)[1]]; w=np.linspace(0,1,k)[None,:,None]**1.4*clump; pts=pts*(1-w)+(pts[q]+ (P-P[q])[:,None]*.25)*w
    h=bpy.data.hair_curves.new('k'); h.add_curves([k]*n); h.attributes['position'].data.foreach_set('vector',B(pts).astype('f').ravel())
    ra=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT'); w=np.tile(np.linspace(1,.25,k),n)*rad; ra.data.foreach_set('value',w.astype('f'))
    h.materials.append(mat); o=bpy.data.objects.new('k',h); bpy.context.scene.collection.objects.link(o); return o
def sample(V,tris,w,n):
    """ağırlıklı yüzey örnekleme -> nokta, normal, barisentrik"""
    a,b,c=V[tris[:,0]],V[tris[:,1]],V[tris[:,2]]; cr=np.cross(b-a,c-a); A=np.linalg.norm(cr,axis=1); W=w[tris].mean(1)*A
    if W.sum()<=0: return np.zeros((0,3)),np.zeros((0,3)),None,None
    t=rng.choice(len(tris),n,p=W/W.sum()); u,v=rng.random((2,n)); s=u+v>1; u[s],v[s]=1-u[s],1-v[s]; bc=np.stack([1-u-v,u,v],1)
    P=(V[tris[t]]*bc[:,:,None]).sum(1); wt=(w[tris[t]]*bc).sum(1); ok=rng.random(n)<np.clip(wt*1.4,0,1); return P[ok],(cr[t]/A[t][:,None])[ok],tris[t][ok],bc[ok]
def tri(faces): return np.array([[f[0],f[i],f[i+1]] for f in faces for i in range(1,len(f)-1)])
# ---------- malzemeler ----------
def cloth(col,col2=None,bump=.35,rough=.85,trim=False,scale=1,sheen=.3):
    m=N('kumas'); c=srgb(col); base=m.mix(m.ramp(m.noise(2.2*scale,5),.35,.7),c,srgb(col2) if col2 else tuple([x*.55 for x in c[:3]]+[1]))
    if trim: g=m.attr('trim'); base=m.mix(g,base,srgb('#c79a3c')); m.P(Metallic=m.math('MULTIPLY',g,.8),Roughness=m.ramp(g,0,1,rough,.38))
    else: m.P(Roughness=rough)
    m.P(Base_Color=base,Sheen_Weight=sheen); m.bump(m.math('ADD',m.math('MULTIPLY',m.noise(1.6*scale,3,.55),1.0),m.math('MULTIPLY',m.noise(38,2),.12)),bump,.16); return m.m
def brocade(col,gold='#c79a3c'):
    m=N('desen'); se=m.n('SeparateXYZ'); m.set(se,0,m.pos()); sx=m.math('SINE',m.math('MULTIPLY',se.outputs[0],7.)); sz=m.math('SINE',m.math('MULTIPLY',se.outputs[2],5.2)); q=m.math('ADD',sx,sz); f=m.math('MAXIMUM',m.ramp(m.math('ABSOLUTE',q),.16,.09),m.ramp(m.math('ABSOLUTE',m.math('SUBTRACT',m.math('ABSOLUTE',q),1.45)),.13,.07)); g=m.math('MAXIMUM',m.math('MULTIPLY',f,.75),m.attr('trim'))
    m.P(Base_Color=m.mix(g,m.mix(m.noise(2,4),srgb(col),tuple([x*.5 for x in srgb(col)[:3]]+[1])),srgb(gold)),Metallic=m.math('MULTIPLY',g,.75),Roughness=m.ramp(g,0,1,.8,.36),Sheen_Weight=.4); m.bump(m.math('ADD',m.noise(1.5,3),m.math('MULTIPLY',g,.12)),.35,.15); return m.m
def metal(col='#b9bec4',rough=.28,worn=.5):
    m=N('metal'); n=m.noise(3.5,8,.62); m.P(Metallic=1.,Base_Color=m.mix(m.ramp(n,.45,.75,0,worn),srgb(col),tuple([x*.28 for x in srgb(col)[:3]]+[1])),Roughness=m.ramp(m.noise(6,6,.6),.3,.75,rough,rough+.28)); m.bump(m.noise(5,6,.6),.12,.05); return m.m
def pattern(col,kind='mail',scale=1):
    m=N(kind); sep=m.n('SeparateXYZ'); m.set(sep,0,m.pos()); x,y,z=sep.outputs
    if kind=='mail':
        w=m.math('SINE',m.math('MULTIPLY',z,62*scale)); at=m.math('ARCTAN2',x,m.math('MULTIPLY',y,-1)); w2=m.math('SINE',m.math('ADD',m.math('MULTIPLY',at,62*scale),m.math('MULTIPLY',z,31*scale))); h=m.math('MULTIPLY',w,w2); m.P(Metallic=.95,Roughness=.38,Base_Color=m.mix(m.ramp(h,-.6,.5),tuple([q*.12 for q in srgb(col)[:3]]+[1]),srgb(col))); m.bump(h,.9,.03)
    else:
        br=m.n('TexBrick'); at=m.math('ARCTAN2',x,m.math('MULTIPLY',y,-1)); cm=m.n('CombineXYZ'); m.set(cm,0,m.math('MULTIPLY',at,2.4)); m.set(cm,1,z); m.set(br,'Vector',cm.outputs[0]); m.set(br,'Scale',3.2*scale); m.set(br,'Mortar Size',.035); m.set(br,'Mortar Smooth',.6); m.set(br,'Brick Width',.28); m.set(br,'Row Height',.55); f=br.outputs['Fac']
        m.P(Metallic=.85,Roughness=.36,Base_Color=m.mix(f,m.mix(m.noise(4,5),srgb(col),tuple([q*.45 for q in srgb(col)[:3]]+[1])),(.02,.015,.01,1))); m.bump(m.math('SUBTRACT',1.,f),.8,.06)
    return m.m
def camo(cs):
    m=N('kamuflaj'); a=m.ramp(m.noise(3.2,3,.5),.50,.53); b=m.ramp(m.n('TexNoise').outputs[0] if 0 else m.noise(5.1,3,.5),.56,.59); m.P(Base_Color=m.mix(b,m.mix(a,srgb(cs[0]),srgb(cs[1])),srgb(cs[2])),Roughness=.9,Sheen_Weight=.2); m.bump(m.noise(1.8,4),.4,.16); return m.m
def leather(col): m=N('deri'); m.P(Base_Color=m.mix(m.noise(4,6),srgb(col),tuple([q*.4 for q in srgb(col)[:3]]+[1])),Roughness=.5); m.bump(m.noise(30,4),.25,.02); return m.m
GOLD=lambda: metal('#d8a53a',.24,.45)
# ---------- parçalar ----------
class P:  # portre bağlamı
    pass
def hat_frame(p):  # başın elipsi (şekle göre)
    h=p.V[sorted({i for f in F['body'] for i in f})]; h=h[(h[:,1]>p.ey+.35)&(np.abs(h[:,0])<1.2)]
    p.top=h[:,1].max(); p.rx=np.abs(h[:,0]).max()+.035; p.z0,p.z1=h[:,2].min(),h[:,2].max(); p.cz=(p.z0+p.z1)/2; p.rz=(p.z1-p.z0)/2+.04
def lathe(p,prof,mat,seg=72,disp=None,tilt=0.,dy=0.,sq=1.,sub=1,dz=0.,arc=None,smooth=True):
    """prof: (yarıçap çarpanı, y, dz) — y baş tepesine göre"""
    vs=[];fs=[];n=len(prof)
    a=np.linspace(0,2*np.pi,seg,endpoint=False) if not arc else np.linspace(arc[0],arc[1],seg)
    for j,q in enumerate(prof):
        r,y=q[0],q[1]; oz=q[2] if len(q)>2 else 0
        rr=np.full(seg,r,float); yy=np.full(seg,y,float)
        if disp is not None: e,f=disp(a,j/(n-1)); rr=rr+e; yy=yy+f
        x=np.sin(a)*rr*p.rx; z=np.cos(a)*rr*p.rz*sq; Yh=yy; c,s=math.cos(tilt),math.sin(tilt)
        vs.append(np.stack([x,p.top+dy+Yh*c-z*s,p.cz+dz+oz+z*c+Yh*s],1))
    m=seg if not arc else seg-1
    for j in range(n-1):
        for i in range(m): i2=(i+1)%seg; fs.append([j*seg+i,j*seg+i2,(j+1)*seg+i2,(j+1)*seg+i])
    return mesh('sapka',B(np.concatenate(vs)),fs,mat,sub=sub,smooth=smooth),np.concatenate(vs),fs
def dome(r0,h,y0=0,n=9,e=1.): return [(r0*math.cos(t)**e+.0001,y0+h*math.sin(t)) for t in np.linspace(0,math.pi/2,n)]
def ball(c,r,mat,sc=(1,1,1),seg=20):
    vs=[];fs=[]
    for j in range(seg//2+1):
        for i in range(seg): t=math.pi*j/(seg//2);a=2*math.pi*i/seg; vs.append([c[0]+r*sc[0]*math.sin(t)*math.sin(a),c[1]+r*sc[1]*math.cos(t),c[2]+r*sc[2]*math.sin(t)*math.cos(a)])
    for j in range(seg//2):
        for i in range(seg): fs.append([j*seg+i,(j+1)*seg+i,(j+1)*seg+(i+1)%seg,j*seg+(i+1)%seg])
    return mesh('top',B(np.array(vs)),fs,mat)
def tube(path,r,mat,seg=12,flat=1.):
    path=np.array(path,float); vs=[];fs=[]; r=np.broadcast_to(r,(len(path),)); up=np.array([0,0,1.])
    for k,q in enumerate(path):
        d=path[min(k+1,len(path)-1)]-path[max(k-1,0)]; d/=np.linalg.norm(d); s=np.cross(d,up); s/=np.linalg.norm(s)+1e-9; t=np.cross(s,d)
        for i in range(seg): a=2*math.pi*i/seg; vs.append(q+s*math.cos(a)*r[k]+t*math.sin(a)*r[k]*flat)
    for k in range(len(path)-1):
        for i in range(seg): fs.append([k*seg+i,k*seg+(i+1)%seg,(k+1)*seg+(i+1)%seg,(k+1)*seg+i])
    return mesh('boru',B(np.array(vs)),fs,mat)
def fur(vs,fs,col,n=9000,L=.16,mask=None,g=.15,down=0.,rad=.008):
    vs=np.asarray(vs); t=tri(fs); w=np.ones(len(vs)) if mask is None else mask; Pp,Nn,_,_=sample(vs,t,w,n); Nn=Nn+np.array([0,-down,0]); strands(Pp,Nn,L*rng.uniform(.6,1.2,len(Pp)),hairmat(col,.5),k=5,g=g,noise=.5,rad=rad)
def garment(p,off,mat,neck=6.78,trimw=0.,open_=0.,ymin=3.3,name='giysi',puff=0.,sm=6,thick=.05,sub=1):
    """bedenden giysi kabuğu; neck: boyun çizgisi (ref y)"""
    bf=[f for f in F['body'] if min(REF[i][1] for i in f)>ymin and max(REF[i][1] for i in f)<neck+.12 and not (open_ and max(REF[i][2] for i in f)>.05 and min(abs(REF[i][0]) for i in f)<open_*(1.+.45*(6.2-REF[f[0]][1])))]
    ids,ff=sub_mesh(p.V,bf); V=p.V[ids].copy(); n=normals(V,ff)
    nb=[set() for _ in ids]
    for f in ff:
        for a,b in zip(f,f[1:]+f[:1]): nb[a].add(b); nb[b].add(a)
    V=V+n*off
    for _ in range(sm): V=np.array([.5*V[i]+.5*V[list(nb[i])].mean(0) for i in range(len(V))])
    if puff: V[:,1]+=puff*np.clip((np.abs(V[:,0])-1)/1,0,1)
    r=REF[ids]; tr=np.zeros(len(ids))
    if trimw: tr=ss(trimw*1.15,trimw*.85,np.abs(V[:,0]))*(r[:,2]>.3)*ss(.03,-.03,r[:,1]-7.2)
    o=mesh(name,B(V),ff,mat,sub=sub,attrs={'trim':tr}); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=thick; s.offset=1; return o,V,ff,r
def neckring(p,y0,y1,r0,r1,mat,seg=64,gap=0.,lean=.0,wav=0.,thick=.05,n=6,sub=1,front=0.):
    """boyun çevresinde yaka: y (ref göreli p.dy ile)"""
    a=np.linspace(gap,2*np.pi-gap,seg); vs=[];fs=[]; c=p.nc
    for j in range(n):
        t=j/(n-1); r=r0+(r1-r0)*t; y=y0+(y1-y0)*t; vs.append(np.stack([np.sin(a)*r*1.02,np.full(seg,y+p.dy)+wav*np.sin(a*9)*t-lean*np.cos(a)*(.35)-front*t*np.maximum(0,np.cos(a))**4,c[2]+.12+np.cos(a)*r*1.05],1))
    for j in range(n-1):
        for i in range(seg-1): fs.append([j*seg+i,j*seg+i+1,(j+1)*seg+i+1,(j+1)*seg+i])
    o=mesh('yaka',B(np.concatenate(vs)),fs,mat,sub=sub); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=thick; s.offset=0; return np.concatenate(vs),fs
def pauldron(p,mat,rim=None,r=1.0,x=1.95,y=5.55,z=.1,lay=3):
    for sgn in (-1,1):
        for k in range(lay):
            c=np.array([sgn*(x+k*.22),y+p.dy-k*.26,z]); R=r*(1-.06*k); vs=[];fs=[]; A=28;Bn=9
            for j in range(Bn):
                for i in range(A+1):
                    t=j/(Bn-1)*1.15; a=math.pi*2*i/A; d=np.array([math.sin(t)*math.cos(a)*.95,math.cos(t),math.sin(t)*math.sin(a)*1.12]); q=np.array([d[0]*math.cos(.55)+d[1]*math.sin(.55),-d[0]*math.sin(.55)+d[1]*math.cos(.55),d[2]]); q[0]*=sgn; vs.append(c+q*R*np.array([.9,.78,1]))
            for j in range(Bn-1):
                for i in range(A): f=[j*(A+1)+i,j*(A+1)+i+1,(j+1)*(A+1)+i+1,(j+1)*(A+1)+i]; fs.append(f if sgn>0 else f[::-1])
            o=mesh('omuz',B(np.array(vs)),fs,mat,sub=1); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.06
            if rim: tube(np.array(vs[-(A+1):]),.045,rim,8)
def epaulet(p,mat,mat2=None,r=.62,x=1.75,y=5.92,fringe=True):
    for s in (-1,1):
        ball((s*x,y+p.dy,.12),r,mat,(1.05,.24,.9),28)
        if fringe:
            a=rng.uniform(0,2*np.pi,900); Pp=np.stack([s*x+np.cos(a)*r*1.0,np.full(900,y+p.dy-.02),.12+np.sin(a)*r*.86],1); D=np.stack([np.cos(a)*.5,np.full(900,-.6),np.sin(a)*.5],1); strands(Pp,D,np.full(900,.5),hairmat('#c9973a',.3),k=5,g=.6,noise=.05,rad=.022)
def medal(p,x,y,z=None,col='#d8a53a',r=.17,rib='#a82a2a'):
    z=p.chest(x,y) if z is None else z; ball((x,y+p.dy,z),r,metal(col,.22),(1,1,.35),16)
    if rib: m=cloth(rib,bump=.1); mesh('kurdele',B(np.array([[x-.13,y+p.dy+.5,z-.0],[x+.13,y+p.dy+.5,z-.0],[x+.13,y+p.dy+.1,z+.03],[x-.13,y+p.dy+.1,z+.03]])),[[0,1,2,3]],m)
def buttons(p,xs=(0,),ys=(6.0,5.5,5.0),r=.085,off=.12):
    g=GOLD()
    for x in xs:
        for y in ys: ball((x,y+p.dy,p.chest(x,y)+off),r,g,(1,1,.6),14)
def wrap(folds,amp,slant,seed=0):
    r=np.random.default_rng(seed); ph=r.random(4)*6.28
    def f(a,t):
        w=t*folds+slant*np.sin(a+ph[0])+.35*slant*np.sin(2*a+ph[1]); e=np.abs(np.sin(w*np.pi))**.6; return amp*(e-.4)+.012*np.sin(5*a+ph[2]+9*t),0*a
    return f
exec(open('/tmp/por/hats.py').read())
exec(open('/tmp/por/chars.py').read())
def build(id,c,res=512,spp=72,out='/tmp/por/raw'):
    global rng; rng=np.random.default_rng(abs(hash(id))%9999 if 0 else sum(map(ord,id)))
    reset(); p=P(); p.c=c
    ex=list(c.get('x',()))+[('eyebrows/eyebrows-angle-down',c.get('stern',.5)*.7),('eyes/*-eye-height2-decr',.15+.5*c.get('squint',.35)),('expression/units/caucasian/eye-left-closure',-.03+.13*c.get('squint',.35)),('expression/units/caucasian/eye-right-closure',-.03+.13*c.get('squint',.35)),('expression/units/caucasian/eye-left-slit',.06),('expression/units/caucasian/eye-right-slit',.06),('expression/units/caucasian/eyebrows-left-down',.30+.45*c.get('stern',.5)),('expression/units/caucasian/eyebrows-right-down',.30+.45*c.get('stern',.5)),('mouth/mouth-angles-down',.25)]
    p.V=V=shape(c.get('race',(1,0,0)),c.get('old',.35),c.get('mus',.7),c.get('fat',.2),ex)
    le,re=center(V,'helper-l-eye'),center(V,'helper-r-eye'); p.ey=le[1]; p.dy=center(V,'joint-neck')[1]-center(REF,'joint-neck')[1]; p.nc=center(V,'joint-neck'); hat_frame(p)
    bi=np.array(sorted({i for f in F['body'] for i in f})); ch=V[bi]
    def chest(x,y): q=ch[(np.abs(ch[:,0]-x)<.3)&(np.abs(ch[:,1]-y-p.dy)<.3)]; return q[:,2].max() if len(q) else 1.
    p.chest=chest
    skin=c.get('skin','#c98e68'); old=c.get('old',.35)
    # ten
    m=N('ten'); sc=srgb(skin); n1=m.ramp(m.noise(5,6,.6),.3,.75); base=m.mix(m.math('MULTIPLY',n1,.35),sc,(sc[0]*.72,sc[1]*.5,sc[2]*.42,1)); base=m.mix(m.math('MULTIPLY',m.attr('red'),.55),base,(sc[0]*.92,sc[1]*.48,sc[2]*.42,1)); base=m.mix(m.math('MULTIPLY',m.attr('dark'),.25+.3*old),base,(sc[0]*.42,sc[1]*.28,sc[2]*.26,1))
    base=m.mix(m.math('MULTIPLY',m.attr('lip'),.6),base,(sc[0]*.62,sc[1]*.27,sc[2]*.25,1)); hc=srgb(c.get('hair','#2a1d14')); base=m.mix(m.math('MULTIPLY',m.attr('stub'),c.get('stub',.45)),base,(hc[0]*.6+sc[0]*.12,hc[1]*.6+sc[1]*.12,hc[2]*.6+sc[2]*.12,1))
    if c.get('scar'): base=m.mix(m.attr('scar'),base,(sc[0]*.95,sc[1]*.55,sc[2]*.5,1))
    m.P(Base_Color=base,Roughness=m.ramp(m.noise(9,4),.3,.7,.40,.58),Subsurface_Weight=.13,Subsurface_Scale=.12,Specular_IOR_Level=.45); m.p.inputs['Subsurface Radius'].default_value=(1,.35,.18)
    sep=m.n('SeparateXYZ'); m.set(sep,0,m.pos()); wav=m.math('SINE',m.math('ADD',m.math('MULTIPLY',sep.outputs[2],48.),m.math('MULTIPLY',m.noise(2.4,3),9.))); wr=m.math('MULTIPLY',m.math('MULTIPLY',wav,m.attr('fore')),.12+.9*old)
    cw=m.math('MULTIPLY',m.math('MULTIPLY',m.math('SINE',m.math('ADD',m.math('MULTIPLY',sep.outputs[2],70.),m.math('MULTIPLY',m.noise(3,3),14.))),m.attr('crow')),1.1*old)
    h=m.math('ADD',m.math('ADD',wr,cw),m.math('ADD',m.math('MULTIPLY',m.noise(26,5,.65),.45),m.math('MULTIPLY',m.noise(75,2),.18))); m.bump(h,.42,.035)
    fs=[f for f in F['body'] if min(V0[i][1] for i in f)>3.2]; ids,ff=sub_mesh(V,fs)
    st=np.maximum(beard,must*.9)*1.0; stub=np.clip(st+(scalp*c.get('scalpstub',.8)),0,1); sx=REF[:,0]; scar=ss(.028,.008,np.abs(sx-.38-.12*(Y-8.1)))*band(Y,7.72,8.5,.04)*(Z>.6)*(np.abs(Y-8.12)>.07)
    head=mesh('bas',B(V[ids]),ff,m.m,sub=2,attrs=dict(red=red[ids],dark=dark[ids],lip=lip[ids],stub=stub[ids],fore=fore[ids],crow=crow[ids],scalp=scalp[ids],beard=beard[ids],must=must[ids],brow=brow[ids],scar=scar[ids],rx=REF[ids][:,0],ry=REF[ids][:,1],rz=REF[ids][:,2]))
    head.modifiers['s'].levels=1; dg=bpy.context.evaluated_depsgraph_get(); em=head.evaluated_get(dg).to_mesh(); nv=len(em.vertices); a=np.zeros(nv*3,'f'); em.vertices.foreach_get('co',a); a=a.reshape(-1,3); HV=np.stack([a[:,0],a[:,2],-a[:,1]],1)
    A={}
    for k in ('scalp','beard','must','brow','rx','ry','rz'): q=np.zeros(nv,'f'); em.attributes[k].data.foreach_get('value',q); A[k]=q
    HT=tri([list(f.vertices) for f in em.polygons]); 
    # gözler
    cam=c.get('cam',(-2.9,-13.2,p.ey-.15)); cm=np.array([cam[0],cam[2],-cam[1]])
    for e,ce in (('l',le),('r',re)):
        i,f=sub_mesh(V,F[f'helper-{e}-eye']); q=V[i]-ce; R=np.linalg.norm(q,axis=1).max(); gz=(cm-ce)/np.linalg.norm(cm-ce)*.80+np.array([0,0,1])*.20; gz/=np.linalg.norm(gz); co=q@gz/np.linalg.norm(q,axis=1)
        E=N('goz'); an=E.n('VectorMath',operation='DOT_PRODUCT'); nm=E.n('VectorMath',operation='NORMALIZE'); sb=E.n('VectorMath',operation='SUBTRACT'); E.set(sb,0,E.pos()); E.set(sb,1,tuple(B(ce))); E.set(nm,0,sb.outputs[0]); E.set(an,0,nm.outputs[0]); E.set(an,1,tuple(B(gz))); d=an.outputs['Value']; ic=tuple([min(1,x*1.7) for x in srgb(c.get('eye','#4a2f1a'))[:3]]+[1])
        col=E.mix(E.ramp(d,.785,.815),(.40,.34,.30,1),tuple([x*.25 for x in ic[:3]]+[1])); col=E.mix(E.ramp(d,.82,.90),col,ic); col=E.mix(E.ramp(d,.955,.966),col,(.003,.003,.003,1)); up=E.n('SeparateXYZ'); E.set(up,0,nm.outputs[0]); col=E.mix(E.ramp(up.outputs[2],.10,.50),col,(.02,.012,.010,1)); E.P(Base_Color=col,Roughness=.06,Coat_Weight=1.); mesh('goz',B(V[i]),f,E.m,sub=2)
    hair=c.get('hair','#2a1d14'); HM=hairmat(hair)
    def grow(w,n,dirf,L,**k):
        P0,Nn,t,bc=sample(HV,HT,w,n)
        if len(P0)==0: return
        r=np.stack([(A[q][t]*bc).sum(1) for q in ('rx','ry','rz')],1); D,Ls=dirf(P0,Nn,r); strands(P0-Nn*.01,D,L*Ls*rng.uniform(.75,1.15,len(P0)),k.pop('mat',HM),**k)
    grow(A['brow'],int(800*c.get('browd',1)),lambda P0,n,r:(np.stack([np.sign(r[:,0])*1.,np.full(len(r),.20)-.9*np.clip(np.abs(r[:,0])-.25,0,1),np.full(len(r),.12)],1)+n*.25,np.ones(len(r))),.105,k=5,g=0,rad=.005,noise=.12)
    bt=c.get('beard',2); bl=c.get('bl',.55); mm=c.get('mm',.30)
    if bt>=1:
        curlup=c.get('curl',0); grow(A['must'],3400,lambda P0,n,r:(np.stack([np.sign(r[:,0]+1e-4)*(.35+2.2*np.abs(r[:,0])),np.full(len(r),-.55),np.full(len(r),.15)],1)+n*.38,.5+1.2*np.abs(r[:,0])),mm*.72,g=-.12 if curlup else .10,clump=.35,noise=.12,rad=.0062)
    if bt>=2:
        def bd(P0,n,r):
            ch_=ss(.75,.0,np.abs(r[:,0]))*ss(7.4,7.0,r[:,1]); return np.stack([-r[:,0]*.5,np.full(len(r),-1.),np.full(len(r),.05)],1)+n*.6,.35+ch_*c.get('point',1.)+.15*ss(8.0,7.3,r[:,1])
        grow(A['beard'],int(13000*c.get('bd',1)),bd,bl*.55,g=.28,curl=c.get('wave',.12),clump=c.get('clump',.45),noise=.22,rad=.0062)
    if c.get('hl',0):
        def hd_(P0,n,r):
            back=c.get('back',1.); return np.stack([np.sign(r[:,0]+1e-4)*(.25+.3*np.abs(r[:,0])),-.35-.6*ss(.4,.8,np.abs(r[:,0])),np.full(len(r),-1.*back)],1)+n*.42,np.ones(len(r))
        w=A['scalp']*(1 if not c.get('hatcut') else ss(p.top-c['hatcut']+.05,p.top-c['hatcut']-.05,HV[:,1])); grow(w,c.get('hn',26000),hd_,c['hl'],g=c.get('hg',.16),clump=.4,curl=c.get('hcurl',.08),noise=.14,rad=.0062)
    c['dress'](p); c['hat'](p) if c.get('hat') else None
    # ışık
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.10,.11,.14,1); bg.inputs[1].default_value=.55
    y=p.ey; light((-6.5,-8.5,y+4.6),(0,-.6,y-.4),2.6,1130,(1,.85,.66)); light((5.5,4.5,y+3.2),(0,0,y),2.2,900,(.62,.76,1)); light((6,-9,y-1),(0,0,y-.6),5,190,(.8,.72,.7))
    bgm=N('fon'); bc=srgb(c.get('bg','#4a3a28')); bgm.P(Base_Color=bgm.mix(bgm.ramp(bgm.noise(.55,6,.6),.3,.7),tuple([x*.35 for x in bc[:3]]+[1]),bc),Roughness=1.); mesh('fon',[(-14,7,-6),(14,7,-6),(14,7,24),(-14,7,24)],[[0,1,2,3]],bgm.m)
    fy=c.get('fy',-.16)+max(0,(p.hattop-p.top-.6))*.36; z=1+max(0,(p.hattop-p.top-.5))*.17; camera(cam,(0,-.35,p.ey+fy),86*1.25/z*c.get('zoom',1),res)
    os.makedirs(out,exist_ok=True); render(f'{out}/{id}.png',spp)
if __name__=='__main__':
    import time; a=sys.argv[1:]; res=int(os.environ.get('RES','512')); spp=int(os.environ.get('SPP','72'))
    for i in (a or list(CH)):
        t=time.time(); build(i,CH[i],res,spp); print('OK',i,round(time.time()-t,1),flush=True)
