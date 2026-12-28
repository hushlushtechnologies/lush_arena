import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from toys import *; from toys import _M
only=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
V,Y,I,W,P,C,O,G="#7A22F2","#FFD91F","#1B1430","#F4F2FF","#FF4FA3","#22C7F2","#FF7A1F","#38D66B"
def play(M=Matrix()):  # round play button
    cyl(1.05,0.42,(0,0,0),vinyl(Y),0.14,(90,0,0),M=M); shape(rounded([(-0.36,-0.52),(-0.36,0.52),(0.56,0)],0.14),0.34,vinyl(I),(0.03,-0.24,0),M=M,bev=0.07)
def reflex():
    V_=[(0.16,1.34),(-0.78,-0.10),(-0.12,-0.10),(-0.36,-1.34),(0.80,0.34),(0.14,0.34),(0.58,1.34)]; m=mesh("bolt",[(x,y,z) for y in (-0.24,0.24) for x,z in V_],[tuple(range(7)),tuple(reversed(range(7,14)))]+[((i+1)%7,i,i+7,(i+1)%7+7) for i in range(7)],vinyl(Y)); m.data.polygons.foreach_set("use_smooth",[False]*9); b=m.modifiers.new("b","BEVEL"); b.width=0.09; b.segments=5; b.limit_method="ANGLE"; b.angle_limit=math.radians(20); smooth(m); w=m.modifiers.new("w","WEIGHTED_NORMAL"); m.matrix_world=mat4((0,0,0),(0,8,-22)); arc(1.22,0.075,vinyl(V),20,310,rot=(64,18,0)); [ball(0.12,p,vinyl(c)) for p,c in (((1.1,-0.3,0.95),P),((-1.15,-0.2,-0.7),C))]
def xo():
    M=mat4((-0.58,-0.25,0.30),(0,-12,-18)); [rbox((0.44,0.46,1.96),(0,0,0),vinyl(V),0.16,(0,a,0),M=M) for a in (45,-45)]; arc(0.66,0.24,vinyl(P),loc=(0.66,0.15,-0.44),rot=(8,0,22))
def memory():
    for x,a,c,k in ((-0.52,-15,V,0),(0.50,13,Y,1)):
        M=mat4((x,-0.3*k,-0.06*k),(4,a,-16)); shape(rounded([(-0.66,-0.92),(-0.66,0.92),(0.66,0.92),(0.66,-0.92)],0.2,8),0.16,vinyl(c),M=M,bev=0.05); shape(rounded([(-0.54,-0.80),(-0.54,0.80),(0.54,0.80),(0.54,-0.80)],0.14,8),0.05,vinyl(W),(0,-0.085,0),M=M,bev=0.02)
        (shape(rounded(star(0.44,0.21),0.05),0.12,vinyl(P),(0,-0.15,0),M=M,bev=0.04) if k else crystal(0.30,0.44,vinyl(C,0.2,1),(0,-0.17,0),M=M))
def basket():
    ballb(0.80,(-0.22,-0.35,0.28),rot=(24,18,30)); r=0.86; o=vinyl("#FF4B2E"); M=mat4((0.20,0.1,-0.62),(0,8,0)); arc(r,0.075,o,rot=(90,0,0),M=M); T=vinyl(W)
    for i in range(14):
        for s in (1,-1): rope("net",[M@Vector(((r-0.30*(k/9)**0.7)*math.cos(2*math.pi*i/14+s*k*0.085),(r-0.30*(k/9)**0.7)*math.sin(2*math.pi*i/14+s*k*0.085),-0.05-0.085*k)) for k in range(10)],0.020,T,sides=8)
def tower():
    for i,(x,a,c,w) in enumerate(((0,0,V,1.7),(0.10,7,P,1.5),(-0.08,-9,Y,1.34),(0.14,12,C,1.12),(0.02,-6,O,0.92))): rbox((w,w,0.40),(x,0,-0.92+i*0.43),vinyl(c),0.10,(0,0,a+20))

def block():
    s=0.56; M=mat4((-0.12,0,-0.12),(0,0,-28)); B=lambda x,y,z,c:rbox((s*0.97,)*3,(x*s,y*s,z*s),vinyl(c),0.09,M=M)
    [B(x,0,-1.5,V) for x in (-1.5,-0.5,0.5,1.5)]; [B(*p,Y) for p in ((-1.5,0,-0.5),(-1.5,0,0.5),(-0.5,0,-0.5),(-0.5,0,0.5))]; [B(*p,P) for p in ((0.5,0,-0.5),(1.5,0,-0.5),(1.5,0,0.5))]; M=M@mat4((0.10,0,0.40),(0,10,0)); [B(*p,C) for p in ((0.5,0,1.5),(1.5,0,1.5),(0.5,0,0.62))]
def ticket(): # join
    M=mat4((0,0,0),(0,-14,-18)); shape(rounded([(-1.15,-0.62),(-1.15,-0.2),(-0.95,0),(-1.15,0.2),(-1.15,0.62),(1.15,0.62),(1.15,0.2),(0.95,0),(1.15,-0.2),(1.15,-0.62)],0.08),0.22,vinyl(V),M=M,bev=0.06); shape(rounded(star(0.36,0.17),0.04),0.12,vinyl(Y),(-0.34,-0.15,0),M=M,bev=0.04); [rbox((0.07,0.06,0.13),(0.38,-0.12,z),vinyl(W),0.02,M=M) for z in (-0.42,-0.21,0,0.21,0.42)]
def pad(): # choose
    M=mat4((0,0,0),(18,-10,-14)); o=[ball(0.62,(sx*0.66,0,-0.12),vinyl(W),M,(1,0.62,1.05)) for sx in (1,-1)]; rbox((1.35,0.66,0.86),(0,0,0.12),vinyl(W),0.30,M=M,seg=8); cyl(0.21,0.24,(-0.30,-0.36,-0.12),vinyl(I),0.06,(90,0,0),M=M); ball(0.17,(-0.30,-0.52,-0.12),vinyl(V),M); cyl(0.21,0.24,(0.30,-0.36,-0.12),vinyl(I),0.06,(90,0,0),M=M); ball(0.17,(0.30,-0.52,-0.12),vinyl(V),M)
    [rbox(s,(-0.72,-0.38,0.26),vinyl(I),0.05,M=M) for s in ((0.46,0.14,0.15),(0.15,0.14,0.46))]; [ball(0.105,(0.72+x,-0.40,0.26+z),vinyl(c),M) for x,z,c in ((0,0.17,Y),(0,-0.17,P),(0.17,0,C),(-0.17,0,G))]; [rbox((0.42,0.34,0.16),(sx*0.64,0.05,0.62),vinyl(V),0.07,M=M) for sx in (1,-1)]
def versus(): # play live
    for sx,c,r in ((1,V,24),(-1,P,-24)):
        M=mat4((sx*0.56,0.25 if sx<0 else -0.1,-0.35),(0,-sx*7,0)); lathe("pawn",[(0.0001,-0.60),(0.50,-0.60),(0.56,-0.55),(0.56,-0.42),(0.50,-0.36),(0.34,-0.20),(0.22,0.30),(0.24,0.42),(0.0001,0.45)],vinyl(c),72,M); ball(0.38,(0,0,0.76),vinyl(c),M); arc(0.27,0.075,vinyl(W),rot=(90,0,0),loc=(0,0,0.42),M=M)
    [shape(rounded(star(0.26,0.12,4),0.03),0.10,vinyl(Y),p,bev=0.03) for p in ((0,-0.3,1.12),(-0.30,-0.3,0.86))]
def trophy():
    g=vinyl(Y,0.22,0.9,0.05); lathe("cup",[(0.0001,-0.12),(0.22,-0.10),(0.52,0.22),(0.66,0.70),(0.68,1.10),(0.73,1.13),(0.73,1.19),(0.62,1.19),(0.60,0.72),(0.44,0.26),(0.0001,0.05)],g,72,Matrix()); cyl(0.10,0.50,(0,0,-0.32),g,0.02); cyl(0.40,0.12,(0,0,-0.60),g,0.04); cyl(0.56,0.42,(0,0,-0.88),vinyl(V),0.08); [arc(0.34,0.075,g,a,b,loc=(sx*0.66,0,0.72)) for sx,a,b in ((1,-15,195),(-1,165,375))]; shape(rounded(star(0.28,0.13),0.03),0.12,vinyl(W),(0,-0.60,0.64),rot=(-10,0,0),bev=0.035)
def gem(): crystal(0.80,1.10,vinyl(V,0.12,1.0,0.12),(0,0,0),(0,8,22)); arc(1.18,0.07,vinyl(Y),25,300,rot=(70,-16,0))
def crown(): 
    n=5; pts=[]
    for i in range(n): pass
    V_=[];F=[];m=180
    for i in range(m):
        a=2*math.pi*i/m; t=abs(((i/m*n)%1)-0.5)*2; h=0.34+0.80*t**1.3
        for (r,z) in ((0.86,-0.55),(0.98,h),(0.90,h),(0.78,-0.55)): V_.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(m):
        for k in range(4): F.append((i*4+k,((i+1)%m)*4+k,((i+1)%m)*4+(k+1)%4,i*4+(k+1)%4))
    o=mesh("crown",V_,F,vinyl(Y,0.25,0.8)); o.modifiers.new("s","BEVEL").width=0.02; smooth(o); [ball(0.13,(0.95*math.cos(2*math.pi*i/n),0.95*math.sin(2*math.pi*i/n),1.20),vinyl(P if i%2 else V)) for i in range(n)]; arc(0.84,0.12,vinyl(V),rot=(90,0,0),loc=(0,0,-0.52))
def text3(ch,size,depth,mat,M,loc=(0,0,0),off=0.035):
    c=bpy.data.curves.new("t","FONT"); c.body=ch; c.size=size; c.extrude=depth; c.bevel_depth=0.03 if off else 0.008; c.bevel_resolution=4; c.offset=off; c.align_x="CENTER"; c.align_y="CENTER"; o=bpy.data.objects.new("t",c); bpy.context.scene.collection.objects.link(o); c.materials.append(mat); o.matrix_world=M@mat4(loc)@Matrix.Rotation(math.radians(90),4,"X"); return o
def hockey():
    M=mat4((0,0,-0.35),(16,0,0)); cyl(1.35,0.16,(0,0,-0.25),vinyl(C),0.06,M=M); cyl(0.52,0.20,(-0.62,-0.62,0.0),vinyl(I),0.07,M=M); arc(0.36,0.03,vinyl(Y),rot=(90,0,0),loc=(-0.62,-0.62,0.10),M=M); lathe("mallet",[(0.0001,-0.12),(0.62,-0.12),(0.68,-0.04),(0.66,0.12),(0.52,0.18),(0.26,0.20),(0.22,0.60),(0.28,0.74),(0.20,0.86),(0.0001,0.88)],vinyl(P),72,M@mat4((0.42,0.22,0.0))); arc(0.60,0.05,vinyl(W),rot=(90,0,0),loc=(0.42,0.22,0.12),M=M)
def target():
    M=mat4((0,0.1,0),(0,0,-20)); [cyl(r,0.22+0.05*i,(0,0,0),vinyl(c),0.05,(90,0,0),n=96,M=M) for i,(r,c) in enumerate(((1.18,V),(0.90,W),(0.62,P),(0.32,Y)))]; D=M@mat4((0.02,-0.20,0.02),(24,0,-24)); cyl(0.045,1.2,(0,-0.60,0),vinyl(I),0.01,(90,0,0),n=24,M=D); [rbox((0.04,0.42,0.34),(0,-1.12,0),vinyl(C),0.02,(0,a,0),M=D) for a in (0,90)]
def penalty():
    g=(1+5**0.5)/2; M=mat4((0,-0.1,-0.05),(12,18,16)); ball(0.92,(0,0,0),vinyl(W),M); vs=[Vector(p).normalized() for p in [(0,a,b*g) for a in(1,-1) for b in(1,-1)]+[(a,b*g,0) for a in(1,-1) for b in(1,-1)]+[(b*g,0,a) for a in(1,-1) for b in(1,-1)]]; k=vinyl(I)
    for v in vs:
        q=v.to_track_quat("Z","Y").to_matrix().to_4x4(); nb=sorted(vs,key=lambda u:(u-v).length)[1:6]; pts=[]
        for u in nb: pts.append((v*0.62+u*0.38*1.0))
        X=v.orthogonal().normalized(); Yv=v.cross(X); pts.sort(key=lambda p:math.atan2(p.dot(Yv),p.dot(X))); V_=[v.normalized()*0.945]+[]; F=[]; n=6
        ring=[]
        for i in range(5):
            for t in range(n): ring.append(pts[i].lerp(pts[(i+1)%5],t/n).lerp(v*0.9,0.12).normalized())
        for r in (0.5,1.0): V_+=[(v.normalized().lerp(p,r)).normalized()*0.943 for p in ring]
        m=len(ring); F=[(0,1+i,1+(i+1)%m) for i in range(m)]+[(1+i,1+m+i,1+m+(i+1)%m,1+(i+1)%m) for i in range(m)]; o=mesh("patch",V_,F,k); o.matrix_world=M; w=o.modifiers.new("s","SOLIDIFY"); w.thickness=0.05; w.offset=-1
        for u in nb: 
            e=[(pts_).normalized() for pts_ in [v*0.62+u*0.38, v*0.38+u*0.62]]; rope("seam",[M@(e[0].lerp(e[1],t/6).normalized()*0.925) for t in range(7)],0.016,k,sides=8)
    arc(1.24,0.07,vinyl(V),200,430,rot=(66,20,0))
def run():
    for i,c in enumerate((V,P,Y)): x=-0.75+i*0.62; shape(rounded([(-0.42,-0.86),(0.06,-0.86),(0.62,0),(0.06,0.86),(-0.42,0.86),(0.14,0)],0.08),0.34,vinyl(c),(x,-0.12*i,0),(0,0,-24),bev=0.09)
def math_():
    p=lambda M,c:[rbox(s,(0,0,0),vinyl(c),0.10,M=M) for s in ((0.86,0.30,0.27),(0.27,0.30,0.86))]; p(mat4((-0.58,0,0.58),(0,0,-20)),V); p(mat4((0.56,-0.1,-0.56),(0,45,-20)),P); [rbox((0.86,0.30,0.24),(-0.58,-0.1,-0.56+z),vinyl(C),0.10,(0,0,-20)) for z in (0.19,-0.19)]; rbox((0.86,0.30,0.24),(0.56,0,0.58),vinyl(Y),0.10,(0,0,-20)); [ball(0.15,(0.56,-0.04,0.58+z),vinyl(Y)) for z in (0.32,-0.32)]
def word():
    for ch,x,z,a,c,t in (("A",-0.55,0.42,-12,Y,I),("B",0.56,0.34,12,V,W),("C",0.02,-0.62,-4,P,W)): M=mat4((x,-0.15 if ch=="C" else 0,z),(0,a,-18)); rbox((1.02,0.44,1.02),(0,0,0),vinyl(c),0.13,M=M); text3(ch,0.86,0.05,vinyl(t),M,(0,-0.25,-0.0))
def connect():
    M=mat4((0,0,-0.05),(0,0,-24)); rbox((2.2,0.36,1.75),(0,0,0),vinyl(V),0.16,M=M); cs=[[Y,P,I,Y],[P,Y,P,P],[Y,P,Y,Y]]; 
    for r in range(3):
        for c in range(4): k=cs[r][c]; cyl(0.215,0.40,(-0.78+c*0.52,-0.02,0.52-r*0.52),vinyl(k if k!=I else "#4A12A8"),0.05,(90,0,0),n=48,M=M)
    cyl(0.215,0.12,(-0.78+2*0.52,-0.02,1.22),vinyl(Y),0.04,(90,0,0),n=48,M=M); [rbox((0.28,0.9,0.16),(x,0,-0.92),vinyl(I),0.06,M=M) for x in (-0.85,0.85)]
def pool():
    M=mat4((-0.12,-0.1,-0.08),(10,0,12)); ball(0.86,(0,0,0),vinyl(I,0.12,1.0,0.0),M); D=M@mat4((0,0,0),(-14,0,14)); cyl(0.40,0.06,(0,-0.80,0),vinyl(W),0.02,(90,0,0),n=64,M=D); text3("8",0.66,0.02,vinyl(I),D,(0,-0.845,0),0.0); ball(0.42,(0.92,-0.35,-0.52),vinyl(Y,0.12,1.0)); P0=Vector((-1.25,-0.75,-1.15)); P1=Vector((1.05,0.75,1.25)); rope("cue",[P0.lerp(P1,t/12) for t in range(13)],0.075,vinyl("#E9A15B"),sides=20); ball(0.080,P0,vinyl(C))
def carrom():
    M=mat4((0,0,-0.1),(34,0,-28)); rbox((2.1,2.1,0.26),(0,0,0),vinyl(V),0.12,M=M); rbox((1.78,1.78,0.10),(0,0,0.11),vinyl("#FFE9C2"),0.05,M=M); [cyl(0.17,0.12,(x*0.74,y*0.74,0.12),vinyl(I),0.02,n=48,M=M) for x in (1,-1) for y in (1,-1)]; arc(0.42,0.025,vinyl(P),rot=(90,0,0),loc=(0,0,0.165),M=M); [cyl(0.15,0.12,(0.31*math.cos(a),0.31*math.sin(a),0.23),vinyl((I,W)[i%2]),0.035,n=48,M=M) for i,a in enumerate([2*math.pi*k/6 for k in range(6)])]; cyl(0.15,0.12,(0,0,0.23),vinyl(P),0.035,n=48,M=M); cyl(0.21,0.13,(0.52,-0.60,0.23),vinyl(Y),0.04,n=48,M=M)
def chess():
    base=[(0.0001,-0.95),(0.50,-0.95),(0.56,-0.88),(0.56,-0.76),(0.44,-0.68),(0.30,-0.52)]; q=vinyl(V,0.25,0.8); lathe("queen",base+[(0.17,0.20),(0.30,0.32),(0.30,0.40),(0.20,0.44),(0.36,0.86),(0.30,0.90),(0.0001,0.84)],q,72,mat4((0.38,0.1,0.10))); [ball(0.075,(0.38+0.33*math.cos(a),0.1+0.33*math.sin(a),1.03),vinyl(Y)) for a in [2*math.pi*i/8 for i in range(8)]]; ball(0.13,(0.38,0.1,1.10),q); lathe("pawn",base+[(0.19,0.0),(0.28,0.08),(0.28,0.14),(0.0001,0.18)],vinyl(Y,0.25,0.8),72,mat4((-0.55,-0.25,-0.05),(0,0,0),(0.95,)*3)); ball(0.29,(-0.55,-0.25,0.26),vinyl(Y,0.25,0.8))
L={k:v for k,v in dict(hockey=hockey,target=target,penalty=penalty,run=run,math=math_,word=word,connect=connect,pool=pool,carrom=carrom,chess=chess,play=play,reflex=reflex,xo=xo,memory=memory,basket=basket,tower=tower,block=block,ticket=ticket,pad=pad,versus=versus,trophy=trophy,gem=gem,crown=crown).items()}
for n,f in L.items():
    if only and n not in only: continue
    _M.clear(); sc=fresh(); f(); world(sc,(0.86,0.88,1),0.75); light(sc,"key",(3.2,-4.2,4.2),(0,0,0),2.4,620,(1,0.97,0.93)); light(sc,"fill",(-4,-3,0.5),(0,0,0),3,170,(0.80,0.80,1)); light(sc,"rim",(-2.4,3.4,3),(0,0,0),1.6,420,(0.72,0.6,1)); look(sc,"i-"+n,110,720,720,(1.7,-8.2,2.9),(0,0,0.02),84,True)
