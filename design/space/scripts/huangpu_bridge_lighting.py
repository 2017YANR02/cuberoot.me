"""Build the independent Huangpu bridge night-light layer.

The formal Shanghai scene already owns bridge structure, roads, collision and
the web's time-of-day controls.  This file intentionally starts with a blank
Blender scene and exports only emissive geometry for four bridge groups:
Nanpu, Lupu, Yangpu and Waibaidu.  It is safe to load beside a locked scene
snapshot because it never opens or saves ``design/space/scenes/shanghai.blend``.

Coordinates use the same Three.js Y-up, metre frame as
``space-shanghai-bridges.ts``.  The exported GLB is a visual-only additive
layer.  Emission is deliberately restrained so the film or web night shader
can grade the layer without clipping the bridge structure underneath.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import sys
from pathlib import Path

import bpy
from mathutils import Vector


# ``scripts`` -> ``space`` -> ``design`` -> repository root.
ROOT = Path(__file__).resolve().parents[3]
DEFAULT_OUTPUT = ROOT / ".tmp/cache/huangpu-bridge-lighting-20261227.glb"
DEFAULT_REPORT = ROOT / ".tmp/cache/huangpu-bridge-lighting-20261227.md"
REVISION = "huangpu-bridge-lighting-20261227-r1"

# World centres, yaw and deck values mirror the published bridge registry in
# space-shanghai-bridges.ts.  Geometry not required for lighting is omitted.
BRIDGES = {
    "nanpu": {
        "name": "Nanpu Bridge night lighting",
        "centre": (173.7, 0.0, 5106.4),
        "angle": 1.166,
        "length": 846.0,
        "span": 423.0,
        "width": 30.35,
        "deck": 48.4,
    },
    "lupu": {
        "name": "Lupu Bridge night lighting",
        "centre": (-2159.6, 0.0, 6927.8),
        "angle": 0.328,
        "length": 750.0,
        "span": 550.0,
        "width": 40.0,
        "deck": 48.4,
    },
    "yangpu": {
        "name": "Yangpu Bridge night lighting",
        "centre": (4025.795, 0.0, -415.762),
        "angle": 0.8241138011,
        "length": 1172.0,
        "span": 602.0,
        "width": 30.35,
        "deck": 52.4,
    },
    "waibaidu": {
        "name": "Waibaidu Bridge night lighting",
        "centre": (-1271.75, 0.0, 900.15),
        "angle": -0.267,
        "length": 107.0,
        "span": 53.5,
        "width": 18.0,
        "deck": 6.2,
    },
}


def yup_point(point: tuple[float, float, float]) -> tuple[float, float, float]:
    """Convert a Three.js Y-up point to Blender's Z-up coordinates."""

    x, y, z = point
    return x, -z, y


def yup_dims(dims: tuple[float, float, float]) -> tuple[float, float, float]:
    """Convert dimensions in Three.js axis order to Blender axis order."""

    x, y, z = dims
    return x, z, y


def material(
    name: str,
    base: tuple[float, float, float, float],
    emission: tuple[float, float, float, float],
    strength: float,
) -> bpy.types.Material:
    value = bpy.data.materials.new(name)
    value.use_nodes = True
    value.diffuse_color = base
    shader = next(node for node in value.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = base
    shader.inputs["Metallic"].default_value = 0.12
    shader.inputs["Roughness"].default_value = 0.38
    shader.inputs["Emission Color"].default_value = emission
    shader.inputs["Emission Strength"].default_value = strength
    value["spaceBridgeLighting"] = True
    value["spaceEmissionStrength"] = strength
    return value


def attach(obj: bpy.types.Object, root: bpy.types.Object, identifier: str) -> bpy.types.Object:
    obj.parent = root
    obj["spaceId"] = f"authored/huangpu-bridge-lighting/{identifier}"
    obj["space_export"] = True
    obj["spaceVisualOnly"] = True
    obj["spaceCollision"] = False
    return obj


def box(
    root: bpy.types.Object,
    name: str,
    dims: tuple[float, float, float],
    at: tuple[float, float, float],
    mat: bpy.types.Material,
    identifier: str,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=yup_point(at))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = yup_dims(dims)
    obj.data.materials.append(mat)
    attach(obj, root, identifier)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return obj


def beam(
    root: bpy.types.Object,
    name: str,
    a: tuple[float, float, float],
    b: tuple[float, float, float],
    radius: float,
    mat: bpy.types.Material,
    identifier: str,
) -> bpy.types.Object | None:
    """Create a slender eight-sided emissive beam between local points."""

    start, end = Vector(yup_point(a)), Vector(yup_point(b))
    delta = end - start
    if delta.length < 1e-5:
        return None
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=radius, depth=delta.length, location=(start + end) / 2)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(delta.normalized())
    obj.data.materials.append(mat)
    attach(obj, root, identifier)
    return obj


def bridge_root(bridge_id: str) -> bpy.types.Object:
    spec = BRIDGES[bridge_id]
    root = bpy.data.objects.new(spec["name"], None)
    bpy.context.scene.collection.objects.link(root)
    # Blender position is [Three.x, -Three.z, Three.y].  The bridge registry's
    # yaw is around the Three Y axis, represented by Blender's Z rotation.
    x, y, z = spec["centre"]
    root.location = (x, -z, y)
    root.rotation_euler[2] = spec["angle"]
    root["spaceId"] = f"authored/huangpu-bridge-lighting/{bridge_id}"
    root["space_export"] = True
    root["spaceVisualOnly"] = True
    root["spaceCollision"] = False
    root["spaceBridge"] = bridge_id
    root["spaceBridgeLighting"] = "huangpu-night-rig"
    root["spaceRevision"] = REVISION
    root["spaceCoordinateSystem"] = "Shanghai world coordinates, Y-up, metres"
    root["spaceEstimated"] = True
    return root


def add_nanpu(root: bpy.types.Object, warm, amber, cool) -> int:
    spec = BRIDGES["nanpu"]
    deck, span, width = spec["deck"], spec["span"], spec["width"]
    count = 0
    # Four short, slightly broken pylon-edge strips avoid the continuous neon
    # bar in the base bridge and leave the structural tower wash readable.
    for station in (-span / 2, span / 2):
        for side in (-1, 1):
            x = side * 12.6
            for i, (low, high) in enumerate(((54, 77), (82, 108), (113, 139))):
                beam(root, f"Nanpu tower wash {side} {station} {i}", (x, low, station), (x, high, station), .24, warm,
                     f"nanpu-tower-{station}-{side}-{i}")
                count += 1
            # Pylon cap beacon and two low anchor marks.  They are separate
            # pieces so the film compositor can hide only beacons if needed.
            box(root, f"Nanpu pylon cap {side} {station}", (.36, .36, 1.8), (side * 12.6, 149.5, station), amber,
                f"nanpu-cap-{station}-{side}")
            count += 1
            for direction in (-1, 1):
                box(root, f"Nanpu stay marker {side} {station} {direction}", (.28, .18, 1.2),
                    (side * 12.275, deck + .34, station + direction * 128), cool,
                    f"nanpu-stay-{station}-{side}-{direction}")
                count += 1
    # Broken approach strips keep the bridgehead gradient legible without
    # replacing the roadway's own edge illumination.
    for side in (-1, 1):
        for z in range(-int(spec["length"] / 2) + 32, int(spec["length"] / 2) - 24, 36):
            box(root, f"Nanpu approach marker {side} {z}", (.22, .16, 13.0),
                (side * (width / 2 - .38), deck + .34, float(z)), amber,
                f"nanpu-approach-{side}-{z}")
            count += 1
    return count


def lupu_arch_point(z: float, side: int, deck: float, span: float) -> tuple[float, float, float]:
    # The existing Lupu bridge uses the same parabolic arch estimate.  Keep the
    # lighting on the river-facing outer chord, 2.5 m outside its centreline.
    rise = 100.0
    spring = 12.0
    height = spring + rise * (1.0 - (z / (span / 2.0)) ** 2)
    return (side * (20.0 + (deck - height) / 5.0 + 2.5), height, z)


def add_lupu(root: bpy.types.Object, warm, amber, cool) -> int:
    spec = BRIDGES["lupu"]
    deck, span = spec["deck"], spec["span"]
    count = 0
    # Segment the two arch outlines at the panel rhythm.  The small gaps make
    # the light read as fixtures on steel instead of a solid emissive ribbon.
    for side in (-1, 1):
        for i in range(44):
            z0 = -span / 2 + i * (span / 44)
            z1 = -span / 2 + (i + .88) * (span / 44)
            beam(root, f"Lupu arch light {side} {i}", lupu_arch_point(z0, side, deck, span),
                 lupu_arch_point(z1, side, deck, span), .22, warm, f"lupu-arch-{side}-{i}")
            count += 1
        # Warm under-deck segments and cool navigation marks alternate along
        # the lower chord to break up a perfectly regular LED line.
        for i, z in enumerate(range(-int(spec["length"] / 2) + 24, int(spec["length"] / 2) - 16, 32)):
            box(root, f"Lupu underdeck strip {side} {z}", (.34, .20, 18.0),
                (side * (spec["width"] / 2 - 1.25), deck - 1.1, float(z)), amber,
                f"lupu-under-{side}-{z}")
            count += 1
            if i % 3 == 0:
                box(root, f"Lupu navigation mark {side} {z}", (.24, .18, 1.4),
                    (side * (spec["width"] / 2 - .55), deck + .30, float(z)), cool,
                    f"lupu-nav-{side}-{z}")
                count += 1
    # Four short arch-foot washes keep the side spans from disappearing in
    # deep night while avoiding a duplicate full bridge floodlight rig.
    for side in (-1, 1):
        for end in (-1, 1):
            z = end * (span / 2 + 4)
            beam(root, f"Lupu arch foot wash {side} {end}", (side * 20, 12, z),
                 (side * 20, 32, z), .34, warm, f"lupu-foot-{side}-{end}")
            count += 1
    return count


def add_yangpu(root: bpy.types.Object, warm, amber, red, cool) -> int:
    spec = BRIDGES["yangpu"]
    deck, span, length, width = spec["deck"], spec["span"], spec["length"], spec["width"]
    count = 0
    # Yangpu's red pylons carry the strongest colour cue.  Keep strips close to
    # the two pylon faces and use separate short pieces for a more natural falloff.
    for station in (-span / 2, span / 2):
        for side in (-1, 1):
            x = side * 3.74
            for i, (low, high) in enumerate(((59, 91), (98, 132), (138, 174), (179, 211))):
                beam(root, f"Yangpu red pylon strip {side} {station} {i}", (x, low, station), (x, high, station), .20, red,
                     f"yangpu-pylon-{station}-{side}-{i}")
                count += 1
            box(root, f"Yangpu pylon cap beacon {side} {station}", (.30, .30, 1.6), (0, 216.1, station), warm,
                f"yangpu-cap-{station}-{side}")
            count += 1
            # Three cable anchor accents on each side.  Their spacing follows
            # the fan but does not duplicate the structural cable geometry.
            for i, run in enumerate((36, 108, 196)):
                box(root, f"Yangpu cable anchor light {side} {station} {i}", (.22, .18, 2.2),
                    (side * 13.1, deck + .34, station + run), amber,
                    f"yangpu-anchor-{station}-{side}-{i}")
                count += 1
                box(root, f"Yangpu cable anchor light reverse {side} {station} {i}", (.22, .18, 2.2),
                    (side * 13.1, deck + .34, station - run), amber,
                    f"yangpu-anchor-reverse-{station}-{side}-{i}")
                count += 1
    # Low underside dashes are warm on the river side and cool on the land side
    # so a wide shot can read the bridge axis without saturating its red towers.
    for side in (-1, 1):
        for z in range(-int(length / 2) + 28, int(length / 2) - 20, 40):
            box(root, f"Yangpu underside dash {side} {z}", (.28, .16, 14.0),
                (side * (width / 2 - 1.15), deck - 2.86, float(z)), amber if side < 0 else cool,
                f"yangpu-under-{side}-{z}")
            count += 1
    return count


def add_waibaidu(root: bpy.types.Object, historic, warm, cool) -> int:
    spec = BRIDGES["waibaidu"]
    deck, span, width = spec["deck"], spec["span"], spec["width"]
    count = 0
    # The historic bridge uses a warmer, lower-intensity treatment.  Outline
    # both truss chords with short segments and leave the riveted steel visible.
    heights = (0.0, 6.3, 8.6, 9.6, 10.0, 9.6, 8.6, 6.3, 0.0)
    for start in (-span, 0.0):
        for side in (-1, 1):
            x = side * 5.8
            for i in range(8):
                z0 = start + i * span / 8
                z1 = start + (i + .86) * span / 8
                beam(root, f"Waibaidu upper chord {start} {side} {i}", (x, deck + heights[i], z0),
                     (x, deck + heights[i + 1], z1), .13, historic,
                     f"waibaidu-chord-{start}-{side}-{i}")
                count += 1
                # A tiny cool marker at each panel joint gives the truss a
                # readable rhythm from the water without becoming a dotted bar.
                if i in (1, 3, 5, 7):
                    box(root, f"Waibaidu panel marker {start} {side} {i}", (.22, .22, .34),
                        (x, deck + heights[i] + .1, start + i * span / 8), cool,
                        f"waibaidu-marker-{start}-{side}-{i}")
                    count += 1
            for i in range(8):
                z0 = start + i * span / 8
                z1 = start + (i + .86) * span / 8
                beam(root, f"Waibaidu lower diagonal {start} {side} {i}", (x, deck, z0),
                     (x, deck + heights[i + 1], z1), .075, warm,
                     f"waibaidu-diagonal-{start}-{side}-{i}")
                count += 1
    for side in (-1, 1):
        # Two broken deck-edge strips are useful from the bridge walk and keep
        # the historic palette distinct from the modern cable-stayed bridges.
        for z in (-42.0, -18.0, 6.0, 30.0, 48.0):
            box(root, f"Waibaidu deck marker {side} {z}", (.20, .12, 10.0),
                (side * (width / 2 - .35), deck + .38, z), historic,
                f"waibaidu-deck-{side}-{z}")
            count += 1
    return count


def build_scene() -> tuple[bpy.types.Object, dict[str, int]]:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (
        bpy.data.meshes,
        bpy.data.curves,
        bpy.data.materials,
        bpy.data.cameras,
        bpy.data.lights,
    ):
        for datablock in list(datablocks):
            datablocks.remove(datablock)

    layer = bpy.data.objects.new("Huangpu Bridge night lighting layer", None)
    bpy.context.scene.collection.objects.link(layer)
    layer["spaceId"] = "authored/huangpu-bridge-lighting"
    layer["space_export"] = True
    layer["spaceVisualOnly"] = True
    layer["spaceCollision"] = False
    layer["spaceRevision"] = REVISION
    layer["spaceCoordinateSystem"] = "Shanghai world coordinates, Y-up, metres"
    layer["spaceSource"] = "core/packages/client/app/[lang]/space/space-shanghai-bridges.ts"
    layer["spaceEstimated"] = "fixture placement and intensity are visual estimates"

    warm = material("HPL_WarmWhite", (0.32, 0.16, 0.055, 1), (1.0, 0.49, 0.16, 1), 1.85)
    amber = material("HPL_Amber", (0.38, 0.10, 0.025, 1), (1.0, 0.19, 0.035, 1), 2.15)
    red = material("HPL_YangpuRed", (0.34, 0.025, 0.018, 1), (1.0, 0.045, 0.018, 1), 1.55)
    cool = material("HPL_CoolNavigation", (0.08, 0.18, 0.36, 1), (0.12, 0.40, 1.0, 1), 1.25)
    historic = material("HPL_WaibaiduGold", (0.35, 0.18, 0.045, 1), (1.0, 0.34, 0.065, 1), 1.35)

    builders = {
        "nanpu": lambda r: add_nanpu(r, warm, amber, cool),
        "lupu": lambda r: add_lupu(r, warm, amber, cool),
        "yangpu": lambda r: add_yangpu(r, warm, amber, red, cool),
        "waibaidu": lambda r: add_waibaidu(r, historic, warm, cool),
    }
    counts: dict[str, int] = {}
    for bridge_id, build in builders.items():
        child = bridge_root(bridge_id)
        child.parent = layer
        counts[bridge_id] = build(child)

    bpy.context.view_layer.update()
    return layer, counts


def export(layer: bpy.types.Object, destination: Path) -> Path:
    destination = destination.expanduser().resolve()
    cache = (ROOT / ".tmp/cache").resolve()
    if not destination.is_relative_to(cache) or destination.suffix.lower() != ".glb":
        raise RuntimeError("Huangpu lighting output must be a .glb inside .tmp/cache")
    if destination.exists():
        raise RuntimeError(f"Refusing to replace existing output {destination}")
    destination.parent.mkdir(parents=True, exist_ok=True)
    staging = destination.with_name(f".{destination.stem}-{os.getpid()}.glb")
    bpy.ops.object.select_all(action="DESELECT")
    layer.select_set(True)
    for child in layer.children:
        child.select_set(True)
        for descendant in child.children:
            descendant.select_set(True)
    bpy.context.view_layer.objects.active = layer
    result = bpy.ops.export_scene.gltf(
        filepath=str(staging),
        export_format="GLB",
        use_selection=True,
        export_extras=True,
        export_yup=True,
        export_normals=True,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_gpu_instances=False,
    )
    if "FINISHED" not in result or not staging.exists():
        raise RuntimeError("Blender glTF export did not finish")
    os.replace(staging, destination)
    return destination


def write_report(path: Path, output: Path, counts: dict[str, int], layer: bpy.types.Object) -> None:
    path = path.expanduser().resolve()
    path.parent.mkdir(parents=True, exist_ok=True)
    meshes = [obj for obj in bpy.data.objects if obj.type == "MESH"]
    triangles = sum(len(obj.data.polygons) for obj in meshes)
    data = {
        "asset": "huangpu-bridge-lighting",
        "revision": REVISION,
        "output": str(output),
        "bridges": BRIDGES,
        "piecesByBridge": counts,
        "meshObjects": len(meshes),
        "triangles": triangles,
        "visualOnly": True,
        "collision": False,
        "source": layer["spaceSource"],
        "estimated": layer["spaceEstimated"],
        "sha256": hashlib.sha256(output.read_bytes()).hexdigest(),
    }
    path.write_text(
        "# 黄浦江四桥夜景灯带独立层\n\n"
        "这是可叠加到锁定上海场景或影片快照的独立发光几何层。脚本从空白 Blender 场景构建，未打开、修改或保存正式 `shanghai.blend`，也未复制道路、桥面碰撞或中央场景。\n\n"
        f"- GLB: `{output}`\n"
        f"- SHA-256: `{data['sha256']}`\n"
        f"- 修订: `{REVISION}`\n"
        f"- 网格对象: `{len(meshes)}`\n"
        f"- 三角形: `{triangles}`\n"
        "- 坐标: 与 `space-shanghai-bridges.ts` 相同的上海世界坐标，Three.js Y-up，单位米\n"
        "- 叠加方式: 将 GLB 作为独立子层加载，保留原桥梁结构与道路，不加入碰撞\n"
        "- 配色: 南浦暖白与琥珀短段，卢浦暖白拱肋和蓝色航标，杨浦红色塔身与暖色索锚，外白渡低亮度金色桁架\n"
        "- 依据: 桥梁中心、角度、跨径、长度和桥面高沿用现有桥梁注册表。灯具位置、分段和强度属于视觉估计，交片时可在后期调整曝光或按需隐藏单座桥根节点。\n\n"
        "```json\n" + json.dumps(data, ensure_ascii=False, indent=2) + "\n```\n",
        encoding="utf-8",
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--report", type=Path, default=DEFAULT_REPORT)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    layer, counts = build_scene()
    output = export(layer, args.output)
    write_report(args.report, output, counts, layer)
    print(json.dumps({"output": str(output), "report": str(args.report.resolve()), "piecesByBridge": counts}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
