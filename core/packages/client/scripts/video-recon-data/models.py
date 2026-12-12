"""Blender objects driven by CubeRoot moves. Local coordinates follow the simulator."""
import json
import math
from functools import cache

import bpy
import numpy as np
from mathutils import Matrix, Vector
from sticker_palette import srgb_channel_to_linear


@cache
def material(rgb):
    mat = bpy.data.materials.new(rgb)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = [srgb_channel_to_linear(c) for c in bytes.fromhex(rgb)] + [1]
    bsdf.inputs["Roughness"].default_value = 0.36
    return mat


def mesh(name, vertices, faces, color):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.materials.append(material(color))
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    return obj


class SimHands:
    """Reuse each deforming /sim surface across frames, keeping one mask per hand."""
    def __init__(self, directory, frame_count):
        topology = json.loads((directory / "topology.json").read_text())
        self.vertices = np.memmap(directory / "vertices.f32", mode="r", dtype="<f4").reshape(
            frame_count, sum(t["count"] for t in topology), 3)
        self.objects = []
        self.labels = (directory / "poses.jsonl").open()
        self.skin = []
        offset = 0
        for name, hand in zip(("sim-left", "sim-right"), topology, strict=True):
            part = slice(offset, offset + hand["count"])
            offset = part.stop
            # Match /sim's smooth normals across vertices split by UV seams.
            points, source, lookup = np.unique(self.vertices[0, part], axis=0, return_index=True, return_inverse=True)
            faces = lookup.reshape(-1)[hand["faces"]].reshape(-1, 3)
            obj = mesh(name, points.tolist(), faces.tolist(), "d9af94")
            obj.data.materials.append(material("dfad9e"))
            obj.data.polygons.foreach_set("material_index", np.asarray(hand["nails"], dtype=np.int32))
            obj.data.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=bool))
            self.objects.append((obj, source + part.start))
            self.skin.append(obj.name)

    def pose(self, frame, world):
        for obj, part in self.objects:
            obj.data.vertices.foreach_set("co", self.vertices[frame, part].reshape(-1))
            obj.data.update()
            obj.matrix_world = world
        return json.loads(next(self.labels))


def cap_center(vertices, faces):
    """Area-weighted center of the outer cap, independent of corner tessellation."""
    triangles = vertices[faces]
    a, b, c = triangles.transpose(1, 0, 2)
    cross = np.cross(b - a, c - a)
    areas = np.linalg.norm(cross, axis=1)
    # The two parallel caps dominate a thin extruded sticker. Orient the normal outwards.
    normal = np.linalg.eigh(cross.T @ cross)[1][:, -1]
    if normal @ vertices.mean(axis=0) < 0:
        normal = -normal
    depth = vertices @ normal
    top = (depth[faces].min(axis=1) > depth.max() - 1e-4) & (areas > 0)
    if not top.any():
        raise ValueError("Cannot locate the sticker's outer cap")
    center = np.average(triangles[top].mean(axis=1), axis=0, weights=areas[top])
    return Vector(center), Vector(normal)


class Puzzle:
    def __init__(self, request):
        self.objects = []
        self.targets = []
        self.rotations = []
        shapes = [(np.array(s["xyz"]).reshape(-1, 3), np.array(s["indices"]).reshape(-1, 3))
                  for s in request["shapes"]]
        for i, part in enumerate(request["parts"]):
            pos, faces = shapes[part["shape"]]
            home = np.array(part["home"]).reshape(4, 4).T
            vertices = (pos @ home[:3, :3].T + home[:3, 3]) * request["scale"]
            if np.linalg.det(home[:3, :3]) < 0:
                faces = faces[:, ::-1]
            color = part.get("sticker")
            obj = mesh(f"part_{i}", vertices.tolist(), faces.tolist(), color or "17191b")
            self.objects.append(obj)
            self.rotations.append(Matrix.Identity(4))
            if color:
                self.targets.append((obj, color, *cap_center(vertices, faces)))

    def pose(self, step, progress, world, commit=False):
        current = self.rotations.copy()
        for spin in step["spins"]:
            rotation = Matrix.Rotation(progress * spin["radians"], 4, Vector(spin["axis"]))
            for index in spin["objects"]:
                current[index] = rotation @ current[index]
        if commit:
            self.rotations = current
        if world is not None:
            for obj, rot in zip(self.objects, current):
                obj.matrix_world = world @ rot
        return {}


def disc(name, radius, thickness, color, count=48):
    points = [(radius * math.cos(i * math.tau / count), radius * math.sin(i * math.tau / count), z)
              for z in (-thickness / 2, thickness / 2) for i in range(count)]
    faces = [tuple(reversed(range(count))), tuple(range(count, 2 * count))]
    for i in range(count):
        j = (i + 1) % count
        faces.append((i, j, count + j, count + i))
    return mesh(name, points, faces, color)


class Clock:
    """Physical front/back coordinates never change identity when the board flips."""
    def __init__(self, _request):
        self.angles = np.zeros(18)
        self.yaw = 0.0
        self.dials, self.pins, self.targets = [], [], []
        self.root = disc("case", 1.67, 0.21, "172432", 96)
        for side in (0, 1):
            face = Matrix.Rotation(side * math.pi, 4, 'Y')
            for i in range(9):
                x, y = (i % 3 - 1) * 0.82, (1 - i // 3) * 0.82
                base = face @ Matrix.Translation((x, y, 0.12))
                dial = disc("dial", .39, .035, "355795" if side else "87d5f3")
                dial.parent, dial.matrix_basis = self.root, base
                for tick in range(12):
                    mark = disc("hour", .023 if tick % 3 else .036, .008, "142938" if not side else "b8dbeb", 10)
                    mark.parent = dial
                    mark.matrix_basis = Matrix.Rotation(tick * math.pi / 6, 4, 'Z') @ Matrix.Translation((0, .313, .021))
                needle = mesh(f"needle_{side}_{i}", [(-.054, -.036, 0), (.054, -.036, 0),
                              (.044, .205, 0), (0, .27, 0), (-.044, .205, 0)], [(0, 1, 2, 3, 4)], "ffcb31")
                needle.parent = dial
                needle.location.z = .033
                self.dials.append(needle)
                self.targets.append((needle, "needle", Vector((0, .19, 0)), Vector((0, 0, 1))))
        for i in range(4):
            pin = disc(f"pin_{i}", .092, .35, "fbb734")
            pin.parent = self.root
            pin.location = ((2 * (i % 2) - 1) * .41, (1 - 2 * (i // 2)) * .41, 0)
            self.pins.append(pin)
            for side in (1, -1):
                self.targets.append((pin, "pin", Vector((0, 0, .175 * side)), Vector((0, 0, side))))

    def pose(self, step, progress, world, commit=False):
        action = step["clock"]
        yaw = self.yaw + (math.pi * progress if action["flip"] else 0)
        angles = self.angles + 30 * progress * np.array(action["delta"])
        if commit:
            self.angles, self.yaw = angles, yaw
        if world is not None:
            self.root.matrix_world = world @ Matrix.Rotation(yaw, 4, 'Y')
            for obj, angle in zip(self.dials, angles):
                obj.rotation_euler.z = -math.radians(angle)
            for i, pin in enumerate(self.pins):
                pin.location.z = .052 if action["pins"] & (1 << i) else -.052
        return {"dialDegrees": (angles % 360).round(5).tolist(), "yaw": yaw, "frontPins": action["pins"]}
