"""Initial authoring of X5 room 407, in the same metres as the 406 foyer.

Local +x points across the doorway to the plaque, -z into the office, +y up.
The frame is fixed by x5_corridor. Furniture and occluded edges are estimates
from the 31.49 s handheld survey. No capture pixels or personal records.
"""

from pathlib import Path
from math import cos, sin, pi, tau, atan2, exp, radians
from random import Random
import sys, subprocess
import bpy
from mathutils import Vector, Matrix

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from x5_kit import Kit, linear, OFFSET
from x5_plan import PLAN
from x5_chairs import chair_builder

ROOT = HERE.parents[2]
SCENES = HERE.parent / "scenes"
SOURCE = SCENES / "company-407.blend"
REVIEW = ROOT / ".local-data/space/x5-407/review"
CACHE = ROOT / ".tmp/cache/space/407"
JAMB = PLAN["lounge"]["loop"][9]
JAMB_END = PLAN["east"]["loop"][0]
AZ = -atan2(JAMB_END[1] - JAMB[1], JAMB_END[0] - JAMB[0])
ORIGIN = (JAMB[0] + OFFSET[0], 0, JAMB[1] + OFFSET[2])
LEFT, RIGHT, DEPTH, HEIGHT = -0.143, 2.537, 3.94, 2.75
rnd = Random(407)


def world(p):
    x, y, z = p
    return (ORIGIN[0] + cos(AZ) * x + sin(AZ) * z, y, ORIGIN[2] - sin(AZ) * x + cos(AZ) * z)


def xyz(p):
    x, y, z = world(p)
    return Vector((x, -z, y))


def turn(base, a):
    x, y, z = base
    return lambda u, h, v: (x + u * cos(a) + v * sin(a), y + h, z - u * sin(a) + v * cos(a))


def rot(a):
    return (0, a, 0)


class StudioKit(Kit):
    # Furniture stays at its physical size. Translate each run as a unit to
    # register its back edge against the finish of the two X5 corridor walls.
    dx = 0

    def mesh(self, mat, verts, faces, *args, **kwargs):
        if self.dx:
            verts = [(x + self.dx, y, z) for x, y, z in verts]
        return super().mesh(mat, verts, faces, *args, **kwargs)

    def block(self, x1, z1, x2, z2, *args, **kwargs):
        super().block(x1 + self.dx, z1, x2 + self.dx, z2, *args, **kwargs)


def materials():
    global \
        k, \
        m, \
        b, \
        c, \
        e, \
        r, \
        g, \
        hull, \
        metal, \
        dark, \
        white, \
        ink, \
        rubber, \
        paper, \
        cream, \
        silver, \
        grey, \
        scarlet, \
        rose, \
        gold, \
        glass, \
        oak, \
        cloth, \
        green, \
        blue
    # Only append the four packed PBR source materials. Never link either file.
    with bpy.data.libraries.load(str(SCENES / "company-original.blend"), link=False) as (_, lib):
        lib.materials = ["Material_6", "Material_7", "Material_10", "Material_16"]
    k = StudioKit()
    k.module = "studio407"
    m, b, c, e, r, g = k.mat, k.box, k.cyl, k.ell, k.rod, k.group
    hull = m("407 Shell", 0xF3F0EA, 0.88)
    metal = m("407 Gunmetal", 0x424449, 0.4, 0.66)
    dark = m("407 Carbon", 0x212125, 0.47, 0.13)
    white = m("407 Pearl", 0xF7F6F2, 0.43)
    ink = m("407 Black anodised", 0x101115, 0.40, 0.34)
    rubber = m("407 Rubber", 0x171618, 0.82)
    paper = m("407 Stock", 0xF9F6F1, 0.86)
    cream = m("407 Linen", 0xE6DFD2, 0.77)
    silver = m("407 Brushed aluminium", 0xB4B4AE, 0.34, 0.72)
    grey = m("407 Dove grey", 0x939392, 0.6)
    scarlet = m("407 Crimson", 0xC3122E, 0.42)
    rose = m("407 Rose", 0xF991A9, 0.68)
    gold = m("407 Brass", 0xC79842, 0.29, 0.74)
    glass = m("407 Clear glazing", 0xC7DBE5, 0.1, 0.28, alpha=0.068)
    oak = m("407 Oak veneer", 0xE5C1A3, 0.59, texture="wood")
    cloth = m("407 Muslin", 0xF9F7F2, 0.94, texture="fabric")
    green = m("407 Juniper", 0x41664C, 0.79)
    blue = m("407 Indigo", 0x483592, 0.55)
    CACHE.mkdir(exist_ok=True, parents=True)
    subprocess.run(["node", str(HERE / "x5_407_prints.mjs"), str(CACHE)], check=True)
    for key in ("guide", "sign0", "sign1", "plate", "banner", "bund"):
        path = CACHE / (key + ".png") if key != "bund" else REVIEW / "xuhui-window.jpg"
        image = bpy.data.images.load(str(path), check_existing=False)
        image.name = "407 " + key
        image.pack()
        image.filepath_raw = "//" + path.name
        power = 1.32 if key == "bund" else 0
        mat = m("407 " + key, 0xFFFFFF, 0.88, emit=power, print_key=key)
        tree = mat.node_tree
        shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
        tex = tree.nodes.new("ShaderNodeTexImage")
        tex.image = image
        tex.location = (-550, 360)
        tree.links.new(tex.outputs["Color"], shader.inputs["Base Color"])
        if power:
            tree.links.new(tex.outputs["Color"], shader.inputs["Emission Color"])
        k.prints[key] = mat


def panel(key, pos, w, h, a=0):
    t = turn(pos, a)
    k.printed_face(key, [t(i * w / 2, j * h / 2, 0) for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]])


def ring(mat, pos, rad, tube, axis="y", n=32, start=0, end=tau):
    x, y, z = pos

    def pt(a):
        v, w = rad * cos(a), rad * sin(a)
        return (x + v, y, z + w) if axis == "y" else ((x, y + v, z + w) if axis == "x" else (x + v, y + w, z))

    for i in range(n):
        r(mat, pt(start + (end - start) * i / n), pt(start + (end - start) * (i + 1) / n), tube, 8)


def flex(mat, points, radius):
    pts = [Vector(q) for q in points]
    pts = [pts[0], *pts, pts[-1]]
    for i in range(1, len(pts) - 2):
        a, d, f, h = pts[i - 1 : i + 3]
        last = d
        for j in range(1, 7):
            u = j / 6
            cur = (
                2 * d
                + (-a + f) * u
                + (2 * a - 5 * d + 4 * f - h) * u * u
                + (-a + 3 * d - 3 * f + h) * u * u * u
            ) / 2
            r(mat, last, cur, radius, 8)
            last = cur


def grid(mat, nx, ny, fn, flip=False, uv=False):
    verts = [fn(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)]
    faces = []
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            f = (a, a + 1, a + nx + 2, a + nx + 1)
            faces.append(f[::-1] if flip else f)
    k.mesh(
        mat,
        verts,
        faces,
        smooth=True,
        uv=[(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)] if uv else None,
    )


def wall(mat, x, y, z, w, h, d):
    b(mat, (x, y, z), (w, h, d), 0.002)
    k.block(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y - h / 2, y + h / 2)


def shell():
    L, R, D, H = LEFT, RIGHT, DEPTH, HEIGHT
    W = R - L
    mid = (L + R) / 2
    g("407 地毯")
    carpet = m("407 Heather", 0xB7B5B3, 0.985, texture="carpet")
    b(carpet, (mid, -0.049, -D / 2), (W, 0.098, D), surface=True)
    g("407 拍摄侧墙")
    wall(hull, R + 0.021, H / 2, -D / 2, 0.042, H, D)
    g("407 显示器侧墙")
    wall(hull, L - 0.02, H / 2, -1.08, 0.04, H, 2.16)
    g("407 窗柱")
    wall(hull, R - 0.16, H / 2, -D - 0.047, 0.32, H, 0.094)
    g("407 门墙")
    wall(hull, L / 2, H / 2, -0.075, -L, H, 0.055)
    wall(hull, (2.455 + 2.639) / 2, H / 2, 0, 2.639 - 2.455, H, 0.098)
    b(hull, (1.2275, (2.604 + H) / 2, 0.012), (2.455, H - 2.604, 0.118))
    for x, w in ((L + 0.007, 2.16), (R - 0.007, D)):
        g("407 显示器侧墙" if x < 0 else "407 拍摄侧墙")
        b(dark, (x, 0.043, -w / 2), (0.014, 0.086, w))
    g("407 门墙")
    for x, w in ((L / 2, -L), ((2.455 + R) / 2, R - 2.455)):
        b(dark, (x, 0.043, -0.054), (w, 0.086, 0.014))
    g("407 转角落地窗")
    rail = m("407 Satin frame", 0xDDDCD6, 0.37, 0.24)
    liner = m("407 Seal", 0x494A48, 0.61)
    shade = m("407 Blind", 0xB9B9B4, 0.94, texture="fabric")
    # Front on the survey, and the glazed return beside the monitor.
    for p, w, a in [((L, 0, -D), R - 0.32 - L, 0), ((L, 0, -2.16), D - 2.16, pi / 2)]:
        t = turn(p, a)

        def beam(mat, u, h, d, width, height, thick, bevel=0.001):
            b(mat, t(u, h, d), (width, height, thick), bevel, rot(a))

        beam(glass, w / 2, H / 2, -0.043, w, H, 0.006)
        for x in [0, w] + ([1.12] if not a else []):
            beam(liner, x, H / 2, -0.012, 0.079, H, 0.07)
            beam(rail, x, H / 2, 0.02, 0.066, H, 0.115, 0.003)
        for y in (0.047, 0.35, 1.156, 1.97, 2.66):
            beam(liner, w / 2, y, -0.029, w, 0.061, 0.068)
            beam(rail, w / 2, y, 0.026, w, 0.047, 0.106)
        for j, (u, v, drop) in enumerate([(0, 1.11, 0.342), (1.13, w, 0.515)] if not a else [(0, w, 0.25)]):
            beam(shade, (u + v) / 2, H - drop / 2 - 0.034, 0.087, v - u - 0.013, drop, 0.009)
            r(silver, t(u + 0.004, H - drop - 0.036, 0.09), t(v - 0.004, H - drop - 0.036, 0.09), 0.01)
            beam(rail, (u + v) / 2, 2.699, 0.084, v - u, 0.102, 0.166)
        end = 1.11 if not a else w
        for y in (0.368, 0.795, 1.203, 1.607, 2.02, 2.424):
            beam(rail, end / 2, y, 0.118, end, 0.023, 0.225, 0.003)
            beam(silver, end / 2, y - 0.006, 0.231, end, 0.010, 0.005)
        for x in (0.045, end - 0.02):
            beam(rail, x, H / 2, 0.129, 0.03, H, 0.224)
        for side in (0, 1):
            u = end - 0.046 - side * 0.025
            r(cream, t(u, 1.103, 0.151), t(u, 2.66, 0.151), 0.0013, 6)
            for i in range(87):
                e(cream, t(u, 1.104 + i * 0.0178, 0.15), (0.0027, 0.0034, 0.0027), 6)
    k.block(L, -D - 0.06, R - 0.32, -D + 0.075, top=H)
    k.block(L - 0.06, -D, L + 0.083, -2.16, top=H)
    k.block(L, -3.93, 0.974, -3.71, top=H)
    k.block(L, -3.73, L + 0.23, -2.148, top=H)
    g("407 外遮阳格栅")
    for i in range(32):
        b(silver, (L - 0.062, 2.535, -D + 0.082 + i * 0.056), (0.1, 0.011, 0.022))
    for i in range(16):
        b(rail, (mid, 2.535, -D - 0.085 - i * 0.048), (W, 0.017, 0.019))
    for i in range(6):
        b(silver, (L + 0.17 + i * 0.426, 2.55, -D - 0.418), (0.014, 0.025, 0.79))
    # A separate removable cyclorama from the local Space Xuhui waterfront.
    g("407 窗外取景 / 徐汇滨江")

    def bend(u, v):
        a = (u - 0.5) * 3.12 - 0.61
        return (1 + 10 * sin(a), 1 + 15 * (v - 0.5), -2 - 10 * cos(a))

    grid(k.prints["bund"], 84, 1, bend, uv=True)
    # The composite has occupied rooms on both sides. Fit the same skyline
    # directly behind the glass there, with no backdrop across adjacent rooms.
    g("407 窗外近景")
    k.mesh(
        k.prints["bund"],
        [
            (x, y, z)
            for x, z in [(L - 0.065, -2.16), (L - 0.065, -D - 0.08), (R - 0.3, -D - 0.08)]
            for y in (0, H)
        ],
        [(0, 2, 3, 1), (2, 4, 5, 3)],
        uv=[(u, v) for u in (0, 0.326, 0.997) for v in (0.07, 0.95)],
    )
    hall_bounds()
    k.module = "407_ceiling"
    g("407 吊顶")
    b(grey, (mid, H + 0.047, -D / 2), (W, 0.067, D))
    led = m("407 LED", 0xFFF9F1, 0.43, emit=4.4)
    for i in range(5):
        for j in range(6):
            x, z = L + W * (i + 0.5) / 5, -D * (j + 0.5) / 6
            sq = W / 5 - 0.006, D / 6 - 0.006
            b(hull, (x, H + 0.01, z), (sq[0], 0.019, sq[1]), 0.002)
            if (i, j) in [(1, 1), (3, 1), (1, 4), (3, 4)]:
                b(rail, (x, H - 0.003, z), (0.517, 0.011, 0.602), 0.003)
                b(led, (x, H - 0.01, z), (0.493, 0.006, 0.574), 0.004)
                light("LED panel", (x, H - 0.022, z), (x, 0, z), 14, 0.58, 0.58, 0xFFF4E5)
            if (i, j) in [(2, 0), (2, 3)]:
                b(dark, (x, H - 0.004, z), (0.485, 0.012, 0.485))
                for q in range(8):
                    d = 0.47 - 0.049 * q
                    for s in (-1, 1):
                        b(rail, (x + d * s / 2, H - 0.014, z), (0.014, 0.022, d))
                        b(rail, (x, H - 0.014, z + d * s / 2), (d, 0.022, 0.014))
    for y, rad in [(2.742, 0.07), (2.725, 0.058), (2.712, 0.042)]:
        c(white, (0.715, y, -2), rad, 0.017)
    k.module = "studio407"


def entry():
    g("407 黑色门套与玻璃边窗")
    wall(dark, 1.092, 1.302, 0, 0.428, 2.604, 0.099)
    wall(dark, 0.439, 2.539, 0, 0.878, 0.13, 0.096)
    b(ink, (0.015, 1.236, 0), (0.03, 2.472, 0.095))
    b(silver, (0.44, 0.004, 0), (0.866, 0.008, 0.096))
    for x in (1.316, 2.436):
        b(dark, (x, 1.302, 0), (0.038, 2.604, 0.102))
    for y in (0.025, 2.58):
        b(dark, (1.876, y, 0), (1.14, 0.048, 0.102))
    wall(glass, 1.875, 1.298, 0, 1.09, 2.51, 0.008)
    frost = m("407 White film", 0xF0F5F3, 0.8, alpha=0.66)
    b(frost, (1.875, 0.981, -0.013), (1.09, 1.864, 0.006))
    for j in range(33):
        x = 1.38 + rnd.random() * 0.86
        y = 1.15 + rnd.random() * 0.52
        for i in range(4):
            r(
                grey,
                (x + i * 0.012, y, -0.019),
                (x + (i + 1) * 0.012, y + rnd.uniform(-0.021, 0.015), -0.019),
                0.001,
            )
    g("407 门侧窗台")
    b(white, (1.88, 0.997, -0.082), (1.10, 0.042, 0.16), 0.005)
    b(hull, (1.88, 0.859, -0.052), (1.1, 0.25, 0.066), 0.003)
    g("407 黑色门套与玻璃边窗")
    b(silver, (1.094, 1.745, 0.055), (0.26, 0.16, 0.022), 0.006)
    panel("plate", (1.094, 1.745, 0.068), 0.251, 0.15)
    b(ink, (1.094, 1.44, 0.061), (0.153, 0.29, 0.036), 0.012)
    b(m("407 Reader LCD", 0x947BC2, emit=0.42), (1.094, 1.44, 0.081), (0.126, 0.243, 0.003), 0.002)
    e(m("407 LCD insignia", 0xFF8B55, emit=0.55), (1.094, 1.42, 0.084), (0.047, 0.019, 0.003))
    for x in (0.988, 1.119, 1.241):
        b(white, (x, 1.406, -0.063), (0.109, 0.112, 0.022), 0.004)
        b(green if x == 1.241 else paper, (x, 1.406, -0.076), (0.09, 0.093, 0.01), 0.004)
        for y in (1.4, 1.414):
            b(metal, (x, y, -0.083), (0.051, 0.003, 0.001))
    b(white, (1.097, 1.507, -0.054), (0.269, 0.063, 0.012), 0.004)
    for i in range(3):
        b(grey, (1.095, 1.492 + i * 0.012, -0.062), (0.146, 0.003, 0.002))
    for y in (0.224, 1.24, 2.235):
        c(ink, (0.035, y, -0.047), 0.013, 0.102)
    b(silver, (0.71, 2.462, -0.047), (0.249, 0.055, 0.087), 0.005)
    g("407 木门 / 左铰链")
    a = radians(94)
    d = turn((0.038, 0, -0.04), a)
    b(oak, d(0.419, 1.232, 0), (0.839, 2.446, 0.045), 0.003, rot(a))
    for f in (1, -1):
        b(ink, d(0.77, 1.025, 0.028 * f), (0.045, 0.174, 0.014), 0.003, rot(a))
        r(dark, d(0.77, 1.06, 0.032 * f), d(0.77, 1.06, 0.094 * f), 0.014)
        r(dark, d(0.77, 1.06, 0.094 * f), d(0.64, 1.06, 0.094 * f), 0.013, 16)
        r(silver, d(0.77, 0.99, 0.034 * f), d(0.77, 0.99, 0.038 * f), 0.008)
    r(silver, d(0.53, 2.43, 0.022), (0.48, 2.473, -0.054), 0.011)
    k.block(-0.047, -0.883, 0.065, -0.033, top=2.47)
    g("407 采集点展架")
    a = -0.049
    t = turn((1.881, 0, 0.28), a)
    panel("banner", t(0, 1.019, 0.006), 0.852, 1.906, a)
    b(cream, t(0, 1.019, 0), (0.85, 1.905, 0.007), 0.002, rot(a))
    for y in (0.061, 1.975):
        b(silver, t(0, y, 0), (0.88, 0.021, 0.026), 0.005, rot(a))
    b(dark, t(0, 0.032, 0), (0.883, 0.061, 0.095), 0.016, rot(a))
    for x in (-0.306, 0.306):
        b(silver, t(x, 0.007, 0), (0.04, 0.014, 0.324), 0.005, rot(a))
    r(silver, t(0, 0.059, -0.022), t(0, 1.974, -0.022), 0.009)
    k.block(1.44, 0.212, 2.321, 0.348, top=1.994, yaw=a)


def capture_wall():
    g("407 白色摄影背景布")

    # Two corner pins and bias folds radiating towards the weighted hem.
    def drape(u, v):
        s = 1 - v
        curl = (0.034 * sin(7 * u + 4 * s) + 0.008 * cos(28 * u + s * 7) + 0.003 * cos(77 * u + 8 * s)) * s
        a = atan2(s + 0.03, u + 0.025)
        f = atan2(s + 0.03, 1 - u + 0.025)
        ripple = 0.033 * (sin(19 * a) * exp(-2.5 * u) + sin(18 * f) * exp(-2.5 * (1 - u))) * exp(-0.95 * s)
        return (
            2.832 + curl + ripple - 0.017 * cos(u * 24) * s,
            2.447 - 2.39 * s - (0.11 + 0.026 * sin(u * 5)) * sin(pi * u) * v**3 + 0.02 * sin(12 * u) * s**3,
            -3.313 + 2.224 * u + 0.053 * s * sin(5 * u + 3 * s),
        )

    grid(cloth, 100, 78, drape)
    for edge in (0, 1):
        q = drape(edge, 1)
        r(dark, q, (RIGHT - k.dx, q[1], q[2]), 0.003)
        e(dark, q, (0.012, 0.012, 0.012))
        for j in range(56):
            r(cream, drape(edge, j / 56), drape(edge, (j + 1) / 56), 0.003)
    k.block(2.788, -3.37, RIGHT - k.dx, -1.07, top=2.46)
    g("407 黑色反光板与衬板")
    b(hull, (2.817, 1.108, -1.102), (0.042, 2.215, 1.378), 0.019, (0, 0, -0.035))
    b(
        m("407 Light flag", 0x111115, 0.98, texture="fabric"),
        (2.753, 1, -1.103),
        (0.041, 1.995, 1.378),
        0.02,
        (0, 0, -0.041),
    )
    k.block(2.686, -1.807, 2.88, -0.403, top=2.245)
    b(scarlet, (2.276, 0.0016, -2.061), (0.125, 0.003, 0.033))


def softbox(name, x, z, y, a, tilt, phase):
    g(name)
    # 16 panel parabolic modifier, recessed front lip, radial battens and diffusion silk.
    base = Vector((x, y, z))
    axis = Vector((cos(a) * cos(tilt), -sin(tilt), sin(a) * cos(tilt)))
    side = Vector((-sin(a), 0, cos(a)))
    up = side.cross(axis)

    def at(d, u=0, v=0):
        return tuple(base + d * axis + u * side + v * up)

    def p(d, rad, i):
        t = (i + 0.5) * tau / 16
        return at(d, rad * cos(t), rad * sin(t))

    clothblack = m("407 Black ripstop", 0x19191D, 0.91, texture="fabric")
    rib = m("407 Tension ribs", 0x404045, 0.62)
    diffuser = m("407 Diffusion silk", 0xFFF8EC, 0.93, emit=0.19, texture="fabric")
    for y0, y1, rr in [(0.04, 0.905, 0.016), (0.86, 1.48, 0.013), (1.42, y - 0.12, 0.01)]:
        c(dark, (x, (y0 + y1) / 2, z), rr, y1 - y0)
    for height in (0.12, 0.29, 0.86, 1.42, y - 0.141):
        c(rubber, (x, height, z), 0.026, 0.058)
        r(ink, (x, height, z), (x + 0.054, height, z), 0.006)
        c(scarlet if height == 0.86 else dark, (x + 0.05, height, z), 0.009, 0.034)
    for i in range(3):
        dx, dz = cos(phase + tau * i / 3), sin(phase + tau * i / 3)
        foot = (x + 0.447 * dx, 0.019, z + 0.447 * dz)
        r(dark, (x, 0.292, z), foot, 0.011)
        r(metal, (x, 0.096, z), (x + 0.238 * dx, 0.147, z + 0.238 * dz), 0.007)
        r(rubber, foot, (x + 0.39 * dx, 0.052, z + 0.39 * dz), 0.014)
        e(rubber, foot, (0.016, 0.017, 0.016))
    c(ink, (x, y - 0.115, z), 0.018, 0.082)
    for s in (-1, 1):
        r(dark, at(-0.027, 0, -0.153), at(-0.028, s * 0.055, -0.107), 0.009)
        r(dark, at(-0.028, s * 0.055, -0.107), at(-0.028, s * 0.055, 0), 0.01)
        r(metal, at(-0.028, s * 0.041, 0), at(-0.028, s * 0.072, 0), 0.017)
    r(dark, at(-0.209), at(0.08), 0.056, 28)
    r(scarlet, at(-0.175), at(0.01), 0.057, 28)
    r(ink, at(-0.214), at(-0.204), 0.061, 28)
    r(silver, at(0.051), at(0.073), 0.081, 32)
    for j in range(12):
        r(dark, at(-0.161 + j * 0.012), at(-0.158 + j * 0.012), 0.0575, 24)
    rings = [
        (0.067, 0.075),
        (0.099, 0.136),
        (0.158, 0.224),
        (0.263, 0.317),
        (0.403, 0.401),
        (0.54, 0.454),
        (0.604, 0.462),
    ]
    for i in range(16):
        for (d, v), (d2, v2) in zip(rings, rings[1:]):
            k.mesh(
                clothblack,
                [p(d, v, i), p(d, v, i + 1), p(d2, v2, i + 1), p(d2, v2, i)],
                [(0, 1, 2, 3)],
                smooth=True,
            )
            r(rib, p(d, v, i), p(d2, v2, i), 0.0044, 8)
        r(dark, p(0.604, 0.462, i), p(0.604, 0.462, i + 1), 0.01)
        e(ink, p(0.604, 0.462, i), (0.012, 0.011, 0.012), 8)
    n = 112
    verts = [at(0.567)]
    faces = []
    for j in range(1, 19):
        u = j / 18
        for i in range(n):
            phi = (i + 3.5) * tau / n
            rad = 0.456 * u * cos(pi / 16) / cos(((i % 7) - 3.5) * tau / n)
            ripple = (
                0.0025 * sin(phi * 26 + 3 * sin(5 * phi) + u * 6) * u + 0.0018 * sin(phi * 55 + 17 * u) * u * u
            )
            verts.append(at(0.567 + 0.026 * u * u + ripple, rad * cos(phi), rad * sin(phi)))
        for i in range(n):
            b0 = 1 + (j - 1) * n + i
            b1 = 1 + (j - 1) * n + (i + 1) % n
            faces.append((0, b1, b0) if j == 1 else (b0 - n, b1 - n, b1, b0))
    k.mesh(diffuser, verts, faces, smooth=True)
    for d in (0.597, 0.603):
        for i in range(16):
            r(ink, p(d, 0.455, i), p(d, 0.455, i + 1), 0.006)
    flex(
        ink,
        [
            at(-0.19, 0, -0.032),
            (x - 0.044, y - 0.233, z + 0.056),
            (x + 0.041, 0.79, z + 0.032),
            (x + 0.023, 0.196, z + 0.009),
            (x + 0.055, 0.012, z + 0.057),
        ],
        0.0036,
    )
    r(ink, (x, 0.292, z), (x + 0.066, 0.258, z + 0.034), 0.005)
    for i in range(4):
        ring(rubber, (x + 0.057, 0.162 + 0.017 * i, z + 0.034), 0.092, 0.004, axis="z", n=20)
    k.block(x - 0.10, z - 0.10, x + 0.10, z + 0.10, top=y)
    tip = at(0.36)
    k.block(tip[0] - 0.25, tip[2] - 0.31, tip[0] + 0.25, tip[2] + 0.31, y - 0.43, y + 0.43, yaw=-a)


def desk(label, x, z, w, d):
    g(label)
    top = m("407 Desk laminate", 0xF4F0E9, 0.46)
    steel = m("407 Square tube", 0x797A7B, 0.36, 0.46)
    b(top, (x, 0.737, z), (w, 0.036, d), 0.004, surface=True)
    b(cream, (x, 0.718, z), (w - 0.005, 0.005, d - 0.005), 0.002)
    for s in (-1, 1):
        b(steel, (x, 0.693, z + s * (d / 2 - 0.067)), (w - 0.096, 0.046, 0.026), 0.002)
        b(steel, (x + s * (w / 2 - 0.056), 0.694, z), (0.026, 0.05, d - 0.095), 0.002)
        for f in (-1, 1):
            u, v = x + s * (w / 2 - 0.051), z + f * (d / 2 - 0.051)
            b(steel, (u, 0.368, v), (0.042, 0.695, 0.042), 0.002)
            c(rubber, (u, 0.012, v), 0.018, 0.024)
            c(silver, (u, 0.023, v), 0.015, 0.011)
    b(silver, (x, 0.616, z), (w * 0.63, 0.025, 0.147), 0.005)
    for i in range(9):
        b(dark, (x - 0.025 * 4 + 0.025 * i, 0.636, z), (0.014, 0.016, 0.097), 0.002)
    k.block(x - w / 2, z - d / 2, x + w / 2, z + d / 2, top=0.755)


def chairs():
    build = chair_builder(k)
    for i, (x, z, a, name) in enumerate(
        [(0.844, -2.376, 86, "剪辑椅"), (1.617, -2.838, -9, "靠窗椅"), (1.582, -1.006, 189, "门边椅")]
    ):
        g("407 " + name)
        build(x, z, a, 6 * i - 5, aisle=True, covered=i != 0, recline=3)
        if i:
            t = turn((x, 0, z), radians(a))
            wool = m(
                "407 Oat plaid" if i == 1 else "407 Pearl blanket",
                0xDEBB99 if i == 1 else 0xE3DED1,
                0.98,
                texture="fabric",
            )
            trim = m(
                "407 Plaid stripes" if i == 1 else "407 Fleece hem", 0x957457 if i == 1 else 0xC0B5A6, 0.87
            )

            # Extend the 406 throw over both sides of the chair with a longer free hem.
            def hanging(u, v):
                q = u * 2 - 1
                side = 0.278 * q + 0.02 * sin(v * 5 + u * 7) * v
                y = 0.986 - (0.414 if i == 1 else 0.591) * v - 0.091 * q * q + 0.031 * sin(u * 6 + 2) * v
                deep = 0.312 - 0.058 * q * q + 0.036 * sin(u * 21 + 1.52 * v) + 0.014 * cos(u * 47 + 2.5 * v)
                return t(side, y, deep)

            grid(wool, 52, 23, hanging, True)
            grid(
                wool,
                52,
                10,
                lambda u, v: tuple(
                    Vector(hanging(u, 0)).lerp(
                        Vector(t((u - 0.5) * 0.54, 0.851 - 0.078 * (u * 2 - 1) ** 2, 0.132)), v
                    )
                    + Vector((0, 0.061 * sin(pi * v), 0))
                ),
            )
            for at in [0.17, 0.2, 0.478, 0.51, 0.8, 0.83] if i == 1 else [0.94, 0.965]:
                for j in range(52):
                    r(trim, hanging(j / 52, at), hanging((j + 1) / 52, at), 0.0034)
            if i == 1:
                for q in (0.04, 0.41, 0.44, 0.8, 0.83):
                    for j in range(24):
                        r(trim, hanging(q, j / 24), hanging(q, (j + 1) / 24), 0.004)
    for (_, _, mat, _), batch in k.batches.items():
        if "sage throw" in mat.name:
            col = (*linear(0xE5D8BE), 1)
            mat.diffuse_color = col
            mix = next(n for n in mat.node_tree.nodes if n.type == "MIX")
            next(i for i in mix.inputs if i.identifier == "B_Color").default_value = col
            break


def book(x, y, z, w, h, d, cover):
    for s in (-1, 1):
        b(cover, (x + s * w * 0.47, y + h * 0.5, z), (0.002, h, d), 0.001)
    b(cream, (x, y + h * 0.49, z), (w - 0.003, h - 0.004, d - 0.003), 0.001)
    b(cover, (x, y + h * 0.5, z + d * 0.5), (w, h, 0.004), 0.001)
    for cut in (0.18, 0.72, 0.78):
        b(gold, (x, y + cut * h, z + d * 0.5 + 0.0024), (w * 0.75, 0.003, 0.001))


def mascot(x, y, z, scale, head, shirt, ang=0, ears=True):
    ss = scale
    at = turn((x, y, z), ang)

    def ball(mat, u, v, d, w, h, l):
        e(mat, at(u * ss, v * ss, d * ss), (w * ss, h * ss, l * ss), 16, rot(ang))

    for sign in (-1, 1):
        ball(head, 0.191 * sign, 0.113, 0, 0.124, 0.113, 0.152)
        ball(shirt, 0.333 * sign, 0.341, 0.003, 0.111, 0.142, 0.106)
        if ears:
            ball(head, 0.245 * sign, 0.895, 0, 0.133, 0.132, 0.119)
            ball(rose, 0.252 * sign, 0.895, 0.095, 0.076, 0.072, 0.019)
    ball(shirt, 0, 0.331, 0, 0.338, 0.25, 0.238)
    ball(head, 0, 0.691, 0, 0.385, 0.329, 0.31)
    for f in (-1, 1):
        ball(ink, 0.112 * f, 0.705, 0.298, 0.023, 0.031, 0.019)
        ball(rose, 0.199 * f, 0.633, 0.261, 0.052, 0.022, 0.012)
    ball(cream, 0, 0.61, 0.306, 0.094, 0.052, 0.023)
    ball(dark, 0, 0.637, 0.324, 0.028, 0.018, 0.012)


def shelves():
    g("407 窗台书与玩偶")
    k.dx = 0.273
    for j in range(7):
        h = rnd.uniform(0.16, 0.268)
        book(
            -0.277 + j * 0.041,
            0.808,
            -3.781,
            0.038,
            h,
            rnd.uniform(0.105, 0.166),
            [dark, paper, scarlet, green, blue, cream][j % 6],
        )
    b(cream, (0.271, 0.867, -3.811), (0.148, 0.116, 0.139), 0.005)
    for i in range(4):
        b(gold, (0.243 + i * 0.014, 0.872, -3.739), (0.003, 0.051, 0.002), rot=(0, 0, -0.48))
    k.dx = -0.245
    b(ink, (0.654, 0.814, -3.8), (0.14, 0.01, 0.068), 0.004, rot(0.17))
    mascot(1.134, 0.808, -3.79, 0.26, cream, scarlet, 0.12, False)
    e(white, (1.002, 1.395, -3.805), (0.23, 0.18, 0.138), 40)
    e(ink, (1.015, 1.369, -3.68), (0.108, 0.065, 0.023), 20)
    e(scarlet, (1.015, 1.354, -3.665), (0.091, 0.043, 0.012), 24)
    for i in (-1, 1):
        e(ink, (1.01 + i * 0.095, 1.442, -3.685), (0.012, 0.023, 0.014))
        e(rose, (1.01 + i * 0.144, 1.404, -3.701), (0.029, 0.012, 0.014))
    k.dx = 0.273
    passport = m("407 Certificate", 0x471626, 0.66)
    b(passport, (-0.233, 1.338, -3.791), (0.16, 0.245, 0.031), 0.005)
    b(gold, (-0.233, 1.231, -3.771), (0.156, 0.012, 0.008))
    for j in range(3):
        b(gold, (-0.233, 1.36 + 0.009 * j, -3.774), (0.081 - 0.018 * j, 0.003, 0.004))
    c(cream, (-0.064, 1.276, -3.778), 0.043, 0.117)
    c(white, (-0.064, 1.378, -3.778), 0.043, 0.093, 28, 0.019)
    c(cream, (-0.064, 1.438, -3.778), 0.019, 0.04)
    e(scarlet, (0.034, 1.254, -3.779), (0.035, 0.035, 0.035))
    k.dx = -0.04
    for j in range(6):
        x = 0.312 + j * 0.059
        yellow = m("407 Marigold", 0xE8AE43, 0.54)
        e(yellow, (x, 1.237, -3.77), (0.023, 0.019, 0.031))
        e(yellow, (x, 1.259, -3.749), (0.018, 0.018, 0.018))
        e(rose, (x, 1.257, -3.733), (0.011, 0.005, 0.008))
        e(ink, (x - 0.007, 1.263, -3.734), (0.002, 0.002, 0.002), 8)
    for num, (x, w) in enumerate([(0.206, 0.458), (0.695, 0.497)]):
        b(paper, (x, 1.721, -3.8), (w, 0.204, 0.012), 0.006)
        panel("sign" + str(num), (x, 1.721, -3.793), w, 0.2)
        for j in range(6):
            e(cream, (x + w * (j - 2.5) / 7, 1.82, -3.805), (0.043, 0.021 + 0.012 * cos(j * 2), 0.006))
    k.dx = 0.273
    g("407 窗台展示")
    for i in range(2):
        for j in range(6):
            b(
                blue if i else grey,
                (-0.226, 1.676 + i * 0.066, -2.814 - j * 0.061),
                (0.002, 0.034, 0.046),
                0.001,
            )
    b(white, (-0.234, 1.716, -2.963), (0.012, 0.191, 0.512), 0.005)
    b(ink, (-0.293, 1.302, -2.404), (0.035, 0.184, 0.157), 0.005)
    b(metal, (-0.273, 1.302, -2.404), (0.012, 0.153, 0.13))
    e(green, (-0.26, 1.318, -2.395), (0.007, 0.051, 0.034))
    b(white, (-0.306, 1.334, -2.815), (0.018, 0.228, 0.515), 0.004)
    panel("guide", (-0.295, 1.334, -2.815), 0.511, 0.225, pi / 2)
    mascot(-0.26, 1.217, -3.168, 0.179, cream, scarlet, pi / 2)
    mascot(-0.25, 1.217, -3.017, 0.127, yellow, rose, pi / 2)
    c(cream, (-0.299, 1.244, -3.461), 0.049, 0.055)
    c(gold, (-0.299, 1.273, -3.461), 0.05, 0.003)
    b(scarlet, (-0.264, 1.25, -2.529), (0.06, 0.061, 0.09), 0.005)
    for j in range(9):
        e(
            green,
            (
                -0.26 + rnd.uniform(-0.024, 0.02),
                1.359 + rnd.uniform(-0.055, 0.075),
                -2.535 + rnd.uniform(-0.034, 0.03),
            ),
            (0.019, 0.052, 0.036),
            10,
            (j, 0.3, 0),
        )
    k.dx = -0.177
    g("407 窗脚收纳与线圈")
    b(m("407 Gift bag", 0xA60A28, 0.67), (0.959, 0.162, -3.79), (0.255, 0.324, 0.132), 0.006)
    for v in (-3.734, -3.834):
        ring(gold, (0.96, 0.323, v), 0.062, 0.003, "z", 16, 0, pi)
    for i in range(6):
        b(
            paper if i % 2 else grey,
            (0.387, 0.021 + i * 0.031, -3.791),
            (0.462, 0.03, 0.23),
            0.003,
            rot(0.034 * i),
        )
    k.dx = 0
    for i in range(5):
        ring(rubber, (1.089 + 0.009 * i, 0.005 + 0.003 * i, -3.388 + 0.013 * i), 0.125 + 0.006 * i, 0.0031)
    b(scarlet, (1.138, 0.028, -3.322), (0.024, 0.009, 0.095), 0.003, rot(0.35))
    flex(
        ink,
        [(1.098, 0.008, -3.33), (0.992, 0.012, -3.289), (0.869, 0.005, -3.08), (0.75, 0.008, -3.146)],
        0.004,
    )
    k.dx = 0.273
    for j in range(5):
        x = -0.361 + 0.023 * j
        kraft = m("407 Kraft", 0xB68960, 0.87)
        b(kraft, (x, 0.207, -1.369), (0.018, 0.411, 0.324), 0.002)
        b(cream, (x + 0.009, 0.326, -1.354), (0.003, 0.037, 0.075))
        ring(kraft, (x, 0.408, -1.368), 0.073, 0.003, "x", 16, -pi / 2, pi / 2)

    for f in (-1, 1):
        x = -0.312 + 0.052 * f
        e(m("407 Suede", 0xDAAC95), (x, 0.013, -1.022), (0.049, 0.014, 0.108))
        e(cream, (x, 0.037, -1.067), (0.052, 0.034, 0.059))
    k.dx = 0


def light(name, pos, aim, power, width, height, color):
    l = bpy.data.lights.new(name, "AREA")
    l.shape = "RECTANGLE"
    l.size = width
    l.size_y = height
    l.energy = power
    l.color = linear(color)
    obj = bpy.data.objects.new(name, l)
    rig.objects.link(obj)
    obj.location = xyz(pos)
    obj.rotation_euler = (xyz(aim) - obj.location).to_track_quat("-Z", "Y").to_euler()
    k.light(world(pos), world(aim), width, height, power / (width * height), color)
    # Kit.light works in unshifted X5 coordinates.
    k.lights[-1]["position"] = world(pos)


def camera(name, pos, aim, lens, ortho=0):
    cam = bpy.data.cameras.new(name)
    ob = bpy.data.objects.new(name, cam)
    rig.objects.link(ob)
    cam.lens = lens
    cam.clip_start = 0.012
    cam.clip_end = 90
    cam.display_size = 0.18
    if ortho:
        cam.type = "ORTHO"
        cam.ortho_scale = ortho
    ob.location = xyz(pos)
    ob.rotation_euler = (xyz(aim) - ob.location).to_track_quat("-Z", "Y").to_euler()
    return ob


def place_objects(room, root, roof):
    # Kit batches are stored in X5 metres. Move editable origins to each
    # prop's base; door and tripods have dedicated centres of rotation.
    offset = Vector((OFFSET[0], -OFFSET[2], 0))
    for box in k.obstacles:
        x = (box["minX"] + box["maxX"]) / 2 - OFFSET[0]
        z = (box["minZ"] + box["maxZ"]) / 2 - OFFSET[2]
        w, d = (box["maxX"] - box["minX"]) / 2, (box["maxZ"] - box["minZ"]) / 2
        u, _, v = world((x, 0, z))
        box.update(minX=u - w, maxX=u + w, minZ=v - d, maxZ=v + d, yaw=AZ + box.get("yaw", 0))
    k.emit(room, root, roof)
    bpy.context.view_layer.update()
    # The 406 carpet is darker than the cool grey 407 tiles. Keep its microstructure.
    for mat in k.materials.values():
        if mat.name in (
            "X5 407 Heather",
            "X5 407 Muslin",
            "X5 407 Diffusion silk",
            "X5 407 Blind",
            "X5 407 Oat plaid",
            "X5 407 Pearl blanket",
            "X5 Chair sage throw",
        ):
            mix = next(n for n in mat.node_tree.nodes if n.type == "MIX")
            mix.blend_type = "MIX"
            mix.inputs[0].default_value = 0.335 if "Heather" in mat.name else 0.77
    pivots = {
        "407 木门 / 左铰链": (0.038, 0.04, 0),
        "407 主灯 / 窗口": (0.905, 3.075, 0),
        "407 补灯 / 门边": (0.843, 0.508, 0),
    }
    for group in list(room.objects):
        if group.parent not in (root, roof):
            continue
        if group == roof:
            continue
        children = list(group.children)
        if not children:
            continue
        corners = [Vector(v) - offset for ch in children for v in ch.bound_box]
        pivot = Vector([(max(q[i] for q in corners) + min(q[i] for q in corners)) / 2 for i in range(3)])
        pivot.z = min(q.z for q in corners)
        title = group.name.removeprefix("X5 | ")
        group.location = pivots.get(title, pivot)
        group.empty_display_size = 0.046
        group["spaceId"] = "root/407/" + title
        for ch in children:
            ch.data.transform(Matrix.Translation(-offset - group.location))
            ch["spaceId"] = ch["spaceId"].replace("/x5/", "/407/")
            if "窗外" in title or "Clear glazing" in ch.name or "White film" in ch.name:
                ch.visible_shadow = False
            if "取景" in title:
                ch.visible_diffuse = False
                ch.visible_glossy = False
    root.location = xyz((0, 0, 0))
    root.rotation_euler.z = AZ
    root["spaceArchitecture"] = "x5-407"
    root["reference"] = "IMG_4283.MOV | 00:00 to 00:31.49 | estimated metres"
    root["surveyLoop"] = [world((x, 0, z)) for x, z in [(LEFT, -DEPTH), (RIGHT, -DEPTH), (RIGHT, 0), (LEFT, 0)]]
    root["entryWidth"] = 0.878


def hall_preview():
    # Only context for the door shots. Keep outside the room export tree.
    import x5_table, x5_pods, x5_sofa

    context = Kit()
    for name, module in [("table", x5_table), ("pods", x5_pods), ("sofa", x5_sofa)]:
        context.module = name
        context.group("407 参照 / " + name)
        module.build(context)
    group = bpy.data.objects.new("407 | X5 lounge", None)
    hall.objects.link(group)
    context.emit(hall, group, group)
    for obj in hall.objects:
        for key in list(obj.keys()):
            if key.startswith("space"):
                del obj[key]
    group.empty_display_size = 0.1


def hall_bounds():
    g("407 门外木地板")
    b(
        m("407 Hall parquet", 0xEDCBA5, 0.51, texture="parquet"),
        (0.7, -0.035, 4.5),
        (14.4, 0.07, 9),
        surface=True,
    )
    b(hull, (1, 1.67, 9.03), (15, 3.4, 0.1))
    b(dark, (0.8, 3.417, 4.5), (14.4, 0.064, 9))
    b(hull, (1.233, 3.079, 0.006), (3.52, 0.668, 0.127))
    b(hull, (5.436, 1.693, 0), (4.99, 3.4, 0.12))
    b(hull, (-0.514, 1.701, -0.049), (0.125, 3.402, 0.238), 0.056)
    b(hull, (-3.528, 1.692, -0.88), (6.04, 3.394, 0.116))
    b(hull, (-0.515, 1.703, -0.486), (0.118, 3.406, 0.721))
    b(metal, (-3.53, 0.001, -0.401), (6.05, 0.004, 0.85))
    for j in range(6):
        x = -1.075 - j * 0.983
        b(ink, (x, 1.315, -0.805), (0.987, 2.625, 0.016))
        b(m("407 Hall panes", 0x75787B, 0.14, 0.56), (x, 1.349, -0.795), (0.949, 2.503, 0.024))
        for i in range(9):
            e(cream, (x - 0.413 + i * 0.103, 1.335, -0.78), (0.011, 0.011, 0.001), 8)
    surface = m("407 Hall disk", 0xFFECD5, 0.51, emit=5.9)
    for z in (0.678, 3.67, 6.79):
        b(dark, (0.1, 3.208, z), (12, 0.118, 0.118))
        for x in (-4.108, -1.206, 1.534, 4.296):
            c(metal, (x, 3.118, z), 0.128, 0.182)
            c(surface, (x, 3.026, z), 0.107, 0.005)
    for i in range(10):
        x = -5 + i * 1.025
        r(metal, (x, 3.295, 0), (x, 3.295, 9), 0.031)
    b(hull, (3.324, 1.667, 4.427), (0.095, 3.333, 8.842))
    for i in range(7):
        b(oak, (3.269, 1.54, 0.918 + i * 1.113), (0.041, 3.081, 1.107), 0.002)
    light("Lounge", (0.06, 3.09, 4.067), (0.12, 0.14, 3.617), 289, 4.746, 4.37, 0xFFEDDA)


def organize(room, root):
    # Linked by parenting, split also by collection so hiding a wall is one click.
    walls = {"407 显示器侧墙", "407 门墙", "407 木门 / 左铰链", "407 黑色门套与玻璃边窗", "407 采集点展架"}
    layers = {}
    for ob in list(room.objects):
        if ob == root:
            continue
        group = ob.parent if ob.type == "MESH" else ob
        name = group.name.removeprefix("X5 | ")
        if name == "407 门外木地板":
            to = hall
            for key in list(ob.keys()):
                if key.startswith("space"):
                    del ob[key]
        else:
            if name == "407 窗外近景":
                section = "08 | 网站窗外"
            elif name in walls:
                section = "02 | 入口和左墙"
            elif name in ("407 外遮阳格栅", "407 吊顶", "407 | Ceiling"):
                section = "01 | 吊顶与外格栅"
            elif name.startswith("407 窗外取景"):
                section = "03 | 窗外背景"
            elif any(w in name for w in ["灯 /", "摄影", "反光板"]):
                section = "04 | 采集设备"
            elif any(w in name for w in ["地毯", "侧墙", "窗柱", "落地窗"]):
                section = "05 | 结构和窗架"
            elif "椅" in name:
                section = "06 | 转椅"
            else:
                section = "07 | 工位和陈设"
            if section not in layers:
                layers[section] = bpy.data.collections.new(section)
                room.children.link(layers[section])
            to = layers[section]
        to.objects.link(ob)
        room.objects.unlink(ob)
    layers["08 | 网站窗外"].hide_render = True
    layers["08 | 网站窗外"].hide_viewport = True
    root["spaceSurfaces"] = [o["spaceId"] for o in room.all_objects if o.get("spaceSurface")]


def cutaway(scene, enabled):
    for co in bpy.data.collections:
        if co.name.startswith(("01 |", "02 |", "03 |", "407 | 公区")):
            co.hide_render = enabled
    scene.render.resolution_y = 1920 if enabled else 1080
    scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (
        (0.92, 0.868, 0.8, 1) if enabled else (0.75, 0.842, 1, 1)
    )
    scene.world.node_tree.nodes.get("Background").inputs[1].default_value = 0.82 if enabled else 0.38


def new_scene():
    global rig, hall
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "X5 407 | MiraFans"
    scene.unit_settings.system = "METRIC"
    scene["space_asset"] = "company-407"
    scene["space_schema"] = 1
    scene["space_contract"] = 2
    room = bpy.data.collections.new("AUTHORING")
    preview = bpy.data.collections.new("PREVIEW")
    hall = bpy.data.collections.new("407 | 公区参照")
    rig = bpy.data.collections.new("407 | 灯光与相机")
    for co in (room, preview):
        scene.collection.children.link(co)
    for co in (rig, hall):
        preview.children.link(co)
    root = bpy.data.objects.new("X5 | 407", None)
    roof = bpy.data.objects.new("407 | Ceiling", None)
    for ob, identity in [(root, "root"), (roof, "root/roof")]:
        room.objects.link(ob)
        ob["space_export"] = True
        ob["spaceId"] = identity
        ob.empty_display_size = 0.08
    roof.parent = root
    roof["spaceRole"] = "roof"
    materials()
    shell()
    entry()
    k.dx = -0.403
    capture_wall()
    k.dx = 0
    desk("407 主工位", 0.253, -2.494, 0.68, 1.52)
    desk("407 靠窗桌", 1.653, -3.477, 1.336, 0.677)
    desk("407 门边桌", 1.62, -0.409, 1.36, 0.678)
    chairs()
    shelves()
    softbox("407 主灯 / 窗口", 0.905, -3.075, 1.815, 0.418, 0.062, 1.45)
    softbox("407 补灯 / 门边", 0.843, -0.508, 1.918, -0.812, 0.123, 2.28)
    props()
    light("Window", (1.27, 1.72, -4.16), (0.89, 0.94, -1), 112, 3.04, 2.41, 0xE6F3FF)
    light("Return", (-0.595, 1.63, -3.038), (0.79, 0.9, -2.14), 65, 1.46, 2.35, 0xF3F8FF)
    light("Hall", (0.65, 2.91, 1.26), (1.11, 0.6, 0.01), 104, 2.18, 1.21, 0xFFE5C7)
    place_objects(room, root, roof)
    camera("407 A | Entry", (0.441, 1.472, -1.022), (1.123, 1.115, -2.89), 14.6)
    camera("407 B | Window", (1.453, 1.463, -1.514), (0.207, 1.162, -2.921), 20)
    camera("407 C | Reverse", (1.144, 1.442, -2.15), (1.332, 1.283, -0.051), 15.5)
    camera("407 D | Backdrop", (0.389, 1.519, -1.541), (2.916, 1.12, -2.046), 16)
    camera("407 E | Hall", (-0.503, 1.547, 2.973), (1.191, 1.339, 0.001), 25)
    camera("407 F | Setup", (0.415, 2.109, -0.445), (1.142, 0.959, -2.469), 15.2)
    camera("407 G | Plan", (1.2, 7, -1.82), (1.2, 0, -1.82), 28, 4.88).rotation_euler = (0, 0, AZ)
    camera("407 I | Axonometric", (-3.29, 6.67, 5.46), (1.26, 1.23, -1.91), 35, 6.82)
    camera("407 K | Scanner", (1.294, 1.43, -2.549), (1.768, 0.945, -3.555), 21)
    camera("407 L | Workstation", (1.314, 1.456, -1.414), (0.191, 1.023, -2.529), 20.5)
    camera("407 M | Interior", (0.504, 1.71, -1.027), (1.22, 1.094, -2.949), 15.2)
    camera("407 J | Door", (0.309, 1.561, 0.524), (1.208, 1.022, -2.842), 17)
    camera("407 H | Studio", (2.219, 1.674, -1.675), (0.712, 1.29, -2.682), 14.9)
    scene.camera = bpy.data.objects["407 A | Entry"]
    scene.world = bpy.data.worlds.new("407 Overcast")
    if not scene.world.node_tree:
        scene.world.use_nodes = True
    scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (0.75, 0.842, 1, 1)
    scene.world.node_tree.nodes.get("Background").inputs[1].default_value = 0.38
    scene.render.engine = "CYCLES"
    scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.cycles.samples = 48
    scene.cycles.max_bounces = 6
    scene.cycles.use_denoising = True
    scene.cycles.sample_clamp_indirect = 4
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.38
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.overlay.show_overlays = False
                space.clip_start = 0.01
                space.region_3d.view_perspective = "CAMERA"
                space.region_3d.view_camera_zoom = 13
                space.shading.color_type = "MATERIAL"
                space.shading.show_cavity = True
    bpy.context.view_layer.update()
    hall_preview()
    organize(room, root)
    refs = [o["spaceId"] for o in room.all_objects]
    assert len(refs) == len(set(refs))
    print(
        "407_AUDIT",
        len(room.all_objects),
        "objects",
        sum(len(o.data.loop_triangles) for o in room.all_objects if o.type == "MESH"),
        "triangles",
        len(k.obstacles),
        "obstacles",
    )
    bpy.context.view_layer.update()
    return scene


def main():
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError("Start in a blank background process")
    if (
        SCENES.resolve() != Path.home() / "Developer/cuberoot.me/design/space/scenes"
        or SCENES.stat().st_dev != Path.home().stat().st_dev
    ):
        raise RuntimeError("Use the Pro internal source folder")
    scene = new_scene()
    if args == ["--create"]:
        if SOURCE.exists():
            raise FileExistsError("Edit the saved master in Blender, never regenerate over it")
        bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE), compress=True)
    elif args:
        for key in args:
            scene.camera = next(ob for ob in rig.objects if ob.name.startswith("407 " + key + " |"))
            cutaway(scene, key in ("I", "G"))
            scene.render.resolution_percentage = 40
            scene.cycles.samples = 8
            scene.render.filepath = str(ROOT / ".tmp/png/x5-407" / (key + ".png"))
            bpy.ops.render.render(write_still=True)


def paperwork(x, y, z, w, d, a):
    t = turn((x, y, z), a)
    lines = m("407 Ink on paper", 0x89848B, 0.9)
    for i in range(5):
        b(
            paper if i % 2 else cream,
            t(0, 0.001 + i * 0.002, 0),
            (w, 0.002, d),
            0.0005,
            rot(a + 0.006 * (i - 3)),
        )
    for j in range(17):
        off = 0.0 if j % 5 else 0.012
        width = w * rnd.uniform(0.43, 0.8)
        b(
            lines,
            t(-w * 0.416 + width / 2 + off, 0.0103, d * (j / 21 - 0.39)),
            (width, 0.0004, 0.001 if j else 0.0028),
            rot=rot(a),
        )


def outlet(x, y, z):
    b(cream, (x, y + 0.012, z), (0.252, 0.024, 0.056), 0.005)
    for i in range(4):
        u = x - 0.093 + 0.06 * i
        for a, h in [(-0.008, -0.36), (0.008, 0.36), (0, 0)]:
            b(dark, (u + a, y + 0.0245, z + (0.009 if a else -0.011)), (0.002, 0.001, 0.009), rot=rot(h))
    b(ink, (x - 0.033, y + 0.038, z), (0.027, 0.034, 0.032), 0.003)


def edit_station():
    g("407 显示器和音箱")
    b(metal, (-0.183, 0.765, -2.405), (0.16, 0.019, 0.242), 0.008)
    b(dark, (-0.177, 0.902, -2.405), (0.028, 0.275, 0.058), 0.006)
    b(ink, (-0.124, 1.026, -2.405), (0.031, 0.328, 0.58), 0.006)
    b(m("407 Dark screen", 0x13151A, 0.17, 0.44), (-0.107, 1.03, -2.405), (0.004, 0.305, 0.568), 0.002)
    b(silver, (-0.104, 0.872, -2.405), (0.002, 0.004, 0.03))
    e(white, (-0.104, 0.872, -2.66), (0.001, 0.0016, 0.0016), 8)
    b(dark, (-0.088, 0.799, -2.408), (0.083, 0.081, 0.512), 0.008)
    for i in range(4):
        u = -2.408 + (i - 1.5) * 0.128
        for v, mat, rad in [(-0.046, silver, 0.034), (-0.043, rubber, 0.031), (-0.04, metal, 0.014)]:
            r(mat, (v - 0.004, 0.799, u), (v, 0.799, u), rad, 26)
    b(rubber, (0.022, 0.765, -2.176), (0.089, 0.018, 0.113), 0.003)
    for j in range(4):
        for i in range(5):
            b(metal, (-0.009 + j * 0.02, 0.777, -2.218 + i * 0.021), (0.017, 0.007, 0.017), 0.001)
    # Two parallelogram segments, spring tensioners and pivot plates.
    g("407 万向支臂")
    b(ink, (-0.019, 0.757, -1.746), (0.086, 0.031, 0.072), 0.004)
    b(dark, (-0.019, 0.711, -1.715), (0.086, 0.088, 0.01), 0.002)
    r(metal, (-0.019, 0.68, -1.714), (-0.019, 0.68, -1.777), 0.01)
    c(ink, (-0.019, 0.793, -1.742), 0.026, 0.099)
    points = [(-0.019, 0.83, -1.742), (-0.098, 1.01, -1.827), (-0.095, 1.221, -1.99), (-0.095, 1.221, -2.089)]
    for start, end in zip(points, points[1:]):
        for v in (-0.012, 0.012):
            r(dark, (start[0], start[1] + v, start[2]), (end[0], end[1] + v, end[2]), 0.012)
        x, y, z = start
        r(ink, (x - 0.018, y, z), (x + 0.018, y, z), 0.028, 20)
        r(gold, (x + 0.018, y, z), (x + 0.021, y, z), 0.012)
        r(silver, (x + 0.021, y, z), (x + 0.023, y, z), 0.007, 6)
    for j in range(18):
        u = Vector(points[0]).lerp(Vector(points[1]), j / 27 + 0.16)
        r(metal, u, u + Vector((-0.001, 0.004, -0.002)), 0.017)
    flex(ink, [*points, (-0.152, 1.12, -2.152), (-0.174, 0.831, -2.28)], 0.0029)
    g("407 银白头戴耳机")
    for f in (-0.009, 0, 0.009):
        ring(cream, (-0.123, 1.131, -2.181 + f), 0.066, 0.005, "z", 28, 0, pi)
    for sign in (-1, 1):
        x = -0.123 + 0.066 * sign
        r(silver, (x, 1.133, -2.181), (x, 1.074, -2.181), 0.004)
        e(grey, (x, 1.068, -2.181), (0.022, 0.049, 0.041))
        e(white, (x + 0.009 * sign, 1.071, -2.181), (0.018, 0.045, 0.039))
        e(cream, (x - 0.012 * sign, 1.067, -2.181), (0.016, 0.048, 0.041))
    flex(
        cream,
        [(-0.057, 1.029, -2.181), (-0.071, 0.936, -2.143), (-0.132, 0.821, -2.055), (-0.239, 0.76, -2.156)],
        0.0014,
    )
    g("407 文稿与手机")
    paperwork(0.119, 0.755, -1.918, 0.222, 0.295, -0.05)
    t = turn((0.151, 0.766, -1.981), 0.124)
    b(ink, t(0, 0.005, 0), (0.15, 0.01, 0.075), 0.005, rot(0.124))
    b(blue, t(0, 0.0101, 0), (0.14, 0.001, 0.066), 0.0004, rot(0.124))
    k.mesh(
        scarlet, [t(x, 0.011, z) for x, z in [(-0.07, 0.033), (0.068, -0.033), (-0.07, -0.033)]], [(0, 1, 2)]
    )
    for i in range(4):
        for j in range(3):
            b(
                [rose, blue, cream, green, gold, scarlet][(i + j) % 6],
                t(-0.053 + i * 0.017, 0.0115, -0.02 + j * 0.02),
                (0.012, 0.001, 0.012),
                0.0003,
                rot(0.124),
            )
    flex(
        white,
        [
            t(0.075, 0.006, 0),
            (0.314, 0.757, -1.923),
            (0.343, 0.712, -1.921),
            (0.328, 0.349, -1.937),
            (0.24, 0.114, -1.88),
            (0.132, 0.031, -1.74),
        ],
        0.0015,
    )
    c(cream, (0.181, 0.797, -2.274), 0.025, 0.084, 28, 0.036)
    c(m("407 Tea", 0xB28A59), (0.181, 0.838, -2.274), 0.033, 0.001)
    ring(paper, (0.181, 0.84, -2.274), 0.035, 0.0017)
    c(ink, (-0.079, 0.809, -1.986), 0.034, 0.108)
    c(silver, (-0.079, 0.815, -1.986), 0.035, 0.032)
    for j in range(12):
        dx, dz = 0.024 * cos(j * 2.4), 0.025 * sin(j * 2.4)
        end = Vector((-0.079 + dx * 1.6, 0.923 + 0.022 * sin(j), -1.986 + dz * 1.6))
        r([blue, metal, dark, scarlet][j % 4], (-0.079 + dx * 0.5, 0.849, -1.986 + dz * 0.5), end, 0.004)
        r(silver, end, end + Vector((0, 0.01, 0)), 0.0025)
    for x, z, h, rad, cap in [
        (-0.067, -2.792, 0.119, 0.047, blue),
        (-0.063, -2.887, 0.08, 0.037, scarlet),
        (0.038, -2.268, 0.121, 0.021, white),
    ]:
        c(white, (x, 0.755 + h / 2, z), rad, h)
        c(cap, (x, 0.759 + h, z), rad * 0.95, 0.02)
        for j, col in enumerate([cap, green, gold]):
            c(col, (x, 0.767 + h * (0.11 + 0.193 * j), z), rad + 0.0005, 0.008)
    # Woven cat basket with felt ears and a flower charm.
    g("407 猫咪藤篮")
    wicker = m("407 Raffia", 0xC7AD8F, 0.96)
    c(wicker, (0.052, 0.815, -2.448), 0.044, 0.12, 32, 0.069)
    for j in range(13):
        ring(cream, (0.052, 0.761 + 0.0095 * j, -2.448), 0.045 + 0.002 * j, 0.0029, n=22)
    c(metal, (0.052, 0.875, -2.448), 0.062, 0.003)
    ring(wicker, (0.052, 0.876, -2.448), 0.069, 0.006, "x", 24, 0, pi)
    for f in (-1, 1):
        c(cream, (0.083, 0.893, -2.448 + 0.043 * f), 0.021, 0.046, 12, 0.002)
        e(rose, (0.1, 0.89, -2.448 + 0.043 * f), (0.004, 0.013, 0.012))
        for i in (-1, 0, 1):
            r(
                dark,
                (0.115, 0.828 + i * 0.008, -2.448 + 0.011 * f),
                (0.108, 0.828 + i * 0.016, -2.448 + 0.037 * f),
                0.0014,
            )
    e(rose, (0.112, 0.83, -2.448), (0.006, 0.005, 0.006))
    for j in range(5):
        a = j * tau / 5
        e(rose, (0.058, 0.961 + 0.018 * cos(a), -2.5 + 0.018 * sin(a)), (0.007, 0.011, 0.012))
    e(gold, (0.065, 0.961, -2.5), (0.007, 0.014, 0.014))


def foliage():
    g("407 松枝与红果")
    x, z = -0.089, -3.097
    c(cream, (x, 0.864, z), 0.05, 0.218, 32, 0.069)
    c(gold, (x, 0.971, z), 0.0695, 0.008)
    ring(cream, (x, 0.91, z - 0.053), 0.047, 0.009, "x")
    twig = m("407 Twigs", 0x674133, 0.84)
    berry = m("407 Berries", 0xA31124, 0.29)
    pine = m("407 Pine", 0x214434, 0.85)
    for j in range(13):
        a = j * 2.4
        end = Vector((x + 0.16 * cos(a), 1.115 + rnd.random() * 0.237, z + 0.238 * sin(a)))
        start = Vector((x + 0.034 * cos(a), 0.962, z + 0.032 * sin(a)))
        r(twig, start, end, 0.0031)
        for i in range(9):
            p = start.lerp(end, 0.25 + i * 0.092)
            a += 2.4
            tip = p + Vector((0.044 * cos(a), 0.03, 0.046 * sin(a)))
            r(twig, p, tip, 0.0012, 6)
            if j % 3:
                for n in range(5):
                    h = n * 1.25
                    r(
                        pine if n % 2 else green,
                        p,
                        tip + Vector((0.013 * cos(h), 0.017 * sin(h), 0.02 * cos(h))),
                        0.0023,
                        5,
                    )
            else:
                for n in range(3):
                    e(
                        berry if (i + j) % 4 else scarlet,
                        tip + Vector((0.012 * cos(n * 2), 0.009 * sin(n * 2), 0)),
                        (0.009, 0.011, 0.009),
                        8,
                    )
        if j % 4 == 0:
            pos = end.lerp(start, 0.315)
            r(gold, pos, pos - Vector((0, 0.056, 0)), 0.0008)
            e(gold, pos - Vector((0, 0.078, 0)), (0.024, 0.024, 0.024))
    g("407 包装盒与收纳")
    for i, col in enumerate((dark, cream, paper)):
        b(col, (0.086, 0.778 + i * 0.046, -3.038), (0.216, 0.045, 0.304), 0.004, rot(0.025 * i))
    e(silver, (0.077, 0.895, -3.036), (0.019, 0.001, 0.016))
    b(ink, (-0.194, 0.846, -3.077), (0.057, 0.179, 0.312), 0.011)
    b(metal, (-0.157, 0.85, -3.087), (0.011, 0.134, 0.24), 0.004)
    for i in range(3):
        b(gold, (-0.15, 0.855 + 0.013 * i, -3.087), (0.003, 0.004, 0.128))
    b(scarlet, (-0.281, 0.851, -2.253), (0.114, 0.08, 0.173), 0.024)
    c(cream, (-0.28, 0.959, -2.261), 0.028, 0.132, 14, 0.043)
    for h in range(4):
        ring(white, (-0.28, 1.012 + h * 0.006, -2.261), 0.043, 0.0018)
    b(ink, (-0.309, 0.556, -2.729), (0.148, 0.294, 0.387), 0.012)
    for z in (-2.72, -2.66, -2.59):
        flex(
            rubber,
            [
                (-0.183, 0.95, z),
                (-0.338, 0.843, z),
                (-0.387, 0.721, z - 0.12),
                (-0.302, 0.198, z - 0.11),
                (-0.127, 0.027, z - 0.035),
                (-0.028, 0.047, z - 0.117),
            ],
            0.003,
        )
    outlet(-0.058, 0, -2.834)


def window_desk():
    g("407 扫描仪")
    x, z = 2.397, -3.418
    for h, w, d, height, mat in [
        (0.768, 0.372, 0.307, 0.024, grey),
        (0.807, 0.401, 0.335, 0.07, white),
        (0.854, 0.398, 0.33, 0.026, silver),
        (0.871, 0.394, 0.321, 0.009, dark),
        (0.886, 0.396, 0.33, 0.024, white),
    ]:
        b(mat, (x, h, z), (w, height, d), min(0.009, height * 0.45))
    # Curved document feeder.
    grid(
        white,
        24,
        9,
        lambda u, v: (x + 0.39 * (u - 0.5), 0.897 + 0.031 * sin(u * pi) * sin(v * pi), z + 0.32 * (0.5 - v)),
    )
    b(metal, (x, 0.824, z + 0.168), (0.293, 0.019, 0.005), 0.002)
    b(white, (x, 0.817, z + 0.186), (0.316, 0.009, 0.036), 0.004)
    for j in range(5):
        c([green, grey, grey, dark, blue][j], (x - 0.134 + 0.024 * j, 0.869, z + 0.145), 0.006, 0.006)
    e(grey, (x, 0.791, z + 0.168), (0.011, 0.011, 0.001))
    g("407 靠窗工位与绘图板")
    b(rubber, (2.03, 0.762, -3.302), (0.299, 0.014, 0.199), 0.006)
    b(metal, (2.049, 0.769, -3.302), (0.226, 0.002, 0.164), 0.0008)
    for j in range(6):
        b(grey, (1.907, 0.77, -3.235 - 0.027 * j), (0.018, 0.003, 0.012), 0.001)
    r(dark, (1.94, 0.775, -3.332), (2.091, 0.775, -3.237), 0.0047)
    r(silver, (2.091, 0.775, -3.237), (2.103, 0.775, -3.229), 0.0021)
    b(silver, (2.022, 0.76, -3.641), (0.262, 0.01, 0.236), 0.004)
    for s in (-1, 1):
        u = 2.022 + 0.084 * s
        r(metal, (u, 0.763, -3.556), (u, 0.852, -3.708), 0.012)
        r(grey, (u, 0.764, -3.727), (u, 0.915, -3.652), 0.011)
        b(dark, (u, 0.855, -3.49), (0.048, 0.024, 0.018), 0.005)
    for j in range(6):
        u = 2.022 + 0.047 * (j - 2.5)
        b(silver, (u, 0.921, -3.594), (0.024, 0.013, 0.252), 0.005, (0.653, 0, 0))
    for j in (-1, 1):
        b(silver, (2.022, 0.921 + j * 0.071, -3.594 - j * 0.092), (0.265, 0.013, 0.026), 0.003, (0.653, 0, 0))
    paperwork(1.694, 0.761, -3.395, 0.283, 0.205, -0.085)
    b(cream, (1.693, 0.759, -3.394), (0.299, 0.008, 0.216), 0.003, rot(-0.085))
    b(m("407 Note", 0xB8DAD7), (1.766, 0.773, -3.413), (0.092, 0.003, 0.123), 0.001, rot(-0.085))
    b(blue, (1.728, 0.778, -3.671), (0.189, 0.046, 0.131), 0.004, rot(0.072))
    b(cream, (1.727, 0.778, -3.667), (0.186, 0.037, 0.132), 0.001, rot(0.072))
    for x in (1.893, 1.912):
        ring(white, (x, 0.784, -3.452), 0.046, 0.0018, "z", 22)
    flex(
        white,
        [(1.909, 0.761, -3.445), (1.984, 0.761, -3.38), (2.102, 0.761, -3.463), (2.32, 0.759, -3.644)],
        0.0021,
    )
    outlet(1.542, 0.755, -3.717)
    flex(
        ink,
        [
            (1.51, 0.806, -3.721),
            (1.625, 0.833, -3.796),
            (2.062, 0.718, -3.843),
            (2.391, 0.818, -3.714),
            (2.385, 0.794, -3.581),
        ],
        0.003,
    )
    flex(
        grey,
        [
            (1.55, 0.777, -3.73),
            (1.539, 0.755, -3.367),
            (1.4, 0.749, -3.414),
            (1.34, 0.674, -3.418),
            (1.301, 0.085, -3.359),
            (1.21, 0.025, -3.366),
            (1.065, 0.014, -3.397),
        ],
        0.0024,
    )
    g("407 窗边置物架")
    b(metal, (2.408, 0.935, -3.742), (0.404, 0.021, 0.134), 0.004)
    for x in (2.221, 2.593):
        b(dark, (x, 0.842, -3.744), (0.023, 0.174, 0.126), 0.003)
    mascot(2.336, 0.946, -3.739, 0.184, cream, rose, -0.37)
    mascot(2.485, 0.946, -3.743, 0.119, white, scarlet)
    for i in range(4):
        b(rose if i % 2 else paper, (2.546, 0.951 + i * 0.013, -3.703), (0.082, 0.012, 0.063), 0.003)
    c(green, (2.648, 0.855, -3.655), 0.05, 0.20)
    c(rose, (2.648, 0.99, -3.655), 0.051, 0.073)
    c(green, (2.648, 1.038, -3.655), 0.028, 0.027)
    ring(rose, (2.694, 0.936, -3.655), 0.047, 0.007, "z")
    for i in range(6):
        ring(cream, (2.648, 0.951 + 0.014 * i, -3.655), 0.051, 0.0018)
    g("407 窗下手提袋")
    b(ink, (2.151, 0.144, -3.716), (0.336, 0.288, 0.163), 0.008)
    for z in (-3.643, -3.79):
        ring(rubber, (2.148, 0.287, z), 0.079, 0.005, "z", 22, 0, pi)
    b(cream, (2.562, 0.21, -3.603), (0.191, 0.42, 0.26), 0.008)
    for x in (2.481, 2.643):
        ring(oak, (x, 0.404, -3.602), 0.081, 0.005, "x", 16, 0, pi)


def front_desk():
    g("407 桌面风扇与线材")
    pink = m("407 Blush", 0xFFE4DA, 0.51)
    c(pink, (2.506, 0.767, -0.411), 0.074, 0.024, 32)
    c(white, (2.506, 0.859, -0.411), 0.019, 0.19)
    r(pink, (2.508, 0.964, -0.411), (2.605, 0.964, -0.411), 0.048, 30)
    r(grey, (2.432, 0.964, -0.411), (2.51, 0.964, -0.411), 0.023, 22)
    r(pink, (2.573, 0.964, -0.411), (2.601, 0.964, -0.411), 0.098, 36)
    r(rose, (2.601, 0.964, -0.411), (2.604, 0.964, -0.411), 0.081, 38)
    for j in range(24):
        a = tau * j / 24
        r(cream, (2.605, 0.964, -0.411), (2.605, 0.964 + 0.083 * cos(a), -0.411 + 0.083 * sin(a)), 0.002)
    ring(cream, (2.605, 0.964, -0.411), 0.06, 0.002, "x")
    r(grey, (2.601, 0.964, -0.411), (2.609, 0.964, -0.411), 0.021)
    for j in range(5):
        a = -0.34 + 0.022 * j
        ring(cream, (2.362, 0.761 + j * 0.004, a), 0.086, 0.0019)
    flex(
        white,
        [
            (2.508, 0.762, -0.411),
            (2.385, 0.768, -0.412),
            (2.178, 0.761, -0.304),
            (2.11, 0.769, -0.193),
            (2.19, 0.782, -0.134),
        ],
        0.002,
    )
    outlet(2.16, 0.755, -0.149)
    b(green, (2.338, 0.851, -0.128), (0.092, 0.192, 0.09), 0.001)
    b(paper, (2.339, 0.852, -0.174), (0.077, 0.165, 0.003))
    for i in range(5):
        e(green, (2.34, 0.819 + i * 0.018, -0.177), (0.024, 0.005, 0.001), 8, (0, 0, 0.37 * (-1) ** i))
    c(white, (2.349, 0.952, -0.124), 0.016, 0.014)
    for i in range(4):
        ring(metal, (2.577 - 0.018 * i, 0.759, -0.61 + 0.009 * i), 0.015, 0.002, n=16)
        b(silver, (2.551 - i * 0.019, 0.759, -0.61 + i * 0.011), (0.034, 0.004, 0.009), 0.001, rot(0.097 * i))
    paperwork(1.977, 0.755, -0.361, 0.186, 0.224, 0.072)
    b(rose, (1.928, 0.768, -0.373), (0.089, 0.003, 0.074), 0.001, rot(0.14))
    g("407 灰色提包与纸巾")
    bag = m("407 Felt", 0x88827A, 0.95)
    x, z = 1.657, -0.232
    b(bag, (x, 0.859, z), (0.289, 0.208, 0.193), 0.028)
    b(dark, (x, 0.949, z), (0.294, 0.031, 0.196), 0.014)
    b(bag, (x, 0.965, z), (0.283, 0.021, 0.183), 0.01)
    for s in (-1, 1):
        b(dark, (x + 0.083 * s, 0.857, z - 0.096), (0.028, 0.142, 0.008), 0.003)
        q = z + 0.049 * s
        flex(
            dark,
            [
                (x - 0.084, 0.975, q),
                (x - 0.067, 1.013, q),
                (x, 1.027, q),
                (x + 0.067, 1.013, q),
                (x + 0.084, 0.975, q),
            ],
            0.007,
        )
    flex(
        dark,
        [
            (1.805, 0.9, -0.203),
            (1.871, 0.777, -0.214),
            (1.856, 0.768, -0.46),
            (1.469, 0.765, -0.412),
            (1.508, 0.911, -0.243),
        ],
        0.009,
    )
    b(rose, (1.43, 0.794, -0.176), (0.126, 0.078, 0.159), 0.013)
    for i in range(4):
        b(white, (1.43, 0.777 + i * 0.012, -0.255), (0.084, 0.008, 0.003), 0.001)
    grid(
        paper,
        9,
        6,
        lambda u, v: (
            1.391 + 0.072 * u,
            0.832 + 0.042 * v + 0.009 * sin(u * 7),
            -0.185 + 0.013 * sin(6 * u + v),
        ),
    )
    b(white, (1.36, 0.679, -0.086), (0.059, 0.106, 0.033), 0.005)
    flex(
        cream,
        [
            (1.358, 0.683, -0.109),
            (1.31, 0.747, -0.153),
            (1.434, 0.919, -0.108),
            (1.53, 0.813, -0.092),
            (1.856, 0.789, -0.098),
        ],
        0.003,
    )
    k.dx = 0
    g("407 玻璃窗台")
    t = turn((1.817, 1.018, -0.101), pi)
    b(oak, t(0, 0.123, 0), (0.198, 0.246, 0.02), 0.003)
    b(metal, t(0, 0.129, 0.011), (0.171, 0.207, 0.004))
    for u, col in [(-0.035, cream), (0.035, hull)]:
        e(col, t(u, 0.103, 0.014), (0.029, 0.065, 0.001))
        e(gold, t(u, 0.179, 0.014), (0.023, 0.026, 0.001))
    mascot(1.599, 1.018, -0.084, 0.157, cream, blue, pi - 0.19)
    # Sunflower.
    clay = m("407 Terra cotta", 0xB96D55, 0.91)
    honey = m("407 Sunflower", 0xF8BA19, 0.68)
    c(clay, (2.05, 1.063, -0.105), 0.036, 0.09, 18, 0.054)
    c(clay, (2.05, 1.096, -0.105), 0.057, 0.018)
    r(green, (2.05, 1.107, -0.105), (2.05, 1.209, -0.105), 0.006)
    for f in (-1, 1):
        e(green, (2.05 + 0.024 * f, 1.137, -0.113), (0.037, 0.015, 0.012), 14, (0, 0, 0.52 * f))
    for i in range(17):
        a = tau * i / 17
        e(honey, (2.05 + 0.047 * cos(a), 1.216 + 0.047 * sin(a), -0.108), (0.026, 0.011, 0.009), 12, (0, 0, a))
    e(clay, (2.05, 1.216, -0.118), (0.042, 0.042, 0.023))
    for i in (-1, 1):
        e(ink, (2.05 + 0.015 * i, 1.223, -0.14), (0.004, 0.006, 0.003), 8)
    for j in range(6):
        r(
            dark,
            (2.034 + 0.005 * j, 1.205 - 0.004 * sin(pi * j / 6), -0.14),
            (2.039 + 0.005 * j, 1.205 - 0.004 * sin(pi * (j + 1) / 6), -0.14),
            0.001,
        )
    mascot(2.193, 1.018, -0.088, 0.085, rose, cream, pi)
    b(rose, (1.544, 1.253, -0.023), (0.079, 0.141, 0.002), 0.001, rot=(0, 0, 0.068))
    for j in range(9):
        b(grey, (1.544, 1.203 + 0.012 * j, -0.025), (0.053, 0.003, 0.001))
    k.dx = -0.323
    g("407 门口挂饰与布袋")
    for i in range(18):
        ring(silver, (1.188, 0.871 - 0.009 * i, -0.555), 0.006, 0.001, "z" if i % 2 else "x", n=10)
    for i, col in enumerate((blue, gold, rose, scarlet, green)):
        e(col, (1.187 + 0.014 * sin(i * 2), 0.736 - 0.017 * i, -0.558), (0.012, 0.017, 0.01))
    b(metal, (1.599, 0.188, -0.234), (0.281, 0.376, 0.212), 0.021)
    for j in (-1, 1):
        ring(ink, (1.596, 0.37, -0.234 + j * 0.093), 0.072, 0.007, "z", 20, 0, pi)
    flex(
        ink,
        [
            (1.177, 0.009, -0.565),
            (1.235, 0.007, -0.549),
            (1.334, 0.012, -0.366),
            (1.38, 0.042, -0.103),
            (1.364, 0.698, -0.102),
        ],
        0.003,
    )


def props():
    k.dx = 0.273
    edit_station()
    foliage()
    k.dx = -0.403
    window_desk()
    front_desk()
    k.dx = 0


if __name__ == "__main__":
    main()
