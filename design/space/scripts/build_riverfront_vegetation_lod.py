"""Build a reusable riverfront vegetation library from the canonical Shanghai scene.

The source ``shanghai.blend`` is opened read-only.  This script copies a small
set of representative authored vegetation meshes into a new local collection,
normalises each group to a local planting-bed origin, and emits three GLB LODs
per group.  It never saves the source scene.

The output is intentionally a temporary film/library artefact.  The JSON
manifest keeps the source ``spaceId`` and the source scene digest so a caller
can pin the exact snapshot when instancing the assets.
"""

from __future__ import annotations

import hashlib
import json
import os
import sys
from collections import OrderedDict
from pathlib import Path

import bpy
from mathutils import Matrix


# ``scripts`` -> ``space`` -> ``design`` -> repository root.
ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "design/space/scenes/shanghai.blend"
OUTPUT_DIR = ROOT / ".tmp/cache/riverfront-vegetation-lod"
OUTPUT_GLB = OUTPUT_DIR / "riverfront-vegetation-lod.glb"
OUTPUT_MANIFEST = OUTPUT_DIR / "riverfront-vegetation-lod.json"

# Each entry is a local, reusable planting role.  The first two entries share
# a footprint so a film can instance the crown and trunk together.  Remaining
# entries are independent understorey and river-edge layers.
ARCHETYPES: "OrderedDict[str, tuple[str, ...]]" = OrderedDict(
    [
        (
            "tree-plane",
            (
                "BFC North Plaza plane trees",
                "BFC North Plaza tree trunks",
            ),
        ),
        ("tree-camphor", ("Yaohua Road and Jiming Road garden Camphor crowns",)),
        ("understory-evergreen", ("East bank canopy / Evergreen",)),
        ("shrub-clipped", ("West Bund maritime lookout botany-shrub",)),
        ("flower-ivory", ("East bank canopy / Ivory flowers",)),
        ("flower-lavender", ("East bank canopy / Lavender spikes",)),
        ("reed-rushes", ("East bank canopy / Rushes",)),
        (
            "meadow-fresh-growth",
            ("Yaohua meadow and old landing Meadow and fresh growth",),
        ),
        (
            "bamboo",
            (
                "Dongjiadu Merchant Shipping Hall Bamboo canes",
                "Dongjiadu Merchant Shipping Hall Bamboo leaves",
            ),
        ),
    ]
)

LOD_RATIOS = (1.0, 0.42, 0.16)
LOD_DISTANCES = (0.0, 55.0, 130.0)


def source_digest(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def world_bounds(objects):
    points = []
    for obj in objects:
        points.extend(obj.matrix_world @ vertex.co for vertex in obj.data.vertices)
    if not points:
        raise RuntimeError("Vegetation group has no vertices")
    low = [min(point[i] for point in points) for i in range(3)]
    high = [max(point[i] for point in points) for i in range(3)]
    return low, high


def copy_material_images(objects):
    """Pack only images used by the copied vegetation materials in memory."""
    seen = set()
    for obj in objects:
        for material in obj.data.materials:
            if not material or not material.use_nodes:
                continue
            for node in material.node_tree.nodes:
                image = getattr(node, "image", None)
                if image is None or image.name in seen:
                    continue
                seen.add(image.name)
                if image.packed_file is None:
                    image.pack()


def duplicate_object(source, collection, name, offset):
    obj = source.copy()
    obj.data = source.data.copy()
    obj.name = name
    obj.data.name = f"{name}__mesh"
    # Apply one translation to the object matrix.  Source objects remain
    # untouched and the local planting-bed base stays at Z=0.
    obj.matrix_world = Matrix.Translation((-offset[0], -offset[1], -offset[2])) @ source.matrix_world
    obj.parent = None
    obj["riverfrontAsset"] = name.split("_LOD", 1)[0]
    collection.objects.link(obj)
    return obj


def apply_decimate(obj, ratio):
    if ratio >= 0.999:
        return
    modifier = obj.modifiers.new(name="riverfront_lod_decimate", type="DECIMATE")
    modifier.decimate_type = "COLLAPSE"
    modifier.ratio = ratio
    modifier.use_collapse_triangulate = False
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    try:
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    finally:
        obj.select_set(False)


def object_stats(objects):
    return {
        "objects": len(objects),
        "vertices": sum(len(obj.data.vertices) for obj in objects),
        "polygons": sum(len(obj.data.polygons) for obj in objects),
    }


def main():
    if Path(bpy.data.filepath).resolve() != SOURCE.resolve():
        raise RuntimeError(f"Expected canonical source {SOURCE}, got {bpy.data.filepath}")
    if not SOURCE.exists():
        raise RuntimeError(f"Missing source scene: {SOURCE}")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    # Keep a fresh temporary output without touching any source or repository
    # asset.  The GLB is the only intended deliverable from this script.
    if OUTPUT_GLB.exists():
        OUTPUT_GLB.unlink()
    if OUTPUT_MANIFEST.exists():
        OUTPUT_MANIFEST.unlink()

    # A dedicated collection lets the GLTF exporter select only this library.
    library = bpy.data.collections.new("RIVERFRONT_VEGETATION_LIBRARY")
    bpy.context.scene.collection.children.link(library)

    source_lookup = {obj.name: obj for obj in bpy.data.objects}
    copied = []
    manifest_groups = []
    for asset_name, source_names in ARCHETYPES.items():
        sources = []
        for source_name in source_names:
            source = source_lookup.get(source_name)
            if source is None or source.type != "MESH":
                raise RuntimeError(f"Missing vegetation source object: {source_name}")
            if not str(source.get("spaceId", "")).startswith("riverfront-20261226/"):
                raise RuntimeError(f"Source is outside riverfront snapshot: {source_name}")
            sources.append(source)
        low, high = world_bounds(sources)
        offset = ((low[0] + high[0]) * 0.5, (low[1] + high[1]) * 0.5, low[2])
        group = {"asset": asset_name, "sourceObjects": [], "lods": []}
        group["sourceBounds"] = {
            "size": [high[i] - low[i] for i in range(3)],
            "origin": list(offset),
        }
        group["sourceObjects"] = [
            {
                "name": source.name,
                "spaceId": source.get("spaceId"),
                "vertices": len(source.data.vertices),
                "polygons": len(source.data.polygons),
            }
            for source in sources
        ]
        for lod, ratio in enumerate(LOD_RATIOS):
            lod_objects = []
            for index, source in enumerate(sources):
                name = f"RFV_{asset_name}_LOD{lod}"
                if len(sources) > 1:
                    name += f"_{index + 1}"
                obj = duplicate_object(source, library, name, offset)
                obj["riverfrontLodLevel"] = lod
                obj["riverfrontLodDistance"] = LOD_DISTANCES[lod]
                obj["riverfrontSourceSpaceId"] = source.get("spaceId")
                obj["riverfrontSourceObject"] = source.name
                apply_decimate(obj, ratio)
                lod_objects.append(obj)
                copied.append(obj)
            copy_material_images(lod_objects)
            stats = object_stats(lod_objects)
            group["lods"].append(
                {
                    "level": lod,
                    "distanceMeters": LOD_DISTANCES[lod],
                    "ratio": ratio,
                    **stats,
                }
            )
        manifest_groups.append(group)

    # Export only the newly created collection.  The canonical scene remains
    # open in memory but is never saved by this script.
    bpy.ops.object.select_all(action="DESELECT")
    for obj in copied:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = copied[0]
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT_GLB),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_extras=True,
        export_cameras=False,
        export_lights=False,
        export_yup=True,
    )

    manifest = {
        "revision": "riverfront-vegetation-lod-20261227",
        "source": str(SOURCE),
        "sourceSha256": source_digest(SOURCE),
        "coordinateSystem": "canonical Shanghai scene, exported glTF Y-up",
        "lodDistancesMeters": list(LOD_DISTANCES),
        "groups": manifest_groups,
        "output": str(OUTPUT_GLB),
        "savedSource": False,
    }
    OUTPUT_MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print(json.dumps({"glb": str(OUTPUT_GLB), "manifest": str(OUTPUT_MANIFEST), "groups": len(manifest_groups)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
