import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hero import *
sc=bpy.context.scene
def curls(f,B):
    K=f.k; m=hair("hairmat",(0.012,0.008,0.007),(0.050,0.028,0.018),streak=(0.10,0.050,0.028)); rnd=random.Random(3); T=Tubes(); C=Vector((0,0.0,f.eye[2]+0.03)); roots=[]; tries=0
    hl=lambda a:float(f.F((0,0,np.interp(a,[0,30,55,75,95,120,180],[1.765,1.760,1.735,1.690,1.665,1.60,1.50])))[2])
    while len(roots)<330 and tries<60000:
        tries+=1; d=Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1)+0.35)).normalized(); r=B.ray_cast(C+d*0.6,-d); p,n=r[0],r[1]
        if p is None: continue
        phi=abs(math.degrees(math.atan2(p.x,-(p.y))))
        if p.z<hl(phi) or any((p-q[0]).length<0.0165*K for q in roots): continue
        roots.append((p,n,phi))
    for i,(p,n,phi) in enumerate(roots):   # short twists: small springs
        top=float(np.clip((p.z-f.F((0,0,1.70))[2])/(0.10*K),0,1)); L=(0.022+0.046*top)*K*(0.8+0.4*rnd.random()); d=(n+Vector((rnd.gauss(0,0.22),rnd.gauss(0,0.22)-0.10*top,0.35*top))).normalized(); x=d.orthogonal().normalized(); y=d.cross(x); a0=rnd.random()*6.28; r=0.0062*K; P=[]; N_=22
        for s in range(N_): t=s/(N_-1); a=a0+t*(2.2+2.6*top)*2*math.pi*0.8; P.append(p-n*0.004+d*L*t+(x*math.cos(a)+y*math.sin(a))*r*(0.5+0.5*min(1,t*3))+Vector((0,0,-0.25*L*t*t*top)))
        T.add(P,n,0.0078*K,0.0078*K,prof=lambda t:min(1,0.7+t)*(1-t**5)**0.5+0.02,sides=9,att=rnd.random()*0.5,seed=i)
    T.build("hair",m)
f=person("blaze",head=0.38,body=0.0,hs=1.40,skinc=((0.150,0.058,0.030),(0.23,0.055,0.032),(0.17,0.050,0.038),0.0),face=dict(nose=0.94,nosez=0.90,mouth=0.98,smile=0.025,cheek=0.014,lipfull=0.86,jaw=0.004,chin=0.004,ear=0.86,eyes=1.20,smirk=0.004),eye=dict(inner=(0.34,0.12,0.018),outer=(0.075,0.026,0.008)),brow=dict(l=(0.070,0.088,0.094,0.072),r=(0.066,0.082,0.088,0.068),col=(0.010,0.006,0.005),thick=0.0074,n=170,L=0.022),hair_=curls)
A=f.A; rot(A,"hips","Z",8); rot(A,"spine","X",3); rot(A,"chest","Z",6); rot(A,"chest","Y",5); rot(A,"neck","Z",-6); rot(A,"head","Z",-10); rot(A,"head","Y",-6)
rot(A,"clavR","Y",8); reach(A,"R",(-0.46,-0.24,1.50),(-0.62,0.02,1.0)); orient(A,"R",(-0.10,-0.14,1),(-0.2,1,0.1)); curl(A,"R",68,("middle","ring","pinky")); curl(A,"R",6,("index",))
reach(A,"L",(0.245,-0.045,1.005),(0.75,0.22,1.10)); orient(A,"L",(-0.55,-0.45,-0.55),(0.7,-0.5,0.4)); curl(A,"L",42)
rot(A,"legR","Y",7); rot(A,"legR","Z",-12); rot(A,"legL","Y",-4); rot(A,"legL","X",-10); rot(A,"shinL","X",14)
posed(f,lambda c:(abs(c[0])>0.135 and c[2]>0.9) or c[2]<0.62 or c[2]>1.27)
red=cloth("red",(0.78,0.055,0.020),(0.55,0.030,0.012),weave=700,rough=0.62,sheen=0.2); lift(red,0.06); white=cloth("white",(0.80,0.78,0.76),(0.66,0.65,0.66),weave=900); black=cloth("black",(0.022,0.020,0.030),(0.012,0.011,0.018),weave=900); gold=principled("gold",(1.0,0.56,0.03),0.55); lift(gold,0.12); rub=principled("rub",(0.80,0.79,0.80),0.6); wl=principled("wl",(0.86,0.85,0.85),0.85)
# jersey, shorts, compression shorts
nk=lambda c:0.062+0.02*float(np.clip((1.43-c[2])/0.05,0,1))
def jk(c):
    x=abs(c[0])
    if c[2]<0.86: return False
    if c[2]>1.245 and x>0.150: return False
    if x>0.21: return False
    if c[2]>1.36 and x<0.070 and c[1]<0.02: return False
    if c[2]>1.425: return False
    return True
jersey=garment(f,"jersey",(259,260,258,6),jk,off=lambda c:0.014+0.020*float(np.clip((1.12-c[2])/0.2,0,1)),smoothit=10,mat=red); calm(jersey,10,2); drape(f,jersey,frames=24,shrink=-0.10,stiff=6,bend=0.25,pin=lambda v:0.0); solid(jersey,0.0035,sub=1); jr=rimline(jersey,0.0045,20,sm=22)
for i,(p,q) in enumerate(jr): ribbon("trim",p,q,0.016,0.0035,white,closed=True); 
shorts=garment(f,"shorts",(258,256),lambda c:c[2]>0.56 and c[2]<1.0,off=lambda c:0.014+0.050*float(np.clip((0.95-c[2])/0.36,0,1)),smoothit=16,mat=red); drape(f,shorts,frames=24,shrink=-0.10,stiff=5,bend=0.25,gravity=1.4); solid(shorts,0.0035,sub=1)
for p,q in rimline(shorts,0.006,20,sm=22):
    if sum(x.z for x in p)/len(p)<0.8: ribbon("trim",p,q,0.022,0.0035,white,closed=True)
leg=garment(f,"tights",(256,257),lambda c:0.40<c[2]<0.70,off=0.004,smoothit=2,mat=black,minoff=0.003); solid(leg,0.002,sub=2)
Bj=hbvh(jersey); Bs=hbvh(shorts)
# emblem: a ring with a play sign, raised on the chest
def patch(P2,bvh,c0,sx,sy,th,mat,name="patch"):   # flat outline pressed on the chest
    V=[];F=[]; n=len(P2); fr=[]
    for (x,y) in P2:
        h=bvh.ray_cast(Vector((c0[0]+x*sx,-0.7,c0[2]+y*sy)),Vector((0,1,0))); fr.append((h[0],h[1]))
    return fr
def strokes(lines,bvh,c0,s,w,mat):
    for L in lines:
        pts=[]; ns=[]
        for x,y in L:
            h=bvh.ray_cast(Vector((c0[0]+x*s,-0.7,c0[1]+y*s)),Vector((0,1,0)))
            if h[0] is None: continue
            pts.append(h[0]+h[1]*0.0005); ns.append(h[1])
        if len(pts)>2: ribbon("sign",pts,ns,w,0.0022,mat,closed=(Vector(L[0])-Vector(L[-1])).length<1e-6 if False else False)
cz=f.v[f.S[259]]; c0=(float(np.median(f.v[f.S[259]][:,0]))-0.004,1.225); circ=[(math.cos(t),math.sin(t)) for t in np.linspace(0,2*math.pi,50)]; strokes([circ],Bj,c0,0.056,0.010,gold); tri=[(-0.32,0.55),(-0.32,-0.55),(0.60,0.0),(-0.32,0.55),(-0.32,0.2)]; strokes([[(np.interp(t,range(5),[p[0] for p in tri]),np.interp(t,range(5),[p[1] for p in tri])) for t in np.linspace(0,3.4,30)]],Bj,c0,0.048,0.010,gold)
# headband, wristbands, socks, shoes
K=f.k; P=[];Q=[]; hb=f.headbvh; C=Vector(f.F((0,0.0,1.745)))
for i in range(72): a=2*math.pi*i/72; d=Vector((math.sin(a),-math.cos(a),0)); up=0.022*math.cos(a); h=cast([hb],C+Vector((0,0,up*K)),d); P.append(h[0]+d*(0.006+0.012*(1-max(0,math.cos(a)))/1)*K); Q.append(d)
hbnd=ribbon("headband",P,Q,0.040*K,0.0065*K,white,closed=True); lg=ribbon("headline",[p+q*0.0068*K for p,q in zip(P,Q)],Q,0.010*K,0.0016*K,gold,closed=True)
for o in (hbnd,lg): o.matrix_world=f.headM@o.matrix_world
Bb=BVHTree.FromPolygons([tuple(x) for x in f.v],[tuple(p.vertices) for p in f.full.data.polygons])
for sx in (1,-1):
    r=f.rest[f.S[262]]; v=f.v[f.S[262]]; w=v[(r[:,0]*sx>0)&(r[:,2]<0.985)&(r[:,2]>0.960)].mean(0); w2=v[(r[:,0]*sx>0)&(r[:,2]<1.05)&(r[:,2]>1.02)].mean(0); cuffring(Bb,w,w-w2,0.052,0.0065,white,0.001,0.12); cuffring(Bb,w,w-w2,0.012,0.0085,gold,0.001,0.12)
sock=garment(f,"socks",(257,288,316),lambda c:c[2]<0.25,off=0.006,smoothit=3,mat=white,minoff=0.004); solid(sock,0.003,sub=2)
for sx in (1,-1):
    shoe(f,sx,white if False else red,rub,gold,wl,high=0.085,big=1.06); r=f.rest[f.S[257]]; v=f.v[f.S[257]]; s=v[(r[:,0]*sx>0)&(r[:,2]<0.245)&(r[:,2]>0.215)].mean(0)
    for dz,m in ((0.0,red),(-0.018,gold)): cuffring(hbvh(sock),s+np.array([0,0,dz]),(0,0,1),0.010,0.003,m,0.0,0.10)
# the ball on the finger
tip=f.v[f.S[282]][f.rest[f.S[282]][:,0]<0]; tp=Vector(tip[np.argmax(tip[:,2])]); R=0.135; bc=tp+Vector((0.0,0.0,R-0.004)); n=N("ball"); o=n.obj(); vo=n.n("TexVoronoi"); vo.inputs["Scale"].default_value=190; n.l(o,vo.inputs["Vector"]); bm_=n.set(Base_Color=n.mix(n.math("MULTIPLY",n.noise(12,4,0.6,o),0.5),(0.86,0.215,0.030),(0.60,0.120,0.015)),Roughness=0.55,Normal=n.bump(n.ramp(vo.outputs["Distance"],[(0.15,(1,1,1)),(0.5,(0,0,0))]),0.6,0.0016)); lift(bm_,0.05)
bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=64,radius=R,location=bc); b=bpy.context.object; b.name="ball"; b.data.materials.append(bm_); smooth(b); seam=principled("seamb",(0.020,0.014,0.012),0.6); q=Matrix.Rotation(0.5,3,"Z")@Matrix.Rotation(0.5,3,"X"); T=[]
circs=[[Vector((math.cos(t),math.sin(t),0)) for t in np.linspace(0,2*math.pi,97)[:-1]],[Vector((0,math.cos(t),math.sin(t))) for t in np.linspace(0,2*math.pi,97)[:-1]]]
for s in (1,-1): circs.append([Vector((s*(0.62+0.16*math.cos(2*t)),math.cos(t)*0.80,math.sin(t)*0.80)).normalized() for t in np.linspace(0,2*math.pi,97)[:-1]])
for c in circs: rope("ballseam",[bc+q@p*(R*1.001) for p in c],0.0028,seam,closed=True,sides=8)
finish(f)
