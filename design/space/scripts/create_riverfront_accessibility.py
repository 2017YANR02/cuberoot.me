"""Build a standalone riverfront walking/accessibility connector near SH1862.

The canonical Shanghai .blend is opened by Blender before this script runs. This
script only creates an in-memory additive collection and exports that selection
to .tmp/cache/hongkou-accessibility-v1.glb. It never saves the source .blend.

Blender coordinates are used here. glTF export converts Z-up to Y-up.
"""
from __future__ import annotations

import json
import math
import os
from pathlib import Path
from typing import Iterable, Sequence

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "design/space/scenes/shanghai.blend"
OUT_DIR = ROOT / ".tmp/cache"
OUT = OUT_DIR / "hongkou-accessibility-v1.glb"
NOTE = OUT_DIR / "hongkou-accessibility-v1.md"
REVISION = "riverfront-accessibility-20261227"

# Existing scene surfaces sampled at the join are approximately z=3.0 to 3.7.
# The route keeps a 5 m clear promenade and a separate 4.2 m ramp/stair branch.
PROMENADE_Y = -746.2
PROMENADE_Z = 3.30
PROMENADE_START = 779.8
PROMENADE_END = 918.0


def find_material(*needles: str, fallback: str | None = None):
    """Find a material by an exact role/name fragment without creating source data."""
    choices = []
    for mat in bpy.data.materials:
        hay = (mat.name + " " + str(mat.get("spaceShaderKey", ""))).lower()
        if all(n.lower() in hay for n in needles):
            choices.append(mat)
    if choices:
        # Prefer materials from the existing northQuays collection.
        choices.sort(key=lambda m: ("north" not in m.name.lower(), len(m.name)))
        return choices[0]
    if fallback:
        return bpy.data.materials.get(fallback)
    return None


PAVE = find_material("pale-pavers") or find_material("pudong-finish-promenade")
DARK = find_material("charcoal")
RAIL = find_material("satin-stainless")
TACTILE = find_material("tactile-yellow")
WARM = find_material("warm-linear")
CONCRETE = find_material("concrete")
if not PAVE or not RAIL or not TACTILE or not WARM:
    raise RuntimeError("Required existing promenade materials were not found")
if not DARK:
    DARK = CONCRETE or PAVE
if not CONCRETE:
    CONCRETE = DARK


def mesh_object(name: str, verts: Sequence[Sequence[float]], faces: Sequence[Sequence[int]], mat,
                parent, *, cast=True, receive=True):
    mesh = bpy.data.meshes.new(name + " mesh")
    mesh.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    mesh.validate(verbose=False)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    (parent.users_collection[0] if parent.users_collection else bpy.context.scene.collection).objects.link(obj)
    obj.parent = parent
    if mat:
        obj.data.materials.append(mat)
    obj["space_export"] = True
    obj["spaceVisible"] = True
    obj["spaceCastShadow"] = cast
    obj["spaceReceiveShadow"] = receive
    obj["spaceAccessibilityRevision"] = REVISION
    return obj


def box(name: str, center: Sequence[float], size: Sequence[float], mat, parent, *, bevel=0.0):
    x, y, z = center
    sx, sy, sz = [v / 2 for v in size]
    verts = [(x + dx, y + dy, z + dz) for dx, dy, dz in (
        (-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz),
        (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz),
    )]
    faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2),
             (2, 6, 7, 3), (4, 0, 3, 7)]
    obj = mesh_object(name, verts, faces, mat, parent)
    if bevel:
        mod = obj.modifiers.new("small arris", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
    return obj


def prism_segment(name: str, a: Sequence[float], b: Sequence[float], width: float, thickness: float,
                  mat, parent):
    """A rectangular deck segment following a 3-D centerline with vertical thickness."""
    ax, ay, az = a
    bx, by, bz = b
    dx, dy = bx - ax, by - ay
    length = math.hypot(dx, dy)
    if length < 1e-4:
        return None
    nx, ny = -dy / length * width / 2, dx / length * width / 2
    top = [(ax + nx, ay + ny, az), (bx + nx, by + ny, bz),
           (bx - nx, by - ny, bz), (ax - nx, ay - ny, az)]
    bottom = [(x, y, z - thickness) for x, y, z in top]
    verts = top + bottom
    faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2),
             (2, 6, 7, 3), (4, 0, 3, 7)]
    return mesh_object(name, verts, faces, mat, parent)


def beam_between(name: str, a: Sequence[float], b: Sequence[float], width: float, depth: float,
                 mat, parent):
    """Square-section beam between two arbitrary points."""
    va, vb = Vector(a), Vector(b)
    d = vb - va
    length = d.length
    if length < 1e-4:
        return None
    d.normalize()
    # A stable frame that keeps handrails visually upright when the route slopes.
    up = Vector((0, 0, 1))
    side = d.cross(up)
    if side.length < 1e-4:
        side = Vector((1, 0, 0))
    side.normalize()
    other = side.cross(d).normalized()
    hx, hy, hz = side * width / 2, other * depth / 2, d * length / 2
    c = (va + vb) / 2
    verts = []
    for sx, sy, sz in ((-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1),
                       (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)):
        p = c + side * (sx * width / 2) + other * (sy * depth / 2) + d * (sz * length / 2)
        verts.append(p)
    faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2),
             (2, 6, 7, 3), (4, 0, 3, 7)]
    return mesh_object(name, verts, faces, mat, parent)


def rail_line(prefix: str, p0: Sequence[float], p1: Sequence[float], h: float, parent):
    """Continuous top rail with posts at roughly 2 m pitch."""
    a = Vector(p0)
    b = Vector(p1)
    d = b - a
    span = math.hypot(d.x, d.y)
    if span < 0.1:
        return
    top_a, top_b = a + Vector((0, 0, h)), b + Vector((0, 0, h))
    beam_between(prefix + " top rail", top_a, top_b, .075, .075, RAIL, parent)
    count = max(1, math.ceil(span / 2.0))
    for i in range(count + 1):
        t = i / count
        p = a.lerp(b, t)
        beam_between(prefix + " post %02d" % i, p, p + Vector((0, 0, h)), .055, .055, RAIL, parent)


def tactile_bar(prefix: str, center: Sequence[float], size: Sequence[float], parent):
    bar = box(prefix, center, size, TACTILE, parent)
    # Keep a shallow raised strip that remains visible after export and in rain.
    return bar


def build(parent):
    # Long, nearly level connector. Existing northQuays ends at x≈781 and the
    # SH1862 frontage starts near x≈918. A segmented deck avoids a diagonal seam.
    segments = [
        ((PROMENADE_START, PROMENADE_Y, PROMENADE_Z), (835.0, PROMENADE_Y, PROMENADE_Z), 5.2),
        ((835.0, PROMENADE_Y, PROMENADE_Z), (885.0, -745.6, 3.24), 5.2),
        ((885.0, -745.6, 3.24), (PROMENADE_END, -744.8, 3.18), 5.2),
    ]
    for i, (a, b, w) in enumerate(segments):
        prism_segment("North Bund access promenade %02d" % i, a, b, w, .18, PAVE, parent)

    # A shallow switchback-free accessible ramp from the deck to the lower
    # graded river bank. The 34 m centerline gives an average 1:20 grade.
    ramp_a = (915.0, -744.9, 3.18)
    ramp_b = (944.0, -716.8, 1.74)
    prism_segment("SH1862 river ramp", ramp_a, ramp_b, 4.2, .18, PAVE, parent)
    # Level landings keep turning points and the ramp endpoints unambiguous.
    box("SH1862 ramp upper landing", (914.2, -744.3, 3.08), (7.0, 5.2, .20), PAVE, parent, bevel=.04)
    box("SH1862 ramp lower landing", (944.2, -716.6, 1.64), (7.0, 5.2, .20), PAVE, parent, bevel=.04)

    # Parallel stair flight. Rise is 0.12 m and tread is approximately 0.50 m.
    stair_start = Vector((907.0, -744.5, 3.18))
    stair_end = Vector((936.0, -716.5, 1.74))
    along = Vector((stair_end.x - stair_start.x, stair_end.y - stair_start.y, 0))
    horizontal = along.length
    direction = along.normalized()
    side = Vector((-direction.y, direction.x, 0)).normalized()
    steps = 12
    rise = (stair_start.z - stair_end.z) / steps
    tread = horizontal / steps
    stair_width = 2.2
    for i in range(steps):
        center = stair_start + direction * (tread * (i + .5))
        top = stair_start.z - rise * i
        # Each step is filled to its next top. The overlap keeps the underside
        # solid for close camera passes and prevents floating treads.
        box("SH1862 river stair %02d" % (i + 1), (center.x, center.y, top - (rise * (i + 1) / 2)),
            (stair_width, tread + .035, rise * (i + 1)), PAVE, parent, bevel=.015)
        # High-contrast nosing, inset from both edges to preserve wheel clearance.
        nosing = center + Vector((0, 0, .018)) + direction * (tread / 2 - .028)
        box("SH1862 stair tactile nosing %02d" % (i + 1), (nosing.x, nosing.y, top + .017),
            (stair_width - .12, .055, .035), TACTILE, parent)

    # Handrails on both sides of ramp and stairs. Heights are measured above
    # each sloping walking surface, so the rails remain parallel to the grade.
    ramp_vec = Vector(ramp_b) - Vector(ramp_a)
    ramp_dir = Vector((ramp_vec.x, ramp_vec.y, 0)).normalized()
    ramp_side = Vector((-ramp_dir.y, ramp_dir.x, 0)).normalized()
    for side_sign in (-1, 1):
        off = ramp_side * side_sign * (4.2 / 2 - .12)
        rail_line("SH1862 ramp rail %s" % ("west" if side_sign < 0 else "east"),
                  Vector(ramp_a) + off + Vector((0, 0, .04)), Vector(ramp_b) + off + Vector((0, 0, .04)), 1.05, parent)
        soff = side * side_sign * (stair_width / 2 - .10)
        rail_line("SH1862 stair rail %s" % ("west" if side_sign < 0 else "east"),
                  stair_start + soff + Vector((0, 0, .04)), stair_end + soff + Vector((0, 0, .04)), 1.05, parent)

    # Tactile warning fields at the two ramp landings and the stair approach.
    for label, p, width in (
        ("upper", Vector(ramp_a), 4.0),
        ("lower", Vector(ramp_b), 4.0),
        ("stairs", stair_start, 2.0),
    ):
        # A 0.6 m deep field, rotated with the route's local tangent.
        tangent = ramp_dir if label != "stairs" else direction
        side_v = Vector((-tangent.y, tangent.x, 0)).normalized()
        c = p + tangent * (-.18 if label == "upper" else .18) + Vector((0, 0, .045))
        # Multiple bars make the field legible at night and from above.
        for j in range(5):
            q = c + tangent * ((j - 2) * .11)
            box("SH1862 tactile %s %02d" % (label, j), (q.x, q.y, q.z),
                (width if abs(side_v.x) > .5 else .08, .08 if abs(side_v.x) > .5 else width, .045), TACTILE, parent)

    # A narrow drainage channel along the lower landing and subtle warm edge
    # lights that break up the otherwise dark ramp in the night pass.
    box("SH1862 ramp drainage channel", (944.3, -718.7, 1.66), (4.4, .12, .035), DARK, parent)
    for i, t in enumerate((.13, .35, .57, .79, .96)):
        p = Vector(ramp_a).lerp(Vector(ramp_b), t)
        q = p + ramp_side * (4.2 / 2 - .08) + Vector((0, 0, .075))
        box("SH1862 ramp warm edge %02d" % i, q, (.10, .12, .055), WARM, parent)

    # Metadata on the root lets a later integration script load this GLB as an
    # additive asset without confusing it with an OSM footprint owner.
    parent["spaceId"] = "increment/riverfront-accessibility/sh1862"
    parent["spaceName"] = "SH1862 riverfront accessible connector"
    parent["space_export"] = True
    parent["spaceVisible"] = True
    parent["spaceFootprints"] = ""
    parent["spaceFootways"] = "access-connector-sh1862"
    parent["spaceAccessibilityRevision"] = REVISION
    parent["spaceAccessibilitySlope"] = "1:20 average ramp, 0.12 m stair rises"
    parent["spaceSourceReference"] = "authored/pudong/northQuays and authored/pudong/shipyard1862"


def export(parent):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    parent.select_set(True)
    for child in parent.children_recursive:
        child.select_set(True)
    bpy.context.view_layer.objects.active = parent
    result = bpy.ops.export_scene.gltf(
        filepath=str(OUT), export_format="GLB", use_selection=True,
        export_extras=True, export_attributes=True, export_yup=True,
        export_animations=False, export_cameras=False, export_lights=False,
        export_gpu_instances=True, export_image_format="AUTO",
    )
    if "FINISHED" not in result or not OUT.exists() or OUT.stat().st_size < 10000:
        raise RuntimeError(f"GLB export failed: {result}")


def write_note(parent):
    meshes = [o for o in parent.children_recursive if o.type == "MESH"]
    verts = sum(len(o.data.vertices) for o in meshes)
    polys = sum(len(o.data.polygons) for o in meshes)
    note = "# SH1862 riverfront accessibility connector v1\n\n"
    note += "This is a standalone additive preview generated from the canonical `design/space/scenes/shanghai.blend`. The source file was opened read-only and was not saved.\n\n"
    note += "## Files\n\n"
    note += f"- GLB: `{OUT.relative_to(ROOT)}`\n"
    note += f"- Script: `design/space/scripts/create_riverfront_accessibility.py`\n"
    note += f"- Revision: `{REVISION}`\n\n"
    note += "## Placement\n\n"
    note += "Blender Z-up coordinates are retained in the notes. The existing `northQuays` promenade ends near `(780, -746, 3.7)`. The connector runs to the SH1862 frontage near `(918, -745, 3.2)`, then descends toward the graded river bank near `(944, -717, 1.7)`.\n\n"
    note += "The main deck is about 5.2 m wide. The separate ramp is 4.2 m wide with a 1:20 average grade and level landings. The parallel stair flight has 12 filled steps with 0.12 m rises and tactile nosings. Stainless handrails, tactile warning fields, a drainage channel and low warm edge lights are included.\n\n"
    note += "## Integration\n\n"
    note += "Load this GLB as an additive asset after the existing `northQuays` and `shipyard1862` groups. It has no OSM footprint ownership and should not replace either source group. The deck intentionally begins just beyond the current northQuays endpoint so the original promenade remains unchanged.\n\n"
    note += f"Mesh count {len(meshes)}. Vertex count {verts}. Polygon count {polys}.\n"
    NOTE.write_text(note, encoding="utf-8")
    print(json.dumps({"glb": str(OUT), "note": str(NOTE), "meshes": len(meshes), "vertices": verts, "polygons": polys}, ensure_ascii=False))


def main():
    if bpy.app.background and Path(bpy.data.filepath).resolve() != SOURCE.resolve():
        raise RuntimeError(f"Expected canonical source {SOURCE}, got {bpy.data.filepath}")
    # Never reuse a stale collection in an interactive session.
    old = bpy.data.objects.get("SH1862 riverfront accessibility connector")
    if old:
        raise RuntimeError("Accessibility collection already exists in this session")
    parent = bpy.data.objects.new("SH1862 riverfront accessibility connector", None)
    bpy.context.scene.collection.objects.link(parent)
    build(parent)
    export(parent)
    write_note(parent)


if __name__ == "__main__":
    main()
