"""Build an independent, low-density Hongkou waterfront traffic placeholder.

This script deliberately creates a standalone GLB and never opens or edits
``design/space/scenes/shanghai.blend``.  The exported collection is intended to
be appended to a film scene as a separate asset.  Coordinates are authored in
the web/Three.js Y-up frame used by the Hongkou film camera and converted to
Blender's Z-up frame before export.

Run from the repository root with Blender 5.x, for example::

    "$HOME/Applications/Blender 5.3.1.app/Contents/MacOS/Blender" \
      --background --python design/space/scripts/hongkou_film_traffic.py -- \
      --output .tmp/cache/hongkou-film11-traffic.glb

The result has no cameras, lights or external textures.  Vehicles carry
``trafficKind``, ``trafficLane`` and ``trafficSpeedMps`` extras, while each
vehicle action loops over a short route.  The film can therefore use the GLB
as a moving placeholder or replace the meshes while retaining the lane timing.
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
DEFAULT_OUTPUT = ROOT / ".tmp/cache/hongkou-film11-traffic.glb"
FPS = 30
END_FRAME = 360
ROAD_Y = -.64  # space-shanghai-bridges.ts, non-bridge roadLevels().


def mapped_routes():
    # Preserve bends, widths and direction. Simplified chords can leave the road.
    roads = {r["id"]: r for r in json.loads(MAP.read_text())["roads"] if "id" in r}
    routes = {}
    for key, osm in (("binjiang", 457547879), ("yincheng", 40784659), ("jimo", 43779757)):
        road = roads[osm]
        if road["bridge"] or road["oneway"] not in (-1, 0, 1) or len(road["points"]) < 2:
            raise ValueError(f"Review Shanghai traffic road {osm}")
        routes[f"{key}-{osm}"] = road
    return routes


def web_to_blender(point: tuple[float, float], height: float = 0.0) -> Vector:
    """Convert web [X, Z] plus height to the Blender Z-up frame."""

    x, z = point
    return Vector((x, -z, height))


def lane_points(points: list[tuple[float, float]], offset: float, reverse: bool = False):
    """Offset an OSM centre line by metres and optionally reverse it."""

    result: list[tuple[float, float]] = []
    for i, (x, z) in enumerate(points):
        before = points[max(0, i - 1)]
        after = points[min(len(points) - 1, i + 1)]
        dx, dz = after[0] - before[0], after[1] - before[1]
        length = math.hypot(dx, dz) or 1.0
        # Positive offset is the right-hand side in the web X/Z plane.
        result.append((x - dz / length * offset, z + dx / length * offset))
    return list(reversed(result)) if reverse else result


def material(name: str, colour: int, *, roughness: float = 0.45,
             metallic: float = 0.08, emission: int | None = None,
             emission_strength: float = 0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*((colour >> shift & 0xFF) / 255 for shift in (16, 8, 0)), 1.0)
    nodes = mat.node_tree.nodes
    principled = nodes.get("Principled BSDF")
    if principled is None:
        principled = nodes.new("ShaderNodeBsdfPrincipled")
    output = nodes.get("Material Output") or nodes.new("ShaderNodeOutputMaterial")
    surface = output.inputs.get("Surface")
    if surface is not None and not surface.is_linked:
        mat.node_tree.links.new(principled.outputs.get("BSDF"), surface)
    principled.inputs["Base Color"].default_value = (*mat.diffuse_color[:3], 1.0)
    principled.inputs["Roughness"].default_value = roughness
    principled.inputs["Metallic"].default_value = metallic
    if emission is not None:
        rgb = tuple((emission >> shift & 0xFF) / 255 for shift in (16, 8, 0))
        # Blender 4/5 exposes Emission Color, while older files used Emission.
        slot = principled.inputs.get("Emission Color") or principled.inputs.get("Emission")
        if slot is not None:
            slot.default_value = (*rgb, 1.0)
        strength = principled.inputs.get("Emission Strength")
        if strength is not None:
            strength.default_value = emission_strength
        mat["spaceIllumination"] = emission_strength
    mat["spaceTrafficMaterial"] = True
    return mat


def cube(name: str, dimensions: tuple[float, float, float], location: tuple[float, float, float],
         mat, parent: bpy.types.Object, bevel: float = 0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        modifier = obj.modifiers.new("soft vehicle edges", "BEVEL")
        modifier.width = bevel
        modifier.segments = 2
    obj.data.materials.append(mat)
    obj.parent = parent
    obj["spaceExport"] = True
    return obj


def make_vehicle(kind: str, parent: bpy.types.Object, paint, glass, tyre, trim,
                 white_light, red_light, amber_light):
    """Create one compact vehicle in local Blender axes, facing +X."""

    if kind == "bus":
        length, width, height = 12.0, 2.55, 3.35
        cube("body", (length, width, 1.55), (0, 0, 1.02), paint, parent, .16)
        cube("roof", (length * .82, width * .9, .2), (-.15, 0, 1.93), trim, parent, .06)
        for x in (-4.25, -2.1, .05, 2.2, 4.35):
            cube("side-window-left", (1.55, .035, .78), (x, -width / 2 - .019, 1.57), glass, parent, .015)
            cube("side-window-right", (1.55, .035, .78), (x, width / 2 + .019, 1.57), glass, parent, .015)
        cube("front-glass", (.035, width * .66, .72), (length / 2 + .016, 0, 1.59), glass, parent, .02)
        cube("rear-glass", (.035, width * .66, .72), (-length / 2 - .016, 0, 1.59), glass, parent, .02)
        # Narrow amber route board reads as a city bus without branding.
        cube("route-board", (.06, width * .42, .18), (length / 2 + .05, 0, 2.1), amber_light, parent, .02)
    else:
        length, width = (4.72, 1.82) if kind == "taxi" else (4.55, 1.8)
        cube("body", (length, width, .82), (0, 0, .71), paint, parent, .16)
        cube("cabin", (length * .53, width * .82, .66), (-.16, 0, 1.37), glass, parent, .12)
        cube("front-glass", (.035, width * .66, .43), (length * .115, 0, 1.39), glass, parent, .02)
        cube("rear-glass", (.035, width * .67, .4), (-length * .36, 0, 1.38), glass, parent, .02)
        cube("front-bumper", (.11, width * .86, .15), (length / 2 + .03, 0, .47), trim, parent, .03)
        cube("rear-bumper", (.11, width * .86, .15), (-length / 2 - .03, 0, .47), trim, parent, .03)
        if kind == "taxi":
            cube("taxi-roof-sign", (.52, .42, .14), (-.14, 0, 1.78), amber_light, parent, .04)
    # Wheels and lamp bars are deliberately shared primitives to keep this
    # placeholder small when it is instanced by the film loader.
    for x in (-length * .33, length * .33):
        for y in (-width * .53, width * .53):
            cube("wheel", (.64 if kind == "bus" else .54, .16, .64 if kind == "bus" else .54),
                 (x, y, .32 if kind == "bus" else .27), tyre, parent, .06)
    for y in (-width * .32, width * .32):
        cube("headlamp", (.09, .22 if kind != "bus" else .27, .13), (length / 2 + .09, y, .78), white_light, parent, .02)
        cube("tail-lamp", (.09, .22 if kind != "bus" else .27, .13), (-length / 2 - .09, y, .78), red_light, parent, .02)


def route_length(points: list[tuple[float, float]]) -> float:
    return sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(points, points[1:]))


def sample_polyline(points: list[tuple[float, float]], distance: float):
    total = route_length(points)
    d = max(0.0, min(distance, total))
    for a, b in zip(points, points[1:]):
        length = math.hypot(b[0] - a[0], b[1] - a[1])
        if d <= length:
            t = d / (length or 1.0)
            point = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
            tangent = (b[0] - a[0], b[1] - a[1])
            return point, tangent
        d -= length
    a, b = points[-2], points[-1]
    return b, (b[0] - a[0], b[1] - a[1])


def animate_vehicle(obj: bpy.types.Object, points: list[tuple[float, float]], start_distance: float,
                    speed_mps: float):
    """Animate one vehicle along a route and add a cyclic action modifier."""

    total = route_length(points)
    if start_distance < 0 or start_distance + speed_mps * (END_FRAME - 1) / FPS > total:
        raise ValueError(f"Route too short for {obj.name} without a jump")
    # Sample the whole mapped curve. The local +X nose points along (dx,-dz)
    # in Blender, and unwrapping the yaw avoids a full spin at +/-pi.
    yaw = None
    for frame in range(1, END_FRAME + 1):
        distance = start_distance + speed_mps * (frame - 1) / FPS
        point, _ = sample_polyline(points, distance)
        a, _ = sample_polyline(points, distance - 1.5)
        b, _ = sample_polyline(points, distance + 1.5)
        heading = math.atan2(a[1] - b[1], b[0] - a[0])
        yaw = heading if yaw is None else yaw + math.remainder(heading - yaw, math.tau)
        obj.location = web_to_blender(point, ROAD_Y)
        obj.rotation_euler[2] = yaw
        obj.keyframe_insert(data_path="location", frame=frame)
        obj.keyframe_insert(data_path="rotation_euler", index=2, frame=frame)
    action = obj.animation_data.action if obj.animation_data else None
    if action is None:
        raise RuntimeError(f"No action generated for {obj.name}")
    action.name = f"{obj.name} | route loop"
    # Blender 5.3 stores keyframe channels in layered action slots.  Blender
    # 4.x still exposes ``Action.fcurves`` directly, so handle both APIs and
    # retain constant-speed motion plus a cyclic curve in the exported clip.
    curves = []
    legacy_curves = getattr(action, "fcurves", None)
    if legacy_curves is not None:
        curves.extend(legacy_curves)
    else:
        for layer in action.layers:
            for strip in layer.strips:
                for channelbag in strip.channelbags:
                    curves.extend(channelbag.fcurves)
    for curve in curves:
        for keyframe in curve.keyframe_points:
            keyframe.interpolation = "LINEAR"
        curve.modifiers.new(type="CYCLES")
    obj["spaceTrafficAnimation"] = "cyclic route placeholder"


def clear_standalone_scene():
    # This is a standalone asset generator. Refuse to touch an authored scene
    # if somebody accidentally invokes it while a project file is open.
    scene = bpy.context.scene
    if scene.get("space_asset") or scene.get("spaceHongkouRiverRevision"):
        raise RuntimeError("Refusing to run traffic generator inside the authored Shanghai scene")
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for collection in list(bpy.data.collections):
        if collection.name != "Collection":
            bpy.data.collections.remove(collection)
    collection = bpy.data.collections.get("Collection")
    if collection is None:
        collection = bpy.data.collections.new("Collection")
        scene.collection.children.link(collection)
    collection.name = "FILM_TRAFFIC_HONGKOU"
    return collection


def create_asset():
    routes = mapped_routes()
    collection = clear_standalone_scene()
    root = bpy.data.objects.new("Hongkou film traffic | low density", None)
    collection.objects.link(root)
    root["spaceRuntime"] = "hongkou-film-traffic-v1"
    root["spaceTrafficDensity"] = "low"
    root["spaceSource"] = "OSM shanghai-v1/huangpu.json, ways 457547879, 40784659, 43779757"
    root["spaceSourceReference"] = str(MAP.relative_to(ROOT))
    root["spaceEstimated"] = "vehicle models, traffic, speed and lane offsets"
    root["spaceFrame"] = "Three.js Y-up, converted to Blender Z-up"

    paints = {
        "sedan": material("traffic sedan graphite", 0x4F5A64, roughness=.29, metallic=.22),
        "silver": material("traffic sedan silver", 0xB8C5CB, roughness=.27, metallic=.35),
        "taxi": material("Shanghai taxi yellow", 0xE2B735, roughness=.31, metallic=.13),
        "bus": material("waterfront bus red", 0xB52B2F, roughness=.36, metallic=.11),
        "glass": material("traffic smoked glass", 0x15232B, roughness=.2, metallic=.12),
        "tyre": material("traffic tyre", 0x15181B, roughness=.83),
        "trim": material("traffic trim", 0x313B43, roughness=.35, metallic=.62),
        "white": material("traffic headlamp", 0xDDF3FF, roughness=.2, emission=0xDDF3FF, emission_strength=8.0),
        "red": material("traffic tail lamp", 0xFF180B, roughness=.2, emission=0xFF180B, emission_strength=5.0),
        "amber": material("traffic amber sign", 0xFFD36A, roughness=.22, emission=0xFFD36A, emission_strength=3.0),
    }

    # Vehicle roster is intentionally sparse. Start distances spread cars over
    # the visible road sections rather than filling every mapped segment.
    roster = [
        ("binjiang-457547879", 0, "sedan", 12.0, .25),
        ("binjiang-457547879", 1, "taxi", 10.0, .68),
        ("binjiang-457547879", 1, "bus", 6.0, .47),
        ("yincheng-40784659", 0, "silver", 11.0, .18),
        ("yincheng-40784659", 1, "taxi", 10.0, .61),
        ("jimo-43779757", 0, "sedan", 8.0, .42),
        ("jimo-43779757", 1, "silver", 9.0, .79),
    ]
    manifest = []
    for index, (route_id, lane, kind, speed, phase) in enumerate(roster):
        route = routes[route_id]
        # A one-way carriageway has no opposing traffic. For two-way roads
        # offset to the right of travel, matching space-shanghai-traffic.ts.
        reverse = route["oneway"] == -1 if route["oneway"] else bool(lane)
        offset = 0 if route["oneway"] else min(route["width"] / 4, 3.3)
        points = lane_points(route["points"], -offset if reverse else offset, reverse=reverse)
        vehicle = bpy.data.objects.new(f"traffic-{index + 1:02d}-{kind}", None)
        collection.objects.link(vehicle)
        vehicle.parent = root
        vehicle["spaceExport"] = True
        vehicle["spaceRuntime"] = "hongkou-film-traffic-v1"
        vehicle["trafficKind"] = kind
        vehicle["trafficLane"] = "reverse" if reverse else "forward"
        vehicle["trafficSpeedMps"] = speed
        vehicle["trafficRoute"] = route_id
        vehicle["trafficRoadOsm"] = route["id"]
        vehicle["trafficRoadName"] = route["name"]
        make_vehicle(kind if kind in {"bus", "taxi"} else "sedan", vehicle,
                     paints[kind], paints["glass"], paints["tyre"], paints["trim"],
                     paints["white"], paints["red"], paints["amber"])
        total = route_length(points)
        animate_vehicle(vehicle, points, total * phase, speed)
        manifest.append({"id": vehicle.name, "route": route_id, "road": route["name"],
                         "kind": kind, "lane": vehicle["trafficLane"], "speedMps": speed,
                         "phase": phase})
    root["trafficManifest"] = json.dumps(manifest, ensure_ascii=False)
    return root, manifest


def export_glb(output: Path):
    output = output.expanduser().resolve()
    if output.suffix.lower() != ".glb":
        raise ValueError("Traffic output must be a .glb")
    output.parent.mkdir(parents=True, exist_ok=True)
    staging = output.with_name(f".{output.stem}-{os.getpid()}.glb")
    if staging.exists():
        staging.unlink()
    bpy.context.scene.render.fps = FPS
    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = END_FRAME
    bpy.ops.object.select_all(action="DESELECT")
    # Traffic objects live in the named child collection.  Selecting only
    # ``scene.collection.objects`` would export an empty GLB because that API
    # excludes nested collection members.
    for obj in bpy.context.view_layer.objects:
        obj.select_set(True)
    result = bpy.ops.export_scene.gltf(
        filepath=str(staging), export_format="GLB", use_selection=True,
        export_extras=True, export_attributes=True, export_yup=True,
        export_normals=True, export_animations=True, export_lights=False,
        export_cameras=False, export_materials="EXPORT", export_image_format="AUTO",
        export_draco_mesh_compression_enable=False, export_gpu_instances=False,
    )
    if "FINISHED" not in result or not staging.exists():
        raise RuntimeError("Blender did not export the traffic GLB")
    os.replace(staging, output)
    return output


def parse_args():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])


def main():
    args = parse_args()
    _, manifest = create_asset()
    output = export_glb(args.output)
    print("HONGKOU_TRAFFIC_GLB", output, flush=True)
    print("HONGKOU_TRAFFIC_VEHICLES", len(manifest), flush=True)
    print("HONGKOU_TRAFFIC_MANIFEST", json.dumps(manifest, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
