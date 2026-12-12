"""Compare temporal hand appearances against matched four-finger training groups."""
import json
from pathlib import Path

import cv2
import numpy as np

from joint_crops import load_rgb
from tip_references import tip_features


def hand_image(rgb):
    skin, shading, luminance = cv2.split(tip_features(rgb))
    # Keep shape, finger folds and nails, suppress unrelated scramble colors.
    planes = np.stack([skin, shading, skin*(luminance-cv2.GaussianBlur(luminance,(0,0),3))*3], axis=2)
    return cv2.resize(planes,(48,32),interpolation=cv2.INTER_AREA)


def sequence(images, start):
    # start is the index of the last pre-turn exposure.
    sample = [images[np.clip(start+dt,0,len(images)-1)] for dt in (-2,0,2,4,6)]
    rest = np.mean(sample[:2],axis=0)
    moving = np.mean(sample[2:],axis=0)
    return np.stack([rest, moving, 2*(moving-rest), 2*(sample[-1]-sample[2])]).astype(np.float32)


def fit_templates(records, digits):
    by_group = {}
    for rec in records:
        if rec.get('driver') not in digits:
            continue
        directory = Path(rec['directory'])
        labels = json.loads((directory/'labels.json').read_text())
        starts = np.flatnonzero(np.abs(np.diff([r['degree'] for r in labels]))>.001)
        if not len(starts):
            continue
        images = [hand_image(load_rgb(directory/f"{r['frame']:03}.png")) for r in labels]
        group = rec.get('pairGroup',rec['group'])
        entry = by_group.setdefault(group,{})
        if rec['driver'] in entry:
            raise ValueError(f'Duplicate digit in paired reference group {group}')
        entry[rec['driver']] = sequence(images,int(starts[0]))
    groups = [g for g in by_group if set(by_group[g])==set(digits)]
    if len(groups)<2:
        raise ValueError('Need multiple matched groups with all four opening fingers')
    return dict(temporal=np.asarray([[by_group[g][d] for d in digits] for g in groups]),
                temporal_groups=np.array(groups))


def template_votes(images, start, atlas, exclude=None):
    query = sequence(images,start)
    templates = atlas['temporal']
    # Same camera, turn curve and scramble within each new group. Rank roles
    # locally before pooling across cameras so large viewpoint differences
    # do not count as evidence for one digit.
    distances = np.mean(np.abs(templates-query),axis=(3,4,5))
    distance = distances @ [.32,.24,.28,.16]
    pose_distance = distances[:,:,0].min(axis=1)
    if exclude is not None:
        pose_distance[atlas['temporal_groups']==exclude] = np.inf
    selected = np.argsort(pose_distance)[:3]
    weight = 1 / np.maximum(pose_distance[selected],.0001)**3
    local = distance[selected]
    # Relative loss among the four anatomies in each camera group.
    spread = np.maximum(np.ptp(local,axis=1,keepdims=True), .001)
    relative = (local.min(axis=1,keepdims=True)-local)/spread
    return np.average(relative,axis=0,weights=weight)


def registration_image(rgb):
    skin, shade, light = cv2.split(tip_features(rgb))
    field = .5*skin + .4*shade + .1*light
    return np.uint8(255*np.clip(cv2.resize(field,(96,64),interpolation=cv2.INTER_AREA),0,1))


def contact_templates(records, digits):
    """Store training exposures, the loaded pad and its upstream knuckles per role."""
    groups = {}
    for rec in records:
        digit = rec.get('driver')
        if digit not in digits:
            continue
        directory = Path(rec['directory'])
        rows = json.loads((directory/'labels.json').read_text())
        moving = np.flatnonzero(np.abs(np.diff([r['degree'] for r in rows]))>.001)
        if not len(moving):
            continue
        start = int(moving[0])
        indices = np.minimum(start+np.array([0,2,5]),len(rows)-1)
        frames = [load_rgb(directory/f"{rows[i]['frame']:03}.png") for i in indices]
        coded = [registration_image(im) for im in frames]
        size = np.array(frames[0].shape[1::-1])
        finger = int(digit[1])
        joints = np.array(rows[start]['hands'][digit[0]])[4*finger-2:4*finger+1,:2]
        pad = .25*joints[1]+.75*joints[2]
        contact_file = directory/'contact.json'
        if contact_file.is_file():
            contact = json.loads(contact_file.read_text())
            if 'pixel' in contact[start]:
                pad = np.array(contact[start]['pixel'])
        points = np.vstack([joints,pad])*[96,64]/size
        groups.setdefault(rec.get('pairGroup',rec['group']),{})[digit]=(coded,points)
    complete = [g for g in groups if set(groups[g])==set(digits)]
    return dict(contact_images=np.uint8([[groups[g][d][0] for d in digits] for g in complete]),
                contact_points=np.float32([[groups[g][d][1] for d in digits] for g in complete]),
                contact_groups=np.array(complete))


def pad_comotion(obs, start, pads):
    """Follow a small patch of observed skin and compare its travel to nearby layer motion."""
    offsets = np.float32([[0,0],[-2,0],[2,0],[0,-2],[0,2]])
    points = (np.float32(pads).reshape(-1,1,2)+offsets).reshape(-1,1,2)
    live = np.ones(len(points),bool)
    votes = np.zeros(len(pads))
    for i in range(start,min(len(obs['local_layer']),start+5)):
        a,b = obs['registration'][i:i+2]
        xy, velocity, shift, pitch = obs['local_layer'][i]
        target,ok,_ = cv2.calcOpticalFlowPyrLK(a,b,points,None,winSize=(9,9),maxLevel=2)
        returned,back,_ = cv2.calcOpticalFlowPyrLK(b,a,target,None,winSize=(9,9),maxLevel=2)
        pos = points[:,0]
        after = target[:,0]
        h,w = a.shape
        x,y = np.rint(pos).astype(int).T
        nx,ny = np.rint(after).astype(int).T
        inside = (x>=0)&(x<w)&(y>=0)&(y<h)&(nx>=0)&(nx<w)&(ny>=0)&(ny<h)
        live &= inside & ok.ravel().astype(bool) & back.ravel().astype(bool)
        live &= np.linalg.norm((returned-points)[:,0],axis=1)<1.
        skin = np.zeros(len(points),bool)
        skin[inside] = ((obs['skin_maps'][i][y[inside],x[inside]]>.25) &
                        (obs['skin_maps'][i+1][ny[inside],nx[inside]]>.25))
        live &= skin
        if len(xy) and live.any():
            gaps = np.linalg.norm(pos[:,None]-xy[None,:],axis=2)
            closest = gaps.argmin(axis=1)
            layer = velocity[closest]
            nearby = gaps.min(axis=1)<1.7*pitch
            if 'layer_maps' in obs and obs['layer_maps'][i] is not None:
                transform, hull = obs['layer_maps'][i]
                # A rotating layer has different velocities on opposite sides.
                # Do not transfer its nearest visible sticker's vector across the axis.
                candidates = np.flatnonzero(live & (gaps.min(axis=1)<2.7*pitch))
                within = [j for j in candidates if cv2.pointPolygonTest(hull, tuple(map(float,pos[j])), True)>-1.3*pitch]
                if within:
                    layer[within] = pos[within] @ transform[:,:2].T + transform[:,2]
                    nearby[within] = True
            movement = after-pos-shift
            lengths = np.linalg.norm(layer,axis=1)
            agree = (live & nearby & (lengths>.025*pitch)
                     & (np.sum(movement*layer,axis=1)>.25*lengths**2)
                     & (np.linalg.norm(movement-layer,axis=1)<.10*pitch+.55*lengths))
            votes += (agree.reshape(-1,len(offsets)).sum(axis=1)>=2)
        points = target
    return np.minimum(1.,votes/2)


def registered_features(obs, start):
    """Compare several anatomical hypotheses after aligning their pre-turn exposures.

    A single warp, fitted before the turn, is applied to all three exposures.
    Independently warping the later exposures could hide a wrong finger motion.
    """
    atlas = obs['atlas']
    indices = np.minimum(start+np.array([0,2,5]),len(obs['registration'])-1)
    query = np.stack([obs['registration'][i] for i in indices])
    refs = atlas['contact_images']
    rough = np.mean(np.abs(refs[:,:,0].astype(np.float32)-query[0]),axis=(2,3))
    group_error = rough.min(axis=1)
    eligible = np.flatnonzero(atlas['contact_groups']!=obs['excluded']) if obs['excluded'] is not None else np.arange(len(refs))
    selected = eligible[np.argsort(group_error[eligible])[:4]]
    yy,xx = np.indices(query.shape[1:],dtype=np.float32)
    grid = np.dstack([xx,yy])
    fit = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
    fit.setFinestScale(0)
    distances, pads = [], []
    for g in selected:
        errors = []
        for d, ref in enumerate(refs[g]):
            warp = fit.calc(ref[0],query[0],None)
            mapped = grid+warp
            aligned = np.float32([cv2.remap(frame,mapped,None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE) for frame in query])
            points = atlas['contact_points'][g,d]
            region = np.zeros((64,96),np.uint8)
            cv2.polylines(region,[points[:3].round().astype(np.int32)],False,1,7)
            cv2.circle(region,tuple(points[-1].round().astype(int)),5,1,-1)
            region = region.astype(bool)
            # Missing projections give no local appearance evidence.
            if not region.any():
                errors.append([255.]*4)
                pads.append([-20.,-20.])
                continue
            residual = aligned-ref
            total = np.mean(np.abs(residual),axis=(1,2))
            local = np.mean(np.abs(residual[:,region]),axis=1)
            trajectory = np.mean(np.abs((residual[1:]-residual[0])[:,region]))
            errors.append([total.mean(), local.mean(), trajectory, np.median(np.linalg.norm(warp[region],axis=1))])
            ix,iy = points[-1].round().astype(int)
            pads.append(mapped[iy,ix] if 0<=ix<96 and 0<=iy<64 else [-20.,-20.])
        distances.append(errors)
    supports = pad_comotion(obs,start,pads).reshape(len(selected),4)
    cost = np.asarray(distances)
    # Compare with the same hand's adjacent finger in each matched view.
    relative = (cost.min(axis=1,keepdims=True)-cost)/np.maximum(np.ptp(cost,axis=1,keepdims=True),.1)
    weights = 1/np.maximum(group_error[selected],1.)**3
    evidence = np.average(supports,axis=0,weights=weights)
    return np.column_stack((np.average(relative,axis=0,weights=weights), evidence))
