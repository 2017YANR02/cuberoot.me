"""Reusable, low-cost curtain-wall details for the Hongkou riverfront.

This module is deliberately independent from ``shanghai.blend`` and from the
Hongkou tower authoring script.  It can be imported by a scene author after a
building shell has been created, or run in a fresh Blender file to export an
overlay GLB.  The overlay contains only shallow glass planes, mullions,
spandrels and a sparse set of interior light panes.  It never removes or
replaces a shell.

Coordinates are Blender metres with +Z up.  ``add_facade_segment`` accepts an
edge in the parent object's local XY plane.  ``build_huangpu_overlay`` reads
the checked-in Huangpu footprint JSON and writes all geometry in world
coordinates, which makes the resulting GLB suitable for a separate film
increment.  OSM-derived positions are kept in ``spaceFootprints`` metadata.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import random
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, MutableMapping, Sequence

import bpy


REVISION = "hongkou-facade-detail-20261227"

# The four sites are low and middle-height riverfront blocks visible in the
# film direction.  Their heights come from the reviewed Hongkou reference.
SITE_HEIGHTS = {
    "way/1322937148": 56.0,
    "way/656626157": 54.0,
    "way/656626158": 130.0,
    "way/307911305": 99.6,
}


@dataclass(frozen=True)
class SegmentSpec:
    """One facade edge in local XY coordinates."""

    key: str
    a: tuple[float, float]
    b: tuple[float, float]
    bottom: float
    top: float
    bays: int
    floors: int
    footprint: str = ""
    seed: int = 0
    depth: float = 0.065
    mullion: float = 0.085
    rail: float = 0.10


def _material(name: str, color: tuple[float, float, float], *, metallic=0.0,
              roughness=0.45, emission=0.0, material_id: str | None = None):
    """Create or reuse one small PBR material without touching scene assets."""

    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = (*color, 1.0)
    material.metallic = metallic
    material.roughness = roughness
    bsdf = next(node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Emission Color"].default_value = (*color, 1.0)
    bsdf.inputs["Emission Strength"].default_value = emission
    material["spaceMaterialId"] = material_id or f"{REVISION}/{name}"
    material["spaceShaderKey"] = "shanghai-illumination-uniform-v1"
    material["spaceIllumination"] = emission
    return material


def default_materials(prefix: str = "HKD") -> dict[str, bpy.types.Material]:
    """Return the shared palette used by all generated detail batches."""

    return {
        # Slightly blue smoke glass leaves the underlying shell visible in day
        # shots.  The warm pane is an intentionally small interior source and
        # is never used for every bay, avoiding an artificial regular grid.
        "glass": _material(f"{prefix} river smoke glass", (0.045, 0.072, 0.095),
                            metallic=0.18, roughness=0.28),
        "spandrel": _material(f"{prefix} charcoal spandrel", (0.017, 0.022, 0.027),
                               metallic=0.28, roughness=0.36),
        "mullion": _material(f"{prefix} pewter mullion", (0.22, 0.24, 0.24),
                              metallic=0.66, roughness=0.30),
        "warm": _material(f"{prefix} warm office pane", (0.82, 0.40, 0.14),
                           metallic=0.0, roughness=0.38, emission=0.42),
        "cool": _material(f"{prefix} cool office pane", (0.20, 0.34, 0.54),
                           metallic=0.0, roughness=0.40, emission=0.18),
        "trim": _material(f"{prefix} lowrise bronze trim", (0.26, 0.16, 0.075),
                           metallic=0.64, roughness=0.31),
    }


def _append_quad(vertices: list[tuple[float, float, float]],
                 polygons: list[tuple[int, ...]],
                 points: Sequence[tuple[float, float, float]]) -> None:
    start = len(vertices)
    vertices.extend(points)
    polygons.append(tuple(range(start, start + len(points))))


def _edge_point(a: tuple[float, float], ux: float, uy: float,
                s: float, z: float, depth: float) -> tuple[float, float, float]:
    # For CCW footprints the right normal points out of the shell.  The
    # generated planes therefore sit in front of an existing facade rather
    # than being coplanar with it.
    return (a[0] + s * ux + depth * uy, a[1] + s * uy - depth * ux, z)


def _add_strip(vertices: list[tuple[float, float, float]],
               polygons: list[tuple[int, ...]], a: tuple[float, float],
               ux: float, uy: float, left: float, right: float,
               bottom: float, top: float, depth: float) -> None:
    _append_quad(vertices, polygons, (
        _edge_point(a, ux, uy, left, bottom, depth),
        _edge_point(a, ux, uy, right, bottom, depth),
        _edge_point(a, ux, uy, right, top, depth),
        _edge_point(a, ux, uy, left, top, depth),
    ))


def _mesh_object(name: str, vertices: list[tuple[float, float, float]],
                 polygons: list[tuple[int, ...]], material: bpy.types.Material,
                 collection: bpy.types.Collection, parent=None):
    if not vertices or not polygons:
        return None
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], polygons)
    mesh.materials.append(material)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    obj["space_export"] = True
    obj["spaceVisible"] = True
    obj["spaceCastShadow"] = True
    obj["spaceReceiveShadow"] = True
    obj["spaceDetailRevision"] = REVISION
    return obj


def add_facade_segment(collection: bpy.types.Collection, spec: SegmentSpec,
                       materials: MutableMapping[str, bpy.types.Material] | None = None,
                       parent=None) -> list[bpy.types.Object]:
    """Add one batched window strip and return its role objects.

    One object is emitted per material role.  A 56 m frontage with twelve
    bays and twelve floors therefore remains a handful of draw calls instead
    of hundreds of Blender objects.
    """

    if spec.bays < 1 or spec.floors < 1 or spec.top <= spec.bottom:
        raise ValueError(f"Invalid facade dimensions for {spec.key}")
    dx, dy = spec.b[0] - spec.a[0], spec.b[1] - spec.a[1]
    length = math.hypot(dx, dy)
    if length < 1.0:
        raise ValueError(f"Facade edge is too short for {spec.key}")
    ux, uy = dx / length, dy / length
    palette = default_materials() if materials is None else materials
    glass_v: list[tuple[float, float, float]] = []
    glass_p: list[tuple[int, ...]] = []
    light_v: list[tuple[float, float, float]] = []
    light_p: list[tuple[int, ...]] = []
    frame_v: list[tuple[float, float, float]] = []
    frame_p: list[tuple[int, ...]] = []
    rng = random.Random(spec.seed or hash(spec.key) & 0xFFFFFFFF)
    bay = length / spec.bays
    floor = (spec.top - spec.bottom) / spec.floors
    front = spec.depth
    # Main glass and a sparse, deterministic occupancy pattern.  Keep one
    # dark pane between many lit groups to break the tiled look at distance.
    for floor_index in range(spec.floors):
        z0 = spec.bottom + floor_index * floor
        z1 = z0 + floor
        _add_strip(glass_v, glass_p, spec.a, ux, uy, 0.0, length,
                   z0 + 0.055, z1 - 0.055, front - 0.012)
        if floor_index in (0, spec.floors - 1):
            continue
        for bay_index in range(spec.bays):
            chance = 0.26 + 0.18 * ((bay_index + floor_index) % 3 == 0)
            if rng.random() > chance:
                continue
            left = bay_index * bay + bay * 0.19
            right = (bay_index + 1) * bay - bay * 0.17
            lower = z0 + floor * rng.uniform(0.26, 0.43)
            upper = z0 + floor * rng.uniform(0.78, 0.93)
            _add_strip(light_v, light_p, spec.a, ux, uy, left, right,
                       lower, upper, front + 0.004)
            # A few blinds are represented by one narrow dark strip.  It is
            # kept in the frame batch to avoid a new material draw call.
            if rng.random() < 0.27:
                blind_left = left + (right - left) * rng.uniform(0.26, 0.61)
                _add_strip(frame_v, frame_p, spec.a, ux, uy, blind_left,
                           blind_left + bay * 0.06, lower, upper, front + 0.011)
    # Vertical mullions and slab edges.  The slight offsets avoid z-fighting
    # while preserving a readable profile against a dark glass shell.
    for bay_index in range(spec.bays + 1):
        s = min(length, bay_index * bay)
        _add_strip(frame_v, frame_p, spec.a, ux, uy,
                   s - spec.mullion * 0.5, s + spec.mullion * 0.5,
                   spec.bottom, spec.top, front + 0.028)
    for floor_index in range(spec.floors + 1):
        z = spec.bottom + floor_index * floor
        _add_strip(frame_v, frame_p, spec.a, ux, uy, 0.0, length,
                   z - spec.rail * 0.5, z + spec.rail * 0.5, front + 0.031)
    # A shallow sill and a roof trim are useful on the low-rise podiums and
    # remain low polygon even on long edges.
    _add_strip(frame_v, frame_p, spec.a, ux, uy, 0.0, length,
               spec.bottom - 0.13, spec.bottom + 0.08, front + 0.045)
    _add_strip(frame_v, frame_p, spec.a, ux, uy, 0.0, length,
               spec.top - 0.17, spec.top + 0.07, front + 0.047)
    base = f"{REVISION}/{spec.key}"
    result = []
    for role, verts, polys, material in (
        ("glass", glass_v, glass_p, palette["glass"]),
        ("office-lights", light_v, light_p, palette["warm"]),
        ("mullions-and-rails", frame_v, frame_p, palette["mullion"]),
    ):
        obj = _mesh_object(f"HKD {spec.key} {role}", verts, polys, material, collection, parent)
        if obj is None:
            continue
        obj["spaceId"] = f"{base}/{role}"
        obj["spaceFacadeRole"] = role
        obj["spaceFootprints"] = spec.footprint
        obj["spaceFacadeBays"] = spec.bays
        obj["spaceFacadeFloors"] = spec.floors
        result.append(obj)
    return result


def add_footprint_facades(collection: bpy.types.Collection, footprint: Sequence[Sequence[float]],
                          *, key: str, top: float, bottom: float = 5.65,
                          floors: int | None = None, min_edge: float = 5.0,
                          parent=None, materials=None, footprint_id: str = "") -> list[bpy.types.Object]:
    """Add details to every usable edge of one world or local footprint."""

    points = [(float(p[0]), float(p[1])) for p in footprint]
    if len(points) > 1 and points[0] == points[-1]:
        points.pop()
    if len(points) < 3:
        raise ValueError(f"Footprint needs three points for {key}")
    area = sum(a * y - x * b for (a, b), (x, y) in zip(points, points[1:] + points[:1]))
    if area < 0:
        points = [points[0], *reversed(points[1:])]
    height = top - bottom
    floor_count = floors or max(3, round(height / 4.35))
    result = []
    palette = materials or default_materials()
    for index, (a, b) in enumerate(zip(points, points[1:] + points[:1])):
        length = math.dist(a, b)
        if length < min_edge:
            continue
        bays = max(2, min(40, round(length / 1.65)))
        result.extend(add_facade_segment(
            collection,
            SegmentSpec(f"{key}-edge-{index}", a, b, bottom, top, bays,
                        floor_count, footprint_id, seed=index * 7919 + len(key)),
            palette, parent,
        ))
    return result


def _read_huangpu(path: Path, site_ids: Iterable[str]):
    data = json.loads(path.read_text())
    wanted = set(site_ids)
    found = {}
    for poly in data.get("polygons", []):
        if poly.get("id") not in wanted:
            continue
        # Huangpu JSON uses web X,Z.  Blender's city uses X,-Z, so flip the
        # second coordinate once at this source boundary.
        found[poly["id"]] = [(float(x), -float(z)) for x, z in poly["points"][:-1]]
    missing = wanted.difference(found)
    if missing:
        raise RuntimeError("Missing Huangpu footprints: " + ", ".join(sorted(missing)))
    return found


def build_huangpu_overlay(scene: bpy.types.Scene, json_path: Path,
                          site_ids: Iterable[str] = SITE_HEIGHTS,
                          collection_name: str = "AUTHORING | Hongkou facade detail"):
    """Build only facade overlay objects from the checked-in footprints."""

    collection = bpy.data.collections.new(collection_name)
    scene.collection.children.link(collection)
    collection["spaceDetailRevision"] = REVISION
    collection["spaceDetailSource"] = "core/packages/client/public/assets/space/shanghai-v1/huangpu.json"
    palette = default_materials()
    all_objects = []
    for site_id, height in ((site, SITE_HEIGHTS[site]) for site in site_ids):
        all_objects.extend(add_footprint_facades(
            collection, _read_huangpu(json_path, [site_id])[site_id],
            key=site_id.replace("/", "-"), top=height, footprint_id=site_id,
            parent=None, materials=palette,
        ))
    # Merge same-role strips into three draw batches for the standalone
    # overlay.  The importable helper above keeps per-segment objects when a
    # scene author needs separate IDs, while this film increment stays cheap.
    for role in ("glass", "office-lights", "mullions-and-rails"):
        members = [obj for obj in all_objects if obj.get("spaceFacadeRole") == role]
        if len(members) < 2:
            continue
        footprint_ids = ",".join(sorted({obj.get("spaceFootprints", "") for obj in members}))
        active = members[0]
        bpy.ops.object.select_all(action="DESELECT")
        for obj in members:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = active
        bpy.ops.object.join()
        merged = bpy.context.view_layer.objects.active
        merged.name = f"HKD Hongkou riverfront {role}"
        merged["spaceId"] = f"{REVISION}/batch/{role}"
        merged["spaceFootprints"] = footprint_ids
        merged["spaceName"] = f"Hongkou riverfront facade detail {role}"
        merged["spaceFacadeBays"] = "per-edge"
        merged["spaceFacadeFloors"] = "per-site"
        all_objects = [obj for obj in all_objects if obj not in members[1:]]
    return collection, all_objects


def export_huangpu_overlay(destination: Path, json_path: Path) -> Path:
    """Create a fresh scene and export the independent overlay as GLB."""

    if destination.suffix.lower() != ".glb" or destination.exists():
        raise ValueError("Destination must be an unused .glb path")
    scene = bpy.context.scene
    collection, objects = build_huangpu_overlay(scene, json_path)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    # Blender appends an extension when the export path has none.  Give the
    # staging path its own .glb suffix so the final atomic rename is exact.
    staging = destination.with_name("." + destination.stem + f"-{os.getpid()}.glb")
    result = bpy.ops.export_scene.gltf(
        filepath=str(staging), export_format="GLB", use_selection=True,
        export_extras=True, export_yup=True, export_normals=True,
        export_animations=False, export_cameras=False, export_lights=False,
        export_draco_mesh_compression_enable=False, export_gpu_instances=False,
    )
    if "FINISHED" not in result:
        raise RuntimeError("glTF export cancelled")
    os.replace(staging, destination)
    return destination


def _cli() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", type=Path, required=True, help="Huangpu footprint JSON")
    parser.add_argument("--output", type=Path, required=True, help="Unused GLB destination")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    export_huangpu_overlay(args.output.expanduser().absolute(), args.json.expanduser().absolute())
    print(f"HKD_GLB {args.output}", flush=True)


if __name__ == "__main__":
    _cli()

