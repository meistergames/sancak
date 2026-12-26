# ---------- giysiler ----------
def D_plate(col='#aeb4ba',cape=None,gold=True,mail=True):
    def f(p):
        m=metal(col,.26,.5); g=GOLD() if gold else metal('#7b7f84',.3); garment(p,.16,pattern('#8f959b','mail'),neck=6.7); garment(p,.30,m,neck=6.15,name='gogus',sm=10); pauldron(p,m,g); neckring(p,6.05,6.62,1.05,.86,m); neckring(p,6.58,6.66,.90,.88,g,thick=.1)
        if cape: garment(p,.50,cloth(cape,bump=.8),neck=6.25,sm=12,open_=.95)
    return f
def D_mail(tab='#33502a',belt='#4a3320',scarf=None):
    def f(p): garment(p,.16,pattern('#8f959b','mail'),neck=6.72); garment(p,.30,cloth(tab,bump=.7),neck=6.05,sm=10); neckring(p,6.0,6.5,1.12,.92,cloth(scarf or tab,bump=.7),wav=.05,thick=.16); tube([[-1.9,6.1+p.dy,.9],[-.6,5.4+p.dy,p.chest(-.6,5.4)+.38],[.8,4.4+p.dy,p.chest(.8,4.4)+.38]],.13,leather(belt),flat=.4)
    return f
def D_lamel(col='#8a6a3a',fur_='#5b4630',cape=None,sash=None):
    def f(p):
        garment(p,.24,pattern(col,'lamel'),neck=6.5); pauldron(p,pattern(col,'lamel',1.2),None,r=1.05,lay=3)
        if cape: garment(p,.50,cloth(cape,bump=.8),neck=6.2,sm=12,open_=.95)
        if fur_: v,fs=neckring(p,5.95,6.5,1.62,1.02,cloth(fur_),thick=.25); fur(v,fs,fur_,26000,.34,g=.25,down=.2,rad=.0095)
        else: neckring(p,6.1,6.7,1.05,.88,cloth(sash or '#6b2a1a',bump=.6),thick=.14,wav=.04)
    return f
def D_kaftan(col,inner='#e6dcc4',fur_=None,broc=True,trim=.16):
    def f(p):
        garment(p,.14,cloth(inner,bump=.2),neck=6.75); o,GV,GF,GR=garment(p,.32,brocade(col) if broc else cloth(col,trim=True,bump=.6),neck=6.35,trimw=trim,sm=10); neckring(p,6.25,6.78,1.0,.86,cloth(inner,bump=.3),gap=.25,thick=.08)
        if fur_:
            ax=np.abs(GR[:,0]); az=np.hypot(GR[:,0],GR[:,2]-.15); w=np.maximum(ss(1.75,1.5,az)*(GR[:,1]>5.75),band(ax,.17,.80,.05)*(GR[:,2]>.3)); w*=np.where((GR[:,2]>.3)&(ax<.15),0,1); fur(GV,GF,fur_,75000,.22,mask=w,g=.3,down=.35,rad=.0085)
        else: neckring(p,6.2,6.6,1.2,1.0,brocade(col),gap=.35,thick=.1)
        buttons(p,(0,),(6.05,5.7,5.35,5.0),.075,.36)
    return f
def D_uni(col='#26304a',collar='#8c2b2b',ep=True,dbl=True,medals=2,sash=None,ep2=True):
    def f(p):
        garment(p,.20,cloth(col,bump=.45),neck=6.78,sm=8); neckring(p,6.3,7.02,.84,.80,cloth('#e4dfd0',bump=.3),thick=.05,lean=.25); neckring(p,6.42,6.93,.95,.88,cloth(collar,bump=.15),thick=.07,lean=.25); g=GOLD(); neckring(p,6.88,6.95,.90,.89,g,thick=.09,lean=.25); neckring(p,6.40,6.46,.965,.955,g,thick=.09,lean=.25)
        if ep: epaulet(p,g,fringe=ep2)
        buttons(p,(-.42,.42) if dbl else (0,),(5.85,5.4,4.95,4.5),.095,.24)
        for i in range(medals): medal(p,.95+.42*i,5.05,p.chest(.95+.42*i,5.0)+.28,['#d8a53a','#c9ccd0','#d8a53a'][i%3],.17,['#a82a2a','#2b4a8c','#2f6b3a'][i%3])
        if sash: tube([[-1.75,6.0+p.dy,.75],[-.9,5.6+p.dy,p.chest(-.9,5.6)+.28],[.1,4.8+p.dy,p.chest(.1,4.8)+.3],[1.2,3.7+p.dy,p.chest(1.2,3.8)+.3]],.27,cloth(sash,bump=.3),flat=.35)
    return f
def D_field(cs=None,col='#4a5238',shirt='#6b6a4c',tie=None,ep=True,strap=False,vest=None,ribs=True):
    def f(p):
        garment(p,.13,cloth(shirt,bump=.3),neck=6.6); garment(p,.24,camo(cs) if cs else cloth(col,bump=.5),neck=6.45,sm=8); mm=camo(cs) if cs else cloth(col,bump=.35); neckring(p,6.55,6.12,.92,1.32,mm,gap=.24,thick=.09,front=.25,lean=.25); neckring(p,6.2,6.6,.98,.90,cloth(shirt,bump=.2),gap=.12,thick=.07,lean=.2)
        if tie: tube([[0,6.35+p.dy,p.nc[2]+1.12],[0,5.9+p.dy,p.chest(0,5.9)+.30],[0,5.0+p.dy,p.chest(0,5.0)+.32]],[.13,.14,.2],cloth(tie,bump=.1),flat=.4)
        if ep:
            for s in (-1,1): ball((s*1.62,6.0+p.dy,.15),.5,mm,(1.15,.12,.45)); [ball((s*(1.4+.2*i),6.08+p.dy,.2),.075,GOLD(),(1,.6,1),10) for i in range(3)]
        if vest: garment(p,.42,cloth(vest,bump=.5),neck=5.55,sm=8,thick=.12); [ball((x,4.85+p.dy,p.chest(x,4.85)+.55),.33,cloth(vest,bump=.3),(1,1.2,.45)) for x in (-1.0,-.25,.5,1.2)]
        elif ribs:
            for i,c_ in enumerate(['#a82a2a','#2b4a8c','#c9a23a','#2f6b3a','#d9d3c4','#6a2a6a']): x=.72+.26*(i%3); y=5.15-.16*(i//3); ball((x,y+p.dy,p.chest(x,y)+.27),.13,cloth(c_,bump=.05),(1,.5,.25),12)
    return f
def D_heli(p): D_field(None,'#4d5a49','#3a3f3a',ep=False,ribs=False)(p); garment(p,.40,cloth('#3f4438',bump=.5),neck=5.45,sm=8,thick=.12); [tube([[s*.75,6.05+p.dy,p.chest(.75,6.0)+.2],[s*.8,5.2+p.dy,p.chest(.8,5.2)+.5],[s*.8,4.2+p.dy,p.chest(.8,4.2)+.5]],.13,leather('#191a16'),flat=.35) for s in (-1,1)]
def D_muscle(p): g=metal('#b98a3c',.24,.6); garment(p,.12,cloth('#e6dcc6'),neck=6.6); garment(p,.26,g,neck=6.0,sm=2); pauldron(p,cloth('#5a2d6e',bump=.7),None,r=1.0,lay=1); garment(p,.5,cloth('#5a2d6e',bump=.9),neck=6.1,sm=12,open_=.8); neckring(p,5.95,6.2,1.25,1.12,GOLD(),thick=.1); ball((-1.35,5.85+p.dy,p.chest(-1.3,5.8)+.35),.22,GOLD(),(1,1,.4))
nose_big=[('nose/nose-hump-incr',.6),('nose/nose-scale-depth-incr',.4)]
gaunt=[('head/head-fat-decr',.6),('cheek/*-cheek-volume-decr',.6),('cheek/*-cheek-bones-incr',.5)]
square=[('head/head-square',.6),('chin/chin-width-incr',.6),('chin/chin-prominent-incr',.4)]
round_=[('head/head-round',.6),('cheek/*-cheek-volume-incr',.5),('neck/neck-double-incr',.3)]
CH={
# Orta Çağ
'demirpence':dict(skin='#c48a63',hair='#33231a',beard=2,bl=.40,old=.35,x=square+[('nose/nose-width2-incr',.5)],scar=1,stern=.8,hat=H_helm(plume='#9c1f24'),dress=D_plate(cape='#7a1c20'),bg='#5a3f28',eye='#5a6a72'),
'kartalgoz':dict(skin='#ad7752',hair='#17110c',beard=1,mm=.26,old=.2,x=gaunt+nose_big,eye='#7a5a22',squint=.6,hat=H_hood('#33502a'),dress=D_mail('#33502a'),bg='#3c4a30',stub=.6),
'ruzgaratli':dict(skin='#bd8259',hair='#4a2e1a',beard=3,bl=.62,old=.35,race=(.7,.3,0),x=[('cheek/*-cheek-bones-incr',.6)],hat=H_kalpak('#2c1f16',plume='#d8cdb4'),dress=D_lamel('#7d6a48','#4a3826',cape='#274a63'),bg='#4d4634'),
'kalebaba':dict(skin='#c98f6c',hair='#c9c5bd',beard=3,bl=.95,old=.95,x=round_+[('nose/nose-volume-incr',.5)],hat=H_crown,hl=.7,hatcut=.35,dress=D_kaftan('#5b2430','#d9cdb2',fur_='#cfc4ae'),bg='#4a3a2c',eye='#5b7486'),
# Yakın Çağ
'celikbiyik':dict(skin='#cc9470',hair='#241a12',beard=1,mm=.50,curl=1,old=.45,x=square,hat=H_kepi(),dress=D_uni('#25335a','#7d1f24',medals=3),bg='#4a4438',hl=.2,hatcut=.55),
'topcukurt':dict(skin='#b9835f',hair='#3d2f24',beard=2,bl=.34,old=.5,x=[('head/head-rectangular',.6)]+nose_big,hat=H_pickel,dress=D_uni('#4a5244','#7d1f24',medals=2),bg='#5a4632',hl=.2,hatcut=.5),
'gok':dict(skin='#cf9672',hair='#6b4626',beard=0,stub=.2,old=.12,x=[('chin/chin-cleft-incr',.5)]+square[:1],hat=H_cap('#7a6e50'),dress=D_field(None,'#7a6e50','#a89a72',tie='#3b3424'),bg='#5a5a4a',eye='#4f6f86',hl=.22,hatcut=.45),
'sistilkisi':dict(skin='#d6a684',hair='#a8a49c',beard=1,mm=.28,old=.8,x=gaunt+[('nose/nose-point-down',.5)],hat=H_bicorne(),dress=D_uni('#2b2f38','#2b2f38',sash='#7d1f24',medals=2),bg='#454c55',eye='#7c8a8c',squint=.6,hl=.35,hatcut=.4),
# Modern
'demirduvar':dict(skin='#c08860',hair='#221a15',beard=0,old=.45,x=square+[('neck/neck-scale-horiz-incr',.7)],fat=.4,mus=1.,hat=H_beret('#17191c'),dress=D_field(None,'#5b5f3e','#3a3d2a',ribs=True),bg='#48503e',hl=.14,hatcut=.4,stub=.6),
'gecesahini':dict(skin='#9c6844',hair='#120e0b',beard=1,mm=.2,old=.3,x=nose_big,hat=H_pilot(),dress=D_heli,bg='#28384a',eye='#2e1c10'),
'sessizkurt':dict(skin='#c99370',hair='#3f2d1f',beard=2,bl=.26,bd=.8,old=.3,x=gaunt,hat=H_helmetm(),dress=D_field(('#5d6442','#3c4429','#79704a'),vest='#4a4a34',ep=False),bg='#3c4638',eye='#5f7a80',squint=.6),
'firtina':dict(skin='#b67f5a',hair='#9a968e',beard=1,mm=.24,old=.75,x=round_,fat=.5,hat=H_peaked('#4b5238','#6e1a20'),dress=D_field(None,'#4b5238','#c9c3a4',tie='#23261a'),bg='#4d4a3a',hl=.2,hatcut=.45),
# Efsaneler
'selahaddin':dict(skin='#b17e55',hair='#1a130e',beard=3,bl=.55,old=.45,x=gaunt[2:]+nose_big[:1],hat=H_sarik('#e8e0cb','#8f1d28',1.0,'#0f7a55'),dress=D_kaftan('#ddd2b8','#8f1d28',trim=.2),bg='#6a5430',stern=.3),
'cengiz':dict(skin='#bb8252',hair='#1c1410',beard=2,bl=.42,bd=.28,mm=.34,old=.55,race=(0,1,0),x=[('head/head-round',.4),('cheek/*-cheek-bones-incr',.4)],hat=H_fur('#7d5c38','#5b2a1c',.6,.46,flaps=True,point=.25),dress=D_lamel('#6b5030','#6b5236'),bg='#5f5236',squint=.4),
'napolyon':dict(skin='#dcae8c',hair='#33241a',beard=0,stub=.18,old=.3,x=[('head/head-square',.3),('nose/nose-greek-incr',.6),('chin/chin-prominent-incr',.5)],fat=.45,hat=H_bicorne(),dress=D_uni('#1f2b4a','#1f2b4a',dbl=True,sash='#a3202a',medals=1),bg='#4c4a50',eye='#5b7486',hl=.32,hatcut=.35),
'fatih':dict(skin='#cc9670',hair='#4a2c1a',beard=2,bl=.42,point=.8,old=.25,x=[('nose/nose-hump-incr',1.),('nose/nose-point-down',.8),('nose/nose-scale-depth-incr',.5)]+gaunt[:1],hat=H_kavuk(),dress=D_kaftan('#7a1720','#d9cdb2',fur_='#6b4a30'),bg='#5a4020',stern=.3),
'barbaros':dict(skin='#bf8259',hair='#8c4626',beard=3,bl=.85,point=.8,wave=.25,old=.55,x=square+[('nose/nose-volume-incr',.4)],hat=H_sarik('#d8cfb8','#1f4d5a',1.02,None,seed=7),dress=D_kaftan('#1f4d5a','#d9cdb2',broc=False,trim=.18),bg='#2c4a5a',eye='#4c6c74',browd=1.4),
'hannibal':dict(skin='#94623e',hair='#15100c',beard=2,bl=.40,wave=.45,old=.4,race=(.75,0,.25),x=square[:1]+nose_big,hat=H_tolga,dress=D_lamel('#a9703a',None,cape='#7a2418',sash='#7a2418'),bg='#6a4a2c',scar=1),
'iskender':dict(skin='#dba884',hair='#a8742e',beard=0,stub=.1,old=.0,x=[('nose/nose-greek-incr',.8),('head/head-oval',.4)],hat=H_mighfer,dress=D_muscle,bg='#4a4660',eye='#5c7f8e',hl=.55,hatcut=.7,hg=.3,hcurl=.35,stern=.2,squint=.1),
'timur':dict(skin='#b67c50',hair='#6b4630',beard=3,bl=.55,bd=.6,old=.7,race=(.4,.6,0),x=gaunt,hat=H_helm('#a9adb0',gold=True,nasal=False,point=.7),dress=D_lamel('#747a80','#2f2a24',cape='#2d4a2a'),bg='#44503a',scar=1,squint=.5),
'mete':dict(skin='#bd8455',hair='#120d0a',beard=1,mm=.42,old=.25,race=(.15,.85,0),x=[('cheek/*-cheek-bones-incr',.6)],hat=H_bork,dress=D_lamel('#5f6d78','#54422e',cape='#274a63'),bg='#3e566a',hl=1.6,hatcut=.7,hg=.5),
'osmanpasa':dict(skin='#cb9874',hair='#4d4138',beard=3,bl=.42,old=.6,x=[('head/head-oval',.4),('nose/nose-hump-incr',.4)],hat=H_fes,dress=D_uni('#1b2440','#a11d26',medals=3,dbl=True),bg='#4a3c34',hl=.16,hatcut=.5,stern=.3),
'yavuz':dict(skin='#c68d64',hair='#17100c',beard=1,mm=.78,curl=1,old=.35,x=gaunt+[('nose/nose-hump-incr',.6)],hat=H_selimi,dress=D_kaftan('#6a4312','#7a1720',fur_='#2a1f18'),bg='#5a4522',stern=1.,browd=1.5),
# rakipler
'e0a':dict(skin='#cb9068',hair='#744026',beard=2,bl=.6,old=.4,x=square,hat=H_helm('#8f9499',plume='#7a1c20'),dress=D_plate('#8f9499',cape='#5a1418'),bg='#3a2a28'),
'e0b':dict(skin='#d6a586',hair='#cfcbc4',beard=3,bl=.8,old=1.,x=gaunt,hat=H_crown,hl=.9,hatcut=.35,dress=D_kaftan('#2b3a5a','#d9cdb2',fur_='#d9d3c6'),bg='#32363f',eye='#74868c'),
'e0c':dict(skin='#ad7a56',hair='#15100d',beard=1,mm=.3,old=.3,x=gaunt+nose_big,hat=H_helm('#3c4046',gold=False,plume='#17171a'),dress=D_plate('#3c4046',cape='#1a1a1e',gold=False),bg='#2e2e34',scar=1,stern=1.),
'e0d':dict(skin='#c8906a',hair='#332318',beard=0,old=.35,x=square+[('nose/nose-volume-incr',.4)],hat=H_fur('#4a3524','#2d4a3a',.5,.4,plume='#e0d6c0'),dress=D_plate('#9aa0a6',cape='#2d4a3a'),bg='#36402e',hl=.3,hatcut=.3,stub=.7),
'e0e':dict(skin='#b5805c',hair='#74706a',beard=2,bl=.42,old=.75,x=nose_big+gaunt[:1],hat=H_hood('#4a4a4c'),dress=D_mail('#4a4a4c','#2a2018'),bg='#3a3d42',eye='#6f8088',squint=.6),
'e0f':dict(skin='#d09a72',hair='#a05e22',beard=2,bl=.58,old=.3,x=square[:2],hat=H_helm('#c0c4c8',nasal=False),dress=D_mail('#8f1d24'),bg='#4a3420',eye='#4f6f86'),
'e1a':dict(skin='#d09c7a',hair='#cfcbc4',beard=1,mm=.55,curl=1,old=.9,x=round_,fat=.6,hat=H_pickel,dress=D_uni('#3a4450','#a11d26',medals=3),bg='#363b40',hl=.2,hatcut=.5),
'e1b':dict(skin='#bd8762',hair='#1a130e',beard=1,mm=.36,old=.35,x=gaunt+nose_big,hat=H_kepi('#1c1f28','#7d1f24'),dress=D_uni('#1c1f28','#7d1f24',medals=1,dbl=False),bg='#38302e',scar=1),
'e1c':dict(skin='#cb9068',hair='#744026',beard=1,mm=.55,curl=1,old=.25,hat=H_kalpak('#1a1512',.8,plume='#a3202a'),dress=D_uni('#8a1a20','#17171b',medals=1),bg='#402a28',hl=.25,hatcut=.4),
'e1d':dict(skin='#d6a586',hair='#bdb9b2',beard=2,bl=.40,old=.9,x=gaunt[:1]+nose_big[:1],hat=H_peaked('#3a4450','#7d1f24'),dress=D_uni('#3a4450','#3a4450',medals=2),bg='#3a4044',eye='#74868c',hl=.2,hatcut=.5),
'e1e':dict(skin='#b17b55',hair='#33241a',beard=2,bl=.36,point=.9,old=.45,x=[('head/head-triangular',.5),('nose/nose-point-down',.5)],hat=H_fes,dress=D_field(None,'#6b6248','#8a7f5c',ribs=True),bg='#4a4030',squint=.7),
'e1f':dict(skin='#c8906a',hair='#332318',beard=0,old=.45,x=square,hat=H_bicorne('#22304a'),dress=D_uni('#3a4c78','#c9c0a8',medals=2),bg='#343a48',hl=.35,hatcut=.35,stub=.5),
'e2a':dict(skin='#cb9068',hair='#33241a',beard=0,old=.4,x=square+[('neck/neck-scale-horiz-incr',.8)],mus=1.,fat=.4,hat=H_beret('#6e1a20'),dress=D_field(None,'#3d4a33','#2c3324'),bg='#333a30',hl=.12,hatcut=.4,stub=.7,scar=1),
'e2b':dict(skin='#b5805c',hair='#1a130e',beard=1,mm=.24,old=.4,x=gaunt,hat=H_helmetm(('#4a5238','#2c3222','#6a6448')),dress=D_field(('#4a5238','#2c3222','#6a6448'),vest='#3c4030',ep=False),bg='#30362c'),
'e2c':dict(skin='#d09a72',hair='#6b4626',beard=0,old=.1,x=[('chin/chin-cleft-incr',.6)],hat=H_pilot('#7d868c','#3a2408'),dress=D_heli,bg='#3a4a5c',eye='#4f6f86',stub=.3),
'e2d':dict(skin='#d6a586',hair='#cfcbc4',beard=1,mm=.3,old=1.,x=gaunt[:1]+[('nose/nose-volume-incr',.5)],hat=H_peaked('#3b4c3a','#23301f'),dress=D_field(None,'#3b4c3a','#c9c3a4',tie='#1d241a'),bg='#363d34',hl=.22,hatcut=.45),
'e2e':dict(skin='#ad7550',hair='#241a12',beard=2,bl=.34,old=.4,x=nose_big+gaunt[2:],hat=H_beret('#8a7a50'),dress=D_field(('#a08c5e','#7c6a44','#c0ae80'),ribs=False),bg='#6a5836',hl=.14,hatcut=.4,squint=.7),
'e2f':dict(skin='#ba8460',hair='#0f0c0a',beard=1,mm=.2,old=.25,x=gaunt+[('head/head-triangular',.4)],hat=H_cap('#2f3a2a'),dress=D_field(None,'#2f3a2a','#1c1f1a',ep=False,ribs=False),bg='#262c2c',squint=.8,hl=.2,hatcut=.4),
}
