def top(p,y): p.hattop=max(getattr(p,'hattop',0),p.top+y)
def H_none(p): top(p,0)
def aventail(p,mat,y0=-.62,drop=2.1):  # miğferden omuza inen zincir örgü, yüzü açık
    a0=.86; pr=[(1.05,y0),(1.10,y0-.35),(1.12,y0-.75),(1.12,y0-1.15),(1.25,y0-1.55),(1.75,y0-1.95),(2.3,y0-drop-.15)]
    o,_,_=lathe(p,pr,mat,arc=(a0,2*math.pi-a0),seg=60,sq=.92); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.05
def H_helm(col='#b9bec4',plume=None,nasal=True,mail=True,gold=True,point=.28,cheek=False):
    def f(p):
        m=metal(col,.24,.55); g=GOLD() if gold else metal('#8c8f94',.3); lathe(p,[(1.06,-.72),(1.07,-.62)]+[(1.06*math.cos(t)**.82+.0001,-.6+(.72+point*math.sin(t)**6)*math.sin(t)) for t in np.linspace(.02,math.pi/2,14)],m); lathe(p,[(1.085,-.74),(1.10,-.70),(1.10,-.58),(1.085,-.54)],g)
        tube([[0,p.top+.12+point*.6-.02,p.cz],[0,p.top+.02,p.cz+.62*p.rz],[0,p.top-.3,p.cz+1.0*p.rz],[0,p.top-.6,p.cz+1.10*p.rz]],.055,g)
        if nasal: tube([[0,p.top-.62,p.cz+1.10*p.rz],[0,p.ey+.05,p.cz+1.17*p.rz],[0,p.ey-.24,p.cz+1.24*p.rz]],[.09,.085,.11],m,flat=.45)
        if mail: aventail(p,pattern('#9aa0a6','mail'))
        top(p,.2+point)
        if plume:
            n=5200; t=rng.random(n); base=np.stack([rng.normal(0,.05,n),p.top+.1+point+.05*t,p.cz-.02+rng.normal(0,.05,n)],1); D=np.stack([rng.normal(0,.25,n),np.full(n,1.3),-.35+rng.normal(0,.25,n)],1); strands(base,D,rng.uniform(1.3,2.0,n),hairmat(plume,.4),k=9,grav=(0.1,-.75,-.55),g=.38,clump=.5,noise=.35,rad=.012); top(p,.75+point)
    return f
def H_hood(col):
    def f(p):
        m=cloth(col,bump=.5); a0=.62
        pr=[(1.95,-2.75),(1.55,-2.35),(1.28,-1.95),(1.19,-1.5),(1.20,-1.0),(1.21,-.5),(1.14,-.1),(.95,.20),(.6,.40),(.22,.47),(.001,.46)]
        q=np.array(pr); T=np.linspace(0,1,70); sm=[(np.interp(t,np.linspace(0,1,len(q)),q[:,0]),np.interp(t,np.linspace(0,1,len(q)),q[:,1])) for t in T]; sg=180
        o,v,fs=lathe(p,sm,m,seg=sg,disp=lambda a,t:(.03*np.sin(a*7+t*8)*(1-t)+.03*np.sin(a*3+5*t)*(1-t),0*a),sq=1.03,sub=0)
        def keep(f):
            k=f[0]; a=(k%sg)*2*math.pi/sg; a=a-2*math.pi if a>math.pi else a; y=sm[k//sg][1]; yt=-.30; w=.70 if y<-.95 else .70*math.sqrt(max(0,1-((y+.95)/(yt+.95))**2)); w=w*(1 if y>-1.5 else max(.0,1-(-1.5-y)*.55)); return abs(a)>w or y>yt
        bpy.data.objects.remove(o); o=mesh('kukuleta',B(v),[f for f in fs if keep(f)],m,sub=0); s=o.modifiers.new('sm','SMOOTH'); s.iterations=4; s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.11
        top(p,.45)
    return f
def H_fur(col,crown='#5a2a1e',h=.62,brim=.42,flaps=False,fcol=None,point=0.,wide=1.18,plume=False):
    def f(p):
        lathe(p,[(1.04,-.5),(1.08,-.3),(1.06,.0),(.98,h*.55),(.80,h*.85+point*.2),(.4,h+point*.6),(.001,h+.05+point)],cloth(crown,bump=.35))
        o,v,fs=lathe(p,[(1.02,-.72),(wide,-.70),(wide+.05,-.70+brim*.5),(wide,-.70+brim),(1.02,-.68+brim)],cloth(fcol or col,bump=.2)); fur(v,fs,col,22000,.20,down=.15,rad=.0085)
        if flaps:
            for s in (-1,1):
                c=np.array([s*.93*p.rx*1.06,p.top-1.25,p.cz+.05]); ball(c,.5,cloth(col),(.26,1.35,.62)); q=ball(c,.5,cloth(col),(.26,1.35,.62)); vs=np.array([v.co[:] for v in q.data.vertices]); vs=np.stack([vs[:,0],vs[:,2],-vs[:,1]],1); fur(vs,[list(x.vertices) for x in q.data.polygons],col,8000,.2,down=.4)
        if point: ball((0,p.top+h+point+.1,p.cz),.11,GOLD())
        if plume: b=np.tile([[.55,p.top-.1,p.cz+.8]],(900,1))+rng.normal(0,.03,(900,3)); strands(b,np.tile([[.15,1.,.05]],(900,1))+rng.normal(0,.12,(900,3)),rng.uniform(.8,1.3,900),hairmat(plume,.4),k=7,grav=(.3,-.4,-.4),g=.2,rad=.012)
        top(p,h+point)
    return f
def H_kalpak(col,h=.75,badge=True,plume=None):
    def f(p):
        o,v,fs=lathe(p,[(1.03,-.66),(1.09,-.6),(1.12,-.1),(1.13,h*.6),(1.05,h),(.6,h+.08),(.001,h+.06)],cloth(col,bump=.2)); fur(v,fs,col,34000,.17,down=.1,rad=.009); top(p,h+.1)
        if badge: ball((0,p.top-.02,p.cz+1.16*p.rz),.17,GOLD(),(1,1.2,.4)); ball((0,p.top-.02,p.cz+1.2*p.rz),.08,metal('#a02020',.15),(1,1,.5))
        if plume: b=np.tile([[0,p.top+.15,p.cz+1.12*p.rz]],(1500,1))+rng.normal(0,.03,(1500,3)); strands(b,np.tile([[0,1.,.1]],(1500,1))+rng.normal(0,.16,(1500,3)),rng.uniform(.8,1.25,1500),hairmat(plume,.4),k=7,g=.12,rad=.012); top(p,h+.4)
    return f
def H_crown(p):
    g=GOLD(); seg=96
    def d(a,t): return .0*a+.05*t,(.42*np.maximum(0,np.cos(a*4))**1.6+.12*np.maximum(0,np.cos(a*4+np.pi))**3)*t**1.3
    o,_,_=lathe(p,[(1.03,-.50),(1.04,-.36),(1.06,-.2),(1.09,-.02)],g,seg=seg,disp=d); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.05
    for y in (-.50,-.22): lathe(p,[(1.03,y-.03),(1.10,y),(1.03,y+.03)],g)
    for i in range(16):
        a=i*math.pi/8; ball((math.sin(a)*1.09*p.rx,p.top-.36,p.cz+math.cos(a)*1.09*p.rz),.075,metal(['#b01c28','#1d4fae'][i%2],.08,0),(1,1,1),12)
        if i%2==0: ball((math.sin(a)*1.16*p.rx,p.top+.44,p.cz+math.cos(a)*1.16*p.rz),.06,metal('#efe9da',.2,0),(1,1,1),12)
    top(p,.45)
def visor(p,mat,y=-.62,out=.62,w=1.05,drop=.2,r=1.06):
    a=np.linspace(-w,w,30); vs=[];fs=[]
    for j in range(6):
        t=j/5
        for q in a: k=math.cos(q/w*math.pi/2)**.7; vs.append([math.sin(q)*(r+.12*t*k)*p.rx,p.top+y-drop*t*k,p.cz+math.cos(q)*r*p.rz+out*t*k])
    for j in range(5):
        for i in range(29): fs.append([j*30+i,j*30+i+1,(j+1)*30+i+1,(j+1)*30+i])
    o=mesh('siper',B(np.array(vs)),fs,mat,sub=1); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.045
def shiny(col): m=N('rugan'); m.P(Base_Color=srgb(col),Roughness=.16,Coat_Weight=.6); return m.m
def H_kepi(col='#7d1f24',band='#1c2030'):
    def f(p):
        m=cloth(col,bump=.2); lathe(p,[(1.04,-.62),(1.06,-.3),(1.03,.05),(.98,.30,.02)],m); lathe(p,[(.98,.30,.02),(.9,.33,.02),(.4,.27,.02),(.001,.25,.02)],m); lathe(p,[(1.055,-.64),(1.08,-.62),(1.08,-.32),(1.06,-.30)],cloth(band,bump=.1)); g=GOLD()
        for y in (-.31,.28): lathe(p,[(1.06 if y<0 else .97,y-.03),(1.10 if y<0 else 1.01,y),(1.06 if y<0 else .97,y+.03)],g)
        ball((0,p.top-.02,p.cz+1.06*p.rz),.15,g,(1,1,.4)); visor(p,shiny('#0c0c0e')); top(p,.35)
    return f
def H_pickel(p):
    m=shiny('#141416'); g=GOLD(); lathe(p,[(1.07,-.66),(1.08,-.5)]+[(1.07*math.cos(t)**.8+.0001,-.45+.62*math.sin(t)) for t in np.linspace(.02,math.pi/2,12)],m); lathe(p,[(1.07,-.68),(1.14,-.66),(1.16,-.62),(1.07,-.6)],g); visor(p,m,out=.36,drop=.14); lathe(p,[(.24,.12),(.16,.2),(.09,.3),(.075,.5),(.05,.8),(.012,1.0)],g,seg=24,sq=.8); ball((0,p.top-.22,p.cz+1.04*p.rz),.26,g,(1.25,1,.35)); top(p,.7)
def H_peaked(col='#4b5238',band='#2c3022',crest=True,soft=0.):
    def f(p):
        m=cloth(col,bump=.25); lathe(p,[(1.04,-.62),(1.05,-.34)],cloth(band,bump=.1)); lathe(p,[(1.045,-.35),(1.14,-.2,.02),(1.28,.0,.03),(1.32,.09,.03),(1.24,.15,.02),(.7,.20-soft,.0),(.001,.18-soft)],m,tilt=-.10); g=GOLD(); lathe(p,[(1.05,-.37),(1.085,-.35),(1.05,-.33)],g); visor(p,shiny('#0d0d0f'),out=.5,drop=.3); a=np.linspace(-1.0,1.0,20); tube(np.stack([np.sin(a)*1.10*p.rx,p.top-.55-.05*np.cos(a*1.5),p.cz+np.cos(a)*1.13*p.rz],1),.035,g)
        if crest: ball((0,p.top-.06,p.cz+1.23*p.rz),.19,g,(1,1.1,.4))
        top(p,.25)
    return f
def H_cap(col='#6b6248'):
    def f(p): m=cloth(col,bump=.45); lathe(p,[(1.04,-.60),(1.06,-.4),(1.10,-.12),(1.05,.1),(.8,.2),(.001,.2)],m,tilt=-.08,disp=lambda a,t:(.02*np.sin(a*5+t*6),0*a)); lathe(p,[(1.05,-.62),(1.08,-.58),(1.08,-.40),(1.05,-.38)],cloth(col,bump=.1)); visor(p,cloth(col,bump=.1),out=.55,drop=.22); ball((0,p.top-.18,p.cz+1.13*p.rz),.12,GOLD(),(1,1,.4)); top(p,.2)
    return f
def H_bicorne(col='#17171b'):
    def f(p):
        m=cloth(col,bump=.2,sheen=.6); lathe(p,[(1.03,-.5),(1.05,-.2),(.95,.2),(.6,.4),(.001,.42)],m); g=GOLD(); n=60; u=np.linspace(-1,1,n)
        for zs in (1,-1):
            vs=[];fs=[]
            for j in range(9):
                t=j/8
                for q in u: hh=(1.02*(1-abs(q)**2.3)+.16)*(1 if zs>0 else 1.08); vs.append([q*1.66,p.top-.55+.16*abs(q)**2+hh*t,p.cz+zs*((1.10*p.rz)*math.sqrt(max(0,1-(q*.985)**2))**.9+.05)+zs*.10*math.sin(t*3.1)])
            for j in range(8):
                for i in range(n-1): fs.append([j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i])
            o=mesh('kanat',B(np.array(vs)),fs,m,sub=1); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.06
            if zs>0: tube(np.array(vs[-n:]),.05,g); zf=p.cz+1.10*p.rz+.14; ball((-.42,p.top+.05,zf),.2,cloth('#b02428',bump=.1),(1,1,.3)); ball((-.42,p.top+.05,zf+.05),.12,cloth('#e9e4d6',bump=.1),(1,1,.3)); ball((-.42,p.top+.05,zf+.1),.06,cloth('#23408a',bump=.1),(1,1,.4)); tube([[-.42,p.top+.05,zf+.06],[-.42,p.top-.45,zf+.02]],.035,g)
        top(p,.6)
    return f
def H_beret(col='#6e1a20'):
    def f(p):
        m=cloth(col,bump=.35,sheen=.6); vs=[];fs=[];seg=64;pr=[(1.03,-.52),(1.05,-.38),(1.22,-.12),(1.3,.08),(1.1,.24),(.6,.27),(.001,.24)]
        def d(a,t): s=np.sin(a); return .16*np.maximum(0,-s)*np.sin(t*3.1),(-.34*np.maximum(0,-s)+.10*np.maximum(0,s))*np.sin(min(1,t*1.4)*1.57)
        lathe(p,pr,m,seg=seg,disp=d); lathe(p,[(1.03,-.55),(1.065,-.52),(1.065,-.40),(1.03,-.37)],leather('#15120f')); ball((.36,p.top-.05,p.cz+1.10*p.rz),.17,GOLD(),(1,1.15,.4)); top(p,.25)
    return f
def H_pilot(col='#59636b',vis='#1a1206'):
    def f(p):
        m=N('kask'); m.P(Base_Color=m.mix(m.ramp(m.noise(6,8,.7),.55,.75),srgb(col),(.05,.05,.05,1)),Roughness=.38); q=m.m; pr=[(1.15,-1.5),(1.24,-1.35),(1.27,-.9),(1.26,-.45),(1.2,-.1),(1.02,.18),(.7,.34),(.3,.40),(.001,.41)]; o,_,_=lathe(p,pr,q,arc=(.88,2*math.pi-.88),seg=60,sq=.98); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.08; o,_,_=lathe(p,[(1.27,-.52),(1.26,-.35),(1.2,-.1),(1.02,.18),(.7,.34),(.3,.40),(.001,.41)],q,arc=(-.9,.9),seg=30,sq=.98); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.08
        v=N('vizor'); v.P(Base_Color=srgb(vis),Roughness=.05,Metallic=.7,Coat_Weight=1.); o,_,_=lathe(p,[(1.33,-.50),(1.34,-.30),(1.30,-.08),(1.18,.10)],v.m,arc=(-1.0,1.0),seg=40,sq=.99); s=o.modifiers.new('k','SOLIDIFY'); s.thickness=.05; tube([[-.98,p.top-1.45,p.cz+.35],[-.75,p.top-1.95,p.cz+.95],[-.25,p.top-1.95,p.cz+1.35]],.045,leather('#111')); ball((-.2,p.top-1.93,p.cz+1.38),.11,leather('#0c0c0c')); top(p,.42)
    return f
def H_helmetm(cs=('#5d6442','#3c4429','#79704a')):
    def f(p):
        lathe(p,[(1.16,-.98),(1.20,-.8),(1.2,-.5),(1.14,-.1),(.96,.2),(.6,.37),(.001,.41)],camo(cs),disp=lambda a,t:(0*a,.42*(1-t)**3*np.maximum(0,np.cos(a))**2)); b=leather('#1c1a14'); lathe(p,[(1.215,-.36),(1.24,-.33),(1.24,-.22),(1.2,-.19)],b)
        for s in (-1,1): tube([[s*1.0*p.rx,p.top-.95,p.cz+.35],[s*.92*p.rx,p.top-1.6,p.cz+.55],[s*.45,p.ey-1.22,p.cz+.95],[0,p.ey-1.32,p.cz+1.12]],.045,b,flat=.5)
        top(p,.42)
    return f
def turban(p,col,prof,folds=7,amp=.11,slant=.9,seed=1,sq=.98,tilt=-.05):
    return lathe(p,prof,cloth(col,bump=.18,rough=.9,sheen=.5),disp=wrap(folds,amp,slant,seed),seg=140,tilt=tilt,sq=sq,sub=1) if 0 else lathe(p,[tuple(np.array([np.interp(t,np.linspace(0,1,len(prof)),[q[k] for q in prof]) for k in (0,1)])) for t in np.linspace(0,1,64)],cloth(col,tuple and None,bump=.15,rough=.9,sheen=.5),disp=wrap(folds,amp,slant,seed),seg=128,tilt=tilt,sq=sq,sub=0)
def jewel(p,y,z,col='#0f7a55',r=.15,feather=None):
    ball((0,p.top+y,z),r*1.35,GOLD(),(1,1.15,.45)); ball((0,p.top+y,z+.05),r*.8,metal(col,.06,0),(1,1.15,.6))
    if feather: n=2200; t=rng.random(n); b=np.stack([rng.normal(0,.012,n),p.top+y+.1+t*1.0,np.full(n,z-.02)-t*.12],1); D=np.stack([np.sign(rng.normal(size=n))*.8,np.full(n,.9),np.zeros(n)],1); strands(b,D,.34*np.sin(np.clip(t*2.6+.35,0,3.0))+.03,hairmat(feather,.4),k=4,g=0,rad=.010,noise=.08); tube([[0,p.top+y,z],[0,p.top+y+1.1,z-.13]],.02,GOLD()); top(p,y+1.25)
def H_sarik(col='#e4dcc6',core='#7a1f2b',big=1.,gem='#0f7a55',feather=None,seed=1,h=.75):
    def f(p): lathe(p,[(.9,.1),(.72,h*.75),(.4,h+.12),(.001,h+.2)],cloth(core)); turban(p,col,[(1.0,-.62),(1.22*big,-.52),(1.38*big,-.15),(1.34*big,.25),(1.05*big,h*.72),(.62,h*.85)],7,.12,.95,seed); jewel(p,.12,p.cz+1.36*big*p.rz*.98+.10,gem,.15,feather) if gem else None; top(p,h+.2)
    return f
def H_kavuk(feather='#efe6d0',red=True):
    def f(p):
        lathe(p,[(.85,.2),(.9,.75),(.86,1.25),(.6,1.42),(.001,1.45)],cloth('#8f1d28',bump=.25),disp=lambda a,t:(.03*np.abs(np.sin(a*9))*np.sin(t*3),0*a),seg=120); turban(p,'#ece5d3',[(1.0,-.62),(1.24,-.52),(1.44,-.12),(1.48,.28),(1.34,.68),(1.0,.92),(.8,.95)],8,.12,1.0,3); jewel(p,.25,p.cz+1.46*p.rz+.10,'#a5122a',.17,feather); top(p,1.45)
    return f
def H_selimi(p):
    lathe(p,[(.8,.2),(.84,.9),(.88,1.55),(.80,1.72),(.4,1.80),(.001,1.8)],cloth('#a01f2c',bump=.2),disp=lambda a,t:(.035*np.abs(np.sin(a*8))*np.sin(min(1,t*1.2)*3.1),0*a),seg=128); turban(p,'#efe9d9',[(1.0,-.62),(1.26,-.50),(1.46,-.1),(1.46,.35),(1.22,.72),(.86,.85)],7,.12,1.05,5); jewel(p,.2,p.cz+1.45*p.rz+.1,'#0f6a8a',.17,'#15110f'); top(p,1.8)
def H_fes(p):
    m=cloth('#7d141c',bump=.12,rough=.95,sheen=.2); lathe(p,[(1.03,-.55),(1.02,-.2),(.95,.3),(.88,.72),(.84,.76),(.4,.77),(.001,.77)],m); n=900; b=np.tile([[-.2,p.top+.77,p.cz]],(n,1))+rng.normal(0,.02,(n,3)); z=np.array([-.86*p.rx,p.top+.62,p.cz+.35]); path=np.array([[0,p.top+.79,p.cz],[-.5*p.rx,p.top+.8,p.cz+.2],z,[-1.02*p.rx,p.top+.1,p.cz+.42]]); tube(path,.03,cloth('#0c0b0c')); b=np.tile(path[-1][None],(n,1))+rng.normal(0,.03,(n,3)); strands(b,np.tile([[0.,-1,0]],(n,1))+rng.normal(0,.1,(n,3)),np.full(n,.5),hairmat('#0d0c0d',.3),k=5,g=.3,rad=.010); top(p,.8)
def H_mighfer(p):
    g=metal('#c08f3c',.22,.6); lathe(p,[(1.09,-.60),(1.10,-.4)]+[(1.09*math.cos(t)**.8+.0001,-.38+.62*math.sin(t)) for t in np.linspace(.02,math.pi/2,12)],g); lathe(p,[(1.09,-.64),(1.15,-.6),(1.09,-.55)],GOLD()); visor(p,g,y=-.45,out=.14,drop=-.28,w=.95,r=1.09)
    for s in (-1,1):
        vs=[];
        for j in range(9):
            t=j/8
            for i in range(7): a=s*(.62+.75*i/6+(.0 if i else .16*math.sin(t*3.1)*1)); vs.append([math.sin(a)*1.10*p.rx*(1-.12*t*t),p.top-.58-1.28*t,p.cz+math.cos(a)*1.10*p.rz*(1-.02*t)])
        fs=[[j*7+i,j*7+i+1,(j+1)*7+i+1,(j+1)*7+i] for j in range(8) for i in range(6)]; o=mesh('yanak',B(np.array(vs)),fs if s>0 else [f[::-1] for f in fs],g,sub=1); q=o.modifiers.new('k','SOLIDIFY'); q.thickness=.05
    n=15000; t=rng.uniform(-.15,1,n); an=-.55+t*2.3; R=1.12; b=np.stack([rng.uniform(-.09,.09,n),p.top-.35+np.cos(an)*(.62+.0),p.cz-np.sin(an)*R*p.rz],1); D=np.stack([rng.normal(0,.05,n),np.cos(an),-np.sin(an)],1); strands(b,D,np.full(n,.62),hairmat('#a3161d',.4),k=5,g=.04,noise=.05,rad=.012); tube(np.stack([0*np.linspace(0,1,24),p.top-.35+np.cos(np.linspace(-.7,1.75,24))*.64,p.cz-np.sin(np.linspace(-.7,1.75,24))*1.12*p.rz],1),.10,g); top(p,.72)
def H_tolga(p):
    g=metal('#a9703a',.26,.6); lathe(p,[(1.09,-.62),(1.10,-.42)]+[(1.08*math.cos(t)**.8+.0001,-.40+(.66+.2*math.sin(t)**5)*math.sin(t)) for t in np.linspace(.02,math.pi/2,12)],g); lathe(p,[(1.09,-.66),(1.17,-.62),(1.17,-.56),(1.09,-.50)],GOLD()); visor(p,g,y=-.5,out=.10,drop=-.25,w=1.0,r=1.09)
    for s in (-1,1):
        vs=[]
        for j in range(8):
            t=j/7
            for i in range(6): a=s*(.80+.55*i/5*(1-.3*t)); vs.append([math.sin(a)*1.11*p.rx*(1-.1*t*t),p.top-.6-1.05*t,p.cz+math.cos(a)*1.11*p.rz])
        fs=[[j*6+i,j*6+i+1,(j+1)*6+i+1,(j+1)*6+i] for j in range(7) for i in range(5)]; o=mesh('yanak',B(np.array(vs)),fs if s>0 else [f[::-1] for f in fs],g,sub=1); q=o.modifiers.new('k','SOLIDIFY'); q.thickness=.05
    lathe(p,[(.12,.38),(.07,.5),(.09,.62),(.03,.66)],GOLD(),seg=20); n=5000; b=np.tile([[0,p.top+.62,p.cz]],(n,1))+rng.normal(0,.04,(n,3)); strands(b,np.stack([rng.normal(0,.3,n),np.full(n,1.),-.4+rng.normal(0,.25,n)],1),rng.uniform(1.,1.7,n),hairmat('#e6dcc4',.4),k=9,grav=(0,-.7,-.7),g=.4,clump=.5,noise=.3,rad=.012); top(p,.95)
def H_bork(p):
    lathe(p,[(1.03,-.5),(1.05,-.1),(.9,.45),(.66,.95),(.36,1.35),(.12,1.55),(.001,1.58)],cloth('#d9ccb0',bump=.3),tilt=-.12); g=GOLD(); o,v,fs=lathe(p,[(1.02,-.72),(1.2,-.68),(1.22,-.5),(1.2,-.32),(1.03,-.28)],cloth('#6b4c30')); fur(v,fs,'#6b4a2e',24000,.2,down=.1,rad=.0085); ball((0,p.top+.02,p.cz+1.04*p.rz),.17,g,(1,1.3,.4)); top(p,1.55)
