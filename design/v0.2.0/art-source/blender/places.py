import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from toys import *; from toys import _M
V,Y,I,W,P,C,O,G,L="#7A22F2","#FFD91F","#1B1430","#F4F2FF","#FF4FA3","#22C7F2","#FF7A1F","#38D66B","#B9A7FF"
args=sys.argv[sys.argv.index("--")+1:]
def steps(n,r,z,h,mat,loc,inset=0.35): [cyl(r-i*inset,h,(loc[0],loc[1],loc[2]+z+h*(i+0.5)),mat,0.04,n=96) for i in range(n)]
def isle(loc,r,top,rock,seed=1,h=1.0):  # a floating piece of ground
    rnd=random.Random(seed); cyl(r,0.36,(loc[0],loc[1],loc[2]-0.18),top,0.12,n=96); m=48; k=9; V_=[];F=[]
    for j in range(k):
        t=j/(k-1); R=r*0.95*(1-t)**0.75+0.02
        for i in range(m): a=2*math.pi*i/m; q=1+0.16*math.sin(3*a+seed+t*3)+0.10*math.sin(7*a+seed*2-t*5); V_.append((loc[0]+R*q*math.cos(a),loc[1]+R*q*math.sin(a),loc[2]-0.34-t*r*1.05*h*(1+0.12*math.sin(5*a+seed))))
    for j in range(k-1):
        for i in range(m): F.append((j*m+i,j*m+(i+1)%m,(j+1)*m+(i+1)%m,(j+1)*m+i))
    o=mesh("rock",V_,F,rock); d=o.modifiers.new("d","DECIMATE"); d.ratio=0.22; o.data.polygons.foreach_set("use_smooth",[False]*len(o.data.polygons)); return o
def column(loc,h,r,mat,cap,M=None):
    cyl(r*1.45,h*0.07,(loc[0],loc[1],loc[2]+h*0.035),cap,0.03,M=M); cyl(r*1.45,h*0.07,(loc[0],loc[1],loc[2]+h*0.965),cap,0.03,M=M); o=cyl(r,h*0.88,(loc[0],loc[1],loc[2]+h*0.5),mat,0.02,M=M)
    for i in range(10): a=2*math.pi*i/10; cyl(r*0.13,h*0.80,(loc[0]+r*0.97*math.cos(a),loc[1]+r*0.97*math.sin(a),loc[2]+h*0.5),cap,0.01,n=16,M=M)
def tree(loc,s,leaf,trunk,seed=1):
    rnd=random.Random(seed); cyl(0.07*s,0.9*s,(loc[0],loc[1],loc[2]+0.45*s),trunk,0.01,n=24); [ball(r*s,(loc[0]+x*s,loc[1]+y*s,loc[2]+z*s),leaf) for x,y,z,r in ((0,0,1.15,0.46),(0.30,0.05,0.92,0.30),(-0.30,-0.05,0.98,0.33))]
def hoop(M,board,rim,post,s=1.0):
    M=M@Matrix.Scale(s,4); cyl(0.09,3.0,(0,0.55,1.5),post,0.02,M=M); rbox((0.12,0.6,0.12),(0,0.35,2.85),post,0.03,M=M); rbox((1.7,0.09,1.15),(0,0.05,3.15),board,0.06,M=M); rbox((0.62,0.05,0.44),(0,-0.01,3.02),rim,0.02,M=M); rbox((0.52,0.06,0.34),(0,-0.02,3.02),board,0.02,M=M); arc(0.36,0.035,rim,rot=(90,0,0),loc=(0,-0.42,2.80),M=M)
    for i in range(12):
        for q in (1,-1): rope("net",[M@Vector(((0.36-0.14*(k/7)**0.7)*math.cos(2*math.pi*i/12+q*k*0.10),-0.42+(0.36-0.14*(k/7)**0.7)*math.sin(2*math.pi*i/12+q*k*0.10),2.78-0.065*k)) for k in range(8)],0.012*s,vinyl(W),sides=6)
def chest(M,body,trim):
    rbox((1.5,1.0,0.7),(0,0,0.35),body,0.05,M=M); [rbox((0.14,1.06,0.76),(x,0,0.35),trim,0.03,M=M) for x in (-0.6,0,0.6)]; rbox((1.56,1.06,0.12),(0,0,0.70),trim,0.03,M=M); K=M@mat4((0,0.48,0.74),(-62,0,0)); 
    V_=[];F=[];n=20
    for x in (-0.75,0.75):
        for i in range(n+1): a=math.pi*i/n; V_.append((x,-0.5+0.5*math.cos(a),0.46*math.sin(a)))
    for i in range(n): F.append((i,i+1,n+1+i+1,n+1+i))
    F.append(tuple(range(n+1))); F.append(tuple(reversed(range(n+1,2*n+2)))); o=mesh("lid",V_,F,body); o.modifiers.new("s","SOLIDIFY").thickness=0.06; o.matrix_world=K
    for x in (-0.6,0,0.6): Q=[K@Vector((x,-0.5+0.53*math.cos(math.pi*i/24),0.49*math.sin(math.pi*i/24))) for i in range(25)]; ribbon("band",Q,[(q-K@Vector((x,-0.5,0))).normalized() for q in Q],0.14,0.05,trim)
    rnd=random.Random(3); g=gold()
    for i in range(130): a=rnd.random()*6.28; r=rnd.random()**0.5; cyl(0.10,0.028,(r*0.66*math.cos(a),r*0.42*math.sin(a),0.74+0.20*(1-r*r)+rnd.random()*0.05),g,0.008,(rnd.random()*70-35,rnd.random()*70-35,0),n=28,M=M)
    [crystal(0.10,0.15,vinyl(c,0.1,1,0.15),p,(20,14,30),M=M) for p,c in (((0.25,-0.18,1.02),P),((-0.30,-0.1,1.03),C),((0.02,-0.25,1.06),V))]
def coins(n,area,z,seed=2,r=0.10):
    rnd=random.Random(seed); g=gold()
    for i in range(n): x=area[0]+rnd.random()*(area[1]-area[0]); y=area[2]+rnd.random()*(area[3]-area[2]); cyl(r,0.028,(x,y,z+0.016),g,0.008,(rnd.random()*10,rnd.random()*10,0),n=28)
def blockpile(M,cells,s=0.6): [rbox((s*0.97,)*3,(x*s,y*s,(z+0.5)*s),vinyl(c),0.08,M=M) for x,y,z,c in cells]

def the_world():
    sc=fresh(); _M.clear(); floor=vinyl("#ECE9FF",0.35,0.5,0.03); white=vinyl(W,0.4,0.4,0.05); vi=vinyl(V); ye=vinyl(Y); li=vinyl(L); rock=vinyl("#8F7BE8",0.7,0.0,0.05); pink=vinyl(P); cyan=vinyl(C); ink=vinyl(I)
    cl=lift(principled("cloud",lin("#FBF7FF"),0.9,Subsurface_Weight=0.3,Subsurface_Scale=0.4),0.22)
    # the plaza you arrive on, with a path of violet inlays that leads to the monument
    cyl(7.0,0.5,(0,2.0,-0.25),floor,0.12,n=160); [arc(R,0.035,m,rot=(90,0,0),loc=(0,2,0.0),flat=0.5,n=240) for R,m in ((6.6,vi),(5.2,li),(3.1,vi))]; rbox((2.3,9.5,0.3),(0,-8.2,-0.17),floor,0.10); [rbox((0.10,9.3,0.05),(sx*0.95,-8.2,0.0),vi,0.02) for sx in (1,-1)]; [rbox((1.25,0.26,0.05),(0,-11.6+i*1.1,0.0),ye if i%3==0 else li,0.03) for i in range(8)]
    steps(3,2.5,0,0.24,white,(0,3.2,0),0.42)
    # the monument: the LUSH mark, two open rings round a crystal
    M=mat4((0,3.2,3.55)); arc(2.55,0.24,white,-148,148,M=M,n=220); arc(2.55,0.075,lamp("#8E3BFF",3.0),-146,146,loc=(0,-0.22,0),M=M,n=220); arc(1.55,0.19,vi,-150,150,M=M,n=200); crystal(0.62,0.92,vinyl(Y,0.12,1.0,0.35),(0,0,0),(0,0,30),M=M); [rbox((0.42,0.7,0.9),(sx*1.42,0,-2.35),white,0.10,M=M) for sx in (1,-1)]
    # pylons and trees round the plaza
    for sx in (1,-1):
        for (x,y,h) in ((4.2,-0.6,1.3),(5.5,2.2,1.9),(4.8,5.0,2.5)): rbox((0.5,0.5,h),(sx*x,y,h/2),white,0.10); rbox((0.52,0.52,0.10),(sx*x,y,h*0.80),vi,0.03); ball(0.22,(sx*x,y,h+0.30),lamp("#FFD91F",2.0))
        tree((sx*3.4,1.0,0),0.9,vinyl("#C9B4FF",0.6),ink,3); tree((sx*5.9,0.2,0),1.15,vinyl("#FFB3DA",0.6),ink,5)
    # treasure island on the left
    isle((-11.0,8,2.2),3.4,vinyl("#FFE58A",0.7),rock,1); gy=vinyl("#FFD257",0.6); gw=vinyl("#FFF0BF",0.6); steps(3,2.3,0,0.22,gw,(-11,8.3,2.2),0.4); [column((-11+x,8.3+y,2.86),2.2,0.20,gw,gy) for x,y in ((-1.05,-0.9),(1.05,-0.9),(-1.05,0.9),(1.05,0.9),(0,-1.25))][:0]; [column((-11+x,8.3+y,2.86),2.2,0.20,gw,gy) for x,y in ((-1.0,-0.8),(1.0,-0.8),(-1.0,0.8),(1.0,0.8))]; rbox((2.9,2.5,0.28),(-11,8.3,5.20),gy,0.06); shape(rounded([(-1.5,0),(0,0.95),(1.5,0)],0.08),2.2,gw,(-11,8.3,5.34),bev=0.06); crystal(0.38,0.55,vinyl(P,0.1,1,0.25),(-11,8.1,4.0)); chest(mat4((-9.2,5.9,2.2),(0,0,-24),(0.9,)*3),vinyl("#B0541E",0.6),gold()); tree((-13.3,7.0,2.2),1.2,vinyl(G,0.6),ink,2)
    # the court on the right
    isle((11.2,8,2.6),3.6,vinyl("#FF8A3D",0.55),rock,4); [arc(R,0.035,white,rot=(90,0,0),loc=(11.2,8,2.62),flat=0.6) for R in (1.1,3.1)]; hoop(mat4((12.4,9.6,2.6),(0,0,-32)),white,vinyl("#FF4B2E"),vi,1.15); ballb(0.55,(9.6,5.9,3.15)); ballb(0.36,(12.0,6.0,5.6))
    # puzzle towers behind left, race loop behind right
    isle((-6.6,20,6.6),3.0,li,rock,7); B=mat4((-6.6,19.4,6.6),(0,0,28)); blockpile(B,[(x,0,0,V) for x in (-2,-1,0,1,2)]+[(-2,0,1,Y),(-1,0,1,Y),(-2,0,2,Y),(-1,0,2,Y),(0,0,1,P),(1,0,1,P),(1,0,2,P),(1,0,3,P),(-1,0,3,C),(-1,0,4,C),(-2,0,3,C),(2,0,1,O),(2,0,2,O)],0.92)
    isle((8.8,22,7.4),3.0,vinyl("#C6F24A",0.6),rock,9)
    M=mat4((8.8,21.4,10.0),(0,0,30)); arc(2.15,0.62,ink,M=M,flat=0.18 if False else 1.0,n=200,sides=4); arc(2.15,0.64,vinyl("#D8FF3E",glowing=0.25),M=M,loc=(0,0,0),flat=0.10,n=200); rbox((0.9,0.42,0.26),(0,0,-1.42),pink,0.10,M=M); [cyl(0.15,0.12,(x,y,-1.55),ink,0.03,(90,0,0),n=32,M=M) for x in (-0.28,0.28) for y in (-0.24,0.24)]
    # far islands, clouds, small things in the air
    isle((-19,30,10),2.4,pink,rock,11); arc(1.6,0.3,cyan,0,360,loc=(-19,29.6,12.2),rot=(0,0,24)); isle((19.5,30,11.5),2.6,cyan,rock,12); crystal(0.9,1.5,vinyl(P,0.1,1,0.2),(19.5,29.6,14.0)); isle((0,36,12.5),2.8,ye,rock,13); shape(rounded(star(1.5,0.72),0.18),0.6,vi,(0,35.4,15.2),bev=0.14)
    rnd=random.Random(8)
    for i,(x,y,z,s) in enumerate(((-9.0,4.6,-1.7,4.2),(9.4,4.4,-1.7,4.4),(-15.5,11,-0.8,5.5),(15.8,11.5,-0.4,5.8),(-4.5,13,0.0,4.6),(5.0,14,0.4,4.8),(0,24,3.0,6.5),(-13.0,26,5.6,6.0),(13.6,27,6.2,6.2),(-24,34,9.0,7.2),(24.5,35,9.4,7.5),(-3.2,40,17.5,4.0),(9.5,42,20,4.5),(-15,40,20,5))): cloud((x,y,z),s,i+3,cl,0.55)
    for i in range(26):
        a=rnd.random(); x=(rnd.random()*2-1)*13; y=1+rnd.random()*15; z=4.5+rnd.random()*8
        if abs(x)<3.4 and y<6: continue
        c=rnd.choice((V,Y,P,C,L)); k=i%4; s=0.13+rnd.random()*0.17
        if k==0: rbox((s*1.6,)*3,(x,y,z),vinyl(c),s*0.3,(rnd.random()*90,rnd.random()*90,rnd.random()*90))
        elif k==1: ball(s,(x,y,z),vinyl(c))
        elif k==2: arc(s*1.2,s*0.42,vinyl(c),loc=(x,y,z),rot=(rnd.random()*60,rnd.random()*60,rnd.random()*60),n=60)
        else: crystal(s,s*1.5,vinyl(c,0.12,1,0.15),(x,y,z),(rnd.random()*30,rnd.random()*30,0))
    backdrop(sc,"#8F9BF2","#FBEAFB",1.0,mid="#C9C4FA"); sun(sc,(44,14,-34),3.0,(1,0.94,0.86),7); sun(sc,(62,0,150),0.8,(0.72,0.66,1),30)
    return sc
def the_hunt():
    sc=fresh(); _M.clear(); a=vinyl("#FFDA2E",0.6,0.1,0.10); b=vinyl("#FFE568",0.65,0.1,0.10); d=vinyl("#F7BE12",0.6,0.1,0.08); e=vinyl("#FFF6CC",0.6,0.1,0.08); vi=vinyl(V)
    rbox((40,30,1),(0,6,-0.5),b,0.05); [rbox((9.6-i*0.9,1.0,0.30),(3.6,3.6+i*0.72,0.15+i*0.30),e if i%2 else a,0.05) for i in range(6)]
    rbox((12,0.8,9),(3.6,9.2,5.0),a,0.1); rbox((3.5,0.9,5.2),(3.6,8.75,4.2),d,0.2); M=mat4((3.6,8.3,4.25)); cyl(1.55,0.5,(0,0,0.55),e,0.08,(90,0,0),M=M); arc(1.18,0.12,vi,-148,148,loc=(0,-0.30,0.55),M=M); arc(0.72,0.09,lamp("#FF7A1F",2.5),-150,150,loc=(0,-0.30,0.55),M=M); crystal(0.30,0.44,vinyl(P,0.1,1,0.3),(0,-0.36,0.55),M=M)
    for x in (-1.4,0.9,6.3,8.6): column((x,7.0,1.8),6.0,0.42,e,d)
    rbox((13,1.6,0.8),(3.6,7.2,8.2),d,0.10); rbox((12.2,1.2,0.5),(3.6,7.2,8.85),e,0.08)
    for i,(x,y,z,r) in enumerate(((-7.5,9,0,3.2),(-11,11,0,5.2),(12.5,9.5,0,3.6),(-3.8,13,0,6.5))): rbox((3.2,2.4,r*2),(x,y,r),(a,d,a,b)[i],0.15,(0,0,8*i)); rbox((3.5,2.7,0.5),(x,y,r*2),e,0.08,(0,0,8*i))
    chest(mat4((6.6,0.6,0),(0,0,-26),(1.55,)*3),vinyl(V,0.5),gold()); coins(90,(3.6,9.0,-2.2,0.0),0,2,0.13); coins(30,(-2.0,3.0,-1.8,1.5),0,5,0.12)
    for x,y,s in ((-6.0,4.2,1.7),(10.6,3.6,1.5)):  # stone jars
        lathe("jar",[(0.0001,0),(0.34,0),(0.62,0.40),(0.66,0.75),(0.44,1.10),(0.34,1.22),(0.42,1.34),(0.36,1.36),(0.26,1.2),(0.0001,1.1)],d,64,mat4((x,y,0),(0,0,0),(s,s,s))); arc(0.655*s,0.04*s,vi,rot=(90,0,0),loc=(x,y,0.66*s))
    for i in range(3): rbox((1.5-i*0.2,)*3,(-4.4+i*0.35,2.0+i*1.2,0.75-i*0.1),(e,a,d)[i],0.09,(0,0,20+i*25))
    lf=vinyl("#1FB46A",0.5)
    for (x,y,s,q) in ((-8.6,5.4,1.0,1),(11.8,6.0,1.15,4)):   # palms
        P_=[Vector((x+0.5*math.sin(t*1.4)*s,y,t*5.2*s)) for t in np.linspace(0,1,20)]; rope("trunk",P_,0.20*s,d,prof=None,sides=14); top=P_[-1]
        for i in range(9):
            an=2*math.pi*i/9+q; Q=[top+Vector((math.cos(an)*r,math.sin(an)*r,0.5*math.sin(r*1.1)-0.26*r*r))*s for r in np.linspace(0.05,2.3,16)]; ribbon("leaf",Q,[Vector((0,0,1))]*16,0.42*s,0.04,lf)
    backdrop(sc,"#FFF0A0","#FFFBE8",1.0,mid="#FFF6C4"); sun(sc,(48,10,-40),3.0,(1,0.97,0.93),4); sun(sc,(60,0,140),0.7,(0.85,0.75,1),30); return sc
def the_escape():
    sc=fresh(); _M.clear(); a=vinyl("#6D24E4",0.55,0.2,0.06); b=vinyl("#8E4DFF",0.55,0.2,0.07); d=vinyl("#4413A8",0.5,0.3,0.05); e=vinyl("#CFC2FF",0.45,0.3,0.05); cy=lamp("#22D3FF",3.5); ink=vinyl("#1E0F5C",0.4,0.5,0.02)
    rbox((40,30,1),(0,6,-0.5),d,0.05); [rbox((1.92,1.92,0.10),(-14+i*2,-3+j*2,0.02),(a if (i+j)%2 else d),0.05) for i in range(15) for j in range(7)]
    rbox((40,1,14),(0,10.4,7),a,0.1); [rbox((0.5,0.5,14),(x,9.8,7),b,0.12) for x in (-12,-7.5,-3,8.6,13)]; [rbox((40,0.6,0.35),(0,9.75,z),b,0.10) for z in (0.6,7.4)]
    # the round vault door, open a little, light behind it
    M=mat4((3.4,9.6,3.6)); cyl(3.3,0.8,(0,0,0),ink,0.12,(90,0,0),n=128,M=M); arc(3.35,0.36,e,M=M,loc=(0,-0.35,0),n=200); arc(2.95,0.06,cy,M=M,loc=(0,-0.62,0),n=200); cyl(2.85,0.3,(0,-0.40,0),lamp("#8FEAFF",2.2),0.02,(90,0,0),n=128,M=M)
    D=M@mat4((-3.0,-0.8,0),(0,0,-52))@mat4((2.85,0,0)); cyl(2.75,0.62,(0,0,0),b,0.12,(90,0,0),n=128,M=D); cyl(2.1,0.2,(0,-0.36,0),d,0.06,(90,0,0),n=128,M=D); arc(1.15,0.16,vinyl(Y),M=D,loc=(0,-0.72,0)); [rbox((0.20,0.20,2.3),(0,-0.72,0),vinyl(Y),0.08,(0,q,0),M=D) for q in (0,60,120)]; cyl(0.34,0.5,(0,-0.72,0),e,0.08,(90,0,0),M=D); [cyl(0.17,0.16,(2.42*math.cos(math.pi*i/6),-0.36,2.42*math.sin(math.pi*i/6)),e,0.04,(90,0,0),n=32,M=D) for i in range(12)]
    # gears, lasers, lock cubes, doors
    def gear(R,loc,mat,rot=0,n=12):
        M=mat4(loc,(0,rot,0)); cyl(R,0.35,(0,0,0),mat,0.06,(90,0,0),M=M); [rbox((R*0.30,0.34,R*0.34),(R*1.08*math.sin(2*math.pi*i/n),0,R*1.08*math.cos(2*math.pi*i/n)),mat,0.05,(0,360*i/n,0),M=M) for i in range(n)]; cyl(R*0.62,0.12,(0,-0.18,0),d,0.03,(90,0,0),M=M); cyl(R*0.26,0.5,(0,-0.1,0),vinyl(Y),0.05,(90,0,0),M=M)
    gear(1.5,(-6.2,9.3,5.6),e,8); gear(1.0,(-4.05,9.3,4.2),b,20,10); gear(0.8,(10.4,9.3,6.0),e,5,10); gear(1.25,(12.0,9.3,4.5),b,0)
    for (p,q) in (((-9,8.5,1.2),(-1.0,1.0,3.0)),((-9,8.5,2.2),(0.0,2.0,0.9)),((13,8.5,0.9),(7.4,-1.0,2.8)),((13,8.5,2.4),(8.6,0.0,0.7))): rope("laser",[Vector(p).lerp(Vector(q),t) for t in np.linspace(0,1,8)],0.028,lamp("#FF3D9A",5.0),sides=10); [ball(0.14,x,e) for x in (p,q)]
    def lockcube(loc,s,rot,c):
        M=mat4(loc,rot); rbox((s,)*3,(0,0,0),c,s*0.10,M=M); [arc(s*0.30,s*0.035,cy,loc=(0,-s*0.51,s*0.06),M=M),cyl(s*0.09,s*0.05,(0,-s*0.51,s*0.10),cy,0.005,(90,0,0),M=M),rbox((s*0.08,s*0.05,s*0.24),(0,-s*0.51,-s*0.04),cy,0.005,M=M)]
    lockcube((6.8,2.2,0.95),1.8,(0,0,-22),ink); lockcube((8.8,3.6,0.75),1.4,(0,0,14),b); lockcube((7.3,2.7,2.4),1.0,(0,0,18),vinyl(Y)); lockcube((-5.2,4.8,0.8),1.5,(0,0,26),ink); lockcube((-7.4,3.0,3.8),0.9,(24,18,30),b); lockcube((0.4,5.0,6.3),0.7,(20,-14,24),vinyl(P))
    K=mat4((9.6,1.0,4.2),(10,-24,-20),(1.25,)*3); arc(0.42,0.12,vinyl(Y,0.2,0.9),M=K,loc=(0,0,0.7)); rbox((0.20,0.18,1.35),(0,0,-0.30),vinyl(Y,0.2,0.9),0.06,M=K); [rbox((0.40,0.18,0.17),(0.22,0,z),vinyl(Y,0.2,0.9),0.05,M=K) for z in (-0.55,-0.86)]
    backdrop(sc,"#8A5CFF","#C9B4FF",0.8); light(sc,"door",(4.6,7.2,4.0),(0,-4,1.0),2.5,900,(0.5,0.9,1)); sun(sc,(50,12,-34),2.0,(1,0.92,1),6); sun(sc,(58,0,40),1.1,(0.75,0.6,1),20); return sc
def the_clash():
    sc=fresh(); _M.clear(); a=vinyl("#FF5A36",0.55,0.2,0.05); b=vinyl("#FF8A4C",0.55,0.2,0.06); d=vinyl("#E8321F",0.5,0.2,0.04); e=vinyl("#FFE3D1",0.45,0.3,0.05); w=vinyl(W); pk=vinyl(P); vi=vinyl(V)
    rbox((44,34,1),(0,6,-0.5),b,0.05); cyl(5.6,0.16,(2.4,2.0,0.03),a,0.05,n=160); [arc(R,0.07,w,rot=(90,0,0),loc=(2.4,2.0,0.12),flat=0.4,n=220) for R in (5.3,1.7)]; rbox((11.0,0.14,0.05),(2.4,2.0,0.12),w,0.02)
    for i in range(6): arc(11.5+i*1.1,0.62,(d,a,b,a,d,b)[i],-70,70,loc=(2.4,1.0,0.7+i*0.95),rot=(-90,0,0),flat=1.0,n=120,caps=False)
    rnd=random.Random(5)
    for i in range(6):     # the crowd: simple round figures on the stands
        R=11.5+i*1.1; n=int(R*2.6)
        for j in range(n):
            t=math.radians(-66+132*j/(n-1)+rnd.random()*2); c=rnd.choice(("#FFD91F","#FFB38A","#7A22F2","#FF4FA3","#FFE3D1","#FF7A1F","#22C7F2")); x,y,z=2.4+R*math.sin(t),1.0+R*math.cos(t),1.3+i*0.95+rnd.random()*0.18; ball(0.24,(x,y,z+0.52),vinyl(c)); ball(0.31,(x,y,z+0.02),vinyl(c),scale=(1,1,1.15))
    [(cyl(0.18,9.5,(x,9.0,4.7),e,0.05),[rbox((0.9,0.3,0.62),(x+(k-1)*1.0,8.7,9.2+q*0.72),lamp("#FFF6DC",5.0),0.08) for k in range(3) for q in range(2)]) for x in (-7.6,12.4)]
    hoop(mat4((8.6,4.4,0),(0,0,-34)),w,vi,e,1.75); ballb(0.75,(6.2,-0.2,0.80),rot=(30,20,10)); ballb(0.50,(5.6,2.4,5.2))
    X=mat4((-3.4,6.2,1.6),(0,0,18)); [rbox((0.62,0.7,3.7),(0,0,0.2),vi,0.24,(0,q,0),M=X) for q in (45,-45)]; arc(1.35,0.40,vinyl(Y),loc=(0.7,7.6,1.75),rot=(0,0,-10)); 
    B=mat4((10.6,0.8,0.0),(0,0,-24)); blockpile(B,[(0,0,0,V),(1,0,0,V),(2,0,0,V),(1,0,1,Y),(2,0,1,Y),(2,0,2,C),(0,0,1,P)],0.95)
    B=mat4((-6.4,2.4,0.0),(0,0,22)); blockpile(B,[(0,0,0,Y),(1,0,0,Y),(0,0,1,P),(0,0,2,P),(1,0,1,C)],0.85)
    for i in range(60):    # confetti
        c=rnd.choice((Y,V,P,C,W)); rbox((0.16,0.03,0.26),(-7+rnd.random()*19,-1+rnd.random()*8,3+rnd.random()*7),vinyl(c),0.01,(rnd.random()*180,rnd.random()*180,rnd.random()*180))
    backdrop(sc,"#FFB08C","#FFF0E2",1.05,mid="#FFD2B8"); sun(sc,(46,10,-36),2.9,(1,0.93,0.84),5); sun(sc,(60,0,140),0.8,(1,0.6,0.85),30); return sc
q=int(args[1]) if len(args)>1 else 40; s=float(args[2]) if len(args)>2 else 0.5; S=lambda w,h:(int(w*s),int(h*s))
if args[0]=="world":
    sc=the_world(); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,"world.blend"),compress=True)
    look(sc,"world",q,*S(2560,1440),(0,-15.5,2.5),(0,3.2,3.7),30); look(sc,"world-tall",q,*S(1200,2160),(0,-17.5,2.9),(0,3.2,5.6),31)
else:
    sc={"hunt":the_hunt,"escape":the_escape,"clash":the_clash}[args[0]](); look(sc,"p-"+args[0],q,*S(2080,1200),(0,-12.5,3.0),(1.2,4.0,3.3),31); look(sc,"pt-"+args[0],q,*S(1080,1440),(1.2,-14.5,3.0),(3.6,4.0,3.7),34)
