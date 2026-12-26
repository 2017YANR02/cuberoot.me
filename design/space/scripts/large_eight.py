"""Large Eight, 1F 104, Shipyard 1862. Local +Y enters the room from the river.
Sources and estimates are kept with the venue. The builder creates one hierarchy
in the provided Blender collection. It never saves a project or changes existing meshes.
"""
from collections import defaultdict
from math import cos, sin, pi, tau, sqrt, atan2
from random import Random
import bpy
from mathutils import Vector, Matrix

TABLE_X = (-13.21, -11.07, -8.93, -6.79)
TABLE_Y = 1.47
TOP = .755
EYE = 1.62


def srgb(value):
    return tuple(((int(value[i:i+2],16) / 255 + .055) / 1.055) ** 2.4 for i in (0,2,4))


def rgbmat(name, tint, rough=.46, metal=0, *, emit=0, transmit=0, texture=None, coat=0):
    m=bpy.data.materials.new('Large Eight | '+name)
    m.use_nodes=True
    tree=m.node_tree
    n=tree.nodes
    b=next(q for q in n if q.type=='BSDF_PRINCIPLED')
    m.diffuse_color=b.inputs['Base Color'].default_value=(*srgb(tint),1)
    m.roughness=b.inputs['Roughness'].default_value=rough
    m.metallic=b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat
    b.inputs['Coat Roughness'].default_value=.168
    if emit:
        b.inputs['Emission Color'].default_value=(*srgb(tint),1)
        b.inputs['Emission Strength'].default_value=emit
        m['spaceIllumination']=min(emit,4)
    if transmit:
        b.inputs['Transmission Weight'].default_value=transmit
        b.inputs['IOR'].default_value=1.475
        m.diffuse_color=(*srgb(tint),.145)
        m.use_backface_culling=False
        m['spaceGlazing']=True
        # Thin glazing and stemware transmit light without noisy caustic paths.
        l=n.new('ShaderNodeLightPath')
        blend=n.new('ShaderNodeMixShader')
        trans=n.new('ShaderNodeBsdfTransparent')
        output=next(node for node in n if node.type=='OUTPUT_MATERIAL')
        tree.links.new(l.outputs['Is Shadow Ray'],blend.inputs[0])
        tree.links.new(b.outputs[0],blend.inputs[1])
        tree.links.new(trans.outputs[0],blend.inputs[2])
        tree.links.new(blend.outputs[0],output.inputs['Surface'])
    if texture:
        scale,stretch,lo,amount=texture
        xyz=n.new('ShaderNodeTexCoord')
        vec=n.new('ShaderNodeVectorMath')
        vec.operation='MULTIPLY'
        tree.links.new(xyz.outputs['Object'],vec.inputs[0])
        vec.inputs[1].default_value=stretch
        grain=n.new('ShaderNodeTexNoise')
        grain.inputs['Scale'].default_value=scale
        grain.inputs['Detail'].default_value=4
        grain.inputs['Roughness'].default_value=.685
        tree.links.new(vec.outputs[0],grain.inputs['Vector'])
        ramp=n.new('ShaderNodeValToRGB')
        r=ramp.color_ramp
        r.elements[0].position=.225
        r.elements[0].color=(*srgb(lo),1)
        r.elements[1].position=.761
        r.elements[1].color=(*srgb(tint),1)
        tree.links.new(grain.outputs['Fac'],ramp.inputs[0])
        tree.links.new(ramp.outputs[0],b.inputs['Base Color'])
        bump=n.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.17
        bump.inputs['Distance'].default_value=amount
        tree.links.new(grain.outputs['Fac'],bump.inputs['Height'])
        tree.links.new(bump.outputs['Normal'],b.inputs['Normal'])
    return m


class Room:
    def __init__(self,collection):
        self.collection=collection
        self.parent=bpy.data.objects.new('Large Eight | Unit 104',None)
        self.parent.empty_display_size=.4
        collection.objects.link(self.parent)
        self.buffers=defaultdict(lambda:([],[],[]))
        self.zone='Dining room'
        self.random=Random(1862104)
        self.matrix=Matrix.Identity(4)
        self.d={}
        def put(k,*a,**o):
            self.d[k]=rgbmat(k,*a,**o)
        put('ocean','11234c',.44,coat=.125)
        put('moulding','132851',.38,coat=.134)
        put('night','102039',.45)
        put('velvet','1d3860',.53,texture=(155,(1,1,1),'0b2141',.00032))
        put('oak','905735',.345,texture=(4.8,(.68,14,1.1),'281516',.0017),coat=.31)
        put('teak','825036',.365,texture=(5.1,(.64,8,1.4),'36211a',.00136),coat=.26)
        put('inlay','8a7d77',.303,texture=(13,(1,1,1),'403530',.00078))
        put('porcelain','fff9ee',.172,coat=.33)
        put('alabaster','faf5ea',.223,texture=(3.3,(1,6.2,1),'b6ac98',.00043),coat=.24)
        put('black stone','282531',.19,texture=(6,(1,1.2,1),'0b0c10',.0005))
        put('pale stone','f2e6d5',.262,texture=(6,(1,1,.8),'c4b4a3',.0005))
        put('steel','a8a4a0',.193,.92)
        put('champagne','f1ddb2',.162,.86,texture=(389,(.27,.34,1),'ddbd89',.000048))
        put('bronze','976b3e',.298,.83)
        put('patina','624637',.307,.68)
        put('black','15131a',.355,.33)
        put('ebony','0e101b',.215,.55)
        put('mirror','d6dbdf',.061,1)
        put('clear','f5fcff',.037,transmit=1)
        put('windows','f6fbff',.022,transmit=1)
        put('light','ffd793',.28,emit=12.6)
        put('sconce','ffda9c',.19,emit=5.91)
        put('straw','ffbd66',.25,emit=2.7)
        put('blue','a4bcff',.19,emit=5.4)
        put('pink','ffbbb6',.21,emit=4.6)
        put('cream','f3e3c7',.58,texture=(242,(.98,1.13,.9),'cbb48b',.00052))
        put('linen','fff8e9',.73,texture=(381,(1,1,1),'dae0de',.00042))
        put('brandy','86462b',.385,texture=(115,(1,1,1),'6c3525',.0008))
        put('oxblood','62212a',.366,texture=(103,(1,1,1),'451a1b',.00047))
        put('mahogany','9c4734',.32)
        put('slip','33221f',.288)
        put('indigo','30263a',.43)
        put('bottle','0c2924',.166,coat=.38)
        put('cognac','7d351b',.14,coat=.43)
        put('claret','251822',.2,coat=.32)
        put('label','eddec7',.53)
        put('clay brick','9c503a',.82,texture=(13,(1,1,1),'6e372e',.005))
        put('pointing','675951',.92)
        put('concrete','83786c',.85,texture=(9.3,(.72,.85,.9),'423c34',.006))
        put('graphite','33303a',.52)
        put('wine','6b1d26',.23)
        put('arch','b24d3d',.57)
        put('coral','e28565',.55)

    def obj(self,m,pts,faces,smooth=False):
        vs,fs,ss=self.buffers[self.zone,m]
        off=len(vs)
        vs.extend(tuple(self.matrix @ Vector(x)) for x in pts)
        for f in faces:
            fs.append(tuple(off+j for j in f))
            ss.append(smooth)

    def finish(self):
        for (zone,m),(vs,faces,ss) in self.buffers.items():
            label='Large Eight '+zone+' '+m
            g=bpy.data.meshes.new(label)
            g.from_pydata(vs,[],faces)
            if g.validate():raise ValueError(label+' required repair')
            g.update()
            g.polygons.foreach_set('use_smooth',ss)
            o=bpy.data.objects.new(label,g)
            o.data.materials.append(self.d[m])
            self.collection.objects.link(o)
            o.parent=self.parent
            if m in ('windows','clear'):
                o.visible_shadow=False
        return self.parent

    def box(self,m,x,y,z,w,d,h,yaw=0):
        a,b,c=w/2,d/2,h/2
        si,co=sin(yaw),cos(yaw)
        self.obj(m,[(x+i*co-j*si,y+j*co+i*si,z+k) for k in (-c,c) for i,j in [(-a,-b),(a,-b),(a,b),(-a,b)]],
            [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])

    def rod(self,m,start,end,r,r2=None,n=12):
        if r2 is None:r2=r
        p,q=Vector(start),Vector(end)
        v=(q-p).normalized()
        a=v.orthogonal().normalized()
        b=v.cross(a)
        ring=[a*cos(i*tau/n)+b*sin(i*tau/n) for i in range(n)]
        pts=[p+r*j for j in ring]+[q+r2*j for j in ring]
        self.obj(m,pts,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],True)
        self.obj(m,pts,[tuple(reversed(range(n))),tuple(range(n,n*2))])

    def axis(self,m,x,y,z,r,h,n=24):
        self.rod(m,(x,y,z-h*.5),(x,y,z+h*.5),r,n=n)

    def sweep(self,m,x,y,z,profile,n=24,stretch=1,begin=0,angle=tau):
        pts=[];fs=[]
        full=abs(angle-tau)<.00001
        stride=n if full else n+1
        for k,(r,h) in enumerate(profile):
            for i in range(stride):
                t=begin+angle*i/n
                pts.append((x+max(.00004,r)*cos(t),y+stretch*max(.00004,r)*sin(t),z+h))
            if k:
                b=(k-1)*stride
                for i in range(n):
                    j=(i+1)%stride
                    fs.append((b+i,b+j,b+j+stride,b+i+stride))
        self.obj(m,pts,fs,True)

    def sphere(self,m,x,y,z,r,sy=1,sz=1,n=16):
        self.sweep(m,x,y,z,[(r*cos(i*pi/10),sz*r*sin(i*pi/10)) for i in range(-5,6)],n,sy)

    def arc(self,m,center,rad,thickness,start,end,n=28,plane='xy'):
        vs=[];fs=[]
        for j in range(n+1):
            a=start+(end-start)*j/n
            for i in range(8):
                b=tau*i/8
                r=rad+thickness*cos(b)
                u,v,w=r*cos(a),r*sin(a),thickness*sin(b)
                d=(u,v,w) if plane=='xy' else (u,-w,v) if plane=='xz' else (w,u,v)
                vs.append(tuple(center[j]+d[j] for j in range(3)))
            if j>0:
                for i in range(8):
                    a=(j-1)*8+i;b=(j-1)*8+(i+1)%8
                    fs.append((a,a+8,b+8,b))
        self.obj(m,vs,fs,True)

    def at(self,x=0,y=0,z=0,yaw=0):
        self.matrix=Matrix.Translation((x,y,z)) @ Matrix.Rotation(yaw,4,'Z')

    def light(self,name,where,aim,power,color,size,size_y=None):
        data=bpy.data.lights.new('Large Eight '+name,'AREA')
        data.energy=power
        data.color=srgb(color)
        if size_y:
            data.shape='RECTANGLE'
            data.size_y=size_y
        else:data.shape='DISK'
        data.size=size
        o=bpy.data.objects.new(data.name,data)
        o.location=where
        o.rotation_euler=(Vector(aim)-Vector(where)).to_track_quat('-Z','Y').to_euler()
        self.collection.objects.link(o)
        o.parent=self.parent
        o.visible_glossy=False
        o.visible_camera=False
        o.visible_transmission=False
        o['space_export']=False
        return o

    def structure(self):
        self.zone='Hull'
        box=self.box
        box('concrete',0,4.44,-.096,30.06,8.92,.148)
        box('concrete',0,4.465,4.125,30.06,8.97,.09)
        box('graphite',0,4.43,4.042,30.06,8.86,.105)
        box('night',0,8.883,1.995,30,.102,4.018)
        for s in (-1,1):
            box('night',s*14.946,4.45,2,.108,8.895,4.013)
        box('night',-10.1,5.92,1.959,9.688,.2,3.946)
        box('night',-10.018,3.567,3.832,9.98,4.876,.269)
        box('moulding',-10.01,1.807,3.681,9.95,.104,.027)
        box('ebony',-10.01,1.822,3.656,9.81,.044,.013)
        box('night',-.313,5.983,2,8.956,.12,4)
        box('indigo',9.01,5.974,2,9.6,.1,4)
        for j in range(8):
            box('graphite',-3.62,1.14+j*.55,3.801,2.18,.122,.316)
        for j in range(11):
            yy=1+j*.392
            self.rod('graphite',(-14.8,yy,3.898),(14.8,yy,3.898),.087)
        for s in (-1,1):
            for xx in (-5,5):
                y=2.42+s*1.582
                box('concrete',xx,y,1.997,.44,.463,4.04)
                box('bronze',xx,y,.574,.46,.483,1.13)
                box('mirror',xx,y-.235,2.303,.388,.009,2.213)
                for side in (-1,1):
                    box('bronze',xx+.219*side,y-.252,1.99,.021,.042,3.983)
                    self.rod('concrete',(xx+.214*side,y,2.12),(xx+side*.214,y+s*1.68,3.78),.094,n=6)
        # The original river frontage has four sheets in the dining opening.
        for x in (-10,0,10):
            for k in range(4):
                u=x+(k-1.5)*2.245
                box('windows',u,.006,2.035,2.192,.014,3.868)
                box('ebony',u,.0,.06,2.246,.086,.095)
            for j in range(-2,3):
                box('black',x+2.245*j,0,2.023,.068,.151,3.966)
                box('patina',x+2.245*j,-.082,2.023,.018,.012,3.883)
            box('ebony',x,0,3.963,9.04,.194,.101)
            box('bronze',x,-.084,3.974,9.02,.044,.048)
            for j in range(4):
                u=x+(j-1.5)*2.24
                self.axis('black',u,.519,3.849,.063,.186)
                self.axis('sconce',u,.519,3.753,.041,.005)
            for side in (-1,1):
                xx=x+side*4.338
                for k in range(17):
                    self.axis('velvet',xx-(k%4-.9)*.062,.213+k*.024,1.966,.052,3.884,9)
        for xx in [-15,-5,5,15]:
            width=1.02 if abs(xx)<10 else .49
            xx-=0 if abs(xx)<10 else (.25 if xx>0 else -.25)
            box('pointing',xx,.062,2,width-.012,.376,4.01)
            n=int(width/.249)
            for i in range(49):
                z=.041+i*.0815
                shift=(i%2)*.5
                for j in range(n+1):
                    lo=max(0,j-shift)
                    hi=min(n,j+1-shift)
                    if hi>lo:
                        box('clay brick',xx+(.5*(lo+hi)/n-.5)*width,-.156,z,width/n*(hi-lo)-.008,.087,.071)
            for side in (-1,1):
                box('patina',xx+side*(width*.5-.012),-.178,2,.021,.096,3.993)
        # Glazed entrance at the lounge end. The frame is separate from the opening.
        for xx in (-1*2.245,2.245):
            for i in (-1,1):
                box('ebony',xx+.04*i,-.087,1.612,.032,.037,3.147)
                self.rod('champagne',(xx+i*.114,-.126,.689),(xx+i*.114,-.126,1.445),.013)
                for z in (.736,1.419):
                    self.rod('bronze',(xx+i*.114,.018,z),(xx+i*.114,-.126,z),.012)
        self.zone='Pavement'
        # Timber boards, brass breaks and stone inlays at the table bays.
        for j in range(41):
            y=.109+.2166*j
            for i in range(11):
                x=-15.002+3*i-.901*(j%3)
                lo=max(-15,x);hi=min(15,x+2.998)
                if hi>lo:
                    box(self.random.choice(['oak','teak','oak']),.5*(lo+hi),y,-.018,hi-lo,.215,.032)
        for x in [-14.642,-12.14,-10,-7.86,-5.25,-2.4,.25,2.9,5.38,8.79,11.65]:
            box('inlay',x,4.5,-.001,.06,8.9,.0026)
        for y in [2.688,3.734,5.421]:
            box('inlay',0,y,-.001,29.862,.081,.0026)
        # The contrasting black and white zigzags border the river-facing tables.
        box('pale stone',-10,1.388,-.003,9.44,2.55,.008)
        x0=-14.72
        for i in range(40):
            for j in range(10):
                x=x0+.236*i;y=.117+j*.255
                k=i%2
                self.obj('black stone',[(x,y+.101*k,.0016),(x+.236,y+.101*(1-k),.0016),
                                        (x+.236,y+.101*(1-k)+.115,.0016),(x,y+.101*k+.115,.0016)],[(0,1,2,3)])
        for y in [.12,2.686]:
            box('bronze',-10,y,.002,9.458,.017,.005)
        box('black',-.399,4.172,.028,8.691,2.986,.056)

    def walls(self):
        self.zone='Panelling'
        x0=-14.7;wall=5.81;step=1.047
        box=self.box
        box('ocean',-10.017,wall,2.408,9.686,.147,2.654)
        box('night',-10.017,wall-.041,1.027,9.67,.091,.474)
        for z in [1.239,3.464,3.531]:
            box('moulding',-10,wall-.106,z,9.648,.038,.041)
        # Tall brass double-ended sconces with narrow raised mouldings between them.
        for i in range(9):
            xx=x0+(i+.5)*step
            for a,width in ((0,.637),(.518,.228)):
                for k in (0,.023):
                    for sign in (-1,1):
                        box('moulding',xx+a+sign*(width/2-k),wall-.103,2.346,.015,.041-k*.6,1.808-k*2)
                        box('moulding',xx+a,wall-.103,2.346+sign*(.904-k),width-2*k,.041-k*.6,.014)
            self.rod('champagne',(xx,wall-.098,2.058),(xx,wall-.177,2.058),.109,n=32)
            self.rod('bronze',(xx,wall-.166,2.058),(xx,wall-.266,2.058),.048,n=16)
            self.axis('champagne',xx,wall-.233,2.056,.036,.191)
            self.axis('sconce',xx-.074,wall-.101,2.395,.012,.504,12)
            self.axis('sconce',xx-.074,wall-.101,1.842,.012,.229,12)
            for z,h in ((2.407,.50),(1.847,.233)):
                self.axis('sconce',xx,wall-.233,z,.024,h,16)
                for side in [-1,1]:
                    self.axis('champagne',xx,wall-.233,z+side*h*.5,.029,.013,16)
            self.light('Wall wash',(xx,wall-.298,2.264),(xx,wall,2.26),.89,'ffcf8b',.153,.69)
        # Bevelled looking glass tiles, then a single continuous leather banquette.
        for j in range(77):
            xx=x0+(j+.5)*.1218
            box('mirror',xx,wall-.134,1.022,.1197,.039,.355,(-1)**j*.018)
            box('champagne',xx+.061,wall-.158,1.02,.0022,.01,.354)
        for z in [.822,1.208]:box('champagne',-10,wall-.139,z,9.42,.084,.012)
        box('night',-10,5.322,.201,9.421,.628,.39)
        box('bronze',-10,5.007,.053,9.408,.042,.09)
        box('velvet',-10,5.315,.403,9.401,.629,.106)
        for i in range(63):
            xx=x0+.073+i*.14914
            self.rod('velvet',(xx,5.484,.327),(xx,5.526,.831),.116,.091,12)
        self.rod('velvet',(-14.71,5.546,.81),(-5.29,5.546,.81),.054,n=18)
        for j in range(2):
            self.light('Wall bounce',(-12.18+4.4*j,4.931,3.24),(-12.18+4.4*j,5.782,2.126),14.5,'b2c1ef',3.99,.237)
        self.zone='Service cabinet'
        for x in [-11.78,-8.227]:
            self.sweep('champagne',x,3.154,.19,[(0,0),(.324,0),(.34,.021),(.345,.734),(.333,.743)],42,.667)
            self.sweep('ebony',x,3.154,.92,[(0,0),(.346,0),(.346,.015),(0,.015)],42,.667)
            for side in (-1,1):
                self.axis('bronze',x+side*.246,3.154,.122,.021,.24)
            for j in range(-2,3):self.stem(x+j*.111,3.154,.944,.83,16)


    def chair(self,x,y,yaw,shell,lining):
        self.at(x,y,0,yaw)
        # Four slender splayed feet with turned brass shoes.
        for i in (-1,1):
            for j in (-1,1):
                self.rod('black',(i*.205,j*.199,.061),(i*.154,j*.145,.439),.013,.024,12)
                self.rod('champagne',(i*.212,j*.208,.002),(i*.205,j*.199,.068),.012,.014,12)
        self.sweep(lining,0,0,0,[(0,.406),(.212,.403),(.261,.426),(.268,.475),(.237,.498),(0,.513)],26,.953)
        # The padded back wraps around the seat and curves down into two short arms.
        n=42
        for m,delta in [(shell,0),(lining,-.029)]:
            pts=[];fs=[]
            for j in range(n+1):
                u=j/n;theta=pi*.36+pi*1.28*u;h=sin(pi*u)**.64
                for k,(r,z) in enumerate([(.254,.398),(.267,.456),(.29,.638+.117*h),(.299,.68+.124*h),(.294,.694+.123*h)]):
                    pts.append(((r+delta)*sin(theta),(r+delta)*cos(theta)*.948,z))
                    if k and j:
                        a=j*5+k
                        face=(a-6,a-5,a,a-1)
                        fs.append(face if delta==0 else face[::-1])
            self.obj(m,pts,fs,True)
            if not delta:
                outside=pts
                if shell=='velvet':
                    for j in range(2,n,2):
                        a,b=pts[5*j+1],pts[5*j+3]
                        self.rod(shell,a,b,.004,.006,7)
            else:
                for k in (0,4):
                    ps=[q[j*5+k] for j in range(n+1) for q in (outside,pts)]
                    self.obj(lining,ps,[(i,i+1,i+3,i+2) for i in range(0,2*n,2)],True)
                for j in (0,n):
                    ps=outside[5*j:5*j+5]+pts[5*j:5*j+5]
                    self.obj(lining,ps,[(k,k+1,k+6,k+5) for k in range(4)],True)
        self.at()

    def stem(self,x,y,z,s=1,n=26):
        self.sweep('clear',x,y,z,[(r*s,h*s) for r,h in [
            (0,0),(.033,0),(.035,.002),(.033,.004),(.009,.006),(.004,.012),(.0027,.024),(.0026,.096),(.005,.104),
            (.022,.111),(.036,.124),(.042,.14),(.043,.16),(.04,.185),(.034,.208),(.031,.216),
            (.0296,.2162),(.0324,.208),(.0384,.185),(.0414,.16),(.0404,.14),(.0344,.125),(.022,.114),(0,.108)]],n)

    def setting(self,x,y,yaw,full,scale=1):
        self.at(x,y,TOP,yaw)
        z=0
        self.sweep('black stone',0,0,z,[(0,.001),(.083,.001),(.157,.014),(.158,.019),(.136,.018),(.09,.011),(0,.008)],40)
        self.arc('bronze',(0,0,.018),.139,.0018,0,tau,32)
        self.sweep('porcelain',-.229,.069,z,[(0,.002),(.059,.002),(.081,.009),(.081,.013),(.04,.008),(0,.006)],26)
        if full:
            self.sweep('bronze',0,0,z,[(0,.012),(.069,.012),(.111,.021),(.118,.025),(.117,.028),(.071,.021),(0,.019)],32)
            self.rod('linen',(-.109,.012,.043),(.107,-.008,.043),.024,.024,24)
            for xx in (-.099,-.096,.094,.098):
                self.rod('cream',(xx,.002,.043),(xx+.001,.002,.043),.024,n=16)
            self.rod('champagne',(-.017,0,.044),(.017,0,.044),.026,n=18)
            self.sphere('black',0,0,.07,.006,1,.6,12)
        # The fork, knife and spoon have individual tines, spines and bowls.
        for i in (-1,1):
            u=i*.19
            self.rod('steel',(u,-.099,.006),(u,.05,.005),.006,.003,10)
            if i==-1:
                self.box('steel',u,.053,.006,.022,.025,.003)
                for j in range(4):self.rod('steel',(u+(j-1.5)*.006,.055,.006),(u+(j-1.5)*.006,.103,.009),.0017,.00087,6)
            else:self.box('steel',u-.004,.063,.006,.014,.103,.0027)
        self.rod('steel',(.224,-.09,.006),(.224,.059,.005),.006,.0026,10)
        self.sphere('steel',.224,.069,.008,.016,1.54,.341,12)
        self.stem(.161,.156,.001,1.05 if full else .95,26)
        self.sweep('clear',.255,.143,.001,[(0,0),(.032,0),(.038,.099),(.036,.099),(.029,.006),(0,.006)],24)
        self.at()

    def tables(self):
        self.zone='Window seats'
        for i,x in enumerate(TABLE_X):
            y=TABLE_Y
            self.box('bronze',x,y,.019,.578,.492,.034)
            self.box('champagne',x,y,.37,.151,.155,.687)
            self.box('champagne',x,y,TOP-.033,1.172,.91,.061)
            self.box('alabaster',x,y,TOP-.004,1.174,.912,.008)
            for s in (-1,1):
                self.chair(x+s*.765,y,s*pi/2,'velvet','cream')
                self.setting(x+s*.374,y+(.163 if i==1 else 0),s*pi/2,True)
            # A brass return arm hangs the glass sphere in front of the window.
            post=x+.533
            self.axis('bronze',post,.478,.022,.156,.038)
            self.axis('champagne',post,.478,1.042,.012,2.08,14)
            self.arc('champagne',(post,.762,2.077),.284,.012,0,pi,27,plane='yz')
            self.axis('champagne',post,1.046,1.956,.011,.248)
            self.axis('black',post,1.046,1.837,.049,.025)
            self.axis('bronze',post,1.046,1.819,.067,.017)
            self.sweep('clear',post,1.046,1.638,[(.192*cos(j*pi/22),.192*sin(j*pi/22)) for j in range(-11,10)]+[(.19*cos(j*pi/22),.19*sin(j*pi/22)) for j in range(9,-12,-1)],42)
            self.rod('bronze',(post,1.046,1.807),(post,1.046,1.699),.017,.011)
            self.sphere('clear',post,1.046,1.652,.043,1,1.39,26)
            for j in range(4):
                a=j*pi/2
                self.rod('light',(post+.014*cos(a),1.046+.014*sin(a),1.617),(post+.019*cos(a+.57),1.046+.019*sin(a+.57),1.684),.0036,n=8)
            self.sphere('sconce',post,1.046,1.646,.014,1,1.48,12)
            self.light('Opal pendant',(post,1.046,1.594),(x,y,.733),2.94,'ffbc74',.212)
            self.light('Table key',(x-.24,y+.263,3.39),(x,y,.75),24.3,'ffefdf',.581)
        self.zone='Back tables'
        for j in range(7):
            x=-13.966+j*1.307;y=4.733
            self.box('bronze',x,y,.017,.46,.451,.033)
            self.axis('champagne',x,y,.361,.055,.683)
            self.box('champagne',x,y,TOP-.032,.829,.917,.058)
            self.box('alabaster',x,y,TOP-.004,.831,.918,.008)
            self.chair(x,y-.686,0,'brandy' if j%3!=1 else 'cream','brandy' if j%3!=1 else 'cream')
            self.setting(x,y-.248,0,True)
            self.setting(x,y+.248,pi,True)
            self.light('Downlight',(x,4.66,3.448),(x,y,.746),23.7,'ffe9ce',.431)
            self.axis('black',x,4.66,3.593,.034,.138)

    def bottles(self):
        rng=self.random
        self.zone='Bottle library'
        box=self.box
        box('mirror',0,5.844,1.947,8.616,.074,3.795)
        for j in range(7):
            z=1.069+.411*j
            box('bronze',0,5.57,z,8.549,.514,.035)
            box('straw',0,5.641,z+.019,8.472,.295,.012)
            for i in range(54):
                if rng.random()<.091:continue
                x=-4.084+i*.154+rng.uniform(-.026,.026)
                y=5.444+rng.random()*.174
                h=.283+rng.random()*.072
                r=.033+rng.random()*.015
                glass=rng.choice(['claret','bottle','cognac','claret'])
                self.sweep(glass,x,y,z+.028,[(.001,0),(r,0),(r,.61*h),(r*.938,.66*h),(.015,.742*h),(.013,h),(.001,h)],9)
                self.axis(rng.choice(['label','champagne','black','mahogany']),x,y,z+.028+h*.336,r+.00068,h*.305,9)
                self.axis(rng.choice(['bronze','wine','black']),x,y,z+.026+h,.015,.033,9)
        for xx in [-4.27,-2.14,0,2.14,4.27]:
            box('champagne',xx,5.391,2.005,.028,.534,3.961)
        box('black stone',0,3.527,1.07,8.167,.789,.133)
        box('night',0,3.544,.52,8.047,.565,1.031)
        box('straw',0,3.21,1.007,8.021,.032,.034)
        for i in range(86):self.axis('velvet',-3.938+i*.0926,3.248,.532,.047,.951,9)
        self.rod('champagne',(-3.964,2.983,.268),(3.964,2.983,.268),.019)
        # Suspended stems and brass rails over the counter.
        for j in range(37):
            x=-3.74+j*.2076
            self.box('champagne',x,3.62,2.489,.013,.682,.015)
            if not j%4:
                self.axis('champagne',x,3.7,2.96,.008,.991)
            if j<36:
                for k in range(3):
                    self.at(x+.104,3.442+k*.186,2.505)
                    self.matrix @= Matrix.Rotation(pi,4,'X')
                    self.stem(0,0,0,.95,13)
        self.at()
        for y in (3.29,3.95):
            box('champagne',0,y,2.511,7.484,.024,.021)
        for j in range(10):
            xx=-3.562+j*.795
            for dx in (-.148,.148):
                for dy in (-.155,.155):self.rod('black',(xx+dx,2.755+dy,.002),(xx+.77*dx,2.755+dy*.74,.731),.014)
            self.axis('brandy',xx,2.744,.745,.207,.093)
            self.sweep('brandy',xx,2.744,.73,[(.199,0),(.213,.09),(.222,.316),(.205,.32),(.192,.018)],14,begin=pi*1.07,angle=.86*pi)
        for xx in [-3,-1,1,3]:
            self.light('Bar backdrop',(xx,4.617,2.012),(xx,5.513,2.251),19,'ffe5b4',1.763,1.891)
        # A suspended cloud of angular luminous rods, with reflected colour off the ceiling.
        for i in range(75):
            x=rng.uniform(-3.872,3.872);y=rng.uniform(.834,2.08);z=rng.uniform(2.716,3.373)
            points=[(x+rng.uniform(-.427,.428),y+rng.uniform(-.241,.244),z+rng.uniform(-.38,.381)) for k in range(3)]
            for k in range(3):
                self.rod('blue' if x>-.175 else 'pink',points[k],points[(k+1)%3],.008,n=6)
                self.sphere('steel',*points[k],.018,n=7)
        self.light('Blue stool wash',(1.86,1.544,2.676),(1.86,2.13,0),69,'565bff',2.664,1.427)
        self.light('Rose stool wash',(-1.91,1.544,2.676),(-1.87,2.13,0),55,'cd84ab',2.596,1.422)
        for j in range(7):
            x=-3.38+j*1.144
            self.axis('black stone',x,1.204,.652,.283,.03)
            self.axis('champagne',x,1.204,.336,.023,.619)
            self.axis('light',x,1.204,.708,.03,.077)
            for s in (-1,1):self.chair(x+s*.385,1.204,s*pi/2,'night','velvet')
        self.zone='Lounge'
        # Relief and flanking drapes mark the boundary between bar and dining.
        box('ocean',-4.646,5.467,2.229,2.41,.192,3.504)
        box('bronze',-4.646,5.328,.724,2.406,.071,1.41)
        box('indigo',-4.646,5.302,2.308,2.25,.091,1.728)
        for j in (-1,1):
            self.sphere('arch',-4.66+j*.47,5.255,2.309,.521,.087,1.565,36)
            self.sphere('coral',-4.65+j*.415,5.217,2.337,.434,.065,1.314,32)
            # Warm abstract profiles, using custom copper inlay rather than a printed canvas.
            for path in [[(.117,.422),(.1,.241),(.092,.097),(.05,-.027),(.119,-.046)],[(.152,.154),(.246,.123),(.331,.153),(.384,.208)],[(.1,-.154),(.162,-.174),(.242,-.148)],[(.073,-.244),(.198,-.265),(.351,-.221),(.447,-.161)]]:
                verts=[(-4.646+j*dx,5.166,2.365+dz) for dx,dz in path]
                for e1,e2 in zip(verts,verts[1:]):
                    self.rod('wine',e1,e2,.011,n=7)
        self.light('Art accent',(-4.611,4.702,3.449),(-4.68,5.215,2.112),12.6,'ffb87d',.263)
        for xx in [-5.216,-4.925,4.719,5.179]:
            for j in range(10): self.axis('velvet',xx,2.761+.071*j,1.902,.049+.015*(j%2),3.75,9)
        for j in range(4):
            z=1.605+j*.465
            box('bronze',-5,3.181,z,.436,1.608,.014)
            for y in [2.381,3.981]:
                self.axis('bronze',-5,y,2.347,.014,2.681)
            if j<2:
                for k in range(8):self.stem(-5,2.578+k*.171,z+.01,.91,14)

        for x in (7.42,12.38):
            box('oxblood',x,1.081,.272,4.641,.73,.514)
            box('oxblood',x,.792,.677,4.626,.22,.534)
            for k in range(3):
                for j in range(29):
                    xx=x-2.192+.15*j+(k%2)*.073
                    self.sphere('oxblood',xx,.94,.525+k*.147,.107,.655,.93,9)
                    self.sphere('bronze',xx+.07,.981,.59+k*.147,.014,n=8)
            for dx in (-1.21,0,1.21):
                self.axis('black stone',x+dx,1.808,.624,.374,.046)
                self.axis('bronze',x+dx,1.808,.303,.025,.57)
                self.axis('light',x+dx,1.808,.714,.032,.086)
                self.chair(x+dx,2.414,pi,'brandy','brandy')
            self.light('Lounge pools',(x,2,3.209),(x,1.199,.776),42,'ffc797',2.74,.329)


def build(collection):
    place=Room(collection)
    place.structure()
    place.walls()
    place.tables()
    place.bottles()
    return place.finish()

