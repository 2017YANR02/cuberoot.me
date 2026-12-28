"""Build a standalone procedural exterior increment for the Qiantan Artyzen hotel pair.

This script deliberately creates a new Blender scene and never opens or writes the
canonical Shanghai .blend.  The geometry follows the existing bankF04 procedural
module and way/1332566567 footprint.  It uses only procedural PBR materials, so the
result can be loaded as an optional GLB increment without third-party assets.
"""
from __future__ import annotations

import hashlib
import json
import math
import os
from pathlib import Path
from typing import Iterable, Sequence

import bpy

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / ".tmp/cache/qiantan-artyzen-exterior.glb"
META = ROOT / ".tmp/cache/qiantan-artyzen-exterior.json"

# bankF04's existing block anchor and facade frame.  Coordinates are Three.js
# world coordinates.  Blender stores the same point as (x, -z, y) and the glTF
# exporter converts it back to Y-up.
ANCHOR_X, ANCHOR_Z = -2214.0, 11489.0
FRAME_U0, FRAME_V0 = 24.0, 33.1
HEADING = math.atan2(15.6, -90.8)
CU, SU = math.cos(HEADING), math.sin(HEADING)

# Existing bankF04 dimensions in local metres.
WEST, EAST = -93.8553390116, -0.5
WING, ELBOW, END = -97.8181061656, 73.6970809409, 91.5703424502
DECK = 11.85
NORTH_TOP, NORTH_CAP = 49.05, 52.33
SOUTH_TOP, SOUTH_CAP = 64.55, 68.27
GROUND = 0.21

COLLECTION_NAME = "QIATAN ARTYZEN | standalone exterior increment"
TARGET_COLLECTION = None


def world_web(u: float, v: float) -> tuple[float, float]:
    """Convert bankF04 local u/v to the existing web x/z world coordinates."""
    x = ANCHOR_X + FRAME_U0 + u * CU - v * SU
    z = ANCHOR_Z + FRAME_V0 + u * SU + v * CU
    return x, z


def blender_point(u: float, y: float, v: float) -> tuple[float, float, float]:
    x, z = world_web(u, v)
    return x, -z, y


def make_material(name: str, color: tuple[float, float, float], metallic: float,
                  roughness: float, *, emission: tuple[float, float, float] | None = None,
                  strength: float = 0.0, shader_key: str | None = None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*color, 1.0)
    mat["spaceShaderKey"] = shader_key or name
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        raise RuntimeError("Principled BSDF missing")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = strength
        elif "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def mesh_object(name: str, verts: Sequence[tuple[float, float, float]],
                faces: Sequence[tuple[int, ...]], material, *, parent=None,
                space_id: str | None = None, kind: str = "mesh"):
    mesh = bpy.data.meshes.new(name + " mesh")
    mesh.from_pydata(list(verts), [], [tuple(f) for f in faces])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    if TARGET_COLLECTION is None:
        raise RuntimeError("Target collection is not initialized")
    TARGET_COLLECTION.objects.link(obj)
    if material is not None:
        obj.data.materials.append(material)
    if parent is not None:
        obj.parent = parent
    obj["space_export"] = True
    obj["space_kind"] = kind
    if space_id:
        obj["spaceId"] = space_id
    return obj


def add_box(name: str, u: float, y: float, v: float, du: float, dy: float, dv: float,
            material, *, parent=None, bevel: float = 0.0, kind: str = "mesh"):
    """Add a local-u/local-v box, then convert its vertices to Blender Z-up."""
    hu, hy, hv = du / 2.0, dy / 2.0, dv / 2.0
    points = [
        blender_point(u - hu, y - hy, v - hv), blender_point(u + hu, y - hy, v - hv),
        blender_point(u + hu, y + hy, v - hv), blender_point(u - hu, y + hy, v - hv),
        blender_point(u - hu, y - hy, v + hv), blender_point(u + hu, y - hy, v + hv),
        blender_point(u + hu, y + hy, v + hv), blender_point(u - hu, y + hy, v + hv),
    ]
    faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1),
             (1, 5, 6, 2), (2, 6, 7, 3), (4, 0, 3, 7)]
    obj = mesh_object(name, points, faces, material, parent=parent, kind=kind)
    if bevel > 0:
        modifier = obj.modifiers.new("small edge softening", "BEVEL")
        modifier.width = bevel
        modifier.segments = 2
        modifier.limit_method = "ANGLE"
    return obj


def add_prism(name: str, plan: Sequence[tuple[float, float]], lo: float, hi: float,
              material, *, parent=None, kind: str = "podium"):
    """Extrude a local-u/local-v plan to a web-Y height interval."""
    n = len(plan)
    bottom = [blender_point(u, lo, v) for u, v in plan]
    top = [blender_point(u, hi, v) for u, v in plan]
    verts = bottom + top
    faces: list[tuple[int, ...]] = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return mesh_object(name, verts, faces, material, parent=parent, kind=kind)


def add_vertical_cylinder(name: str, u: float, y: float, v: float, radius: float,
                          height: float, material, *, parent=None, vertices: int = 16):
    x, z = world_web(u, v)
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=height,
                                        location=(x, -z, y + height / 2))
    obj = bpy.context.object
    obj.name = name
    if TARGET_COLLECTION is not None:
        for col in list(obj.users_collection):
            col.objects.unlink(obj)
        TARGET_COLLECTION.objects.link(obj)
    obj.data.materials.append(material)
    if parent is not None:
        obj.parent = parent
    obj["space_export"] = True
    obj["space_kind"] = "railing"
    return obj


def add_facade_grid(prefix: str, u0: float, u1: float, v0: float, v1: float,
                    top: float, cap: float, materials: dict, *, parent=None,
                    bays_u: int = 24, bays_v: int = 12, lit_seed: int = 0,
                    accent_side: str = "east"):
    """Create a deep curtain-wall shell with varied mullions and window lights."""
    glass, dark, rib, trim, warm, violet = (materials[k] for k in
                                             ("glass", "dark", "rib", "trim", "warm", "violet"))
    # Interior shadow volume gives the facade depth when viewed obliquely.
    add_box(prefix + " interior", (u0 + u1) / 2, (DECK + cap) / 2,
            (v0 + v1) / 2, u1 - u0, cap - DECK, v1 - v0, dark,
            parent=parent, kind="hotel-interior-shadow")

    # Four facade planes.  Each face has independently addressed panes,
    # occasional warm windows, and offset vertical fins.
    def face_u(v: float, side: int, label: str):
        step = (u1 - u0) / bays_u
        for i in range(bays_u):
            a = u0 + i * step + .13
            b = u0 + (i + 1) * step - .13
            pane = add_box(f"{prefix} {label} pane {i:02d}", (a + b) / 2,
                           (DECK + top) / 2, v + side * .03, b - a,
                           top - DECK - .12, .075, glass, parent=parent,
                           kind="curtain-wall-pane")
            if (i * 17 + lit_seed) % 9 in (0, 3, 7):
                add_box(f"{prefix} {label} warm bay {i:02d}", (a + b) / 2,
                        DECK + 1.3 + ((i * 5 + lit_seed) % max(1, int((top-DECK-2)/3.1))) * 3.1,
                        v + side * .082, b - a - .12, 1.05, .035, warm,
                        parent=parent, kind="night-window")
        for i in range(bays_u + 1):
            u = u0 + i * step
            add_box(f"{prefix} {label} fin {i:02d}", u, (DECK + top) / 2,
                    v + side * .17, .13, top - DECK + .16, .33, rib,
                    parent=parent, bevel=.018, kind="facade-fin")
        for k in range(1, max(1, int((top - DECK) / 3.1)) + 1):
            y = DECK + k * 3.1
            add_box(f"{prefix} {label} transom {k:02d}", (u0 + u1) / 2,
                    y, v + side * .19, u1 - u0 + .16, .075, .27, trim,
                    parent=parent, kind="facade-transom")

    def face_v(u: float, side: int, label: str):
        step = (v1 - v0) / bays_v
        for i in range(bays_v):
            a = v0 + i * step + .13
            b = v0 + (i + 1) * step - .13
            add_box(f"{prefix} {label} pane {i:02d}", u + side * .03,
                    (DECK + top) / 2, (a + b) / 2, .075,
                    top - DECK - .12, b - a, glass, parent=parent,
                    kind="curtain-wall-pane")
            if (i * 13 + lit_seed + 2) % 8 in (0, 2):
                add_box(f"{prefix} {label} warm bay {i:02d}", u + side * .082,
                        DECK + 2.0 + ((i * 3 + lit_seed) % max(1, int((top-DECK-2)/3.1))) * 3.1,
                        (a + b) / 2, .035, 1.02, b - a - .12, warm,
                        parent=parent, kind="night-window")
        for i in range(bays_v + 1):
            v = v0 + i * step
            add_box(f"{prefix} {label} fin {i:02d}", u + side * .17,
                    (DECK + top) / 2, v, .33, top - DECK + .16, .13, rib,
                    parent=parent, bevel=.018, kind="facade-fin")
        for k in range(1, max(1, int((top - DECK) / 3.1)) + 1):
            y = DECK + k * 3.1
            add_box(f"{prefix} {label} transom {k:02d}", u + side * .19,
                    y, (v0 + v1) / 2, .27, .075, v1 - v0 + .16, trim,
                    parent=parent, kind="facade-transom")

    face_u(v0, -1, "front")
    face_u(v1, 1, "river")
    face_v(u0, -1, "west")
    face_v(u1, 1, "east")

    # Non-periodic vertical accent channels prevent the regular grid from
    # reading as a tiled texture at night. They stop at different floors.
    for idx, fraction in enumerate((.11, .27, .53, .74, .91)):
        u = u0 + (u1 - u0) * fraction
        start = DECK + 1.1 + ((idx + lit_seed) % 4) * .8
        height = 8.7 + ((idx * 7 + lit_seed) % 6) * 2.6
        for side, v in (("front", v0 - .225), ("river", v1 + .225)):
            add_box(f"{prefix} violet channel {side} {idx}", u, start + height / 2,
                    v, .095, height, .055, violet, parent=parent,
                    kind="night-accent")

    # Open maintenance screen above the parapet, with sparse amber battens.
    screen_h = cap - top
    for i in range(0, bays_u + 1, 2):
        u = u0 + (u1 - u0) * i / bays_u
        add_box(f"{prefix} crown screen {i:02d}", u, top + screen_h / 2,
                v1 + .16, .09, screen_h, .16, rib, parent=parent,
                kind="roof-screen")
        if i % 4 == 0:
            add_box(f"{prefix} crown amber {i:02d}", u, top + screen_h / 2,
                    v1 + .25, .025, screen_h - .28, .025, warm,
                    parent=parent, kind="roof-light")
    add_box(prefix + " crown cap", (u0 + u1) / 2, cap, (v0 + v1) / 2,
            u1 - u0 + .48, .22, v1 - v0 + .48, trim, parent=parent,
            bevel=.03, kind="roof-cap")


def add_entry(prefix: str, u: float, v: float, width: float, depth: float,
              materials: dict, parent=None):
    """Add a recessed portal, canopy, mullions and a warm threshold."""
    metal, glass, warm, stone, dark = (materials[k] for k in
                                       ("silver", "lobby", "warm", "stone", "dark"))
    add_box(prefix + " portal wall", u, 3.05, v, width, 5.9, .15, glass,
            parent=parent, kind="entry-glazing")
    add_box(prefix + " portal recess", u, 2.96, v - .12, width - .8, 5.45,
            .045, dark, parent=parent, kind="entry-recess")
    for i in range(7):
        x = u - (width - 1.4) / 2 + (width - 1.4) * i / 6
        add_box(prefix + f" jamb {i}", x, 3.0, v - .23, .09, 5.8, .28, metal,
                parent=parent, kind="entry-mullion")
    add_box(prefix + " canopy", u, 6.15, v - depth / 2, width + 2.3, .28,
            depth, metal, parent=parent, bevel=.08, kind="entry-canopy")
    add_box(prefix + " canopy underside", u, 6.0, v - depth / 2 - .04, width + 1.9,
            .07, depth - .5, warm, parent=parent, kind="entry-light")
    for side in (-1, 1):
        add_box(prefix + f" canopy support {side}", u + side * (width / 2 + .55),
                3.0, v - depth + .24, .24, 5.9, .24, stone, parent=parent,
                bevel=.03, kind="entry-support")
    add_box(prefix + " threshold", u, .245, v - depth / 2, width + 2.5, .16,
            depth + 1.2, stone, parent=parent, kind="entry-threshold")
    for i in range(5):
        x = u - width / 2 + (i + .5) * width / 5
        add_box(prefix + f" threshold light {i}", x, .34, v - depth / 2 - .06,
                .18, .03, .18, warm, parent=parent, kind="entry-light")


def add_terrace(materials: dict, parent=None):
    """Build a stepped south/river terrace with parapet, planters and lights."""
    deck, rail, stone, shrub, warm = (materials[k] for k in
                                      ("terrace", "silver", "stone", "shrub", "warm"))
    u0, u1 = WEST + 1.0, EAST - 3.6
    v0, v1 = END + .45, END + 7.1
    add_box("Riverside terrace lower deck", (u0 + u1) / 2, DECK + .12,
            (v0 + v1) / 2, u1 - u0, .24, v1 - v0, deck, parent=parent,
            kind="riverfront-terrace")
    add_box("Riverside terrace upper deck", (u0 + u1) / 2, DECK + 1.1,
            v1 - .62, u1 - 2.4, .20, 1.05, stone, parent=parent,
            kind="riverfront-terrace")
    # Guardrail and intermittent lit posts.
    add_box("Riverside terrace rail", (u0 + u1) / 2, DECK + 1.35, v1,
            u1 - u0, .11, .12, rail, parent=parent, kind="terrace-rail")
    for i in range(0, 20):
        u = u0 + (u1 - u0) * i / 19
        add_box(f"Riverside terrace rail post {i:02d}", u, DECK + .75, v1,
                .08, 1.15, .08, rail, parent=parent, kind="terrace-rail")
        if i % 4 == 1:
            add_vertical_cylinder(f"Riverside terrace planter {i:02d}", u,
                                  DECK + .24, v1 - .92, .44, .66, shrub,
                                  parent=parent, vertices=12)
            add_box(f"Riverside terrace planter light {i:02d}", u, DECK + .78,
                    v1 - .92, .06, .08, .06, warm, parent=parent,
                    kind="terrace-light")
    # Low planting beds break up the broad deck from the river-facing camera.
    for i in range(5):
        u = u0 + 7.1 + i * 15.4
        add_box(f"Riverside terrace bed {i}", u, DECK + .48, v0 + 1.05,
                5.3, .34, 1.55, shrub, parent=parent, kind="terrace-planting")
        add_box(f"Riverside terrace bed edge {i}", u, DECK + .70, v0 + 1.05,
                5.5, .04, 1.72, stone, parent=parent, kind="terrace-edge")


def add_podium(materials: dict, parent=None):
    dark, lobby, silver, stone, trim, warm = (materials[k] for k in
                                               ("dark", "lobby", "silver", "stone", "trim", "warm"))
    plan = [(WEST - 1.0, 0.0), (EAST, 0.0), (EAST, END),
            (WING, END), (WING, ELBOW), (WEST - 1.0, ELBOW)]
    add_prism("Shared L-shaped hotel podium", plan, GROUND, DECK, dark,
              parent=parent, kind="shared-podium")
    # Transparent lower curtain wall on the road and river edges.
    for edge, (a, b) in enumerate(zip(plan, plan[1:] + plan[:1])):
        u0, v0 = a; u1, v1 = b
        du, dv = u1-u0, v1-v0
        length = math.hypot(du, dv)
        if length < 1:
            continue
        u, v = (u0 + u1) / 2, (v0 + v1) / 2
        if abs(du) >= abs(dv):
            bays = max(5, int(length / 2.1))
            for i in range(bays):
                cu = u0 + (i + .5) * du / bays
                add_box(f"Podium edge {edge} lobby pane {i:02d}", cu, 6.0, v,
                        abs(du) / bays - .16, 10.8, .075, lobby,
                        parent=parent, kind="podium-glazing")
                add_box(f"Podium edge {edge} mullion {i:02d}", u0 + i * du / bays,
                        6.0, v + (.17 if dv == 0 else 0), .12, 10.95,
                        .28, silver, parent=parent, kind="podium-mullion")
        else:
            bays = max(4, int(length / 2.1))
            for i in range(bays):
                cv = v0 + (i + .5) * dv / bays
                add_box(f"Podium edge {edge} lobby pane {i:02d}", u, 6.0, cv,
                        .075, 10.8, abs(dv) / bays - .16, lobby,
                        parent=parent, kind="podium-glazing")
                add_box(f"Podium edge {edge} mullion {i:02d}", u + .17, 6.0,
                        v0 + i * dv / bays, .28, 10.95, .12,
                        silver, parent=parent, kind="podium-mullion")
        # continuous sill and roof fascia
        if abs(du) >= abs(dv):
            add_box(f"Podium edge {edge} sill", u, .36, v, length, .34, .43,
                    stone, parent=parent, kind="podium-sill")
            add_box(f"Podium edge {edge} roof fascia", u, DECK-.22, v, length+.25,
                    .42, .53, trim, parent=parent, kind="podium-roof")
        else:
            add_box(f"Podium edge {edge} sill", u, .36, v, .43, .34, length,
                    stone, parent=parent, kind="podium-sill")
            add_box(f"Podium edge {edge} roof fascia", u, DECK-.22, v, .53,
                    .42, length+.25, trim, parent=parent, kind="podium-roof")
    # Roof lantern and bridge-like terrace above the central seam.
    add_box("Podium central bronze lantern", (WEST+EAST)/2, DECK + .38,
            45.2, 19.0, .24, 8.8, trim, parent=parent, kind="podium-lantern")
    for i in range(7):
        u = WEST + 16.2 + i * 11.2
        add_box(f"Podium lantern rib {i}", u, DECK + 1.12, 45.2, .17, 1.58,
                8.98, silver, parent=parent, kind="podium-lantern")
        if i % 2 == 0:
            add_box(f"Podium lantern light {i}", u, DECK + .42, 45.2, 5.2,
                    .05, .08, warm, parent=parent, kind="podium-light")


def build():
    # New standalone scene.  Never load the canonical master.
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global TARGET_COLLECTION
    collection = bpy.data.collections.new(COLLECTION_NAME)
    bpy.context.scene.collection.children.link(collection)
    TARGET_COLLECTION = collection
    root = bpy.data.objects.new("Qiantan Artyzen exterior increment", None)
    collection.objects.link(root)
    root["space_export"] = True
    root["spaceId"] = "increment/qiantan-artyzen-exterior"
    root["spacePudongSite"] = "bankF04"
    root["spaceSource"] = "bankF04 procedural module, way/1332566567"
    root["spaceContract"] = "standalone-additive"
    root["spaceEstimated"] = True

    materials = {
        "glass": make_material("Artyzen curtain glass", (0.095, 0.16, 0.24), .30, .19,
                                shader_key="pudong-glass-structural-v1"),
        "lobby": make_material("Artyzen podium glass", (0.13, 0.20, 0.24), .22, .22,
                                shader_key="pudong-glass-structural-v1"),
        "dark": make_material("Artyzen recessed shadow", (0.024, 0.034, 0.047), .10, .38,
                               shader_key="pudong-shadow-v1"),
        "rib": make_material("Artyzen pewter fins", (0.27, 0.33, 0.38), .72, .28,
                              shader_key="pudong-metal-fins-v1"),
        "trim": make_material("Artyzen satin trim", (0.62, 0.60, 0.56), .80, .27,
                               shader_key="pudong-metal-trim-v1"),
        "silver": make_material("Artyzen champagne aluminium", (0.65, 0.62, 0.56), .73, .31,
                                 shader_key="pudong-metal-trim-v1"),
        "stone": make_material("Artyzen warm stone", (0.46, 0.42, 0.36), .12, .55,
                                shader_key="pudong-stone-v1"),
        "warm": make_material("Artyzen warm interior lights", (1.0, 0.52, 0.20), .02, .28,
                               emission=(1.0, 0.25, 0.05), strength=3.2,
                               shader_key="pudong-outline-light-v1"),
        "violet": make_material("Artyzen violet facade channels", (0.73, 0.05, 0.75), .04, .34,
                                 emission=(0.83, 0.03, 0.89), strength=4.0,
                                 shader_key="pudong-outline-light-v1"),
        "terrace": make_material("Artyzen terrace paving", (0.31, 0.32, 0.31), .22, .63,
                                  shader_key="pudong-terrace-v1"),
        "shrub": make_material("Artyzen terrace planting", (0.10, 0.22, 0.12), .02, .86,
                                shader_key="pudong-planting-v1"),
    }

    add_podium(materials, parent=root)
    add_facade_grid("The Shang north tower", WEST, EAST, .54, 40.7,
                    NORTH_TOP, NORTH_CAP, materials, parent=root,
                    bays_u=26, bays_v=12, lit_seed=11)
    add_facade_grid("Artyzen Habitat south tower", WEST, EAST, 55.72, END,
                    SOUTH_TOP, SOUTH_CAP, materials, parent=root,
                    bays_u=26, bays_v=10, lit_seed=23)
    # Lower south wing of Habitat, matching the L return on Chuntiao Road.
    add_facade_grid("Artyzen Habitat low wing", WING, WEST, ELBOW, END,
                    SOUTH_TOP + 1.0, SOUTH_TOP + 1.0, materials, parent=root,
                    bays_u=3, bays_v=5, lit_seed=31)
    add_entry("Chuntiao Road hotel arrival", WEST - 1.6, 25.5, 14.6, 5.6,
              materials, parent=root)
    add_entry("South hotel arrival", -29.0, 55.2, 12.8, 4.8, materials, parent=root)
    add_terrace(materials, parent=root)

    # Add a small riverside stair and edge lights so the lower terrace reads
    # as a connected public deck instead of a floating slab.
    for i in range(8):
        add_box(f"Riverside terrace stair {i}", -14.0 + i * 1.52,
                DECK + .12 + i * .11, END + 7.55 + i * .18,
                1.32, .18, .92, materials["stone"], parent=root,
                kind="riverfront-stair")
    for i in range(12):
        add_box(f"Riverside edge light {i:02d}", WEST + 6 + i * 7.2,
                DECK + .46, END + 7.28, .08, .18, .08, materials["warm"],
                parent=root, kind="riverfront-light")

    # A neutral review light is not exported. It keeps the standalone file
    # useful in Blender while the web runtime supplies its own lighting.
    world = bpy.data.worlds.new("Qiantan review world")
    world.color = (0.012, 0.016, 0.024)
    bpy.context.scene.world = world
    bpy.context.scene["space_asset"] = "qiantan-artyzen-exterior"
    bpy.context.scene["space_schema"] = "standalone-increment-v1"
    bpy.context.scene["space_source_way"] = 1332566567
    bpy.context.scene["space_world_anchor"] = [ANCHOR_X, -0.65, ANCHOR_Z]
    bpy.context.scene["space_y_up"] = True

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in collection.objects:
        obj.hide_set(False)
        obj.select_set(True)
    # Export only the collection and its descendants.
    bpy.context.view_layer.objects.active = root
    result = bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                                       use_selection=True, export_extras=True,
                                       export_attributes=True, export_yup=True,
                                       export_animations=False, export_cameras=False,
                                       export_lights=False, export_gpu_instances=True,
                                       export_image_format="AUTO")
    if "FINISHED" not in result or not OUTPUT.exists() or OUTPUT.stat().st_size < 1000:
        raise RuntimeError(f"GLB export failed: {result}")
    digest = hashlib.sha256(OUTPUT.read_bytes()).hexdigest()
    objects = [o for o in collection.objects if o.type == "MESH"]
    summary = {
        "asset": "qiantan-artyzen-exterior",
        "site": "bankF04",
        "sourceWay": "way/1332566567",
        "sourceModule": "core/packages/client/app/[lang]/space/space-shanghai-bank-f04.ts",
        "output": str(OUTPUT.relative_to(ROOT)),
        "sha256": digest,
        "bytes": OUTPUT.stat().st_size,
        "blender": bpy.app.version_string,
        "objects": len(objects),
        "features": ["shared podium", "two hotel towers", "road arrival portal", "south arrival portal",
                     "riverside terrace", "terrace stair and rail", "curtain wall fins",
                     "varied warm windows", "violet night channels"],
        "estimated": ["bay spacing", "room-light states", "terrace planting", "entry canopy dimensions"],
        "coordinates": {"frame": "bankF04 local u/v transformed to existing web x/z",
                        "anchor": [ANCHOR_X, -0.65, ANCHOR_Z],
                        "headingDegrees": math.degrees(HEADING)},
        "centralSceneModified": False,
        "thirdPartyAssets": False,
    }
    META.write_text(json.dumps(summary, indent=2, ensure_ascii=False) + "\n")
    print("QIATAN_ARTYZEN_INCREMENT " + json.dumps(summary, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    build()
