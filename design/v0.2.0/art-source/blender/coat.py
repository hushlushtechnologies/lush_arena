# coat.py : how the lower part of PIXEL's coat hangs on the bones. Used by live.py, and again by export.py, so a change here needs no new painting.
import numpy as np
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def weights(P,z0,z1):
    """P: points, z0 and z1: lower and upper edge of the coat. The front follows the leg closely, or the thigh comes through; the back hangs more loosely."""
    x,y,z=P.T; t=ss(0,0.62,(z1-z)/(z1-z0)); l=ss(-0.10,0.10,x); front=1-ss(-0.05,0.03,y); side=np.clip(np.abs(x)/0.15,0,1)
    g=t*((0.55+0.25*side)*(1-front)+0.96*front); up=ss(z1-0.05,z1,z)*0.5; hips=1-g; s=np.minimum(hips,up)
    return dict(legL=g*l,legR=g*(1-l),hips=hips-s,spine=s)
def hang(low,co):
    """low: the light parts. Puts the weights on the coat and on the pens in its pocket (each pen is stiff: one weight for all its points)."""
    c=next(o for o in low if o.name.startswith("low_coatskirt")); z=co(c)[:,2]; z0,z1=z.min(),z.max()
    for o in low:
        if not o.name.startswith(("low_coatskirt","low_Cylinder")): continue
        P=co(o); W=weights(P if o is c else np.repeat(P.mean(0)[None],len(P),0),z0,z1)
        for g in list(o.vertex_groups): o.vertex_groups.remove(g)
        for b,w in W.items():
            g=o.vertex_groups.new(name=b)
            for i,v in enumerate(w):
                if v>1e-4: g.add([i],float(v),"REPLACE")
