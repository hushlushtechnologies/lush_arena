import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hero import *
sc=bpy.context.scene
f=person("nitro",head=0.45,body=0.10,hs=1.36,skinc=((0.56,0.30,0.18),(0.62,0.17,0.10),(0.46,0.15,0.11),0.0),face=dict(nose=0.86,nosez=0.88,mouth=0.92,smile=0.020,jaw=0.006,eyes=1.22,smirk=0.005),eye=dict(inner=(0.16,0.42,0.10),outer=(0.035,0.14,0.050)),brow=dict(l=(0.066,0.086,0.092,0.070),r=(0.052,0.070,0.082,0.068),col=(0.014,0.010,0.010),thick=0.0085,n=170,L=0.024))
A=f.A; rot(A,"hips","Z",-14); rot(A,"spine","X",3); rot(A,"chest","Z",-4); rot(A,"chest","Y",-4); rot(A,"neck","Z",8); rot(A,"head","Z",8); rot(A,"head","Y",4)
rot(A,"clavL","Y",-8); reach(A,"L",(0.40,-0.30,1.33),(0.62,0.05,0.95)); orient(A,"L",(0.02,-0.45,0.95),(1,0.0,0.1)); curl(A,"L",74); 
reach(A,"R",(-0.235,-0.03,1.00),(-0.72,0.22,1.12)); orient(A,"R",(0.55,-0.45,-0.55),(-0.7,-0.5,0.4)); curl(A,"R",42)
rot(A,"legL","Y",-6); rot(A,"legL","Z",10); rot(A,"legR","Y",6); rot(A,"legR","X",-8); rot(A,"shinR","X",12)
posed(f,lambda c:False)
blk=cloth("suit",(0.034,0.034,0.052),(0.018,0.018,0.030),weave=700,rough=0.55,sheen=0.2); lime=principled("lime",(0.42,0.86,0.030),0.42,Coat_Weight=0.3); lift(lime,0.12); wht=principled("wht",(0.80,0.80,0.85),0.4,Coat_Weight=0.4); pad=principled("pad",(0.060,0.060,0.088),0.42,Coat_Weight=0.4); dark=leather("dl",(0.028,0.026,0.045),(0.12,0.12,0.18),0.45); steel=metal("steel",(0.62,0.64,0.72),0.25); shell=principled("shell",(0.035,0.035,0.060),0.22,Coat_Weight=1.0,Coat_Roughness=0.04); shellw=principled("shellw",(0.46,0.90,0.035),0.22,Coat_Weight=1.0,Coat_Roughness=0.04); lift(shellw,0.10); violet=principled("violet",(0.30,0.09,0.82),0.35,Coat_Weight=0.5); lift(violet,0.08)
suit=garment(f,"suit",(259,260,263,262,258,256,257,6),lambda c:(c[2]>0.955 if abs(c[0])>0.33 else c[2]>0.255) and c[2]<1.45,off=lambda c:0.013+0.004*float(abs(c[0])>0.2),smoothit=9,mat=blk); drape(f,suit,frames=26,shrink=-0.11,stiff=7,bend=0.6,mass=0.3,dist=0.005); solid(suit,0.005,sub=1); B=hbvh(suit); Bb=fullbvh(f); C=(0,0.02,1.20); cx=float(np.median(f.v[f.S[259]][:,0]))
# chevrons on the chest, stripes on arms and legs
for i,(z,m) in enumerate(((1.325,lime),(1.292,wht),(1.262,violet))): p,q=over([B],C,[(cx-0.150,-0.17,z+0.030),(cx-0.075,-0.24,z-0.012),(cx,-0.25,z-0.060),(cx+0.075,-0.24,z-0.012),(cx+0.150,-0.17,z+0.030)],0.001,60,relax=2); ribbon("chev",p,q,0.024 if i==0 else 0.012,0.0032,m)
line=[(cx,-0.25,1.42),(cx,-0.25,1.30),(cx,-0.25,1.18),(cx,-0.25,1.05),(cx,-0.2,0.93)]; p,q=over([B],C,line,0.001,60); ribbon("tape",p,q,0.012,0.0042,steel)
for sx in (1,-1):
    a,b=limb(f,(260,263,262),sx,1.30,1.13); c,d=limb(f,(262,),sx,1.12,0.985); 
    for off_,w,m in ((0.0,0.026,lime),(0.26,0.010,wht)):
        pp=[];qq=[]
        for A_,B_,n in ((a,b,22),(c,d,20)):
            ax=(B_-A_).normalized(); out=Vector((sx*0.62,-0.70+off_*1.6,0.35)); out=(out-ax*out.dot(ax)).normalized()
            for i in range(n):
                h=cast([B],A_.lerp(B_,i/(n-1)),out,0.16)
                if h: pp.append(h[0]+out*0.001); qq.append(h[1])
        for _ in range(5): pp=[pp[0]]+[(pp[i-1]+pp[i]*2+pp[i+1])/4 for i in range(1,len(pp)-1)]+[pp[-1]]
        ribbon("armline",pp,qq,w,0.0030,m)
    z=np.linspace(0.90,0.30,34); pp=[];qq=[]
    for zz in z:
        o=limb(f,(256,257,258),sx,zz,zz)[0]; out=Vector((sx*1,-0.35,0)).normalized(); h=cast([B],o,out,0.16)
        if h: pp.append(h[0]+out*0.001); qq.append(h[1])
    for _ in range(5): pp=[pp[0]]+[(pp[i-1]+pp[i]*2+pp[i+1])/4 for i in range(1,len(pp)-1)]+[pp[-1]]
    ribbon("legline",pp,qq,0.034,0.0032,lime); ribbon("legline2",[x+Vector((0,-0.0,0)) for x in pp],qq,0.008,0.0046,blk)
    # shoulder, elbow and knee pads
    def padon(o,out,w,h,m,up=(0,0,1)):
        t=cast([B],o,Vector(out).normalized(),0.18)
        if not t: return
        z_=Vector(out).normalized(); y=Vector(up); y=(y-z_*y.dot(z_)).normalized(); x=y.cross(z_); M=Matrix(((x.x,y.x,z_.x,t[0].x),(x.y,y.y,z_.y,t[0].y),(x.z,y.z,z_.z,t[0].z),(0,0,0,1)))
        for (k,mm,dz) in ((1.0,m,0.0),(0.62,lime,0.0065)):
            V=[];F=[]; n=18
            for j in range(n+1):
                for i in range(n+1): u,v_=i/n*2-1,j/n*2-1; s=1-0.12*v_*v_; V.append(M@Vector((u*w*k*s/2,v_*h*k/2,0.014*(1-abs(u)**3)*(1-abs(v_)**3)-0.55*(u*w*k/2)**2/max(w,0.01)*2+dz)))
            for j in range(n):
                for i in range(n): F.append((j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i))
            if k<1: V=[v for v in V]; 
            g=mesh("pad",V,F,mm); solid(g,0.005 if k==1 else 0.0025,sub=1)
    sh=Vector(part(f,260,sx)); el=limb(f,(263,),sx,1.17,1.17)[0]; ax=(el-sh).normalized(); out=(Vector((sx*0.8,-0.35,0.9))-ax*Vector((sx*0.8,-0.35,0.9)).dot(ax)).normalized(); padon(sh.lerp(el,0.18),out,0.105,0.115,pad,-ax)
    kn=limb(f,(256,257),sx,0.485,0.485)[0]; padon(kn,(sx*0.10,-1,0.05),0.105,0.125,pad)
wc=(f.v[f.S[258]].mean(0)*0.35+f.v[f.S[259]].mean(0)*0.65); P,Q=belt([B],(wc[0],wc[1],f.v[f.S[258]][:,2].max()-0.045),(2,-3),0.002,far=0.21); ribbon("belt",P,Q,0.040,0.006,lime,closed=True); M=frame_at(P,Q,2/96); box("bb",(0.062,0.050,0.014),pad,0.006,3,M@Matrix.Translation((0,0,0.010))); torus("bs",0.015,0.0035,(0,0,0),(0,0,0),steel,32,8).matrix_world=M@Matrix.Translation((0,0,0.018))
nk=f.v[f.S[6]]; nc=Vector(nk.mean(0)); nc.z=float(np.percentile(nk[:,2],20)); scarf((nc.x,nc.y,nc.z),(0,-0.14,1),blk,rings=((0.098,0.0,0.036),),seed=4,flat=0.5,wob=0.001); torus("collarline",0.119,0.0045,(nc.x,nc.y,nc.z+0.012),(math.radians(-8),0,0),lime,72,8)
gl=garment(f,"gloves",(273,262,359,285,284,278,283,282,277,279,272,280,274,275,281,286,276),lambda c:c[2]<0.985,off=0.006,smoothit=1,mat=dark,minoff=0.004,bvh=Bb); solid(gl,0.003,sub=2); Bg=hbvh(gl)
for sx in (1,-1):
    a,b=limb(f,(262,),sx,1.0,0.955); cuffring(Bg,b,b-a,0.040,0.008,lime,0.001,0.12); kc=Vector(np.mean([part(f,k,sx) for k in (278,277,280,281)],axis=0)); hc=Vector(part(f,273,sx)); n=Vector(hand_n(f,sx)); t=cast([Bg],kc.lerp(hc,0.30),n,0.10)
    if t: y=(kc-hc).normalized(); y=(y-n*y.dot(n)).normalized(); x=y.cross(n); box("knuckle",(0.066,0.030,0.012),lime,0.005,3,Matrix(((x.x,y.x,n.x,t[0].x),(x.y,y.y,n.y,t[0].y),(x.z,y.z,n.z,t[0].z),(0,0,0,1))))
    shoe(f,sx,shell,wht,lime,lime,high=0.150,big=1.05)
# balaclava and helmet with the visor up
K=f.k; hs=[]; f.v_=f.v; fv=f.v; f.v=f.rest; 
c=Vector(f.F((0,-0.004,1.625))); Rx,Ry,Rz=0.236*K,0.268*K,0.262*K
def surf(th,ph,s=1.0): # th round (0 = front), ph height
    x=math.sin(th)*math.cos(ph); y=-math.cos(th)*math.cos(ph); z=math.sin(ph); jaw=1+0.62*max(0,-z)*max(0,-y); return c+Vector((x*Rx*(1-0.06*max(0,-z)),y*Ry*jaw,z*Rz*(1.0 if z>0 else 0.98)))*s
def inwin(th,ph,m=0.0): a=math.radians(66+m); lo,hi=math.radians(-24-m),math.radians(30+m); x=abs(th)/a; y=(ph-(lo+hi)/2)/((hi-lo)/2); return x**4+abs(y)**4<1
V=[];F=[]; nu,nv=180,96
for j in range(nv+1):
    ph=math.radians(-66)+(math.radians(90)-math.radians(-66))*j/nv
    for i in range(nu): V.append(surf(2*math.pi*i/nu-math.pi,ph))
mi=[]
for j in range(nv):
    for i in range(nu):
        th=2*math.pi*(i+0.5)/nu-math.pi; ph=math.radians(-66)+math.radians(156)*(j+0.5)/nv
        if inwin(th,ph): continue
        F.append((j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i)); mi.append(1 if (abs(math.sin(th)*math.cos(ph))<0.115 and (ph>0 or math.cos(th)<0)) else 0)
h=mesh("helmet",V,F,shell); h.data.materials.append(shellw); h.data.polygons.foreach_set("material_index",mi); m=h.modifiers.new("s","SOLIDIFY"); m.thickness=0.016*K; m.offset=-1; hs.append(h)
win=[]
for i in range(120):
    t=2*math.pi*i/120; a=math.radians(66); lo,hi=math.radians(-24),math.radians(30); ct,st=math.cos(t),math.sin(t); k=(abs(ct)**4+abs(st)**4)**(-0.25); win.append(surf(ct*k*a,(lo+hi)/2+st*k*(hi-lo)/2,1.004))

for w_,s_,m_ in ((0.030,1.004,shellw),(0.008,1.012,violet)):
    q_=[surf(math.radians(-78+i*4),math.radians(-41+13*abs(-78+i*4)/78),s_) for i in range(40)]; hs.append(ribbon("jawline",q_,[(x-c).normalized() for x in q_],w_*K,0.0030*K,m_))
hs.append(rope("winrim",win,0.0075*K,pad,closed=True,sides=12)); hs.append(rope("neckrim",[surf(2*math.pi*i/90,math.radians(-66),0.995) for i in range(90)],0.010*K,pad,closed=True,sides=12))
vis=glass("visor",(0.10,0.02,0.32),0.03,0.0); vis=mirrorlens("visor",(0.14,0.02,0.45),(0.55,0.10,0.85),(0.10,0.75,0.95)); V=[];F=[]; a=math.radians(82); lo,hi=math.radians(-22),math.radians(30); nu2,nv2=60,20; R=Matrix.Translation(c)@Matrix.Rotation(math.radians(-56),4,"X")@Matrix.Translation(-c)
for j in range(nv2+1):
    for i in range(nu2+1): u=i/nu2*2-1; w=j/nv2*2-1; V.append(R@surf(u*a,(lo+hi)/2+w*(hi-lo)/2*(1-0.30*abs(u)**4),1.055))
for j in range(nv2):
    for i in range(nu2): q=j*(nu2+1)+i; F.append((q,q+1,q+nu2+2,q+nu2+1))
vz=mesh("visor",V,F,vis); solid(vz,0.006*K,sub=1); hs.append(vz)
for sx in (1,-1):
    e=surf(sx*math.radians(88),math.radians(6),1.03); mm=Matrix.Translation(e)@Vector((sx,0,0)).to_track_quat("Z","Y").to_matrix().to_4x4(); hs.append(lathe("pivot",[(0.0001,0.016*K),(0.018*K,0.016*K),(0.026*K,0.012*K),(0.030*K,0.0),(0.030*K,-0.02*K)],pad,40,mm)); t=torus("pivotring",0.021*K,0.0030*K,(0,0,0),(0,0,0),lime,40,8); t.matrix_world=mm@Matrix.Translation((0,0,0.015*K)); hs.append(t)
bal=garment(f,"balaclava",(46,48,44,29,27),lambda q:(q[2]<f.F((0,0,1.497))[2] or abs(q[0])>0.118*K or q[2]>f.F((0,0,1.735))[2]),off=0.004,smoothit=1,mat=blk,minoff=0.003,bvh=f.headbvh) if False else None
f.v=fv; bpy.context.view_layer.update()
for o in hs: o.matrix_world=f.headM@o.matrix_world
mask=garment(f,"balaclava",(46,48,47,44,29),lambda q:(q[2]<f.F((0,0,1.492))[2]) or abs(q[0])>0.122*K or q[2]>f.F((0,0,1.742))[2],off=0.006,smoothit=2,mat=blk,minoff=0.005,bvh=Bb); solid(mask,0.004,sub=1)
finish(f)
