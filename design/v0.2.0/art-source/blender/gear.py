import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from wear import *
class G: pass
def load(n,body):
    d=np.load(os.path.join(HERE,n+".npz")); f=G(); f.S={int(k[1:]):d[k] for k in d.files if k[0]=="S"}; f.rest=d["rest"]; f.v=d["v"]; f.headM=Matrix(d["headM"].tolist()); f.eye=d["eye"]; f.er=float(d["er"]); f.k=float(d["k"]); f.o0=d["o0"]
    f.F=lambda c: Fig.F(f,c); f.REF=Fig.REF; f.o=bpy.data.objects[body]; 
    # whole posed body again (the visible one has no skin under the clothes)
    src=bpy.data.objects.get("fullbody"); f.full=src; return f
def bodyfaces(f): return bpy.data.objects["fullbody"]
def hbvh(o): bpy.context.view_layer.update(); return tree(o)
def trunk(f,o):      # the same surface without its sleeves
    from mathutils.kdtree import KDTree
    arm=set(int(i) for k in (262,263,273) for i in f.S[k]); kd=KDTree(len(f.v)); [kd.insert(Vector(p),i) for i,p in enumerate(f.v)]; kd.balance(); dg=bpy.context.evaluated_depsgraph_get(); dg.update(); e=o.evaluated_get(dg); me=e.to_mesh(); V=[o.matrix_world@v.co for v in me.vertices]; F=[tuple(p.vertices) for p in me.polygons]; F=[q for q in F if kd.find(sum((V[i] for i in q),Vector())/len(q))[1] not in arm]; e.to_mesh_clear(); return BVHTree.FromPolygons(V,F)
def cast(bvhs,c,d,far=0.6):       # outermost hit when coming from outside towards c
    best=None; o=Vector(c)+Vector(d)*far
    for b in bvhs:
        h=b.ray_cast(o,-Vector(d),far)
        if h[0] is not None and (best is None or h[3]<best[2]): best=(h[0],h[1],h[3])
    return best
def belt(bvhs,c,tilt,out,n=96,far=0.6):   # closed line around the body in a slightly tilted plane
    P=[];Q=[]; M=Matrix.Rotation(math.radians(tilt[0]),3,"X")@Matrix.Rotation(math.radians(tilt[1]),3,"Y")
    for i in range(n):
        a=2*math.pi*i/n; d=(M@Vector((math.sin(a),-math.cos(a),0))).normalized(); h=cast(bvhs,c,d,far); P.append(h[0]+d*out if h else P[-1]); Q.append(d)
    for _ in range(4): P=[(P[i-1]+P[i]*2+P[(i+1)%n])/4 for i in range(n)]
    return P,Q
def scarf(c,axis,mat,rings=((0.118,0.0,0.045),(0.128,-0.035,0.047)),seed=2,flat=0.62,wob=0.010):
    rnd=random.Random(seed); axis=Vector(axis).normalized(); x=axis.orthogonal().normalized(); y=axis.cross(x); out=[]
    P=[]; n=54; ph=[rnd.random()*6.28 for _ in range(6)]
    for k,(R,h,r) in enumerate(rings):
        for i in range(n):
            a=2*math.pi*i/n+k*2*math.pi; t=(k*n+i)/(n*len(rings)); w=wob*(math.sin(a*2+ph[0])+0.6*math.sin(a*3+ph[1])+0.4*math.sin(a*5.3+ph[2])); P.append((Vector(c)+(x*math.cos(a)+y*math.sin(a))*(R+w)+axis*(h+w*0.7+0.012*math.sin(a+ph[3])),r*(1+0.13*math.sin(a*2.7+ph[4])+0.08*math.sin(a*6.1+ph[5])),a))
    V=[];F=[];U=[]; m=30; N_=len(P); L=0
    for i,(p,r,a) in enumerate(P):
        t=(P[min(i+1,N_-1)][0]-P[max(i-1,0)][0]).normalized(); o=(p-Vector(c)); o=(o-axis*o.dot(axis)).normalized(); s=t.cross(o).normalized()
        if i: L+=(p-P[i-1][0]).length
        e=min(1,i/5+0.15,(N_-1-i)/5+0.15)
        for j in range(m):
            b=2*math.pi*j/m; fold=1+0.10*math.cos(3*b+a*1.7+ph[1])+0.06*math.cos(5*b-a*2.3); V.append(p+o*math.cos(b)*r*flat*fold*e+s*math.sin(b)*r*fold*e); U.append((j/m,L/1.25))
    # own uv for the seam
    F=[(i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m) for i in range(N_-1) for j in range(m)]; o=mesh("scarf",V,F,mat); seamuv(o,U,m); subd(o,1); return o
def seamuv(o,U,m):
    l=(o.data.uv_layers.get("UVMap") or o.data.uv_layers.new(name="UVMap")).data
    for p in o.data.polygons:
        js=[o.data.loops[i].vertex_index%m for i in p.loop_indices]; wrap=max(js)-min(js)>m/2
        for i in p.loop_indices: k=o.data.loops[i].vertex_index; u,v=U[k]; l[i].uv=(u+1 if wrap and k%m<m/2 else u,v)
def tail(P,up,w,th,mat,fr=None,seed=1,m=26,wave=0.18):   # hanging or flying end of the scarf, with a fringe
    P=catmull(P,46); V=[];U=[];L=0; up=Vector(up).normalized(); T=Tubes(); rnd=random.Random(seed)
    for i,p in enumerate(P):
        k=i/(len(P)-1); t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); s=t.cross(up).normalized(); q=s.cross(t).normalized(); 
        if i: L+=(p-P[i-1]).length
        W=w*(0.62+0.38*min(1,k*2.5))
        for j in range(m):
            b=2*math.pi*j/m; x=math.cos(b); V.append(p+s*x*W/2+q*(math.sin(b)*th*(1-0.35*abs(x))+wave*w*math.sin(x*2.6+k*7)*0.35)); U.append((j/m,L/1.25))
        if i==len(P)-1 and fr:
            for a in range(17):
                x=(a/16*2-1)*0.94; b=p+s*x*W/2+q*(wave*w*math.sin(x*2.6+k*7)*0.35); d=(t+s*rnd.gauss(0,0.16)+q*rnd.gauss(0,0.16)).normalized(); l=0.055*(0.8+0.4*rnd.random()); T.add([b-t*0.006,b+d*l*0.4,b+d*l*0.75+Vector((0,0,-0.004)),b+d*l+Vector((0,0,-0.010))],q,0.0042,0.0042,prof=lambda z:1-0.45*z,sides=6)
    F=[(i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m) for i in range(len(P)-1) for j in range(m)]; F.append(tuple((len(P)-1)*m+j for j in range(m))); o=mesh("tail",V,F,mat); seamuv(o,U,m); subd(o,1)
    if fr: T.build("fringe",fr)
    return o
def goggles(f,brass,lea,lens,strapm,hairlift=0.056,z=1.812,tilt=30,R=0.047,sep=0.058):
    K=f.k; L=[]; hb=f.headbvh   # in head space (rest), moved with the head afterwards
    c=Vector(f.F((0,-0.30,z))); h=hb.ray_cast(c,Vector((0,1,0))); y=h[0].y-hairlift*K
    for sx in (1,-1):
        M=Matrix.Translation((sx*sep*K,y,f.F((0,0,z))[2]))@Matrix.Rotation(math.radians(sx*13),4,"Z")@Matrix.Rotation(math.radians(90-tilt),4,"X"); k=K*R
        L.append(lathe("cup",[(0.80*k,-0.62*k),(1.02*k,-0.60*k),(1.10*k,-0.45*k),(1.02*k,-0.05*k),(0.98*k,0.12*k),(0.80*k,0.12*k)],lea,64,M)); subd(L[-1],1)
        L.append(lathe("ring",[(0.80*k,0.05*k),(1.08*k,0.05*k),(1.14*k,0.10*k),(1.14*k,0.30*k),(1.08*k,0.38*k),(0.98*k,0.40*k),(0.90*k,0.38*k),(0.86*k,0.30*k),(0.86*k,0.20*k),(0.80*k,0.18*k)],brass,72,M)); subd(L[-1],1)
        L.append(lathe("lens",[(0.0001,0.36*k),(0.25*k,0.355*k),(0.5*k,0.33*k),(0.75*k,0.275*k),(0.88*k,0.22*k)],lens,64,M))
        for i in range(8): a=2*math.pi*i/8+0.2; L.append(rivet(M@Matrix.Translation((math.cos(a)*1.01*k,math.sin(a)*1.01*k,0.36*k)),0.085*k,brass,0.03*k))
        L.append(torus("grip",1.12*k,0.035*k,(0,0,0),(0,0,0),brass,64,8)); L[-1].matrix_world=M@Matrix.Translation((0,0,0.20*k))
    zz=f.F((0,0,z))[2]; L.append(rope("bridge",[(-sep*K*0.42,y-0.012*K,zz+0.006*K),(0,y-0.019*K,zz+0.010*K),(sep*K*0.42,y-0.012*K,zz+0.006*K)],0.0085*K,brass))
    P=[];Q=[]; C=Vector(f.F((0,0.0,z-0.012)))
    for i in range(61):
        a=math.radians(28+i/60*304); d=Vector((math.sin(a),-math.cos(a),0)); b=abs(i/60-0.5)*2; h=cast([hb],C-Vector((0,0,0.02*K*(1-b))),d); P.append(h[0]+d*((0.030+0.026*max(0,(b-0.6)/0.4))*K)); Q.append(d)
    for _ in range(3): P=[P[0]]+[(P[i-1]+P[i]*2+P[i+1])/4 for i in range(1,60)]+[P[-1]]
    L.append(ribbon("gstrap",P,Q,0.036*K,0.004*K,strapm)); 
    for side,i in ((1,7),(-1,53)): L.append(buckle(frame_at(P,Q,i/60),0.046*K,0.030*K,brass,0.0026*K,0.006*K))
    bpy.context.view_layer.update()
    for o in L: o.matrix_world=f.headM@o.matrix_world
    return L
