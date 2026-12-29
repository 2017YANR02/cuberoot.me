"""Sample the same 16:9 office walk as the web camera.

The shared JSON stores local eye positions in metres, yaw from -Z towards +X,
downward pitch (both degrees) and subject distance at each timestamp in seconds.
Landmarks and floor contacts constrain the path. Gaze turns independently of
the feet, especially when backing out of 406 and rounding the lounge.
Apply x5_kit.blender or x5_kit.world once to each local point from sample().
"""

from bisect import bisect_right
import json
from math import ceil, cos, dist, hypot, isfinite, radians, sin, tan
from pathlib import Path


REPO = Path(__file__).resolve().parents[3]
TRACK = REPO / 'core/packages/client/app/[lang]/space/space-x5-walkthrough.json'
_DATA = json.loads(TRACK.read_text(encoding='utf-8'))
FOV_Y = _DATA['fovY']
_KEYS = _DATA['keys']
if (len(_KEYS) < 2 or _KEYS[0][0] != 0 or not 0 < FOV_Y < 180
        or any(len(k) != 7 or not all(map(isfinite, k)) or k[-1] <= 0 for k in _KEYS)):
    raise ValueError("Invalid X5 camera track")
_TIMES, *_CHANNELS = zip(*_KEYS, strict=True)
if any(a >= b for a, b in zip(_TIMES, _TIMES[1:])):
    raise ValueError("X5 camera keys must be in increasing time order")
DURATION = _TIMES[-1]


def _tangents(values):
    """Clamped cubic spline through unevenly timed samples, at rest at both ends."""
    # Solve the tridiagonal system for the first derivatives. Matching second
    # derivatives across knots keeps acceleration continuous during long pans.
    n = len(values)
    upper, slope = [0.0] * n, [0.0] * n
    for i in range(1, n - 1):
        a, b = _TIMES[i] - _TIMES[i - 1], _TIMES[i + 1] - _TIMES[i]
        left, right = (values[i] - values[i - 1]) / a, (values[i + 1] - values[i]) / b
        pivot = 2 * (a + b) - b * upper[i - 1]
        upper[i] = a / pivot
        slope[i] = (3 * (b * left + a * right) - b * slope[i - 1]) / pivot
    for i in range(n - 2, 0, -1):
        slope[i] -= upper[i] * slope[i + 1]
    return slope


_SLOPES = tuple(zip(*map(_tangents, _CHANNELS)))


def sample(seconds):
    """Return (eye, target, vertical FOV) in local Y-up metres and degrees."""
    if not isfinite(seconds):
        raise ValueError("Walk time must be finite")
    t = min(DURATION, max(0.0, seconds))
    i = min(len(_KEYS) - 2, bisect_right(_TIMES, t) - 1)
    span = _TIMES[i + 1] - _TIMES[i]
    u = (t - _TIMES[i]) / span
    blend = u * u * (3 - 2 * u)
    m0, m1 = span * u * (1 - u) ** 2, span * u * u * (u - 1)
    x, y, z, yaw, down, distance = (
        a + (b - a) * blend + m0 * da + m1 * db
        for a, b, da, db in zip(_KEYS[i][1:], _KEYS[i + 1][1:], _SLOPES[i], _SLOPES[i + 1])
    )
    yaw, down = radians(yaw), radians(down)
    reach = distance * cos(down)
    target = x + reach * sin(yaw), y - distance * sin(down), z - reach * cos(yaw)
    return (x, y, z), target, FOV_Y


def _walking_boxes(obstacles):
    """Compile the local rectangles used by walkObstacleAt in space-state.ts."""
    for b in obstacles:
        if b['maxY'] <= .30 or b['minY'] >= 1.80:
            continue
        left, back, right, front = b['minX'], b['minZ'], b['maxX'], b['maxZ']
        yaw = b.get('yaw', 0.)
        yield ((left + right) / 2, (back + front) / 2,
               (right - left) / 2, (front - back) / 2, cos(yaw), sin(yaw))


def _clearance(x, z, box):
    # Undo Three.js yaw about the centre before measuring to each edge.
    cx, cz, rx, rz, c, s = box
    dx, dz = x - cx, z - cz
    return hypot(max(abs(c * dx - s * dz) - rx, 0),
                 max(abs(s * dx + c * dz) - rz, 0))


def _check_path(root):
    """Measure the path against the obstacles embedded in this saved revision."""
    from x5_kit import world

    boxes = tuple(_walking_boxes(root['spaceObstacles']))
    nearest = (float('inf'), None)
    for frame in range(ceil(DURATION * 120) + 1):
        t = min(frame / 120, DURATION)
        x, _, z = world(sample(t)[0])
        gap = min(_clearance(x, z, box) for box in boxes)
        nearest = min(nearest, (gap, t))
    gap, t = nearest
    print(f'SPACE_X5_CHECK {len(boxes)} obstacles, nearest {gap:.4f} m at {t:.3f} s')
    if gap < .22:
        raise ValueError('The camera path intersects a saved walking obstacle')


def _preview():
    """Only the background launcher supplies the web poses for this review."""
    import sys
    import tempfile
    import bpy

    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from preview_cameras import aim
    from x5_kit import blender, world

    scene = bpy.context.scene
    source = REPO / 'design/space/scenes/company-original.blend'
    if (not bpy.app.background or REPO != Path.home() / 'Developer/cuberoot.me'
            or Path(bpy.data.filepath).resolve() != source or scene.get('space_asset') != source.stem
            or scene.get('space_contract') != 2):
        raise ValueError('Expected the saved company-original scene on the Pro')
    root = next((o for o in scene.objects if o.get('spaceId') == 'root' and o.get('space_export')), None)
    if root is None or root.get('spaceArchitecture') != 'x5-406':
        raise ValueError('Expected the X5 set in the company scene')
    request = json.loads(sys.argv[sys.argv.index('--') + 1])
    shots = []
    for shot in request['shots']:
        t = shot['seconds']
        eye, target, fov = sample(t)
        if (dist(world(eye), shot['position']) > 1e-8 or dist(world(target), shot['target']) > 1e-8
                or fov != shot['fov']):
            raise ValueError(f'Web and Blender framing diverged at {t} s')
        shots.append((t, blender(eye), blender(target)))
    if request['check']:
        print(f'SPACE_X5_CHECK {len(shots)} matched web camera poses')
        _check_path(root)
        return

    # The set already has preview lights. Add just one unsaved camera.
    lens = bpy.data.cameras.new('X5 walk review')
    camera = bpy.data.objects.new(lens.name, lens)
    camera['space_export'] = False
    scene.collection.objects.link(camera)
    scene.camera = camera
    lens.sensor_fit = 'VERTICAL'
    lens.lens = lens.sensor_height / (2 * tan(radians(FOV_Y) / 2))
    lens.clip_start = .018
    render = scene.render
    render.engine = 'CYCLES'
    render.threads_mode, render.threads = 'FIXED', 2
    scene.cycles.device = 'CPU'
    scene.cycles.samples = request['samples']
    scene.cycles.use_denoising = True
    render.use_persistent_data = len(shots) > 1
    render.use_sequencer = render.use_compositing = False
    render.resolution_x = request['width']
    render.resolution_y = request['width'] * 9 // 16
    render.resolution_percentage = 100
    render.pixel_aspect_x = render.pixel_aspect_y = 1
    render.image_settings.file_format = 'PNG'
    output = REPO / '.tmp/png/space-blender'
    output.mkdir(parents=True, exist_ok=True)
    folder = Path(tempfile.mkdtemp(prefix='x5-walk-', dir=output))
    for index, (t, eye, target) in enumerate(shots):
        aim(camera, eye, target)
        path = folder / f'{index:03}-{t:06.3f}s.png'
        render.filepath = str(path)
        if 'FINISHED' not in bpy.ops.render.render(write_still=True) or not path.is_file():
            raise RuntimeError(f'Could not render X5 camera at {t} s')
        print('SPACE_X5_PREVIEW', path.relative_to(REPO), flush=True)


if __name__ == '__main__':
    _preview()
