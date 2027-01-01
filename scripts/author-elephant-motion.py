"""Original Crown & Kingdoms pre-rendered elephant motion. Blender 4.x, no imported assets.
Run: blender -b -t 4 --python scripts/author-elephant-motion.py -- /tmp/elephant-poses
The sixteen 768x512 transparent renders per kind are downsampled via
assemble-elephant-motion.py to two native 1536x1024 source sheets.
"""
import bpy
import math
import os
import sys
from mathutils import Vector
from math import sin, cos, pi

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/tmp/elephant-poses'
ONLY = sys.argv[sys.argv.index('--') + 2:] if '--' in sys.argv else []
os.makedirs(OUT, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 96
scene.cycles.use_denoising = False
scene.render.resolution_x = 384
scene.render.resolution_y = 256
scene.render.resolution_percentage = 200
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.film_transparent = True
scene.world.color = (.34, .34, .34)
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.image_settings.color_depth = '8'

def material(name, rgb, rough=.65, metallic=0, texture=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*rgb,1)
    b.inputs['Roughness'].default_value=rough
    b.inputs['Metallic'].default_value=metallic
    if texture:
        n=m.node_tree.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value=26
        n.inputs['Detail'].default_value=3
        ramp=m.node_tree.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position=.18
        ramp.color_ramp.elements[0].color=(*(v*.43 for v in rgb),1)
        ramp.color_ramp.elements[1].position=.82
        ramp.color_ramp.elements[1].color=(*(min(1,v*1.28) for v in rgb),1)
        bump=m.node_tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=texture
        bump.inputs['Distance'].default_value=.055
        links=m.node_tree.links
        links.new(n.outputs['Fac'],ramp.inputs['Fac'])
        links.new(ramp.outputs['Color'],b.inputs['Base Color'])
        links.new(n.outputs['Fac'],bump.inputs['Height'])
        links.new(bump.outputs['Normal'],b.inputs['Normal'])
    return m

skin=material('Warm slate elephant hide',(.16,.151,.138),.85,0,.26)
skinlight=material('Paler face / ears',(.20,.185,.166),.85,0,.23)
ear=material('Warm ear interior',(.29,.19,.16),.82,0,.24)
fold=material('Fine warm creases',(.095,.083,.072),.9)
ivory=material('Weathered ivory',(.83,.66,.40),.42,0,.14)
bronze=material('Hammered antique bronze',(.45,.235,.065),.42,.58,.19)
gold=material('Yellow brass trim',(.72,.42,.09),.36,.6,.10)
dark=material('Oxide and aged leather',(.12,.064,.024),.85,0,.24)
wood=material('Carved teak',(.24,.095,.032),.73,0,.25)
blue=material('Indigo team cloth',(.015,.095,.45),.68,0,.13)
blueedge=material('Ultramarine stitching',(.024,.17,.65),.7,0,.08)
linen=material('Woven pale linen',(.66,.51,.28),.78,0,.18)
human=material('Mahout skin',(.41,.219,.104),.7,0,.13)
eye=material('Dark eye',(.013,.009,.007),.2)
white=material('Eye highlights',(.70,.61,.42),.3)

def assign(obj, mat):
    obj.data.materials.append(mat)
    return obj

def uv(name,p,s,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=p)
    o=bpy.context.object
    o.name=name
    o.scale=s
    for poly in o.data.polygons: poly.use_smooth=True
    return assign(o,mat)

def tube(name,points,radii,mat,steps=10):
    # Catmull-Rom path with a stable cross section and tapered radius.
    p=[Vector(q) for q in points]; samples=[]
    for i in range(len(p)-1):
        a,b,c,d=p[max(0,i-1)],p[i],p[i+1],p[min(len(p)-1,i+2)]
        for j in range(steps):
            t=j/steps
            q=.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
            samples.append((q,radii[i]*(1-t)+radii[i+1]*t))
    samples.append((p[-1],radii[-1]))
    vertices=[]; faces=[]; sides=12
    for i,(q,r) in enumerate(samples):
        v=(samples[min(i+1,len(samples)-1)][0]-samples[max(i-1,0)][0]).normalized()
        ref=Vector((0,1,0))
        if abs(v.dot(ref))>.92: ref=Vector((0,0,1))
        n=v.cross(ref).normalized(); k=v.cross(n).normalized()
        vertices.extend(tuple(q+r*(cos(2*pi*j/sides)*n+sin(2*pi*j/sides)*k)) for j in range(sides))
    for i in range(len(samples)-1):
        for j in range(sides): faces.append((i*sides+j,i*sides+(j+1)%sides,(i+1)*sides+(j+1)%sides,(i+1)*sides+j))
    faces.extend([tuple(reversed(range(sides))),tuple(range((len(samples)-1)*sides,len(samples)*sides))])
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
    for poly in mesh.polygons: poly.use_smooth=True
    return assign(obj,mat)

def bar(name,a,b,width,mat):
    return tube(name,[a,b],[width,width],mat,2)

def box(name,p,s,mat,bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=2,location=p)
    o=bpy.context.object;o.name=name;o.scale=s
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    b=o.modifiers.new('soft carved edges','BEVEL');b.width=bevel;b.segments=3
    o.modifiers.new('weighted normals','WEIGHTED_NORMAL')
    return assign(o,mat)

def light(name,loc,power,size,color):
    bpy.ops.object.light_add(type='AREA',location=loc)
    o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color
    o.rotation_euler=(Vector((0,0,1.8))-o.location).to_track_quat('-Z','Y').to_euler()

bpy.ops.object.camera_add(location=(7.0,-12.0,7.6))
cam=bpy.context.object
cam.rotation_euler=(Vector((.25,0,1.95))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=7.1
scene.camera=cam
light('Warm upper left',(-4,-5,8),1200,5,(1,.82,.63))
light('Cool broad fill',(3,4,6),650,5,(.75,.85,1))
light('Edge light',(6,-1,5),330,3,(1,.89,.72))
fixed=set(scene.objects)

def saddle_surface(name,x0,x1,bob,mat):
    # Draped cloth follows the three-dimensional torso, separate from the legs.
    verts=[];faces=[];nx=18;na=24
    def point(x,a):
        radius=math.sqrt(max(.14,1-((x+.32)/1.63)**2))
        return (x,.855*radius*sin(a),1.96+bob+1.0*radius*cos(a))
    for i in range(nx+1):
        x=x0+(x1-x0)*i/nx
        for j in range(na+1): verts.append(point(x,-2.16+4.32*j/na))
    for i in range(nx):
        for j in range(na):
            n=i*(na+1)+j;faces.append((n,n+na+1,n+na+2,n+1))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o);assign(o,mat)
    for poly in mesh.polygons: poly.use_smooth=True
    modifier=o.modifiers.new('woven edge thickness','SOLIDIFY');modifier.thickness=.022
    for x in [x0,x1]:
        barpts=[point(x,-2.16+4.32*j/24) for j in range(25)]
        tube('Bronze side seam',barpts,[.033]*len(barpts),gold,2)
    for a in [-2.16,2.16]:
        pts=[point(x0+(x1-x0)*i/16,a) for i in range(17)]
        tube('Woven hem',pts,[.035]*len(pts),gold,2)
        for i in range(9):
            p=point(x0+.1+(x1-x0-.2)*i/8,a)
            uv('Hem pendant',(p[0],p[1],p[2]-.055),(.052,.036,.09),gold)
    return point

def pose(kind,index):
    modern=kind=='sannahya'
    for obj in list(scene.objects):
        if obj not in fixed: bpy.data.objects.remove(obj,do_unlink=True)
    for data in list(bpy.data.meshes):
        if data.users==0: bpy.data.meshes.remove(data)
    walk=index<8; phase=2*pi*(index%8)/8
    # Attack row has an intentional contact at index 12, then recovery.
    attack=[0,.12,.35,.72,1,.65,.3,.08][index%8] if not walk else 0
    bob=.035*cos(phase*2) if walk else -.07*attack
    chest=.16*attack
    uv('Broad muscular barrel',(-.32+chest,0,1.88+bob),(1.58,.83,1.04),skin)
    uv('Shoulder mass',(.55+chest,0,1.96+bob),(.78,.78,.94),skin)
    uv('Hindquarters',(-1.25,0,1.78+bob),(.76,.68,.85),skin)
    for side in [-1,1]:
        for fore in [-1,1]:
            ph=phase+(0 if fore==side else pi)+(.5 if fore<0 else 0)
            stride=.23*sin(ph) if walk else (.14*attack if fore>0 else -.09*attack)
            lift=max(0,cos(ph))*.15 if walk else (.065*attack if fore>0 and side<0 else 0)
            x=.72 if fore>0 else -1.15
            hip=(x+chest*(fore>0),side*.50,1.67+bob)
            knee=(x+stride*.45,side*.57,.86+lift*.3)
            foot=(x+stride,side*.58,.23+lift)
            tube('Weighted leg',[hip,knee,(x+stride*.72,side*.59,.48+lift*.7),foot],[.38,.25,.224,.25],skin)
            uv('Padded foot',foot,(.295,.27,.19),skin)
            for zf in [.39,.53,.77]:
                cr=(x+stride*min(1,1-zf*.5),side*.58,zf+lift*.6)
                arc=[(cr[0]+.235*cos(a),cr[1]+.245*sin(a),cr[2]+.016*cos(a*2)) for a in [-2.8,-2.4,-2,-1.6,-1.2,-.8,-.4,0,.4,.8,1.2,1.6,2,2.4,2.8]]
                tube('Subtle ankle hide folds',arc,[.010]*len(arc),fold,2)
            for j in range(3):
                uv('Round toenail',(foot[0]+.217,foot[1]+(j-1)*.13,.12+lift),(.070,.058,.054),ivory)
            if modern:
                for z in [.43,.59]:
                    uv('Bronze greave cuff',(x+stride*.9,side*.58,z+lift),(.275,.27,.055),bronze)
    headx=1.13+chest+.22*attack
    headz=2.32+bob-.13*attack
    uv('Domed intelligent head',(headx,0,headz),(.66,.57,.70),skinlight)
    uv('Forehead',(headx+.23,0,headz+.20),(.49,.53,.47),skin)
    for side in [-1,1]:
        flutter=.07*sin(phase+(side>0)*pi)
        o=uv('Asian elephant ear',(headx-.32,side*(.52+flutter),headz-.07),(.48,.105,.58),skin)
        o.rotation_euler[2]=side*(-.42+flutter)
        o=uv('Inner warm ear',(headx-.34,side*(.598+flutter),headz-.10),(.36,.043,.46),ear)
        o.rotation_euler[2]=side*(-.42+flutter)
        uv('Eye socket',(headx+.28,side*.48,headz+.08),(.14,.07,.13),fold)
        uv('Watchful eye',(headx+.315,side*.535,headz+.09),(.068,.039,.059),eye)
        uv('Eye glint',(headx+.337,side*.565,headz+.11),(.020,.012,.020),white)
        tube('Wise brow crease',[(headx+.18,side*.52,headz+.17),(headx+.28,side*.555,headz+.22),(headx+.41,side*.49,headz+.18)],[.012,.017,.008],fold,3)
        tube('Cheek fold',[(headx+.10,side*.53,headz-.18),(headx+.27,side*.49,headz-.25),(headx+.43,side*.38,headz-.27)],[.010,.014,.008],fold,3)
        # Tusks sweep forward, with clear breathing space between trunk and tusk tips.
        tube('Curved ivory tusk',[(headx+.30,side*.32,headz-.34),(headx+.76,side*.40,headz-.64),(headx+1.15+.15*attack,side*.44,headz-.67),(headx+1.40+.15*attack,side*.46,headz-.43)],[.105,.09,.055,.008],ivory)
    curl=.16*sin(phase) if walk else .97*attack
    trunk=[(headx+.43,0,headz-.22),(headx+.64,0,headz-.69),(headx+.82+.24*attack,-.04,headz-1.13),(headx+1.02+.43*attack,-.05-.15*attack,headz-1.62+curl*.8),(headx+1.15+.48*attack,-.07-.28*attack,headz-1.41+curl)]
    tube('Expressive jointless trunk',trunk,[.27,.228,.18,.115,.078],skinlight)
    # Short crosswise wrinkles borrow the trunk curvature; no detached ink.
    for i in range(1,9):
        a=i/9*3;seg=int(a);f=a-seg
        p=Vector(trunk[seg]).lerp(Vector(trunk[seg+1]),f)
        r=[.27,.228,.18,.115,.078][seg]*(1-f)+[.27,.228,.18,.115,.078][seg+1]*f
        pts=[(p.x+r*.72*cos(t),p.y+r*1.00*sin(t),p.z+r*.30*cos(t)) for t in [-1.35,-1.1,-.85,-.6,-.35,-.1,.15,.4,.65,.9,1.15,1.35]]
        tube('Trunk hide wrinkle',pts,[.009 if i<6 else .006]*len(pts),fold,2)
    uv('Trunk tip',trunk[-1],(.085,.093,.085),skin)
    for j in [-1,1]:
        uv('Nostril',(trunk[-1][0]+.065,trunk[-1][1]+j*.038,trunk[-1][2]+.025),(.035,.026,.032),fold)
    tail=[(-1.72,0,1.91+bob),(-1.97,.05,1.50),(-2.03,.10+.18*sin(phase),.92),(-2.12,.10+.27*sin(phase),.72)]
    tube('Swinging tail',tail,[.075,.05,.036,.022],skin)
    uv('Tail brush',tail[-1],(.075,.06,.14),fold)
    # Original indigo and gold elephant harness. Sannahya has stronger plated protection.
    point=saddle_surface('Indigo woven caparison',-1.42,.65,bob,blue)
    for side in [-1,1]:
        for cx in [-1.05,-.51,.03]:
            # Original diamond embroidery, on the curved outer cloth.
            route=[(cx-.18,side*1.04),(cx,side*.78),(cx+.18,side*1.04),(cx,side*1.30),(cx-.18,side*1.04)]
            pts=[point(x,a) for x,a in route]
            pts=[(x,y+side*.020,z+.015) for x,y,z in pts]
            tube('Gold embroidered lozenge',pts,[.019]*len(pts),gold,3)
        for x in [-1.1,-.65,-.20,.25]:
            a=side*1.55;p=point(x,a)
            uv('Round embossed bronze fitting',(p[0],p[1]+side*.025,p[2]),(.095,.04,.095),gold)
        for a in [side*.82,side*1.75]:
            p=point(-.75,a);q=point(-.3,a);r=point(.12,a)
            tube('Leather support strap',[p,q,r],[.028]*3,dark)
    if modern:
        for side in [-1,1]:
            for xi in range(6):
                x=-1.22+xi*.27
                for a in [side*1.48,side*1.80]:
                    p=point(x,a)
                    uv('Overlapping sculpted bronze lamella',(p[0],p[1]+side*.045,p[2]),(.145,.06,.13),bronze)
                    uv('Bronze rivet',(p[0],p[1]+side*.106,p[2]+.02),(.027,.024,.027),gold)
    uv('Fitted forehead bronze brow guard',(headx+.29,0,headz+.45),(.36,.47,.16),bronze)
    uv('Embossed forehead boss',(headx+.60,-.04,headz+.40),(.09,.14,.12),gold)
    if modern:
        for side in [-1,1]:
            for j in range(3):
                uv('Bronze scalloped cheek plate',(headx+.40-.10*j,side*(.35+.035*j),headz+.15+.09*j),(.13,.055,.12),bronze)
                uv('Cheek plate rivet',(headx+.43-.10*j,side*(.407+.035*j),headz+.18+.09*j),(.028,.018,.028),gold)
    for side in [-1,1]:
        tube('Bridle strap',[(headx-.22,side*.42,headz+.38),(headx+.30,side*.51,headz+.34),(headx+.51,side*.35,headz-.18)],[.04]*3,dark)
    # Carved platform and rider, with a coherent seated pose and spear.
    z=2.85+bob
    box('Saddle pad',(-.35,0,z),(.61,.52,.09),dark)
    box('Indented teak seat',(-.34,0,z+.13),(.55,.46,.085),wood)
    for side in [-1,1]:
        bar('Gilded platform edge',(-.89,side*.44,z+.19),(.25,side*.44,z+.19),.036,gold)
        for x in [-.82,.17]:
            bar('Carved riser',(x,side*.4,z+.18),(x,side*.4,z+.49),.045,wood)
            uv('Golden finial',(x,side*.4,z+.5),(.066,.066,.066),gold)
        bar('Horizontal guard railing',(-.82,side*.4,z+.43),(.17,side*.4,z+.43),.045,bronze)
    riderx=-.17+.1*attack
    uv('Linen-clad hips',(riderx,0,z+.26),(.23,.24,.20),linen)
    uv('Indigo armoured rider',(riderx+.035,0,z+.55-.025*attack),(.23,.24,.34),blue)
    for side in [-1,1]:
        tube('Seated rider leg',[(riderx,side*.15,z+.28),(riderx+.22,side*.31,z+.11),(riderx+.14,side*.43,z-.1)],[.11,.10,.075],linen)
        uv('Leather shoe',(riderx+.23,side*.44,z-.11),(.13,.10,.065),dark)
        tube('Bronze shoulder trim',[(riderx-.13,side*.17,z+.75),(riderx+.12,side*.23,z+.74),(riderx+.18,side*.17,z+.62)],[.04]*3,bronze)
    uv('Mahout head',(riderx+.07,0,z+.95),(.145,.14,.17),human)
    uv('Rider nose',(riderx+.195,-.01,z+.94),(.047,.053,.059),human)
    uv('Short dark beard',(riderx+.16,-.01,z+.865),(.068,.11,.052),dark)
    for side in [-1,1]:
        uv('Rider eye',(riderx+.147,side*.105,z+.977),(.025,.016,.020),eye)
    uv('Wrapped indigo turban',(riderx+.03,0,z+1.055),(.175,.17,.105),blueedge)
    uv('Turban bronze centre',(riderx+.17,-.05,z+1.06),(.045,.047,.045),gold)
    hand=(riderx+.33+.19*attack,-.34,z+.50)
    tube('Spear arm',[(riderx+.07,-.19,z+.73),(riderx+.18,-.35,z+.59),hand],[.083,.075,.055],human)
    tube('Rein arm',[(riderx+.07,.18,z+.73),(riderx+.25,.28,z+.57),(riderx+.43,.23,z+.47)],[.083,.069,.052],human)
    tube('Mahout reins',[(riderx+.43,.23,z+.47),(headx-.32,.32,headz+.41),(headx+.30,.44,headz+.20)],[.014]*3,dark)
    tip=(hand[0]+.8+.20*attack,hand[1]-.03,hand[2]+.53-.90*attack)
    butt=(hand[0]-.62,hand[1],hand[2]-.39+.48*attack)
    bar('Complete wooden spear',butt,tip,.028,wood)
    direction=(Vector(tip)-Vector(butt)).normalized()
    tube('Bronze spear point',[Vector(tip)-direction*.04,Vector(tip)+direction*.17],[.075,.009],bronze,4)
    scene.render.filepath=os.path.join(OUT,f'{kind}-{index:02}.png')
    bpy.ops.render.render(write_still=True)

for kind in ['rorElephant','sannahya']:
    for i in range(16):
        if not ONLY or f'{kind}-{i:02}' in ONLY: pose(kind,i)
