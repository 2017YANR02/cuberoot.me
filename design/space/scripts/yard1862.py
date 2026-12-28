"""Shipyard 1862 on the Huangpu. Site model in metres, Z up.

build(collection) adds just one parent and its grouped geometry to collection.
Its origin is the riverside glazing centre of L104 at finished floor; -Y is
toward the river and +X toward the west. L104 glazing, sign and interiors are
reserved for the separate restaurant model. No reads from a working directory.
"""
import math
import random
from math import cos, sin, pi, atan2, sqrt
import bpy
from mathutils import Vector

# Projected from the bank wall and the architect's GF plan.
EAST, WEST, FRONT = -87.715, 113.385, -1.80
STEEL_ID = "SH1862"


def _lin(v):
    return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4


def _rgb(html):
    h = html.lstrip('#')
    return tuple(_lin(int(h[i:i+2], 16) / 255.) for i in (0, 2, 4)) + (1.,)


def _texture(kind):
    """Seamless original colour maps baked into the scene. UVs are metric."""
    import numpy as np
    rng = np.random.default_rng(1862 + {"brick":1,"cement":2,"slate":3,"turf":4}[kind])
    w, h = (1024, 512) if kind == 'brick' else (512, 512)
    v, u = np.mgrid[0:h,0:w].astype(np.float32)
    u = (u+.5)/w
    v = (v+.5)/h

    def noise(nu, nv):
        wave = rng.normal(size=(nv,nu)).astype(np.float32)
        x, y = u*nu, v*nv
        i, j = np.floor(x).astype(int), np.floor(y).astype(int)
        a, b = x-i, y-j
        a, b = a*a*(3.-2.*a), b*b*(3.-2.*b)
        return ((1-b)*((1-a)*wave[j%nv,i%nu]+a*wave[j%nv,(i+1)%nu])
                + b*((1-a)*wave[(j+1)%nv,i%nu]+a*wave[(j+1)%nv,(i+1)%nu]))

    jitter = rng.normal(size=(h,w))
    if kind == 'turf':
        fine = noise(214,233)*5.8 + jitter*10.5
        stains = noise(27,17)*3.8 + noise(78,67)*4.1 + noise(9,8)*4.1
        streaks = 3.*np.sin(2*pi*u*8.) + 4.*noise(113,33)
        pixels = np.array([101.,113.,64.]) + (fine+stains+streaks)[:,:,None]*np.array([.94,.84,.64])
        pixels[:,:,2] += noise(48,46)*4.2
    elif kind in ('brick','slate'):
        brick = kind == 'brick'
        nx, ny = (14, 24) if brick else (5,10)
        y = v*ny + (.018*noise(80,52) if brick else 0.)
        x = u*nx + .5*(np.floor(y)%2) + (.006*noise(65,110) if brick else 0.)
        i, j = np.floor(x).astype(int)%nx, np.floor(y).astype(int)%ny
        dx, dy = np.abs((x % 1)-.5), np.abs((y % 1)-.5)
        edge = np.minimum((.5-dx)*w/nx,(.5-dy)*h/ny)
        base = [139.,73.,57.] if brick else [136.,133.,125.]
        val = rng.normal(size=(ny,nx))[j,i]*(13. if brick else 5.)
        val += noise(39,23)*2.4 + noise(148,68)*3. + jitter*6.
        val += noise(7,3)*4.
        plane = np.array(base) + val[:,:,None] * np.array([1.,.86,.75])
        if brick:
            plane[:,:,0] += rng.normal(size=(ny,nx))[j,i]*6.5
            plane += (np.exp(-np.square((edge-1.9)*2)) * 8.)[:,:,None]
        mortar = np.array([103.,89.,80.] if brick else [64.,61.,54.]) + jitter[:,:,None]*5
        blend = np.clip(edge+.17*jitter - (.6 if brick else .14),0,1)[:,:,None]
        pixels = plane*blend + mortar*(1.-blend)
    else:
        val = noise(5,3)*7 + noise(90,9)*3.5 + noise(34,27)*4.
        val += noise(98,90)*4 + jitter*6 - (jitter>1.94)*32
        pixels = np.array([159.,151.,138.]) + val[:,:,None]
    img = bpy.data.images.new('SH1862_' + kind, width=w, height=h, alpha=False)
    img.colorspace_settings.name = 'sRGB'
    rgba = np.ones((h,w,4), dtype=np.float32)
    rgba[:,:,:3] = np.clip(pixels / 255.,0.,1.)
    img.pixels.foreach_set(rgba.ravel())
    img.update()
    img.pack()
    if not img.packed_file:
        raise RuntimeError(f'Could not pack built-in surface {img.name}')
    return img


def _palette():
    materials = {}

    def m(name, color, rough=.68, metal=0., emission=None, alpha=1., texture=None):
        mat = bpy.data.materials.new(f"{STEEL_ID} {name}")
        mat.use_nodes = True
        c = _rgb(color)
        mat.diffuse_color = c[:3]+(alpha,)
        mat.roughness = rough
        mat.metallic = metal
        nodes = mat.node_tree
        shader = next(n for n in nodes.nodes if n.type=='BSDF_PRINCIPLED')
        shader.inputs['Base Color'].default_value = c
        shader.inputs['Roughness'].default_value = rough
        shader.inputs['Metallic'].default_value = metal
        if emission:
            col, power = emission
            shader.inputs['Emission Color'].default_value = _rgb(col)
            shader.inputs['Emission Strength'].default_value = power
        if alpha < 1.:
            shader.inputs['Alpha'].default_value = alpha
            mat.surface_render_method = 'BLENDED'
        if texture:
            sampler = nodes.nodes.new('ShaderNodeTexImage')
            sampler.image = _texture(texture)
            sampler.location = (-370,340)
            nodes.links.new(sampler.outputs['Color'],shader.inputs['Base Color'])
        materials[name] = mat

    m('Burnt brick','8b4939',.86, texture='brick')
    m('Weathered pier','9f978a',.83,texture='cement')
    m('River paving','87857d',.69,texture='slate')
    for i, color in enumerate(['68362b','99503a','bc653c','db8756']):
        m('Clay%d'%i,color,.84)
    m('Concrete cap','c4bcae',.74)
    m('Dark grout','4d4640',.8)
    m('Old iron','4c3d37',.58,.44)
    m('Oxide','753c32',.61,.37)
    m('Iron','27272a',.39,.53)
    m('Duct','383538',.43,.55)
    m('Pewter','797879',.37,.7)
    m('Brushed silver','b9b8b4',.34,.73)
    m('Zinc','858581',.58,.41)
    m('Zinc seam','676865',.46,.45)
    m('Atrium','13191e',.89)
    m('Glare','3d4d5a',.18,.42,alpha=.61)
    m('Sky pane','40525f',.19,.42)
    m('Tea pane','5c4f44',.21,.31)
    m('Shade','1b262e',.25,.28)
    m('Distant amber','996243',.54,emission=('ffb264',.23))
    m('Distant ivory','9b8a64',.55,emission=('ffe2b6',.164))
    m('Brass','b79362',.3,.72)
    m('Glow','fde3ab',.33,emission=('ffbd65',3.8))
    m('Silk','e0caaa',.85)
    m('Canvas edge','bca489',.65)
    m('Claret','702132',.88)
    m('Rattan','40352b',.74)
    m('Linen','dcd5bf',.84)
    m('Ivory','d4c9b6',.38)
    m('Shadow','242120',.72)
    m('Basalt','736f6a',.64)
    m('Granite','aaa49a',.73)
    m('Wood','925240',.67)
    m('Deck','ac7055',.71)
    m('Path inlay','c0bdb1',.72)
    m('Laterite','8b4f46',.79)
    for i, color in enumerate(['414e31','56693b','738446','869755','b09e61']):
        m('Leaf%d'%i,color,.87)
    m('Rose reed','ac6d70',.81)
    m('Pink grass','c69189',.9)
    m('Reddish brick','954f41',.81)
    m('Brown brick','78463b',.84)
    m('Wet wood','523e37',.5)
    m('Mown turf','6f7a45',.85,texture='turf')
    m('Mortar','89786a',.92)
    for i, color in enumerate(['783e32','874638','99523e','8c4838','9f5844','824436']):
        m('Kiln%d'%i,color,.81)
    m('Rivet','554c43',.54,.46)
    m('Dark bronze','534337',.38,.67)
    m('Woven trim','b39772',.57)
    m('Low grazing light','e2b580',.38,emission=('ffc380',.73))
    m('LED cover','fff1dc',.3,emission=('ffcf88',4.4))
    m('Bark','4b3d32',.87)
    m('Tree paint','9e9785',.88)
    for i, color in enumerate(('3d4b32','58653c','80663e','6e4f32','614739')):
        m('Needles%d'%i,color,.88)
    return materials


class _Batch:
    """One mesh per architectural element group, shared vertices within solids."""
    def __init__(self, name):
        self.name = name
        self.v = []
        self.f = []
        self.keys = []
        self.smooth = set()

    def add(self,key,verts,faces):
        n = len(self.v)
        self.v.extend(verts)
        self.f.extend(tuple(n+i for i in face) for face in faces)
        self.keys.extend([key]*len(faces))

    def quad(self,key,a,b,c,d):
        self.add(key,(a,b,c,d),((0,1,2,3),))

    def face(self,key,verts):
        self.add(key,verts,(tuple(range(len(verts))),))

    def solid(self,key,pts):
        self.add(key,pts,((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)))

    def block(self,key,x0,x1,y0,y1,z0,z1):
        self.solid(key,[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),
                        (x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)])

    def box(self,key,x,y,z,w,d,h):
        self.block(key,x-w*.5,x+w*.5,y-d*.5,y+d*.5,z-h*.5,z+h*.5)

    def beam(self,key,a,b,w,d=None):
        p,q = Vector(a),Vector(b)
        t = (q-p).normalized()
        u = t.cross(Vector((0,0,1)) if abs(t.z)<.99 else Vector((0,1,0))).normalized()
        v = t.cross(u)*(d if d else w)*.5
        u *= .5*w
        self.solid(key,[tuple(k+i*u+j*v) for k in (p,q) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))])

    def cylinder(self,key,a,b,r,r2=None,n=10,cap=True):
        p,q = Vector(a),Vector(b)
        t = (q-p).normalized()
        e = t.cross(Vector((0,0,1)) if abs(t.z)<.98 else Vector((0,1,0))).normalized()
        g = t.cross(e)
        ring = [e*cos(2*pi*i/n)+g*sin(2*pi*i/n) for i in range(n)]
        v = [tuple(p+r*s) for s in ring]+[tuple(q+(r if r2 is None else r2)*s) for s in ring]
        f = [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
        if cap:
            f.extend((tuple(reversed(range(n))),tuple(range(n,2*n))))
        self.add(key,v,f)

    def post(self,key,x,y,z,top,r,r2=None,n=10,cap=True):
        self.cylinder(key,(x,y,z),(x,y,top),r,r2,n,cap)

    def finish(self,collection,root,palette):
        if not self.f:
            return
        name = f"{STEEL_ID} {self.name}"
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.v,[],self.f)
        mesh.update()
        order = dict.fromkeys(self.keys)
        slots = {name:i for i,name in enumerate(order)}
        for k in order:
            mesh.materials.append(palette[k])
        mesh.polygons.foreach_set('material_index',[slots[k] for k in self.keys])
        if self.smooth:
            mesh.polygons.foreach_set('use_smooth',[i in self.smooth for i in range(len(self.f))])
        size = {'Mown turf':(5.8,5.8),'Burnt brick':(3.64,1.80),'Weathered pier':(3.,3.),'River paving':(4.5,4.5)}
        if not order.keys().isdisjoint(size):
            uv = mesh.uv_layers.new(name='Metric')
            data = []
            for k,poly in zip(self.keys,self.f):
                if k in size:
                    p,q,r = [Vector(self.v[i]) for i in poly[:3]]
                    normal = (q-p).cross(r-p)
                    axis = max(range(3),key=lambda i:abs(normal[i]))
                    i,j = ((1,2),(0,2),(0,1))[axis]
                    w,h = size[k]
                    for ind in poly:
                        xyz = self.v[ind]
                        data.extend((xyz[i]/w,xyz[j]/h))
                else:
                    data.extend([0.]*(2*len(poly)))
            uv.data.foreach_set("uv",data)
        ob = bpy.data.objects.new(name,mesh)
        collection.objects.link(ob)
        ob.parent = root


def _at(photo_x):
    # Northern elevation rectified from the river panorama.
    return EAST + (photo_x-36) * (WEST-EAST) / 1567.


def _rail(b, x0,x1,y,z, depth=.65):
    n = max(1,round((x1-x0)/1.85))
    b.block('Iron',x0,x1,y-.045,y+.045,z+1.02,z+1.08)
    b.block('Iron',x0,x1,y-.035,y+.035,z+.08,z+.14)
    b.quad('Glare',(x0,y,z+.12),(x1,y,z+.12),(x1,y,z+1.04),(x0,y,z+1.04))
    for i in range(n+1):
        x = x0+(x1-x0)*i/n
        b.box('Iron',x,y,z+.54,.053,.053,1.06)
    for x in (x0,x1):
        b.box('Iron',x,y+depth*.5,z+1.05,.045,depth,.055)


def _glass(b,rng,x0,x1,z0,z1,y,kind='retail'):
    """Recessed shopfront or high-level clerestory, with chamber behind glass."""
    span = x1-x0
    if span < .08:
        return
    rear = y+1.54
    n = max(1,round(span/(1.85 if kind=='retail' else 1.61)))
    mid = (z0+z1)*.5
    h = z1-z0
    b.block('Dark grout',x0,x1,y-.08,rear+.01,z0,z0+.09)
    b.block('Iron',x0,x1,y-.08,rear+.01,z1-.11,z1)
    b.block('Atrium',x0,x0+.06,y,rear,z0,z1)
    b.block('Atrium',x1-.06,x1,y,rear,z0,z1)
    b.quad('Glare',(x0,y,z0+.08),(x1,y,z0+.08),(x1,y,z1-.09),(x0,y,z1-.09))
    for i in range(n+1):
        x = x0+span*i/n
        b.box('Iron',x,y-.027,mid,.078 if i in (0,n) else .046,.095,h-.045)
    lit = rng.random() < (.58 if kind=='retail' else .18)
    temp = rng.choice(['Distant amber','Distant ivory'])
    b.quad('Shade' if not lit else 'Tea pane',(x0,rear,z0),(x1,rear,z0),(x1,rear,z1),(x0,rear,z1))
    for i in range(n):
        a = x0+span*i/n
        c = x0+span*(i+1)/n
        if lit:
            # Interior silhouettes and cove light, without turning an entire bay into a lightbox.
            floor = z0+h*rng.uniform(.08,.33)
            cornice = z1-.21*h
            tint = temp if rng.random()<.66 else 'Tea pane'
            b.quad(tint,(a,rear-.08,floor),(c,rear-.08,floor),
                   (c,rear-.08,cornice),(a,rear-.08,cornice))
            if i%3!=2:
                b.box('Glow',(a+c)/2,y+.71,z1-.224,(c-a)*.84,.032,.027)
            for j in range(rng.choice((0,1,2))):
                u = a+(.28+.42*j)*(c-a)
                b.box('Old iron',u,rear-.18,mid,.037,.04,h-.24)
            if kind=='retail':
                b.box('Rattan',(a+c)*.5,y+.9,z0+.61,(c-a)*.91,.29,.92)
                b.box('Brass',(a+c)*.5,y+.9,z0+1.082,(c-a)*.96,.34,.055)
                if i%2==0:
                    b.post('Iron',(a+c)*.5,y+.92,z1-1.23,z1-.13,.018,n=5,cap=False)
                    b.post('Glow',(a+c)*.5,y+.92,z1-1.29,z1-1.12,.112,.033,n=8)
            if i%3==1:
                for k in range(3):
                    b.box('Duct',(a+c)/2,y+.9,cornice-.119*k,c-a,.1,.036)
        elif rng.random()<.54:
            b.quad('Sky pane',(a,rear-.05,z0),(c,rear-.05,z0),
                   (c,rear-.05,z1),(a,rear-.05,z1))
    if kind == 'retail':
        b.box('Iron',(x0+x1)/2,y-.024,z0+h*.74,span,.092,.054)
        b.box('Iron',(x0+x1)/2,y-.035,z0+.135,span,.07,.19)
        for dx in (-.068,.068):
            x = x0+span*(n//2)/n+dx
            b.box('Brass',x,y-.135,z0+1.16,.027,.035,.67)
            for z in (z0+.85,z0+1.46):
                b.box('Iron',x,y-.09,z,.022,.1,.021)
    elif kind == 'truss':
        for i in range(2):
            a,c = x0+span*i/2, x0+span*(i+1)/2
            b.beam('Concrete cap',(a,y+.38,z1-.07 if i==0 else z0+.11),
                   (c,y+.38,z0+.11 if i==0 else z1-.07),.14,.14)


def _mifa_openings():
    # Native SH1862 coordinates, alternating min/max per Blender axis.
    north = 'SH1862 01 Retained north wall and galleries'
    vault = 'SH1862 02 Vaults and northlight'
    split = -87.715 + 719 * 201.1 / 1567
    middle = (-34.85, 109.50, 16.60, 28.48, -.05, 22.80)
    east = (-34.85, -15.35, 2.45, 16.60, -.05, 22.80)
    west = (63.55, 85.40, 2.45, 16.60, -.05, 22.80)
    theatre = (-86.995, -44., 1.75, 27.99, 5.30, 22.50)
    vestibule = (-44., -34.85, 20., 27.99, 5.30, 9.60)
    lo = -87.715 + 1200 * 201.1 / 1567
    hi = -87.715 + 1268 * 201.1 / 1567
    reveal = (lo + .06, hi - .06, -1.56, 2.45, -.04, 9.49)
    return [
        (north, 'Dark grout', (-87.715, 113.385, -1.56, 28.48, 4.115, 4.29),
         [middle, east, west, reveal]),
        (north, 'Atrium', (-86.995, 112.665, 1.75, 27.99, 4.36, 17.70),
         [middle, east, west, theatre, vestibule, reveal]),
        (north, 'Atrium', (-86.995, split, 1.75, 27.99, 17.68, 23.53),
         [middle, east, theatre]),
        (north, 'Atrium', (-87.085, -15.05, 2., 27.99, -.04, 4.04), [middle, east]),
        (north, 'Atrium', (15.05, 109.945, 2., 27.99, -.04, 4.04), [middle, west, reveal]),
        (north, 'Iron', (lo, hi, -.55, -.48, .065, .255),
         [(69.945, 71.46, -.55, -.48, .065, .255)]),
        (vault, 'Shade', (-87.185, 112.525, 27.60, 42.83, 3.82, 13.81),
         [(-34.85, 109.50, 27.60, 37.65, 3.82, 13.81),
          (-34.85, -15.35, 37.65, 42.46, 3.82, 13.81),
          (63.55, 85.40, 37.65, 42.46, 3.82, 13.81)]),
        (vault, 'Dark grout', (split, 113.385, -1.26, 28.42, 17.60, 18.27),
         [(63.55, 85.40, 2.45, 27.90, 17.60, 18.27)]),
    ]


def _mifa_north_panes():
    # Only the double-height opening between pixels 1236 and 1304 of
    # the rectified north elevation, as specified by _north and _glass.
    lo = -87.715 + 1200 * 201.1 / 1567
    hi = -87.715 + 1268 * 201.1 / 1567
    def pane(x0, x1, d, a=.025, b=9.6):
        return [(x0, d, a), (x1, d, a), (x1, d, b), (x0, d, b)]
    yield 'Shade', pane(lo, hi, 1.06), []
    for i in range(4):
        yield 'Sky pane', pane(lo+i*(hi-lo)/5, lo+(i+1)*(hi-lo)/5, 1.01), []
    yield 'Glare', pane(lo, hi, -.48, .105, 9.51), [
        pane(lo, 69.945, -.48, .105, 9.51),
        pane(71.46, hi, -.48, .105, 9.51),
        pane(69.945, 71.46, -.48, 3.028, 9.51),
    ]


def _mifa_remainder(box, cuts):
    # Grid aligned to the cut planes. Shared faces and hidden partitions
    # are omitted. The same vertex is reused on both sides of each seam.
    from itertools import product
    ranges = [box[i:i+2] for i in (0, 2, 4)]
    grid = [sorted({a, b} | {c for cut in cuts for c in cut[2*i:2*i+2] if a < c < b})
            for i, (a, b) in enumerate(ranges)]
    cells = set()
    for ijk in product(*(range(len(axis) - 1) for axis in grid)):
        center = [(axis[i] + axis[i+1]) * .5 for axis, i in zip(grid, ijk)]
        if not any(all(cut[2*i] < u < cut[2*i + 1] for i, u in enumerate(center)) for cut in cuts):
            cells.add(ijk)
    for ijk in sorted(cells):
        for axis, sign in product(range(3), (-1, 1)):
            neighbour = list(ijk)
            neighbour[axis] += sign
            if tuple(neighbour) in cells:
                continue
            face = []
            for u, v in ((0, 0), (1, 0), (1, 1), (0, 1)):
                index = list(ijk)
                index[axis] += int(sign > 0)
                index[(axis+1) % 3] += u
                index[(axis+2) % 3] += v
                face.append(tuple(d[i] for i, d in zip(index, grid)))
            yield face if sign > 0 else face[::-1]


def trim_mifa_hall():
    """Once on the authored Pro file, before installing mifaHall and mifaStage."""
    import bmesh
    from itertools import product
    edits = {}
    ledger = {}
    try:
        for name, role, box, cuts in _mifa_openings():
            obj = bpy.data.objects[name]
            if (obj.type != 'MESH' or obj.data.users != 1 or obj.mode != 'OBJECT' or
                    obj.parent.get('spaceId') != 'authored/pudong/shipyard1862'):
                raise RuntimeError('MIFA shell changed: ' + name)
            if name not in edits:
                bm = bmesh.new()
                bm.from_mesh(obj.data)
                edits[name] = bm
                ledger[name] = [len(bm.faces), 0, 0]
            bm = edits[name]
            slot = obj.data.materials.find('SH1862 ' + role)
            if slot < 0:
                raise RuntimeError('Missing MIFA material ' + role)
            corners = list(product(*(box[i:i+2] for i in (0, 2, 4))))
            def matches(v):
                return all(min(abs(v.co[i]-box[i*2+j]) for j in (0, 1)) < .00008 for i in range(3))
            faces = {f for f in bm.faces if f.material_index == slot and len(f.verts) == 4
                     and all(matches(v) for v in f.verts)}
            old = {v for f in faces for v in f.verts}
            if (len(faces) != 6 or len(old) != 8 or {f for v in old for f in v.link_faces} != faces
                    or any(not any(all(abs(v.co[i]-c[i]) < .00008 for i in range(3))
                                   for v in old) for c in corners)):
                raise RuntimeError('Expected isolated MIFA cuboid: ' + repr((name, role, box)))
            bmesh.ops.delete(bm, geom=list(old), context='VERTS')
            ledger[name][1] += 6
            points = {}
            for ring in _mifa_remainder(box, cuts):
                for p in ring:
                    if p not in points:
                        points[p] = bm.verts.new(p)
                face = bm.faces.new([points[p] for p in ring])
                face.material_index = slot
                ledger[name][2] += 1
            if any(not e.is_manifold for v in points.values() for e in v.link_edges):
                raise RuntimeError('MIFA cut edge is not closed: ' + role)
        name = 'SH1862 01 Retained north wall and galleries'
        bm = edits[name]
        for role, ring, fill in _mifa_north_panes():
            slot = bpy.data.objects[name].data.materials.find('SH1862 ' + role)
            def on_ring(v):
                return any(all(abs(v.co[i]-p[i]) < .00008 for i in range(3)) for p in ring)
            faces = [f for f in bm.faces if f.material_index == slot and len(f.verts) == 4
                     and all(on_ring(v) for v in f.verts)]
            if len(faces) != 1 or any(len(v.link_faces) != 1 for v in faces[0].verts):
                raise RuntimeError('Expected one isolated MIFA pane: ' + role)
            bmesh.ops.delete(bm, geom=list(faces[0].verts), context='VERTS')
            ledger[name][1] += 1
            for replacement in fill:
                face = bm.faces.new([bm.verts.new(p) for p in replacement])
                face.material_index = slot
                ledger[name][2] += 1
        for name, bm in edits.items():
            before, removed, added = ledger[name]
            if len(bm.faces) != before - removed + added:
                raise RuntimeError('Unexpected MIFA shell face count')
        for name, bm in edits.items():
            bm.normal_update()
            bm.to_mesh(bpy.data.objects[name].data)
            bpy.data.objects[name].data.update()
        return ledger
    finally:
        for bm in edits.values():
            bm.free()


def _north(b,rng):
    # Horizontal bond beams, former foundry window widths and reconstructed loggias.
    # Aperture data remains in photo pixels, so the split at the level change is stable.
    f = FRONT
    split = _at(755)
    bands = [4.31,6.77,9.82,12.48,15.25,18.02,20.88,23.66]
    high = [(54,121),(149,216),(244,312),(340,407),(436,504),(532,599),
            (628,696),(720,741),(768,835),(863,929),(957,976),
            (1002,1068),(1098,1117),(1143,1209),(1237,1303),(1331,1399),(1427,1494),(1522,1589)]
    loggias = [(633,836,5.44,9.82,3.12),(862,975,9.82,15.25,2.72),(1000,1216,14.92,18.02,2.44)]
    for i,z in enumerate(bands):
        end = WEST if i < 6 else split
        occlusions = [(a[0],a[1]) for a in loggias if a[2]<z-.02 and z+.02<a[3]]
        if i in (0,1):
            occlusions += [(1236,1304)]
        cur = EAST
        for left,right in occlusions+[(1603,1603)]:
            limit = min(end,_at(left))
            if limit>cur:
                b.block('Weathered pier',cur,limit,f-.15,f+.72,z-.237,z+.224)
                b.block('Concrete cap',cur,limit,f-.19,f+.19,z+.154,z+.229)
                b.block('Dark grout',cur,limit,f-.11,f-.045,z-.251,z-.218)
            cur = _at(right)
        if i == len(bands)-1:
            break
        top = bands[i+1]
        lo,hi = z+.223,top-.237
        if i==5:
            end = split
        opens = []
        for a,c in high:
            if _at(a) >= end-.05:
                continue
            if any(lo<tz and hi>bz and a<right and c>left for left,right,bz,tz,_ in loggias):
                continue
            if i in (0,1) and a==1237:
                continue
            if i in (1,4,6):
                opens.append((a,c,'truss' if i>=4 and (a>=436 or a==340) else 'showroom'))
        cuts = [(a,c,'recess') for a,c,z0,z1,_ in loggias if z1>lo and z0<hi]
        if i in (0,1):
            cuts.append((1236,1304,'recess'))
        cur = EAST
        for left,right,kind in sorted(opens+cuts)+[(1603,1603,'recess')]:
            edge = min(_at(left),end)
            if edge > cur:
                b.block('Burnt brick',cur,edge,f,f+.45,lo,hi)
            if kind != 'recess':
                _glass(b,rng,edge,min(_at(right),end),lo,hi,f+.21,kind)
            cur = _at(right)
    # Four distinct large openings in the older elevation.
    b.block('Burnt brick',_at(1000),_at(1216),f,f+.44,12.7,14.91)
    b.block('Burnt brick',_at(633),_at(836),f,f+.44,4.53,5.38)
    _glass(b,rng,_at(1236),_at(1304),.025,9.6,f+1.32)
    for a,c,z,top,depth in loggias:
        l,r = _at(a),_at(c)
        _glass(b,rng,l,r,z,top-.21,f+.34,'showroom')
        for x in (l+.09,(l+r)/2,r-.09):
            b.box('Old iron',x,f+.05,(z+top)*.5,.29,.36,top-z)
        b.block('Iron',l-.12,r+.12,f-depth,f+.37,z-.28,z+.004)
        b.block('Zinc seam',l-.17,r+.17,f-depth-.038,f-depth+.13,z-.13,z+.014)
        b.block('Brass',l-.13,r+.13,f-depth-.042,f-depth+.04,z-.16,z-.14)
        _rail(b,l,r,f-depth+.115,z,depth-.12)
        for k in range(round((r-l)/1.55)+1):
            x = l+(r-l)*k/round((r-l)/1.55)
            b.beam('Duct',(x,f-.03,z-.53),(x,f-depth+.06,z-.31),.086,.11)
    # Upper short returns where the roofs step, steel rainheads and masonry end columns.
    for px in (39,137,232,326,422,521,613,751,992,1220,1415,1597):
        x = _at(px)
        top = 23.65 if x < split else 18.02
        for a,z in enumerate(bands[:6 if x>=split else 8]):
            b.box('Weathered pier',x,f-.124,z,.87,.235,.62)
        if px in (39,137,232,326,751,1597):
            b.post('Duct',x,f-.314, .22,top+.28,.09,n=8)
            for z in bands:
                if z<top:
                    b.post('Old iron',x,f-.314,z-.06,z+.06,.124,n=8)
            b.post('Iron',x,f-.314,top-.14,top+.07,.15,.225,n=8)
    # Bay reveals and deep brick jambs on both sides of the reserved shop.
    left = [(53,121),(149,216),(244,312),(340,407),(436,504),(532,590)]
    right = [(868,933),(958,977),(1002,1069),(1098,1118),(1144,1208),
             (1236,1304),(1332,1399),(1427,1494),(1522,1589)]
    for a,c,spans in ((EAST,-15.,left),(15.,WEST,right)):
        x0 = a
        for ix,(left_px,right_px) in enumerate(spans+[(1603,1603)]):
            x1 = min(c,_at(left_px))
            if x1>x0:
                b.block('Burnt brick',x0,x1,f,.51,0.,4.076)
                b.block('Weathered pier',x0,x1,f-.12,f+.15,0.,.36)
                b.block('Weathered pier',x0,x1,f-.135,f+.15,1.16,1.47)
            if right_px < 1603 and left_px!=1236:
                _glass(b,rng,x1,_at(right_px),.018,4.076,-.55 if left_px!=532 else .46)
            x0 = _at(right_px)
    for side in (-1,1):
        x = side*15.28
        b.box('Weathered pier',x,-.27,2.06,.56,3.15,4.12)
    # Floor plate over the restaurant. Its lower face clears the 4 m glazing.
    b.block('Dark grout',EAST,WEST,f+.24,28.48,4.115,4.29)
    b.block('Atrium',EAST+.72,WEST-.72,1.75,27.99,4.36,17.7)
    b.block('Atrium',EAST+.72,split,1.75,27.99,17.68,23.53)
    for x0,x1 in ((EAST+.63,-15.05),(15.05,WEST-3.44)):
        b.block('Atrium',x0,x1,2.,27.99,-.04,4.04)


def _arch_point(y0,y1,eave,rise,t):
    radius = ((y1-y0)**2*.25+rise*rise)/(2*rise)
    angle = math.asin((y1-y0)*.5/radius)*(t*2.-1.)
    return ((y0+y1)/2 + radius*sin(angle), eave+rise-radius*(1.-cos(angle)))


def _roof(b,rng,x0,x1,y0,y1,eave,rise,part):
    # Two different radii on the main hall, separated by an exposed terra-cotta gable.
    n = 20 if part in ('east','west') else 12
    arc = [_arch_point(y0,y1,eave,rise,k/n) for k in range(n+1)]
    for side,y in [(-1,y0),(1,y1)]:
        b.box('Iron',(x0+x1)/2,y,eave-.05,x1-x0,.39,.31)
        b.box('Zinc seam',(x0+x1)/2,y+side*.18,eave+.10,x1-x0,.16,.08)
    for i,((a,h0),(c,h1)) in enumerate(zip(arc,arc[1:])):
        b.quad('Zinc',(x0,a,h0),(x1,a,h0),(x1,c,h1),(x0,c,h1))
        b.quad('Zinc seam',(x0,a-.029,h0+.016),(x1,a-.029,h0+.016),
               (x1,a+.029,h0+.016),(x0,a+.029,h0+.016))
        for x in (x0,x1):
            b.beam('Iron',(x,a,h0-.07),(x,c,h1-.07),.21,.26)
    count = round((x1-x0)/1.18)
    for k in range(1,count):
        x = x0+(x1-x0)*k/count
        for i in range(0,n):
            y,h = arc[i]
            y2,h2 = arc[i+1]
            b.quad('Zinc seam',(x-.028,y,h+.018),(x+.028,y,h+.018),
                   (x+.028,y2,h2+.018),(x-.028,y2,h2+.018))
            if part=='west' and ((k<26 or 46<k<68 or k>83) and 2<=i<15) and rng.random()<.157:
                b.quad('Sky pane',(x+.035,y+.05,h+.082),(x+1.119,y+.05,h+.082),
                       (x+1.119,y2-.05,h2+.082),(x+.035,y2-.05,h2+.082))
    if part in ('east','west'):
        for k in ((.28,.48,.79) if part=='west' else (.48,.91)):
            x = x0+(x1-x0)*k
            y,h = arc[n//2]
            b.box('Iron',x,y,h+.08,2.78,3.4,.24)
            for j in range(9):
                b.box('Zinc seam',x,y+(j-4)*.374,h+.236,2.71,.32,.094)


def _screen(b,rng,orig,axis,normal,length,base,ceiling,spacing=.39,row=.153):
    """Perforated fired-clay hanging screen on tensioned 8 mm steel wires."""
    def p(d,offset,z):
        return (orig[0]+axis[0]*d+normal[0]*offset,orig[1]+axis[1]*d+normal[1]*offset,z)
    n = round(length/spacing)
    dx = length/n
    # Sparse towards the entrance; the cables themselves are continuous.
    for i in range(n+1):
        x = i*dx
        top = ceiling(x/length)
        b.beam('Pewter',p(x,-.024,base-.055),p(x,-.024,top),.009,.009)
        if i==n:
            continue
        hi = min(top,ceiling((x+dx)/length))
        mix = .31*sin(pi*i/n) if n>60 else .18
        count = int((hi-base)/row)
        for j in range(count):
            z = base+j*row
            dense = .50+mix+.18*j/count+.08*sin(i*.31+j*.24)
            if rng.random()>dense:
                continue
            # The central panel reads as four hues. Bricks stay individually legible at grazing angles.
            col = rng.choices(('Clay0','Clay1','Clay2','Clay3'),weights=(2.5,4.,3.3,1.6))[0]
            edge = .009
            a,c = x+edge,x+dx-edge
            h = z+row-.023
            d = rng.uniform(.013,.044)
            # Solid front plus two reveals, with backing set off behind the tension wires.
            v = (p(a,d,z),p(c,d,z),p(c,d,h),p(a,d,h),p(a,-.045,z),p(c,-.045,z),p(c,-.045,h),p(a,-.045,h))
            faces = ((0,1,2,3),(0,4,5,1))
            if axis[0] == 0.:
                faces += ((0,3,7,4),(1,5,6,2),(3,2,6,7))
            b.add(col,v,faces)
    b.beam('Iron',p(0,-.06,base-.07),p(length,-.06,base-.07),.21,.19)
    for i in range(1,math.ceil(length/3)):
        x = i*3.
        if x<length:
            b.beam('Iron',p(x,-.25,base-.12),p(x,-.25,ceiling(x/length)),.17,.15)


def _halls(roof,screen,truss,rng):
    f = FRONT
    rear = f+30.38
    rear2 = rear+14.85
    split = _at(755)
    west_eave, east_eave = 18.42,24.02
    for x0,x1,e,r,label in ((EAST,split,east_eave,4.08,'east'),(split,WEST,west_eave,4.15,'west')):
        _roof(roof,rng,x0-.06,x1+.06,f-.24,rear+.08,e,r,label)
        # Rectangular undercroft volume kept separate from the curved roof.
        roof.block('Dark grout',x0,x1,f+.54,rear-.16,e-.82,e-.15)
        for side,x in ((1,x1),(-1,x0)):
            arc = [_arch_point(f,rear,e,r,i/20) for i in range(21)]
            z = e-.53
            face = [(x-side*.63,f,z),(x-side*.63,rear,z)]
            face.extend((x-side*.63,y,h-.14) for y,h in reversed(arc))
            roof.face('Shade' if side>0 else 'Burnt brick',face if side>0 else list(reversed(face)))
        # Structural stand-off, underside flange and visible sloped truss web.
        for idx in range(round((x1-x0)/12)+1):
            x = min(x1-.64,x0+.32+(x1-x0)*idx/round((x1-x0)/12))
            truss.box('Old iron',x,(f+rear)*.5,e-.34,.2,rear-f,.24)
            for k in range(8):
                y,h = _arch_point(f,rear,e,r,k/8)
                y2,h2 = _arch_point(f,rear,e,r,(k+1)/8)
                truss.beam('Old iron',(x,y,h-.23),(x,y2,h2-.23),.14,.16)
                truss.beam('Old iron',(x,y,(h-.25) if k%2==0 else e-.34),
                           (x,y2,(h2-.25) if k%2 else e-.34),.1,.12)
    # Low southern workshop with a smaller raised strip of northlight.
    _roof(roof,rng,EAST,WEST,rear,rear2,13.85,2.37,'south')
    mid = (rear+rear2)*.5
    roof.block('Shade',EAST,WEST,mid-3.06,mid+3.06,15.72,17.91)
    _roof(roof,rng,EAST,WEST,mid-3.1,mid+3.1,17.94,.46,'ridge')
    roof.block('Shade',EAST+.53,WEST-.86,rear-.98,rear2-.6,3.82,13.81)
    # Western double curve. Behind the screen is a shadowed glass wall.
    for y0,y1,eave,rise in ((f,rear,west_eave,4.15),(rear,rear2,13.85,2.37)):
        screen.block('Sky pane',WEST-1.41,WEST-.87,y0,y1,5.4,eave-.07)
        screen.block('Shade',WEST-3.,WEST-2.71,y0,y1,.03,5.41)
        screen.quad('Glare',(WEST-.74,y0,.03),(WEST-.74,y1,.03),
                    (WEST-.74,y1,5.38),(WEST-.74,y0,5.38))
        for k in range(round((y1-y0)/3)):
            cy=y0+(k+.5)*3.
            screen.box('Old iron',WEST-1.7,cy,2.74,1.34,.074,5.48)
            if k%3!=1:
                screen.box('Distant amber' if k%2 else 'Tea pane',WEST-2.65,cy,2.95,.07,2.78,2.13)
                screen.box('Distant ivory',WEST-1.41,cy,4.78,.34,2.57,.041)
        screen.box('Concrete cap',WEST-1.5,(y0+y1)/2,.04,3.71,y1-y0,.13)
        _screen(screen,rng,(WEST,y0),(0.,1.),(1.,0.),y1-y0,5.47,
                lambda t: _arch_point(y0,y1,eave,rise,t)[1]-.14)
        for i in range(1+round((y1-y0)/2.)):
            y = y0+(y1-y0)*i/round((y1-y0)/2.)
            truss.box('Iron',WEST-.66,y,2.69,.115,.085,5.38)
            truss.box('Duct',WEST-.56,y,5.31,1.26,.083,.13)
            if i%3==0:
                truss.box('Iron',WEST-.89,y,2.68,.28,.32,5.36)
        truss.box('Iron',WEST-.38,(y0+y1)/2,5.31,1.,y1-y0,.16)
        truss.box('Iron',WEST-.68,(y0+y1)/2,3.45,.14,y1-y0,.087)
    _screen(screen,rng,(split,f),(0.,1.),(1.,0.),rear-f,21.22,
            lambda t: _arch_point(f,rear,east_eave,4.08,t)[1]-.14,spacing=.42,row=.159)
    # East elevation, industrial stair tower, stacks and large opening.
    truss.block('Burnt brick',EAST,EAST+.54,f,rear,0.,east_eave-.05)
    truss.block('Burnt brick',EAST,EAST+.55,rear,rear2,0.,13.95)
    for z in (1.38,4.31,6.77,9.82,12.48,15.25,18.02,20.88,23.66):
        truss.box('Weathered pier',EAST-.06,(f+rear)/2,z,.35,rear-f,.43)
    for z in (2.45,8.32,16.65,22.36):
        for i in range(3):
            y = f+5.+10*i
            truss.box('Sky pane',EAST-.055,y,z,.16,8.1,1.85)
            for j in range(7):
                truss.box('Iron',EAST-.15,y+(j-3)*1.35,z,.082,.074,1.89)
    for i in range(6):
        z = 4.3+i*3.04
        for x in (EAST-2.33,EAST-.28):
            for y in (f+1.,f+5.4):
                if i==0:
                    truss.box('Weathered pier',x,y,10.8,.29,.29,21.6)
            truss.beam('Pewter',(x,f+1.,z-2.87 if i%2 else z),(x,f+5.4,z if i%2 else z-2.87),.18)
        truss.box('Concrete cap',EAST-1.4,f+3.22,z,2.97,4.72,.18)
    # South: preserved pale precast concrete diagonals with exposed steel framing.
    n = 17
    for i in range(n+1):
        x = EAST+(WEST-EAST)*i/n
        truss.box('Weathered pier',x,rear2,6.8,.65,.73,13.6)
        truss.box('Weathered pier',x,rear2,9.55,1.18,1.36,.74)
        if i<n:
            end = EAST+(WEST-EAST)*(i+1)/n
            for j in range(3):
                truss.beam('Concrete cap',(x+j*(end-x)/3,rear2,10.15 if j%2 else 13.57),
                           (x+(j+1)*(end-x)/3,rear2,13.57 if j%2 else 10.15),.26,.33)
            for j in range(7):
                a = x+(end-x)*j/7
                truss.box('Iron',a,rear2-.41,4.63,.093,.11,9.26)
            truss.box('Sky pane',(x+end)/2,rear2-.7,4.67,end-x,.14,9.34)
    truss.box('Weathered pier',(WEST+EAST)/2,rear2,9.83,WEST-EAST,.75,.52)
    truss.box('Duct',(WEST+EAST)/2,rear2,13.55,WEST-EAST,.74,.46)
    # Short southern screen alongside the taller theatre.
    _screen(screen,rng,(EAST+47.,rear2+.65),(-1.,0.),(0.,1.),47.,5.4,
            lambda t:13.68,spacing=.46,row=.166)


def _stage_opening():
    # SH1862 local axes. Preserve original exterior surfaces outside the
    # stage aperture. The existing east stairs, stacks and adjacent windows
    # belong to other components and are never selected.
    defs = [
        ('Burnt brick', (-87.715, -87.175, -1.80, 28.58, 0., 23.97), (3.64, 1.80)),
        ('Weathered pier', (-87.95, -87.60, -1.80, 28.58, 6.555, 6.985), (3., 3.)),
        ('Weathered pier', (-87.95, -87.60, -1.80, 28.58, 9.605, 10.035), (3., 3.)),
        ('Sky pane', (-87.85, -87.69, 9.15, 17.25, 7.395, 9.245), None),
    ]
    for j in range(7):
        y = 13.2 + (j-3)*1.35
        defs.append(('Iron', (-87.906, -87.824, y-.037, y+.037, 7.375, 9.265), None))
    return defs


def _stage_returns(box):
    # A through-opening normal to X. Cut only the original wall or bond
    # beam. Retain metric UV projection on both jambs, sill and lintel.
    x0, x1, y0, y1, z0, z1 = box
    ys = sorted({y0, y1} | {y for y in (7.50, 18.90) if y0 < y < y1})
    zs = sorted({z0, z1} | {z for z in (6.30, 11.35) if z0 < z < z1})
    occupied = {(i, j) for i, (a, b) in enumerate(zip(ys, ys[1:]))
                for j, (l, h) in enumerate(zip(zs, zs[1:]))
                if b <= 7.50 or a >= 18.90 or h <= 6.30 or l >= 11.35}
    for i, j in sorted(occupied):
        a, b, l, h = ys[i], ys[i+1], zs[j], zs[j+1]
        west = [(x1, a, l), (x1, b, l), (x1, b, h), (x1, a, h)]
        east = [(x0, y, z) for _, y, z in west]
        yield west
        yield east[::-1]
        for k, neighbour in enumerate(((i,j-1), (i+1,j), (i,j+1), (i-1,j))):
            if neighbour not in occupied:
                r = (k+1) % 4
                yield [east[k], east[r], west[r], west[k]]


def trim_mifa_stage():
    """Open the stage window once on the existing master, no site regeneration."""
    import bmesh
    from itertools import product
    name = 'SH1862 04 Industrial frame and end walls'
    ob = bpy.data.objects[name]
    if (ob.type != 'MESH' or ob.mode != 'OBJECT' or ob.data.users != 1 or
            not ob.parent or ob.parent.get('spaceId') != 'authored/pudong/shipyard1862'):
        raise RuntimeError('Expected standalone SH1862 end wall')
    bm = bmesh.new()
    try:
        bm.from_mesh(ob.data)
        before = len(bm.faces)
        uv = bm.loops.layers.uv.get('Metric')
        if not uv:
            raise RuntimeError('SH1862 Metric map missing')
        removed = added = 0
        for role, box, size in _stage_opening():
            slot = ob.data.materials.find('SH1862 ' + role)
            def match(v):
                return all(min(abs(v.co[i]-p) for p in box[2*i:2*i+2]) < .00008 for i in range(3))
            faces = {f for f in bm.faces if f.material_index == slot and len(f.verts)==4 and all(match(v) for v in f.verts)}
            old = {v for f in faces for v in f.verts}
            corners = product(box[:2], box[2:4], box[4:])
            if (slot < 0 or len(faces)!=6 or len(old)!=8 or {f for v in old for f in v.link_faces} != faces or
                    any(not any(all(abs(v.co[i]-p[i]) < .00008 for i in range(3)) for v in old) for p in corners)):
                raise RuntimeError('Unexpected SH1862 end-wall cuboid ' + repr((role,box)))
            removed += len(faces)
            bmesh.ops.delete(bm, geom=list(old), context='VERTS')
            vertices = {}
            for ring in _stage_returns(box):
                for p in ring:
                    if p not in vertices:
                        vertices[p] = bm.verts.new(p)
                f = bm.faces.new([vertices[p] for p in ring])
                f.material_index = slot
                u, v = [k for k in range(3) if len({p[k] for p in ring}) > 1]
                for loop in f.loops:
                    loop[uv].uv = (loop.vert.co[u]/size[0], loop.vert.co[v]/size[1])
                added += 1
            if any(not e.is_manifold for v in vertices.values() for e in v.link_edges):
                raise RuntimeError('Unclosed reveal ' + role)
        if (removed, added, len(bm.faces)-before) != (66, 56, -10):
            raise RuntimeError('Unexpected SH1862 aperture count')
        bm.normal_update()
        bm.to_mesh(ob.data)
        ob.data.update()
        return {name: [before, removed, added]}
    finally:
        bm.free()


def _pipes(b):
    # Four preserved tapered exhaust stacks in two pairs, plus two on the east return.
    f = FRONT
    for i,(px,rad,bottom,height) in enumerate(((212,.62,11.,30.45),(311,.62,11.,30.45),
                                                 (520,.315,9.1,28.7),(603,.315,9.1,28.7))):
        x,y = _at(px),f-(1.93 if i<2 else 1.55)
        top = height-.79
        bulge = 1.20 if i<2 else .79
        b.post('Iron',x,y,bottom-.67,bottom+.52,bulge*.61,bulge,16)
        b.post('Duct',x,y,bottom+.52,bottom+4.72,bulge,n=16)
        b.post('Iron',x,y,bottom+4.72,bottom+5.14,bulge,rad,16)
        b.post('Duct',x,y,bottom+5.14,top,rad,n=16)
        for z in (bottom+.54,bottom+1.02,bottom+4.62,bottom+4.77):
            b.post('Old iron',x,y,z-.036,z+.036,bulge+.071,n=16)
        for z in (bottom+6.41,19.99,23.95,top-.05):
            b.post('Iron',x,y,z-.038,z+.038,rad+.052,n=16)
        # Flared gooseneck and dark bore.
        bend = (x-.41,y-.46,height)
        b.cylinder('Duct',(x,y,top-.24),bend,rad,rad*.99,16)
        b.cylinder('Iron',bend,(x-.49,y-.55,height+.155),rad*1.06,rad*1.06,16)
        b.cylinder('Atrium',(x-.49,y-.55,height+.154),(x-.51,y-.575,height+.19),rad*.86,n=16)
        for z in (bottom+.67,bottom+4.15,19.98,23.4):
            b.beam('Old iron',(x,y,z),(x,f+.29,z),.2,.18)
        for dir in (-1,1):
            b.beam('Old iron',(x+dir*2.,y,bottom+.46),(x+dir*2.,f,bottom-1.44),.12,.18)
            b.beam('Old iron',(x+dir*2.,y,bottom+.46),(x+dir*2.,f,bottom+2.4),.092,.095)
        b.box('Iron',x,y,bottom+.38,4.31,3.32,.21)
        # Access ladders along the old flue.
        if i<2:
            lx = x-bulge-.39
            for offset in (-.27,.27):
                b.box('Pewter',lx+offset,y,bottom+2.9,.043,.057,6.13)
            for k in range(17):
                b.box('Duct',lx,y,bottom+k*.34,.55,.05,.05)
        for dir in (-1,1):
            b.beam('Iron',(x,y,28.12 if i<2 else 25.4),(x+dir*3.46,f-.12,23.83),.049,.049)
    l,r = _at(135),_at(327)
    z = 12.74
    b.block('Old iron',l,r,f-3.35,f,z-.18,z)
    _rail(b,l,r,f-3.28,z,3.16)
    for i in range(15):
        x = l+(r-l)*(i+.5)/15.
        b.beam('Iron',(x,f-3.16,z-.21),(x,f,z-1.46),.089,.122)
    for y in (FRONT+11.2,FRONT+23.):
        x = EAST-1.1
        b.post('Duct',x,y,11.,29.,.45,n=12)
        b.post('Iron',x,y,11.,14.28,.98,n=12)
        b.post('Duct',x,y,14.28,14.7,.98,.45,12)
        b.cylinder('Iron',(x,y,28.82),(x-.56,y,29.8),.45,n=12)
        for z in (12.,14.,18.,23.5):
            b.box('Iron',x+1.,y,z,2.,.29,.2)


def _awning(b,x,w,shade='Silk',y=-.098,projection=2.49,upper=3.73,drop=.53):
    # Hinged folding arm cassette. Visible under the overhanging first-floor slab.
    out = y-projection
    low = upper-drop
    a,c = x-w/2,x+w/2
    b.box('Iron',x,y,upper+.018,w+.15,.161,.158)
    b.cylinder('Canvas edge' if shade=='Silk' else shade,(a,y-.079,upper),(c,y-.079,upper),.071,n=12)
    b.cylinder('Brass' if shade=='Silk' else 'Iron',(a,out,low),(c,out,low),.045,n=10)
    b.box(shade,x,out,low-.079,w,.036,.162)
    b.box('Canvas edge' if shade=='Silk' else 'Oxide',x,out-.021,low-.135,w,.015,.018)
    b.box('Glow',x,y-.091,upper-.094,w-.14,.021,.019)
    # Shallow catenary between folds; turned canvas hem, exposed hinge pivots.
    for i in range(6):
        t,u = i/6.,(i+1)/6.
        y0,y1 = y-t*projection,y-u*projection
        z0,z1 = upper-t*drop-.043*sin(pi*t),upper-u*drop-.043*sin(pi*u)
        b.quad(shade,(a,y1,z1),(c,y1,z1),(c,y0,z0),(a,y0,z0))
    n = round(w/1.6)
    for i in range(n+1):
        at = a+i*w/n
        b.beam('Canvas edge' if shade=='Silk' else 'Oxide',(at,y,upper+.005),(at,out,low+.005),.017,.015)
    for at in (a+.31,x-.25,c-.31):
        elbow = (at+(.71 if at<x-.5 else -.71),y-projection*.52,upper-drop*.52-.155)
        b.beam('Duct',(at,y-.09,upper-.096),elbow,.071,.061)
        b.beam('Duct',elbow,(at,out+.015,low-.051),.057,.054)
        b.cylinder('Pewter',(elbow[0],elbow[1],elbow[2]-.052),
                   (elbow[0],elbow[1],elbow[2]+.055),.057,n=8)
        b.box('Iron',at,y-.08,upper-.052,.16,.153,.212)


def _pillow(b,p,key,cy,cz,width,depth,height,angle):
    # An inflated, piped cushion with a sloping back and gently tucked corners.
    def q(u,v,d):
        s = .52*(abs(u)**3+abs(v)**3)-.145*abs(u*v)**4
        x = u*width*.5*(1-.093*abs(v)**5)
        y = d*depth*.5*(1.-s)-.007*cos(5.4*u)*sin(1.9*v)
        z = v*height*.5*(1-.127*abs(u)**4)+.012*sin(3.73*u)
        return p(x,cy+y*cos(angle)-z*sin(angle),cz+z*cos(angle)+y*sin(angle))
    nu,nv = 8,7
    verts = [q(2*i/nu-1.,2*j/nv-1.,side) for side in (-1.,1.) for j in range(nv+1) for i in range(nu+1)]
    offset = (nu+1)*(nv+1)
    faces = []
    for j in range(nv):
        for i in range(nu):
            k = j*(nu+1)+i
            faces += [(k,k+1,k+nu+2,k+nu+1),(k+offset,k+nu+1+offset,k+nu+2+offset,k+1+offset)]
    edges = list(range(nu+1))+[(nu+1)*j+nu for j in range(1,nv)]
    edges += [offset-i-1 for i in range(nu+1)]+[(nu+1)*j for j in range(nv-1,0,-1)]
    for a,c in zip(edges,edges[1:]+edges[:1]):
        faces.append((a,a+offset,c+offset,c))
    b.smooth.update(range(len(b.f),len(b.f)+len(faces)))
    b.add(key,verts,faces)


def _chair(b,x,y,a,detail):
    def p(u,v,z):
        return x+u*cos(a)-v*sin(a), y+u*sin(a)+v*cos(a),z
    for i in (-1,1):
        for j in (-1,1):
            b.cylinder('Iron',p(i*.204,j*.182,.018),p(i*.159,j*.128,.432),.012,.017,7,False)
        b.beam('Iron',p(.169*i,-.143,.411),p(.225*i,-.172,.657),.022)
        b.beam('Iron',p(.225*i,-.178,.652),p(.23*i,.041,.656),.026)
    b.post('Iron',x,y,.387,.435,.235,n=12)
    b.post('Rattan',x,y,.435,.475,.226,.224,n=22)
    steps = 10
    pts = [p(.23*cos(pi*i/steps),.205*sin(pi*i/steps)+.029,.657+.167*sin(pi*i/steps))
           for i in range(steps+1)]
    for i in range(steps):
        b.cylinder('Iron',pts[i],pts[i+1],.014,n=7,cap=False)
    for i in range(steps+1):
        a1 = pi*i/steps
        b.beam('Iron',p(.207*cos(a1),.182*sin(a1),.412),pts[i],.021,.013)
    if detail:
        _pillow(b,p,'Linen',.082,.636,.363,.126,.342,-.212)


def _bistro(b,rng,x,y,detail=True):
    z = .735
    b.post('Iron',x,y,.022,.055,.21,.193,14)
    b.post('Iron',x,y,.052,.672,.047,.032,9)
    b.post('Iron',x,y,.669,z-.023,.036,.163,12)
    count=44 if detail else 20
    b.post('Brass',x,y,z-.031,z-.011,.315,.32,count)
    b.post('Ivory' if detail else 'Rattan',x,y,z-.011,z+.016,.321,.322,count)
    b.post('Ivory' if detail else 'Rattan',x,y,z+.016,z+.021,.322,.314,count)
    # Candle in frosted glass with brass cap, a folded drinks list.
    b.post('Brass',x+.02,y-.03,z+.021,z+.046,.047,n=9)
    b.post('Glow',x+.02,y-.03,z+.046,z+.137,.043,.033,10)
    if detail:
        x1,y1 = x-.042,y+.172
        b.post('Iron',x1,y1,z+.018,z+.035,.066,n=10)
        b.quad('Linen',(x1-.057,y1-.02,z+.036),(x1+.057,y1-.02,z+.036),
               (x1+.057,y1+.01,z+.199),(x1-.057,y1+.01,z+.199))
        b.quad('Ivory',(x1-.057,y1+.01,z+.199),(x1+.057,y1+.01,z+.199),
               (x1+.057,y1+.04,z+.036),(x1-.057,y1+.04,z+.036))
        for i in range(5):
            b.box('Canvas edge',x1,y1-.015+.003*i,z+.077+.017*i,.078-.004*i,.005,.004)
    for s in (-1,1):
        _chair(b,x+.534*s,y+.019+rng.uniform(-.068,.052),-s*1.28+rng.uniform(-.1,.1),detail)


def _umbrella(b,x,y,r=1.48):
    n = 10
    b.post('Duct',x,y,.03,.105,.296,n=12)
    b.post('Pewter',x,y,.082,2.73,.03,n=9)
    for r0,r1,h0,h1 in ((.11,1.,2.53,2.17),(.04,.327,2.693,2.54)):
        for i in range(n):
            def p(t,s,h):
                return x+r*s*cos(2*pi*t/n),y+r*s*sin(2*pi*t/n),h
            b.quad('Silk',p(i,r0,h0),p(i,r1,h1),p(i+1,r1,h1),p(i+1,r0,h0))
            b.beam('Canvas edge',p(i,r0,h0-.017),p(i,r1,h1-.017),.026,.026)
            if r1==1.:
                b.beam('Pewter',(x,y,2.15),p(i,.48,2.36),.018)
    b.post('Brass',x,y,2.683,2.764,.049,.03,n=8)


def _terrace(b,furn,rng):
    # Only the pavement outside the shop; no floor, glazing or signs inside L104.
    spans = ((EAST,-60.2355),(-60.2355,-15.03),(-15.03,15.03),(15.03,25.),(25.,WEST))
    def track(x):
        # Actual glTF path edge, offset in local coordinates. Do not cover the running surface.
        return -3.7673+(x+60.2355)*(.00891 if x< -60.2355 else .007584)
    def pavement(x):
        return max(-3.045,track(x)+.167)
    for l,r in spans:
        inner = -.001 if l == -15.03 else -.38
        h = .018 if l == -15.03 else .014
        _parcel(b,'River paving',l,r,(inner,inner),(pavement(l),pavement(r)),-.103,h)
    for x in (-10.,0.,10.):
        _awning(b,x,9.62)
    for x in (19.57,29.18,38.79):
        _awning(b,x,9.52,'Claret',-.71,2.02,3.62,.59)
    # Keep open views through the middle doors and the protagonists' window at -11.07 m.
    for x in (-13.926,-7.55,-4.17,4.02,7.44,9.77,12.04):
        _bistro(furn,rng,x,-.74,True)
    for x in (17.35,20.,23.1,29.5,32.1,37.2):
        _bistro(furn,rng,x,-1.385,False)
    _umbrella(furn,14.12,-1.69,1.22)
    # Brass drainage grates along the edge of the pavement.
    b.block('Iron',-15.,15.,-2.89,-2.82,.0181,.0205)
    for x in (-14.87,-10.,-5.,0.,5.,10.,14.87):
        b.box('Pewter',x,-2.855,.022,.038,.08,.006)
    for j in range(3):
        b.box('Pewter',0.,-2.88+.025*j,.0211,30.,.006,.0036)
    # A stone transition at the running surface. No changes to the existing cycleway.
    for l,r in spans:
        b.quad('Basalt',(l,track(l)+.019,-.041),(r,track(r)+.019,-.041),
               (r,pavement(r),.014),(l,pavement(l),.014))
        for y in (.051,-3.775):
            b.quad('Path inlay',(l,track(l)+y-.027,-.034),(r,track(r)+y-.027,-.034),
                   (r,track(r)+y+.027,-.034),(l,track(l)+y+.027,-.034))


def footing():
    # The quay is above the terrain datum. Continue the hall down to ground
    # on the inland side and keep the slab below the finished interior floor.
    base = _Batch('15 Foundation')
    base.block('Weathered pier', EAST, WEST, FRONT, FRONT+30.38+14.85, -3.86, -.052)
    return base


def build(parent_collection):
    """Construct a standalone exterior. No operators, file I/O or scene-wide edits."""
    root = bpy.data.objects.new("SH1862 Shipyard | L104 north frontage",None)
    parent_collection.objects.link(root)
    root.empty_display_type = 'PLAIN_AXES'
    root.empty_display_size = 1.
    root['site'] = 'Shipyard 1862, Pudong riverside, Shanghai'
    root['datum'] = 'L104 glazing centre, finished floor, +Y inland'
    root['site_xyz_m'] = (1031.185,-753.487,3.)
    root['site_rotation_z'] = -3.140598124
    palette = _palette()
    rng = random.Random(1862)
    batches = []
    def batch(name):
        item = _Batch(name)
        batches.append(item)
        return item
    _north(batch("01 Retained north wall and galleries"),rng)
    _halls(batch("02 Vaults and northlight"), batch("03 Suspended ceramics"),
           batch("04 Industrial frame and end walls"),rng)
    _pipes(batch("05 Original chimneys"))
    _terrace(batch("06 Riverside threshold and folding awnings"),batch("07 L104 cafe tables"),rng)
    _river_park(batch("08 Graded river bank"),batch("09 Terraced seating"),
                batch("10 Planted borders"),batch("11 Pavilion decks"),rng)
    _details(batch("12 Riveted cantilevers and clay returns"),rng)
    _lights(batch("13 Promenade light diffusers"))
    _trees(batch("14 Riverside planting"),rng)
    batches.append(footing())
    for group in batches:
        group.finish(parent_collection,root,palette)
    return root


# Local site section in Blender metres. These knots are sampled from the two
# actual edges of the historic /space ground mesh, including its western bend.
_SURVEY = [(917.80,-741.8893,-712.0877),(922.763,-741.8466,-712.10),
           (1091.332,-740.400,-719.103),(1118.9,-740.1273,-720.2484)]


def _shore(x):
    wx = 1031.185 - x
    for left, right in zip(_SURVEY, _SURVEY[1:]):
        if wx<=right[0]:
            break
    t = (wx-left[0])/(right[0]-left[0])
    return tuple(-(a+t*(b-a)+753.487)-.000995*x for a,b in zip(left[1:],right[1:]))


def _parcel(b,key,a,c,near,far,base,z,front_z=None):
    # near/far are left and right endpoint pairs in local Y.
    p,r = near
    q,s = far
    fz = z if front_z is None else front_z
    b.solid(key,[(a,q,base),(c,s,base),(c,r,base),(a,p,base),
                 (a,q,fz),(c,s,fz),(c,r,z),(a,p,z)])


def _crop(b,key,a,c,d,e,z,base=-3.795,front_z=None):
    l0,l1 = _shore(a)
    r0,r1 = _shore(c)
    def line(t):
        return (l0+t*(l1-l0),r0+t*(r1-r0))
    _parcel(b,key,a,c,line(d),line(e),base,z,front_z)


def _meadow(b,rng,l,r,d0,d1,z,rose=False,amount=1.):
    # A relief surface rather than a flat decal. The clipped grass edges are
    # interleaved with tufts of the pink muhly used in the riverside park.
    nx=max(3,round((r-l)*1.65*amount))
    ny=max(2,round((d1-d0)*24.*2.1*amount))
    vs=[]
    packs=[]
    for i in range(nx+1):
        x=l+i*(r-l)/nx
        a,c=_shore(x)
        for j in range(ny+1):
            v=d0+(d1-d0)*j/ny
            y=a+(c-a)*v
            h=z+rng.uniform(.035,.107)+.067*cos(.72*x-.48*y)
            if j in (0,ny) or i in (0,nx):
                h=z
            vs.append((x,y,h))
            if j==0 or i==0:
                continue
            k=i*(ny+1)+j
            packs.extend(((k,k-ny-2,k-ny-1),(k,k-1,k-ny-2)))
    b.smooth.update(range(len(b.f),len(b.f)+len(packs)))
    b.add('Mown turf',vs,packs)
    count=round((r-l)*(6.6 if rose else 3.0)*amount)
    for i in range(count):
        x=rng.uniform(l,r)
        a,c=_shore(x)
        y=a+(c-a)*rng.uniform(d0+.005,d1-.005)
        h=rng.uniform(.235,.42)+(rng.uniform(.035,.11) if rose else 0.)
        for k in range(12 if rose else 7):
            angle=rng.uniform(0.,6.28318)
            w=rng.uniform(.012,.038)
            u,v=w*cos(angle),w*sin(angle)
            px=x+rng.uniform(-.18,.18)
            py=y+rng.uniform(-.14,.14)
            key=rng.choice(('Leaf0','Leaf1','Leaf2','Leaf3','Leaf4'))
            tx,ty=px+u*3.+.053,py+v*3.
            tz=z+h*rng.uniform(.66,1.1)
            b.face(key,((px-v,py+u,z+.04),(px+v,py-u,z+.04),(tx,ty,tz)))
            if rose and k%2==0:
                b.face(rng.choice(('Pink grass','Rose reed','Rose reed')),
                       ((tx-.017,ty+.006,tz-.085),(tx+.022,ty-.005,tz-.065),(tx+.041,ty+.032,tz+.095)))


def _river_park(landscape,steps,hedge,deck,rng):
    # Keep the original cycleway, safety railing, lamps, trees and lower promenade.
    # Only fill the low open tract under them. The eastern overpass remains clear.
    cuts = [EAST,-60.15,-55.08,-36.85,-31.7,-17.4,-4.83,11.6,27.36,48.,60.81,65.1,91.,108.422,WEST]
    for a,c in zip(cuts,cuts[1:]):
        l,l1 = _shore(a)
        r,r1 = _shore(c)
        _parcel(landscape,'River paving',a,c,(l+.20,r+.20),(l1-.035,r1-.035),-3.795,-2.54,-2.458)
        if a< -55.08:
            continue
        # Existing slope meets the upper shoulder as the turf rises gradually.
        _parcel(landscape,'Granite',a,c,(-7.65+.00758*a,-7.65+.00758*c),(l-.12,r-.12),
                -3.76,-.238,-.333)
        _parcel(landscape,'River paving',a,c,(-7.73+.00758*a,-7.73+.00758*c),(l-.11,r-.11),
                -.54,-.219,-.315)
        _crop(landscape,'River paving',a,c,0.,1.,-2.481,-3.70,-2.454)
    # Five grass seating treads edged in brick with intermediate steps at either end.
    l,r=-31.7,60.81
    pitch=.128
    top=-.322
    drop=.422
    for i in range(5):
        start,end=i*pitch,(i+1)*pitch
        h=top-drop*i
        _crop(steps,'Burnt brick',l,r,start,end,h-.042)
        _crop(steps,'Mown turf',l+.12,r-.12,start+.003,end-.022,h-.023,h-.14)
        _crop(steps,'Reddish brick',l-.02,r+.02,end-.021,end+.0006,h+.018,h-.13)
        _crop(steps,'Dark grout',l,r,end-.023,end-.019,h-.004,h-.08)
        _crop(steps,'Wood',l+.018,r-.021,end-.005,end-.002,h+.025,h-.048)
        for x in range(-31,61,3):
            _crop(steps,'Brown brick',x-.021,x+.021,end-.020,end,h+.024,h-.01)
        for l0,r0 in ((-36.85,l),(r,65.1)):
            for j in range(3):
                z=h-(j+1)*drop/3
                a=start+j*pitch/3
                c=a+pitch/3
                _crop(steps,'Granite',l0,r0,a,c,z)
                _crop(steps,'Concrete cap',l0,r0,c-.008,c,z+.012,z-.07)
            # Concealed slot lamps on the outer risers.
            for x in (l0+.46,r0-.46):
                a,c=_shore(x)
                y=a+(c-a)*(end-.002)
                steps.box('Duct',x,y,z+.072,.34,.163,.085)
                steps.box('Glow',x,y-.092,z+.079,.252,.02,.038)
        if i in (0,2,4):
            for x in (-29.47,-18.5,-4.15,11.62,27.1,43.6,57.25):
                a,c=_shore(x)
                y=a+(c-a)*(end-.017)
                steps.post('Iron',x,y,h+.023,h+.429,.04,.055,n=7)
                steps.post('Glow',x,y,h+.399,h+.491,.052,.049,n=7)
                steps.post('Iron',x,y,h+.491,h+.518,.063,n=7)
    # Transverse people space and the lower brick apron; integrated shrub beds.
    _crop(steps,'River paving',-36.8,65.1,.64,.725,-2.417)
    _crop(steps,'River paving',-4.83,27.36,.717,.997,-2.422,-3.718,-2.447)
    _crop(steps,'Laterite',-4.28,26.82,.746,.956,-2.407)
    for x in range(-4,27,4):
        _crop(steps,'Wood',x-.022,x+.022,.746,.956,-2.40,-2.46)
    for a,c in ((-31.7,-5.57),(28.1,60.8)):
        _crop(steps,'Granite',a,c,.737,.877,-2.078)
        _crop(steps,'Dark grout',a+.11,c-.11,.742,.872,-2.068,-2.152)
        _crop(steps,'Leaf1',a+.19,c-.19,.746,.868,-2.038,-2.151)
        _meadow(hedge,rng,a+.19,c-.19,.746,.868,-2.024,True,1.12)
        _crop(steps,'Wood',a,c,.87,.892,-2.028,-2.14)
    # The forecourts to both sides are elevated timber platforms, with the
    # downstream deck shortened here so the surveyed sloping bridge stays visible.
    for a,c in ((-55.08,-37.01),(65.32,108.3)):
        _crop(deck,'Burnt brick',a,c,.001,.428,-.456)
        for x in (a+.23,c-.23):
            _crop(deck,'Dark grout',x-.043,x+.043,.419,.429,-.456)
        for i in range(round((c-a)*1.6)):
            x=a+(i+.5)/1.60
            if x<c-.03:
                _crop(deck,'Wood',x-.04,x+.04,.426,.431,-.456,-2.277)
        _crop(deck,'Reddish brick',a-.03,c+.03,.002,.427,-.375,-.51)
        for j in range(38):
            d=.01+j*.01062
            _crop(deck,'Deck' if rng.random()<.58 else 'Wood',a+.28,c-.28,d,d+.0102,-.344,-.391)
        _crop(deck,'Dark grout',a+.21,c-.21,.413,.427,-.342,-.39)
        for i in range(round((c-a)/2.)):
            x=a+.38+i*2
            y0,y1=_shore(x)
            y=y0+(y1-y0)*.412
            deck.box('Duct',x,y,.083,.052,.052,.869)
        for t in (.041,.471):
            _crop(deck,'Iron',a+.11,c-.11,.411,.413,t,t-.061)
        _crop(deck,'Leaf0',a,c,.43,.704,-2.31)
        _meadow(hedge,rng,a,c,.433,.699,-2.29,False,.7)
        _crop(deck,'Basalt',a,c,.711,.743,-2.126)
        _crop(deck,'Wood',a,c,.711,.746,-2.087,-2.161)
        # Allow daylight through irregularly spaced pale parasols, lounge tables and pale sofas.
        places=[a+4.5,a+11.1] if c<0. else [a+5.2,a+10.6,a+20.2,a+27.3,a+35.2]
        for index,x in enumerate(places):
            y0,y1=_shore(x)
            y=y0+(y1-y0)*(.228+.051*(-1)**index)
            part=_Batch('temporary raised lounge set')
            _umbrella(part,x-.99,y+.67,1.77)
            part.post('Rattan',x+.35,y,.01,.446,.427,.418,n=12)
            part.post('Ivory',x+.35,y,.446,.473,.466,n=12)
            part.post('Glow',x+.35,y,.478,.648,.082,.061,n=7)
            for i in (-1,1):
                part.box('Rattan',x+.35+i*1.18,y,.184,.754,2.17,.342)
                part.box('Linen',x+.35+i*1.18,y,.402,.741,2.17,.153)
                part.box('Ivory',x+.35+i*1.46,y,.639,.179,2.17,.418)
            offset=len(deck.v)
            deck.v.extend((u,v,w-.344) for u,v,w in part.v)
            deck.f.extend(tuple(i+offset for i in poly) for poly in part.f)
            deck.keys.extend(part.keys)
    # Low fill at the east bridge. Keep every point beneath the existing ramp.
    _crop(landscape,'Leaf1',EAST,-55.24,.262,.747,-2.462)
    _meadow(hedge,rng,EAST,-55.24,.286,.726,-2.445,False,.45)


def _bond(b,rng,x0,x1,z0,z1,y,side=False,relief=True):
    # The opening dolly passes close to this corner. Running bond turns through
    # 90 degrees at the reveal, so there are no projected bricks on the return.
    def p(x,z,d):
        return (y-d,x,z) if side else (x,y-d,z)
    def quad(key,a,c,d,e):
        b.quad(key,*( (e,d,c,a) if side else (a,c,d,e) ))
    quad('Mortar',p(x0,z0,.001),p(x1,z0,.001),p(x1,z1,.001),p(x0,z1,.001))
    rows=round((z1-z0)/.0815)
    dz=(z1-z0)/rows
    for j in range(rows):
        h=z0+j*dz+.005
        k=h+dz-.01
        shift=.1245*((j+int(side))%2)
        for i in range(math.ceil((x1-x0+shift)/.249)):
            a=max(x0,x0+.249*i-shift)+.004
            c=min(x1,x0+.249*(i+1)-shift)-.004
            if a>=c:
                continue
            v = rng.uniform(.006,.013) if relief else rng.uniform(.003,.006)
            key='Kiln%d'%rng.randrange(6)
            quad(key,p(a,h,v),p(c,h,v),p(c,k,v),p(a,k,v))
            if relief:
                quad(key,p(a,h,.001),p(c,h,.001),p(c,h,v),p(a,h,v))
                quad(key,p(a,k,v),p(c,k,v),p(c,k,.001),p(a,k,.001))
                quad(key,p(a,h,v),p(a,k,v),p(a,k,.001),p(a,h,.001))
                quad(key,p(c,h,.001),p(c,k,.001),p(c,k,v),p(c,h,v))


def _details(b,rng):
    f=FRONT
    left = _at(590)
    for lo,hi in ((.362,1.159),(1.474,4.072)):
        _bond(b,rng,left,-15.559,lo,hi,f)
        _bond(b,rng,f,.439,lo,hi,left,True)
    # Weathered upper masonry and subtle formwork seams on the beam above.
    _bond(b,rng,_at(532),_at(633),4.54,6.531,f,False,False)
    _bond(b,rng,_at(633),_at(836),4.54,5.373,f,False,False)
    for z in (.326,1.185,1.443):
        b.box('Dark grout',(left-15.)/2,f-.133,z,-15.-left,.01,.014)
    for x in (-15.443,-15.103):
        for z in (.56,1.10,1.72,2.55,3.42):
            b.cylinder('Dark grout',(x,f-.045,z),(x,f-.048,z),.018,n=9)
            b.cylinder('Rivet',(x,f-.048,z),(x,f-.051,z),.011,n=6)
    b.box('Basalt',-15.28,f-.054,.117,.566,.028,.218)
    for x in (-15.547,-15.011):
        b.box('Concrete cap',x,f-.047,2.018,.012,.011,3.965)
    for x in (_at(613),_at(751)):
        z=4.31
        b.box('Weathered pier',x,f-.239,z,.807,.025,.554)
        b.box('Dark grout',x,f-.232,z-.319,.858,.063,.023)
        for dx in (-.323,.323):
            for dz in (-.213,.213):
                b.cylinder('Rivet',(x+dx,f-.252,z+dz),(x+dx,f-.263,z+dz),.022,n=8)
                b.cylinder('Pewter',(x+dx,f-.263,z+dz),(x+dx,f-.271,z+dz),.014,n=6)
    for i in range(13):
        x=-25.3+3.03*i
        b.box('Dark grout',x,f-.153,4.279,.012,.009,.389)
        b.box('Rivet',x+.023,f-.152,4.112,.027,.007,.014)
    # Backing strip covers the shadow gap between the slab and the metal frame.
    b.block('Iron',-15.,15.,-.062,.049,4.013,4.147)
    # Double-T cantilever girders with bearing plates, bolts, and metal flashings.
    l,r = _at(633),_at(836)
    n=round((r-l)/1.55)
    for i in range(n+1):
        x=l+(r-l)*i/n
        b.beam('Old iron',(x,f-.046,4.873),(x,f-3.056,5.089),.162,.024)
        b.beam('Old iron',(x,f-.046,4.956),(x,f-3.056,5.152),.164,.027)
        b.box('Rivet',x,f-.033,4.918,.286,.048,.301)
        for dx in (-.107,.107):
            for dz in (-.096,.096):
                b.cylinder('Pewter',(x+dx,f-.063,4.918+dz),(x+dx,f-.08,4.918+dz),.016,n=6)
        if i<n:
            b.box('Dark bronze',x+(r-l)*.5/n,f-3.125,5.205,(r-l)/n-.018,.044,.095)
    b.box('Low grazing light',(l+r)*.5,f-3.146,5.268,r-l,.01,.012)
    for x in (-10.,0.,10.):
        for j in range(11):
            xx=x+(j-5)*.911
            b.box('Woven trim',xx,-2.608,3.131,.009,.006,.121)
        b.box('Brass',x,-2.61,3.062,9.609,.021,.014)
        b.box('Low grazing light',x,-2.597,3.051,9.591,.012,.012)
        for dx in (-4.64,4.64):
            xx=x+dx
            b.cylinder('Dark bronze',(xx,-.023,3.914),(xx,-2.572,3.179),.021,n=8)
            b.cylinder('Brass',(xx-.047,-2.584,3.176),(xx+.047,-2.584,3.176),.037,n=9)
            b.box('Rivet',xx,-.094,3.884,.091,.179,.159)
    # Linear drain and flush threshold on the side nearest the camera.
    for x in (-14.474,-12.25,-10.,-7.75,-5.521):
        b.box('Dark bronze',x,-.068,.029,.044,.13,.025)
    b.box('Pewter',-10.,-.092,.024,8.99,.029,.015)


def _lights(b):
    # Fit lenses to the existing six fixtures. Keep the original lamps and path intact.
    for x,y in ((-83.026,-7.135),(-46.629,-6.828),(-10.2306,-6.5525),
                (26.168,-6.2766),(62.567,-6.001),(98.967,-5.724)):
        px,py=x+.0039,y-.5026
        for z,r in ((.177,.081),(.242,.067),(3.891,.072),(3.967,.081)):
            b.post('Duct',px,py,z-.019,z+.019,r,n=12)
        b.post('Iron',px,py,.142,.176,.109,.081,n=12)
        b.post('Dark bronze',px,py,.192,.213,.072,n=12)
        b.beam('Duct',(px,py,3.828),(x,y-.185,4.025),.074,.046)
        for side in (-1,1):
            b.beam('Pewter',(x+.067*side,y-.337,3.994),(x+.067*side,y+.337,4.001),.011,.026)
        b.beam('LED cover',(x,y-.327,3.982),(x,y+.327,3.989),.12,.017)
        for i in range(8):
            b.box('Glow',x,y-.282+.0805*i,3.977+.00091*i,.087,.056,.011)
        for a in range(4):
            u,v=.071*cos(a*pi/2.),.071*sin(a*pi/2.)
            b.post('Pewter',px+u,py+v,.154,.169,.011,n=6)


def _trees(b,rng):
    # Slender riverside specimens visible in the park photographs. Existing
    # trees stand several metres farther north, among the lower grass terraces.
    stations = (-52.3,-45.4,-38.72,-29.3,4.65,18.9,31.5,44.,56.2,67.9,77.6,87.8,98.4,106.4)
    for number,x in enumerate(stations):
        y = _shore(x)[0]+1.32
        z = -.289
        h = rng.uniform(8.3,11.7)
        lean = rng.uniform(-.34,.34)
        bark = 'Bark'
        b.box('Basalt',x,y,z-.017,1.42,1.42,.098)
        b.box('Dark grout',x,y,z+.044,1.24,1.24,.04)
        for j in range(11):
            b.box('Iron',x+.106*(j-5),y,z+.064,.047,1.19,.015)
        b.post('Tree paint',x,y,z+.04,z+1.13,.137,.096,n=9)
        trunk = (x,y,z+1.11)
        for i in range(4):
            upper = 1.11+(h-1.11)*(i+1)*.25
            end = (x+lean*upper/h,y+.117*sin(i*2.07),z+upper)
            b.cylinder(bark,trunk,end,.099-.022*i,.078-.022*i,7,False)
            trunk=end
        b.post('Iron',x,y,z+1.991,z+2.053,.152,n=8)
        for j in range(3):
            a = number+.33+j*2.0944
            b.cylinder('Wet wood',(x+.846*cos(a),y+.846*sin(a),z-.018),
                       (x+.096*cos(a),y+.096*sin(a),z+2.098),.039,.03,5,False)
        phase = rng.uniform(0,6.28)
        branch_count=29
        for i in range(branch_count):
            t=i/branch_count
            angle=phase+i*2.39996+rng.uniform(-.34,.34)
            width = rng.uniform(.892,1.394)*(.42+.58*sin(pi*(.31+.67*t)))
            base = 2.52+(h-2.61)*t
            at = Vector((x+base*lean/h,y,z+base))
            outward = Vector((cos(angle),sin(angle),0.))
            across = Vector((-outward.y,outward.x,0))
            branch = outward*width+Vector((0.,0.,rng.uniform(.413,1.067)))
            end = at+branch
            b.cylinder(bark,at,end,.036*(1.-.66*t),.008,4,False)
            for j in range(4):
                u=.28+.193*j
                start = at+branch*u
                twig=across*((-.34 if j%2 else .34)*width)+branch*.29+Vector((0.,0.,rng.uniform(.11,.48)))
                tip=start+twig
                b.cylinder(bark,start,tip,.013,.003,3,False)
                hue = rng.choice((0,0,1,1,2,3,4))
                for k in range(6):
                    off = rng.uniform(.21,1.13)
                    centroid = start+twig*off
                    arm = across*(rng.uniform(.084,.28)*(-1 if k%2 else 1))
                    longitudinal = outward*rng.uniform(.16,.32)+Vector((0.,0.,rng.uniform(.087,.28)))
                    A=centroid-longitudinal*.77
                    B=centroid+arm*.7
                    C=centroid+longitudinal
                    D=centroid-arm*.48-Vector((0,0,.078))
                    b.quad('Needles%d'%hue,tuple(A),tuple(B),tuple(C),tuple(D))
    # Narrow border outside the existing railing. Its crown follows the same measured gradient.
    for l,r in ((-54.,-26.),(-26.,-6.),(-6.,16.),(16.,43.),(43.,66.),(66.,106.)):
        def pos(v,offset):
            return -7.30+.007584*v-offset
        _parcel(b,'Mown turf',l,r,(pos(l,.015),pos(r,.015)),(pos(l,.42),pos(r,.42)),-.509,-.119,-.139)
        for at in (.007,.43):
            _parcel(b,'Basalt',l,r,(pos(l,at),pos(r,at)),(pos(l,at+.046),pos(r,at+.046)),-.39,-.083)
        n=round((r-l)*(.75 if l>16. or r<=-26. else 6.4))
        for i in range(n):
            x=rng.uniform(l,r)
            y=pos(x,rng.uniform(.108,.345))
            h=rng.uniform(.07,.248)
            for j in range(11):
                s=j*.571
                d=rng.uniform(.035,.115)
                u,v=cos(s)*d,sin(s)*d
                a=Vector((x+u*.38,y+v*.38,-.137))
                c=a+Vector((u,v,h*rng.uniform(.61,1.)))
                off=Vector((-.014*sin(s),.014*cos(s),0.))
                b.face('Leaf%d'%rng.choice((0,1,1,2,3,4)),(tuple(a-off),tuple(a+off),tuple(c)))
