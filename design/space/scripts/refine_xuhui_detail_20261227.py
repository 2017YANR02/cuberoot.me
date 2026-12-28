"""Add independent West Bund Art Center and Tank surroundings details.

This is an additive pass for the reviewed Shanghai master. Existing West Bund
roots and all other authoring collections remain untouched. The two detail
roots are separate exportable modules, with their own ids and materials.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
from pathlib import Path
from typing import Iterable

import bpy
from mathutils import Vector

SOURCE = Path.home() / 'Developer/cuberoot.me/design/space/scenes/shanghai.blend'
REVISION = 'xuhui-independent-details-20261227'
MARKER = 'spaceXuhuiIndependentDetails'
ROOT_IDS = ('westBundArtHallDetail', 'westBundTankDetail')


def sha(path: Path) -> str:
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def source_root(scene, key: str):
    matches = [o for o in scene.objects
               if (o.get('spaceXuhuiSite') or o.get('spaceBundSite')) == key]
    if len(matches) != 1:
        raise RuntimeError(f'Expected one source root for {key}, got {len(matches)}')
    return matches[0]


def mesh_uv(data: bpy.types.Mesh):
    """Give procedural boxes a stable metre-scale UV layer for Xuhui shaders."""
    if data.uv_layers:
        return
    layer = data.uv_layers.new(name='UVMap')
    if not data.vertices:
        return
    xs = [v.co.x for v in data.vertices]
    ys = [v.co.y for v in data.vertices]
    zs = [v.co.z for v in data.vertices]
    lo = Vector((min(xs), min(ys), min(zs)))
    span = Vector((max(max(xs) - min(xs), .01), max(max(ys) - min(ys), .01),
                   max(max(zs) - min(zs), .01)))
    for poly in data.polygons:
        for loop_index in poly.loop_indices:
            p = data.vertices[data.loops[loop_index].vertex_index].co
            # A planar projection is enough for the procedural finish. Keep it
            # in metre units instead of stretching it into a 0..1 square.
            layer.data[loop_index].uv = ((p.x - lo.x) / span.x, (p.z - lo.z) / span.z)


def material(role: str, color: tuple[float, float, float], *, metallic=.2,
             roughness=.55, illumination=.02, alpha=1.0):
    key = role if role == 'shanghai-illumination-uniform-v1' else f'xuhui-{role}-v1'
    cache_key = (key, tuple(round(v, 6) for v in color), metallic, roughness,
                 illumination, alpha)
    if cache_key in MATERIALS:
        return MATERIALS[cache_key]
    src = next((m for m in bpy.data.materials if m.get('spaceShaderKey') == key), None)
    mat = src.copy() if src else bpy.data.materials.new(f'Xuhui detail {role}')
    mat.name = f'Xuhui detail {role} {len(MATERIALS)+1:02d}'
    mat.use_nodes = True
    node = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if node:
        node.inputs['Base Color'].default_value = (*color, alpha)
        node.inputs['Metallic'].default_value = metallic
        node.inputs['Roughness'].default_value = roughness
        if 'Alpha' in node.inputs:
            node.inputs['Alpha'].default_value = alpha
    mat.diffuse_color = (*color, alpha)
    mat['spaceShaderKey'] = key
    mat['spaceIllumination'] = illumination
    if alpha < 1:
        mat.surface_render_method = 'DITHERED'
        mat.use_backface_culling = False
        mat['spaceDepthWrite'] = False
    MATERIALS[cache_key] = mat
    return mat


MATERIALS = {}


def mesh_object(name: str, vertices: list[tuple[float, float, float]],
                faces: list[tuple[int, ...]], mat, parent, *, category: str,
                cast_shadow: bool = True, receive_shadow: bool = True):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    mesh_uv(data)
    obj = bpy.data.objects.new(name, data)
    DETAIL_COLLECTION.objects.link(obj)
    obj.parent = parent
    obj['spaceId'] = f'{REVISION}/{parent["spaceId"]}/{name}'
    obj['spaceName'] = name
    obj['space_export'] = obj['spaceVisible'] = True
    obj['spaceCastShadow'] = cast_shadow
    obj['spaceReceiveShadow'] = receive_shadow
    obj['spaceDetailCategory'] = category
    obj['spaceXuhuiDetail'] = REVISION
    data.materials.append(mat)
    return obj


def box(name: str, parent, center: tuple[float, float, float], size: tuple[float, float, float],
        mat, *, category: str, cast_shadow=True, receive_shadow=True):
    x, y, z = center
    sx, sy, sz = (v / 2 for v in size)
    v = [(x-sx,y-sy,z-sz),(x+sx,y-sy,z-sz),(x+sx,y+sy,z-sz),(x-sx,y+sy,z-sz),
         (x-sx,y-sy,z+sz),(x+sx,y-sy,z+sz),(x+sx,y+sy,z+sz),(x-sx,y+sy,z+sz)]
    f = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return mesh_object(name, v, f, mat, parent, category=category,
                       cast_shadow=cast_shadow, receive_shadow=receive_shadow)


def cylinder(name: str, parent, center: tuple[float, float, float], radius: float,
             depth: float, mat, *, category: str, segments: int = 24,
             cast_shadow=True, receive_shadow=True):
    x, y, z = center
    half = depth / 2
    verts = []
    for zz in (z-half, z+half):
        verts.extend((x + radius*math.cos(2*math.pi*i/segments),
                      y + radius*math.sin(2*math.pi*i/segments), zz)
                     for i in range(segments))
    faces = [(tuple(range(segments-1,-1,-1))), (tuple(range(segments,2*segments)))]
    for i in range(segments):
        j = (i+1) % segments
        faces.append((i,j,segments+j,segments+i))
    return mesh_object(name, verts, faces, mat, parent, category=category,
                       cast_shadow=cast_shadow, receive_shadow=receive_shadow)


def ring(name: str, parent, center: tuple[float,float,float], outer: float,
         inner: float, depth: float, mat, *, category: str, segments=48,
         cast_shadow=True, receive_shadow=True):
    x, y, z = center
    h = depth / 2
    verts=[]
    for zz in (z-h, z+h):
        for r in (outer, inner):
            verts.extend((x+r*math.cos(2*math.pi*i/segments),
                          y+r*math.sin(2*math.pi*i/segments), zz)
                         for i in range(segments))
    # indices per layer: outer then inner, each layer has 2*segments
    ob, ib, ot, it = 0, segments, 2*segments, 3*segments
    faces=[]
    for i in range(segments):
        j=(i+1)%segments
        faces.extend(((ob+i,ob+j,ot+j,ot+i), (ib+j,ib+i,it+i,it+j),
                      (ot+i,ot+j,it+j,it+i), (ob+j,ob+i,ib+i,ib+j)))
    return mesh_object(name, verts, faces, mat, parent, category=category,
                       cast_shadow=cast_shadow, receive_shadow=receive_shadow)


def detail_root(city, source, key: str, name: str, collection):
    root = bpy.data.objects.new(name, None)
    collection.objects.link(root)
    root.parent = city
    root.location = source.location.copy()
    root.rotation_euler = source.rotation_euler.copy()
    root.scale = source.scale.copy()
    root['spaceId'] = f'authored/{REVISION}/{key}'
    root['spaceName'] = name
    root['space_export'] = root['spaceVisible'] = True
    root['spaceFootprints'] = source.get('spaceFootprints', '')
    root['spaceBundSite'] = key
    root['spaceXuhuiDetail'] = REVISION
    root['spaceSourceRoot'] = source.get('spaceBundSite') or source.get('spaceXuhuiSite')
    root['spaceEstimated'] = 'Exterior detail study from existing West Bund authoring and public imagery'
    return root


def museum_detail(city, source, collection):
    root = detail_root(city, source, 'westBundArtHallDetail',
                       'West Bund Art Center A independent detail', collection)
    steel = material('steel', (.30,.34,.35), metallic=.68, roughness=.34, illumination=.025)
    aluminium = material('aluminium', (.48,.53,.55), metallic=.58, roughness=.28, illumination=.028)
    glass = material('clear', (.40,.63,.72), metallic=.05, roughness=.16, illumination=.01, alpha=.175)
    curtain = material('curtain', (.20,.34,.44), metallic=.12, roughness=.23, illumination=.03, alpha=.61)
    pavers = material('pavers', (.48,.46,.40), metallic=.08, roughness=.72, illumination=.009)
    concrete = material('concrete', (.67,.66,.61), metallic=.03, roughness=.79, illumination=.012)
    light = material('shanghai-illumination-uniform-v1', (1.0,.58,.25), metallic=.02,
                     roughness=.25, illumination=1.55)
    cool = material('shanghai-illumination-uniform-v1', (.76,.88,1.0), metallic=.02,
                    roughness=.25, illumination=.82)

    # East entrance portal, aligned with the existing WEST BUND ART CENTER sign.
    for side in (-1, 1):
        box(f'Art Center entrance jamb {side:+d}', root, (66.7, side*4.4, 2.65),
            (.42,.48,5.30), steel, category='entrance')
        box(f'Art Center entrance mullion {side:+d}', root, (66.82, side*2.2, 2.65),
            (.15,.12,5.05), aluminium, category='curtain-wall')
    box('Art Center entrance lintel', root, (66.75,0,5.28), (.48,9.35,.42), steel, category='entrance')
    box('Art Center entrance doors', root, (66.94,0,2.52), (.085,7.82,4.38), glass,
        category='curtain-wall', cast_shadow=False, receive_shadow=True)
    for side in (-1,1):
        box(f'Art Center entrance door rail {side:+d}', root, (67.02,side*1.9,2.54),
            (.10,.045,4.12), aluminium, category='entrance')
    box('Art Center entrance canopy', root, (68.45,0,5.63), (3.25,11.45,.18), aluminium,
        category='entrance')
    box('Art Center entrance warm reveal', root, (67.86,0,5.27), (.07,8.52,.085), light,
        category='night-light', cast_shadow=False, receive_shadow=False)
    box('Art Center entrance cool threshold', root, (67.56,0,.66), (.08,7.65,.055), cool,
        category='night-light', cast_shadow=False, receive_shadow=False)

    # Curtain-wall bays at the east elevation and two clerestory returns.
    for i, y in enumerate(range(-30, 31, 6)):
        box(f'Art Center east curtain pane {i:02d}', root, (66.54,y,8.55),
            (.075,5.72,7.25), curtain, category='curtain-wall', cast_shadow=False)
        box(f'Art Center east mullion {i:02d}', root, (66.73,y,8.55),
            (.13,.105,7.48), aluminium, category='curtain-wall')
    for side in (-1,1):
        y = side*35.42
        for i,x in enumerate(range(-48,49,8)):
            box(f'Art Center return pane {side:+d}-{i:02d}', root, (x,y,8.0),
                (7.7,.075,5.0), curtain, category='curtain-wall', cast_shadow=False)
            box(f'Art Center return mullion {side:+d}-{i:02d}', root, (x,y+side*.12,8.0),
                (.11,.13,5.2), aluminium, category='curtain-wall')

    # Roof plant is low and set back from the retained zinc silhouette.
    for i,(x,y) in enumerate(((-30,-15),(-14,14),(18,-13),(34,15))):
        box(f'Art Center roof plant housing {i+1}', root, (x,y,15.73),
            (4.6,2.35,.78), steel, category='roof-equipment')
        box(f'Art Center roof plant cap {i+1}', root, (x,y,16.16),
            (4.82,2.53,.12), aluminium, category='roof-equipment')
        for j in range(5):
            box(f'Art Center roof plant louvre {i+1}-{j}', root,
                (x-1.55+j*.78,y-.03,15.78), (.06,2.48,.52), aluminium,
                category='roof-equipment')
    for i,(x,y) in enumerate(((-39,-9),(3,-16),(43,11))):
        cylinder(f'Art Center roof exhaust {i+1}', root, (x,y,16.25), .34, .55,
                 steel, category='roof-equipment', segments=16)
        ring(f'Art Center roof exhaust collar {i+1}', root, (x,y,16.55), .42, .31, .09,
             aluminium, category='roof-equipment', segments=16)

    # A separate forecourt paver field extends beyond the existing granite plinth.
    for ix,x in enumerate((74.5,77.1,79.7,82.3,84.9)):
        for iy,y in enumerate(range(-20,21,5)):
            box(f'Art Center forecourt paver {ix:02d}-{iy:02d}', root, (x,y,-.54),
                (2.38,4.72,.09), pavers, category='plaza-paving')
    for y in (-22.5,-12.5,-2.5,7.5,17.5,22.5):
        box(f'Art Center forecourt joint {y:+.1f}', root, (79.7,y,-.47),
            (11.4,.045,.025), concrete, category='plaza-paving')
    box('Art Center forecourt edge', root, (86.1,0,-.42), (.22,45,.28), concrete,
        category='plaza-paving')
    return root


def tank_portal(root, label: str, cx: float, cy: float, side: str, z: float,
                steel, glass, aluminium, light):
    # side selects which cylinder tangent receives the portal. The portal
    # remains a separate frame and never cuts or replaces a tank shell.
    if side == 'west':
        plane=(cx-0.02,cy); box_center=(cx-12.38,cy,z); axis='x'
        jamb_centers=((cx-12.47,cy-1.65,z),(cx-12.47,cy+1.65,z))
        lintel=(cx-12.47,cy,z+2.18)
        door=(cx-12.25,cy,z)
        canopy=(cx-13.35,cy,z+2.44)
        dims=((.34,.24,4.36),(.34,.24,4.36),(.34,3.72,.27),(.07,3.42,3.83),(2.25,4.32,.12))
    else:
        plane=(cx,cy+0.02); box_center=(cx,cy+12.38,z); axis='y'
        jamb_centers=((cx-1.65,cy+12.47,z),(cx+1.65,cy+12.47,z))
        lintel=(cx,cy+12.47,z+2.18)
        door=(cx,cy+12.25,z)
        canopy=(cx,cy+13.35,z+2.44)
        dims=((.24,.34,4.36),(.24,.34,4.36),(3.72,.34,.27),(3.42,.07,3.83),(4.32,2.25,.12))
    for j,center in enumerate(jamb_centers):
        box(f'{label} entrance jamb {j+1}', root, center, dims[j], steel, category='entrance')
    box(f'{label} entrance lintel', root, lintel, dims[2], steel, category='entrance')
    box(f'{label} entrance glazing', root, door, dims[3], glass, category='curtain-wall', cast_shadow=False)
    box(f'{label} entrance canopy', root, canopy, dims[4], aluminium, category='entrance')
    if axis == 'x':
        box(f'{label} entrance warm reveal', root, (canopy[0]-.28,canopy[1],canopy[2]-.09), (.07,3.4,.065), light,
            category='night-light', cast_shadow=False, receive_shadow=False)
    else:
        box(f'{label} entrance warm reveal', root, (canopy[0],canopy[1]-.28,canopy[2]-.09), (3.4,.07,.065), light,
            category='night-light', cast_shadow=False, receive_shadow=False)


def tank_detail(city, source, collection):
    root = detail_root(city, source, 'westBundTankDetail',
                       'West Bund Tank Art Center independent detail', collection)
    steel = material('steel', (.30,.33,.34), metallic=.69, roughness=.34, illumination=.022)
    rust = material('rust', (.34,.12,.055), metallic=.30, roughness=.62, illumination=.06)
    aluminium = material('aluminium', (.47,.51,.52), metallic=.60, roughness=.30, illumination=.024)
    glass = material('clear', (.38,.62,.72), metallic=.04, roughness=.15, illumination=.012, alpha=.175)
    curtain = material('curtain', (.19,.30,.40), metallic=.11, roughness=.25, illumination=.028, alpha=.61)
    pavers = material('pavers', (.46,.43,.37), metallic=.08, roughness=.72, illumination=.009)
    wood = material('wood', (.31,.14,.06), metallic=.03, roughness=.56, illumination=.008)
    light = material('shanghai-illumination-uniform-v1', (1.0,.56,.23), metallic=.02,
                     roughness=.25, illumination=1.85)
    cool = material('shanghai-illumination-uniform-v1', (.70,.88,1.0), metallic=.02,
                    roughness=.25, illumination=.72)

    # Centres relative to westBundTanks. These are the existing five tank
    # anchors, kept as a table so this module can be reviewed independently.
    tanks = {
        1: (-61.828, 46.926, 12.0, 17.7),
        2: (-55.0, 3.522, 12.0, 17.35),
        3: (-11.920, 9.581, 12.0, 17.95),
        4: (48.905, 11.890, 14.0, 19.85),
        5: (57.052, -37.469, 14.0, 21.8),
    }
    for n,(cx,cy,r,roof) in tanks.items():
        side = 'west' if n in (1,2,5) else 'north'
        tank_portal(root, f'Tank {n}', cx, cy, side, 5.2 if n<4 else 6.0,
                    steel, glass, aluminium, light)
        # A short glass return gives the new entrance depth without changing
        # the historic tank shell.
        if side == 'west':
            box(f'Tank {n} glass return', root, (cx-11.95,cy+1.75,5.25),
                (.07,1.55,3.95), curtain, category='curtain-wall', cast_shadow=False)
        else:
            box(f'Tank {n} glass return', root, (cx+1.75,cy+11.95,6.05),
                (1.55,.07,4.05), curtain, category='curtain-wall', cast_shadow=False)
        # Low service cowl on each roof, with a raised cap and two cross fins.
        vx = cx + (2.7 if n % 2 else -2.4)
        vy = cy + (1.8 if n in (1,4) else -1.6)
        box(f'Tank {n} roof service cowl', root, (vx,vy,roof+.42),
            (1.65,1.25,.78), rust if n in (3,5) else steel, category='roof-equipment')
        box(f'Tank {n} roof service cap', root, (vx,vy,roof+.85),
            (1.82,1.42,.10), aluminium, category='roof-equipment')
        for j in (-.42,0,.42):
            box(f'Tank {n} roof service fin {j:+.2f}', root,
                (vx+j,vy,roof+.58), (.045,1.38,.47), aluminium, category='roof-equipment')
        cylinder(f'Tank {n} roof vent', root, (cx,cy,roof+.58), .31, .62,
                 steel, category='roof-equipment', segments=16)
        ring(f'Tank {n} roof vent collar', root, (cx,cy,roof+.91), .40, .28, .08,
             aluminium, category='roof-equipment', segments=16)
        # Restrained warm ring light under the upper lip. It remains a mesh so
        # both Blender and the web finish can pick it up in night mode.
        ring(f'Tank {n} upper warm ring', root, (cx,cy,roof+.06), r+.12, r+.045, .075,
             light, category='night-light', segments=64, cast_shadow=False, receive_shadow=False)

    # Central promenade paving and a timber edge beside the folded lawn.
    for ix,x in enumerate(range(-42,44,6)):
        for iy,y in enumerate(range(-27,22,6)):
            box(f'Tank promenade paver {ix:02d}-{iy:02d}', root, (x,y,-.55),
                (5.74,5.74,.085), pavers, category='plaza-paving')
    for y in (-30,-18,-6,6,18,24):
        box(f'Tank promenade joint {y:+d}', root, (0,y,-.48), (88,.045,.022),
            wood if y in (-30,24) else steel, category='plaza-paving')
    for x in (-45,45):
        box(f'Tank promenade edge {x:+d}', root, (x,-3,-.40), (.24,56,.30), steel,
            category='plaza-paving')

    # Two curtain-wall galleries and a small cool threshold at the foyer.
    box('Tank 3 gallery curtain wall', root, (-11.92,21.65,6.1), (11.2,.075,5.25), curtain,
        category='curtain-wall', cast_shadow=False)
    box('Tank 4 gallery curtain wall', root, (63.25,11.9,6.9), (.075,10.9,5.35), curtain,
        category='curtain-wall', cast_shadow=False)
    for i,x in enumerate((-16.6,-11.92,-7.25)):
        box(f'Tank 3 gallery mullion {i}', root, (x,21.82,6.1), (.11,.14,5.4), aluminium,
            category='curtain-wall')
    for i,y in enumerate((7.8,11.9,16.0)):
        box(f'Tank 4 gallery mullion {i}', root, (63.42,y,6.9), (.14,.11,5.5), aluminium,
            category='curtain-wall')
    box('Tank foyer cool threshold', root, (-27.2,-3.6,.62), (.08,7.2,.06), cool,
        category='night-light', cast_shadow=False, receive_shadow=False)

    # Low path lights make the new paving legible without competing with the
    # tank rings. Each cap is an independent mesh for the Xuhui light finish.
    for i,(x,y) in enumerate(((-39,-24),(-24,-24),(-9,-24),(9,-24),(24,-24),(39,-24),
                              (-39,20),(-24,20),(-9,20),(9,20),(24,20),(39,20))):
        box(f'Tank path light stem {i:02d}', root, (x,y,.30), (.09,.09,.62), steel,
            category='night-light')
        box(f'Tank path light cap {i:02d}', root, (x,y,.67), (.25,.25,.07), light,
            category='night-light', cast_shadow=False, receive_shadow=False)
    return root


def run(*, save: bool):
    scene = bpy.context.scene
    if not bpy.app.background or Path(bpy.data.filepath).resolve() != SOURCE.resolve():
        raise RuntimeError(f'Expected the canonical Pro source at {SOURCE}')
    if scene.get(MARKER):
        raise RuntimeError(f'{MARKER} already exists. Edit the authored detail roots instead.')
    city = bpy.data.objects.get('shanghai')
    if city is None:
        raise RuntimeError('Missing Shanghai city root')
    art = source_root(scene, 'westBundArtHall')
    tanks = source_root(scene, 'westBundTanks')
    before_sha = sha(SOURCE)
    collection = bpy.data.collections.new('AUTHORING | West Bund independent details 20261227')
    scene.collection.children.link(collection)
    global DETAIL_COLLECTION
    DETAIL_COLLECTION = collection
    art_root = museum_detail(city, art, collection)
    tank_root = tank_detail(city, tanks, collection)
    scene[MARKER] = REVISION
    scene['spaceXuhuiIndependentDetailRoots'] = ','.join(ROOT_IDS)
    scene['spaceXuhuiIndependentDetailMeshes'] = sum(
        1 for o in scene.objects if o.get('spaceXuhuiDetail') == REVISION and o.type == 'MESH')
    scene['spaceXuhuiIndependentDetailTriangles'] = sum(
        len(o.data.polygons) for o in scene.objects if o.get('spaceXuhuiDetail') == REVISION and o.type == 'MESH')
    bpy.context.view_layer.update()
    roots = [o for o in scene.objects if o.get('spaceXuhuiDetail') == REVISION and o.type == 'EMPTY']
    meshes = [o for o in scene.objects if o.get('spaceXuhuiDetail') == REVISION and o.type == 'MESH']
    ids = [o.get('spaceId') for o in roots + meshes]
    if len(ids) != len(set(ids)) or len(roots) != 2 or not meshes:
        from collections import Counter
        print('DEBUG ROOTS',[(o.name,o.get('spaceId')) for o in roots])
        print('DEBUG DUP',[(k,v) for k,v in Counter(ids).items() if v>1][:20])
        raise RuntimeError('Independent detail identities are not unique')
    if sha(SOURCE) != before_sha:
        raise RuntimeError('Source changed while authoring the details')
    report = {
        'revision': REVISION,
        'sourceSha256': before_sha,
        'roots': [o.get('spaceId') for o in roots],
        'meshes': len(meshes),
        'triangles': sum(len(o.data.polygons) for o in meshes),
        'categories': {k: sum(1 for o in meshes if o.get('spaceDetailCategory') == k)
                       for k in sorted({o.get('spaceDetailCategory') for o in meshes})},
        'artCenterChildren': len(art_root.children),
        'tankChildren': len(tank_root.children),
    }
    print('XU HUI DETAIL', json.dumps(report, ensure_ascii=False), flush=True)
    if not save:
        return report
    # Keep an explicit copy of the exact source before staging. APFS clone is
    # cheap and leaves the original untouched until all checks pass.
    backup = Path('.local-data/space/xuhui-independent-details-20261227/before') / f'{before_sha}.blend'
    backup.parent.mkdir(parents=True, exist_ok=True)
    if not backup.exists():
        subprocess = __import__('subprocess')
        subprocess.run(['cp', '-c', '-p', str(SOURCE), str(backup)], check=True)
    if sha(backup) != before_sha:
        raise RuntimeError('Backup checksum mismatch')
    staged = SOURCE.with_name(f'.shanghai-xuhui-detail-{os.getpid()}.blend')
    if staged.exists():
        raise RuntimeError(f'Staging path already exists: {staged}')
    bpy.context.preferences.filepaths.save_version = 0
    result = bpy.ops.wm.save_as_mainfile(filepath=str(staged), compress=True, copy=True)
    if 'FINISHED' not in result or not staged.exists() or staged.stat().st_size < .95 * SOURCE.stat().st_size:
        raise RuntimeError('Unexpected staged Blender output')
    # Ensure the staged file can be loaded and carries both collections before
    # replacing the canonical source.
    with bpy.data.libraries.load(str(staged), link=False) as (data, _):
        if collection.name not in data.collections:
            raise RuntimeError('Staged file lost the independent detail collection')
    if sha(SOURCE) != before_sha:
        raise RuntimeError('Source changed during staged save')
    os.replace(staged, SOURCE)
    report['savedSha256'] = sha(SOURCE)
    report['savedBytes'] = SOURCE.stat().st_size
    print('XU HUI DETAIL SAVED', json.dumps(report, ensure_ascii=False), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--save-reviewed', action='store_true')
    argv = __import__('sys').argv
    args = parser.parse_args(argv[argv.index('--') + 1:] if '--' in argv else [])
    run(save=args.save_reviewed)
