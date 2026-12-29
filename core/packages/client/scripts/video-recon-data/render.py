"""Render one take in Blender's Python runtime, or run Magic Stew's unchanged still-image job."""
import json
import math
import random
import subprocess
import sys
from bisect import bisect_right
from contextlib import contextmanager
from pathlib import Path

import bpy
import cv2
import numpy as np
import yaml
from mathutils import Matrix, Vector

support, output = map(Path, sys.argv[1:3])
spec = json.loads((output / "request.json").read_text())
sys.path.insert(0, str(support))
bpy.ops.wm.open_mainfile(filepath=str(support / "synthetic-assets/cube.blend"), load_ui=False, use_scripts=False)
import apply_blender_cube_moves as stew
from rendered_visibility import RenderedVisibility
from sticker_visibility import clear_sticker_support, coverage_at_point
from models import Clock, Puzzle, SimHands, mesh


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, allow_nan=False, indent=2) + "\n")


def scene_setup():
    random.seed(spec["seed"])
    scene = bpy.context.scene
    size = spec["size"]
    stew.configure_render(size, size)
    scene.cycles.samples = spec["samples"]
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.max_bounces = 3
    scene.cycles.seed = spec["seed"] % 2147483647
    scene.render.use_motion_blur = False
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.color_depth = '8'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.exposure = 0
    stew.ensure_hand_assets_loaded()
    # Only the simulator objects should appear in this take. Never save changes to cube.blend.
    for obj in stew.mesh_objects_in_roots(stew.cube_objects() + stew.core_fill_objects()):
        obj.hide_render = True
    bpy.context.view_layer.update()
    hands = stew.hand_objects()
    stew.HAND_RANDOMIZATION_ENABLED = spec["hands"] != "both"
    stew.HAND_ORIGIN_X_ROTATION_DEGREES = (0,)
    grip = stew.randomize_hands(hands, stew.hand_object_states(hands), forced_visibility=spec["hands"])
    if spec["handSource"] == "sim":
        for obj in [*hands.values(), *stew.hand_rig_objects().values()]:
            obj.hide_render = True
        grip = {"visibility": "both", "rig": "HandsRig", "initialGrip": "home"}
    rigs = {k: (rig, rig.matrix_world.copy()) for k, rig in stew.hand_rig_objects().items() if not rig.hide_render}
    skin = [h.name for h in hands.values() if not h.hide_render]

    stew.clear_scene_lights()
    lighting = stew.configure_world_lighting((.32, .52), (4800, 6600))
    lighting["lamps"] = []
    for pos, power, radius in [((-4, -5, 8), 1100, 5), ((4, 3, 5), 690, 4)]:
        light = bpy.data.lights.new("softbox", 'AREA')
        light.energy = power * random.uniform(.85, 1.15)
        lighting["lamps"].append([pos, light.energy, radius])
        light.shape, light.size = 'DISK', radius
        lamp = bpy.data.objects.new("key", light)
        scene.collection.objects.link(lamp)
        lamp.location = pos
        lamp.rotation_euler = (-Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    floor = random.choice(["30405a", "3d5363", "2e403a", "564b43"])
    lighting["floor"] = floor
    mesh("mat", [(-60, -60, -6), (60, -60, -6), (60, 60, -6), (-60, 60, -6)], [(0, 1, 2, 3)], floor)
    cam = stew.get_camera()
    cam.animation_data_clear()
    cam.data.lens, cam.data.sensor_width = 60, 36
    cam.data.shift_x = cam.data.shift_y = 0
    cam.data.dof.use_dof = False
    cam.location = (random.uniform(-4.5, -2.4), -8.1, random.uniform(4.9, 6.7))
    if spec["puzzle"] == "clock":
        cam.location = (-1.2, -8.6, 1.95)
    cam.rotation_mode = 'QUATERNION'
    cam.rotation_quaternion = (-cam.location).to_track_quat('-Z', 'Y')
    bpy.context.view_layer.update()
    projection = cam.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(), x=size, y=size)
    return scene, projection @ cam.matrix_world.inverted(), rigs, skin, grip, lighting


def matrix_rows(m):
    return [[round(x, 7) for x in row] for row in m]


def take_pose(t, step, progress, rigs):
    # Player faces the camera. Three.js +Y points up and +Z points to the player.
    phase = spec["seed"] % 360 * math.pi / 180
    tilt = .085 * math.sin(phase + t * 3.1)
    roll = .09 * math.cos(phase + t * 2.4)
    yaw = .10 * math.sin(t * 2.0 + phase)
    origin = (.11 * math.sin(phase + 4*t), .08 * math.sin(3*t), .065 * math.cos(phase + 4.3*t))
    shared = (Matrix.Translation(origin) @ Matrix.Rotation(roll, 4, 'Y')
              @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Rotation(yaw, 4, 'Z'))
    # The imported poses are for a cube. Add a limited wind-up/release for R/L turns.
    # This is a hand occlusion model, not finger-trick ground truth.
    for name, (rig, home) in rigs.items():
        side = -1 if name == "right-hand" else 1
        token = step["token"].lstrip("0123456789")
        sweep = 0.0
        if token[:1] == ("R" if side < 0 else "L"):
            sweep = side * .39 * math.sin(math.tau * progress) * (-1 if token.endswith("'") else 1)
        grip = Matrix.Translation((-side * .19, 0, -.23)) if spec["puzzle"] == "pyram" else Matrix.Identity(4)
        rig.matrix_world = shared @ grip @ Matrix.Rotation(sweep, 4, 'X') @ home
    basis = Matrix.Rotation(math.pi / 2, 4, 'X')
    if spec["puzzle"] != "clock":
        basis = Matrix.Rotation(math.pi, 4, 'Z') @ basis
    return shared @ basis


def annotate(model, coverage, skin, projection, stem, classes):
    size = spec["size"]
    ids = np.zeros((size, size), dtype=np.uint16)
    for i, name in enumerate(skin):
        ids[coverage[name] >= .5] = 65535 - i
    labels, points = [], []
    for uid, (obj, color, local, normal) in enumerate(model.targets, start=1):
        world = obj.matrix_world @ local
        outward = obj.matrix_world.to_3x3() @ normal
        p = projection @ world.to_4d()
        x, y = (1 + p.x / p.w) * size / 2, (1 - p.y / p.w) * size / 2
        inside = p.w > 0 and 0 <= x < size and 0 <= y < size
        # Ignore the exposed rim of a back-facing sticker. Both ends of a Clock pin share one mesh.
        facing = (bpy.context.scene.camera.location - world).dot(outward) > 0
        mask = coverage[obj.name] if facing else None
        clear, stats = clear_sticker_support(mask)
        visible = 0
        hand = inside and any(coverage_at_point(coverage[name], (x, y)) >= .5 for name in skin)
        if mask is not None:
            ids[mask >= .6] = uid
        if inside and stats["largest_clear_component_pixels"] >= 9:
            visible = 2 if coverage_at_point(mask, (x, y)) >= .6 else 1
            left, top, w, h = cv2.boundingRect(clear)
            right, bottom = max(left + w, x), max(top + h, y)
            left, top = min(left, x), min(top, y)
            labels.append(stew.yolo_pose_line(classes.index(color), (right + left) / 2, (bottom + top) / 2,
                                              right - left, bottom - top, [(x, y, visible)], size, size))
        points.append({"id": uid, "xyz": [round(v, 6) for v in world], "pixel": [round(x, 3), round(y, 3)],
                       "normal": [round(v, 6) for v in outward],
                       "visibility": visible, "handAtPixel": hand, "area": round(stats["visible_area_pixels"], 2)})
    if not cv2.imwrite(str(output / "instances" / (stem + ".png")), ids):
        raise OSError("Could not save instance mask")
    stew.write_yolo_pose(output / "pose" / (stem + ".txt"), labels)
    return points, len(labels)


def encode(count, fps, size):
    tmp = output / "partial.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-n", "-framerate", str(fps),
                    "-start_number", "0", "-i", str(output / "images/%06d.png"),
                    "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(tmp)], check=True)
    probe = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_frames", "-show_streams",
        "-show_entries", "frame=best_effort_timestamp_time:stream=width,height,avg_frame_rate", "-of", "json", str(tmp)]))
    stream = probe["streams"][0]
    timestamps = [float(f["best_effort_timestamp_time"]) for f in probe["frames"]]
    if ((stream["width"], stream["height"]) != (size, size) or len(timestamps) != count
            or any(abs(t - i / fps) > 1e-5 for i, t in enumerate(timestamps))):
        raise ValueError("Encoded video no longer matches frame labels")
    tmp.rename(output / "solve.mp4")
    return {key: stream[key] for key in ("width", "height", "avg_frame_rate")}


@contextmanager
def preview_video(path, fps, width, height):
    tmp = path.with_name("partial-" + path.name)
    cmd = ["ffmpeg", "-v", "error", "-nostdin", "-n", "-f", "rawvideo", "-pix_fmt", "bgr24",
           "-s", f"{width}x{height}", "-framerate", str(fps), "-i", "-", "-c:v", "libx264",
           "-crf", "15", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(tmp)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as encoder:
        yield encoder.stdin
    if encoder.returncode:
        raise ValueError("Could not encode preview")
    tmp.rename(path)


def review_video(fps, size):
    """Draw diagnostics separately so training RGB and label masks stay unaltered."""
    with preview_video(output / "review.mp4", fps, size, size) as video, (output / "frames.jsonl").open() as records:
        for line in records:
            frame = json.loads(line)
            image = cv2.imread(str(output / "images" / f"{frame['frame']:06d}.png"))
            radius = max(2, round(size / 110))
            for target in frame["targets"]:
                if not target["visibility"]:
                    continue
                pixel = tuple(map(round, target["pixel"]))
                direct = target["visibility"] == 2
                cv2.circle(image, pixel, radius, (16, 16, 16), -1 if direct else 3, cv2.LINE_AA)
                cv2.circle(image, pixel, radius-1 if direct else radius, (76, 255, 207) if direct else (255, 248, 243),
                           -1 if direct else 1, cv2.LINE_AA)
            action = frame["move"]
            token = spec["steps"][action]["token"] if action is not None else ""
            text = f"{spec['puzzle']}   {frame['seconds']:.3f}s   {token}"
            for color, shift in [((15, 15, 15), 1), ((255, 255, 255), 0)]:
                cv2.putText(image, text, (size // 30 + shift, size // 14 + shift), cv2.FONT_HERSHEY_SIMPLEX,
                            size / 700, color, 1, cv2.LINE_AA)
            video.write(image.tobytes())


def compare_pair():
    """Accept a pair only when hand-independent scene parameters and labels agree."""
    root = output.parent
    dirs = [root / name for name in ("stew", "sim")]
    a, b = [json.loads((p / "take.json").read_text()) for p in dirs]
    for key in ("seed", "puzzle", "size", "fps", "samples", "frameCount", "worldToClip", "lighting",
                "scramble", "moves", "classes", "targets"):
        if a[key] != b[key]:
            raise ValueError("Mismatched pair: " + key)
    size = a["size"]
    bar = 2 * round(size / 17)
    checked = 0
    with (dirs[0] / "frames.jsonl").open() as left, (dirs[1] / "frames.jsonl").open() as right, \
            preview_video(root / "compare.mp4", a["fps"], 2 * size, size + bar) as video:
        for n, lines in enumerate(zip(left, right, strict=True)):
            one, two = map(json.loads, lines)
            if any(one[k] != two[k] for k in ("frame", "seconds", "move", "progress", "localToWorld", "radians")) or any(
                    x[k] != y[k] for x, y in zip(one["targets"], two["targets"], strict=True)
                    for k in ("id", "xyz", "normal", "pixel")):
                raise ValueError(f"Pair differs at frame {n}")
            image = np.full((size + bar, size * 2, 3), (31, 27, 24), dtype=np.uint8)
            for i, title in enumerate(("Magic Stew", "CubeRoot /sim")):
                x = i * size
                image[bar:, x:x + size] = cv2.imread(str(dirs[i] / "images" / f"{n:06d}.png"))
                cv2.putText(image, title, (x + bar // 3, int(bar * .68)), cv2.FONT_HERSHEY_SIMPLEX,
                            size / 580, (250, 250, 250), 1, cv2.LINE_AA)
            if one["move"] is not None:
                token = a["moves"][one["move"]]["token"]
                cv2.putText(image, token, (size - bar, int(bar * .68)), cv2.FONT_HERSHEY_SIMPLEX,
                            size / 580, (112, 208, 252), 1, cv2.LINE_AA)
            video.write(image.tobytes())
            checked += 1
    if checked != a["frameCount"]:
        raise ValueError("Missing paired frames")
    write_json(root / "pair.json", {"puzzle": a["puzzle"], "seed": a["seed"], "frames": checked,
                                   "sources": [a["handSource"], b["handSource"]], "classes": a["classes"]})
    print(f"Matched {checked} frames: {root / 'compare.mp4'}")


def clip():
    scene, projection, rigs, skin, grip, lighting = scene_setup()
    sim = None
    if spec["handSource"] == "sim":
        sim = SimHands(Path(sys.argv[3]), spec["frameCount"])
        skin = sim.skin
    model = Clock(spec) if spec["puzzle"] == "clock" else Puzzle(spec)
    for action in spec["initial"]:
        model.pose(action, 1, None, commit=True)
    for folder in ("images", "pose", "instances"):
        (output / folder).mkdir()
    fps, length = spec["fps"], spec["framesPerMove"]
    hold = spec["holdFrames"]
    steps = spec["steps"]
    starts = spec.get("starts", [hold + length * i for i in range(len(steps))])
    count = starts[-1] + length + hold + 1
    if spec.get("frameCount", count) != count:
        raise ValueError("Hand and cube timelines disagree")
    classes = sorted({color for _, color, _, _ in model.targets})
    # Make schema mismatches explicit: Magic Stew's nine-class loader must never
    # silently interpret these color IDs as corner or seam categories.
    (output / "data.yaml").write_text(yaml.safe_dump({"names": classes, "pose": "pose", "kpt_shape": [1, 3]}))
    objects = [{"id": i, "object": obj.name, "class": color} for i, (obj, color, _, _) in enumerate(model.targets, start=1)]
    names = {o["object"] for o in objects}.union(skin)
    timeline = [{"token": step["token"], "startFrame": start, "endFrame": start + length,
                 "startSeconds": start / fps, "endSeconds": (start + length) / fps}
                for start, step in zip(starts, steps, strict=True)]
    manifest = {k: spec[k] for k in ("puzzle", "seed", "commit", "size", "fps", "samples", "hands", "handSource", "solved")}
    if "faceConvention" in spec:
        manifest["faceConvention"] = spec["faceConvention"]
    manifest.update({"schema": "cuberoot.synthetic.v1", "classes": classes, "targets": objects,
                     "worldToClip": matrix_rows(projection), "grip": grip, "lighting": lighting,
                     "handIds": {name: 65535-i for i, name in enumerate(skin)}, "frameCount": count,
                     "scramble": [step["token"] for step in spec["initial"]], "moves": timeline})
    write_json(output / "take.json", manifest)
    nlabels = 0
    with RenderedVisibility(scene) as passes, (output / "frames.jsonl").open("x") as out:
        for frame in range(count):
            index = max(0, bisect_right(starts, frame) - 1)
            offset = frame - starts[index]
            if index and offset == 0:
                model.pose(steps[index - 1], 1, None, commit=True)
            step = steps[index]
            u = min(1., max(0., offset / length))
            progress = u * u * (3 - 2 * u)
            t = frame / fps
            world = take_pose(t, step, progress, rigs)
            extra = model.pose(step, progress, world)
            if sim:
                extra["handPose"] = sim.pose(frame, world)
            bpy.context.view_layer.update()
            stem = f"{frame:06d}"
            scene.render.filepath = str(output / "images" / (stem + ".png"))
            bpy.ops.render.render(write_still=True)
            points, n = annotate(model, passes.read(names), skin, projection, stem, classes)
            nlabels += n
            record = {"frame": frame, "seconds": t, "move": index if 0 <= offset < length else None,
                      "progress": progress, "localToWorld": matrix_rows(world),
                      "radians": [s["radians"] * progress for s in step["spins"]], "targets": points, **extra}
            out.write(json.dumps(record, allow_nan=False, separators=(",", ":")) + "\n")
            out.flush()
            print(f"[{frame+1}/{count}] {step['token']} {progress:.2f}  {n} keypoints", flush=True)
    if sim:
        sim.labels.close()
    if not nlabels:
        raise ValueError("No usable keypoint in the take")
    info = encode(count, fps, spec["size"])
    review_video(fps, spec["size"])
    write_json(output / "complete.json", {"frames": count, "labels": nlabels, "video": info})
    if sim and spec.get("paired"):
        compare_pair()


if __name__ == "__main__":
    if spec["mode"] == "stills":
        sys.argv = [str(stew.__file__), "--", "--count", str(spec["count"]), "--seed", str(spec["seed"]),
                    "--output-dir", str(output)]
        stew.main()
    else:
        clip()
