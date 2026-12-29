"""Remove only the matched temple roofs and walls from the distant skyline."""
from collections import Counter
import gzip
import json
from pathlib import Path

import numpy as np

from refine_mandarin import cut_mesh

CLIENT = Path(__file__).resolve().parents[3] / 'core/packages/client'


def replace_placeholder(scene, archive):
    # Unlike the main Huangpu meshes, this skyline has no _BUILDINGDATA.
    # Each roof is a triangulated ring. Two wall triangles per edge store
    # the OSM seed in the first UV coordinate, even at shared corners.
    ids = json.loads((CLIENT / 'app/[lang]/space/space-shanghai-jingan-site.json').read_text())['replaces']
    with gzip.open(CLIENT / 'public/assets/space/shanghai-v1/skyline-261218.json.gz') as f:
        lots = [p for p in json.load(f)['buildings'] if p['id'] in ids]
    if len(lots) != len(ids) or {p['id'] for p in lots} != set(ids):
        raise RuntimeError('Incorrect temple footprint inventory')
    roofs, walls, rings = Counter(), Counter(), {}
    for p in lots:
        if p.get('holes') or p['height'] != 12 or p['minHeight'] != 0 or p['heightSource'] != 'fallback':
            raise RuntimeError('Recheck the revised skyline at ' + p['id'])
        points = [(x, -z) for x, z in p['points']]
        rings[p['id']] = set(points)
        roofs[p['id']] = len(points) - 2
        for a, b in zip(points, points[1:] + points[:1]):
            walls[int(p['id'].split('/')[1]) % 9973, frozenset((a, b))] += 2
    corners = set.union(*rings.values())
    low, high = np.min(list(corners), axis=0) - .01, np.max(list(corners), axis=0) + .01
    root, = [o for o in scene.objects if o.get('space_export') and o.get('spaceId') == 'authored/pudong/skyline']
    removed = {}
    for obj in root.children:
        name = obj.get('spaceName', '')
        if not obj.get('space_export') or not name.startswith(('Distant wall ', 'Distant roof ')):
            continue
        data = obj.data
        coords = np.empty((len(data.vertices), 3), dtype=np.float32)
        data.vertices.foreach_get('co', coords.ravel())
        near = np.flatnonzero(((coords[:, :2] >= low) & (coords[:, :2] <= high)).all(axis=1))
        vertices = {int(i): tuple(round(float(v), 1) for v in coords[i, :2]) for i in near}
        hits = {i for i, xy in vertices.items() if xy in corners}
        if not hits:
            continue
        drop = []
        for f in data.polygons:
            if f.vertices[0] not in hits or not hits.issuperset(f.vertices):
                continue
            points = frozenset(vertices[i] for i in f.vertices)
            heights = {round(float(coords[i, 2]), 2) for i in f.vertices}
            if name.startswith('Distant roof ') and len(points) == 3 and heights == {11.35}:
                match = [key for key, ring in rings.items() if points <= ring]
                if not match:
                    continue
                key, = match
                roofs[key] -= 1
            elif name.startswith('Distant wall ') and len(points) == 2 and heights == {-.65, 11.35}:
                seed, = {round(data.uv_layers.active.data[i].uv.x) for i in f.loop_indices}
                if (seed, points) not in walls:
                    continue
                walls[seed, points] -= 1
            else:
                continue
            drop.append(f.index)
        if drop:
            removed[obj] = drop
    if any(walls.values()) or any(roofs.values()):
        raise RuntimeError('Incomplete temple replacement ' + str((+walls, +roofs, -walls, -roofs)))
    for obj, drop in removed.items():
        cut_mesh(obj, drop, archive)
    print('JINGAN_SHELLS_REPLACED', len(ids), sum(map(len, removed.values())), flush=True)
