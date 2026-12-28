"""Build a standalone Huangpu riverfront road and old-street detail module.

The module is intentionally independent from the canonical Shanghai .blend.
It uses the existing Huangpu OSM coordinates for the Changyang Road / Dalian
Road corner and three low-rise footprints.  The resulting GLB can be loaded as
an additive review asset or used as a reviewed replacement for those fallback
footprints.  No source scene, UI, atlas, or published asset is modified.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import sys
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[3]
MAP = ROOT / "core/packages/client/public/assets/space/shanghai-v1/huangpu.json"
REVISION = "huangpu-road-module-20261227"


def material(name, color, *, roughness=0.8, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*color, 1.0)
    mat["spaceModuleRevision"] = REVISION
    mat["spaceShaderKey"] = "huangpu-road-module-v1"
    node = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if node:
        node.inputs["Base Color"].default_value = (*color, 1.0)
        node.inputs["Roughness"].default_value = roughness
        node.inputs["Metallic"].default_value = metallic
        if emission:
            color_socket = node.inputs.get("Emission Color") or node.inputs.get("Emission")
            strength_socket = node.inputs.get("Emission Strength")
            if color_socket:
                color_socket.default_value = (*emission, 1.0)
            if strength_socket:
                strength_socket.default_value = emission_strength
    return mat


def mesh_object(name, verts, faces, mat, *, parent, properties=None):
    mesh = bpy.data.meshes.new(name + " mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    if parent:
        collection = parent.users_collection[0] if parent.users_collection else bpy.context.collection
        collection.objects.link(obj)
        obj.parent = parent
    else:
        bpy.context.collection.objects.link(obj)
    if mat:
        mesh.materials.append(mat)
    obj["space_export"] = True
    obj["spaceVisible"] = True
    obj["spaceModuleRevision"] = REVISION
    if properties:
        for key, value in properties.items():
            obj[key] = value
    return obj


def world_point(x, map_y, y=0.0):
    """Convert Huangpu map X/Y to Blender X/Y/Z with Y up."""
    return (float(x), float(y), float(-map_y))


def prism(name, points_map, bottom, top, mat, *, parent, properties=None):
    points = [(float(x), float(-z)) for x, z in points_map]
    n = len(points)
    verts = [(x, bottom, z) for x, z in points] + [(x, top, z) for x, z in points]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return mesh_object(name, verts, faces, mat, parent=parent, properties=properties)


def strip(name, path_map, width, bottom, top, mat, *, parent, properties=None):
    """Extrude a polyline into a simple road/sidewalk strip."""
    if len(path_map) < 2:
        raise ValueError(name + " needs at least two points")
    path = [(float(x), float(-z)) for x, z in path_map]
    half = width / 2.0
    verts = []
    faces = []
    for i in range(len(path) - 1):
        ax, az = path[i]
        bx, bz = path[i + 1]
        dx, dz = bx - ax, bz - az
        length = math.hypot(dx, dz)
        if length < 1e-5:
            continue
        nx, nz = -dz / length * half, dx / length * half
        p = [(ax + nx, az + nz), (bx + nx, bz + nz), (bx - nx, bz - nz), (ax - nx, az - nz)]
        base = len(verts)
        verts.extend([(x, bottom, z) for x, z in p] + [(x, top, z) for x, z in p])
        faces.extend([
            (base + 3, base + 2, base + 1, base),
            (base + 4, base + 5, base + 6, base + 7),
            (base, base + 1, base + 5, base + 4),
            (base + 1, base + 2, base + 6, base + 5),
            (base + 2, base + 3, base + 7, base + 6),
            (base + 3, base, base + 4, base + 7),
        ])
    return mesh_object(name, verts, faces, mat, parent=parent, properties=properties)


def box(name, center, size, mat, *, parent, angle=0.0, properties=None):
    """Create a cube aligned to a horizontal tangent, with Y as height."""
    cx, cy, cz = center
    lx, ly, lz = size
    c, s = math.cos(angle), math.sin(angle)
    local = [(-lx / 2, -ly / 2, -lz / 2), (lx / 2, -ly / 2, -lz / 2),
             (lx / 2, -ly / 2, lz / 2), (-lx / 2, -ly / 2, lz / 2),
             (-lx / 2, ly / 2, -lz / 2), (lx / 2, ly / 2, -lz / 2),
             (lx / 2, ly / 2, lz / 2), (-lx / 2, ly / 2, lz / 2)]
    verts = []
    for x, y, z in local:
        verts.append((cx + c * x + s * z, cy + y, cz - s * x + c * z))
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
             (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return mesh_object(name, verts, faces, mat, parent=parent, properties=properties)


def cylinder(name, center, radius, depth, mat, *, parent, vertices=12, properties=None):
    cx, cy, cz = center
    verts = []
    for y in (cy, cy + depth):
        for i in range(vertices):
            a = 2.0 * math.pi * i / vertices
            verts.append((cx + radius * math.cos(a), y, cz + radius * math.sin(a)))
    faces = [tuple(range(vertices - 1, -1, -1)), tuple(range(vertices, 2 * vertices))]
    for i in range(vertices):
        j = (i + 1) % vertices
        faces.append((i, j, vertices + j, vertices + i))
    return mesh_object(name, verts, faces, mat, parent=parent, properties=properties)


def line_box(name, a_map, b_map, width, height, y, mat, *, parent, depth=None, properties=None):
    ax, az = float(a_map[0]), float(-a_map[1])
    bx, bz = float(b_map[0]), float(-b_map[1])
    dx, dz = bx - ax, bz - az
    length = math.hypot(dx, dz)
    if length < 1e-5:
        return None
    angle = math.atan2(-dz, dx)
    return box(name, ((ax + bx) / 2, y + height / 2, (az + bz) / 2),
               (length, height, depth if depth is not None else width), mat,
               parent=parent, angle=angle, properties=properties)


def add_window(name, midpoint, tangent, outward, width, height, y, glass, frame, *, parent, source):
    tx, tz = tangent
    nx, nz = outward
    angle = math.atan2(-tz, tx)
    x, z = midpoint
    box(name + " glass", (x + nx * 0.08, y, z + nz * 0.08), (width, height, 0.10), glass,
        parent=parent, angle=angle, properties={"spaceFacadeSource": source})
    bar = 0.07
    box(name + " top frame", (x + nx * 0.14, y + height / 2, z + nz * 0.14), (width + .14, bar, .08), frame,
        parent=parent, angle=angle, properties={"spaceFacadeSource": source})
    box(name + " bottom frame", (x + nx * 0.14, y - height / 2, z + nz * 0.14), (width + .14, bar, .08), frame,
        parent=parent, angle=angle, properties={"spaceFacadeSource": source})
    box(name + " left frame", (x + nx * 0.14, y, z + nz * 0.14), (bar, height + .10, .08), frame,
        parent=parent, angle=angle, properties={"spaceFacadeSource": source})
    box(name + " right frame", (x + nx * 0.14, y, z + nz * 0.14), (bar, height + .10, .08), frame,
        parent=parent, angle=angle, properties={"spaceFacadeSource": source})


def old_frontage(name, points_map, height, source_id, *, parent, brick, trim, glass, frame):
    """Low-rise brick/stucco block with repeated street-facing window bays."""
    pts = [(float(x), float(-y)) for x, y in points_map]
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    body = prism(name + " body", points_map, 0.08, height, brick, parent=parent,
                 properties={"spaceFootprints": source_id, "spaceReplaceFallback": True})
    # A shallow upper cornice follows each long edge.
    centroid = (sum(x for x, _ in pts) / len(pts), sum(z for _, z in pts) / len(pts))
    long_edges = []
    for i, (ax, az) in enumerate(pts):
        bx, bz = pts[(i + 1) % len(pts)]
        dx, dz = bx - ax, bz - az
        length = math.hypot(dx, dz)
        if length < 4.5:
            continue
        tx, tz = dx / length, dz / length
        # Pick the normal pointing away from the footprint centroid.
        n1 = (-tz, tx)
        mx, mz = (ax + bx) / 2, (az + bz) / 2
        outward = n1 if (mx + n1[0] - centroid[0]) ** 2 + (mz + n1[1] - centroid[1]) ** 2 > (mx - n1[0] - centroid[0]) ** 2 + (mz - n1[1] - centroid[1]) ** 2 else (tz, -tx)
        long_edges.append((ax, az, bx, bz, length, tx, tz, outward))
        angle = math.atan2(-tz, tx)
        box(name + " cornice " + str(i), ((ax + bx) / 2 + outward[0] * .10, height + .18,
                                          (az + bz) / 2 + outward[1] * .10), (length + .25, .36, .28),
            trim, parent=parent, angle=angle, properties={"spaceFacadeSource": source_id})
    for edge_index, (ax, az, bx, bz, length, tx, tz, outward) in enumerate(long_edges):
        # A two-storey rhythm for the old street elevation.
        bay_count = max(1, min(4, int(length // 3.4)))
        gap = length / bay_count
        for floor, y in enumerate((2.25, 5.55)):
            for bay in range(bay_count):
                along = (bay + .5) * gap
                x, z = ax + tx * along, az + tz * along
                add_window(f"{name} window {edge_index}-{floor}-{bay}", (x, z), (tx, tz), outward,
                           min(1.55, gap * .52), 1.55, y, glass, frame, parent=parent, source=source_id)
        # Pilasters break up long elevations and make the corner readable.
        for bay in range(1, bay_count):
            along = bay * gap
            x, z = ax + tx * along + outward[0] * .15, az + tz * along + outward[1] * .15
            box(f"{name} pilaster {edge_index}-{bay}", (x, height / 2, z), (.18, height - .35, .22), trim,
                parent=parent, angle=math.atan2(-tz, tx), properties={"spaceFacadeSource": source_id})
        if edge_index == 0 and length > 6.0:
            # One recessed shop or lane entry keeps the frontage from reading
            # as an unbroken procedural wall.  The canopy is shallow enough to
            # stay within the original footprint envelope.
            x, z = (ax + bx) / 2 + outward[0] * .11, (az + bz) / 2 + outward[1] * .11
            angle = math.atan2(-tz, tx)
            box(name + " recessed door", (x + outward[0] * .16, 1.45, z + outward[1] * .16),
                (1.35, 2.72, .12), frame, parent=parent, angle=angle,
                properties={"spaceFacadeSource": source_id, "spaceEntrance": True})
            box(name + " door glass", (x + outward[0] * .24, 1.48, z + outward[1] * .24),
                (.78, 2.18, .04), glass, parent=parent, angle=angle,
                properties={"spaceFacadeSource": source_id})
            box(name + " entrance lintel", (x + outward[0] * .19, 2.92, z + outward[1] * .19),
                (1.75, .16, .32), trim, parent=parent, angle=angle,
                properties={"spaceFacadeSource": source_id})
            box(name + " entrance awning", (x + outward[0] * .50, 3.25, z + outward[1] * .50),
                (2.05, .10, .95), trim, parent=parent, angle=angle,
                properties={"spaceFacadeSource": source_id})
    return body


def road_lamp(name, x, map_y, *, parent, pole, fixture, source):
    z = -map_y
    cylinder(name + " pole", (x, 0.08, z), .075, 6.8, pole, parent=parent,
             properties={"spaceRoadSource": source})
    # Arm points toward the carriageway.  The module is viewed from the south,
    # so a short eastward arm keeps the fixture above the curb line.
    box(name + " arm", (x + .38, 6.72, z), (.76, .09, .09), pole, parent=parent,
        properties={"spaceRoadSource": source})
    cylinder(name + " lantern", (x + .72, 6.54, z), .12, .18, fixture, parent=parent, vertices=10,
             properties={"spaceRoadSource": source})


def build(destination: Path):
    data = json.loads(MAP.read_text())
    by_id = {item["id"]: item for item in data["polygons"]}
    by_road = {str(item["id"]): item for item in data["roads"]}

    # Keep all module objects under one root so an editor can isolate or delete
    # the independent asset without touching the canonical city scene.
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    root = bpy.data.objects.new("AUTHORING | Huangpu road module 20261227", None)
    bpy.context.collection.objects.link(root)
    root["spaceId"] = "authored/huangpu/road-module-20261227"
    root["spaceModuleRevision"] = REVISION
    root["spaceSource"] = "core/packages/client/public/assets/space/shanghai-v1/huangpu.json"
    root["spaceCoordinateSystem"] = "Huangpu OSM local X,-Y to Blender X,Y-up,Z"
    root["spaceFootprints"] = "way/1321651583,way/1332558458,way/1347965618"
    root["spaceRoadSources"] = "39675165,950267223,1074542776,1074542778"
    root["spaceReviewCamera"] = "eye=(779.33,1.98,704.04), heading +X 8.5deg"
    root["spaceEstimated"] = "facade floor heights, window rhythm, street furniture and lighting"

    asphalt = material("Huangpu road asphalt", (.075, .083, .09), roughness=.92)
    asphalt_edge = material("Huangpu road edge", (.16, .17, .18), roughness=.82)
    paving = material("Huangpu sidewalk slabs", (.43, .43, .40), roughness=.86)
    paving_joint = material("Huangpu sidewalk joints", (.19, .19, .18), roughness=.92)
    brick = material("Huangpu old brick", (.30, .17, .12), roughness=.9)
    trim = material("Huangpu aged stone trim", (.58, .53, .45), roughness=.78)
    glass = material("Huangpu warm window glass", (.16, .20, .20), roughness=.25,
                     emission=(.42, .22, .08), emission_strength=.95)
    frame = material("Huangpu dark window frame", (.075, .062, .054), roughness=.64, metallic=.15)
    pole = material("Huangpu lamp iron", (.055, .06, .061), roughness=.55, metallic=.65)
    lamp = material("Huangpu lamp warm", (.58, .24, .075), roughness=.32,
                    emission=(1.0, .31, .06), emission_strength=1.6)
    sign = material("Huangpu sign enamel", (.08, .12, .16), roughness=.38, metallic=.3)
    tree = material("Huangpu plane tree", (.12, .19, .09), roughness=.95)

    # Existing road centerlines from the Huangpu map.  The small overlap at
    # the junction is intentional so the corner reads as a single paved plane.
    changyang = by_road["1074542778"]["points"]
    changyang2 = by_road["1074542776"]["points"]
    dalian = by_road["950267223"]["points"]
    strip("Changyang Road corner asphalt", changyang + changyang2[1:], 11.0, .015, .055, asphalt,
          parent=root, properties={"spaceRoadSource": "1074542778,1074542776", "spaceRoadName": "长阳路"})
    strip("Dalian Road corner asphalt", dalian, 14.0, .02, .06, asphalt,
          parent=root, properties={"spaceRoadSource": "950267223", "spaceRoadName": "大连路"})
    # A raised river-facing sidewalk and a narrow side lane.
    strip("Corner river sidewalk", [(790, -603), (846, -660), (908, -726)], 3.1, .07, .14, paving,
          parent=root, properties={"spaceRoadName": "沿江步道"})
    strip("Corner curb line", [(790, -600), (846, -657), (908, -723)], .30, .14, .26, asphalt_edge,
          parent=root, properties={"spaceRoadName": "沿江步道路缘"})

    # Paving joints and two crossing strips make the foreground legible at the
    # supplied two-to-one film camera without relying on a texture atlas.
    for i in range(7):
        x = 800 + i * 16
        line_box("Sidewalk cross joint %02d" % i, (x, -612 - i * 15), (x + 2.1, -612 - i * 15),
                 .035, .018, .15, paving_joint, parent=root)
    for i in range(5):
        line_box("Corner lane marking %02d" % i, (846 + i * 17, -654 - i * 17),
                 (851 + i * 17, -659 - i * 17), .12, .012, .067, paving_joint, parent=root)

    # Street furniture follows the outside edge of the walk, leaving the road
    # clear for the film's pedestrian and vehicle passes.
    for i, (x, y) in enumerate(((804, -613), (840, -650), (876, -688), (903, -715))):
        cylinder("Corner bollard %02d" % i, (x, .15, -y), .11, .75, pole, parent=root,
                 properties={"spaceRoadFurniture": "bollard"})
        box("Corner bollard cap %02d" % i, (x, .93, -y), (.26, .08, .26), trim, parent=root)
    for i, (x, y) in enumerate(((816, -628), (870, -683), (912, -725))):
        road_lamp("Riverfront lamp %02d" % i, x, y, parent=root, pole=pole, fixture=lamp,
                  source="Changyang Road / river walk")

    # Three fallback footprints are rebuilt as low-rise brick/stucco street
    # elevations.  Their OSM IDs remain attached for a future exact replacement
    # pass in the canonical scene.
    for key, height, label in (("way/1321651583", 9.4, "Corner row"),
                               ("way/1347965618", 8.8, "Riverside lane row"),
                               ("way/1332558458", 10.2, "Old block frontage")):
        item = by_id[key]
        old_frontage(label, item["points"], height, key, parent=root, brick=brick,
                     trim=trim, glass=glass, frame=frame)

    # A modest corner sign and two plane trees give scale without making a new
    # skyline or duplicating the city's authored towers.
    box("Corner wayfinding sign", (936, 2.42, 727), (1.2, .9, .07), sign, parent=root,
        properties={"spaceRoadFurniture": "wayfinding", "spaceText": "杨树浦路"})
    box("Corner wayfinding post", (936, .15, 727), (.08, 2.25, .08), pole, parent=root)
    for i, (x, y, r) in enumerate(((883, -614, 1.8), (968, -693, 1.55))):
        cylinder("Plane tree trunk %02d" % i, (x, .1, -y), .18, 3.2, frame, parent=root,
                 properties={"spaceRoadFurniture": "tree"})
        # Low-poly canopy as three overlapping discs, kept below the camera's
        # horizon so it reads as roadside planting rather than a new building.
        for j, (dx, dz, scale) in enumerate(((0, 0, 1.0), (.75, .2, .72), (-.65, .18, .7))):
            cylinder("Plane tree canopy %02d-%02d" % (i, j), (x + dx * r, 2.65 + .2 * j, -y + dz * r),
                     r * .72 * scale, .18, tree, parent=root, vertices=14,
                     properties={"spaceRoadFurniture": "tree-canopy"})

    # World setup is kept neutral.  The asset relies on the host /space scene
    # for water, sky, and time-of-day shading.
    scene.world.color = (.025, .03, .04)
    bpy.context.view_layer.update()
    destination.parent.mkdir(parents=True, exist_ok=True)
    staging = destination.with_name("." + destination.stem + "-staging.glb")
    if staging.exists():
        staging.unlink()
    bpy.ops.object.select_all(action="DESELECT")
    for obj in [root, *root.children_recursive]:
        obj.select_set(True)
    result = bpy.ops.export_scene.gltf(
        filepath=str(staging), export_format="GLB", use_selection=True,
        export_extras=True, export_attributes=True, export_yup=True,
        export_normals=True, export_animations=False, export_cameras=False,
        export_lights=False, export_gpu_instances=False, export_image_format="AUTO")
    if "FINISHED" not in result:
        raise RuntimeError("Blender GLB export failed")
    os.replace(staging, destination)
    print(json.dumps({
        "output": str(destination),
        "bytes": destination.stat().st_size,
        "revision": REVISION,
        "source": str(MAP.relative_to(ROOT)),
        "footprints": ["way/1321651583", "way/1332558458", "way/1347965618"],
        "roadSources": ["1074542778", "1074542776", "950267223"],
        "objects": 1 + len(root.children_recursive),
    }, ensure_ascii=False, indent=2), flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    build(args.output.expanduser().absolute())


if __name__ == "__main__":
    main()
