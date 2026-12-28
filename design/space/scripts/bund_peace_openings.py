"""One in-memory edit of the Peace Hotel north building in the Shanghai scene.

The host owns the source backup, save and export. Coordinates fit the existing
walls and the new portal frames, not a survey. Site axes below use X east,
Z south and height up. The Blender meshes are in world (X, -Z, height).
"""
from array import array
from collections import Counter
import math
from typing import NamedTuple

import bmesh
import bpy
from mathutils import Matrix, Vector

from refine_bund_entrances import box
from refine_jin_mao import Mesh
from refine_peace_central_arch import face_record


ROOT = 'root/147/4'
RIVER = 'peace-riverfront-20260909'
SIGN = ROOT + '/6'
REVISION = 'peace-passages-20261226'
PROPERTY = 'spacePeacePassagesRevision'
SX, SZ = -1385.997435897436, 1395.0294871794872
C, S = .9794396132878957, .20173756200187132
# One float32 step at this distance from the origin is about 0.12 mm.
EPS = .0002


class Opening(NamedTuple):
    """Only the listed axes can bisect a face. The other bounds must contain it."""

    name: str
    spans: tuple
    axes: tuple

    def meets(self, face, *, enclosed=False):
        # On the three courtyards only cut vertical walls wholly inside the
        # footprint. A long exterior triangle can overlap its bounding box.
        if self.axes == (2,) and abs(face.normal.z) > .001:
            return False
        points = [v.co for v in face.verts]
        if self.name == 'south':
            points = [((x-SX)*C + (y+SZ)*S, (x-SX)*S - (y+SZ)*C, h) for x, y, h in points]
        else:
            points = [(x, -y, h) for x, y, h in points]
        for axis, (low, high) in enumerate(self.spans):
            values = [p[axis] for p in points]
            if axis in self.axes and not enclosed:
                if max(values) <= low+EPS or min(values) >= high-EPS:
                    return False
            elif min(values) < low-EPS or max(values) > high+EPS:
                return False
        return True

    def planes(self):
        for axis in self.axes:
            for value in self.spans[axis]:
                if axis == 2:
                    yield (0, 0, value), (0, 0, 1)
                elif self.name == 'south':
                    yield (SX + C*value, -SZ + S*value, 0), (C, S, 0)
                else:
                    yield (0, -value, 0), (0, -1, 0)


def _corner_plane(a, b):
    """Outside face of a 0.46 m ledge along a clockwise XZ footprint edge."""
    x, z = a
    dx, dz = b[0]-x, b[1]-z
    length = math.hypot(dx, dz)
    nx, nz = -dz/length, dx/length
    return (x + nx*.46, -z - nz*.46, 0), (nx, -nz, 0)


class Cornice:
    # The same long slab face can cross both chamfers of relation/2376366.
    # Tag it once and cut it against both projected edges.
    name = 'cornice'
    corners = (
        _corner_plane((-1314, 1380.2), (-1311.5, 1376.4)),
        _corner_plane((-1311.9, 1356.6), (-1317.8, 1351.1)),
    )

    def planes(self):
        return self.corners

    def meets(self, face, *, enclosed=False):
        points = [v.co for v in face.verts]
        # Keep the full upper walls and their horizontal closing faces at 8.80.
        if not all(8.23 <= p.z <= 8.95 for p in points) or all(abs(p.z-8.8) < EPS for p in points):
            return False
        for (x, y, _), (nx, ny, _) in self.corners:
            distances = [(p.x-x)*nx + (p.y-y)*ny for p in points]
            if (enclosed and min(distances) >= -EPS) or (not enclosed and max(distances) > EPS):
                return True
        return False


class Fixture(NamedTuple):
    """Whole batches can be refitted only if they still occupy the old entrance."""

    role: str
    material: str
    low: tuple
    high: tuple

    def check(self, mesh):
        points = [(x, h, -y) for x, y, h in (v.co for v in mesh.vertices)]
        low = tuple(map(min, zip(*points)))
        high = tuple(map(max, zip(*points)))
        if (mesh.materials[0].get('spaceMaterialId') != self.material
                or math.dist(low, self.low) > .002 or math.dist(high, self.high) > .002
                or any(a.name.startswith('_') for a in mesh.attributes)):
            raise RuntimeError('Unexpected Peace entrance fixture or export attribute: ' + mesh.name)


# Preserve the 8.71 m slab over the east portal and the original -0.65 m base.
SOUTH = Opening('south', ((-2.70, 2.70), (-.50, .50), (-.08, 8.46)), (0, 2))
EAST = Opening('east', ((-1313.3, -1309), (1363.92, 1370.08), (-.2, 8.705)), (1, 2))
EAST_BAND = Opening('eastBand', ((-1313.3, -1309), (1362.207, 1371.793), (4.84, 5.55)), ())
CORNICE = Cornice()
WELLS = (
    Opening('eastCourt', ((-1369.10, -1346.30), (1358.90, 1373.50), (-.12, 11.10)), (2,)),
    Opening('centreCourt', ((-1398.30, -1376.90), (1355.90, 1379.40), (-.12, 11.10)), (2,)),
    Opening('westCourt', ((-1422.90, -1402.50), (1353.40, 1384.30), (-.12, 11.10)), (2,)),
)

# Baseline triangles, then independently clipped surface areas in m² from the
# 2026-12-25 export. Check areas instead of assuming the .blend uses triangles.
CUTS = {
    ROOT + '/0': (2000, {SOUTH: 46.116, EAST: 40.94155, WELLS[0]: 714.42432,
                         WELLS[1]: 889.21323, WELLS[2]: 1032.41317}),
    ROOT + '/1': (13806, {SOUTH: 16.37167, EAST_BAND: 24.91432}),
    ROOT + '/2': (3798, {SOUTH: .50742}),
    ROOT + '/3': (13022, {SOUTH: 1.06705, EAST: .01866}),
    ROOT + '/4': (10232, {SOUTH: 7.93474, EAST: .40083}),
    RIVER + '/' + ROOT + '/stone': (6732, {EAST: 31.53980, CORNICE: 10.56000}),
    RIVER + '/' + ROOT + '/trim': (7164, {EAST: 4.16978, CORNICE: 15.26260}),
}
FIXTURES = {
    SIGN + '/0': (368, Fixture('canopyStays', 'material-64',
                              (-1318.890, .0575, 1361.4), (-1309.100, 18, 1384.375))),
    SIGN + '/1': (13284, Fixture('canopyEdging', 'material-65',
                                (-1319.008, 3.715, 1363.675), (-1309.352, 17.9115, 1384.304))),
    SIGN + '/2': (12, Fixture('kickPlates', 'material-66',
                             (-1311.230, .125, 1363.45), (-1311.070, 3.675, 1369.55))),
    SIGN + '/3': (24, Fixture('pullHandles', 'material-67',
                             (-1310.9, 1.4, 1366.2775), (-1310.7, 2.1, 1366.7225))),
}


def _cut(mesh, openings):
    """Clip only tagged islands. Keep mesh data layers, interpolated UVs and normals."""
    # The legacy short-pair normals depend on each edge's tangent frame.
    # Blender 5 supports direct corner vectors, so carry those through the cut
    # without re-quantizing the normals on the rest of the building.
    normal_name = None
    if mesh.has_custom_normals or any(f.use_smooth for f in mesh.polygons):
        vectors = array('f', [0.0]) * (len(mesh.loops) * 3)
        mesh.corner_normals.foreach_get('vector', vectors)
        saved = mesh.attributes.new('peace_normal', 'FLOAT_VECTOR', 'CORNER')
        saved.data.foreach_set('vector', vectors)
        normal_name = saved.name
    bm = bmesh.new()
    try:
        bm.from_mesh(mesh)
        marker = bm.faces.layers.int.new('peace_cut')
        for index, opening in enumerate(openings, 1):
            for face in bm.faces:
                if opening.meets(face):
                    if face[marker]:
                        raise RuntimeError('Overlapping opening selections on ' + mesh.name)
                    face[marker] = index
        protected = Counter(face_record(mesh, mesh.polygons[f.index]) for f in bm.faces if not f[marker])
        # Bisecting a shared edge would insert a vertex in an untouched face.
        seams = [edge for edge in bm.edges if len({f[marker] for f in edge.link_faces}) > 1]
        if seams:
            bmesh.ops.split_edges(bm, edges=seams)
        removed = {}
        for index, (opening, expected) in enumerate(openings.items(), 1):
            for point, normal in opening.planes():
                faces = [f for f in bm.faces if f[marker] == index and opening.meets(f)]
                edges = {e for f in faces for e in f.edges}
                vertices = {v for f in faces for v in f.verts}
                bmesh.ops.bisect_plane(bm, geom=[*vertices, *edges, *faces], dist=1e-6,
                                       plane_co=point, plane_no=normal)
            faces = [f for f in bm.faces if f[marker] == index and opening.meets(f)]
            if not all(opening.meets(f, enclosed=True) for f in faces):
                raise RuntimeError(f'{mesh.name}: unsplit wall crosses {opening.name}')
            area = sum(f.calc_area() for f in faces)
            if not math.isclose(area, expected, rel_tol=.0002, abs_tol=.0005):
                raise RuntimeError(f'{mesh.name} {opening.name} clipped {area:.6f} m², expected {expected}')
            removed[opening.name] = round(area, 6)
            bmesh.ops.delete(bm, geom=faces, context='FACES')
        pieces = [f for f in bm.faces if f[marker] and len(f.verts) > 3]
        if pieces:
            bmesh.ops.triangulate(bm, faces=pieces)
        flat = [f for f in bm.faces if f[marker] and f.calc_area() < 1e-9]
        if flat:
            bmesh.ops.delete(bm, geom=flat, context='FACES')
        if normal_name:
            normals = bm.loops.layers.float_vector[normal_name]
            for face in bm.faces:
                if face[marker]:
                    for loop in face.loops:
                        loop[normals] = loop[normals].normalized()
        bm.faces.layers.int.remove(marker)
        bm.to_mesh(mesh)
    finally:
        bm.free()
    mesh.update()
    if normal_name:
        if 'custom_normal' in mesh.attributes:
            mesh.attributes.remove(mesh.attributes['custom_normal'])
        mesh.attributes[normal_name].name = 'custom_normal'
        mesh.update()
    missing = protected - Counter(face_record(mesh, f) for f in mesh.polygons)
    if missing:
        raise RuntimeError(f'{mesh.name}: {sum(missing.values())} exterior faces, UVs or normals changed')
    return dict(areaRemovedM2=removed, protectedFaces=sum(protected.values()))


def _kick_plate(part, centre):
    # A shallow bevel at the outer edge and a recessed panel in the dark leaf.
    last = None
    for x, inset in ((-.068, 0), (.040, 0), (.048, .008), (.048, .035), (.042, .041)):
        ring = [(x, .291 + sy*(.16-inset), centre + sz*(.4475-inset))
                for sy, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        if last is None:
            part.face(ring[::-1])
        else:
            for i in range(4):
                part.face([last[i-1], last[i], ring[i], ring[i-1]])
        last = ring
    part.face(last)


def _fixture(mesh, role):
    # The old east marquee and blade sign are absent from the recent façade.
    # Refit the four original metal, light, panel and handle batches in place.
    part = Mesh()
    south = role in ('canopyStays', 'canopyEdging')
    for side in (-1, 1):
        if role == 'canopyStays':
            a = Vector((side*3.77, 6.28, .55))
            b = Vector((side*3.77, 4.17, 3.20))
            part.beam(a, b, .045, sides=20)
            for t in (.04, .88):
                part.beam(a.lerp(b, t), a.lerp(b, t+.035), .068, sides=20)
        elif role == 'canopyEdging':
            box(part, (0, 4.005 + side*.195, 3.325), (8.27, .019, .018))
        elif role == 'kickPlates':
            _kick_plate(part, side*1.835)
        elif role == 'pullHandles':
            z = side*1.54
            part.beam((.117, 1.03, z), (.117, 1.71, z), .036, sides=24)
            for h in (1.08, 1.66):
                part.beam((.004, h, z), (.021, h, z), .065, sides=24)
                part.beam((.018, h, z), (.117, h, z), .025, sides=16)
                part.beam((.117, h-.019, z), (.117, h+.019, z), .043, sides=24)
    if south:
        points = [(SX + C*u + S*v, -SZ + S*u - C*v, h) for u, h, v in part.vertices]
    else:
        points = [(-1312 + x, -1367 - z, h) for x, h, z in part.vertices]
    uv_name = mesh.uv_layers.active.name
    mesh.clear_geometry()
    mesh.from_pydata(points, [], part.faces)
    mesh.update()
    uv = mesh.uv_layers.new(name=uv_name)
    for face in mesh.polygons:
        ring = [Vector(part.vertices[i]) for i in face.vertices]
        along = (ring[1] - ring[0]).normalized()
        normal = along.cross(ring[-1] - ring[0]).normalized()
        up = normal.cross(along)
        for loop, point in zip(face.loop_indices, ring):
            delta = point - ring[0]
            uv.data[loop].uv = (delta.dot(along), delta.dot(up))
    return dict(role=role)


def open_peace_passages(scene):
    """Return a JSON-compatible audit. On failure no source object is changed."""
    if (scene.get('space_asset') != 'shanghai' or scene.get('space_contract') != 2
            or scene.unit_settings.scale_length != 1):
        raise RuntimeError('Expected the Shanghai contract-v2 scene in metres')
    specs = {**CUTS, **FIXTURES}
    ids = {ROOT, SIGN, *specs}
    found = [obj for obj in scene.objects if obj.get('space_export') and obj.get('spaceId') in ids]
    objects = {obj['spaceId']: obj for obj in found}
    if len(found) != len(ids) or set(objects) != ids or objects[SIGN].parent != objects[ROOT]:
        raise RuntimeError('Missing or duplicate Peace Hotel identities or unexpected hierarchy')
    root = objects[ROOT]
    if (PROPERTY in root or 'spacePeaceCentralArchRevision' in root
            or root.get('spacePeaceRiverfrontRevision') != RIVER
            or root.get('spacePeaceCrownRevision') != 'peace-crown-20260910'):
        raise RuntimeError('Expected uncut Peace Hotel after riverfront and crown revisions')
    for sid, (count, spec) in specs.items():
        obj = objects[sid]
        if (obj.type != 'MESH' or obj.parent != (objects[SIGN] if sid in FIXTURES else root)
                or obj.matrix_world != Matrix.Identity(4) or obj.modifiers or obj.data.shape_keys
                or obj.data.is_editmode or len(obj.data.materials) != 1 or not obj.data.materials[0]
                or len(obj.data.uv_layers) != 1
                or len(obj.data.loop_triangles) != count):
            raise RuntimeError('Unexpected source mesh, transform or material layout: ' + sid)
        if sid in FIXTURES:
            spec.check(obj.data)

    staged, original, reports = {}, {}, {}
    try:
        for sid, (count, spec) in specs.items():
            source = original[sid] = objects[sid].data
            mesh = staged[sid] = source.copy()
            details = _cut(mesh, spec) if sid in CUTS else _fixture(mesh, spec.role)
            if (not mesh.polygons or tuple(mesh.materials) != tuple(source.materials)
                    or mesh.uv_layers.keys() != source.uv_layers.keys()):
                raise RuntimeError('Invalid staged geometry: ' + sid)
            reports[sid] = dict(before=count, after=len(mesh.loop_triangles), **details)
        for sid, mesh in staged.items():
            objects[sid].data = mesh
        root[PROPERTY] = REVISION
    except Exception:
        for sid, mesh in staged.items():
            if objects[sid].data == mesh:
                objects[sid].data = original[sid]
            if not mesh.users:
                bpy.data.meshes.remove(mesh)
        raise
    return dict(revision=REVISION, meshes=reports)
