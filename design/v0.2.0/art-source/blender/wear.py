# Clothes and equipment
from rig import *; from mats import *
def applymods(o):
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); old=o.data; o.modifiers.clear(); o.data=me; me.name=old.name; return o
def faces(f,ks): fs=np.empty(len(f.o.data.polygons),dtype=np.int32); f.o.data.attributes[".sculpt_face_set"].data.foreach_get("value",fs); return np.isin(fs,ks)
def lap(V,E,n,k=0.5,fix=None):
    deg=np.zeros(len(V)); np.add.at(deg,E[:,0],1); np.add.at(deg,E[:,1],1)
    for _ in range(n):
        s=np.zeros_like(V); np.add.at(s,E[:,0],V[E[:,1]]); np.add.at(s,E[:,1],V[E[:,0]]); m=s/np.maximum(deg,1)[:,None]; d=(m-V)*k
        if fix is not None: d*=(1-fix)[:,None]
        V=V+d
    return V
def garment(f,name,ks,keep=None,off=0.01,smoothit=6,mat=None,minoff=0.004,bvh=None):
    """copies a part of the posed body, lifts it off the skin and smooths the anatomy away. keep(rest position) chooses faces, off can depend on the rest position"""
    me=f.o.data; sel=faces(f,ks); R=f.rest; F=[]; 
    for p in me.polygons:
        if sel[p.index]:
            c=R[list(p.vertices)].mean(0)
            if keep is None or keep(c): F.append(tuple(p.vertices))
    used=np.unique(np.array([i for q in F for i in q])); mp={int(i):j for j,i in enumerate(used)}; nr=normals(f); V=f.v[used]; o_=np.array([off(R[i]) if callable(off) else off for i in used]); V=V+nr[used]*o_[:,None]; F=[tuple(mp[i] for i in q) for q in F]
    # weld small leftovers: smooth, then push out of the skin again
    E=np.array(sorted({tuple(sorted((q[i],q[(i+1)%len(q)]))) for q in F for i in range(len(q))})); V=lap(V,E,smoothit)
    bvh=bvh or f.bvh
    for i in range(len(V)):
        h=bvh.find_nearest(Vector(V[i])); d=(Vector(V[i])-h[0]); s=d.length*(1 if d.dot(h[1])>0 else -1); m=max(minoff,o_[i]*0.6)
        if s<m: V[i]=np.array(h[0]+h[1]*m)
    o=mesh(name,V,F,mat); ul=me.uv_layers[0].data; lu=o.data.uv_layers.new(name="UVMap").data; k=0; inv=used
    old={}
    for p in me.polygons:
        if sel[p.index]: old[tuple(p.vertices)]=[tuple(ul[l].uv) for l in p.loop_indices]
    for p in o.data.polygons:
        q=old[tuple(int(inv[i]) for i in p.vertices)]
        for l,uvw in zip(p.loop_indices,q): lu[l].uv=uvw
    for g in f.o.vertex_groups: o.vertex_groups.new(name=g.name)
    for j,i in enumerate(used):
        for g in me.vertices[int(i)].groups: o.vertex_groups[g.group].add([j],g.weight,"REPLACE")
    o["used"]=[int(i) for i in used]; return o
def border(o):
    from collections import Counter
    c=Counter(); 
    for p in o.data.polygons:
        for e in p.edge_keys: c[e]+=1
    return [e for e,k in c.items() if k==1]
def drape(f,o,frames=22,shrink=-0.08,pin=None,stiff=8,bend=0.4,mass=0.25,quality=8,gravity=1.0,subs=1,selfc=False,dist=0.004,collide=()):
    sc=bpy.context.scene; b=border(o); 
    if subs: m=o.modifiers.new("s","SUBSURF"); m.levels=m.render_levels=subs; bpy.context.view_layer.update(); applymods(o)
    B={i for e in border(o) for i in e}; vg=o.vertex_groups.new(name="pin"); V=co(o)
    for i in range(len(V)):
        w=1.0 if i in B else (pin(V[i]) if pin else 0.0)
        if w>0: vg.add([i],w,"REPLACE")
    cols=[f.o]+list(collide); made=[]
    for c in cols:
        if not any(m.type=="COLLISION" for m in c.modifiers): made.append((c,c.modifiers.new("col","COLLISION"))); c.collision.thickness_outer=dist; c.collision.cloth_friction=12
    m=o.modifiers.new("cloth","CLOTH"); s=m.settings; s.quality=quality; s.mass=mass; s.tension_stiffness=s.compression_stiffness=stiff; s.shear_stiffness=stiff*0.5; s.bending_stiffness=bend; s.vertex_group_mass="pin"; s.shrink_min=shrink; s.shrink_max=shrink; s.effector_weights.gravity=gravity; s.air_damping=3
    m.collision_settings.distance_min=dist; m.collision_settings.collision_quality=3; m.collision_settings.use_self_collision=selfc; m.collision_settings.self_distance_min=0.003; m.point_cache.frame_start=1; m.point_cache.frame_end=frames+2; sc.frame_start=1; sc.frame_end=frames+2
    for fr in range(1,frames+1): sc.frame_set(fr)
    applymods(o); sc.frame_set(1)
    for c,q in made: c.modifiers.remove(q)
    g=o.vertex_groups.get("pin"); o.vertex_groups.remove(g); smooth(o); return o
def solid(o,t,bev=True,sub=1):
    m=o.modifiers.new("solid","SOLIDIFY"); m.thickness=t; m.offset=1.0; m.use_even_offset=False
    if sub: subd(o,sub)
    return o
def loops(o):     # ordered boundary loops of a mesh
    nb={}
    for a,b in border(o): nb.setdefault(a,[]).append(b); nb.setdefault(b,[]).append(a)
    out=[]; left=set(nb)
    while left:
        s=left.pop(); L=[s]; p=None; c=s
        while True:
            n=[q for q in nb[c] if q!=p and (q in left)]
            if not n: break
            p=c; c=n[0]; left.discard(c); L.append(c)
        out.append(L)
    return out
def rope(name,P,r,mat,closed=False,sides=10,flat=1.0,up=(0,0,1),taper=False,prof=None):
    T=Tubes(); P=[Vector(p) for p in P]
    if closed: P=P+[P[0],P[1]]
    T.add(P,up,r,r*flat,prof=prof or (lambda k:1.0),sides=sides); return T.build(name,mat)
def ribbon(name,P,N_,w,th,mat,closed=False,round_=0.35):   # flat strap with rounded edges, N_ are the outside normals
    prof=[(-1,0),(-1,0.6),(-0.93,1),(0,1.12),(0.93,1),(1,0.6),(1,0),(0.93,-0.3),(-0.93,-0.3)]; V=[];F=[];U=[]; n=len(P); L=0; m=len(prof)
    for i in range(n):
        p=Vector(P[i]); t=(Vector(P[(i+1)%n if closed else min(i+1,n-1)])-Vector(P[(i-1)%n if closed else max(i-1,0)])).normalized(); q=Vector(N_[i]); s=t.cross(q).normalized(); q=s.cross(t).normalized(); 
        if i: L+=(p-Vector(P[i-1])).length
        for a,b in prof: V.append(p+s*a*w/2+q*b*th); U.append((a*0.5*w*8,L*8))
    for i in range(n if closed else n-1):
        for j in range(m): a=i*m+j; b=i*m+(j+1)%m; c=((i+1)%n)*m; F.append((a,c+j,c+(j+1)%m,b))
    if not closed: F.append(tuple(range(m))); F.append(tuple((n-1)*m+j for j in reversed(range(m))))
    o=mesh(name,V,F,mat,U); subd(o,1); return o
def stitches(name,P,N_,w,mat,step=0.011,l=0.0065,r=0.0011,lift=0.0045,closed=False):
    T=Tubes(); P=[Vector(p) for p in P]; 
    for side in (-1,1):
        acc=0; 
        for i in range(len(P)-1):
            a,b=P[i],P[i+1]; d=(b-a).length; t=(b-a).normalized(); q=Vector(N_[i]).normalized(); s=t.cross(q).normalized(); x=(step-acc)%step
            while x<d: c=a+t*x+s*side*w/2+q*lift; T.add([c-t*l/2,c+q*r*0.6,c+t*l/2],q,r,r,prof=lambda k:0.65+0.35*math.sin(math.pi*k),sides=5); x+=step
            acc=(acc+d)%step
    return T.build(name,mat)
def onbody(bvhs,pts,out=0.0,n=60,frm=None,closed=False,relax=3):   # a smooth line laid over a surface
    C=catmull(pts,n); P=[];Q=[]
    for c in C:
        best=None
        for b in (bvhs if isinstance(bvhs,(list,tuple)) else [bvhs]):
            h=b.find_nearest(c)
            if h[0] is None: continue
            s=(c-h[0]).dot(h[1]); 
            if best is None or s<best[0]: best=(s,h[0],h[1])
        P.append(best[1]+best[2]*out); Q.append(best[2])
    for _ in range(relax):
        P=[P[0]]+[(P[i-1]+P[i]*2+P[i+1])/4 for i in range(1,len(P)-1)]+[P[-1]]; Q=[Q[0]]+[((Q[i-1]+Q[i]*2+Q[i+1])/4).normalized() for i in range(1,len(Q)-1)]+[Q[-1]]
    for i,p in enumerate(P):   # never below the surface
        for b in (bvhs if isinstance(bvhs,(list,tuple)) else [bvhs]):
            h=b.find_nearest(p); s=(p-h[0]).dot(h[1])
            if h[0] is not None and s<out and (p-h[0]).length<0.05: P[i]=p=h[0]+h[1]*out
    return P,Q
def frame_at(P,Q,k): i=min(max(int(k*(len(P)-1)),1),len(P)-2); t=(P[i+1]-P[i-1]).normalized(); q=Q[i].normalized(); s=t.cross(q).normalized(); q=s.cross(t).normalized(); return Matrix((( s.x,t.x,q.x,P[i].x),(s.y,t.y,q.y,P[i].y),(s.z,t.z,q.z,P[i].z),(0,0,0,1)))   # x across, y along, z outwards
def join(name,L):
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in L:
        if o.modifiers: applymods(o)
        o.select_set(True)
    bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.join(); o=bpy.context.object; o.name=name; return o
def buckle(M,w,h,mat,r=0.0032,lift=0.008,prong=True):
    a=torus("buckle",1,r/ max(w,h)*2,(0,0,0),(0,0,0),mat,48,10,1,1,5.0); V=co(a); ang=np.arctan2(V[:,1],V[:,0]); V[:,0]*=w/2; V[:,1]*=h/2; V[:,2]*=max(w,h)/2*0.9; put(a,V); L=[a]
    if prong: L.append(rope("prong",[(0,-h/2-r*0.3,r*0.6),(0,0,r*1.5),(0,h/2+r*0.3,r*0.9)],r*0.75,mat))
    b=join("buckle",L); b.matrix_world=M@Matrix.Translation((0,0,lift)); return b
def rivet(M,r,mat,lift=0.004):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=r); o=bpy.context.object; o.data.materials.append(mat); smooth(o); o.matrix_world=M@Matrix.Translation((0,0,lift))@Matrix.Diagonal((1,1,0.6,1)); return o
def lathe(name,prof,mat,seg=64,M=None,mats=None):
    V=[];F=[];m=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in prof: V.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        for j in range(m-1): F.append((i*m+j,((i+1)%seg)*m+j,((i+1)%seg)*m+j+1,i*m+j+1))
    o=mesh(name,V,F,mat); 
    if M is not None: o.matrix_world=M
    return o
def box(name,size,mat,bev=0.012,seg=4,M=None):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.name=name; V=co(o)*np.array(size); put(o,V); o.data.materials.append(mat); m=o.modifiers.new("b","BEVEL"); m.width=bev; m.segments=seg; smooth(o)
    if M is not None: o.matrix_world=M
    return o
def puffy(o,amp=0.004,size=0.05,levels=2,seed=0):   # soft uneven surface for bags and pads
    t=bpy.data.textures.new("p%d"%seed,"CLOUDS"); t.noise_scale=size; t.noise_depth=2; m=o.modifiers.new("ss","SUBSURF"); m.levels=m.render_levels=levels; d=o.modifiers.new("d","DISPLACE"); d.texture=t; d.strength=amp; d.mid_level=0.5; d.texture_coords="LOCAL"; return o

def over(bvhs,C,pts,out=0.003,n=60,reach_=0.05,relax=5):   # lays a line over everything the body wears, seen from its centre
    C=Vector(C); c=catmull(pts,n); P=[];Q=[]
    for p in c:
        d=(p-C); L=d.length; d.normalize(); best=None; o=C+d*(L+reach_)
        for b in bvhs:
            h=b.ray_cast(o,-d,L+reach_)
            if h[0] is not None and (best is None or h[3]<best[2]): best=(h[0],h[1],h[3])
        P.append(best[0]+d*out if best else p.copy()); Q.append((best[1] if best and best[1].dot(d)>0.2 else d).normalized())
    for _ in range(relax):
        P=[P[0]]+[(P[i-1]+P[i]*2+P[i+1])/4 for i in range(1,n-1)]+[P[-1]]; Q=[Q[0]]+[((Q[i-1]+Q[i]*2+Q[i+1])/4).normalized() for i in range(1,n-1)]+[Q[-1]]
    return P,Q
