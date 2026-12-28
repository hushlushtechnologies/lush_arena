import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hero import *
sc=bpy.context.scene
def bob(f,B):
    K=f.k; m=hair("hairmat",(0.50,0.47,0.62),(0.90,0.90,0.98),streak=(0.42,0.24,0.85),rough=0.34)
    hl=lambda a,s:float(f.F((0,0,np.interp(a,[0,25,50,75,95,120,180],[1.785,1.780,1.755,1.690,1.640,1.62,1.62])))[2])
    def st(p,n,phi,h,rnd):
        a=abs(phi); top=float(np.clip((p.z-f.F((0,0,1.70))[2])/(0.12*K),0,1)); front=float(np.clip(1-a/70,0,1)); side=Vector((1 if phi>-16 else -1,0,0)); U=Vector((0,0,1)); back=Vector((0,1,0))
        s=n*0.55+side*(0.75*front+0.2)+U*0.45*front*top; e=side*(0.50*front)-U*(0.85+0.5*(1-top))+n*(0.22*front-0.12)-back*0.25*front; return s.normalized(),e.normalized(),(0.15+0.045*top)*K,1.0+0.25*top
    lockhair(f,B,m,st,hl,n=210,w=0.027*K,th=0.011*K,seed=11,minD=0.021*K,streak=0.20,jit=0.22,steps=13); lockhair(f,B,m,st,hl,n=50,seed=5,minD=0.034*K,w=0.007*K,th=0.004*K,name="fly",lift0=0.014,jit=0.6,sides=8,groove=0.05,streak=0.4,sub=2)
f=person("nova",head=1.0,body=0.92,hs=1.30,skinc=((0.60,0.315,0.205),(0.66,0.17,0.115),(0.62,0.115,0.105),0.0),face=dict(low=0.90,nose=0.78,nosez=0.86,jaw=0.016,mouth=0.80,lipfull=0.86,smile=0.015,cheek=0.010,chin=0.014,eyes=1.30,smirk=0.006,eyetilt=0.006,ear=0.80),eye=dict(inner=(0.10,0.50,0.75),outer=(0.030,0.095,0.42)),brow=dict(l=(0.074,0.094,0.102,0.084),r=(0.068,0.085,0.093,0.077),col=(0.30,0.27,0.40),thick=0.0056,n=130,L=0.022),hair_=bob,lash=1.55,lipw=1.0)
A=f.A; rot(A,"hips","Z",12); rot(A,"spine","X",2); rot(A,"spine","Y",3); rot(A,"chest","Z",4); rot(A,"chest","Y",-5); rot(A,"neck","Z",-8); rot(A,"head","Z",-8); rot(A,"head","Y",5); rot(A,"head","X",3)
reach(A,"R",(-0.255,-0.30,1.10),(-0.55,0.16,0.85)); orient(A,"R",(-0.10,-1,0.16),(-0.12,0.1,-1)); curl(A,"R",14)
reach(A,"L",(0.215,-0.02,0.93),(0.70,0.25,1.05)); orient(A,"L",(-0.50,-0.50,-0.60),(0.8,-0.4,0.3)); curl(A,"L",40)
rot(A,"legL","Y",-7); rot(A,"legL","Z",-6); rot(A,"legR","X",-6); rot(A,"shinR","X",10)
posed(f,lambda c:False)
navy=cloth("navy",(0.040,0.052,0.330),(0.020,0.026,0.20),weave=800,rough=0.7,sheen=0.3); lift(navy,0.05); violet=cloth("violet",(0.34,0.10,0.86),(0.22,0.05,0.62),weave=800,rough=0.7); lift(violet,0.08); ink=cloth("ink",(0.030,0.030,0.055),(0.016,0.016,0.034),weave=900); rib=cloth("rib",(0.026,0.032,0.21),(0.014,0.018,0.13),weave=420,sheen=0.05); lift(rib,0.04); cy=glow("cyan",(0.015,0.50,1.0),1.25); steel=metal("steel",(0.62,0.64,0.72),0.25); wht=principled("wht",(0.80,0.80,0.85),0.5); dark=leather("darkleather",(0.028,0.026,0.045),(0.10,0.10,0.16),0.45)
jacket=garment(f,"jacket",(259,260,263,262,6,258),lambda c:(c[2]>0.955 if abs(c[0])>0.33 else c[2]>0.90) and c[2]<1.43,off=lambda c:0.024 if abs(c[0])>0.2 else 0.026,smoothit=16,mat=navy); drape(f,jacket,frames=28,shrink=-0.17,stiff=5,bend=0.45,mass=0.35,dist=0.006); solid(jacket,0.006,sub=1); Bj=hbvh(jacket); Bb=fullbvh(f)
pants=garment(f,"pants",(258,256,257),lambda c:0.115<c[2]<1.0,off=lambda c:0.010+0.024*float(np.clip((0.95-c[2])/0.25,0,1))*float(np.clip((c[2]-0.115)/0.10,0.0,1)),smoothit=12,mat=ink); drape(f,pants,frames=28,shrink=-0.17,stiff=5,bend=0.35,gravity=1.5); solid(pants,0.004,sub=1); Bp=hbvh(pants)
# waistband, cuffs and collar in ribbed knit
zc=part(f,258); top=f.v[f.S[258]][:,2].max(); P,Q=belt([Bj],(zc[0],zc[1],top-0.125),(2,-3),0.001,far=0.20); ribbon("hem",P,Q,0.050,0.010,rib,closed=True)
for sx in (1,-1):
    a,b=limb(f,(262,),sx,1.02,0.965); cuffring(Bj,b,b-a,0.040,0.009,rib,0.0,0.14); a,b=limb(f,(257,),sx,0.24,0.135); cuffring(Bp,b,b-a,0.036,0.007,rib,0.0,0.100 if LIVE else 0.16)
C=(0,0.02,1.18); cx=float(np.median(f.v[f.S[259]][:,0])); fr=f.v[f.S[259]]
line=[(cx+0.006,-0.25,1.40),(cx+0.004,-0.25,1.30),(cx,-0.25,1.18),(cx-0.004,-0.25,1.06),(cx-0.006,-0.25,top-0.10)]; zipper([Bj],C,line,violet,steel,cy)
# glowing seams: chest, sleeves
for sx in (1,-1):
    p,q=over([Bj],C,[(cx+sx*0.030,-0.25,1.385),(cx+sx*0.055,-0.24,1.30),(cx+sx*0.115,-0.20,1.235),(cx+sx*0.170,-0.10,1.215)],0.001,50); ribbon("glowline",p,q,0.0085,0.0026,cy)
    a,b=limb(f,(260,263,262),sx,1.30,1.13); c,d=limb(f,(262,),sx,1.12,0.985); pp=[];qq=[]
    for A_,B_,n in ((a,b,22),(c,d,20)):
        ax=(B_-A_).normalized(); out=Vector((sx*0.55,-0.75,0.30)); out=(out-ax*out.dot(ax)).normalized()
        for i in range(n): h=cast([Bj],A_.lerp(B_,i/(n-1)),out,0.16); 
        for i in range(n):
            h=cast([Bj],A_.lerp(B_,i/(n-1)),out,0.16)
            if h: pp.append(h[0]+out*0.001); qq.append(h[1])
    for _ in range(5): pp=[pp[0]]+[(pp[i-1]+pp[i]*2+pp[i+1])/4 for i in range(1,len(pp)-1)]+[pp[-1]]
    ribbon("glowsleeve",pp,qq,0.0085,0.0028,cy); ribbon("sleeveband",[p-q*0.0012 for p,q in zip(pp,qq)],qq,0.026,0.0022,violet)
    a,b=limb(f,(256,),sx,0.72,0.62); m_=(a+b)/2
    if sx>0:
        for z_ in (0.0,-0.052): p2,q2=belt([Bp],m_+Vector((0,0,z_)),(0,5),0.002,72,far=0.108 if LIVE else 0.13); ribbon("thigh",p2,q2,0.020,0.004,dark,closed=True); buckle(frame_at(p2,q2,14/72),0.030,0.026,steel,0.0026,0.007)
# cross strap with a clip
p,q=over([Bj],C,[(0.115,0.16,1.36),(0.120,0.02,1.46),(0.095,-0.12,1.37),(0.030,-0.2,1.24),(-0.06,-0.2,1.10),(-0.15,-0.12,0.99),(-0.17,0.02,0.96),(-0.12,0.15,1.03),(-0.02,0.20,1.16),(0.07,0.20,1.28),(0.115,0.16,1.36)],0.004,130); ribbon("strap",p,q,0.034,0.005,dark); stitches("st",p[4:-4],q[4:-4],0.026,violet,lift=0.006); M=frame_at(p,q,0.33); box("clip",(0.052,0.040,0.012),steel,0.005,3,M@Matrix.Translation((0,0,0.010))); box("cliplight",(0.030,0.007,0.004),cy,0.002,2,M@Matrix.Translation((0,0,0.0175)))
hood(f,navy,rib,violet,R=(0.288,0.290,0.292),y0=-0.085,open_=140,amp=0.022,drop=0.13)
nk=f.v[f.S[6]]; nc=Vector(nk.mean(0)); nc.z=float(np.percentile(nk[:,2],18)); s=scarf((nc.x,nc.y+0.006,nc.z-0.006),(0.0,-0.24,1),navy,rings=((0.112,0.0,0.044),),seed=4,flat=0.55,wob=0.006)
for sx in (1,-1):
    a=Vector((nc.x+sx*0.050,nc.y-0.130,nc.z-0.030)); h=over([Bj],C,[a,(a.x+sx*0.012,a.y-0.02,a.z-0.07),(a.x+sx*0.010,a.y-0.02,a.z-0.15)],0.004,20)[0]; rope("cord",h,0.0042,wht,sides=10); lathe("cordend",[(0.0,-0.024),(0.0062,-0.024),(0.0068,-0.004),(0.005,0.0)],steel,20,Matrix.Translation(h[-1]))
# gloves
gl=garment(f,"gloves",(273,262,359,278,277,280,281),lambda c:c[2]<0.96,off=0.0045,smoothit=1,mat=dark,minoff=0.003,bvh=Bb); solid(gl,0.003,sub=2)
for sx in (1,-1): shoe(f,sx,wht,wht,violet,cy,high=0.050,big=1.04)
# the lock cube above the open hand
pm=(part(f,273,-1)*0.45+part(f,279,-1)*0.55); cc=Vector(pm)+Vector((-0.004,-0.005,0.155)); M=Matrix.Translation(cc)@Matrix.Rotation(0.6,4,"Z")@Matrix.Rotation(0.62,4,"X"); a=0.105
box("cubecore",(a*0.80,)*3,glow("core",(0.20,0.10,0.90),1.2),0.010,3,M); g=box("cubeglass",(a,)*3,cornea("cubeglass"),0.012,4,M); g.visible_shadow=False
for ax in range(3):
    for s in (1,-1):
        for t in (1,-1):
            p=[0,0,0]; q=[0,0,0]; o1,o2=[k for k in range(3) if k!=ax]; p[ax]=-a/2*0.86; q[ax]=a/2*0.86; p[o1]=q[o1]=s*a/2; p[o2]=q[o2]=t*a/2; rope("edge",[M@Vector(p),M@Vector([(x+y)/2 for x,y in zip(p,q)]),M@Vector(q)],0.0042,cy,sides=8)
for f_ in ((0,0,1),(0,0,-1),(1,0,0),(-1,0,0),(0,1,0),(0,-1,0)):
    R=Vector(f_).to_track_quat("Z","Y").to_matrix().to_4x4(); W=M@R@Matrix.Translation((0,0,a*0.44)); torus("keyring",0.017,0.0036,(0,0,0),(0,0,0),cy,32,8).matrix_world=W@Matrix.Translation((0,0.006,0)); box("keyslot",(0.008,0.030,0.004),cy,0.002,2,W@Matrix.Translation((0,-0.016,0)))
for r,t,u in ((0.105,0.30,0.1),(0.122,-0.35,0.5)): torus("halo",r,0.0020,cc,(t,u,0),cy,96,8)
pl=bpy.data.lights.new("lamp","POINT"); pl.energy=1.6; pl.color=(0.25,0.70,1.0); pl.shadow_soft_size=0.06; po=bpy.data.objects.new("lamp",pl); po.location=cc; sc.collection.objects.link(po)
finish(f)
