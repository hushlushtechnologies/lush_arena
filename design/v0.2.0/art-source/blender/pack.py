# Packs flat pieces of several objects closely into one square picture (raster search), keeps their size relation
import numpy as np, math
def pack(objs,layer="atlas",R=512,fill=0.66,gap=1):
    isl=[]      # every piece: object, its loops, its triangles
    for o in objs:
        me=o.data; nl=len(me.loops); q=np.empty(nl*2); me.uv_layers[layer].data.foreach_get("uv",q); q=q.reshape(-1,2); vi=np.empty(nl,dtype=np.int32); me.loops.foreach_get("vertex_index",vi); par=list(range(len(me.polygons)))
        def find(a):
            while par[a]!=a: par[a]=par[par[a]]; a=par[a]
            return a
        seen={}
        for p in me.polygons:
            for l in p.loop_indices:
                k=(int(vi[l]),round(q[l,0]*2e4),round(q[l,1]*2e4))
                if k in seen: a,b=find(seen[k]),find(p.index); par[a]=b
                else: seen[k]=p.index
        G={}
        for p in me.polygons: G.setdefault(find(p.index),[]).append(p)
        for ps in G.values():
            L=[];T=[]
            for p in ps:
                li=list(p.loop_indices); b=len(L); L+=li; T+=[(b,b+i,b+i+1) for i in range(1,len(li)-1)]
            isl.append([o,np.array(L),q[L].copy(),np.array(T)])
    for s in isl:      # smallest box
        P=s[2]-s[2].mean(0); best=None
        for a in np.radians(np.arange(0,90,3)):
            c,n=math.cos(a),math.sin(a); r=P@np.array([[c,-n],[n,c]]); w,h=r.max(0)-r.min(0)
            if best is None or w*h<best[0]: best=(w*h,r-r.min(0))
        s[2]=best[1]; t=s[2][s[3]]; s.append(float(np.abs((t[:,1,0]-t[:,0,0])*(t[:,2,1]-t[:,0,1])-(t[:,1,1]-t[:,0,1])*(t[:,2,0]-t[:,0,0])).sum()/2))
    A=sum(s[4] for s in isl); order=sorted(range(len(isl)),key=lambda i:-float(np.prod(np.ptp(isl[i][2],axis=0)))); k=math.sqrt(fill/A)*R
    def mask(P,T):
        w,h=np.ceil(P.max(0)+2*gap+1).astype(int); m=np.zeros((h,w),bool); Q=P+gap+0.5
        for a,b,c in Q[T]:
            x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int); x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int); x1=min(x1,w-1); y1=min(y1,h-1)
            if x1-x0<=1 and y1-y0<=1: m[y0:y1+1,x0:x1+1]=True; continue
            X,Y=np.meshgrid(np.arange(x0,x1+1)+0.0,np.arange(y0,y1+1)+0.0); d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
            if abs(d)<1e-9: m[y0:y1+1,x0:x1+1]=True; continue
            u=((X-a[0])*(c[1]-a[1])-(Y-a[1])*(c[0]-a[0]))/d; v=((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))/d; e=0.75*(abs(b-a).max()+abs(c-a).max())/abs(d); e=min(e,0.6); m[y0:y1+1,x0:x1+1]|=(u>=-e)&(v>=-e)&(u+v<=1+e)
        z=m.copy()
        for _ in range(gap): y=z.copy(); y[1:]|=z[:-1]; y[:-1]|=z[1:]; y[:,1:]|=z[:,:-1]; y[:,:-1]|=z[:,1:]; z=y
        return z
    for att in range(30):
        occ=np.zeros((R,R)); put=[]; ok=True; F=None
        for i in order:
            P=isl[i][2]*k*min(1,0.93*R/(np.ptp(isl[i][2],axis=0).max()*k)); m=mask(P,isl[i][3]); best=None
            if F is None: F=np.fft.rfft2(occ,(R,R))
            for r in range(4 if max(m.shape)>10 else 2):
                z=np.rot90(m,r); h,w=z.shape
                if h>R or w>R: continue
                C=np.fft.irfft2(F*np.conj(np.fft.rfft2(z.astype(float),(R,R))),(R,R))[:R-h+1,:R-w+1]; f=np.argwhere(C<0.5)
                if len(f): v=(f[:,0]+h*0.5)*1.0+(f[:,1]+w*0.5)*0.02; j=int(np.argmin(v)); b=(v[j]+h*0.5,f[j],r,z); best=b if best is None or b[0]<best[0] else best
            if best is None: ok=False; break
            _,(y,x),r,z=best; occ[y:y+z.shape[0],x:x+z.shape[1]]+=z; F=None; put.append((i,x,y,r,m.shape,P))
        if ok: break
        k*=0.965
    for i,x,y,r,(h,w),P in put:
        o,L=isl[i][:2]; Q=P+gap+0.5; X,Y=Q[:,0],Q[:,1]      # same turns as rot90 on the picture (row = y)
        for _ in range(r): X,Y,w,h=Y,w-X,h,w
        U=np.stack([(X+x)/R,(Y+y)/R],1); u=o.data.uv_layers[layer].data
        for l,c in zip(L,U): u[int(l)].uv=c
    print("packed",len(isl),"pieces, tries",att+1,"filled %.0f%%"%(A*k*k/R/R*100))
