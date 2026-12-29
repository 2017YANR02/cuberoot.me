#!/usr/bin/env python3
"""Build a standalone manifest of Shanghai riverfront physical signage.

This tool deliberately does not open or modify ``shanghai.blend`` and does not
register anything in the web scene.  It collects the existing Bund inscription
records and the independent hotel/wayfinding modules into one reviewable JSON
file for film look-dev and Blender loading.

Usage from the repository root::

    python3 design/space/scripts/build_riverfront_signage_manifest.py

Use ``--output`` to write another review copy.  The default output is a dated
reference file beside the other Space research records.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[3]
SIGNS_DATA = ROOT / "core/packages/client/app/[lang]/space/space-shanghai-signs-data.json"
INSCRIPTIONS = ROOT / "core/packages/client/app/[lang]/space/space-shanghai-inscriptions.json"
DEFAULT_OUTPUT = ROOT / "design/space/references/riverfront-signage-manifest-20261227.json"

# These are already authored by independent Space modules.  Keeping their
# module paths in the manifest lets a film scene reuse the signs without adding
# an import to the central scene or changing the UI.
HOTEL_SITES: tuple[dict[str, Any], ...] = (
    {
        "id": "hotel-regent-bund",
        "category": "hotel",
        "zh": "上海海鸥丽晶酒店",
        "en": "REGENT SHANGHAI ON THE BUND",
        "source": [
            "core/packages/client/app/[lang]/space/space-shanghai-inscriptions.json",
            "core/packages/client/app/[lang]/space/space-bund-regent-court.ts",
            "core/packages/client/app/[lang]/space/space-bund-regent.ts",
        ],
        "anchor": "bund-regent",
        "anchorWorld": [-1119.5, 850],
        "modeledLabels": ["上海海鸥丽晶酒店", "REGENT SHANGHAI ON THE BUND"],
        "status": "existing-module",
    },
    {
        "id": "hotel-waldorf-bund",
        "category": "hotel",
        "zh": "上海外滩华尔道夫酒店",
        "en": "WALDORF ASTORIA SHANGHAI ON THE BUND",
        "source": [
            "core/packages/client/app/[lang]/space/space-shanghai-inscriptions.json",
            "core/packages/client/app/[lang]/space/space-bund-shanghai-club-porch.ts",
            "core/packages/client/app/[lang]/space/space-shanghai-bund-waldorf-kit.ts",
        ],
        "anchor": "bund-waldorf",
        "anchorWorld": [-1319.325442, 1996.812824],
        "modeledLabels": ["WALDORF", "上海外滩华尔道夫酒店"],
        "status": "existing-module",
    },
    {
        "id": "hotel-banyan-tree-bund",
        "category": "hotel",
        "zh": "上海外滩悦榕庄",
        "en": "BANYAN TREE",
        "source": [
            "core/packages/client/app/[lang]/space/space-shanghai-bund-banyan-kit.ts",
            "core/packages/client/app/[lang]/space/space-shanghai-bund-banyan-court.ts",
            "core/packages/client/app/[lang]/space/space-shanghai-hongkou-banyan-street.ts",
        ],
        "anchor": "bund-banyan",
        "anchorWorld": [277.511077, 187.991316],
        "modeledLabels": ["BANYAN TREE"],
        "status": "existing-module",
    },
    {
        "id": "hotel-hyatt-bund",
        "category": "hotel",
        "zh": "上海外滩茂悦大酒店",
        "en": "HYATT ON THE BUND",
        "source": [
            "core/packages/client/app/[lang]/space/space-shanghai-inscriptions.json",
            "core/packages/client/app/[lang]/space/space-shanghai-north-hyatt-detail.ts",
        ],
        "anchor": "bund-hyatt",
        "anchorWorld": [-991.768681, 685.642257],
        "modeledLabels": ["上海外滩茂悦大酒店", "HYATT ON THE BUND"],
        "status": "existing-module",
    },
    {
        "id": "hotel-w-shanghai-bund",
        "category": "hotel",
        "zh": "上海外滩 W 酒店",
        "en": "W SHANGHAI THE BUND",
        "source": [
            "core/packages/client/app/[lang]/space/space-shanghai-w-hotel-kit.ts",
            "core/packages/client/app/[lang]/space/space-shanghai-hongkou-w-street.ts",
            "core/packages/client/app/[lang]/space/space-shanghai-riverfront-places.json",
        ],
        "anchor": "bund-w-shanghai",
        "anchorWorld": [-676.2, 274.8],
        "modeledLabels": ["上海外滩W酒店"],
        "status": "existing-module",
    },
    {
        "id": "hotel-bellagio-hongkou",
        "category": "hotel",
        "zh": "上海苏宁宝丽嘉酒店",
        "en": "BELLAGIO",
        "source": [
            "core/packages/client/app/[lang]/space/space-shanghai-bellagio-kit.ts",
            "core/packages/client/app/[lang]/space/space-shanghai-hongkou-bellagio-street.ts",
        ],
        "anchor": "hongkou-bellagio",
        "anchorWorld": [-1597, 712],
        "modeledLabels": ["BELLAGIO", "SUNING 苏宁", "LAGO"],
        "status": "existing-module",
    },
    {
        "id": "hotel-white-magnolia",
        "category": "hotel",
        "zh": "上海白玉兰广场",
        "en": "WHITE MAGNOLIA",
        "source": [
            "core/packages/client/app/[lang]/space/space-shanghai-magnolia-high-kit.ts",
            "core/packages/client/app/[lang]/space/space-shanghai-north-finish-magnolia.ts",
            "core/packages/client/app/[lang]/space/space-shanghai-inscriptions.json",
        ],
        "anchor": "hongkou-white-magnolia",
        "anchorWorld": [-521.54, 236.7],
        "modeledLabels": ["白玉兰广场"],
        "status": "existing-module",
    },
    {
        "id": "hotel-oriental-river",
        "category": "hotel",
        "zh": "东方滨江大酒店",
        "en": "ORIENTAL RIVERSIDE HOTEL",
        "source": [
            "core/packages/client/app/[lang]/space/space-shanghai-inscriptions.json",
            "core/packages/client/app/[lang]/space/space-shanghai-riverfront-places.json",
        ],
        "anchor": "pudong-oriental-riverside",
        "anchorWorld": [-650, 1330],
        "modeledLabels": ["东方滨江大酒店", "Oriental Riverside Hotel Shanghai"],
        "status": "existing-inscription",
    },
)

ROAD_SITES: tuple[dict[str, Any], ...] = (
    {"id": "road-zhongshan-east-one", "category": "road", "zh": "中山东一路", "en": "ZHONGSHAN 1ST RD", "source": "core/packages/client/app/[lang]/space/space-bund-avenues-signs.ts"},
    {"id": "road-zhongshan-east-two", "category": "road", "zh": "中山东二路", "en": "ZHONGSHAN 2ND RD", "source": "core/packages/client/app/[lang]/space/space-bund-avenues-signs.ts"},
    {"id": "road-guangdong", "category": "road", "zh": "广东路", "en": "GUANGDONG RD", "source": "core/packages/client/app/[lang]/space/space-bund-avenues-signs.ts"},
    {"id": "road-fuzhou", "category": "road", "zh": "福州路", "en": "FUZHOU RD", "source": "core/packages/client/app/[lang]/space/space-bund-avenues-signs.ts"},
    {"id": "road-hankou", "category": "road", "zh": "汉口路", "en": "HANKOU RD", "source": "core/packages/client/app/[lang]/space/space-bund-avenues-signs.ts"},
    {"id": "road-jiujiang", "category": "road", "zh": "九江路", "en": "JIUJIANG RD", "source": "core/packages/client/app/[lang]/space/space-bund-avenues-signs.ts"},
    {"id": "road-dianchi", "category": "road", "zh": "滇池路", "en": "DIANCHI RD", "source": "core/packages/client/app/[lang]/space/space-bund-avenues-signs.ts"},
    {"id": "road-yanan", "category": "road", "zh": "延安东路", "en": "YAN'AN EAST RD", "source": "core/packages/client/app/[lang]/space/space-bund-avenues-signs.ts"},
    {"id": "road-longteng", "category": "road", "zh": "龙腾大道", "en": "LONGTENG AVE", "source": "core/packages/client/app/[lang]/space/space-xuhui-roadside.ts", "status": "existing-module"},
    {"id": "road-longyao", "category": "road", "zh": "龙耀路", "en": "LONGYAO RD", "source": "design/space/references/west-bund-signage-audit-20261227.md", "status": "audit-gap"},
    {"id": "road-longlan", "category": "road", "zh": "龙兰路", "en": "LONGLAN RD", "source": "design/space/references/west-bund-signage-audit-20261227.md", "status": "audit-gap"},
)

WEST_BUND_SITES: tuple[dict[str, Any], ...] = (
    {"id": "landmark-tank-art-centre", "category": "landmark", "zh": "上海油罐艺术中心", "en": "TANK SHANGHAI", "source": "design/space/references/west-bund-signage-audit-20261227.md", "anchor": "xuhui-tank-5", "status": "existing-module"},
    {"id": "landmark-west-bund-dome", "category": "landmark", "zh": "西岸穹顶艺术中心", "en": "WEST BUND DOME", "source": "design/space/references/west-bund-signage-audit-20261227.md", "anchor": "xuhui-dome", "status": "existing-module"},
    {"id": "wayfinding-west-bund", "category": "wayfinding", "zh": "徐汇滨江", "en": "WEST BUND", "source": "design/space/references/west-bund-signage-audit-20261227.md", "anchor": "xuhui-riverfront", "status": "existing-module"},
)


def _read_json(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def _relative(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def _validate_label(value: str, *, where: str) -> None:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{where}: empty label")
    if any(ch in value for ch in "·•‧"):
        raise ValueError(f"{where}: decorative middot is not permitted")


def _flatten_bund_signs(data: list[dict[str, Any]]) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    for item in data:
        building = item.get("building")
        for index, line in enumerate(item.get("lines", []), start=1):
            text = line.get("text")
            _validate_label(text, where=f"building {building} line {index}")
            dimensions = {key: line[key] for key in ("height", "width") if key in line}
            if any(not isinstance(value, (int, float)) or value <= 0 for value in dimensions.values()):
                raise ValueError(f"building {building} line {index}: invalid dimensions")
            record: dict[str, Any] = {
                "id": f"bund-building-{building}-line-{index}",
                "category": "landmark-sign",
                "building": building,
                "text": text,
                "dimensions": dimensions,
                "source": _relative(SIGNS_DATA),
                "status": "existing-module",
            }
            # Peace Hotel's two riverfront labels are already in world metres.
            if isinstance(line.get("x"), (int, float)) and isinstance(line.get("z"), (int, float)):
                record["world"] = [line["x"], line.get("y", 0), line["z"]]
                if "yaw" in line:
                    record["yaw"] = line["yaw"]
            if "finish" in line:
                record["finish"] = line["finish"]
            if "panel" in line:
                record["panel"] = line["panel"]
            records.append(record)
        blade = item.get("blade")
        if blade:
            for key in ("text", "english"):
                _validate_label(blade[key], where=f"building {building} blade {key}")
            records.append({
                "id": f"bund-building-{building}-blade",
                "category": "landmark-sign",
                "building": building,
                "text": blade["text"],
                "english": blade["english"],
                "source": _relative(SIGNS_DATA),
                "status": "existing-module",
                "world": [-1318.7, 12.1, 1383.2] if building == 20 else None,
            })
    return records


def _validate_site(site: dict[str, Any], source_paths: set[str]) -> dict[str, Any]:
    for key in ("id", "category", "zh", "en"):
        if key not in site:
            raise ValueError(f"site missing {key}: {site}")
    _validate_label(site["zh"], where=site["id"])
    _validate_label(site["en"], where=site["id"])
    for index, label in enumerate(site.get("modeledLabels", []), start=1):
        _validate_label(label, where=f"{site['id']} modeled label {index}")
    sources = site["source"] if isinstance(site["source"], list) else [site["source"]]
    for source in sources:
        if source.startswith("design/"):
            source_path = ROOT / source
        else:
            source_path = ROOT / source
        if not source_path.exists():
            raise FileNotFoundError(f"{site['id']}: missing source {source}")
        source_paths.add(source)
    result = dict(site)
    result["source"] = sources
    result.setdefault("status", "existing-module")
    anchor = result.get("anchorWorld")
    if anchor is not None:
        if (not isinstance(anchor, list) or len(anchor) != 2 or
                any(not isinstance(value, (int, float)) for value in anchor)):
            raise ValueError(f"{site['id']}: invalid anchorWorld")
    return result


def build_manifest() -> dict[str, Any]:
    signs = _flatten_bund_signs(_read_json(SIGNS_DATA))
    source_paths: set[str] = {_relative(SIGNS_DATA), _relative(INSCRIPTIONS)}
    sites = [_validate_site(site, source_paths) for site in (*HOTEL_SITES, *ROAD_SITES, *WEST_BUND_SITES)]
    ids = [entry["id"] for entry in (*signs, *sites)]
    duplicates = sorted({entry_id for entry_id in ids if ids.count(entry_id) > 1})
    if duplicates:
        raise ValueError(f"duplicate signage ids: {duplicates}")
    return {
        "version": "2026-12-27",
        "kind": "shanghai-riverfront-signage-manifest",
        "coordinateSystem": "Shanghai web Y-up metres; records without world coordinates stay owned by their source module anchor",
        "standalone": True,
        "centralSceneRegistration": False,
        "sourcePaths": sorted(source_paths),
        "entries": [*signs, *sites],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    output = args.output if args.output.is_absolute() else ROOT / args.output
    manifest = build_manifest()
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {output} ({len(manifest['entries'])} entries)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
