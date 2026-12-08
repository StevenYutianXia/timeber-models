"""Editable Nanchan Hall delivery from the companion viewer's mesh manifest.
Run with Blender 5.2+: --background --factory-startup --python export_blender.py -- --input model-data.json
The generated scene is a documented teaching reconstruction, not a survey or conservation model.
"""
import argparse
import json
import math
from pathlib import Path
import struct
import sys

import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Quaternion, Vector

ROOT = Path(__file__).resolve().parents[1]
C = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
CQ = C.to_quaternion()
PALETTE = {
 'timber': ('#977449', .84, 0), 'timberLight': ('#b9a079', .81, 0),
 'timberDark': ('#695037', .88, 0), 'redwood': ('#864d36', .82, 0),
 'plaster': ('#c8b99a', .90, 0), 'stone': ('#9b9a8e', .88, 0),
 'stoneDark': ('#68695f', .91, 0), 'tile': ('#636967', .87, 0),
 'tileDark': ('#4c5352', .92, 0), 'bronze': ('#b79552', .42, 1),
}
LAYER_DEFAULTS = [
 ('base','台基 · 柱础',0), ('columns','柱网 · 阑额',1.4), ('walls','围护 · 门窗',1),
 ('interior','佛坛 · 彩塑',2.8),
 ('brackets','斗栱 · 铺作',4), ('frame','梁架 · 槫',7.5), ('rafters','椽望 · 角梁',11), ('roof','瓦作 · 屋脊',15)
]


def dump(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding='utf8')


def linear(c):
    return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4


def color(hexcode):
    return tuple(linear(int(hexcode[i:i+2], 16) / 255) for i in (1,3,5)) + (1,)


def make_materials():
    mats = {}
    for key, (h, rough, metal) in PALETTE.items():
        mat = bpy.data.materials.new('M_' + key)
        # 5.2 materials have nodes by default. Set only if a template did not.
        if not mat.node_tree:
            mat.use_nodes = True
        bs = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        bs.inputs['Base Color'].default_value = color(h)
        bs.inputs['Roughness'].default_value = rough
        bs.inputs['Metallic'].default_value = metal
        bs.inputs['IOR'].default_value = 1.5
        mat.diffuse_color = color(h)
        mat.roughness = rough
        mat.metallic = metal
        mat['source_material_key'] = key
        mats[key] = mat
    return mats


def enrich_blend_materials(mats):
    """Applied only after GLB export; the exchange asset retains plain PBR values."""
    for key, mat in mats.items():
        if key == 'bronze':
            continue
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        bs = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
        tex = nodes.new('ShaderNodeTexCoord'); tex.location = (-800, 100)
        noise = nodes.new('ShaderNodeTexNoise'); noise.location = (-420,100)
        noise.inputs['Scale'].default_value = 7 if key in ('stone','stoneDark','plaster') else 3.0
        noise.inputs['Detail'].default_value = 2.5
        if key.startswith('timber') or key in ('redwood','facadeWood','rafterRed'):
            vec = nodes.new('ShaderNodeVectorMath'); vec.operation='MULTIPLY'; vec.location=(-620,100)
            vec.inputs[1].default_value = (1.8, 65.0, 65.0)
            links.new(tex.outputs['Generated'],vec.inputs[0]); links.new(vec.outputs[0],noise.inputs['Vector'])
        else:
            links.new(tex.outputs['Generated'],noise.inputs['Vector'])
        rough = nodes.new('ShaderNodeMapRange'); rough.location=(-180,160)
        base = PALETTE[key][1]
        rough.inputs['From Min'].default_value=0; rough.inputs['From Max'].default_value=1
        rough.inputs['To Min'].default_value=max(.1,base-.075)
        rough.inputs['To Max'].default_value=min(.98,base+.075)
        links.new(noise.outputs['Fac'],rough.inputs['Value']); links.new(rough.outputs['Result'],bs.inputs['Roughness'])
        bump=nodes.new('ShaderNodeBump'); bump.location=(-180,-60)
        bump.inputs['Strength'].default_value=.13
        bump.inputs['Distance'].default_value=.0012 if key in ('tile','tileDark') else .002
        links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],bs.inputs['Normal'])
        mat['export_note']='GLB contains matching base PBR values; this subtle procedural relief is Blender-only.'


def make_mesh(key, source, source_scale, material, mats):
    p = np.asarray(source['positions'], dtype=np.float64).reshape(-1,3)
    indices = source.get('indices')
    if indices is None or len(indices) == 0:
        indices = np.arange(len(p), dtype=np.int64)
    indices = np.asarray(indices, dtype=np.int64).reshape(-1,3)
    p *= np.asarray(source_scale, dtype=np.float64)
    p = np.column_stack((p[:,0], -p[:,2], p[:,1]))
    me = bpy.data.meshes.new('G_' + key[:48])
    me.from_pydata(p.tolist(), [], indices.tolist())
    me.update(calc_edges=True)
    original = {'vertices':len(me.vertices),'triangles':len(me.polygons)}
    uv = source.get('uv') or source.get('uvs')
    if uv and len(uv) == len(p)*2:
        uvs=np.asarray(uv,dtype=np.float64).reshape(-1,2)
        layer=me.uv_layers.new(name='UVMap')
        loopuv=np.asarray([uvs[l.vertex_index] for l in me.loops],dtype=np.float32)
        layer.data.foreach_set('uv',loopuv.ravel())
    # Three.js vertices are duplicated for normals/UV seams. Weld coordinates while
    # retaining Blender's per-loop UV data; this makes each wooden/stone part editable.
    bm=bmesh.new();bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-7)
    bmesh.ops.dissolve_degenerate(bm,edges=bm.edges[:],dist=1e-8)
    loose=[v for v in bm.verts if not v.link_faces]
    if loose: bmesh.ops.delete(bm,geom=loose,context='VERTS')
    if bm.faces: bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    for face in bm.faces: face.smooth=True
    for edge in bm.edges:
        edge.smooth = edge.is_manifold and edge.calc_face_angle(0) < math.radians(35)
    bm.to_mesh(me);bm.free();me.update()
    me.materials.append(mats.get(material,mats['timber']))
    me['geometry_key']=key
    me['source_scale_baked']=list(source_scale)
    return me,original


def geometry_key(part, geometries):
    for k in ('geometry','geometryKey','geo','key','mesh'):
        v=part.get(k)
        if isinstance(v,str) and v in geometries: return v
    raise KeyError('No geometry reference for part '+str(part.get('id')))


def safe_prop(ob,key,value):
    if value is None:return
    if isinstance(value,(str,int,float,bool)):ob[key]=value
    else:ob[key]=json.dumps(value,ensure_ascii=False)


def bounds(objects):
    bpy.context.view_layer.update()
    pts=[o.matrix_world@Vector(c) for o in objects for c in o.bound_box]
    lo=Vector(tuple(min(p[i] for p in pts) for i in range(3)))
    hi=Vector(tuple(max(p[i] for p in pts) for i in range(3)))
    return lo,hi


def topology_summary(me):
    bm=bmesh.new();bm.from_mesh(me)
    metrics={
        'vertices':len(bm.verts),'triangles':sum(len(f.verts)-2 for f in bm.faces),
        'boundary_edges':sum(e.is_boundary for e in bm.edges),
        'nonmanifold_edges':sum(len(e.link_faces)>2 for e in bm.edges),
        'wire_edges':sum(e.is_wire for e in bm.edges),
        'degenerate_faces':sum(f.calc_area()<1e-10 for f in bm.faces),
        'volume':bm.calc_volume(signed=True),
    }
    bm.free();return metrics


def parse_glb(path):
    raw=path.read_bytes()
    magic,version,total=struct.unpack_from('<III',raw,0)
    if magic != 0x46546C67 or version != 2 or total != len(raw):raise ValueError('Invalid GLB header')
    off=12;doc=None
    while off<len(raw):
        length,kind=struct.unpack_from('<II',raw,off);off+=8
        if kind==0x4E4F534A: doc=json.loads(raw[off:off+length].decode('utf8'))
        off+=length
    if doc is None:raise ValueError('No GLB JSON chunk')
    tris=[]
    for mesh in doc.get('meshes',[]):
        tris.append(sum(doc['accessors'][pr['indices']]['count']//3 for pr in mesh['primitives'] if pr.get('mode',4)==4))
    return {'bytes':len(raw),'nodes':len(doc.get('nodes',[])),'meshes':len(doc.get('meshes',[])),
        'materials':len(doc.get('materials',[])),'animations':len(doc.get('animations',[])),
        'unique_mesh_triangles':sum(tris),'instanced_triangles':sum(tris[n['mesh']] for n in doc.get('nodes',[]) if 'mesh' in n),
        'extensions':doc.get('extensionsUsed',[]),'mesh_nodes':sum('mesh' in n for n in doc.get('nodes',[]))}


def setup_view(scene, asset_objects):
    lo,hi=bounds(asset_objects);center=(lo+hi)*.5
    data=bpy.data.cameras.new('Camera_Overview');cam=bpy.data.objects.new('Camera_Overview',data)
    scene.collection.objects.link(cam);cam.location=center+Vector((22,-28,20))
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();data.lens=48
    scene.camera=cam;data.clip_end=250
    for name,loc,energy,size in [('Key',(6,-12,23),2400,12),('Fill',(-16,-3,12),1500,10),('Rim',(0,13,18),2000,9)]:
        light=bpy.data.lights.new('Light_'+name,'AREA');light.energy=energy;light.shape='DISK';light.size=size
        ob=bpy.data.objects.new('Light_'+name,light);scene.collection.objects.link(ob);ob.location=loc
        ob.rotation_euler=(center-ob.location).to_track_quat('-Z','Y').to_euler()
    scene.world=bpy.data.worlds.new('World_Studio');scene.world.use_nodes=True
    bg=next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND')
    bg.inputs['Color'].default_value=(.23,.27,.29,1);bg.inputs['Strength'].default_value=.65
    scene.render.engine='BLENDER_EEVEE'
    scene.render.resolution_x=1600;scene.render.resolution_y=1200;scene.render.resolution_percentage=100
    scene.view_settings.view_transform='AgX'
    for scr in bpy.data.screens:
        for area in scr.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.region_3d.view_distance=27
                space.region_3d.view_location=center
                space.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
                space.shading.type='MATERIAL'
                space.clip_end=300


def add_motion_rig(scene, parts, objects, layers, layer_parents):
    """Two keyed controls, a shared construction translation, and one spread offset per mesh."""
    controllers = []
    for name, start, end in [('构造展开', 1, 80), ('同层散开', 80, 140)]:
        control = bpy.data.objects.new('CTRL_' + name, None)
        scene.collection.objects.link(control)
        control.empty_display_size = .18
        control['用途'] = '本地 X 从0到1，对应' + name + '比例'
        # Set only X. Native constraints preserve a mesh object's editable local location.
        for frame, value in [(start, 0.0), (end, 1.0)]:
            control.location.x = value
            control.keyframe_insert(data_path='location', index=0, frame=frame)
        curves = control.animation_data.action.layers[0].strips[0].channelbags[0].fcurves
        for curve in curves:
            for key in curve.keyframe_points:
                key.interpolation = 'LINEAR'
        controllers.append(control)

    def add_offset(owner, control, source_offset):
        if not any(source_offset):
            return
        offset = C @ Vector(source_offset)
        constraint = owner.constraints.new('TRANSFORM')
        constraint.name = control.name[5:]
        constraint.target = control
        constraint.target_space = constraint.owner_space = 'LOCAL'
        constraint.map_from = constraint.map_to = 'LOCATION'
        constraint.mix_mode = 'ADD'
        constraint.from_max_x = 1
        for axis, value in zip('xyz', offset):
            setattr(constraint, 'map_to_' + axis + '_from', 'X')
            setattr(constraint, 'to_max_' + axis, value)

    shared = {}
    for ob, part in zip(objects, parts):
        layer = part['layer']
        stage = tuple(part['layerOffset'])
        key = (layer, stage)
        if key not in shared:
            group = bpy.data.objects.new(f'COURSE_{len(shared)+1:03}_{part["system"]}_{part["course"]}', None)
            layers[layer].objects.link(group)
            group.parent = layer_parents[layer]
            group.empty_display_size = .12
            group['用途'] = '共享此构造位移的部件'
            add_offset(group, controllers[0], stage)
            shared[key] = group
        ob.parent = shared[key]
        add_offset(ob, controllers[1], part['spreadOffset'])
    scene.frame_set(1)
    return {'controls': len(controllers), 'shared_construction_groups':len(shared),
            'animated_channels':2, 'keyframe_points':4}


def main():
    argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    ap=argparse.ArgumentParser();ap.add_argument('--input',default=str(ROOT/'tools/model-data.json'))
    ap.add_argument('--out',default=str(ROOT/'models'))
    ap.add_argument('--qa-only',action='store_true');args=ap.parse_args(argv)
    out=Path(args.out);out.mkdir(parents=True,exist_ok=True);qadir=ROOT/'qa/v4';qadir.mkdir(parents=True,exist_ok=True)
    temporary_directory=qadir/'tmp';temporary_directory.mkdir(exist_ok=True)
    bpy.context.preferences.filepaths.temporary_directory=str(temporary_directory)
    data=json.loads(Path(args.input).read_text(encoding='utf8'))
    # Factory background invocation owns this scene; no user session is changed.
    for ob in list(bpy.data.objects):bpy.data.objects.remove(ob,do_unlink=True)
    for col in list(bpy.data.collections):bpy.data.collections.remove(col)
    scene=bpy.context.scene;scene.name='Nanchan_Hall_Teaching_Reconstruction';scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
    scene.unit_settings.length_unit='METERS';scene.frame_start=1;scene.frame_end=140
    scene.render.fps=24
    PALETTE.update({k:(v[0],v[2],v[3]) for k,v in data.get('palette',{}).items()})
    missing_materials=sorted({p.get('material','timber') for p in data['parts']}-set(PALETTE))
    if missing_materials:raise ValueError('Source materials missing from export palette: '+str(missing_materials))
    mats=make_materials();layers={};layer_parents={}
    plan=data.get('plan',{});layer_specs=plan.get('layers') or [{'id':k,'name':n,'lift':v} for k,n,v in LAYER_DEFAULTS]
    for i,l in enumerate(layer_specs):
        col=bpy.data.collections.new(f'{i+1:02d}_{l["id"]}_{l.get("name",l["id"])}');scene.collection.children.link(col)
        par=bpy.data.objects.new('LAYER_'+l['id'],None);par.empty_display_type='PLAIN_AXES';par.empty_display_size=.35
        col.objects.link(par);par['layer']=l['id']
        layers[l['id']]=col;layer_parents[l['id']]=par
    scene.frame_set(1)
    meshes={};objects=[]
    for index,part in enumerate(data['parts']):
        gkey=geometry_key(part,data['geometries']);scale=part.get('scale') or [1,1,1];mat=part.get('material','timber')
        cache=(gkey,tuple(round(float(x),10) for x in scale),mat)
        if cache not in meshes:
            mesh,_=make_mesh(f'{len(meshes):05d}_{gkey}',data['geometries'][gkey],scale,mat,mats)
            meshes[cache]=mesh
        mesh=meshes[cache];pid=str(part.get('id',f'part_{index:05d}'))
        ob=bpy.data.objects.new(pid+'__'+part.get('name','构件'),mesh)
        layer=part.get('layer','frame')
        if layer not in layers:raise ValueError('Unknown layer '+layer)
        layers[layer].objects.link(ob);ob.parent=layer_parents[layer]
        pos=part.get('position') or [0,0,0];ob.location=C@Vector(pos)
        q=part.get('quaternion') or [0,0,0,1];qt=Quaternion((q[3],q[0],q[1],q[2]))
        ob.rotation_mode='QUATERNION';ob.rotation_quaternion=CQ@qt@CQ.conjugated();ob.scale=(1,1,1)
        for key in ('id','name','layer','assembly','description','evidence','system','module','moduleKey',
                    'course','kind','evidenceId','evidenceTitle','evidenceURL','support','supportPart','direction','row','column','evidenceLevel',
                    'partType','layoutVersion'):
            safe_prop(ob,key,part.get(key))
        for key in ('anchor','layerOffset','spreadOffset','position','scale','quaternion'):
            ob[key] = [float(v) for v in part[key]]
        ob['model_version'] = '4.0.0'
        if part['connections']:
            ob['connections'] = json.dumps(part['connections'], ensure_ascii=False, separators=(',',':'))
        ob['geometry_key']=gkey;ob['source_axes']='Y up, +Z south → Blender Z up, -Y south'
        ob['assembly_location']=list(ob.location);ob['survey_status']='公开研究基础上的参数化教学复原；局部细节推定'
        objects.append(ob)
    bpy.context.view_layer.update()
    # Independent watertight topology and orientation check on all unique baked meshes.
    topology={m.name:topology_summary(m) for m in meshes.values()}
    topology_errors={name:rec for name,rec in topology.items() if any(rec[k] for k in ('boundary_edges','nonmanifold_edges','wire_edges','degenerate_faces')) or rec['volume'] < -1e-9}
    if topology_errors:
        raise RuntimeError('Invalid mesh topology: ' + str(list(topology_errors)[:10]))
    if args.qa_only:return
    scene['说明']='南禅寺大殿，公开研究支持的可拆解教学复原。1帧装配，80帧按构造展开，140帧同层构件散开。每件可独立选择编辑。'
    scene['依据']='张荣等，建筑史学刊2022，3(2):5–23，DOI 10.12329/20969368.2022.02001'
    scene['轴向']='米；Z向上；南为-Y；含佛坛与现存14尊像设示意'
    scene['建模声明']=plan.get('evidence','参数化教学复原，非实测扫描。')
    scene.timeline_markers.new('装配 / ASSEMBLED',frame=1);scene.timeline_markers.new('构造展开 / CONSTRUCTION',frame=80);scene.timeline_markers.new('同层散开 / SPREAD',frame=140)
    for ob in bpy.context.selected_objects:ob.select_set(False)
    for ob in objects+list(layer_parents.values()):ob.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    glbpath=out/'Nanchan_Hall_Editable.glb'
    # Stable ASCII exchange node names; Chinese labels remain in glTF extras.
    saved_names={ob:ob.name for ob in objects}
    for ob in objects:ob.name=str(ob.get('id',ob.name))
    ret=bpy.ops.export_scene.gltf(filepath=str(glbpath),export_format='GLB',use_selection=True,
        export_animations=False,export_extras=True,export_yup=True,export_apply=False,export_materials='EXPORT')
    if ret!={'FINISHED'}:raise RuntimeError('glTF export failed')
    for ob,name in saved_names.items():ob.name=name
    glb=parse_glb(glbpath)
    if glb['mesh_nodes']!=len(objects):raise RuntimeError('Export did not preserve independently named mesh nodes')
    dump(qadir/'blender-glb-verification.json',glb)
    motion=add_motion_rig(scene,data['parts'],objects,layers,layer_parents)
    enrich_blend_materials(mats);setup_view(scene,objects)
    scene.frame_set(1)
    for ob in bpy.context.selected_objects:ob.select_set(False)
    blendpath=out/'Nanchan_Hall_Editable.blend'
    ret=bpy.ops.wm.save_as_mainfile(filepath=str(blendpath),check_existing=False)
    if ret!={'FINISHED'} or not blendpath.exists() or blendpath.stat().st_size==0:raise RuntimeError('Blend save failed')
    print(f'Exported {len(objects)} components to {glbpath} and {blendpath}.', flush=True)

if __name__ == '__main__':
    main()
