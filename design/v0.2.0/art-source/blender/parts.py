# Hair, brows, lashes and eyes
from body import *
from mathutils.bvhtree import BVHTree
import random
def mesh(name,V,F,mat=None,uv=None,attrs=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in V],[],F); 
    if uv is not None:
        l=me.uv_layers.new(name="UVMap"); li=np.empty(len(me.loops),dtype=np.int32); me.loops.foreach_get("vertex_index",li); l.data.foreach_set("uv",np.asarray(uv,np.float32)[li].ravel())
    for k,a in (attrs or {}).items(): me.attributes.new(k,"FLOAT","POINT").data.foreach_set("value",np.asarray(a,np.float32))
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); 
    if mat: me.materials.append(mat)
    smooth(o); return o
class Tubes:   # collects many tapered strands into one mesh
    def __init__(s): s.V=[];s.F=[];s.U=[];s.A=[]
    def add(s,pts,up,w,th,prof=None,sides=8,groove=0.0,ng=4,att=0.0,closed=True,seed=0):
        P=[Vector(p) for p in pts]; n=len(P); b=len(s.V); rnd=random.Random(seed); ph=rnd.random()*6.28; up=Vector(up).normalized()
        for i,p in enumerate(P):
            t=(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized(); side=t.cross(up)
            if side.length<1e-5: side=t.orthogonal()
            side.normalize(); nn=side.cross(t).normalized(); up=nn; k=i/(n-1); q=prof(k) if prof else (1-k)**0.7
            for j in range(sides):
                a=2*math.pi*j/sides; g=1+groove*math.cos(ng*a+ph)*(1 if k<0.97 else 0); s.V.append(p+side*math.cos(a)*w*q*g+nn*math.sin(a)*th*q*g); s.U.append((j/sides,k)); s.A.append(att)
        for i in range(n-1):
            for j in range(sides):
                a=b+i*sides+j; c=b+i*sides+(j+1)%sides; s.F.append((a,c,c+sides,a+sides))
        s.F.append(tuple(b+j for j in reversed(range(sides)))); s.F.append(tuple(b+(n-1)*sides+j for j in range(sides)))
    def build(s,name,mat): return mesh(name,s.V,s.F,mat,s.U,{"streak":s.A})
def tree(o):
    dg=bpy.context.evaluated_depsgraph_get(); return BVHTree.FromObject(o,dg)
def catmull(P,n):
    P=[Vector(p) for p in P]; Q=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; out=[]
    for i in range(n):
        x=i/(n-1)*(len(P)-1); k=min(int(x),len(P)-2); t=x-k; a,b,c,d=Q[k:k+4]; out.append(0.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out
def eyes(f,iris_mat,cor,look=(0,0),ri=0.56,out=0.0):
    res=[]
    for sx in (1,-1):
        c=(sx*f.eye[0],f.eye[1],f.eye[2])
        for shell in (0,1):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=64,radius=1,location=c,rotation=(0,0,0)); o=bpy.context.object; o.name="eye%d%s"%(shell,"L" if sx>0 else "R"); me=o.data; a=co(o); a=a[:,[0,2,1]]*np.array([1,-1,1]) # poles face the viewer
            r=np.hypot(a[:,0],a[:,2]); fr=a[:,1]<0
            if shell==0: w=(1-smoothstep(ri*0.35,ri*1.02,r))*fr; edge=-np.sqrt(np.clip(1-ri*ri,0,1)); a[:,1]=a[:,1]*(1-w)+w*(edge+0.10*(1-r/ri).clip(0,1)); R=f.er*0.985
            else: w=np.exp(-(r/(ri*0.95))**4)*fr; a[:,1]-=w*0.055; R=f.er*0.997
            put(o,a*R); me.materials.clear(); me.materials.append(cor if shell else iris_mat); smooth(o); o.rotation_euler=(look[1],0,look[0]+sx*out); 
            if shell: o.visible_shadow=False
            res.append(o)
    return res
def edge_dist(f,loops):
    d=np.full(len(f.v),9.0)
    for a,b in loops:
        L=f.v[np.intersect1d(f.S[a],f.S[b])]; 
        for q in L: d=np.minimum(d,np.linalg.norm(f.v-q,axis=1))
    return d
def brows(f,bvh,mat,arc,n=70,w=0.0034,seed=3,lift=0.0035,L=0.030,thick=0.0105):
    T=Tubes(); rnd=random.Random(seed)
    for sx in (1,-1):
        c=catmull(arc if not isinstance(arc[0],list) else arc[0 if sx>0 else 1],40)
        for i in range(n):
            k=rnd.random()**0.9; p=c[int(k*39)]; q=c[min(39,int(k*39)+1)]; t=(q-c[max(0,int(k*39)-1)]).normalized(); tk=thick*(1-abs(k-0.35)/0.75)**0.6; off=(rnd.random()-0.5)*2*tk
            base=p+Vector((0,0,off)); d=(t*(0.55+0.5*k)+Vector((0,0,0.75*(1-k)-0.25*k-off*28))).normalized(); l=L*(0.7+0.5*rnd.random())*(1-0.35*k); pts=[]
            for j in range(5):
                x=base+d*l*j/4+Vector((0,0,-0.12*l*(j/4)**2)); r=bvh.ray_cast(Vector((x.x,-0.6,x.z)),Vector((0,1,0)))
                if r[0] is None: continue
                y=r[0]+r[1]*(lift*(0.3+1.2*math.sin(math.pi*(j+0.6)/5))); pts.append((y.x*sx,y.y,y.z))
            if len(pts)>3: T.add(pts,(0,-1,0.2),w,w*0.7,prof=lambda k:math.sin(math.pi*min(1,0.18+0.82*k))**0.6+0.02,sides=6,seed=i)
    return T.build("brows",mat)
def lashes(f,mat,up=24,L=0.017):
    T=Tubes(); 
    for sx in (1,-1):
        c=np.array([f.eye[0],f.eye[1],f.eye[2]]); R=f.er; e=f.v[np.intersect1d(f.S[37],f.S[28])]; e=e[e[:,0]>0]
        lid=np.concatenate([f.v[f.S[28]],f.v[f.S[37]]]); lid=lid[lid[:,0]>0]; r=np.linalg.norm(lid-c,axis=1); edge=lid[r<np.percentile(r,18)]; top=edge[edge[:,2]>c[2]+0.004]; order=np.argsort(top[:,0]); top=top[order]
        idx=np.linspace(0,len(top)-1,up).astype(int)
        for i,q in enumerate(top[idx]):
            k=i/(up-1); o=(Vector(q)-Vector(c)).normalized(); d=(o*0.7+Vector((0.55*(k-0.35),-0.8,0.25))).normalized(); l=L*(0.45+0.75*k); P=[Vector(q)+d*l*t+Vector((0,0,0.55*l*t*t)) for t in (0,0.33,0.66,1)]; T.add([(p.x*sx,p.y,p.z) for p in P],(0,0,1),0.0016,0.0012,sides=5,seed=i)
    return T.build("lashes",mat)
def lockhair(f,bvh,mat,style,hairline,n=170,seed=1,w=0.024,th=0.011,minD=0.022,name="hair",lift0=0.004,jit=0.35,steps=11,sides=14,groove=0.10,streak=0.12,sub=6):
    """style(p,n,phi,h) -> (start direction, end direction, length, width factor)"""
    rnd=random.Random(seed); hv=f.v[f.S[44]]; C=Vector((0,(hv[:,1].min()+hv[:,1].max())/2+0.01,E_Z(f))); roots=[]; tries=0; T=Tubes()
    while len(roots)<n and tries<60000:
        tries+=1; d=Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1)+0.35)).normalized(); r=bvh.ray_cast(C+d*0.6,-d)
        if r[0] is None: continue
        p,nn=r[0],r[1]; phi=math.degrees(math.atan2(p.x-C.x,-(p.y-C.y))); h=hairline(abs(phi),phi)
        if p.z<h: continue
        dd=minD*(1 if p.z-h>0.03 else 0.75)
        if any((p-q[0]).length<dd for q in roots): continue
        roots.append((p,nn,phi,p.z-h))
    roots.sort(key=lambda q:q[0].z)
    for i,(p,nn,phi,h) in enumerate(roots):
        a,b,l,k=style(p,nn,phi,h,rnd); j=Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1)))*jit*0.3; a=(a+j).normalized(); b=(b+j*1.6).normalized(); l*=0.8+0.45*rnd.random(); x=p-nn*0.006; P=[x.copy()]
        for s in range(1,steps):
            t=s/(steps-1); d=(a*(1-t)+b*t).normalized(); x=x+d*l/(steps-1); q=bvh.find_nearest(x)
            if q[0] is not None:
                o=x-q[0]; dist=o.length*(1 if o.dot(q[1])>0 else -1); need=lift0+0.012*min(1,t*3)
                if dist<need: x=q[0]+q[1]*need
            P.append(x.copy())
        W=w*k*(0.75+0.5*rnd.random()); H=th*k*(0.8+0.4*rnd.random()); at=1.0 if rnd.random()<streak else rnd.random()*0.25; pr=lambda t:min(1,0.6+t*1.6)*(1-t**2.2)**0.85+0.01
        T.add(P,nn,W,H,prof=pr,sides=sides,groove=groove,ng=5,att=at,seed=seed*1000+i)
        up=nn
        for q in range(sub):      # fine strands that ride on the lock and come together at its tip
            o=(q+0.5)/sub*2-1+rnd.gauss(0,0.10); hh=0.55+0.6*rnd.random(); cut=0.82+0.28*rnd.random(); Q=[]; u=Vector(nn)
            for s in range(len(P)):
                t=s/(len(P)-1); tt=(P[min(s+1,len(P)-1)]-P[max(s-1,0)]).normalized(); sd=tt.cross(u); sd=sd.normalized() if sd.length>1e-5 else tt.orthogonal().normalized(); u=sd.cross(tt).normalized(); g=pr(min(t,0.97)); Q.append(P[s]+sd*(o*W*g*(1+0.25*t))+u*(H*g*math.sqrt(max(0,1-o*o*0.9))*hh+0.0006)+tt*(l*0.10*t*(cut-0.9)))
            T.add(Q,nn,W*0.20,W*0.13,prof=lambda t:min(1,0.4+t*2.5)*(1-t**3)**0.8+0.01,sides=6,att=at*0.8+rnd.random()*0.3,seed=q)
    print(name,len(roots),"locks"); return T.build(name,mat)
def E_Z(f): return f.eye[2]+0.03
def torus(name,R,r,loc,rot,mat,seg=64,sec=18,sx=1,sy=1,sq=2.0):
    V=[];F=[]
    for i in range(seg):
        a=2*math.pi*i/seg; ca,sa=math.cos(a),math.sin(a); k=(abs(ca)**sq+abs(sa)**sq)**(-1/sq); 
        for j in range(sec):
            b=2*math.pi*j/sec; q=R*k+r*math.cos(b); V.append((ca*q*sx,sa*q*sy,r*math.sin(b)))
    for i in range(seg):
        for j in range(sec): a=i*sec+j; b=i*sec+(j+1)%sec; c=((i+1)%seg)*sec; F.append((a,b,c+(j+1)%sec,c+j))
    o=mesh(name,V,F,mat); o.location=loc; o.rotation_euler=rot; return o
