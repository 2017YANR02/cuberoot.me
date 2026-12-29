"""Build a standalone Yangpu Bridge detail layer.

This script deliberately starts with an empty Blender scene. It does not open or
save ``design/space/scenes/shanghai.blend``. The output is an additive GLB in
``.tmp/cache`` that uses the same world origin and local bridge frame as the
Shanghai horizon bridge. It is intended for a locked film snapshot or for a
later reviewed merge into the formal scene.

The dimensions are the current Space estimates used by the horizon module:
602 m main span, 1,172 m overall length, 30.35 m deck width, and 52.4 m deck
height. The source estimate is kept in object metadata so a reviewer can swap
the layer out when measured geometry becomes available.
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


ROOT = Path(__file__).resolve().parent.parents[2]
DEFAULT_OUTPUT = ROOT / ".tmp/cache/yangpu-bridge-detail-20261227.glb"
DEFAULT_REPORT = ROOT / ".tmp/cache/yangpu-bridge-detail-20261227.md"

# Three.js Y-up world frame used by space-shanghai-outer-bridges.ts.
CENTER = (4025.795, 0.0, -415.762)
ANGLE = 0.8241138011
DECK = 52.4
LENGTH = 1172.0
SPAN = 602.0
WIDTH = 30.35


def mat(name: str, color: tuple[float, float, float, float], *, metallic=0.0,
        roughness=0.6, emission=None, emission_strength=0.0):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = color
    nodes = material.node_tree.nodes
    shader = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = color
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    if emission is not None:
        shader.inputs["Emission Color"].default_value = emission
        shader.inputs["Emission Strength"].default_value = emission_strength
    material["spaceBridgeMaterial"] = "yangpu-detail"
    if emission is not None:
        material["spaceEmission"] = emission_strength
    return material


def yup_point(point: tuple[float, float, float]) -> tuple[float, float, float]:
    """Convert a Three.js local point to Blender's Z-up local point."""
    x, y, z = point
    return x, -z, y


def yup_dims(dims: tuple[float, float, float]) -> tuple[float, float, float]:
    x, y, z = dims
    return x, z, y


def parent(obj: bpy.types.Object, root: bpy.types.Object, identifier: str):
    obj.parent = root
    obj["spaceId"] = f"authored/yangpu-bridge-detail/{identifier}"
    obj["space_export"] = True
    return obj


def box(root, name, dims, at, material, identifier):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=yup_point(at))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = yup_dims(dims)
    obj.data.materials.append(material)
    parent(obj, root, identifier)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return obj


def cylinder(root, name, radius, depth, at, material, identifier, vertices=8):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth,
                                        location=yup_point(at))
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    parent(obj, root, identifier)
    return obj


def beam(root, name, a, b, radius, material, identifier, *, square=False):
    """Create a local-frame beam between two Three.js points."""
    av, bv = Vector(yup_point(a)), Vector(yup_point(b))
    delta = bv - av
    if delta.length < 1e-6:
        return None
    mid = (av + bv) * 0.5
    if square:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=mid)
        obj = bpy.context.object
        obj.name = name
        obj.dimensions = (radius * 2.0, radius * 2.0, delta.length)
        obj.rotation_mode = "QUATERNION"
        obj.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(delta.normalized())
        obj.data.materials.append(material)
        parent(obj, root, identifier)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        return obj
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=radius, depth=delta.length, location=mid)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(delta.normalized())
    obj.data.materials.append(material)
    parent(obj, root, identifier)
    return obj


def add_pylon(root, z0, steel, red, cable, amber, white, index):
    # Two sloping red legs form the characteristic diamond portal. The lower
    # and upper legs are separate members to leave visible joints and collars.
    levels = (0.0, 42.0, 84.0, 126.0, 168.0, 210.0)
    widths = (5.0, 4.8, 4.25, 3.7, 3.0, 2.2)
    for side in (-1, 1):
        for i in range(len(levels) - 1):
            a = (side * widths[i], levels[i] + 1.4, z0)
            b = (side * widths[i + 1], levels[i + 1] + 1.4, z0)
            beam(root, f"Yangpu pylon {index} leg {side} {i}", a, b, 1.08, red,
                 f"pylon-{index}-leg-{side}-{i}", square=True)
    # Each collar spans both legs.
    for i, y in enumerate(levels[1:-1], 1):
        box(root, f"Yangpu pylon {index} collar {i}", (10.2 - i * .6, .72, 2.2),
            (0, y + 1.4, z0), steel, f"pylon-{index}-collar-{i}")
    # Crossbars and service deck are intentionally open, matching the real
    # portal rather than filling it with a solid tower slab.
    for i, y in enumerate((42.0, 84.0, 126.0, 168.0, 210.0)):
        box(root, f"Yangpu pylon {index} crossbar {i}", (11.4 - i * 1.2, 1.0, 1.15),
            (0, y + 1.4, z0), red, f"pylon-{index}-crossbar-{i}")
    box(root, f"Yangpu pylon {index} service platform", (10.0, .35, 6.6),
        (0, 150.0, z0), steel, f"pylon-{index}-platform")
    box(root, f"Yangpu pylon {index} red cap", (5.2, 1.2, 2.1),
        (0, 214.7, z0), red, f"pylon-{index}-cap")
    # Low emissive marker strips provide a restrained night read without
    # turning the bridge into a continuous neon object.
    for side in (-1, 1):
        for i, y in enumerate((45.0, 84.0, 123.0, 162.0, 201.0)):
            box(root, f"Yangpu pylon {index} marker {side} {i}", (.16, .42, 1.1),
                (side * (4.55 - i * .45), y + 1.8, z0), amber,
                f"pylon-{index}-marker-{side}-{i}")
    cylinder(root, f"Yangpu pylon {index} beacon", .16, .42, (0, 216.0, z0), white,
             f"pylon-{index}-beacon", vertices=12)


def add_cables(root, z0, cable, marker, index):
    # Stay-cable fan on both sides of each pylon. Runs are measured along the
    # bridge local Z axis and stay clear of the central traffic surface.
    for side in (-1, 1):
        for direction in (-1, 1):
            for i in range(18):
                t = i / 17.0
                run = 14.0 + (250.0 if direction < 0 else 305.0) * t
                py = 196.0 - 135.0 * t
                a = (side * (3.0 + .8 * t), py, z0 + direction * 1.1)
                b = (side * (14.7 + .2 * t), DECK + 1.0, z0 + direction * run)
                beam(root, f"Yangpu stay {index} {side} {direction} {i}", a, b,
                     .105 + .025 * (1.0 - t), cable,
                     f"stay-{index}-{side}-{direction}-{i}")
                if i % 3 == 0:
                    cylinder(root, f"Yangpu stay collar {index} {side} {direction} {i}",
                             .19, .34, b, marker,
                             f"stay-collar-{index}-{side}-{direction}-{i}", vertices=8)


def build_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.cameras,
                       bpy.data.lights):
        for datablock in list(datablocks):
            datablocks.remove(datablock)

    root = bpy.data.objects.new("Yangpu Bridge detail layer", None)
    bpy.context.scene.collection.objects.link(root)
    # Blender Z-up location maps to Three.js [x, y, z] as [x, z, -y].
    root.location = (CENTER[0], -CENTER[2], CENTER[1])
    root.rotation_euler[2] = ANGLE
    root["spaceId"] = "authored/yangpu-bridge-detail"
    root["space_export"] = True
    root["spaceVisualOnly"] = True
    root["spaceCollision"] = False
    root["spaceBridge"] = "yangpu"
    root["spaceRevision"] = "yangpu-bridge-detail-20261227-r2"
    root["spaceSource"] = "core/packages/client/app/[lang]/space/space-shanghai-outer-bridges.ts"
    root["spaceEstimated"] = "tower joints, cable anchorage, underside members and night markers"
    root["spaceMainSpanMetres"] = SPAN
    root["spaceLengthMetres"] = LENGTH
    root["spaceDeckWidthMetres"] = WIDTH
    root["spaceDeckHeightMetres"] = DECK

    red = mat("YANGPU_RedSteel", (0.42, 0.025, 0.018, 1), metallic=.68, roughness=.36)
    steel = mat("YANGPU_GalvanizedSteel", (0.25, 0.29, 0.28, 1), metallic=.83, roughness=.34)
    cable = mat("YANGPU_Cable", (0.63, 0.64, 0.60, 1), metallic=.72, roughness=.38)
    concrete = mat("YANGPU_PierConcrete", (0.48, 0.47, 0.43, 1), roughness=.82)
    asphalt = mat("YANGPU_Asphalt", (0.035, 0.042, 0.046, 1), roughness=.9)
    white = mat("YANGPU_WhiteMarker", (0.67, 0.64, 0.56, 1), roughness=.55,
                emission=(0.64, 0.59, 0.45, 1), emission_strength=.18)
    amber = mat("YANGPU_AmberNight", (0.85, 0.22, 0.03, 1), metallic=.1, roughness=.38,
                emission=(1.0, 0.18, 0.025, 1), emission_strength=2.2)

    # Main deck, edge girders, underside diaphragms and maintenance walks.
    box(root, "Yangpu bridge traffic deck", (WIDTH, 1.2, LENGTH), (0, DECK, 0), asphalt, "deck")
    box(root, "Yangpu bridge center median", (1.0, .22, LENGTH), (0, DECK + .72, 0), concrete, "median")
    for side in (-1, 1):
        x = side * (WIDTH / 2 - .7)
        box(root, f"Yangpu bridge edge girder {side}", (1.3, 2.6, LENGTH), (x, DECK - 1.0, 0), steel,
            f"edge-girder-{side}")
        box(root, f"Yangpu bridge parapet {side}", (.18, 1.1, LENGTH), (side * (WIDTH / 2 - .2), DECK + .92, 0),
            steel, f"parapet-{side}")
        for z in range(-int(LENGTH / 2) + 8, int(LENGTH / 2), 12):
            box(root, f"Yangpu bridge rail post {side} {z}", (.10, 1.35, .10),
                (side * (WIDTH / 2 - .2), DECK + 1.0, float(z)), steel,
                f"rail-post-{side}-{z}")
    for z in range(-int(LENGTH / 2) + 14, int(LENGTH / 2) - 14, 18):
        box(root, f"Yangpu diaphragm {z}", (WIDTH - 3.0, .42, .22), (0, DECK - 1.9, float(z)), steel,
            f"diaphragm-{z}")
    for side in (-1, 1):
        x = side * (WIDTH / 2 - 1.4)
        box(root, f"Yangpu maintenance catwalk {side}", (1.1, .14, LENGTH - 24), (x, DECK - 3.0, 0), steel,
            f"catwalk-{side}")
        for z in range(-int(LENGTH / 2) + 20, int(LENGTH / 2) - 20, 10):
            beam(root, f"Yangpu catwalk rail {side} {z}", (x, DECK - 2.9, float(z)),
                 (x, DECK - 1.9, float(z)), .055, cable, f"catwalk-rail-{side}-{z}")

    for i, z in enumerate((-SPAN / 2, SPAN / 2)):
        add_pylon(root, z, steel, red, cable, amber, white, i)
        add_cables(root, z, cable, amber, i)

    # River piers and low fenders are deliberately shallow. The formal scene
    # retains collision and navigation surfaces separately from this visual-only layer.
    for z in (-586.0, -542.0, -443.0, 443.0, 542.0, 586.0):
        for side in (-1, 1):
            x = side * (WIDTH / 2 - 5.0)
            box(root, f"Yangpu pier {side} {z}", (4.3, 5.1, 4.65), (x, 2.55, z), concrete,
                f"pier-{side}-{z}")
            box(root, f"Yangpu pier fender {side} {z}", (6.0, 1.2, 6.0), (x, .25, z), concrete,
                f"fender-{side}-{z}")

    # Lane and approach markers keep the deck readable in a low camera shot.
    for z in (-LENGTH / 2 + 14.0, LENGTH / 2 - 14.0):
        for side in (-1, 1):
            box(root, f"Yangpu approach marker {side} {z}", (4.7, .04, .5),
                (side * 6.2, DECK + .64, z), white, f"approach-{side}-{z}")
            box(root, f"Yangpu approach red marker {side} {z}", (4.7, .045, .5),
                (side * 6.2, DECK + .66, z + side * .95), red, f"approach-red-{side}-{z}")

    bpy.context.view_layer.update()
    return root


def export(root, destination: Path):
    ids = set()
    for obj in [root, *root.children]:
        identifier = obj.get("spaceId")
        if not identifier or identifier in ids:
            raise RuntimeError(f"Missing or duplicate Yangpu spaceId {identifier!r} on {obj.name}")
        ids.add(identifier)
    destination = destination.expanduser().resolve()
    cache = (ROOT / ".tmp/cache").resolve()
    if not destination.is_relative_to(cache) or destination.suffix.lower() != ".glb":
        raise RuntimeError("Yangpu detail output must be a .glb inside .tmp/cache")
    if destination.exists():
        raise RuntimeError(f"Refusing to replace existing output {destination}")
    destination.parent.mkdir(parents=True, exist_ok=True)
    staging = destination.with_name(f".{destination.stem}-{os.getpid()}.glb")
    bpy.ops.object.select_all(action="DESELECT")
    for obj in [root, *root.children]:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root
    result = bpy.ops.export_scene.gltf(
        filepath=str(staging), export_format="GLB", use_selection=True,
        export_extras=True, export_yup=True, export_normals=True,
        export_animations=False, export_cameras=False, export_lights=False,
        export_gpu_instances=False,
    )
    if "FINISHED" not in result or not staging.exists():
        raise RuntimeError("Blender glTF export did not finish")
    os.replace(staging, destination)
    return destination


def write_report(path: Path, output: Path, root):
    path.parent.mkdir(parents=True, exist_ok=True)
    meshes = [obj for obj in root.children if obj.type == "MESH"]
    triangles = sum(len(obj.data.polygons) for obj in meshes)
    report = {
        "asset": "yangpu-bridge-detail",
        "revision": root["spaceRevision"],
        "output": str(output),
        "worldCenterThree": CENTER,
        "yawRadians": ANGLE,
        "mainSpanMetres": SPAN,
        "lengthMetres": LENGTH,
        "deckWidthMetres": WIDTH,
        "deckHeightMetres": DECK,
        "objects": len(meshes),
        "triangles": triangles,
        "visualOnly": True,
        "collision": False,
        "source": root["spaceSource"],
        "estimated": root["spaceEstimated"],
    }
    path.write_text(
        "# 杨浦大桥独立外观细节\n\n"
        "这是附加层预览，未写入正式 `shanghai.blend`。\n\n"
        f"- GLB: `{output}`\n"
        f"- 修订: `{report['revision']}`\n"
        f"- 网格对象: {report['objects']}\n"
        f"- 三角形: {report['triangles']}\n"
        f"- 世界中心（Three.js）: `{CENTER}`\n"
        f"- 主跨 / 总长 / 桥面宽 / 桥面高: `{SPAN} m / {LENGTH} m / {WIDTH} m / {DECK} m`\n"
        "- 包含塔身分节、横梁、桥面箱梁与横隔、两侧检修走道、扇形斜拉索、索夹、桥墩防撞块、引桥标线和低亮度夜景发光标记。\n"
        "- 资产标记为 `spaceVisualOnly=true` 与 `spaceCollision=false`，接入时保留现有道路碰撞和外轮廓桥体。\n"
        "- 尺度、索锚细节与灯光为当前 Space 估算，待实测资料到位后继续校准。\n\n"
        "完整参数 JSON：\n\n```json\n" + json.dumps(report, ensure_ascii=False, indent=2) + "\n```\n",
        encoding="utf-8",
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--report", type=Path, default=DEFAULT_REPORT)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    root = build_scene()
    output = export(root, args.output)
    write_report(args.report.resolve(), output, root)
    print(json.dumps({"output": str(output), "report": str(args.report.resolve()),
                      "objects": len(root.children)}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
