"""Apply reviewed riverfront additions to the open, canonical Shanghai file.

The default run is an in-memory rehearsal. A save also requires the SHA-256
of the version that was reviewed. The staged file is in the same directory
as the master so relative image and library references keep their meaning.
"""
import argparse
import hashlib
import os
from pathlib import Path
import sys

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from facade_rig import export_snapshot
from refine_peace_crown import SOURCE, assert_source_unchanged, source_fingerprint
from refine_shipyard import check_source
import refine_hongkou_river as hongkou
import refine_mandarin as mandarin
import refine_pudong as district
import refine_riverfront_openings as openings
from archive_geometry import archive_branch, check_export_tree
from refine_bund_heritage import OLD as HERITAGE_ROOTS, REV as HERITAGE_REVISION

REVISION = 'riverfront-20261226'


def retire_legacy_signs(scene):
    archive = scene.collection.children['ARCHIVE | Bund before ' + HERITAGE_REVISION]
    signs = [o for o in scene.objects if o.get('space_export') and o.parent
             and not o.parent.get('space_export')]
    if len(signs) != 27 or any(o.type != 'MESH' or o.children for o in signs):
        raise RuntimeError('Unexpected legacy sign inventory')
    if sum(len(o.data.polygons) for o in signs) != 127912:
        raise RuntimeError('Legacy signage has changed since review')
    for obj in signs:
        owner = obj.parent.get('archivedSpaceId', '')
        if (obj.parent.name not in archive.objects or owner.rpartition('/')[0] not in HERITAGE_ROOTS.values()
                or obj.get('spaceId', '').rpartition('/')[0] != owner):
            raise RuntimeError('Unexpected old sign parent for ' + obj.name)
        archive_branch(obj, archive)
    print('BUND_LEGACY_SIGNS_ARCHIVED', len(signs), flush=True)


def validate_riverfront(scene, additions=()):
    check_export_tree(scene)
    openings.validate(scene, REVISION)
    roots = [o for o in scene.objects if o.get('space_export') and o.type == 'EMPTY' and
             REVISION in (o.get('spaceNorthBundRevision'), o.get('spaceLujiazuiRevision'))]
    keys, footprints, count, faces = set(), set(), 0, 0
    for root in roots:
        western = 'xuhui' if root['spaceId'].startswith('authored/xuhui/') else 'bund'
        area, key = ((western, root['spaceBundSite']) if root.get('spaceBundSite') else
                     ('pudong', root['spacePudongSite']))
        ids = set(filter(None, root.get('spaceFootprints', '').split(',')))
        if key in keys or footprints.intersection(ids) or root.get('spaceId') != f'authored/{area}/{key}':
            raise RuntimeError('Duplicate site, incorrect identity or overlapping ownership at ' + key)
        keys.add(key)
        footprints.update(ids)
        children = [o for o in root.children if o.get('space_export')]
        if not children or any(o.type != 'MESH' or not o.data.polygons for o in children):
            raise RuntimeError('Missing geometry at ' + key)
        geometry = (len(children), sum(len(o.data.polygons) for o in children))
        recorded = (root.get('spaceRiverfrontMeshes'), root.get('spaceRiverfrontTriangles'))
        if key in additions:
            if recorded != (None, None) or geometry != additions[key]:
                raise RuntimeError('Geometry changed during integration at ' + key)
            root['spaceRiverfrontMeshes'], root['spaceRiverfrontTriangles'] = geometry
        elif recorded != (None, None) and geometry != recorded:
            raise RuntimeError('Riverfront geometry changed at ' + key)
        count += geometry[0]
        faces += geometry[1]
    if set(additions) - keys:
        raise RuntimeError('Missing riverfront groups: ' + str(set(additions) - keys))
    print('RIVERFRONT_VERIFIED', len(keys), len(footprints), count, faces, flush=True)


def validate_hongkou(scene):
    roots = {o.get('spaceId'): o for o in scene.objects if o.get('space_export') and o.type == 'EMPTY'}
    if scene.get(hongkou.KEY) != hongkou.REVISION:
        raise RuntimeError('Hongkou tower revision is missing')
    objects, faces = 0, 0
    for site in hongkou.SITES:
        origin = roots['authored/hongkou/' + site.key]
        children = [o for o in origin.children if o.get('space_export')]
        if not children or origin.get('spaceFootprints') != site.osm:
            raise RuntimeError('Missing tower geometry at ' + site.key)
        if abs(max(v.co.z for o in children for v in o.data.vertices) - site.height) > .001:
            raise RuntimeError('Unexpected roof line at ' + site.key)
        objects += len(children) + 1
        faces += sum(len(o.data.polygons) for o in children)
    if objects != scene['spaceHongkouObjectCount']:
        raise RuntimeError('Hongkou mesh count changed')
    print('HONGKOU_VERIFIED', len(hongkou.SITES), objects, faces, flush=True)


def save_reviewed(scene, token, expected):
    check_source(scene)
    assert_source_unchanged(token)
    with SOURCE.open('rb') as source:
        if hashlib.file_digest(source, 'sha256').hexdigest() != expected:
            raise RuntimeError('The open file is not the reviewed snapshot')
    staged = SOURCE.with_name('.shanghai-riverfront-' + str(os.getpid()) + '.blend')
    if staged.exists():
        raise RuntimeError('Another save occupies the staging path')
    bpy.context.preferences.filepaths.save_version = 0
    result = bpy.ops.wm.save_as_mainfile(filepath=str(staged), compress=True, copy=True)
    if 'FINISHED' not in result or staged.stat().st_size < token[0] * .90:
        raise RuntimeError('Incomplete Blender save at ' + str(staged))
    expected_names = {o.name for o in scene.objects if o.get('space_export')}
    with bpy.data.libraries.load(str(staged)) as (data, _):
        if scene.name not in data.scenes or expected_names.difference(data.objects):
            raise RuntimeError('The saved scene or its object inventory is incomplete')
    assert_source_unchanged(token)
    os.replace(staged, SOURCE)
    print('SHANGHAI_SAVED', SOURCE.stat().st_size, len(expected_names), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--hongkou', action='store_true', help='Add the eight reviewed riverfront towers once')
    parser.add_argument('--mandarin', action='store_true', help='Open the existing hotel and add its rooms')
    parser.add_argument('--move-j-suite', action='store_true', help='Align level 95 with its five new clear bays')
    parser.add_argument('--retire-signs', action='store_true', help='Archive legacy nested Bund signs once')
    windows = parser.add_mutually_exclusive_group()
    windows.add_argument('--review-openings', nargs='+', metavar='SITE', help='Measure a proposed cut without saving')
    windows.add_argument('--openings', nargs='+', metavar='SITE', help='Apply only reviewed changes to existing shells')
    parser.add_argument('--add', nargs='+', action='append', default=[], metavar='SITE',
                        help='New sites in one district, repeat for another district')
    parser.add_argument('--save-reviewed', metavar='SOURCE_SHA256')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if args.review_openings and args.save_reviewed:
        parser.error('An opening review cannot save the master')
    scene = bpy.context.scene
    check_source(scene)
    token = source_fingerprint()
    rigs = export_snapshot(scene)
    if args.retire_signs:
        retire_legacy_signs(scene)
    if args.hongkou:
        hongkou.author(scene)
    if args.mandarin:
        mandarin.author(scene)
    for key in args.review_openings or args.openings or ():
        openings.edit(scene, key, REVISION, review=bool(args.review_openings))
    if args.move_j_suite:
        if 'shanghaiTower' not in (args.openings or ()):
            parser.error('Apply the matching Shanghai Tower window change in the same operation')
        openings.move_suite(scene)
    additions = {}
    for sites in args.add:
        _, report = district.prepare(scene, sites, [], author_revision=REVISION)
        for item in report['sites']:
            additions[item['site']] = (item['meshes'], item['triangles'])
        print('RIVERFRONT_ADDED', report, flush=True)
    if 'jinganTemple' in additions:
        from refine_jingan import replace_placeholder
        replace_placeholder(scene, scene.collection.children['ARCHIVE | Bund district batches (not exported)'])
    validate_hongkou(scene)
    validate_riverfront(scene, additions)
    if scene.get(mandarin.KEY):
        mandarin.validate(scene)
    after = export_snapshot(scene)
    if args.mandarin:
        del after[mandarin.HOTEL]
    if after != rigs:
        raise RuntimeError('Unrelated facade lights changed')
    assert_source_unchanged(token)
    if args.save_reviewed:
        if not (args.hongkou or args.mandarin or args.retire_signs or args.add or args.openings):
            parser.error('No changes were selected')
        save_reviewed(scene, token, args.save_reviewed)


if __name__ == '__main__':
    main()
