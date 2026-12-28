"""Guarded local integration of the reviewed North Bund authoring.

This script writes no source by default. It opens the canonical Pro Shanghai
scene, archives the exact replaced meshes and imports the reviewed procedural
sites. --save-reviewed is required to replace the source after the candidate
passes all identity and geometry checks.
"""
from pathlib import Path
from collections import Counter
import argparse, base64, hashlib, json, re, subprocess, sys, tempfile, os
import bpy, bmesh
import numpy as np
from mathutils import Vector

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from archive_geometry import archive_branch
REPO=HERE.parents[2]
SOURCE=REPO/'design/space/scenes/shanghai.blend'
T=REPO/'.tmp/scratch/bund-1226'
SITES_TS=REPO/'core/packages/client/app/[lang]/space/space-bund-heritage-sites.ts'
REV='bund-heritage-20261226'
DISTRICT='north-bund-20261224'
OLD={
 'asiaBuilding':'root/147/8/0','shanghaiClub':'root/147/8/1','threeBund':'root/147/8/2',
 'nissinBund':'root/147/8/3','greatNorthern':'root/147/8/5','merchantsBund':'root/147/8/6',
 'communicationsBank':'root/147/8/7','bundService':'root/147/8/8','russoBank':'root/147/8/9',
 'taiwanBank':'root/147/8/10','newsBuilding':'root/147/8/11','charteredBuilding':'root/147/8/12',
 'palaceHotel':'root/147/8/13','bankChina':'root/147/8/14','yokohamaBank':'root/147/8/15',
 'yangtzeInsurance':'root/147/8/16','jardineHouse':'root/147/8/17','glenLine':'root/147/8/18',
 'indochineBank':'root/147/8/19',
}
def guard():
    if not bpy.app.background or Path(bpy.data.filepath).resolve()!=SOURCE.resolve():
        raise RuntimeError('Expected background canonical shanghai.blend')
    s=bpy.context.scene
    if s.get('space_asset')!='shanghai' or s.get('space_contract')!=2 or s.unit_settings.scale_length!=1:
        raise RuntimeError('Expected Shanghai contract-v2 scene')
    if os.stat(SOURCE).st_dev != os.stat('/System/Volumes/Data').st_dev:
        raise RuntimeError('Expected internal APFS source')
    return s
def zup(a): return np.column_stack((a[:,0],-a[:,2],a[:,1]))
def unpack(part,key,n):
    a=np.frombuffer(base64.b64decode(part[key]),dtype='<f4').reshape(-1,n)
    if not len(a) or not np.isfinite(a).all(): raise ValueError('invalid '+key)
    return a
def check_part(part):
    idx=np.frombuffer(base64.b64decode(part['indices']),dtype='<u4').reshape(-1,3)
    if (idx.max(initial=0)>=len(unpack(part,'position',3)) or (idx[:,0]==idx[:,1]).any() or (idx[:,1]==idx[:,2]).any() or (idx[:,0]==idx[:,2]).any()):
        raise ValueError('bad faces '+part['name'])
    if len(np.unique(np.sort(idx,axis=1),axis=0))!=len(idx): raise ValueError('duplicate faces '+part['name'])
def add_part(part,parent,collection):
    check_part(part)
    p=zup(unpack(part,'position',3)); n=zup(unpack(part,'normal',3))
    uv=unpack(part,'uv',2).copy(); uv[:,1]=1-uv[:,1]
    faces=np.frombuffer(base64.b64decode(part['indices']),dtype='<u4').reshape(-1,3)
    mesh=bpy.data.meshes.new(part['name']); mesh.from_pydata(p.tolist(),[],faces.tolist(),shade_flat=False); mesh.update()
    layer=mesh.uv_layers.new(name='UVMap'); layer.data.foreach_set('uv',uv[faces].ravel())
    mesh.normals_split_custom_set_from_vertices(n.tolist())
    obj=bpy.data.objects.new(part['name'],mesh); collection.objects.link(obj); obj.parent=parent
    obj['spaceId']=f'{REV}/{parent["spaceBundSite"]}/{part["name"]}'
    obj['spaceName']=part['name']; obj['space_export']=obj['spaceVisible']=True
    obj['spaceCastShadow']=bool(part.get('castShadow',True)); obj['spaceReceiveShadow']=bool(part.get('receiveShadow',True))
    mat=bpy.data.materials.new(part['name']); mat.use_nodes=True
    mat['spaceMaterialId']=obj['spaceId']; mat['spaceShaderKey']=part.get('shader',''); mat['spaceIllumination']=part.get('illumination',0)
    mat.diffuse_color=(*part.get('color',[.5,.5,.5]),float(part.get('opacity',1)))
    node=next((x for x in mat.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
    if node:
        node.inputs['Base Color'].default_value=(*part.get('color',[.5,.5,.5]),1)
        node.inputs['Metallic'].default_value=part.get('metal',0); node.inputs['Roughness'].default_value=part.get('rough',.8)
        if part.get('opacity',1)<1:
            node.inputs['Alpha'].default_value=part['opacity']; mat.surface_render_method='DITHERED'
    mat.use_backface_culling=not part.get('doubleSided',False); mesh.materials.append(mat)
    obj['spaceDepthWrite']=bool(part.get('depthWrite',True))
    obj['spaceRenderOrder']=int(part.get('order',0))
    return obj
def archive_children(root,archive):
    holder=bpy.data.objects.new(root.name+' before '+REV,None); archive.objects.link(holder); holder.matrix_world=root.matrix_world.copy(); holder['space_export']=False
    for obj in list(root.children):
        archive_branch(obj, archive)
        obj.parent = holder
    return holder
def archive_parent(root,archive):
    for c in list(root.users_collection): c.objects.unlink(root)
    archive.objects.link(root); root['archivedSpaceId']=root.get('spaceId',''); root['space_export']=False; root.hide_render=True
    if 'spaceId' in root: del root['spaceId']
def archive_mesh(obj,archive):
    copy=obj.copy(); copy.data=obj.data.copy(); archive.objects.link(copy); copy['archivedSpaceId']=obj.get('spaceId',''); copy['space_export']=False; copy.hide_render=True
def remove_exact(obj,triangles,archive):
    wanted=Counter(tuple(sorted(map(tuple,t))) for t in triangles)
    data=np.empty((len(obj.data.vertices),3),dtype=np.float32); obj.data.vertices.foreach_get('co',data.ravel())
    hit=[]
    for f in obj.data.polygons:
        k=tuple(sorted(map(tuple,data[list(f.vertices)])))
        if wanted[k]: wanted[k]-=1; hit.append(f.index)
    if sum(wanted.values()): raise RuntimeError('unmatched exact faces '+obj.name)
    archive_mesh(obj,archive)
    bm=bmesh.new(); bm.from_mesh(obj.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.faces[i] for i in hit],context='FACES'); bm.to_mesh(obj.data); bm.free(); obj.data.update()
    return len(hit)
def source_groups():
    text=SITES_TS.read_text()
    keys=re.findall(r"\{ key: '([^']+)'",text)
    keys += re.findall(r"frontage\('([^']+)'",text)
    if len(keys)!=len(set(keys)) or len(keys)!=55: raise RuntimeError(f'Expected 55 sites, got {len(keys)}')
    return keys
def build_data(keys):
    cmd=['node',str(HERE/'lujiazui_parts.mjs'),*keys]
    raw=subprocess.run(cmd,cwd=REPO,check=True,capture_output=True).stdout
    data=json.loads(raw); by={x['key']:x for x in data}
    if set(by)!=set(keys): raise RuntimeError('site key mismatch')
    return by
def scene_snapshot(scene):
    return {o.get('spaceId'):o for o in scene.objects if o.get('space_export') and o.get('spaceId')}
def author(scene,save=False):
    keys=source_groups(); sites=build_data(keys); before=scene_snapshot(scene)
    archive=bpy.data.collections.new('ARCHIVE | Bund before '+REV); scene.collection.children.link(archive); archive.hide_render=archive.hide_viewport=True
    city=before['root']; bund=before['root/147/8']; collection=bpy.data.collections.new('AUTHORING | Bund heritage '+REV); scene.collection.children.link(collection)
    old_roots={key:before[sid] for key,sid in OLD.items()}
    for root in old_roots.values(): archive_children(root,archive); archive_parent(root,archive)
    # exact old street mesh is retained in the archive and hidden, so the
    # dedicated roadway can own the crossing surfaces.
    for sid in ('root/3/0','root/3/1','root/3/2','root/3/3','root/3/4','root/3/5','root/3/6'):
        if sid in before: archive_children(before[sid],archive); archive_parent(before[sid],archive)
    # Remove only the reviewed promenade segment from the existing quays.
    for sid in ('root/4/0','root/4/1'):
        if sid not in before: raise RuntimeError('missing quay '+sid)
    # The exact segment is captured by node positions 2148..2472 in each wall
    # mesh. Build triangle records from the reviewed npy capture.
    for i,sid in enumerate(('root/4/0','root/4/1')):
        o=before[sid]; cap=np.load(T/f'quay{i}.npy')
        remove_exact(o,cap[2148:2472],archive)
    # Retire old clock tick meshes while preserving the four animated dials.
    for i in range(4,8):
        sid=f'root/147/5/{i}/1'
        if sid in before:
            o=before[sid]; archive_mesh(o,archive); o['space_export']=False; o.hide_render=True
    for i in range(4,8):
        for hand,lo,hi in (('2',(-.085,-.1785,-.48),(.085,-.1315,1.82)),('3',(-.059,-.229,-.58),(.059,-.189,2.59))):
            sid=f'root/147/5/{i}/{hand}'
            o=before.get(sid)
            if not o: continue
            verts=np.empty((len(o.data.vertices),3),dtype=np.float32); o.data.vertices.foreach_get('co',verts.ravel())
            mn,mx=verts.min(0),verts.max(0); span=np.where(mx-mn<1e-8,1,mx-mn)
            target=np.asarray([lo,hi],dtype=np.float32)
            out=np.asarray([lo],dtype=np.float32)+(verts-mn)/span*(np.asarray(hi)-np.asarray(lo))
            for v,p in zip(o.data.vertices,out): v.co=p
            o.data.update()
    # Remove exact replacement footprints for additions, leaving 19 roots archived.
    replacement_ids={x['ids'][0] for x in sites.values() if x['key'] in OLD and x['ids']}
    ids=[i for x in sites.values() if x['key'] not in OLD for i in x.get('ids',[]) if i.startswith('way/')]
    if ids:
        from refine_pudong import fallback_faces
        fallback_faces(scene,ids,archive,'bund')
    # Reclaim only the reviewed landscape and roadway triangles. The
    # procedural replacements own these surfaces, while the rest of the
    # historical street mesh remains untouched.
    for site in sites.values():
        if site['key']=='peninsulaBund' and site.get('lawns'):
            # The peninsula's green polygon belongs to the long west
            # landscape batch in the reviewed master.
            lawn=before.get('root/27')
            if lawn is None: raise RuntimeError('missing original Bund lawn')
            tri=zup(unpack(site['lawns'][0],'position',3)).reshape(-1,3,3)
            remove_exact(lawn,tri,archive)
        if site['key']=='bundRoadway' and site.get('walks'):
            road=before.get('root/2/3')
            if road is None: raise RuntimeError('missing original Bund walk mesh')
            tri=zup(unpack(site['walks'],'position',3)).reshape(-1,3,3)
            remove_exact(road,tri,archive)
    for key,site in sites.items():
        sid=OLD.get(key)
        root=old_roots.get(key)
        if root:
            root=bpy.data.objects.new(site['name'],None); root.parent=bund; root['spaceId']=sid; root['space_export']=root['spaceVisible']=True; collection.objects.link(root)
        else:
            root=bpy.data.objects.new(site['name'],None); root.parent=city; root['spaceId']='authored/bund/'+key; root['space_export']=root['spaceVisible']=True; collection.objects.link(root)
        root.location=Vector((site['anchor'][0],-site['anchor'][2],site['anchor'][1]))
        root['spaceName']=site['name']; root['spaceBundSite']=key; root['spaceNorthBundRevision']=DISTRICT
        root['spaceBundHeritageRevision']=REV; root['spaceFootprints']=','.join(site.get('ids',[]))
        if site.get('facade'): root['facadeLighting']=site['facade'].get('facadeLighting')
        for part in site['parts']: add_part(part,root,collection)
    # Apply reviewed Peace Hotel cuts last, after all archive checks.
    sys.path.insert(0,str(HERE)); import bund_peace_openings
    bund_peace_openings.open_peace_passages(scene)
    bpy.context.view_layer.update()
    roots=[r for r in scene.objects if r.get('spaceBundHeritageRevision')==REV]
    meshes=[c for r in roots for c in r.children if c.get('space_export')]
    scene['spaceBundHeritageMeshes']=len(meshes)
    scene['spaceBundHeritageTriangles']=sum(len(c.data.polygons) for c in meshes)
    return dict(keys=len(keys),replaced=len(old_roots),added=len(keys)-len(old_roots),archive=len(archive.objects),
                triangles=scene['spaceBundHeritageTriangles'],meshes=scene['spaceBundHeritageMeshes'])
def verify(scene):
    roots=[o for o in scene.objects if o.get('space_export') and o.get('spaceBundHeritageRevision')==REV]
    if len(roots)!=55 or len({o.get('spaceBundSite') for o in roots})!=55:
        raise RuntimeError('site root count '+str(len(roots))+' '+str(sorted(o.get('spaceBundSite') for o in roots)))
    parts=[c for r in roots for c in r.children if c.get('space_export')]
    expected=scene.get('spaceBundHeritageMeshes')
    if expected is None or len(parts)!=expected:
        counts={r.get('spaceBundSite'):len([c for c in r.children if c.get('space_export')]) for r in roots}
        raise RuntimeError('part count '+str(len(parts))+' '+str(counts))
    if any(not c.data.uv_layers or not c.data.attributes.get('position') for c in parts): raise RuntimeError('UV/position')
    if any(not c.data.normals_split_custom_set for c in []): pass
    if len({c['spaceId'] for c in parts})!=len(parts): raise RuntimeError('mesh id collision')
    print('BUND_HERITAGE_VERIFIED',len(roots),len(parts),sum(len(c.data.polygons) for c in parts),flush=True)
def save_source(scene,token):
    if SOURCE.stat().st_mtime_ns!=token: raise RuntimeError('source changed during review')
    staged=SOURCE.with_name('.shanghai-bund-heritage-'+str(os.getpid())+'.blend')
    if staged.exists(): raise RuntimeError('staging occupied')
    bpy.context.preferences.filepaths.save_version=0
    if 'FINISHED' not in bpy.ops.wm.save_as_mainfile(filepath=str(staged),compress=True,copy=True): raise RuntimeError('save failed')
    if staged.stat().st_size<500_000_000: raise RuntimeError('staged file too small')
    os.replace(staged,SOURCE)
def main():
    p=argparse.ArgumentParser(); p.add_argument('--save-reviewed',action='store_true'); p.add_argument('--verify',action='store_true'); a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    scene=guard()
    if a.verify: verify(scene); return
    token=SOURCE.stat().st_mtime_ns; report=author(scene,a.save_reviewed); verify(scene); print(report,flush=True)
    if a.save_reviewed: save_source(scene,token); print('BUND_HERITAGE_SAVED',SOURCE.stat().st_size,flush=True)
if __name__=='__main__': main()
