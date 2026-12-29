"""Export a standalone Puxi riverfront hotel frontage module.

The formal Shanghai Blender file remains the source of truth.  This script
opens that file read-only, copies only the reviewed exterior hotel collections
into a temporary collection, and exports the copies as a world-positioned GLB.
It deliberately does not save or alter ``shanghai.blend`` and does not touch
the web scene, atlas data, or the city export.

The selected collections already contain the entrance, canopy, curtain-wall,
and sparse night-room details from the formal scene.  Copies retain the formal
world coordinates and linked materials, while each node receives a module
scoped ``spaceId`` so the increment can be loaded beside another film GLB.
Blender source coordinates are Z-up.  The exporter writes the same geometry as
the rest of Space with ``export_yup=True``.
"""

from __future__ import annotations

import argparse
import json
import os
import struct
from collections import Counter
from pathlib import Path

import bpy


REVISION = "puxi-hotels-frontage-20261227"
ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "design/space/scenes/shanghai.blend"


# These are exterior collections only.  Interior suites, guest galleries,
# restaurants and room walkthrough geometry intentionally stay out of this
# film increment.  The formal collections include their reviewed details,
# including the entrance and canopy pieces named below.
SITES: dict[str, dict[str, object]] = {
    "regent": {
        "root_id": "authored/bund/regent",
        "name": "Regent Shanghai",
        "collections": [
            "AUTHORING | Regent Shanghai",
            "AUTHORING | Regent Huangpu court",
            "AUTHORING | Regent Bund twin",
            "AUTHORING | Regent Huangpu pilaster flutes",
            "AUTHORING | Regent Huangpu roof louvres",
        ],
        "roles": "entrance glazing, river curtain wall, guest curtains, night shutters",
    },
    "broadway": {
        "root_id": "authored/bund/broadway",
        "name": "Broadway Mansions",
        "collections": [
            "AUTHORING | Broadway Mansions",
            "AUTHORING | Broadway Mansions canopy inlay",
            "AUTHORING | Broadway Mansions river corner spandrels",
            "AUTHORING | Broadway Mansions stepped friezes",
        ],
        "roles": "canopy inlay, river curtain wall, guest-room glazing",
    },
    "astor": {
        "root_id": "authored/bund/astor",
        "name": "Astor House",
        "collections": [
            "AUTHORING | Astor House",
            "AUTHORING | Astor House curved cornices",
            "AUTHORING | Astor House entrance transoms",
            "AUTHORING | Astor House Peacock Hall door fittings",
            "AUTHORING | Astor House street gables",
        ],
        "roles": "entrance canopy, entrance transoms, warm glass, warm bulbs",
    },
    "hyatt": {
        "root_id": "authored/bund/bundHyatt",
        "name": "Hyatt on the Bund",
        "collections": [
            "AUTHORING | Hyatt on the Bund",
            "AUTHORING | Hyatt arrival cascade",
            "AUTHORING | Hyatt porte cochere trim",
        ],
        "roles": "porte cochere, arrival canopy, curved curtain wall, hotel curtains",
    },
    "panorama": {
        "root_id": "authored/bund/panorama",
        "name": "Panorama Shanghai",
        "collections": ["AUTHORING | Panorama Shanghai"],
        "roles": "lobby glass, river curtain wall, lamp-lit rooms",
    },
    "crystal-orange": {
        "root_id": "authored/bund/bankC02",
        "name": "Crystal Orange Shanghai North Bund",
        "collections": ["AUTHORING | Crystal Orange Shanghai North Bund"],
        "roles": "entrance glazing, backlit lobby screens, guest-room curtain wall",
    },
    "sofitel": {
        "root_id": "authored/bund/bankK01",
        "name": "Sofitel Shanghai North Bund",
        "collections": ["AUTHORING | Sofitel Shanghai North Bund"],
        "roles": "guest-room curtain wall, guest curtains, copper fin lights",
    },
}


def _root_by_id(space_id: str):
    found = [obj for obj in bpy.context.scene.objects if obj.get("spaceId") == space_id]
    if len(found) != 1 or found[0].type != "EMPTY":
        raise RuntimeError(f"Expected one hotel root for {space_id}, got {len(found)}")
    return found[0]


def _role(name: str) -> str:
    lower = name.lower()
    if any(token in lower for token in ("canopy", "porte", "entrance", "foyer", "lobby")):
        return "entrance-canopy"
    if any(token in lower for token in ("curtain", "glass", "window", "casement", "pane", "sash")):
        return "curtain-wall"
    if any(token in lower for token in ("lamp", "light", "warm", "opal", "night", "led", "shutter", "voile")):
        return "night-room-lights"
    return "exterior-shell"


def _source_objects(collection_names: list[str]) -> list[bpy.types.Object]:
    result: list[bpy.types.Object] = []
    seen: set[int] = set()
    for collection_name in collection_names:
        collection = bpy.data.collections.get(collection_name)
        if collection is None:
            raise RuntimeError(f"Missing reviewed collection: {collection_name}")
        for obj in collection.objects:
            if obj.type != "MESH" or not obj.data or not len(obj.data.polygons):
                continue
            pointer = obj.as_pointer()
            if pointer in seen:
                continue
            seen.add(pointer)
            result.append(obj)
    if not result:
        raise RuntimeError("Selected hotel collections contain no mesh objects")
    return result


def _copy_object(source: bpy.types.Object, parent: bpy.types.Object,
                 collection: bpy.types.Collection, site: str, ordinal: int):
    world = source.matrix_world.copy()
    duplicate = source.copy()
    # Keep the formal mesh and materials linked.  This makes the independent
    # GLB inexpensive to create while ensuring the source file is untouched.
    duplicate.data = source.data
    collection.objects.link(duplicate)
    duplicate.parent = parent
    duplicate.matrix_world = world
    duplicate.name = f"Puxi hotel | {site} | {source.name}"
    original_id = source.get("spaceId", source.name)
    duplicate["spaceId"] = f"{REVISION}/{site}/{ordinal:03d}"
    duplicate["spaceSourceId"] = str(original_id)
    duplicate["spaceSourceName"] = source.name
    duplicate["spaceHotel"] = site
    duplicate["spaceFacadeRole"] = _role(source.name)
    duplicate["space_export"] = True
    duplicate["spaceVisible"] = True
    duplicate["spaceCastShadow"] = True
    duplicate["spaceReceiveShadow"] = True
    return duplicate


def build_module(scene: bpy.types.Scene):
    if Path(bpy.data.filepath).resolve() != SOURCE.resolve():
        raise RuntimeError(f"Open the formal Shanghai source, got {bpy.data.filepath}")
    if scene.get("space_asset") != "shanghai":
        raise RuntimeError("Expected the Shanghai scene asset")

    collection = bpy.data.collections.new(f"AUTHORING | {REVISION}")
    scene.collection.children.link(collection)
    collection["spaceDetailRevision"] = REVISION
    collection["spaceDetailSource"] = str(SOURCE.relative_to(ROOT))
    collection["spaceModule"] = "puxi-hotel-frontages"

    all_objects: list[bpy.types.Object] = []
    report: list[dict[str, object]] = []
    for site, spec in SITES.items():
        source_root = _root_by_id(str(spec["root_id"]))
        root = bpy.data.objects.new(f"Puxi hotel module | {site}", None)
        collection.objects.link(root)
        root["spaceId"] = f"{REVISION}/{site}"
        root["spaceSourceId"] = str(spec["root_id"])
        root["spaceName"] = str(spec["name"])
        root["spaceFootprints"] = str(source_root.get("spaceFootprints", ""))
        root["spaceHotel"] = site
        root["spaceModuleRoles"] = str(spec["roles"])
        root["spaceSourceRevision"] = str(source_root.get("spaceNorthBundRevision", ""))
        root["space_export"] = True
        root["spaceVisible"] = True

        source = _source_objects(list(spec["collections"]))
        copies = [_copy_object(obj, root, collection, site, index)
                  for index, obj in enumerate(source, 1)]
        all_objects.extend([root, *copies])
        roles = Counter(obj["spaceFacadeRole"] for obj in copies)
        triangles = sum(len(obj.data.polygons) for obj in copies)
        report.append({
            "site": site,
            "name": spec["name"],
            "sourceRoot": spec["root_id"],
            "footprints": root["spaceFootprints"],
            "collections": list(spec["collections"]),
            "objects": len(copies),
            "triangles": triangles,
            "roles": dict(sorted(roles.items())),
            "bounds": _bounds(copies),
        })
    return collection, all_objects, report


def _bounds(objects: list[bpy.types.Object]):
    points = []
    for obj in objects:
        points.extend(obj.matrix_world @ vertex.co for vertex in obj.data.vertices)
    if not points:
        return None
    return {
        "min": [round(min(point[i] for point in points), 3) for i in range(3)],
        "max": [round(max(point[i] for point in points), 3) for i in range(3)],
    }


def _read_glb(path: Path):
    with path.open("rb") as handle:
        magic, version, length = struct.unpack("<4sII", handle.read(12))
        if magic != b"glTF" or version != 2 or length != path.stat().st_size:
            raise RuntimeError("Malformed GLB header")
        chunk_length, chunk_type = struct.unpack("<II", handle.read(8))
        if chunk_type != 0x4E4F534A:
            raise RuntimeError("GLB JSON chunk is missing")
        return json.loads(handle.read(chunk_length))


def export_module(destination: Path):
    destination = destination.expanduser().resolve()
    if destination.suffix.lower() != ".glb":
        raise ValueError("Output must have a .glb suffix")
    destination.parent.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    collection, objects, report = build_module(scene)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.hide_set(False)
        obj.select_set(True)
    staging = destination.with_name(f".{destination.stem}-{os.getpid()}.glb")
    result = bpy.ops.export_scene.gltf(
        filepath=str(staging), export_format="GLB", use_selection=True,
        export_extras=True, export_attributes=True, export_yup=True,
        export_normals=True, export_texcoords=True, export_animations=False,
        export_cameras=False, export_lights=False, export_gpu_instances=False,
        export_image_format="AUTO",
    )
    if "FINISHED" not in result or not staging.exists():
        raise RuntimeError("Blender did not finish the hotel frontage export")
    os.replace(staging, destination)
    gltf = _read_glb(destination)
    nodes = gltf.get("nodes", [])
    if not nodes or gltf.get("cameras") or gltf.get("animations"):
        raise RuntimeError("Unexpected cameras or empty node list in hotel module")
    source_ids = {node.get("extras", {}).get("spaceId") for node in nodes}
    expected_ids = {obj.get("spaceId") for obj in objects}
    if not expected_ids.issubset(source_ids):
        raise RuntimeError("Export omitted one or more module node IDs")
    summary = {
        "revision": REVISION,
        "source": str(SOURCE.relative_to(ROOT)),
        "output": str(destination),
        "blender": bpy.app.version_string,
        "objects": len(objects),
        "triangles": sum(item["triangles"] for item in report),
        "bytes": destination.stat().st_size,
        "nodes": len(nodes),
        "sites": report,
    }
    print("PUXI_HOTEL_FRONTAGE " + json.dumps(summary, ensure_ascii=False), flush=True)
    return summary


def _cli():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    export_module(args.output)


if __name__ == "__main__":
    import sys
    _cli()
