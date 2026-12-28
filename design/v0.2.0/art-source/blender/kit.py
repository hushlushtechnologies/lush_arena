import bpy, math, os
from mathutils import Vector, Matrix
HERE=os.path.dirname(os.path.abspath(__file__))
LIVE=bool(os.environ.get("LIVE")); TAG="_live" if LIVE else ""   # LIVE=1 builds a figure in its relaxed pose, for movement
def gpu(sc,samples=64,w=900,h=1100,transparent=False):
    sc.render.engine="CYCLES"; p=bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type="OPTIX"; p.refresh_devices()
    for d in p.devices: d.use=(d.type=="OPTIX")
    c=sc.cycles; c.device="GPU"; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=0.02; c.use_denoising=True
    try: c.denoiser="OPENIMAGEDENOISE"; c.denoising_use_gpu=True
    except Exception as e: print("den",e)
    c.max_bounces=8; c.transparent_max_bounces=12
    sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.resolution_percentage=100; sc.render.film_transparent=transparent
    sc.render.image_settings.file_format="PNG"; sc.render.image_settings.color_mode="RGBA" if transparent else "RGB"
    sc.view_settings.view_transform="Khronos PBR Neutral"; sc.view_settings.look="None"; sc.render.use_persistent_data=True
def aim(o,t):
    o.rotation_mode="QUATERNION"; o.rotation_quaternion=(Vector(t)-o.location).to_track_quat("-Z","Y")
def light(sc,name,loc,target,size,power,color=(1,1,1),spread=math.pi):
    l=bpy.data.lights.new(name,"AREA"); l.shape="DISK"; l.size=size; l.energy=power; l.color=color; l.spread=spread; o=bpy.data.objects.new(name,l); o.location=loc; aim(o,target); sc.collection.objects.link(o); return o
def world(sc,color=(0.9,0.92,1),s=0.5):
    w=bpy.data.worlds.new("W"); sc.world=w; w.use_nodes=True; b=next(n for n in w.node_tree.nodes if n.type=="BACKGROUND"); b.inputs[0].default_value=(*color,1); b.inputs[1].default_value=s
def camera(sc,loc,target,lens=85):
    c=bpy.data.cameras.new("C"); c.lens=lens; o=bpy.data.objects.new("C",c); o.location=loc; aim(o,target); sc.collection.objects.link(o); sc.camera=o; return o
def shot(sc,name):
    sc.render.filepath=os.path.join(HERE,"r",name+".png"); bpy.ops.render.render(write_still=True)
def principled(name,color,rough=0.5,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value=(*color,1); b.inputs["Roughness"].default_value=rough
    for a,v in k.items(): b.inputs[a.replace("_"," ")].default_value=v
    return m
def subd(o,l=2):
    m=o.modifiers.new("sub","SUBSURF"); m.levels=l; m.render_levels=l; return m
def smooth(o):
    o.data.polygons.foreach_set("use_smooth",[True]*len(o.data.polygons)); o.data.update()
