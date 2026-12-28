# depth.py -- name w h camx camy camz tx ty tz lens : near = white, far = black, so that the page can move the picture in depth
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from studio import *
a=sys.argv[sys.argv.index("--")+1:]; sc=bpy.context.scene; n=a[0]; w,h=map(int,a[1:3]); v=list(map(float,a[3:])); studio(sc,4,w,h,True,c=(0,0,v[5])); camera(sc,v[:3],v[3:6],v[6])
m=bpy.data.materials.new("depth"); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=t.nodes.new("ShaderNodeOutputMaterial"); e=t.nodes.new("ShaderNodeEmission"); r=t.nodes.new("ShaderNodeMapRange"); c=t.nodes.new("ShaderNodeCameraData"); r.inputs["From Min"].default_value=3.05; r.inputs["From Max"].default_value=2.05; t.links.new(c.outputs["View Z Depth"],r.inputs["Value"]); t.links.new(r.outputs[0],e.inputs["Color"]); t.links.new(e.outputs[0],o.inputs[0])
sc.view_layers[0].material_override=m; sc.view_settings.view_transform="Raw"; sc.cycles.use_denoising=False; shot(sc,n)
