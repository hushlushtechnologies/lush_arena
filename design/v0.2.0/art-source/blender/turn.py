# turn.py : parts that were built inside out are turned the right way round, piece by piece. Renders don't show it, but painting a light model from a detailed one needs it
import numpy as np, bmesh
def turn(o):
    me=o.data; nv=len(me.vertices); nf=len(me.polygons)
    if not nf: return 0,0,0
    V=np.empty(nv*3); me.vertices.foreach_get("co",V); V=V.reshape(-1,3); E=np.empty(len(me.edges)*2,dtype=np.int64); me.edges.foreach_get("vertices",E); E=E.reshape(-1,2); lab=np.arange(nv)
    while True:
        l=np.minimum(lab[E[:,0]],lab[E[:,1]]); q=lab.copy(); np.minimum.at(q,E[:,0],l); np.minimum.at(q,E[:,1],l); q=q[q]
        if (q==lab).all(): break
        lab=q
    le=np.empty(len(me.loops),dtype=np.int64); me.loops.foreach_get("edge_index",le); use=np.bincount(le,minlength=len(E)); opn=np.zeros(nv,bool); opn[lab[E[use==1][:,0]]]=True
    me.calc_loop_triangles(); T=np.empty(len(me.loop_triangles)*3,dtype=np.int64); me.loop_triangles.foreach_get("vertices",T); T=T.reshape(-1,3); L=lab[T[:,0]]; n_=np.maximum(np.bincount(lab,minlength=nv),1); C=np.stack([np.bincount(lab,V[:,k],nv)/n_ for k in range(3)],1); a,b,c=(V[T[:,k]]-C[L] for k in range(3))
    vol=np.bincount(L,np.einsum("ij,ij->i",a,np.cross(b,c))/6,nv); ar=np.bincount(L,np.linalg.norm(np.cross(b-a,c-a),axis=1)/2,nv); full=np.abs(vol)/np.maximum(ar,1e-12)**1.5      # an open sheet has no inside
    bad=(vol<0)&((~opn)|(full>0.02)); bad&=ar>0
    if o.matrix_world.determinant()<0: bad=(vol>0)&((~opn)|(full>0.02))&(ar>0)
    k=int((bad&(ar>0)).sum())
    if k:
        bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.reverse_faces(bm,faces=[f for f in bm.faces if bad[lab[f.verts[0].index]]]); bm.to_mesh(me); bm.free(); me.update()
    return k,int((ar>0).sum()),int((opn&(ar>0)).sum())
