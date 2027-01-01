"""Follow the moving puzzle in a native-rate video. No moves or reference are read."""
from concurrent.futures import ThreadPoolExecutor
from fractions import Fraction
from pathlib import Path
import argparse
import json
import math
import os
import shutil
import subprocess
import sys
import time

import numpy as np
import cv2 as cv

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "four"))
import follow


def save(file, data):
    tmp = file.with_suffix(".pending")
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"))+"\n")
    tmp.replace(file)


def source_info(video, exclusions=None):
    probe = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
        "stream=width,height,codec_name,avg_frame_rate,start_time:stream_side_data=rotation:packet=pts_time,flags",
        "-of", "json", str(video)]))
    props = probe["streams"][0]
    rotation = next((x["rotation"] for x in props.get("side_data_list", []) if "rotation" in x),0)
    w, h = props["width"], props["height"]
    if rotation % 180:
        w, h = h, w
    # MOV edit lists may retain packets for decoder warm-up which are
    # never presented. Both ffmpeg select(n) and visible frame IDs omit them.
    presented = [x for x in probe["packets"] if "D" not in x.get("flags","")]
    if len(presented) != len(probe["packets"]):
        print("excluded non-presented packets",len(probe["packets"])-len(presented),flush=True)
    times = np.array(sorted(float(x["pts_time"]) for x in presented))
    if len(times)<60 or np.min(np.diff(times))<=0:
        raise ValueError("Incomplete or ambiguous timestamps")
    times -= times[0]
    st = video.stat()
    data = dict(width=w,height=h,codec=props["codec_name"],fps=float(Fraction(props["avg_frame_rate"])),
                size=st.st_size,mtime=st.st_mtime_ns)
    if exclusions:
        for x, y, width, height in exclusions:
            if (not all(type(v) is int for v in (x, y, width, height)) or min(x, y) < 0 or
                    min(width, height) < 1 or x+width > w or y+height > h):
                raise ValueError("Excluded region outside the video frame")
        data["exclusions"] = exclusions
    return data, times


def source_crop(x, y, width, height):
    # VideoToolbox can return NV12. An exact crop at an odd x starts
    # between the two bytes of a UV pair, swapping chroma for the whole
    # frame. Keep 2x2 chroma blocks aligned until conversion to BGR, then
    # remove the extra column/row without moving the user's rectangle.
    dx, dy = x % 2, y % 2
    aligned = f"crop={width+dx}:{height+dy}:{x-dx}:{y-dy}:exact=1"
    if not (dx or dy):
        return aligned
    return f"{aligned},format=bgr24,crop={width}:{height}:{dx}:{dy}:exact=1"


def exclusion_filters(info, w, h, region):
    # Map original display pixels to the output of each pass, including
    # the scaled survey and the smaller tracking and opening regions.
    x, y, width, height = info.get("crop", (0, 0, info["width"], info["height"]))
    if region is not None:
        dx, dy, width, height = region
        x, y = x + dx, y + dy
    for left, top, a, b in info["exclusions"]:
        x0, y0 = max(0, (left-x)*w//width), max(0, (top-y)*h//height)
        x1 = min(w, ((left+a-x)*w + width-1)//width)
        y1 = min(h, ((top+b-y)*h + height-1)//height)
        if x1 > x0 and y1 > y0:
            yield f"drawbox=x={x0}:y={y0}:w={x1-x0}:h={y1-y0}:color=0x727272:t=fill"


def decode(movie, info, vf, w, h, last, region=None):
    # Both survey and full-resolution follow work in the same coordinates
    # as the player's cropped frame. Keep the original video clock intact.
    if "crop" in info:
        vf = f"{source_crop(*info['crop'])},{vf}"
    if info.get("exclusions"):
        # Paint after conversion to BGR so odd coordinates never recolour
        # adjacent pixels in a subsampled YUV or NV12 source.
        vf = ",".join([vf, "format=bgr24", *exclusion_filters(info, w, h, region)])
    hw = sys.platform == "darwin" and info["codec"] in ("h264","hevc") and not os.environ.get("NO_VIDEO_HW")
    cmd = ["ffmpeg","-loglevel","error","-nostdin","-threads","3"]
    if hw:
        cmd += ["-hwaccel","videotoolbox"]
    cmd += ["-i",str(movie),"-an","-sn","-dn","-filter_threads","2","-vf",vf,"-fps_mode","passthrough",
            "-frames:v",str(last),"-pix_fmt","bgr24","-f","rawvideo","-"]
    with subprocess.Popen(cmd,stdout=subprocess.PIPE) as sub:
        try:
            for index in range(last):
                data = sub.stdout.read(w*h*3)
                if len(data)!=w*h*3:
                    raise ValueError(f"Incomplete stream at output {index} of {last}")
                yield np.frombuffer(data,dtype=np.uint8).reshape(h,w,3)
            if sub.wait():
                raise RuntimeError("Decoding failed")
        finally:
            if sub.poll() is None:
                sub.terminate()


def active_target(detections, frames, w, h, decode=cv.imdecode):
    """Vote for locations showing repeated *changes* of sticker colours.

    A spare on the mat is often detected with much higher confidence than
    the puzzle under the fingers. Count its static centre only weakly even
    when it is the highest-scoring detection throughout the recording.
    """
    def preview(j):
        return decode(frames[j], cv.IMREAD_REDUCED_COLOR_4)
    samples = []
    previous = preview(0)
    for j in range(2,len(frames),3):
        current = preview(j)
        delta = cv.absdiff(current,previous).astype(np.float32).max(axis=2)
        previous = current
        for x,y,a,b,p in detections[j]:
            length = max(a,b)
            if p<0.06 or min(a,b)<10 or min(a,b)<length*.43:
                continue
            left,top = max(0,int((x-a*.4)/4)),max(0,int((y-b*.4)/4))
            right,end = int((x+a*.4)/4),int((y+b*.4)/4)
            if right<=left or end<=top:
                continue
            patch = current[top:end,left:right].astype(np.float32)
            if not patch.size:
                continue
            rgb = patch.max(axis=2)
            chroma = rgb-patch.min(axis=2)
            # Highly saturated regions whose chromatic content changes
            # get a vote. A stopwatch's red digits alone have low diversity.
            active = np.clip((delta[top:end,left:right]-15)/55,0,1)
            vivid = np.clip((chroma-32)/68,0,1)*np.clip((rgb-65)/65,0,1)
            energy = np.mean(active*vivid)
            score = float(energy*(.22+p)*min(1,length/(.09*min(w,h))))
            samples.append((x,y,length,score))
    if not samples:
        raise ValueError("No active cube candidates")
    pts = np.array(samples)
    # Bounded spatial accumulator, weighted over the complete clip.
    heat = np.zeros((h//4,w//4),np.float32)
    ix = np.clip(np.rint(pts[:,0]/4).astype(int),0,heat.shape[1]-1)
    iy = np.clip(np.rint(pts[:,1]/4).astype(int),0,heat.shape[0]-1)
    np.add.at(heat,(iy,ix),pts[:,3])
    sigma = max(3,np.median(pts[:,2])*.16)
    _,peak,_,(x,y) = cv.minMaxLoc(cv.GaussianBlur(heat,(0,0),sigma,borderType=cv.BORDER_CONSTANT))
    if peak<=0:
        raise ValueError("The clip has no measurable puzzle activity")
    center = np.array([x*4,y*4])
    dist = np.linalg.norm(pts[:,:2]-center,axis=1)
    nearby = pts[dist < sigma*6]
    valid = nearby[nearby[:,3] >= np.percentile(nearby[:,3],45)]
    unit = float(np.median(valid[:,2]))
    selected=[]
    for row in detections:
        def rank(q):
            d = np.linalg.norm(center-q[:2])/unit
            return q[4]-.40*d-.8*abs(math.log(max(1,max(q[2:4]))/unit))
        winner = max(row,key=rank,default=[*center,unit,unit,0])
        if rank(winner)<-.35:
            winner=[*center,unit,unit,0]
        selected.append(winner)
    prior = np.array(selected)
    try:
        region = follow.region(prior)
    except ValueError:
        region = None
    if not region or np.linalg.norm([region["center"]["x"],region["center"]["y"]]-center)>unit:
        region=dict(center=dict(x=int(center[0]),y=int(center[1])),medianWidth=unit)
    # Include lift-off, release and grip changes even when the puzzle is
    # not the top detection on the table.
    lo = np.maximum(0,np.floor(center-2.65*unit)).astype(int)
    hi = np.minimum([w,h],np.ceil(center+2.65*unit)).astype(int)
    if "area" in region:
        rect=region["area"]
        lo=np.minimum(lo,rect[:2])
        hi=np.maximum(hi,np.add(rect[:2],rect[2:]))
    region["area"]=list(map(int,[*lo,*(hi-lo)]))
    region["peak"]=center.tolist()
    return prior,region


def stay_with_subject(record, subject):
    """Reject a jump to a different puzzle when the first, full-frame
    detection still follows the moving subject. A spare can stay in the
    small crop for seconds and outscore a partially hidden moving cube.
    Corrections are made on the survey timeline, then interpolated using
    the original timestamps. Do not change a continuously tracked solve.
    """
    if "subjectRecovery" in record:
        return record
    region=subject["region"]
    peak=np.array(region["peak"])
    first=np.array(subject["selected"],float)
    unit=float(region["medianWidth"])
    ids=np.array(record["samples"])-record["first"]
    t=np.array(record["time"])
    scale=record["samplingScale"]
    boxes=np.array(record["boxes"])
    centers=boxes[ids,:2]+boxes[ids,2:]*.5
    full=first[:,:2]/scale
    w=unit/scale
    valid=(first[:,4]>.28)&(np.linalg.norm(first[:,:2]-peak,axis=1)<1.18*unit)
    valid&=(np.max(first[:,2:4],axis=1)<1.65*unit)&(np.max(first[:,2:4],axis=1)>.53*unit)
    # Prefer the close camera only when the two localisations disagree by
    # most of the cube's width and the second one is far from the active area.
    gap=np.linalg.norm(centers-full,axis=1)/w
    distance=np.linalg.norm(centers-peak/scale,axis=1)/w
    # A missing local detection uses a predicted position (source 4).
    # It has no pixel support: accept a stable survey track during pickup
    # even when the fallback is close to the activity peak.
    fallback=np.array(record["measurement"])[:,4]==4
    bad=valid&(gap>.86)&((distance>1.03)|fallback)
    changes=[]
    hits=np.flatnonzero(bad)
    if hits.size:
        for q in np.split(hits,np.where(np.diff(hits)>4)[0]+1):
            a,b=int(q[0]),int(q[-1])
            if b-a+1>len(q)*1.85 or len(q)<2:
                continue
            # An interrupted detector may miss the first or last survey
            # frame of a jump. Include adjacent samples that stayed on
            # the distant object, but never cross a new motion boundary.
            for _ in range(3):
                if a>1 and not valid[a-1] and (distance[a-1]>1 or fallback[a-1]) and np.linalg.norm(centers[a-1]-centers[a])<.33*w:
                    a-=1
                if b+2<len(ids) and not valid[b+1] and (distance[b+1]>1 or fallback[b+1]) and np.linalg.norm(centers[b+1]-centers[b])<.33*w:
                    b+=1
            # An abrupt departure and return to the same neighbourhood
            # must be supported on both sides before replacing the path.
            if a<2 or b>=len(ids)-2:
                continue
            if max(np.linalg.norm(centers[a-1]-centers[a]),np.linalg.norm(centers[b+1]-centers[b]))<.47*w:
                continue
            if np.median(first[q,4])<.48:
                continue
            around=np.arange(max(0,a-4),min(b+5,len(ids)))
            keep=around[valid[around]]
            if not len(keep) or np.max(np.diff(keep),initial=0)>6:
                continue
            replacement=np.array([np.interp(t[ids[a:b+1]],t[ids[keep]],v) for v in full[keep].T]).T
            path=np.concatenate([centers[a-1:a],replacement,centers[b+1:b+2]])
            if np.max(np.linalg.norm(np.diff(path,axis=0),axis=1))>1.05*w:
                continue
            centers[a:b+1]=.18*path[:-2]+.64*path[1:-1]+.18*path[2:]
            left,right=ids[a-1],ids[b+1]
            target=np.arange(left+1,right)
            interp=np.array([np.interp(t[target],t[ids[a-1:b+2]],x) for x in centers[a-1:b+2].T]).T
            boxes[target,:2]=np.rint(interp-.5*boxes[target,2:])
            changes.append(dict(first=int(record["samples"][a]),last=int(record["samples"][b]),
                                detections=len(q),confidence=round(float(np.median(first[q,4])),3)))
    info=record["source"]
    if changes:
        boxes[:,:2]=np.clip(boxes[:,:2],0,np.array([info["width"],info["height"]])-boxes[:,2:])
    return {**record,"boxes":boxes.tolist(),"subjectRecovery":changes}



def repair_detours(record,subject):
    """Reject a short excursion onto a cover, spare, or hand on a mat.
    Require a supported alternate detection nearer the chord and a rapid
    departure and return. Do not smooth real lifts just because they are fast.
    """
    if "detours" in record:
        return record
    boxes=np.array(record["boxes"])
    ids=np.array(record["samples"])-record["first"]
    t=np.asarray(record["time"])
    scale=record["samplingScale"]
    survey=np.array(subject["selected"],dtype=float)
    full=survey[:,:2]/scale
    centers=boxes[ids,:2]+.5*boxes[ids,2:]
    w=record["medianWidth"]
    gap=np.linalg.norm(centers-full,axis=1)/w
    speed=np.linalg.norm(np.diff(centers,axis=0),axis=1)/w
    high=(survey[:,4]>=.17)&(gap>.70)
    high&=abs(np.maximum(survey[:,2],survey[:,3])/(scale*w)-1)<.56
    changes=[]
    bad=np.flatnonzero(high)
    for g in np.split(bad,np.flatnonzero(np.diff(bad)>1)+1):
        if len(g)<2 or len(g)>6:
            continue
        a,b=g[0]-1,g[-1]+1
        if a<1 or b>=len(ids)-1 or max(speed[a:b])<.93:
            continue
        if min(speed[a],speed[b-1])<.29:
            continue
        if np.linalg.norm(centers[b]-centers[a])>w*1.5:
            continue
        chord=np.linspace(centers[a],centers[b],b-a+1)[1:-1]
        err0=np.linalg.norm(centers[g]-chord,axis=1)
        err1=np.linalg.norm(full[g]-chord,axis=1)
        if np.median(err1)>.64*w or np.max(err1)>.89*w or np.mean(err0-err1)<.53*w:
            continue
        centers[g]=.50*(chord+full[g])
        target=np.arange(ids[a]+1,ids[b])
        interp=np.array([np.interp(t[target],t[ids[a:b+1]],x) for x in centers[a:b+1].T]).T
        boxes[target,:2]=np.rint(interp-.5*boxes[target,2:])
        changes.append(dict(first=int(ids[a]+record["first"]),last=int(ids[b]+record["first"]),
                            detections=int(len(g)),excess=round(float(np.max(err0)/w),2)))
    # A second pattern occurs when the close detector sticks to the timer
    # or spare, yet the wide detector follows a continuous path. Require
    # agreement either side of the gap and a smaller maximum displacement.
    valid=(survey[:,4]>.44)&(abs(np.max(survey[:,2:4],axis=1)/(scale*w)-1)<.64)
    off=np.flatnonzero(valid&(gap>.64))
    for group in np.split(off,np.flatnonzero(np.diff(off)>3)+1):
        if len(group)<3:
            continue
        a,b=group[0]-2,group[-1]+2
        if a<0 or b>=len(ids):
            continue
        span=np.arange(a,b+1)
        reliable=span[valid[span]]
        if len(reliable)<len(span)*.65 or np.max(np.diff(reliable))>4:
            continue
        if min(gap[a:a+2])>.55 or min(gap[b-1:b+1])>.55:
            continue
        steps=np.linalg.norm(np.diff(full[reliable],axis=0),axis=1)/(w*np.diff(reliable))
        jumps=np.linalg.norm(np.diff(centers[span],axis=0),axis=1)/w
        if max(steps)>.62 or max(jumps)<max(.45,1.75*max(steps)):
            continue
        track=np.array([np.interp(t[ids[span]],t[ids[reliable]],x) for x in full[reliable].T]).T
        track[0],track[-1]=centers[a],centers[b]
        if np.max(np.linalg.norm(np.diff(track,axis=0),axis=1))>.76*w:
            continue
        centers[a+1:b]=.18*track[:-2]+.64*track[1:-1]+.18*track[2:]
        target=np.arange(ids[a]+1,ids[b])
        interp=np.array([np.interp(t[target],t[ids[span]],x) for x in centers[span].T]).T
        boxes[target,:2]=np.rint(interp-.5*boxes[target,2:])
        changes.append(dict(first=int(ids[a]+record["first"]),last=int(ids[b]+record["first"]),
                            detections=int(len(group)),excess=round(float(max(gap[group])),2)))

    # A partial occlusion can hide the subject from both detectors. Reject a
    # brief jump onto a stationary foreground object only when the wide view
    # independently confirms the subject at BOTH ends *inside* the jump.
    # Strong detections following the moving close crop veto interpolation.
    jumps=np.flatnonzero(np.linalg.norm(np.diff(centers,axis=0),axis=1)>.36*w)
    for a,end in zip(jumps,jumps[1:]):
        b=end+1
        if b-a<4 or t[ids[b]]-t[ids[a]]>.6 or np.linalg.norm(centers[a]-centers[b])>.6*w:
            continue
        span=np.arange(a+1,b)
        chord=np.linspace(centers[a],centers[b],b-a+1)[1:-1]
        offset=centers[span]-chord
        if np.linalg.norm(np.mean(offset,axis=0))<.65*w or np.std(offset,axis=0).max()>.22*w:
            continue
        supported=valid[span]&(np.linalg.norm(full[span]-chord,axis=1)<.35*w)
        if not (supported[:2].any() and supported[-2:].any()):
            continue
        if (valid[span]&(np.linalg.norm(centers[span]-full[span],axis=1)<.40*w)).any():
            continue
        chosen=span[supported]
        anchors=np.r_[a,chosen,b]
        points=np.vstack([centers[a],full[chosen],centers[b]])
        target=np.arange(ids[a]+1,ids[b])
        interp=np.array([np.interp(t[target],t[ids[anchors]],x) for x in points.T]).T
        boxes[target,:2]=np.rint(interp-.5*boxes[target,2:])
        centers[span]=interp[ids[span]-ids[a]-1]
        changes.append(dict(first=int(ids[a]+record["first"]),last=int(ids[b]+record["first"]),
                            detections=int(len(chosen)),excess=round(float(np.linalg.norm(offset,axis=1).max()/w),2),
                            reason="brief-stationary-occlusion"))
    info=record["source"]
    if changes:
        boxes[:,:2]=np.clip(boxes[:,:2],0,np.array([info["width"],info["height"]])-boxes[:,2:])
    return {**record,"boxes":boxes.tolist(),"detours":changes}



def tracking_progress(root, interval):
    """Report the measured fraction of each pass without counting sampled frames twice."""
    start, end = interval
    next_update = 0

    def report(pass_index, done, total):
        nonlocal next_update
        now = time.monotonic()
        if now < next_update and done != total:
            return
        next_update = now + .15
        # Overview and detail revisit the same samples. Only the third
        # pass produces the native-rate frames counted by the reader.
        fraction = start + (end - start) * (pass_index + done / total) / 3
        save(root/"progress.json", dict(phase="tracking", fraction=fraction,
                                        frames=done if pass_index == 2 else 0, scan=None))
    return report


def survey_grid(info, first, last):
    width, height = info["width"],info["height"]
    stride = max(1, round(info["fps"]/25))
    ids = np.arange(first,last,stride)
    if len(ids)<60:
        raise ValueError("Expected a full solve")
    scale = min(1.,1152/max(width,height))
    w,h = round(width*scale/2)*2,round(height*scale/2)*2
    follow.W,follow.H,follow.a0,follow.z0 = w,h,0,len(ids)
    return stride, ids, scale, w, h


def bridge_single_miss(loc, times, unit):
    """A one-sample jump to a spare must not spoil the interpolated frames.
    Require an immediate return and a stable neighbour on either side.
    A real lift, a sustained move and activity at the ends stay untouched.
    """
    if len(loc) < 5 or not np.isfinite(unit) or unit <= 0:
        return False
    center = loc[:, :2] + .5 * loc[:, 2:]
    before, after = center[1:-3], center[3:-1]
    dt = times[3:-1] - times[1:-3]
    alpha = ((times[2:-2] - times[1:-3]) / dt)[:, None]
    chord = before + (after - before) * alpha

    def distance(delta):
        return np.linalg.norm(delta, axis=1) / unit

    missed = ((dt > 0) & (dt <= .12) & (distance(center[2:-2] - chord) > .9)
              & (distance(after - before) < .45) & (distance(before - center[:-4]) < .4)
              & (distance(center[4:] - after) < .4))
    k = np.flatnonzero(missed) + 2
    loc[k, :2] = chord[missed] - .5 * loc[k, 2:]
    return len(k) > 0


def _exact_fma(a, b, c):
    # Python < 3.13. Keep the exact binary inputs and round only the final sum.
    return float(Fraction(float(a)) * Fraction(float(b)) + Fraction(float(c)))


def interpolate_boxes(times, samples, boxes):
    values = np.column_stack([np.interp(times, samples, axis) for axis in boxes.T])
    # ARM NumPy fuses slope * dt + start. A second rounding on WebAssembly
    # can move a half-pixel across the nearest-even boundary. Recheck only
    # ties within one ULP of the coordinate range, preserving endpoint holds.
    fma = getattr(math, "fma", _exact_fma)
    rows, axes = np.nonzero(np.abs(values % 1 - .5) <= np.spacing(boxes.max()))
    left = np.searchsorted(samples, times[rows], side="right") - 1
    for row, axis, i in zip(rows, axes, left):
        if 0 <= i < len(samples) - 1:
            start = boxes[i, axis]
            slope = (boxes[i + 1, axis] - start) / (samples[i + 1] - samples[i])
            values[row, axis] = fma(slope, times[row] - samples[i], start)
    return np.rint(values).astype(int)


def finish_tracking(info, times, first, last, ids, scale, w, h, saved, prior, sel, detections, decode=cv.imdecode):
    width, height = info["width"], info["height"]
    result=follow.choose(sel,prior,detections,frames=(decode(im,1) for im in saved),context=([] for _ in ids))
    loc=np.asarray(result["boxes"],dtype=float)
    loc*=np.array([width/w,height/h,1/scale])
    native=np.arange(first,last)

    def positions():
        boxes=interpolate_boxes(times[native], times[ids], loc)
        boxes[:,2]=np.clip(boxes[:,2],8,min(width,height))
        boxes[:,:2]=np.clip(boxes[:,:2],0,np.array([width,height])-boxes[:,2,None])
        out=dict(source=info,first=int(first),lastExclusive=int(last),time=times[native].tolist(),boxes=boxes.tolist(),
                 samples=ids.tolist(),measurement=result["measured"],samplingScale=scale,
                 medianWidth=result["medianRawWidth"]/scale,used=result["useDetector"],paired=result["pairedActivityFrames"],
                 corrections=result["spareCorrection"],detector=follow.model.name)
        return stay_with_subject(out,dict(region=sel,selected=prior))

    result_track = positions()
    # Keep the original observation intact for the first search. Correcting
    # even a real detection miss can displace an otherwise valid trajectory.
    if bridge_single_miss(loc, times[ids], result_track["medianWidth"]):
        result_track["stableBoxes"] = positions()["boxes"]
    return result_track


def preview_target(priors, saved, w, h, decode=cv.imdecode):
    # The highest confidence box is often a spare on the table.
    if len(priors) >= 6:
        try:
            recent, _ = active_target(priors[-18:], saved[-18:], w, h, decode)
            return recent[-1]
        except (ValueError, IndexError, cv.error):
            pass


def overview_image(im):
    return cv.imencode(".jpg", im, [cv.IMWRITE_JPEG_QUALITY, 90])[1]


def locate(movie,info,times,first,last,root,lanes,report=None):
    # Keep the small overview frames only. The second pass reads the full
    # resolution source, never an enlarged view of these detector inputs.
    stride, ids, scale, w, h = survey_grid(info, first, last)
    saved = []
    def prepare(im):
        return follow.detect(im,(0,0,w,h)),overview_image(im)
    def collect(gen):
        pending=[]
        for im in gen:
            pending.append(pool.submit(prepare,im))
            if len(pending)>lanes:
                yield pending.pop(0).result()
        for x in pending:
            yield x.result()
    with ThreadPoolExecutor(max_workers=lanes) as pool:
        query = rf"select=gte(n\,{first})*not(mod(n-{first}\,{stride})),scale={w}:{h}:flags=fast_bilinear"
        priors=[]
        for row,im in collect(decode(movie,info,query,w,h,len(ids))):
            priors.append(row); saved.append(im)
            if report:
                report(0, len(priors), len(ids))
            if len(priors) >= 6 and follow.preview_due():
                j = ids[len(priors)-1]
                detection = preview_target(priors, saved, w, h)
                if detection is not None:
                    follow.publish_preview(im, j, times[j], detection)
            if len(priors)%300==0:
                print("survey",len(priors),len(ids),flush=True)
        save(root/"overview.json",dict(candidates=priors,indices=ids.tolist(),size=[w,h]))
        prior,sel=active_target(priors,saved,w,h)
        save(root/"subject.json",dict(region=sel,selected=prior.tolist()))
        print("region",sel,flush=True)
        def detail(data):
            return follow.detect(cv.imdecode(data,1),sel["area"])
        detections=[]
        for i, row in enumerate(pool.map(detail, saved)):
            detections.append(row)
            if report:
                report(1, i+1, len(saved))
            if follow.preview_due():
                j = ids[i]
                follow.publish_preview(saved[i], j, times[j], prior[i])
    out = finish_tracking(info, times, first, last, ids, scale, w, h, saved, prior, sel, detections)
    save(root/"boxes.json",out)
    print("located",last-first,len(ids),out["used"],round(out["medianWidth"],1),flush=True)
    return out


def crop_detail(region, side=320, resize=cv.resize):
    a = region.shape[0]
    assert a == region.shape[1]
    return resize(region, (side, side), interpolation=cv.INTER_AREA if a >= side else cv.INTER_LINEAR)


def measure_change(detail, prev, change):
    tiny = cv.resize(detail, (80, 80), interpolation=cv.INTER_AREA)
    if prev is not None:
        change.append(round(float(cv.absdiff(prev, tiny).mean()), 3))
    return tiny


def crop(movie,info,tracking,root,cache,side=320,report=None):
    # The enclosing rectangle reduces decoder traffic. The actual crop is
    # evaluated at each original presentation timestamp inside that rectangle.
    bounds=np.array(tracking["boxes"])
    x0,y0=bounds[:,:2].min(0)//2*2
    right,bottom=(bounds[:,:2]+bounds[:,2:3]).max(0)
    w,h=int((right-x0+1)//2*2),int((bottom-y0+1)//2*2)
    if "crop" in info:
        w, h = min(w, info["width"] - x0), min(h, info["height"] - y0)
    first=tracking["first"]
    filt=f"trim=start_frame={first},crop={w}:{h}:{x0}:{y0}:exact=1"
    n=len(bounds)
    cache.mkdir(parents=True,exist_ok=True)
    if shutil.disk_usage(cache).free < n*side*side*3+10*1024**3:
        raise OSError("Insufficient free space")
    dest=cache/"pixels.bgr"
    temp=cache/"pixels.part"
    step=max(1,round(info["fps"]/2))
    change=[]
    prev=None
    selected=[]
    overview=[]
    with temp.open("wb") as out:
        for k,im in enumerate(decode(movie,info,filt,w,h,n,region=(x0,y0,w,h))):
            x,y,a=bounds[k]
            x-=x0; y-=y0
            region=im[y:y+a,x:x+a]
            detail=crop_detail(region,side)
            out.write(detail.tobytes())
            if report:
                report(2, k+1, n)
            if follow.preview_due():
                follow.publish_preview(detail, first+k, tracking["time"][k])
            prev=measure_change(detail,prev,change)
            if k%step==0 or k==n-1:
                thumb=cv.resize(detail,(146,146),interpolation=cv.INTER_AREA)
                cv.putText(thumb,f"{tracking['time'][k]:.2f}",(3,139),0,.48,(0,0,0),3)
                cv.putText(thumb,f"{tracking['time'][k]:.2f}",(3,139),0,.48,(255,255,255),1)
                overview.append(thumb)
                selected.append(k+first)
            if k%1000==0: print("crop",k,n,flush=True)
    if temp.stat().st_size!=n*side**2*3:
        raise ValueError("Missing pixels")
    temp.replace(dest)
    cells=8
    while len(overview)%cells:
        overview.append(np.zeros_like(overview[0]))
    for j in range(0,len(overview),cells*8):
        canvas=np.vstack([np.hstack(overview[i:i+cells]) for i in range(j,min(j+cells*8,len(overview)),cells)])
        cv.imwrite(str(root/("contact-%02d.jpg"%(j//(cells*8)))),canvas)
    save(root/"motion.json",dict(change=change,sheetFrames=selected))
    save(root/"crop.json",dict(frames=n,side=side,first=first,last=n+first-1,
                              fps=info["fps"],zero=sum(v==0 for v in change),p01=np.percentile(change,1),
                              median=np.median(change),staticRegion=list(map(int,[x0,y0,w,h]))))
    print("saved",n,"frames",sum(v==0 for v in change),"identical consecutive pairs")


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    for key in ("movie","out","cache"):
        parser.add_argument(key,type=Path)
    parser.add_argument("--start",default=0,type=float)
    parser.add_argument("--end",default=math.inf,type=float)
    parser.add_argument("--threads",default=3,type=int,choices=range(1,5))
    parser.add_argument("--crop", type=int, nargs=4, metavar=("X", "Y", "WIDTH", "HEIGHT"))
    parser.add_argument("--exclude", type=int, nargs=4, action="append", metavar=("X", "Y", "WIDTH", "HEIGHT"))
    parser.add_argument("--progress-range", type=float, nargs=2)
    parser.add_argument("--repair-detours",action="store_true",help="Retry short excursions after a failed full solve")
    args=parser.parse_args()
    t0=time.monotonic()
    args.out.mkdir(parents=True,exist_ok=True)
    data,times=source_info(args.movie, args.exclude)
    if args.crop:
        x, y, width, height = args.crop
        if min(x, y) < 0 or min(width, height) < 64 or x+width > data["width"] or y+height > data["height"]:
            raise ValueError("Crop outside the video frame")
        data.update(crop=args.crop, width=width, height=height)
    first,last=map(int,np.searchsorted(times,[args.start,args.end]))
    if not (0<=first<last<=len(times)) or last-first>24000:
        raise ValueError("Select one full solve of up to 24000 frames")
    print("input",data,first,last,flush=True)
    report = tracking_progress(args.out, args.progress_range) if args.progress_range else None
    track=args.out/"boxes.json"
    if track.exists():
        pos=json.loads(track.read_text())
        if pos["source"]!=data or pos["first"]!=first or pos["lastExclusive"]!=last or not np.array_equal(pos["time"],times[first:last]):
            raise ValueError("Input mismatch")
    else:
        pos=locate(args.movie,data,times,first,last,args.out,args.threads,report=report)
    if args.repair_detours:
        pos=repair_detours(pos,json.loads((args.out/"subject.json").read_text()))
        save(track,pos)
        print("short detours",pos["detours"],flush=True)
    crop(args.movie,data,pos,args.out,args.cache,report=report)
    print("elapsed",time.monotonic()-t0)

