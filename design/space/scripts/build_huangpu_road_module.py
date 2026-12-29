"""Build a standalone Huangpu riverfront road and old-street detail module.

The module is intentionally independent from the canonical Shanghai .blend.
It uses the existing Huangpu OSM coordinates for the Changyang Road / Dalian
Road corner. Only unclaimed fallback buildings are eligible for review.
The existing city roads and any retained fallback shells must be reconciled
before integration. No source scene, UI, atlas, or published asset is modified.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import sys
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parents[3]
MAP = ROOT / "core/packages/client/public/assets/space/shanghai-v1/huangpu.json"
MANIFEST = ROOT / "design/space/references/shanghai-resource-manifest-20261227.json"
REVISION = "huangpu-road-module-20261227-r2"
GRADE = -.65  # Same datum as refine_hongkou_river.py. Street top is -.64 m.
FRONTAGES = (
    ("way/1321651583", 9.4, "Corner row"),
    ("way/1347965618", 8.8, "Riverside lane row"),
    ("way/1332558458", 10.2, "Old block frontage"),
)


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


def blender_point(point):
    # Road builders use (east, height above grade, north). Blender is Z-up.
    # export_yup then emits (east, absolute height, south) in Shanghai metres.
    east, height, north = point
    return east, north, GRADE + height


def mesh_object(name, verts, faces, mat, *, parent, properties=None):
    mesh = bpy.data.meshes.new(name + " mesh")
    mesh.from_pydata([blender_point(point) for point in verts], [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    parent.users_collection[0].objects.link(obj)
    obj.parent = parent
    if mat:
        mesh.materials.append(mat)
    obj["space_export"] = True
    obj["spaceVisible"] = True
    obj["spaceModuleRevision"] = REVISION
    obj["spaceId"] = parent["spaceId"] + "/" + name
    if properties:
        for key, value in properties.items():
            obj[key] = value
    return obj


def prism(name, points, bottom, top, mat, *, parent, properties=None):
    """Extrude an open, counterclockwise ring in Blender's horizontal plane."""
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
        p = [(ax - nx, az - nz), (bx - nx, bz - nz), (bx + nx, bz + nz), (ax + nx, az + nz)]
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
    for label, side in (("left", -1), ("right", 1)):
        offset = side * (width + bar) / 2
        box(name + " " + label + " frame", (x + nx * .14 + tx * offset, y, z + nz * .14 + tz * offset),
            (bar, height, .08), frame, parent=parent, angle=angle, properties={"spaceFacadeSource": source})


def old_frontage(name, points_map, height, source_id, *, parent, brick, trim, glass, frame):
    """Low-rise brick/stucco block with repeated street-facing window bays."""
    pts = [(float(x), float(-y)) for x, y in points_map]
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    area2 = sum(x * v - u * y for (x, y), (u, v) in zip(pts, pts[1:] + pts[:1]))
    if not area2:
        raise ValueError("Degenerate footprint " + source_id)
    if area2 < 0:
        pts.reverse()
    # Only the module root claims a footprint. Children identify their source.
    body = prism(name + " body", pts, 0, height, brick, parent=parent,
                 properties={"spaceFacadeSource": source_id, "spaceReplaceFallback": True})
    long_edges = []
    for i, (ax, az) in enumerate(pts):
        bx, bz = pts[(i + 1) % len(pts)]
        dx, dz = bx - ax, bz - az
        length = math.hypot(dx, dz)
        if length < 4.5:
            continue
        tx, tz = dx / length, dz / length
        # Counterclockwise rings keep the exterior on the right, including recesses.
        outward = (tz, -tx)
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


def site_inputs():
    data = json.loads(MAP.read_text())
    manifest = json.loads(MANIFEST.read_text())
    if manifest["sceneId"] != "shanghai" or manifest["originWgs84"] != data["origin"]:
        raise ValueError("Huangpu source and Shanghai manifest use different origins")
    owners = {row["id"]: row["owner"] for row in manifest["footprints"]}
    frontages = []
    for key, height, label in FRONTAGES:
        if key in owners:
            continue
        polygons = [p for p in data["polygons"] if p["id"] == key and p["kind"] == "building"]
        if len(polygons) != 1 or polygons[0].get("holes") or polygons[0].get("heightSource") != "fallback":
            raise ValueError("Review updated footprint " + key)
        frontages.append((key, height, label, polygons[0]["points"]))

    by_road = {str(item["id"]): item for item in data["roads"]}
    # Changyang continues as 950267223. The other outgoing way,
    # 1074542776, turns onto Dalian at the shared junction.
    start, end, turn = (by_road[key] for key in ("1074542778", "950267223", "1074542776"))
    junction = start["points"][-1]
    if (any(road["bridge"] for road in (start, end, turn))
            or start["name"] != end["name"] or start["width"] != end["width"]
            or junction != end["points"][0] or junction != turn["points"][0]):
        raise ValueError("Review the Changyang Road / Dalian Road junction")
    return data["origin"], frontages, start, end, turn


def build(destination: Path):
    origin, frontages, start, end, turn = site_inputs()
    footprints = [key for key, *_ in frontages]
    roads = [str(road["id"]) for road in (start, end, turn)]

    # Keep all module objects under one root so an editor can isolate or delete
    # the independent asset without touching the canonical city scene.
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    root = bpy.data.objects.new("AUTHORING | Huangpu road module 20261227", None)
    bpy.context.collection.objects.link(root)
    root["spaceId"] = "authored/huangpu/road-module-20261227"
    root["spaceModuleRevision"] = REVISION
    root["spaceSource"] = str(MAP.relative_to(ROOT))
    root["spaceSourceReference"] = str(MANIFEST.relative_to(ROOT))
    root["spaceCoordinateSystem"] = "Shanghai Y-up metres, X east and Z south"
    root["spaceContract"] = "standalone-review-only"
    root["spaceOriginWgs84"] = origin
    root["spaceAnchorXZ"] = list(map(float, turn["points"][0]))
    root["spaceFootprints"] = ",".join(footprints)
    root["spaceRoadSources"] = ",".join(roads)
    root["spaceEstimated"] = "sidewalk, curb, facade heights, window rhythm, street furniture and lighting"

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
    strip("Changyang Road corner asphalt", start["points"] + end["points"][1:], start["width"], -.03, .01,
          asphalt, parent=root, properties={"spaceRoadSource": ",".join(roads[:2]), "spaceRoadName": start["name"]})
    strip("Dalian Road corner asphalt", turn["points"], turn["width"], -.03, .01, asphalt,
          parent=root, properties={"spaceRoadSource": roads[2], "spaceRoadName": turn["name"]})
    # Sidewalk and curb positions are estimates along the street.
    strip("Corner sidewalk", [(790, -603), (846, -660), (908, -726)], 3.1, .07, .14, paving,
          parent=root, properties={"spaceRoadSource": roads[0]})
    strip("Corner curb line", [(790, -600), (846, -657), (908, -723)], .30, .14, .26, asphalt_edge,
          parent=root, properties={"spaceRoadSource": roads[0]})

    # Paving and lane markings are local visual estimates.
    for i in range(7):
        x = 800 + i * 16
        line_box("Sidewalk cross joint %02d" % i, (x, -612 - i * 15), (x + 2.1, -612 - i * 15),
                 .035, .018, .14, paving_joint, parent=root)
    for i in range(5):
        line_box("Corner lane marking %02d" % i, (846 + i * 17, -654 - i * 17),
                 (851 + i * 17, -659 - i * 17), .12, .012, .01, paving_joint, parent=root)

    # Street furniture follows the outside edge of the walk, leaving the road
    # clear for the film's pedestrian and vehicle passes.
    for i, (x, y) in enumerate(((804, -613), (840, -650), (876, -688), (903, -715))):
        cylinder("Corner bollard %02d" % i, (x, .15, -y), .11, .75, pole, parent=root,
                 properties={"spaceRoadFurniture": "bollard"})
        box("Corner bollard cap %02d" % i, (x, .93, -y), (.26, .08, .26), trim, parent=root)
    for i, (x, y) in enumerate(((816, -628), (870, -683), (912, -725))):
        road_lamp("Street lamp %02d" % i, x, y, parent=root, pole=pole, fixture=lamp, source=roads[0])

    for key, height, label, points in frontages:
        old_frontage(label, points, height, key, parent=root, brick=brick,
                     trim=trim, glass=glass, frame=frame)

    # A modest corner sign and two plane trees give scale without making a new
    # skyline or duplicating the city's authored towers.
    box("Corner wayfinding sign", (936, 2.42, 727), (1.2, .9, .07), sign, parent=root,
        properties={"spaceRoadFurniture": "wayfinding"})
    box("Corner wayfinding post", (936, 1.125, 727), (.08, 2.25, .08), pole, parent=root)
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
    if scene.world is None:
        scene.world = bpy.data.worlds.new("Huangpu road review")
    scene.world.color = (.025, .03, .04)
    bpy.context.view_layer.update()
    destination.parent.mkdir(parents=True, exist_ok=True)
    staging = destination.with_name("." + destination.stem + "-staging.glb")
    if staging.exists():
        staging.unlink()
    bpy.ops.object.select_all(action="DESELECT")
    export_objects = [root, *root.children_recursive]
    if len({obj["spaceId"] for obj in export_objects}) != len(export_objects):
        raise ValueError("Duplicate Huangpu module ID")
    for obj in export_objects:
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
        "footprints": footprints,
        "roadSources": roads,
        "junctionXZ": turn["points"][0],
        "originWgs84": origin,
        "objects": 1 + len(root.children_recursive),
    }, ensure_ascii=False, indent=2), flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    build(args.output.expanduser().absolute())


if __name__ == "__main__":
    main()
