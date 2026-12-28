import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hero import *
sc=bpy.context.scene
def buns(f,B):
    K=f.k; m=hair("hairmat",(0.105,0.010,0.075),(0.36,0.045,0.24),streak=(0.70,0.12,0.42),rough=0.33); bun=[Vector(f.F((sx*0.118,0.015,1.862))) for sx in (1,-1)]
    hl=lambda a,s:float(f.F((0,0,np.interp(a,[0,25,50,75,95,120,180],[1.775,1.772,1.750,1.690,1.645,1.56,1.50])))[2])
    def st(p,n,phi,h,rnd):
        b=bun[0] if p.x>0.004*(1 if rnd.random()>0.5 else -1) else bun[1]; d=(b-p); L=d.length; e=d.normalized(); s=(e*0.8+n*0.45).normalized(); return s,(e-n*0.15).normalized(),max(0.03*K,L*0.86),0.95
    lockhair(f,B,m,st,hl,n=230,w=0.021*K,th=0.008*K,seed=8,minD=0.0195*K,streak=0.16,jit=0.10,steps=11,lift0=0.002)
    def fr(p,n,phi,h,rnd):   # soft fringe
        s=1 if phi>8 else -1; return (n*0.7+Vector((s*0.35,0,0.35))).normalized(),(Vector((s*0.55,-0.10,-0.85))).normalized(),(0.080+0.035*rnd.random())*K,0.85
    lockhair(f,B,m,fr,lambda a,s:(hl(a,s)+0.004*K if a<58 else 99),n=16,w=0.021*K,th=0.008*K,seed=21,minD=0.024*K,name="fringe_hair",streak=0.25,jit=0.2)
    def side(p,n,phi,h,rnd): s=1 if phi>0 else -1; return (n*0.6+Vector((s*0.3,-0.3,-0.2))).normalized(),Vector((s*0.05,-0.12,-1)).normalized(),(0.13+0.04*rnd.random())*K,0.72
    lockhair(f,B,m,side,lambda a,s:(hl(a,s) if 66<a<84 else 99),n=5,w=0.020*K,th=0.008*K,seed=5,minD=0.02*K,name="side_hair",streak=0.3,jit=0.2)
    T=Tubes(); rnd=random.Random(4)
    for c,sx in zip(bun,(1,-1)):     # the buns: strands wound around a ball
        ax=Vector((sx*0.45,-0.25,1)).normalized(); x=ax.orthogonal().normalized(); y=ax.cross(x); R=0.066*K
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=R*0.96,location=c); bb=bpy.context.object; bb.data.materials.append(m); smooth(bb)
        for i in range(46):
            a0=i*2.4; lat0=-1.15+2.5*i/45; P=[]; n_=20; tw=2.4+1.2*rnd.random()
            for s in range(n_): t=s/(n_-1); la=min(1.45,lat0+0.16*math.sin(t*3.0+a0)); a=a0+tw*t*1.6; r=R*(1.0+0.02*math.sin(5*t+a0)); P.append(c+(x*math.cos(a)+y*math.sin(a))*math.cos(la)*r+ax*math.sin(la)*r*0.92)
            T.add(P,(P[0]-c),0.0125*K,0.0070*K,prof=lambda t:math.sin(math.pi*(0.06+0.90*t))**0.5,sides=10,groove=0.12,ng=5,att=1.0 if rnd.random()<0.2 else rnd.random()*0.3,seed=i)
        for i in range(7): a=rnd.random()*6.28; d=(x*math.cos(a)+y*math.sin(a)+ax*0.6).normalized(); T.add([c+d*R*0.9,c+d*R*1.25+Vector((0,0,0.006)),c+d*R*1.55+x*0.012],d,0.0035*K,0.003*K,sides=6,att=0.4,seed=i)
    T.build("buns",m); t_=principled("bandy",(1.0,0.60,0.05),0.6); lift(t_,0.1)
    for c,sx in zip(bun,(1,-1)): ax=Vector((sx*0.45,-0.05,1)).normalized(); torus("tie",0.044*K,0.010*K,c-ax*0.050*K,ax.to_track_quat("Z","Y").to_euler(),t_,40,12)
f=person("pixel",head=0.92,body=0.95,hs=1.33,skinc=((0.345,0.150,0.078),(0.46,0.105,0.062),(0.46,0.085,0.085),0.55),face=dict(low=0.90,nose=0.82,nosez=0.84,jaw=0.013,mouth=0.90,lipfull=0.84,smile=0.023,cheek=0.016,chin=0.014,eyes=1.32,eyetilt=0.003,ear=0.84),eye=dict(inner=(0.45,0.20,0.75),outer=(0.14,0.035,0.33)),brow=dict(l=(0.080,0.100,0.104,0.080),r=(0.076,0.095,0.099,0.077),col=(0.050,0.008,0.035),thick=0.0062,n=130,L=0.022),hair_=buns,lash=1.45,lipw=1.0)
A=f.A; rot(A,"hips","Z",-6); rot(A,"spine","X",2); rot(A,"chest","Z",-5); rot(A,"chest","Y",3); rot(A,"neck","Z",5); rot(A,"head","Z",9); rot(A,"head","Y",-8); rot(A,"head","X",-2)
reach(A,"L",(0.275,-0.285,1.245),(0.60,0.12,0.95)); orient(A,"L",(0.16,-0.75,0.62),(0.1,0.6,-1)); curl(A,"L",16)
reach(A,"R",(-0.225,-0.02,0.975),(-0.70,0.22,1.08)); orient(A,"R",(0.55,-0.45,-0.55),(-0.7,-0.5,0.4)); curl(A,"R",42)
rot(A,"legR","Y",6); rot(A,"legR","Z",-10); rot(A,"legL","X",-7); rot(A,"shinL","X",12)
posed(f,lambda c:(abs(c[0])>0.30 and c[2]<1.09) )
white=cloth("coat",(0.80,0.79,0.82),(0.68,0.67,0.74),weave=1000,rough=0.75,sheen=0.2); teal=cloth("top",(0.95,0.42,0.045),(0.75,0.27,0.02),weave=900); lift(teal,0.10); plum=cloth("plum",(0.215,0.030,0.20),(0.13,0.016,0.12),weave=900); lift(plum,0.04); violet=cloth("violet",(0.34,0.10,0.86),(0.22,0.05,0.62),weave=800); lift(violet,0.08); gold=metal("gold",(0.95,0.62,0.22),0.22,0.2); wood=principled("btn",(0.30,0.08,0.72),0.35,Coat_Weight=0.5); lea=leather("lea",(0.115,0.035,0.115),(0.32,0.14,0.30)); thr=principled("thr",(0.55,0.50,0.62),0.9); wht=principled("wht",(0.82,0.81,0.85),0.5); yel=principled("yel",(1.0,0.60,0.05),0.5); lift(yel,0.1)
Bb=fullbvh(f)
top=garment(f,"top",(259,260,258,6),lambda c:0.985<c[2]<1.45 and abs(c[0])<0.17,off=0.010,smoothit=8,mat=teal); drape(f,top,frames=20,shrink=-0.08,stiff=6,bend=0.3); solid(top,0.003,sub=1); Bt=hbvh(top)
pants=garment(f,"pants",(258,256,257),lambda c:0.20<c[2]<1.02,off=lambda c:0.008+0.008*float(np.clip((0.9-c[2])/0.3,0,1)),smoothit=10,mat=plum); drape(f,pants,frames=22,shrink=-0.10,stiff=6,bend=0.35); solid(pants,0.003,sub=1); Bp=hbvh(pants)
nk=f.v[f.S[6]]; nc=Vector(nk.mean(0)); nc.z=float(np.percentile(nk[:,2],22)); kn=knit("collar",(1.0,0.52,0.05),(0.72,0.27,0.02),nu=24,nv=110); lift(kn,0.14); scarf((nc.x,nc.y-0.002,nc.z+0.004),(0.0,-0.14,1),kn,rings=((0.092,0.0,0.036),),seed=4,flat=0.55,wob=0.003)
# lab coat: open in front, falls to the thighs
def ck(c):
    x=abs(c[0]); fr=c[1]<0.012
    if x>0.33: return c[2]>1.055
    if c[2]>1.43 or c[2]<1.0: return False
    if fr and x<0.030+0.045*float(np.clip((1.40-c[2])/0.5,0,1)): return False
    return True
coat=garment(f,"coat",(259,260,263,262,258,6),ck,off=lambda c:0.022 if abs(c[0])>0.2 else 0.032,smoothit=14,mat=white,minoff=0.017)
calm(coat,10,3)
drape(f,coat,frames=26,shrink=-0.07,stiff=8,bend=0.9,mass=0.3,dist=0.012); solid(coat,0.006,sub=1); Bc=hbvh(coat); Bw=trunk(f,coat) if LIVE else Bc      # hanging sleeves don't count as waist
wz=f.v[f.S[258]][:,2].max()-0.040; wm=(f.v[f.S[258]].mean(0)*0.35+f.v[f.S[259]].mean(0)*0.65); sk_,edge,topl,An=skirt("coatskirt",[Bw,Bp],(wm[0],wm[1]),wz+0.020,0.60,24,white,flare=0.055,folds=(6,0.013),seed=3,r0add=-0.004,hipadd=0.030); rope("piping",edge,0.0036,violet,sides=8)
wb=[cast([Bw],Vector((wm[0],wm[1],wz+0.018)),Vector((math.sin(a),-math.cos(a),0)),0.24) for a in An]; wp=[(Vector((wm[0],wm[1],wz+0.018))+Vector((math.sin(a),-math.cos(a),0))*(((h_[0]-Vector((wm[0],wm[1],wz+0.018))).length if h_ else 0.16)+0.004)) for a,h_ in zip(An,wb)]
for _ in range(6): wp=[wp[0]]+[(wp[i-1]+wp[i]*2+wp[i+1])/4 for i in range(1,len(wp)-1)]+[wp[-1]]
ribbon("coatbelt",wp,[Vector((math.sin(a),-math.cos(a),0)) for a in An],0.036,0.007,white); stitches("st",wp,[Vector((math.sin(a),-math.cos(a),0)) for a in An],0.026,violet,lift=0.0085)
for p,q in rimline(coat,0.002,16,sm=6):
    if sum(x.z for x in p)/len(p)>1.0 and max(x.z for x in p)-min(x.z for x in p)>0.25: rope("piping",p,0.0036,violet,closed=True,sides=8)
C=(0,0.02,1.20); cx=float(np.median(f.v[f.S[259]][:,0]))
for sx in (1,-1):  # lapels, pockets, sleeve cuffs
    V=[];F=[]; nr,nc_=30,8; front=lambda x,z:Bc.ray_cast(Vector((x,-0.6,z)),Vector((0,1,0)),0.62); zs=np.linspace(1.405,1.150,nr); E=[]      # the lapel folds back from the front edge of the coat and lies on it
    for z in zs: E.append(next((x for x in np.arange(0.0,0.16,0.002) if front(cx+sx*x,float(z))[0] is not None),np.nan))
    E=np.array(E); ok_=~np.isnan(E); E=np.interp(np.arange(nr),np.where(ok_)[0],E[ok_]); 
    for _ in range(8): E[1:-1]=(E[:-2]+2*E[1:-1]+E[2:])/4
    G_=np.zeros((nr,nc_)); X=np.zeros((nr,nc_)); W=np.interp(np.linspace(0,1,nr),[0,0.30,0.52,0.60,1.0],[0.034,0.050,0.062,0.052,0.004])
    for r_,z in enumerate(zs):
        for c_ in range(nc_):
            X[r_,c_]=cx+sx*(E[r_]-0.003+W[r_]*c_/(nc_-1)); h=front(X[r_,c_],float(z)) if c_ else front(X[r_,c_]+sx*0.006,float(z)); G_[r_,c_]=h[0].y if h[0] is not None else np.nan
        q=G_[r_]; g=~np.isnan(q); G_[r_]=np.interp(np.arange(nc_),np.where(g)[0],q[g]) if g.any() else np.nan
    for _ in range(4): G_[1:-1]=np.minimum(G_[1:-1],(G_[:-2]+2*G_[1:-1]+G_[2:])/4)
    for r_,z in enumerate(zs):
        for c_ in range(nc_): V.append(Vector((X[r_,c_],G_[r_,c_]-0.0055-0.006*math.sin(math.pi*min(1,0.12+c_/(nc_-1)*0.88)),z)))
    for r_ in range(nr-1):
        for c_ in range(nc_-1): F.append((r_*nc_+c_,r_*nc_+c_+1,(r_+1)*nc_+c_+1,(r_+1)*nc_+c_)[::sx])
    o=mesh("lapel",V,F,white); solid(o,0.004,sub=1)
    a,b=limb(f,(262,),sx,1.12,1.07); _,P2,Q2=cuffring(Bc,b,b-a,0.044,0.007,white,0.001,0.14); stitches("st",P2+[P2[0]],Q2+[Q2[0]],0.034,violet,lift=0.0085)
    h=over([hbvh(sk_)],(wm[0],wm[1],0.86),[(wm[0]+sx*0.100,-0.22,0.86),(wm[0]+sx*0.145,-0.20,0.865),(wm[0]+sx*0.185,-0.14,0.87)],0.002,16,reach_=0.12); ribbon("pocket",h[0],h[1],0.024,0.005,white); stitches("st",h[0],h[1],0.016,violet,lift=0.0062)
    M=frame_at(h[0],h[1],0.5); 
    if sx>0:
        for i,(m,l) in enumerate(((yel,0.075),(violet,0.060),(gold,0.085))): bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=0.0062,depth=l); o=bpy.context.object; o.data.materials.append(m); smooth(o); o.matrix_world=Matrix.Translation(h[0][3+i*4]+h[1][3+i*4]*0.002+Vector((0,0,0.020)))@Matrix.Rotation(0.1*(i-1),4,"Y")
# badge
h=Bc.ray_cast(Vector((cx+0.115,-0.7,1.215)),Vector((0,1,0)))
if h[0]: Mq=Matrix.Translation(h[0])@h[1].to_track_quat("Z","Y").to_matrix().to_4x4(); box("badge",(0.040,0.040,0.008),violet,0.010,4,Mq@Matrix.Translation((0,0,0.006))); torus("badgering",0.011,0.0030,(0,0,0),(0,0,0),yel,32,8).matrix_world=Mq@Matrix.Translation((0,0,0.011))
top_z=f.v[f.S[258]][:,2].max(); wc=(f.v[f.S[258]].mean(0)*0.35+f.v[f.S[259]].mean(0)*0.65); P,Q=belt([Bt,Bp],(wc[0],wc[1],top_z-0.045),(2,3),0.002,far=0.20); ribbon("belt",P,Q,0.036,0.005,lea,closed=True); buckle(frame_at(P,Q,2/96),0.050,0.046,gold,0.004,0.010)
# round glasses
K=f.k; L=[]; hb=f.headbvh; ex,ey,ez=f.eye; gl=cornea("glasslens"); 
for sx in (1,-1):
    y=ey-f.er*1.50; M=Matrix.Translation((sx*(ex+0.006*K),y,ez-0.006*K))@Matrix.Rotation(math.radians(sx*9),4,"Z")@Matrix.Rotation(math.radians(90-4),4,"X"); r=0.0605*K; t=torus("frame",r,0.0052*K,(0,0,0),(0,0,0),gold,72,12); t.matrix_world=M; l=lathe("glens",[(0.0001,0.010*K),(r*0.5,0.008*K),(r*0.98,0.0)],gl,48,M); l.visible_shadow=False; L+=[t,l]
    e=M@Vector((sx*r,0,0)); ear=Vector(f.F((sx*0.150,-0.005,1.605))); T0=rope("temple",catmull([e,Vector((sx*0.150*K,e.y+0.05*K,ez+0.006*K)),ear+Vector((sx*0.006*K,0,0.012*K)),ear+Vector((0,0.03*K,-0.010*K))],24),0.0042*K,gold,sides=8); L.append(T0)
L.append(rope("nosebridge",catmull([(-0.018*K,ey-f.er*1.54,ez+0.008*K),(0,ey-f.er*1.66,ez+0.016*K),(0.018*K,ey-f.er*1.54,ez+0.008*K)],14),0.0046*K,gold))
bpy.context.view_layer.update()
for o in L: o.matrix_world=f.headM@o.matrix_world
for sx in (1,-1): shoe(f,sx,lea,wht,yel,wht,high=0.115,big=1.02)
# the gem puzzle above the open hand: twelve diamond pieces around a glowing core, two of them just coming loose
cols=[(0.30,0.075,0.86),(1.0,0.56,0.03),(0.02,0.50,0.80),(0.95,0.12,0.36)]; ms=[]
for i,c in enumerate(cols): m=principled("piece%d"%i,c,0.24,Coat_Weight=0.9); lift(m,0.10); ms.append(m)
pm=part(f,273,1)*0.42+part(f,279,1)*0.58; s=0.052; cc=Vector(pm)+Vector((0.0,0.004,0.142)); MC=Matrix.Translation(cc)@Matrix.Rotation(-0.52,4,"Z")@Matrix.Rotation(-0.34,4,"X")@Matrix.Rotation(0.22,4,"Y"); k=0
bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=s*0.98); o=bpy.context.object; o.name="gemcore"; o.data.materials.append(glow("gemglow",(1.0,0.66,0.14),2.6)); smooth(o); o.matrix_world=MC
for i,j in ((0,1),(1,2),(0,2)):
    for a in (1,-1):
        for b in (1,-1):
            q=3-i-j; e=[Vector((0,0,0)) for _ in range(4)]; e[0][i]=2*a; e[2][j]=2*b
            for h_,z in ((1,1),(3,-1)): e[h_][i]=a; e[h_][j]=b; e[h_][q]=z
            c=(e[0]+e[2])/2; n=c.normalized(); top=[(c+(p-c)*0.86)*s for p in e]; bot=[(c+(p-c)*0.60)*s*0.70 for p in e]; V=bot+top
            if (e[1]-e[0]).cross(e[2]-e[0]).dot(n)<0: V=bot[::-1]+top[::-1]
            g=mesh("gem",V,[(3,2,1,0),(4,5,6,7)]+[(x,(x+1)%4,(x+1)%4+4,x+4) for x in range(4)],ms[(k*7+k//4)%4]); mb=g.modifiers.new("b","BEVEL"); mb.width=0.0065; mb.segments=4; out=0.016 if k==5 else 0.026 if k==2 else 0.0045; g.matrix_world=MC@Matrix.Translation(n*out)@(Matrix.Rotation(0.35 if k==2 else 0,4,n)); 
            st=torus("gemring",0.0125,0.0024,(0,0,0),(0,0,0),yel if (k*7+k//4)%4!=1 else wht,28,8); st.matrix_world=MC@Matrix.Translation(n*(out+c.length*s))@n.to_track_quat("Z","Y").to_matrix().to_4x4(); k+=1
finish(f)
