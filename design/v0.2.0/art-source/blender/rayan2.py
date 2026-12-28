import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from gear import *
sc=bpy.context.scene; f=load("rayan"+TAG,"GEO-body_male_stylized"); O=bpy.data.objects; full=O["fullbody"]; shirt,pants=O["shirt"],O["pants"]
f.headbvh=BVHTree.FromPolygons([tuple(x) for x in f.rest],[tuple(p.vertices) for p in full.data.polygons]); bv=lambda *a:[hbvh(o) for o in a]
Bf=BVHTree.FromPolygons([tuple(x) for x in f.v],[tuple(p.vertices) for p in full.data.polygons]); Bs,Bp=bv(shirt,pants)
P_=lambda k,sx=None:(lambda v:(v if sx is None else v[f.rest[f.S[k]][:,0]*sx>0.003]).mean(0))(f.v[f.S[k]])
# --- materials
brown=leather("brown",(0.165,0.062,0.024),(0.42,0.20,0.09)); dark=leather("darkleather",(0.045,0.022,0.016),(0.20,0.10,0.055),0.5); tan=leather("tan",(0.36,0.17,0.062),(0.62,0.36,0.17),0.52)
brass=metal("brass",(0.80,0.50,0.17),0.27); steel=metal("steel",(0.55,0.56,0.60),0.3); thread=principled("thread",(0.72,0.55,0.32),0.8); yellow=knit("knityellow",(1.0,0.56,0.035),(0.80,0.30,0.010)); lift(yellow,0.16); fringe=principled("fringe",(1.0,0.55,0.03),0.9); violet=cloth("violet",(0.18,0.06,0.42),(0.10,0.03,0.26),weave=900); lens=mirrorlens("lens")
plumm=cloth("plumseam",(0.055,0.038,0.090),(0.03,0.02,0.05))
# --- leather vest, open at the front
f.bvh=Bf; 
class W: pass
def vkeep(c):
    x=abs(c[0]); front=c[1]<0.01
    if c[2]>1.425 or c[2]<1.02: return False
    hole=0.158+0.05*float(np.clip((1.235-c[2])/0.05,0,1))
    if x>hole: return False
    if front and x<0.036+0.045*float(np.clip((c[2]-1.22)/0.2,0,1))+0.03*float(np.clip((1.10-c[2])/0.08,0,1)): return False
    return True
f.o=full; vest=garment(f,"vest",(259,260,258,6),vkeep,off=0.026,smoothit=14,mat=brown,minoff=0.010,bvh=Bs)
V=co(vest); E_=np.array(border(vest)); V=lap(V,np.array([e[:] for e in vest.data.edge_keys]),3); 
for _ in range(14):  # calm cut lines
    s=np.zeros_like(V); d=np.zeros(len(V)); np.add.at(s,E_[:,0],V[E_[:,1]]); np.add.at(s,E_[:,1],V[E_[:,0]]); np.add.at(d,E_[:,0],1); np.add.at(d,E_[:,1],1); k=d>0; V[k]=V[k]*0.5+0.5*s[k]/d[k][:,None]
put(vest,V); Lp=loops(vest); rims=[]
nrv=np.empty(len(vest.data.vertices)*3); vest.data.vertex_normals.foreach_get("vector",nrv); nrv=nrv.reshape(-1,3)
for L in Lp:
    if len(L)<12: continue
    pts=[Vector(V[i])+Vector(nrv[i])*0.004 for i in L]; rims.append((pts,[Vector(nrv[i]) for i in L]))
solid(vest,0.008,sub=2)
for pts,ns in rims:
    for _ in range(3): pts=[(pts[i-1]+pts[i]*2+pts[(i+1)%len(pts)])/4 for i in range(len(pts))]
    rope("piping",pts,0.0052,tan,closed=True,sides=8)
Bv=hbvh(vest)
for pts,ns in rims:   # one row of stitches beside the edge
    cen_=sum(pts,Vector())/len(pts); inner=[]
    for i,p in enumerate(pts):
        t=(pts[(i+1)%len(pts)]-pts[i-1]).normalized(); q=ns[i]; s=t.cross(q).normalized(); a=Bv.find_nearest(p+s*0.016); b=Bv.find_nearest(p-s*0.016); inner.append((a,b))
    da=sum((a[0]-(pts[i]+(pts[(i+1)%len(pts)]-pts[i-1]).normalized().cross(ns[i]).normalized()*0.016)).length for i,(a,b) in enumerate(inner)); db=sum((b[0]-(pts[i]-(pts[(i+1)%len(pts)]-pts[i-1]).normalized().cross(ns[i]).normalized()*0.016)).length for i,(a,b) in enumerate(inner)); g=[x[0] if da<db else x[1] for x in inner]
    stitches("st",[h[0] for h in g],[h[1] for h in g],0.0,thread,step=0.012,l=0.0075,r=0.0012,lift=0.0015)
# --- belt with a big buckle and pouches
wc=(f.v[f.S[258]].mean(0)*0.35+f.v[f.S[259]].mean(0)*0.65); wc[2]=f.v[f.S[258]][:,2].max()-0.045; P,Q=belt([Bs,Bp],wc,(3,-4),0.006,far=0.205 if LIVE else 0.6); ribbon("belt",P,Q,0.044,0.0055,dark,closed=True); stitches("st",P+[P[0]],Q+[Q[0]],0.034,thread,lift=0.0068)
b=buckle(frame_at(P,Q,1.0/96*2),0.062,0.060,brass,0.0052,0.012); 
def pouch(M,w,h,d,mat,flap):
    a=puffy(box("pouch",(w,h,d),mat,0.012,3,M@Matrix.Translation((0,0,d*0.5))),0.006,0.05,1,3); c=box("flap",(w*1.05,h*0.52,d*0.24),flap,0.007,3,M@Matrix.Translation((0,h*0.27,d*0.98))); subd(c,1); s=box("tab",(w*0.22,h*0.42,0.006),dark,0.002,2,M@Matrix.Translation((0,h*0.02,d*1.13))); return [a,c,s,rivet(M@Matrix.Translation((0,-h*0.10,d*1.15)),0.0065,brass)]
def onb(k,dz): M=frame_at(P+P[:2],Q+Q[:2],k); y=Vector((0,0,1)); z=Vector(M.col[2][:3]); z=(z-y*z.dot(y)).normalized(); x=y.cross(z); return Matrix(((x.x,y.x,z.x,M[0][3]),(x.y,y.y,z.y,M[1][3]),(x.z,y.z,z.z,M[2][3]+dz),(0,0,0,1)))
pouch(onb(0.135,-0.022),0.078,0.090,0.040,brown,tan); pouch(onb(0.235,-0.020),0.060,0.080,0.036,tan,brown); pouch(onb(0.845,-0.026),0.090,0.100,0.044,brown,tan)
# --- backpack straps
Ball=[Bv,Bs]; bags=[]
for sx in (1,-1):
    base=[(sx*0.085,0.17,1.36),(sx*0.095,0.10,1.44),(sx*0.100,0.0,1.46),(sx*0.108,-0.08,1.41),(sx*0.115,-0.14,1.32),(sx*0.128,-0.16,1.22),(sx*0.158,-0.11,1.10),(sx*0.165,0.0,1.05),(sx*0.13,0.12,1.05)]
    p,q=over(Ball,(0,0.02,1.22),base,0.003,70); ribbon("strap",p,q,0.040,0.006,tan); stitches("st",p[6:-4],q[6:-4],0.030,thread,lift=0.0075); buckle(frame_at(p,q,0.60),0.054,0.036,brass,0.0036,0.009); bags.append((p,q))
    rivet(frame_at(p,q,0.70),0.006,brass,0.008); rivet(frame_at(p,q,0.48),0.006,brass,0.008)
# --- backpack, bedroll and maps
bc=Vector((0.0,0.235,1.24)); BM=Matrix.Translation(bc)@Matrix.Rotation(math.radians(-6),4,"X"); puffy(box("pack",(0.30,0.17,0.36),brown,0.045,4,BM),0.016,0.09,1,5); puffy(box("packflap",(0.31,0.19,0.13),tan,0.04,4,BM@Matrix.Translation((0,0.005,0.15))),0.010,0.08,1,6)
R0=BM@Matrix.Translation((0,0.0,0.265))@Matrix.Rotation(math.radians(90),4,"Y"); 
rl=[(0.0001,-0.235)]+[(0.018+0.052*k/5,-0.235-0.006*(k%2)) for k in range(6)]+[(0.078,-0.225),(0.080,-0.12),(0.074,-0.105),(0.080,-0.09),(0.081,0.09),(0.074,0.105),(0.080,0.12),(0.078,0.225)]+[(0.070-0.052*k/5,0.235+0.006*(k%2)) for k in range(6)]+[(0.0001,0.235)]; puffy(lathe("bedroll",rl,violet,40,R0),0.022,0.045,2,8)
for s in (-0.105,0.105): torus("rollstrap",0.078,0.008,(0,0,0),(0,0,0),dark,48,8).matrix_world=R0@Matrix.Translation((0,0,s))
paper=cloth("paper",(0.72,0.58,0.36),(0.55,0.40,0.22),weave=300,sheen=0.05)
for i,(x,y,a,b,l,r) in enumerate(((-0.215,0.02,-24,6,0.42,0.024),(-0.17,0.07,-14,-6,0.46,0.020))):
    M=BM@Matrix.Translation((x,y,0.16))@Matrix.Rotation(math.radians(a),4,"Y")@Matrix.Rotation(math.radians(b),4,"X"); lathe("map",[(r*0.35,l/2-0.02),(r*0.55,l/2),(r*0.75,l/2-0.008),(r*0.9,l/2),(r,l/2-0.002),(r,-l/2)],paper,32,M); torus("mapband",r*1.02,0.004,(0,0,0),(0,0,0),fringe,32,8).matrix_world=M@Matrix.Translation((0,0,l*0.22))
# --- placket with buttons, seams, pockets and a thigh strap
wood=principled("wood",(0.20,0.085,0.030),0.45,Coat_Weight=0.4); linen=O["shirt"].data.materials[0]
p,q=onbody([Bs],[(0.0,-0.2,1.385),(0.0,-0.2,1.30),(0.0,-0.2,1.20),(0.0,-0.2,1.10),(0.0,-0.2,1.03)],0.0005,50); ribbon("placket",p,q,0.034,0.0035,linen); stitches("st",p,q,0.026,principled("whitethread",(0.55,0.46,0.34),0.9),lift=0.0045,l=0.005,step=0.009)
for k in (0.30,0.48,0.66,0.84): M=frame_at(p,q,k); lathe("button",[(0.0001,0.004),(0.0045,0.004),(0.0065,0.006),(0.0085,0.006),(0.0095,0.004),(0.0095,0.001),(0.0,0.001)],wood,28,M@Matrix.Translation((0,0,0.0035)))
for sx in (1,-1):
    pv=co(pants); hip=pv[pv[:,0]*sx>pv[:,0].mean()*sx]; zz=np.linspace(0.90,hip[:,2].min()+0.06,10); line=[]
    for a in zz: s=hip[np.abs(hip[:,2]-a)<0.02]; line.append((s[np.argmax(s[:,0]*sx)][0],s[:,1].mean(),a))
    p,q=onbody([Bp],line,0.0,90); stitches("st",p,q,0.008,thread,lift=0.0018,step=0.013,l=0.008); rope("seam",p,0.0022,plumm,sides=6)
    c=hip[np.abs(hip[:,2]-0.90)<0.02]; pk=[(sx*0.055,-0.2,0.955),(sx*0.085,-0.2,0.905),(sx*0.135,-0.12,0.885),(sx*0.165,-0.04,0.885)]; p,q=onbody([Bp],pk,0.0,40); rope("pocket",p,0.0030,plumm,sides=8); stitches("st",p,q,0.012,thread,lift=0.0015)
pv=co(pants); hp=pv[(pv[:,0]>pv[:,0].mean())&(np.abs(pv[:,2]-0.73)<0.015)]; hc_=(hp.min(0)+hp.max(0))/2; p,q=belt([Bp],hc_,(0,6),0.003,72,far=0.125); ribbon("thigh",p,q,0.030,0.0045,dark,closed=True); buckle(frame_at(p,q,14/72),0.042,0.034,brass,0.0032,0.008); M=frame_at(p,q,24/72); y_=Vector((0,0,1)); zv=Vector(M.col[2][:3]); zv=(zv-y_*zv.dot(y_)).normalized(); xv=y_.cross(zv); pouch(Matrix(((xv.x,y_.x,zv.x,M[0][3]),(xv.y,y_.y,zv.y,M[1][3]),(xv.z,y_.z,zv.z,M[2][3]-0.02),(0,0,0,1))),0.070,0.105,0.036,tan,brown)
# --- scarf
nk=f.v[f.S[6]]; nc=Vector(nk.mean(0)); nc.z=float(np.percentile(nk[:,2],22)); s1=scarf((nc.x,nc.y-0.004,nc.z-0.012),(0.03,-0.16,1),yellow,rings=((0.112,0.026,0.043),(0.130,-0.018,0.050)))
nx=(nc.x+0.055,nc.y-0.150,nc.z-0.025); tail([nx,(nx[0]+0.02,nx[1]-0.022,nx[2]-0.07),(nx[0]+0.035,nx[1]-0.012,nx[2]-0.17),(nx[0]+0.055,nx[1]-0.012,nx[2]-0.27)],(0.1,-1,0.1),0.105,0.017,yellow,fringe,3)
bx=(nc.x-0.09,nc.y+0.10,nc.z+0.0); tail([bx,(bx[0]-0.10,bx[1]+0.05,bx[2]+0.035),(bx[0]-0.24,bx[1]+0.07,bx[2]+0.02),(bx[0]-0.38,bx[1]+0.05,bx[2]+0.075),(bx[0]-0.50,bx[1]+0.06,bx[2]+0.055)],(0.05,-0.75,0.66),0.125,0.017,yellow,fringe,5,wave=0.30)
kn=scarf((nx[0]+0.004,nx[1]-0.010,nx[2]-0.028),(0.16,-0.10,1),yellow,rings=((0.034,0.004,0.030),),seed=7,flat=0.62,wob=0.003); kn.scale=(1.22,0.92,1)
# --- goggles
gg=goggles(f,brass,dark,lens,dark,hairlift=0.016,z=1.772,tilt=14,R=0.0455,sep=0.059)
# --- fingerless gloves
glove=garment(f,"gloves",(273,262,359,278,277,280,281),lambda c:c[2]<0.985,off=0.0045,smoothit=1,mat=dark,minoff=0.003,bvh=Bf); solid(glove,0.004,sub=2)
for L in loops(glove) if False else []: pass
for sx in (1,-1):
    a=P_(262,sx); b=P_(273,sx); fo=f.v[f.S[262]]; rr=f.rest[f.S[262]]; w=fo[(rr[:,0]*sx>0)&(rr[:,2]<0.965)&(rr[:,2]>0.945)]; c=Vector(w.mean(0)); ax=Vector(b-w.mean(0)).normalized(); x=ax.orthogonal().normalized(); y=ax.cross(x); P2=[];Q2=[]; Bg=hbvh(glove)
    for i in range(48): t=2*math.pi*i/48; d=x*math.cos(t)+y*math.sin(t); h=cast([Bg],c,d,0.12); P2.append(h[0]+d*0.002); Q2.append(d)
    ribbon("wrist",P2,Q2,0.026,0.004,tan,closed=True); buckle(frame_at(P2,Q2,0.3 if sx>0 else 0.72),0.034,0.024,brass,0.0026,0.006)
# --- boots
def boot(sx):
    v=f.v; r=f.rest; pick=lambda k:v[f.S[k]][r[f.S[k]][:,0]*sx>0]; heel=pick(316); toe=pick(317); big=np.concatenate([pick(k) for k in (318,319,320,321,322)]); pv=co(pants); hip=pv[:,0]*sx>pv[:,0].mean()*sx; sl=lambda a,b:pv[hip&(pv[:,2]>a)&(pv[:,2]<b)]; mid=lambda q:(q.min(0)+q.max(0))/2; pz=pv[hip][:,2].min(); up=mid(sl(pz+0.10,pz+0.125)); low=mid(sl(pz,pz+0.03)); wid=(np.ptp(sl(pz+0.05,pz+0.10),axis=0)/2).max()+0.010; back=heel[np.argmax(heel[:,1])]; tp=big.mean(0); g=min(heel[:,2].min(),toe[:,2].min()); fw=Vector((tp[0]-back[0],tp[1]-back[1],0)).normalized(); sd=Vector((-fw.y,fw.x,0)); parts_=[]
    def ell(c,s):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=1); o=bpy.context.object; o.matrix_world=Matrix(((sd.x,fw.x,0,c[0]),(sd.y,fw.y,0,c[1]),(0,0,1,c[2]),(0,0,0,1)))@Matrix.Diagonal((*s,1)); parts_.append(o)
    B0=Vector((back[0],back[1],g)); ell(B0+fw*0.045+Vector((0,0,0.055)),(0.058,0.070,0.062)); ell(B0+fw*0.12+Vector((0,0,0.058)),(0.060,0.09,0.058)); ell(B0+fw*0.215+Vector((0,0,0.050)),(0.072,0.082,0.056)); 
    lo=Vector(low); hi=Vector(up)
    for i in range(7): t=i/6; c=lo.lerp(hi,t); c=(B0+fw*0.055+Vector((0,0,0.10))).lerp(hi,t); ell(c,(0.060*(1-t)+wid*t,0.066*(1-t)+wid*t,0.045))
    o=join("boot",parts_); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); m=o.modifiers.new("r","REMESH"); m.mode="VOXEL"; m.voxel_size=0.007; m=o.modifiers.new("s","SMOOTH"); m.iterations=16; m.factor=0.6; applymods(o); a=co(o); a[:,2]=np.maximum(a[:,2],g+0.012); put(o,a); o.data.materials.clear(); o.data.materials.append(brown); smooth(o); bb=hbvh(o)
    # sole
    ol=[]; c=B0+fw*0.13
    for i in range(72): t=2*math.pi*i/72; d=(fw*math.cos(t)+sd*math.sin(t)); h=cast([bb],c+Vector((0,0,0.030)),d,0.4); ol.append((h[0]-c).dot(d)+0.009)
    for _ in range(3): ol=[(ol[i-1]+2*ol[i]+ol[(i+1)%72])/4 for i in range(72)]
    V=[];F=[]; prof=[(0.0,0.0),(0.94,0.0),(1.0,0.004),(1.0,0.026),(0.97,0.031),(0.0,0.031)]
    for i in range(72):
        t=2*math.pi*i/72; d=(fw*math.cos(t)+sd*math.sin(t))
        for q,z in prof: V.append(c+d*ol[i]*q+Vector((0,0,z-0.004)))
    for i in range(72):
        for j in range(5): F.append((i*6+j,((i+1)%72)*6+j,((i+1)%72)*6+j+1,i*6+j+1))
    s=mesh("sole",V,F,rubber); 
    # cuff, straps, laces
    ax=(hi-(B0+fw*0.055+Vector((0,0,0.10)))).normalized(); top=hi+ax*0.020
    for zc,w,mat,out in ((0.0,0.050,tan,0.010),(-0.095,0.024,dark,0.004),(-0.155,0.024,dark,0.004)):
        c=top+ax*zc; P3=[];Q3=[]
        for i in range(56):
            t=2*math.pi*i/56; d=(fw*math.cos(t)+sd*math.sin(t)); h=cast([bb],c-ax*(0.02 if zc==0 else 0),d,0.25); P3.append(Vector(h[0])+d*out+(ax*0.02 if zc==0 else Vector())); Q3.append(d)
        for _ in range(3): P3=[(P3[i-1]+P3[i]*2+P3[(i+1)%56])/4 for i in range(56)]
        ribbon("bootband",P3,Q3,w,0.006 if zc==0 else 0.0045,mat,closed=True)
        if zc: buckle(frame_at(P3,Q3,10/56 if sx>0 else 46/56),0.034,0.032,brass,0.003,0.007)
        else: stitches("st",P3+[P3[0]],Q3+[Q3[0]],0.038,thread,lift=0.0075)
    # toe cap seam
    P4=[];Q4=[]
    for i in range(30):
        t=math.pi*(i/29); d=(sd*math.cos(t)+Vector((0,0,1))*math.sin(t)*0.9).normalized(); h=cast([bb],B0+fw*(0.205-0.02*math.sin(t))+Vector((0,0,0.03)),d,0.2); P4.append(h[0]+d*0.002); Q4.append(h[1])
    ribbon("toeband",P4,Q4,0.016,0.003,tan); stitches("st",P4,Q4,0.010,thread,lift=0.004)
rubber=principled("rubber",(0.055,0.040,0.035),0.8)
boot(1); boot(-1)
import bmesh
bm=bmesh.new(); bm.from_mesh(pants.data); zc=min(v.co.z for v in bm.verts)+0.085; bmesh.ops.delete(bm,geom=[q for q in bm.faces if q.calc_center_median().z<zc],context="FACES"); bm.to_mesh(pants.data); bm.free()
# --- lantern in the raised hand
fin=np.concatenate([f.v[f.S[k]][f.rest[f.S[k]][:,0]>0] for k in (283,279,274,286)]); pal=f.v[f.S[273]][f.rest[f.S[273]][:,0]>0]; gc=Vector(fin.mean(0)*0.55+pal.mean(0)*0.45); hx=Vector(f.v[f.S[278]][f.rest[f.S[278]][:,0]>0].mean(0)-f.v[f.S[281]][f.rest[f.S[281]][:,0]>0].mean(0)); hx.z*=0.2; hx.normalize()
LM=Matrix.Translation((gc.x,gc.y,gc.z-0.275)); K=1.0; ang=math.atan2(hx.y,hx.x)
ang=math.atan2(hx.y,hx.x); rope("handle",[gc+hx*(0.060*math.sin(t))+Vector((0,0,-0.055+0.060*math.cos(t))) for t in np.linspace(0,2*math.pi,49)[:-1]],0.0062,brass,closed=True,sides=12); torus("eye",0.013,0.0042,(gc.x,gc.y,gc.z-0.108),(math.radians(90),0,ang+math.pi/2),brass,32,10); LT=lambda n,p,m:lathe(n,p,m,64,LM)
subd(LT("ltop",[(0.0001,0.168),(0.012,0.166),(0.016,0.150),(0.022,0.142),(0.030,0.138),(0.036,0.122),(0.060,0.108),(0.066,0.098),(0.066,0.088),(0.056,0.084),(0.0001,0.084)],brass),1); subd(LT("lbase",[(0.0001,-0.075),(0.050,-0.075),(0.066,-0.070),(0.068,-0.052),(0.060,-0.046),(0.054,-0.030),(0.0001,-0.030)],brass),1); subd(LT("lglass",[(0.050,-0.030),(0.058,0.0),(0.060,0.030),(0.057,0.062),(0.050,0.084)],cornea("lampglass")),1)
for i in range(4): t=ang+math.pi/4+i*math.pi/2; rope("cage",[LM@Vector((math.cos(t)*r,math.sin(t)*r,z)) for r,z in ((0.062,-0.055),(0.069,-0.02),(0.072,0.03),(0.068,0.075),(0.058,0.100))],0.0042,brass)
torus("cagering",0.071,0.0036,(0,0,0),(0,0,0),brass,64,8).matrix_world=LM@Matrix.Translation((0,0,0.028))
fl=glow("flame",(1.0,0.36,0.03),3.2); core=glow("flamecore",(1.0,0.78,0.36),9)
subd(LT("flame",[(0.0001,0.070),(0.006,0.052),(0.017,0.028),(0.023,0.004),(0.018,-0.016),(0.0001,-0.024)],fl),1); subd(LT("flamecore",[(0.0001,0.034),(0.007,0.016),(0.011,0.0),(0.008,-0.012),(0.0001,-0.016)],core),1)
pl=bpy.data.lights.new("lamp","POINT"); pl.energy=2.0; pl.color=(1,0.62,0.25); pl.shadow_soft_size=0.05; po=bpy.data.objects.new("lamp",pl); po.location=LM@Vector((0,0,0.03)); sc.collection.objects.link(po); O_=bpy.data.objects
for n in ("lglass","flame","flamecore"): O_[n].visible_shadow=False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,"rayan2"+TAG+".blend"),compress=True)
