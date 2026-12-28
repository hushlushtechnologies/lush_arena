# The common part of all our people: face, eyes, brows, hair, skeleton, pose
from gear import *
def person(n,head=0.62,body=0.12,hs=1.42,skinc=None,face={},eye={},brow={},hair_=None,lash=1.0,lipw=0.9):
    sc=bpy.context.scene; f=Fig(head,body); f.name=n; s_=1.382/f.v[f.S[NECK]][:,2].min(); f.v*=s_; f.eye=f.eye*s_; f.er*=s_; f.headscale(hs); f.frame(); K=f.k; g=dict(low=0.93,jaw=0.010,nose=0.80,nosez=0.84,smile=0.016,cheek=0.012,mouth=0.84,fore=0.008,ear=0.92,eyes=1.24,smirk=0.0,lipfull=0.74,chin=0.012,eyetilt=0.0); g.update(face)
    M=np.array([0.055,-0.185,1.469]); f.scale((0,-0.20,1.44),0.13,(0.92,1,g["low"]),sym=False); f.move((0,-0.19,1.392),0.07,(0,-0.004,g["chin"]),sym=False); f.move((0.095,-0.12,1.44),0.075,(-g["jaw"],0,0.006)); f.scale((0,-0.235,1.524),0.06,(g["nose"],0.90,g["nosez"]),sym=False); f.move((0,-0.255,1.517),0.045,(0,0.004,0.010),sym=False)
    f.move(M,0.042,(0.010,0.008,g["smile"])); f.move(M*np.array([1.5,0.9,1])+np.array([0,0,0.035]),0.075,(0.007,-0.010,g["cheek"])); f.scale((0,-0.215,1.4735),0.075,(g["mouth"],0.96,g["lipfull"]),sym=False); f.move((0,-0.225,1.487),0.028,(0,0.006,-0.002),sym=False); f.scale((0,-0.03,1.52),0.26,(0.955,1,1),sym=False); f.move((0,-0.21,1.462),0.03,(0,0,-0.004),sym=False)
    f.move((0.05,-0.12,1.75),0.13,(0.004,-g["fore"],0)); f.move(M,0.040,(0.003,0.002,g["smirk"]),sym=False); f.scale((0.155,-0.02,1.575),0.09,(g["ear"],g["ear"],g["ear"]+0.02)); f.bigeyes(g["eyes"]); f.eye=f.eye+np.array([0.002,0.002,0])*K; E=f.REF+np.array([0.002,0.002,0]); f.move(E+np.array([0,-0.05,-0.058]),0.045,(0,0,0.007)); f.move(E+np.array([0.05,-0.02,0.03]),0.05,(0.002,0,0.006)); f.move(E+np.array([0.062,-0.02,0.0]),0.042,(0,0,g["eyetilt"]))
    f.done(); me=f.o.data; v=f.v
    def att(k,a): me.attributes.new(k,"FLOAT","POINT").data.foreach_set("value",np.clip(a,0,1).astype(np.float32))
    att("blush",sum(f.fall(c,0.066) for c in f.both((0.092,-0.165,1.512)))*0.52+f.fall((0,-0.25,1.53),0.034)*0.38+sum(f.fall(c,0.07) for c in f.both((0.17,0,1.59)))*0.75+f.fall((0,-0.2,1.40),0.04)*0.25); att("freckle",sum(f.fall(c,0.085) for c in f.both((0.07,-0.19,1.53)))+f.fall((0,-0.25,1.545),0.05))
    dl=np.minimum(edge_dist(f,[(44,47)])/(0.0125*K),edge_dist(f,[(46,48)])/(0.0155*K)); att("lip",(1-smoothstep(0.72,1.12,dl))*(v[:,1]<f.F((0,-0.13,1.5))[1])*(1-smoothstep(0.042*K,0.060*K,np.abs(v[:,0])))*lipw)
    sk=skin("skin",*skinc); me.materials.clear(); me.materials.append(sk); smooth(f.o); subd(f.o,2)
    e=dict(inner=(0.62,0.27,0.03),outer=(0.17,0.085,0.018),ri=0.61,rp=0.29,out=0.075); e.update(eye); eyes(f,iris("iris",e["inner"],e["outer"],R=f.er*0.985,ri=e["ri"],rp=e["rp"]),cornea(),ri=e["ri"],out=e["out"])
    bpy.context.view_layer.update(); f.headbvh=B=tree(f.o); b=dict(l=(0.072,0.095,0.101,0.076),r=(0.060,0.073,0.079,0.060),col=(0.03,0.013,0.008),thick=0.0086,w=0.0019,L=0.029,n=170,x=(0.026,0.057,0.097,0.137)); b.update(brow); z=f.eye[2]
    brows(f,B,principled("browm",b["col"],0.55),[[(x*K,0,z+q*K) for x,q in zip(b["x"],b[s])] for s in "lr"],w=b["w"]*K,L=b["L"]*K,thick=b["thick"]*K,n=b["n"]); lashes(f,principled("lash",(0.012,0.008,0.007),0.5),up=26,L=0.017*lash)
    if hair_: hair_(f,B)
    f.headparts=[o for o in sc.objects if o.type=="MESH" and o!=f.o]; f.A=rig(f); f.rest=f.v.copy(); return f
def orient(o,s,d,back):    # hand into direction d, its back towards "back"
    point(o,"hand"+s,d); d=Vector(d).normalized(); n=Vector(hand_normal(o,s)); n=(n-d*n.dot(d)).normalized(); b=Vector(back); b=(b-d*b.dot(d)).normalized(); a=math.degrees(math.atan2(n.cross(b).dot(d),n.dot(b))); rot(o,"hand"+s,d,a)
def posed(f,keepskin):     # freeze the pose, keep a hidden full body, cut away skin that clothes cover
    sc=bpy.context.scene; freeze(f,f.A)
    for o in f.headparts: o.matrix_world=f.headM@o.matrix_world
    bpy.context.view_layer.update(); f.bvh=tree(f.o); fb=f.o.copy(); fb.data=f.o.data.copy(); fb.name="fullbody"; sc.collection.objects.link(fb); fb.hide_render=True; fb.modifiers.clear(); f.skin=f.o; f.o=fb; f.full=fb
    import bmesh; me=f.skin.data; R=f.rest; ks=faces(f,(44,29,27,37,28,45,47,49,46,48,6,273,359,285,284,278,283,282,277,279,272,280,274,275,281,286,276)); keep=[bool(ks[p.index]) or keepskin(R[list(p.vertices)].mean(0)) for p in me.polygons]; bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[q for i,q in enumerate(bm.faces) if not keep[i]],context="FACES"); bm.to_mesh(me); bm.free(); subd(f.skin,2)
def part(f,k,sx=None): v=f.v[f.S[k]]; r=f.rest[f.S[k]]; return (v if sx is None else v[r[:,0]*sx>0.003]).mean(0)
def rimline(o,out=0.003,skip=12,sm=3):       # border loops with normals, calm
    V=co(o); n=np.empty(len(V)*3); o.data.vertex_normals.foreach_get("vector",n); n=n.reshape(-1,3); R=[]
    for L in loops(o):
        if len(L)<skip: continue
        p=[Vector(V[i])+Vector(n[i])*out for i in L]; q=[Vector(n[i]) for i in L]
        for _ in range(sm): p=[(p[i-1]+p[i]*2+p[(i+1)%len(p)])/4 for i in range(len(p))]; q=[(q[i-1]+q[i]*2+q[(i+1)%len(q)]).normalized() for i in range(len(q))]
        if len(p)>90: k=len(p)//60; p,q=p[::k],q[::k]
        R.append((p,q))
    return R
def calm(o,n=14,k=3):
    V=co(o); E_=np.array(border(o)); V=lap(V,np.array([e[:] for e in o.data.edge_keys]),k)
    for _ in range(n):
        s=np.zeros_like(V); d=np.zeros(len(V)); np.add.at(s,E_[:,0],V[E_[:,1]]); np.add.at(s,E_[:,1],V[E_[:,0]]); np.add.at(d,E_[:,0],1); np.add.at(d,E_[:,1],1); q=d>0; V[q]=V[q]*0.5+0.5*s[q]/d[q][:,None]
    put(o,V)
def shoe(f,sx,upper,solem,acc,lace,high=0.10,big=1.0,toe=None):    # chunky trainers
    v=f.v; r=f.rest; pick=lambda k:v[f.S[k]][r[f.S[k]][:,0]*sx>0]; heel=pick(316); toev=pick(317); bigt=np.concatenate([pick(k) for k in (318,319,320,321,322)]); an=pick(288).mean(0); tp=bigt.mean(0); g=min(heel[:,2].min(),toev[:,2].min()); fw=Vector((tp[0]-an[0],tp[1]-an[1],0)).normalized(); sd=Vector((-fw.y,fw.x,0)); L=[]; B0=Vector((an[0],an[1],g))+fw*float(((heel-an)@np.array(fw)).min())
    def ell(a,z,s,y=0):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=1); o=bpy.context.object; c=B0+fw*a+sd*y+Vector((0,0,z)); o.matrix_world=Matrix(((sd.x,fw.x,0,c.x),(sd.y,fw.y,0,c.y),(0,0,1,c.z),(0,0,0,1)))@Matrix.Diagonal((*[q*big for q in s],1)); L.append(o)
    ell(0.045,0.062,(0.056,0.066,0.055)); ell(0.12,0.066,(0.058,0.085,0.050)); ell(0.17,0.058,(0.066,0.085,0.045)); ell(0.225,0.050,(0.070,0.072,0.040))
    A0=Vector((an[0],an[1],0)); 
    for i in range(6): t=i/5; z=0.08+high*t; c=B0+fw*0.06+Vector((0,0,z)); bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=1); o=bpy.context.object; o.matrix_world=Matrix(((sd.x,fw.x,0,c.x),(sd.y,fw.y,0,c.y),(0,0,1,c.z),(0,0,0,1)))@Matrix.Diagonal((0.052*big,0.060*big,0.035,1)); L.append(o)
    o=join("shoe",L); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); m=o.modifiers.new("r","REMESH"); m.mode="VOXEL"; m.voxel_size=0.0065; m=o.modifiers.new("s","SMOOTH"); m.iterations=14; m.factor=0.6; applymods(o); a=co(o); a[:,2]=np.maximum(a[:,2],g+0.016); put(o,a); o.data.materials.clear(); o.data.materials.append(upper); smooth(o); bb=hbvh(o); c=B0+fw*0.13; ol=[]
    for i in range(80): t=2*math.pi*i/80; d=(fw*math.cos(t)+sd*math.sin(t)); h=cast([bb],c+Vector((0,0,0.036)),d,0.4); ol.append((h[0]-c).dot(d)+0.010)
    for _ in range(3): ol=[(ol[i-1]+2*ol[i]+ol[(i+1)%80])/4 for i in range(80)]
    for prof,mt in (([(0,-0.004),(0.93,-0.004),(0.99,0.002),(1.01,0.012),(1.01,0.030),(0.985,0.040),(0.0,0.040)],solem),([(1.0,0.018),(1.022,0.019),(1.022,0.025),(1.0,0.026)],acc)):
        V=[];F=[];mm=len(prof)
        for i in range(80):
            t=2*math.pi*i/80; d=(fw*math.cos(t)+sd*math.sin(t)); 
            for q,z in prof: V.append(c+d*ol[i]*q+Vector((0,0,z+0.012*max(0,math.cos(t))**3*q)))
        for i in range(80):
            for j in range(mm-1): F.append((i*mm+j,((i+1)%80)*mm+j,((i+1)%80)*mm+j+1,i*mm+j+1))
        s=mesh("sole",V,F,mt); subd(s,1)
    def on(a,y,dz=0.0): h=bb.ray_cast(B0+fw*a+sd*y+Vector((0,0,0.5)),Vector((0,0,-1))); return h[0]+h[1]*dz,h[1]
    for i in range(6):          # laces
        a=0.115+0.019*i; w=0.026; P=[on(a,w*q,0.004)[0] for q in (-1,-0.6,-0.2,0.2,0.6,1)]; rope("lace",catmull(P,14),0.0036*big,lace,sides=8); 
        for q in (-1.15,1.15): p,n=on(a,w*q,0.002); torus("eyelet",0.0045,0.0016,p,n.to_track_quat("Z","Y").to_euler(),acc,20,8)
    P=[];Q=[]                 # toe cap and heel stripe
    for i in range(36): t=math.pi*i/35; d=(sd*math.cos(t)+Vector((0,0,1))*math.sin(t)*0.8).normalized(); h=cast([bb],B0+fw*(0.232-0.012*math.sin(t))+Vector((0,0,0.030)),d,0.2); P.append(h[0]+d*0.0015); Q.append(h[1])
    ribbon("toe",P,Q,0.012,0.0028,acc)
    for y in (-1,1):          # side flash
        P=[];Q=[]
        for i in range(24): t=i/23; h=cast([bb],B0+fw*(0.055+0.115*t)+Vector((0,0,0.055+0.045*(1-t)**1.6)),sd*y,0.2); P.append(h[0]+sd*y*0.0015); Q.append(h[1])
        ribbon("flash",P,Q,0.022,0.0028,acc)
    P=[];Q=[]; top=g+0.08+high+0.012 
    for i in range(48): t=2*math.pi*i/48; d=(fw*math.cos(t)+sd*math.sin(t)); h=cast([bb],Vector((0,0,top-0.02))+Vector((B0.x,B0.y,0))+fw*0.06,d,0.2); P.append(h[0]+Vector((0,0,0.012))); Q.append(d)
    rope("collar",P,0.011,acc,closed=True,sides=12); return o
def cuffring(bvh,c,ax,w,th,mat,out=0.002,far=0.15,n=56):
    ax=Vector(ax).normalized(); x=ax.orthogonal().normalized(); y=ax.cross(x); P=[];Q=[]
    for i in range(n): t=2*math.pi*i/n; d=x*math.cos(t)+y*math.sin(t); h=cast([bvh],c,d,far); P.append(h[0]+d*out if h else Vector(c)+d*0.05); Q.append(d)
    for _ in range(2): P=[(P[i-1]+P[i]*2+P[(i+1)%n])/4 for i in range(n)]
    return ribbon("cuff",P,Q,w,th,mat,closed=True),P,Q
def finish(f): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,f.name+"2"+TAG+".blend"),compress=True)

def hood(f,mat,rim,lining=None,R=(0.188,0.215,0.205),y0=-0.075,open_=128,amp=0.012,seed=3,drop=0.12):
    K=f.k; c=Vector(f.F((0,0.012,1.655))); V=[];F=[];U=[]; nu,nv=60,30
    for j in range(nv+1):
        t=j/nv
        for i in range(nu+1):
            u=i/nu*2-1; shut=min(1,max(0,(t-0.30)/0.40)); shut=shut*shut*(3-2*shut); a=math.radians(u*(open_+(180-open_)*shut)); y=y0+(R[1]-y0)*t; r=math.sqrt(max(0,1-max(0,(y/R[1]))**2.6))*(1-0.05*(1-t)) ; lo=max(0,(abs(u)-0.62)/0.38)*(1-0.85*shut); x=R[0]*r*math.sin(a)*(1-0.20*lo*lo); z=R[2]*r*math.cos(a)-drop*lo*lo*(0.4+0.6*r); y2=y-0.030*math.cos(a)*(1-t)*max(0,math.cos(a))-0.02*lo*(1-t)
            V.append(c+Vector((x,y2,z))*K); U.append((i/nu,t))
    w=nu+1
    for j in range(nv):
        for i in range(nu): F.append((j*w+i,j*w+i+1,(j+1)*w+i+1,(j+1)*w+i))
    o=mesh("hood",V,F,mat,U); puffy(o,amp,0.055,1,seed); applymods(o)
    if lining: o.data.materials.append(lining)
    m=o.modifiers.new("solid","SOLIDIFY"); m.thickness=0.010*K; m.offset=0; m.material_offset=1 if lining else 0; subd(o,1); vv=co(o); front=[Vector(V[i])+Vector((0,-0.002,0)) for i in range(w)]; rp=rope("hoodrim",front,0.0105*K,rim,sides=12); 
    for q in (o,rp): q.matrix_world=f.headM@q.matrix_world
    return o
def zipper(bv,C,pts,tape,teeth,pull,w=0.026,n=70):
    p,q=over(bv,C,pts,0.0015,n); ribbon("tape",p,q,w,0.0025,tape); T=[]; L=0; step=0.0068; acc=0
    for i in range(n-1):
        d=(p[i+1]-p[i]).length; t=(p[i+1]-p[i]).normalized()
        while acc<d:
            M=frame_at(p,q,i/(n-1)); M.translation=p[i]+t*acc; T.append(M); acc+=step
        acc-=d
    V=[];F=[]
    for k,M in enumerate(T):
        s=1 if k%2 else -1; b=len(V)
        for x in (-0.0045,0.0045):
            for y in (-0.0016,0.0016):
                for z in (0.0028,0.0055): V.append(M@Vector((x+s*0.0018,y,z)))
        for a in ((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(1,5,7,3),(0,2,6,4)): F.append(tuple(b+i for i in a))
    mesh("teeth",V,F,teeth); M=frame_at(p,q,0.03); box("slider",(0.013,0.018,0.008),pull,0.002,2,M@Matrix.Translation((0,0,0.007))); box("tag",(0.009,0.034,0.003),pull,0.0014,2,M@Matrix.Translation((0,0.024,0.012))); return p,q
def limb(f,ks,sx,za,zb):      # centre line of an arm or leg between two rest heights
    v=np.concatenate([f.v[f.S[k]] for k in ks]); r=np.concatenate([f.rest[f.S[k]] for k in ks]); s=r[:,0]*sx>0; m=lambda z:(lambda q:(q.min(0)+q.max(0))/2)(v[s&(np.abs(r[:,2]-z)<0.014)]); return Vector(m(za)),Vector(m(zb))
def fullbvh(f): return BVHTree.FromPolygons([tuple(x) for x in f.v],[tuple(p.vertices) for p in f.full.data.polygons])

def skirt(name,bv,cxy,z0,z1,open_,mat,flare=0.05,folds=(7,0.012),n=110,m=26,r0add=0.0,seed=1,hipadd=0.03):    # flared lower part of a coat, open in front
    rnd=random.Random(seed); C=lambda z:Vector((cxy[0],cxy[1],z)); V=[];F=[];U=[]; A=[math.radians(open_+(360-2*open_)*i/(n-1)) for i in range(n)]; R0=[];Rm=[]
    for a in A:
        d=Vector((math.sin(a),-math.cos(a),0)); q=cast(bv,C(z0),d,0.24); R0.append((q[0]-C(z0)).length+r0add if q else 0.15); w=0
        for z in np.linspace(z0,z1,8): q=cast(bv[1:],C(z),d,0.24); w=max(w,(q[0]-C(z)).length if q else 0)
        Rm.append(w+hipadd)
    for _ in range(6): R0=[R0[0]]+[(R0[i-1]+2*R0[i]+R0[i+1])/4 for i in range(1,n-1)]+[R0[-1]]; Rm=[Rm[0]]+[(Rm[i-1]+2*Rm[i]+Rm[i+1])/4 for i in range(1,n-1)]+[Rm[-1]]
    ph=rnd.random()*6
    for j in range(m):
        t=j/(m-1); z=z0+(z1-z0)*t
        for i,a in enumerate(A):
            k=smoothstep(0.0,0.35,np.array(t)); r=R0[i]*(1-k)+max(R0[i],Rm[i])*k+flare*t**1.3; wv=math.sin(folds[0]*a+ph)+0.5*math.sin(folds[0]*1.7*a+ph*2); r+=folds[1]*wv*t**0.8; d=Vector((math.sin(a),-math.cos(a),0)); V.append(C(z)+d*r+Vector((0,0,0.010*math.sin(a*3+1)*t))); U.append((i/n*1.0,t*0.35))
    for j in range(m-1):
        for i in range(n-1): F.append((j*n+i,(j+1)*n+i,(j+1)*n+i+1,j*n+i+1))
    o=mesh(name,V,F,mat,U); solid(o,0.006,sub=1); edge=[V[j*n] for j in range(m)]+[V[(m-1)*n+i] for i in range(1,n)]+[V[j*n+n-1] for j in reversed(range(m-1))]; return o,edge,[V[i] for i in range(n)],A
def hand_n(f,sx):     # outside of the back of the hand from the frozen body
    h=Vector(part(f,273,sx)); a=Vector(part(f,278,sx))-h; b=Vector(part(f,281,sx))-h; n=a.cross(b).normalized(); return n if sx>0 else -n
