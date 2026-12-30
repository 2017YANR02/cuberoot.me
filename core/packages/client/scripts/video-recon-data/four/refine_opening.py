"""Given-state 4x4 opening only. Refine the geometry before hand occlusion."""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
import struct
import sys
from itertools import islice

from filter_context import decode, positive_round, read_exact, require, source_filter
import cv2 as cv
import numpy as np


def batch_delta(p,d):
    v=d[:,3:];h=np.linalg.norm(v,axis=1)
    t=v/np.maximum(1e-12,h[:,None])
    mat=np.zeros((len(d),3,3),np.float32)
    for j in range(3):
        mat[:,(j+1)%3,(j+2)%3]=-t[:,j]
        mat[:,(j+2)%3,(j+1)%3]=t[:,j]
    matrix=(np.eye(3)+mat*np.sin(h)[:,None,None]+mat@mat*(1-np.cos(h))[:,None,None])@p[4:].reshape(3,3)
    q=np.repeat(p[None,:],len(d),0)
    q[:,:2]+=d[:,:2]
    q[:,2]*=np.exp(d[:,2])
    q[:,4:]=matrix.reshape(-1,9)
    return q.astype(np.float32)


def target(img,ink):
    rgb=img.astype(np.float32)
    v=rgb.max(axis=2);sat=v-rgb.min(axis=2)
    mono=((ink&15)==0).astype(np.float32)
    colored=(((ink&15)>=1)&((ink&15)<6)).astype(np.float32)
    support=np.maximum(np.clip((sat-47)/71,0,1),colored*.6)
    support=np.maximum(support,np.clip((v-178)/47,0,1)*mono*.62)
    near=cv.GaussianBlur(support,(7,7),1.65)
    lab=cv.cvtColor(img,cv.COLOR_RGB2LAB).astype(np.float32)
    lab[:,:,0]*=.92
    lab[:,:,1:]*=1.8
    return np.dstack((lab,near))


def template(g):
    xyz=g[:,:3].reshape(6,4,4,3)
    r=xyz[:,0,1]-xyz[:,0,0]
    b=xyz[:,1,0]-xyz[:,0,0]
    cells=[]
    for x,y in [(0,0),(.31,.31),(.31,-.31),(-.31,-.31),(-.31,.31),(0,-.5),(.5,0),(0,.5),(-.5,0)]:
        cells.append(xyz+(x*r+y*b)[:,None,None,:])
    return np.stack(cells,axis=-2).reshape(-1,3).astype(np.float32)


def project_batch(q,xyz):
    mat=q[:,4:].reshape(-1,3,3)
    local=mat@xyz.T
    amount=q[:,2,None]/(1-q[:,3,None]*local[:,2])
    return np.stack((q[:,0,None]+amount*local[:,0],q[:,1,None]-amount*local[:,1]),axis=-1)


def goodness(src,xyz,g,q):
    uv=project_batch(q,xyz)
    sample=cv.remap(src,uv,None,cv.INTER_LINEAR).reshape(len(q),96,9,4)
    n=q[:,10:13]@g[:,3:].T-q[:,3,None]*1.5
    weight=np.maximum(0,n-.04)
    weight=weight/(1-1.5*q[:,3,None])**2
    pix=sample[:,:,:,:3]
    bias=np.linalg.norm(pix[:,:,1:5]-pix[:,:,:1],axis=-1)
    inner=1/(1+(bias/35)**2)
    boundary=np.linalg.norm(pix[:,:,5:9]-pix[:,:,:1],axis=-1)
    edge=(boundary/(30+boundary)).mean(axis=2)
    support=.25*sample[:,:,0,3]+.75*sample[:,:,1:5,3].mean(axis=2)
    # Support held by saturated sticker pixels. Reward consistency inside each cell and transitions at the seam.
    local=support*(1.25*inner.mean(axis=2)+.83*edge+.33)
    score=np.sum(weight*(local-.60),axis=1)*(q[:,2]/20)**2
    return score


def matchfields(ink):
    kw=(ink>>4).astype(np.float32)/15
    return np.stack([cv.GaussianBlur(((ink&15)==k).astype(np.float32)*kw,(11,11),2.2)for k in range(6)])


def fields_score(fields,geom,q,state):
    zz=project_batch(q,geom[:,:3].astype(np.float32))
    ev=np.stack([cv.remap(m,zz,None,cv.INTER_LINEAR)for m in fields],axis=-1)
    hit=ev[:,np.arange(96),state]
    allmass=ev.sum(axis=-1)
    normal=q[:,10:13]@geom[:,3:].T-q[:,3,None]*1.5
    weight=np.clip(1.8*normal,0,1)
    return ((2.15*hit-1.15*allmass)*weight).sum(axis=1),(allmass*weight).sum(axis=1)


def refine_image(img,ink,g,seed,key,state):
    src=target(img,ink);tpl=template(g);field=matchfields(ink)
    scale=np.array([13.,11.,.11,.27,.36,.2])
    rng=np.random.default_rng(493717+key)
    d=np.zeros((1,6))
    def eval_pose(d):
        q=batch_delta(seed,d*scale)
        texture=goodness(src,tpl,g,q)
        hits,mass=fields_score(field,g,q,state)
        return hits+texture*.47-.13*np.sum(d*d,axis=1),hits,mass
    before=eval_pose(d)
    for step in range(15):
        prev=d[rng.integers(0,len(d),size=512)]
        trial=prev+rng.normal(size=prev.shape)*.79**step
        attempts=np.vstack([d,trial])
        score=eval_pose(attempts)[0]
        d=attempts[np.argsort(-score)[:32]]
    after=eval_pose(d[:1])
    pose=batch_delta(seed,d[:1]*scale)[0]
    return dict(frame=key,pose=pose.tolist(),score=float(after[0][0]),signal=float(after[1][0]),mass=float(after[2][0]),before=[float(q[0])for q in before])

def refine(video, selection, geometry, context, anchor):
    """Read only the initial pose, 96 colours, and at most six images."""
    config = json.loads(selection.read_bytes())
    with geometry.open() as f:
        mesh = np.array([[float(a) for a in line.split()] for line in islice(f, 96)])
    require(mesh.shape == (96, 6) and np.isfinite(mesh).all(), "Invalid 4x4 geometry")
    fields = anchor.read_text().split()
    require(len(fields) == 15, "Invalid opening pose")
    start = int(fields[0])
    pose = np.array(fields[1:14], float)
    require(np.isfinite(pose).all() and pose[2] > 0, "Invalid camera")
    state = np.array(list(fields[14]), int)
    require(sorted(state) == np.repeat(np.arange(6), 16).tolist(), "Invalid initial stickers")
    lo = max(0, start - 5)
    first = config['first']
    tick = config['tick']
    trials = []
    with context.open('rb') as source:
        count, fw, fh, scale = struct.unpack('<4f', read_exact(source, 16))
        require(count == config['last'] - first and 0 <= start < count <= 2400,
                "Invalid frame interval")
        w, h = int(fw), int(fh)
        require((w, h) == (fw, fh) and 16 <= min(w, h) <= max(w, h) <= 384,
                "Invalid camera image dimensions")
        filters = source_filter(config, w, h)
        child = decode(video.resolve(strict=True), first + lo, start - lo + 1, filters)
        try:
            for i in range(start + 1):
                frame = struct.unpack('<8f', read_exact(source, 32))
                expected = positive_round((first + i) / 25 / tick) * tick
                require(abs(expected - frame[0]) < 1e-4 and 0 <= frame[-1] < 200
                        and frame[-1].is_integer(), "Invalid context header")
                source.seek(52 * int(frame[-1]), 1)
                if i < lo:
                    source.seek(2 * w * h, 1)
                    continue
                raw = read_exact(child.stdout, w * h * 4)
                rgb = np.frombuffer(raw, np.uint8).reshape(h, w, 4)[:, :, :3].copy()
                ink = np.frombuffer(read_exact(source, w * h), np.uint8).reshape(h, w)
                r, g, b = rgb.astype(np.uint16).transpose(2, 0, 1)
                light = ((77 * r + 150 * g + 29 * b) >> 8).astype(np.uint8)
                require(light.tobytes() == read_exact(source, w * h), "Video and context disagree")
                trials.append(refine_image(rgb, ink, mesh, pose, i, state))
            require(not child.stdout.read(1) and child.wait() == 0, "RGB decode failed")
        finally:
            if child.poll() is None:
                child.kill()
                child.wait()
            child.stdout.close()
    best = max(trials, key=lambda item: item['score'])
    require(math.isfinite(best['score']), "Invalid opening fit")
    # The initial state is invariant. The caller must independently verify
    # all subsequent layer turns against the official scramble.
    new_pose = ' '.join(map(str, [best['frame'], *best['pose'], fields[14]]))
    return dict(anchor=new_pose, best=best, trials=trials, mode='given')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('video', 'selection', 'geometry', 'context', 'anchor'):
        parser.add_argument(name, type=Path)
    try:
        result = refine(**vars(parser.parse_args()))
        print(json.dumps(result, separators=(',', ':'), allow_nan=False))
    except (OSError, ValueError, KeyError, OverflowError, TypeError, ArithmeticError,
            cv.error, struct.error) as exc:
        print(f'4x4 opening failed: {exc}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
