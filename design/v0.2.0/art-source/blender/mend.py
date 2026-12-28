# mend.py <name> : small spots of the colour picture that the painter could not reach stay grey. They take the colour next to them on the same part. bake.py calls it at the end
import bpy,sys,os,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); GREY=188/255
CALM=dict(pixel=("low_coat","low_cuff"))      # white cloth: dark grey marks from deep folds do not belong on it
def pic(n,k): i=bpy.data.images.load(os.path.join(HERE,"r","bk",n+"_"+k+".png"),check_existing=False); i.colorspace_settings.name="Non-Color"; a=np.empty(i.size[0]*i.size[1]*4,dtype=np.float32); i.pixels.foreach_get(a); return i,a.reshape(i.size[1],i.size[0],4)
def put(i,a): i.pixels.foreach_set(a.ravel()); i.file_format="PNG"; i.save(); bpy.data.images.remove(i)
def mend(n,low):
    f=os.path.join(HERE,"r","bk",n+"_col.png"); i=bpy.data.images.load(f,check_existing=False); i.colorspace_settings.name="Non-Color"; S=i.size[0]; a=np.empty(S*S*4,dtype=np.float32); i.pixels.foreach_get(a); a=a.reshape(S,S,4); c=a[:,:,:3]
    part=np.zeros((S,S),dtype=np.int16)      # which part of the figure owns a pixel
    for k,o in enumerate(low,1):
        me=o.data
        if "atlas" not in me.uv_layers: continue
        me.calc_loop_triangles(); T=np.empty(len(me.loop_triangles)*3,dtype=np.int32); me.loop_triangles.foreach_get("loops",T); q=np.empty(len(me.loops)*2,dtype=np.float32); me.uv_layers["atlas"].data.foreach_get("uv",q); P=q.reshape(-1,2)[T].reshape(-1,3,2)*S-0.5
        for A,B,C in P:
            x0,y0=np.maximum(np.floor(np.minimum(np.minimum(A,B),C)).astype(int)-1,0); x1,y1=np.minimum(np.ceil(np.maximum(np.maximum(A,B),C)).astype(int)+2,S); d=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])
            if abs(d)<1e-6 or x1<=x0 or y1<=y0: continue
            X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1)); u=((X-A[0])*(C[1]-A[1])-(Y-A[1])*(C[0]-A[0]))/d; v=((B[0]-A[0])*(Y-A[1])-(B[1]-A[1])*(X-A[0]))/d; e=1.0/max(1.0,abs(d)**0.5); part[y0:y1,x0:x1][(u>-e)&(v>-e)&(u+v<1+e)]=k
    bad=(np.abs(c-GREY)<0.0012).all(2)&(part>0); white=np.isin(part,[k for k,o in enumerate(low,1) if o.name.startswith(CALM.get(n,("-",)))])
    if white.any():
        hi=c.max(2); lo=c.min(2); top=np.median(hi[white]); dirt=white&(hi-lo<0.16*hi)&(hi<0.93*top)
        for _ in range(3): dirt=white&(dirt|np.roll(dirt,1,0)|np.roll(dirt,-1,0)|np.roll(dirt,1,1)|np.roll(dirt,-1,1))
        bad|=dirt; print("calmed %d points of white cloth"%dirt.sum(),flush=True)
        for k in ("orm","nrm"):
            j,q=pic(n,k); f_=S//q.shape[0]; w_=white[::f_,::f_]; d_=dirt.reshape(q.shape[0],f_,q.shape[1],f_).any((1,3))
            if k=="orm": q[:,:,0]=np.where(w_,np.maximum(q[:,:,0],0.62),q[:,:,0]); q[:,:,0]=np.where(d_,np.maximum(q[:,:,0],0.85),q[:,:,0])
            else: q[d_,:3]=(0.5,0.5,1.0)
            put(j,q)
    first=int(bad.sum()); share=first/max(1,(part>0).sum()); ok=(part>0)&~bad
    for r in range(260):
        y,x=np.where(bad); s=np.zeros((len(y),3)); w=np.zeros(len(y))
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)): Y=(y+dy)%S; X=(x+dx)%S; g=ok[Y,X]&(part[Y,X]==part[y,x]); s+=c[Y,X]*g[:,None]; w+=g
        g=w>0
        if not g.any(): break
        c[y[g],x[g]]=s[g]/w[g][:,None]; ok[y[g],x[g]]=True; bad[y[g],x[g]]=False
    i.pixels.foreach_set(a.ravel()); i.filepath_raw=f; i.file_format="PNG"; i.save(); bpy.data.images.remove(i); print("mended %d spots, %.1f percent of the figure"%(first,share*100),flush=True)
if __name__=="__main__": n=sys.argv[sys.argv.index("--")+1]; sc=bpy.context.scene; mend(n,[bpy.data.objects[x] for x in sc["low"] if x in bpy.data.objects])
