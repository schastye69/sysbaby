# двадцать выживших: каждый собран из настоящей анатомии, настоящих тканей и настоящей физики складок
import sys,time,json,bl,mh,bpy,numpy as np,math; from kit import *; from pose import *
ID=int(sys.argv[1]); t0=time.time(); sc=bl.clear(); OUT='./out/'
M=lambda n,c,r=.5,m=0,**k: plain(n,c,r,m,**k); F=fab
def start(g='male',age=.5,mu=.5,we=.5,race='caucasian',parts=(),off=0,deg=18):
    v=mh.fit(mh.curl(mh.body(mh.macro(g,age,mu,we,race)),deg),1+off); rc={'caucasian':'caucasian','african':'african','asian':'asian'}[race]; b,O=bl.person(v,list(parts),f'skin_{"old" if age>.8 else "middleage" if age>.45 else "young"}_{rc}_{g}.jpg'); e=eyes(v); e['rig']='head'; return v,hull(v),b,O+[e]
rub=M('rub',(.018,.019,.02),.5); dark=M('dark',(.02,.02,.022),.45); steel=M('steel',(.38,.39,.4),.32,1); can=M('can',(.13,.145,.12),.5); lens=M('lens',(.008,.01,.012),.03,coat=1); white=F('white','stretch_poplin',(.74,.76,.78),m=10); teal=F('teal','rough_linen',(.07,.24,.26),m=7); nit=M('nit',(.05,.16,.36),.38); refl=M('refl',(.62,.63,.6),.32,.35); knit=F('knit','knitted_fleece',(.028,.028,.032),m=9)
def posed(objs,v,P):   # манекен уже в нужной позе: одеяло ложится на согнутые руки
    C=[]
    for o in objs: c=o.copy(); c.data=o.data.copy(); bpy.context.scene.collection.objects.link(c); C.append(c)
    pose(C,v,P); d=dummy(C,.014); [bpy.data.objects.remove(c) for c in C]; return d
def noshoes(b): import bmesh; x=bmesh.new(); x.from_mesh(b.data); bmesh.ops.delete(x,geom=[f for f in x.faces if f.calc_center_median().z<.1],context='FACES'); x.to_mesh(b.data); x.free()
def p1():   # пожарный
    v,hc,b,O=start(mu=.7,we=.6,parts=[]); d=dummy([b]+O); m=F('turn','hessian_230',(.055,.05,.042),.8,m=6); band(m,(.74,1.12,.36),(.2,.44),.03,(.66,.68,.66),.3,.4,(.5,.58,.04)); P=pants(v,d,m,'canvas',.036); d2=dummy([b,P]+O); C=coat(v,d2,m,'coat',hem=.66,loose=.045,flare=1.12,frames=30); ye=M('tape',(.55,.62,.06),.5); O+=[P,C]; 
    O+=head_(firehelmet(hc,M('fh',(.045,.045,.045),.35,coat=.7),steel,glass('fs')),gasmask(hc,b,rub,lens,can,dark)); O+=[collar(b,F('hoodk','jersey_melange',(.3,.27,.22),m=8),1.43,1.6,.008,3,.007)]; O+=[gloves(v,F('gl','fabric_leather_01',(.1,.07,.04),.6,m=6),True,.006)]+boots(v,rub); O+=tank(M('tank',(.4,.33,.03),.35,coat=.5),steel,M('web',(.03,.03,.03),.8)); return v,O+[b]
def tank(m,st,web):
    O=[lathe('tank',[(0,0),(.03,.002),(.055,.02),(.062,.045),(.062,.4),(.055,.43),(.03,.45),(.014,.458),(.014,.49),(0,.49)],(0,.98,-.235),(0,1,0),30,m),lathe('valve',[(0,0),(.022,0),(.022,.05),(0,.05)],(-.03,1.0-.05,-.235),(1,0,0),12,st)]; 
    for s in (-1,1): O.append(tube('strapS',[(s*.07,1.1,-.17),(s*.11,1.35,-.17),(s*.125,1.5,-.06),(s*.12,1.475,.06),(s*.115,1.35,.16),(s*.125,1.18,.17),(s*.17,1.05,.06),(s*.1,1.03,-.16)],.022,8,web,flat=.14))
    return O
def p2():   # хирург
    v,hc,b,O=start('male',.6,.45,.5,parts=['shoes_shoes06']); d=dummy([b]+O); P=pants(v,d,teal,'cotton',.02); d2=dummy([b,P]+O); C=coat(v,d2,teal,'cotton',hem=.42,loose=.026,flare=1.16,frames=32); O+=[P,C,gloves(v,nit,True,.002)]; O+=head_([cap(hc,teal)],surgical(hc,b,F('ms','stretch_poplin',(.3,.5,.56),m=12))); O+=sheetfront(v,dummy([b,C,P]),M('ap',(.5,.53,.55),.22,coat=.3),'plastic',.27,1.36,.5,24); return v,O+[b]
def p3():   # химзащита
    v,hc,b,O=start(mu=.5,parts=[]); d=dummy([b]+O); m=F('hz','scuba_suede',(.62,.46,.03),.42,m=3,ns=.5,coat=.25); C=suit(v,d,m,'plastic',.04,frames=30,shrink=-.05); d2=dummy([b]+[C]); O+=[C,collar(b,m,1.44,1.57,.012,2,.006)]+head_(gasmask(hc,b,rub,lens,can,dark))+hood(hc,d2,m,'plastic',.03,(56,-62,31),.13,20)+[gloves(v,rub,True,.004)]+boots(v,M('bt',(.02,.05,.02),.45),.36); return v,O+[b]
def p4():   # спасательная фольга
    v,hc,b,O=start('female',.5,.4,.4,parts=['hair_long01']); d=dummy([b]+O); G=coat(v,d,F('gown','rough_linen',(.52,.6,.64),m=7),'cotton',hem=.52,loose=.022,flare=1.14,sleeve=.3,frames=28); va=v; O+=[G]; d2=posed([b]+O,v,HOLD); O+=[over(d2,M('foil',(.83,.56,.17),.2,1),1.55,1.75,.34,'foil',(1,1),56,96,hold=.6,thick=.0006)]; return v,O+[b]
def p5():   # мотоциклист
    v,hc,b,O=start(mu=.6,parts=['outfit_male_casualsuit01','shoes_shoes04']); d=dummy([b]+O); m=F('lea','fabric_leather_01',(.03,.028,.027),.42,m=5,coat=.15); band(m,(1.3,),(.13,),.035,(.33,.012,.01),.5,0); C=coat(v,d,m,'coat',hem=.9,loose=.03,flare=1.0,rows=3,frames=30); O+=[C,collar(b,m,1.45,1.535,.012,1,.004),gloves(v,m,True,.004)]; O+=head_(motohelmet(hc,M('hel',(.02,.02,.022),.22,coat=1),lens,rub)); 
    cutabove(O[0],.95)
    return v,O+[b]
def p6():   # забинтованный
    v,hc,b,O=start('male',.7,.4,.35); d=dummy([b]+O); G=coat(v,d,F('gown2','rough_linen',(.56,.62,.62),m=7),'cotton',hem=.5,loose=.024,flare=1.16,sleeve=.3,frames=30); bd=F('ban','hessian_230',(.66,.61,.52),m=9); O+=[G]+head_(bandages(hc,b,bd,17,3,False)); O+=[collar(b,bd,1.46,1.57,.004,5,.002)]+limbwrap(b,bd,'foreL',.0,.95)+limbwrap(b,bd,'shinR',.05,.6); return v,O+[b]
def limbwrap(body_,mat,bone,t0,t1,off=.003):
    ch={'foreL':'handL','foreR':'handR','shinL':'footL','shinR':'footR','armL':'foreL','legR':'shinR','legL':'shinL'}[bone]; a=np.array(mh.RIG[bone][1]); c=np.array(mh.RIG[ch][1]); ax=(c-a)/np.linalg.norm(c-a); u=np.cross(ax,[0,0,1]); u/=np.linalg.norm(u); w=np.cross(ax,u); bv=caster(body_); n=36; L=np.linalg.norm(c-a); O=[]; k=int((t1-t0)*L/.022); th=np.linspace(0,2*pi,n,endpoint=False)
    for q in range(k):
        V=[]; tl=.006*math.sin(q*2.3)
        for s in np.linspace(-1,1,5):
            o0=[a+ax*((t0*L)+q*.022+s*.019+tl*math.sin(x+q)) for x in th]; D3=[u*math.cos(x)+w*math.sin(x) for x in th]; r=[cast(bv,o,np.array([e]),.16)[0] for o,e in zip(o0,D3)]; r=np.nan_to_num(np.array(r),nan=.04); r=np.minimum(r,.085); r=np.maximum(r,(np.roll(r,1)+np.roll(r,-1))/2); V+=[o+e*(x+off+.0006*q%.004+.0012*(1-abs(s))) for o,e,x in zip(o0,D3,r)]
        o=obj('lw',V,grid(n,5,True),mat,np.array([[x*.05,s*.02+q*.1] for s in np.linspace(-1,1,5) for x in th])); sub(o); O.append(solid(o,.001,1))
    return O
def p7():   # сварщик
    v,hc,b,O=start(mu=.75,we=.6,parts=[]); d=dummy([b]+O); m=F('cov','denim_fabric_05',(.06,.075,.1),m=5); C=suit(v,d,m,'canvas',.03,frames=30); le=F('apl','fabric_leather_02',(.17,.09,.045),.62,m=3); O+=[C]+sheetfront(v,dummy([b,C]),le,'rubber',.27,1.4,.42,26); O+=head_(weldmask(hc,M('wm',(.022,.024,.022),.5),lens,steel),[cap(hc,F('wc','hessian_230',(.05,.05,.05),m=6))]); O+=[gloves(v,le,True,.007)]+boots(v,F('bl','fabric_leather_01',(.03,.022,.016),.5,m=5),.24); return v,O+[b]
def p8():   # санитар морга
    v,hc,b,O=start('male',.75,.5,.75,parts=[]); d=dummy([b]+O); m=F('scr','cotton_jersey',(.2,.24,.25),m=7); P=pants(v,d,m,'cotton',.024); C=coat(v,dummy([b,P]+O),m,'cotton',hem=.8,loose=.03,flare=1.04,rows=6,sleeve=.33,frames=28); O+=[P,C]+sheetfront(v,dummy([b,C,P]),M('apr',(.03,.05,.045),.24,coat=.5),'rubber',.29,1.38,.3,26); O+=head_([cap(hc,F('c8','stretch_poplin',(.4,.5,.52),m=10))],halfmask(hc,b,rub,M('flt',(.3,.31,.3),.5),dark),goggles(hc,b,rub,glass('gg'))); O+=[gloves(v,M('lg',(.34,.12,.05),.3,coat=.3),True,.004)]+boots(v,M('wb',(.6,.6,.58),.35),.34); return v,O+[b]
def p9():   # охранник
    v,hc,b,O=start(mu=.75,we=.55,parts=[]); d=dummy([b]+O); m=F('cord','hessian_380' if False else 'hessian_230',(.02,.022,.022),.7,m=5); C=coat(v,d,F('un','terlenka',(.022,.026,.03),m=6),'canvas',hem=.84,loose=.026,flare=1.02,rows=5,frames=28); P=pants(v,d,F('un2','terlenka',(.022,.026,.03),m=6),'canvas',.026,frames=26); O+=[P,C]+vest(v,dummy([b,C]),m,m); O+=head_([balaclava(hc,b,knit)],goggles(hc,b,rub,lens)); O+=[collar(b,knit,1.45,1.58,.006,2,.004),gloves(v,F('g9','fabric_leather_01',(.02,.02,.02),.6,m=5),False,.004)]+boots(v,rub,.26); return v,O+[b]
def p10():  # дождевик
    v,hc,b,O=start(mu=.5,parts=['outfit_male_casualsuit01']); d=dummy([b]+O); m=F('rc','scuba_suede',(.09,.115,.055),.28,m=3,ns=.35,coat=.6); C=coat(v,d,m,'plastic',hem=.4,loose=.05,flare=1.35,frames=34); O+=[C]+hood(hc,dummy([b,C]),m,'plastic',.03,(54,-58,28),.15,22,deep=.05)+head_(halfmask(hc,b,rub,can,dark)); O+=[gloves(v,rub,False,.004)]+boots(v,rub,.36); cutabove(O[0],.46); return v,O+[b]
def p11():  # одеяло
    v,hc,b,O=start('female',.85,.3,.45,parts=['hair_bob01']); d=dummy([b]+O); G=coat(v,d,F('ng','rough_linen',(.55,.53,.5),m=7),'cotton',hem=.34,loose=.022,flare=1.16,frames=24); O+=[G]; m=F('wool','wool_boucle',(.13,.125,.12),.95,m=3,sheen=.4); O+=[over(posed([b]+O,v,HOLD),m,1.5,1.85,.36,'wool',(1,1),60,92,hold=.56,thick=.006)]; return v,O+[b]
def p12():  # медсестра под щитком
    v,hc,b,O=start('female',.45,.45,.45,parts=['shoes_shoes06']); d=dummy([b]+O); P=pants(v,d,white,'cotton',.02); C=coat(v,dummy([b,P]+O),F('gw','stretch_poplin',(.25,.42,.5),m=8),'sheet',hem=.4,loose=.03,flare=1.2,frames=32); O+=[P,C]+head_([cap(hc,white)],surgical(hc,b,white),shield(hc,glass('sh'),dark,white)); O+=[gloves(v,M('n2',(.52,.56,.6),.4),True,.002)]; return v,O+[b]
def p13():  # сторож в парке с меховым капюшоном
    v,hc,b,O=start('male',.7,.5,.65,parts=['outfit_male_casualsuit01']); d=dummy([b]+O); m=F('pk','terlenka',(.05,.06,.045),.75,m=5); C=coat(v,d,m,'canvas',hem=.62,loose=.06,flare=1.1,frames=30,pressure=.6); H=hood(hc,dummy([b,C]),m,'coat',.045,(58,-56,30),.14,18,deep=.06); O+=[C]+H+[fur(H[1],F('fu','wool_boucle',(.2,.15,.1),m=6))]+head_([balaclava(hc,b,knit)],goggles(hc,b,rub,lens)); O+=[gloves(v,F('mit','fabric_leather_02',(.07,.045,.03),.6,m=4),True,.009)]+boots(v,rub,.34); cutabove(O[0],.72); return v,O+[b]
def fur(edge,mat,L=.06,n=5200,seed=5):
    v=co(edge); r=np.random.default_rng(seed); c=v.mean(0); k=len(v)//8; cen=v[:k*8].reshape(k,8,3).mean(1); V=[];FF=[]
    for i in range(n):
        j=r.integers(0,k); p=cen[j]+r.normal(0,.007,3); o=cen[j]-np.array([0,1.66,cen[j][2]-.0]); o[2]=.0; o/=np.linalg.norm(o)+1e-6; d=o*r.uniform(.2,1.1)+np.array([0,-.15,1])*r.uniform(.1,1.0)+r.normal(0,.28,3); d/=np.linalg.norm(d); l=L*r.uniform(.5,1.15); s=np.cross(d,[.3,1,.2]); s/=np.linalg.norm(s)+1e-6; s*=.0008; g=np.array([0,-.018,0])*r.uniform(.3,1.2); m=len(V); V+=[p-s,p+s,p+d*l*.55+s*.7+g*.3,p+d*l*.55-s*.7+g*.3,p+d*l+g,p+d*l+g+s*.1]; FF+=[[m,m+1,m+2,m+3],[m+3,m+2,m+5,m+4]]
    return obj('fur',V,FF,mat,np.random.default_rng(1).uniform(0,1,(len(V),2)))
def p14():  # худи
    v,hc,b,O=start('male',.38,.45,.4,parts=['outfit_male_casualsuit06','shoes_shoes05']); d=dummy([b]+O); m=F('ho','jersey_melange',(.055,.056,.06),.95,m=6,sheen=.2); C=coat(v,d,m,'wool',hem=.84,loose=.04,flare=.96,rows=5,frames=30); O+=[C]+hood(hc,dummy([b,C]),m,'wool',.03,(50,-56,26),.11,22,deep=.06,thick=.005)+head_([balaclava(hc,b,knit)]); 
    for s in (-1,1): O.append(tube('cord',[(s*.035,1.5,.125),(s*.042,1.44,.155),(s*.045,1.36,.165),(s*.046,1.3,.17)],.0032,6,F('cd','hessian_230',(.5,.5,.48),m=8)))
    cutabove(O[0],.93); return v,O+[b]
def p15():  # электрик с налобным фонарём
    v,hc,b,O=start(mu=.6,parts=[]); d=dummy([b]+O); m=F('hv','terlenka',(.62,.15,.015),.7,m=5); band(m,(.3,.42,1.02,1.15),(.2,.4),.05,(.62,.64,.62),.3,.4,xs=(.085,)); C=suit(v,d,m,'canvas',.034,frames=30); O+=[C]; 
    hl=lathe('lamp',[(0,.03),(.016,.03),(.019,.026),(.021,.0),(.021,-.01)],hc[0]+np.array([0,.055,.125]),(0,-.15,1),24,rub); gl=lathe('glow',[(0,.0305),(.015,.0305)],hc[0]+np.array([0,.055,.125]),(0,-.15,1),24,lampm()); a=np.linspace(0,2*pi,44,endpoint=False); bd=tube('hb',[hc[0]+e*(radial(hc,e)[0]+.014) for e in [np.array([math.sin(t)*math.cos(D(24)),math.sin(D(24)),math.cos(t)*math.cos(D(24))]) for t in a]],.012,6,dark,close=True,flat=.14)
    O+=head_(beanie(hc,knit),halfmask(hc,b,rub,can,dark),[hl,gl,bd]); O+=[collar(b,knit,1.45,1.56,.006,2,.005),gloves(v,F('g15','fabric_leather_02',(.25,.17,.08),.65,m=4),True,.006)]+boots(v,rub,.27); return v,O+[b]
def lampm(): m=plain('lampm',(1,1,1)); p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); p.inputs['Emission Color'].default_value=(.85,.93,1,1); p.inputs['Emission Strength'].default_value=60; return m
def p16():  # гость в костюме и противогазе
    v,hc,b,O=start('male',.65,.45,.55,parts=['outfit_male_elegantsuit01','shoes_shoes01','hair_short04']); O+=head_(gasmask(hc,b,rub,lens,can,dark,True)); O+=[gloves(v,F('g16','fabric_leather_01',(.02,.02,.02),.45,m=5),False,.003),box([.16,1.1,.13],[.13,.17,.06],F('bag','hessian_230',(.11,.12,.07),m=5),.012)]; return v,O+[b]
def p17():  # реаниматолог в защитном комбинезоне
    v,hc,b,O=start('female',.5,.5,.5,parts=[]); d=dummy([b]+O); m=F('ty','crepe_satin',(.8,.82,.83),.6,m=2,ns=.5); C=suit(v,d,m,'plastic',.042,frames=32,shrink=-.06); bl_=M('bt',(.06,.25,.5),.45); O+=[C,collar(b,m,1.44,1.57,.01,2,.006)]+stripe(C,lambda c:c[:,1],.5,bl_,lambda c:(np.abs(c[:,0]-.0)<.011)&(c[:,2]>0)&(c[:,1]>.88)&(c[:,1]<1.47)); O+=hood(hc,dummy([b,C]),m,'plastic',.018,(54,-60,24),.1,22,deep=.012)+head_(surgical(hc,b,white),goggles(hc,b,M('gf',(.55,.62,.66),.3),glass('gl17'),(.1,.25,.4))); O+=[gloves(v,nit,True,.003)]+boots(v,F('bc','crepe_satin',(.75,.78,.8),.6,m=2),.38,.02)+ring(C,bl_); return v,O+[b]
def ring(C,m):
    A=np.array(mh.RIG['foreL'][1]); B=np.array(mh.RIG['handL'][1]); D_=(B-A)/np.linalg.norm(B-A); O=[]
    for s in (-1,1): O+=stripe(C,lambda c:c[:,1],9,m,lambda c:(np.abs(((c*np.array([s,1,1])-A)@D_)-.215)<.014)&(c[:,0]*s>.3))
    return O
def p18():  # рентгенолог в свинцовом фартуке
    v,hc,b,O=start('male',.8,.4,.6,parts=['shoes_shoes06']); d=dummy([b]+O); P=pants(v,d,teal,'cotton',.022); C=coat(v,dummy([b,P]+O),teal,'cotton',hem=.82,loose=.026,flare=1.02,rows=5,sleeve=.31,frames=26); le=F('pb','fabric_leather_01',(.035,.06,.13),.4,m=3,coat=.2); O+=[P,C]; A=coat(v,dummy([b,C,P]),le,'rubber',hem=.5,loose=.05,flare=1.06,sleeve=.19,top=1.47,frames=26,thick=.007); O+=[A,collar(b,le,1.44,1.545,.016,1,.004)]; O+=head_([cap(hc,F('c18','stretch_poplin',(.07,.2,.23),m=9))],surgical(hc,b,white),goggles(hc,b,dark,glass('pbg',(.95,.9,.7)))); O+=[gloves(v,nit,False,.002)]; return v,O+[b]
def p19():  # под простынёй
    v,hc,b,O=start('male',.5,.4,.4); G=coat(v,dummy([b]+O),F('g19','rough_linen',(.5,.52,.52),m=7),'cotton',hem=.45,loose=.02,flare=1.1,sleeve=.3,frames=22); O+=[G]; d=posed([b]+O,v,HOLD); O+=[over(d,F('sheet','stretch_poplin',(.68,.69,.68),.8,m=6),1.8,2.5,1.0,'sheet',(1,1),62,104,hold=.5,thick=.0015,hy=1.16,hz=.2)]; return v,O+[b]
def p20():  # в пальто, лицо замотано шарфом
    v,hc,b,O=start('male',.95,.4,.55,parts=['outfit_male_casualsuit02','shoes_shoes02']); d=dummy([b]+O); C=coat(v,d,F('ov','poly_wool_herringbone',(.075,.068,.062),.95,m=4,sheen=.3),'coat',hem=.42,loose=.042,flare=1.16,frames=32); sc_=F('scarf','knitted_fleece',(.16,.03,.028),.95,m=7); O+=[C,collar(b,sc_,1.42,1.6,.014,3,.016,seed=4)]; O+=head_([balaclava(hc,b,sc_)],beanie(hc,knit),goggles(hc,b,rub,lens)); O+=[gloves(v,F('g20','knitted_fleece',(.03,.03,.03),.95,m=9),True,.004)]; cutabove(O[0],.52); return v,O+[b]
v,O=globals()[f'p{ID}']()
for o in O:
    if o.name.startswith('cloth'): o['posed']=1
if any(o.name.startswith('boot') for o in O): [noshoes(o) for o in O if o.name=='body']
print(ID,'собран',round(time.time()-t0,1),'тр.',sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in O))
for o in list(bpy.data.objects):
    if o.name.startswith('dummy'): bpy.data.objects.remove(o)
np.save(OUT+f'p{ID}-v.npy',v); bpy.ops.wm.save_as_mainfile(filepath=OUT+f'p{ID}.blend',compress=True); print(ID,round(time.time()-t0,1))
