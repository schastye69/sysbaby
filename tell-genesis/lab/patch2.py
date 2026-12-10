import re
S='/tmp/claude-0/s/666053664459/scratchpad/m/'
s=open(S+'index.prev3d.html').read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]);s=s.replace(a,b)
R(open(S+'c3d.js').read(),open(S+'c3dp.js').read())
# looks
DIM="matteSole:1,shoe:'#a19e98',sole:'#87847e',acc:'#5a5856',umb:null,cl:-2"
a=s.index("const LOOKS={");b=s.index("};",a)+2
s=s[:a]+"""const LOOKS={
 hood:{t:'Оверсайз-худи',street:1,skin:'#d8b294',hair:'slick',hc:'#120f0d',hth:.1,top:'hoodie',topc:'#141416',coat:'#141416',under:'#e8e6e2',pants:'#121215',%s},
 jacket:{t:'Куртка поверх худи',street:1,skin:'#e2bfa4',hair:'wavy',hc:'#4a3526',top:'hoodie',topc:'#3a3b3f',jacket:1,jkc:'#111113',coat:'#111113',pants:'#121215',straps:1,%s},
 crop:{t:'Кроп-топ и карго',street:1,fem:1,skin:'#e8c6ad',hair:'longw',hc:'#1c1512',len:1.2,top:'crop',topc:'#111113',coat:'#111113',pants:'#141417',belt:1,%s},
 turtle:{t:'Водолазка',street:1,fem:1,skin:'#dcb393',hair:'long',hc:'#0f0c0b',len:1.15,top:'turtle',topc:'#121214',coat:'#121214',pants:'#121215',belt:1,straps:1,%s}
};"""%(DIM,DIM,DIM,DIM)+s[b:]
R("let selLook='coat';","let selLook='hood';")
R("const me=mk({id:'me',name:'—',house:'none',look:LOOKS.coat,x:600,y:790,isMe:true,hf:1,umb:true});","const me=mk({id:'me',name:'—',house:'none',look:LOOKS.hood,x:600,y:790,isMe:true,hf:1,umb:false,pz:'pockets'});")
SL="""const SL={
 vesna:{street:1,fem:1,skin:'#ecd2c2',hair:'long',hc:'#8f857c',len:1.15,top:'turtle',topc:'#121214',coat:'#121214',pants:'#121215',belt:1,%s,pz:'neck'},
 kaito:{street:1,skin:'#dcb896',hair:'slick',hc:'#0e0d0d',hth:.1,top:'hoodie',topc:'#141416',coat:'#141416',under:'#e8e6e2',pants:'#121215',%s,pz:'cross'},
 lucia:{street:1,fem:1,skin:'#94603f',hair:'longw',hc:'#120e0c',len:1.18,top:'cropw',topc:'#a8a49e',jacket:1,jkc:'#8e877c',jkMatte:1,coat:'#8e877c',pants:'#5e5f63',%s,pz:'pocket1'},
 oskar:{street:1,skin:'#efd6c4',hair:'fringe',hc:'#4a3826',hth:.06,top:'hoodie',topc:'#8e8f93',jacket:1,jkc:'#0f0f11',coat:'#0f0f11',pants:'#121215',%s,pz:'pockets'},
 amara:{street:1,fem:1,skin:'#5e3b2a',hair:'bun',hc:'#0f0b0a',hth:.06,top:'sweat',topc:'#141416',coat:'#141416',pants:'#5c5d62',%s,pz:'hip'},
 mei:{street:1,fem:1,skin:'#e9cfb4',hair:'long',hc:'#151110',len:1.2,top:'crop',topc:'#111113',coat:'#111113',pants:'#141417',belt:1,%s,pz:'hip'}};
NPC.forEach(n=>{n.look=SL[n.id];n.pz=SL[n.id].pz});
"""%((DIM,)*6)
R("const E=[];\nfunction mk(o){",SL+"const E=[];\nfunction mk(o){")
# pose hook
POSE=open(S+'stpose.js').read()
R("const g=C3D(T,ANIM,{F,HC,IW,IH,HZ,canvas:$('#gl'),aa:Q>0,bg});","const g=C3D(T,ANIM,{F,HC,IW,IH,HZ,canvas:$('#gl'),aa:Q>0,bg,v:{anat:1,skinK:.22,headK:.4},ambK:.06,rimK:1.4,topK:1.45,rimF:5,rimP:5,post:STPOSE,grade:Q>0?'fin':null});")
R("/* ---------- loop ---------- */",POSE+"\n/* ---------- loop ---------- */")
# no rain
R("const N=RM?120:[150,250,380][Q];","const N=0;")
R("loop('bandpass',1800,.35,.1);loop('highpass',5200,.4,.028);loop('lowpass',140,.6,.09);","loop('lowpass',140,.6,.09);loop('bandpass',900,.3,.012);")
R("if(Math.random()<.5)nz(AC,t+Math.random()*.1,.03,'bandpass',rnd(2500,6500),3,rnd(.01,.04))},140);","if(Math.random()<.12)nz(AC,t+Math.random()*.1,.03,'bandpass',rnd(2500,6500),3,rnd(.01,.035))},140);")
R("'Me encanta esta lluvia.'","'Me encanta esta noche.'")
R("雨、やまないね。","雨、やんだね。")
R("ночная площадь под дождём с мокрой плиткой","ночная площадь после дождя с мокрой плиткой")
R('47 онлайн · 23:41 · дождь','47 онлайн · 23:41 · после дождя')
R('Площадь Хроники ночью под дождём','Площадь Хроники ночью после дождя')
open('/home/user/sysbaby/tell-genesis/index.html','w').write(s)
print('ok',len(s))
