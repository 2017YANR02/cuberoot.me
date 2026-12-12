"""Offline RGB sticker tracks and onset for a short clip containing one U-layer stroke."""
import cv2
import numpy as np
from PIL import Image

from tip_references import tip_features


def sticker_contours(mask, kernel):
    # Separate thin bridges between same-colour stickers. Restore only pixels
    # within the observed colour mask so an occluding finger clips the outline.
    seeds = cv2.erode(mask, kernel)
    contours, _ = cv2.findContours(seeds, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for seed in contours:
        x, y, width, height = cv2.boundingRect(seed)
        if not 4 <= width * height <= .05 * mask.size:
            continue
        x0, y0 = max(0, x - 1), max(0, y - 1)
        origin = np.int32([x0, y0])
        patch = mask[y0:y+height+1, x0:x+width+1]
        core = np.zeros_like(patch)
        cv2.drawContours(core, [seed - origin], -1, 1, cv2.FILLED)
        grown = cv2.dilate(core, kernel) & patch
        rings, _ = cv2.findContours(grown, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        yield max(rings, key=cv2.contourArea) + origin


def skin_coloured_highlight(contour, skin):
    # A nail can be bright and rectangular and move perfectly with its own finger.
    # Require skin-coloured pixels both inside and around the bright region to veto it.
    x, y, w, h = cv2.boundingRect(contour)
    x0, y0 = max(0,x-3), max(0,y-3)
    crop = skin[y0:y+h+3, x0:x+w+3]
    mask = np.zeros(crop.shape, np.uint8)
    cv2.fillPoly(mask, [contour - np.int32([x0,y0])], 1)
    inner = cv2.erode(mask,np.ones((3,3),np.uint8)) > 0
    if not inner.any():
        inner = mask > 0
    fringe = (cv2.dilate(mask,np.ones((7,7),np.uint8)) > 0) & (cv2.dilate(mask,np.ones((3,3),np.uint8)) == 0)
    return fringe.any() and crop[inner].mean() > .45 and crop[fringe].mean() > .28


def components(rgb, *, intact=False, hand_crop=False, detached=None):
    skin = tip_features(rgb)[:,:,0]
    rgb = cv2.GaussianBlur(rgb, (3, 3), .6)
    hue, sat, value = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).transpose(2, 0, 1)
    local_brightness = cv2.morphologyEx(value, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    bright = (sat < 62) & (value > 135)
    masks = [bright, (hue >= 35) & (hue < 92), (hue >= 92) & (hue < 137),
             (hue >= 15) & (hue < 35), (hue < 15) | (hue >= 163)]
    if hand_crop:
        # In native closeups red and orange often meet across a blurred seam.
        masks[-1] = (hue < 5) | (hue >= 163)
        masks.append((hue >= 5) & (hue < 15))
    found = []
    kernel = np.ones((1, 1) if intact else (3, 3), np.uint8)
    fill_ratio = .25 if intact else .33
    for color, mask in enumerate(masks):
        if color:
            mask = mask & (sat > (161 if color >= 3 else 92)) & (value > 43)
        mask = np.uint8(mask & (value >= .79 * local_brightness - 8))
        for contour in sticker_contours(mask, kernel):
            _, _, width, height = cv2.boundingRect(contour)
            area = cv2.contourArea(contour)
            if (area < 8 or area > .022 * mask.size or min(width, height) < 3
                    or max(width, height) > 7 * min(width, height) or area < fill_ratio * width * height):
                continue
            if color == 0 and skin_coloured_highlight(contour, skin):
                continue
            moments = cv2.moments(contour)
            center = np.array([moments["m10"], moments["m01"]]) / area
            # Red and orange overlap in shadow. Keep their common region intact,
            # then use its median hue to distinguish a reappearing warm sticker.
            item = dict(color=color, xy=center, area=area, ring=contour.reshape(-1, 2))
            if color == 4:
                x, y, w, h = cv2.boundingRect(contour)
                region = np.zeros((h, w), np.uint8)
                cv2.drawContours(region, [contour - np.int32([x, y])], -1, 1, cv2.FILLED)
                observed = region & mask[y:y+h, x:x+w]
                hues = hue[y:y+h, x:x+w][observed.astype(bool)].astype(int)
                item["warm_hue"] = float(np.median((hues + 30) % 180 - 30))
            found.append(item)
    if hand_crop:
        # The prepared crop spans three cube widths. Nearby fingers and shirt
        # lettering must not determine the typical size of a sticker fragment.
        height, width = hue.shape
        central = [p for p in found if abs(p["xy"][0]-width/2) < .26*width
                   and abs(p["xy"][1]-height/2) < .36*height]
        if len({p["color"] for p in central if p["color"]}) < 2:
            return []
        minimum = max(14., .07*np.percentile([p["area"] for p in central], 80))
        patches = [p for p in central if p["area"] > minimum]
        if not patches:
            return []
        # Reject isolated shirt lettering, lanyards and highlights across a hand.
        occupied = np.zeros(hue.shape, np.uint8)
        for p in patches:
            cv2.fillPoly(occupied, [p["ring"]], 1)
        radius = max(1, round(.016*width))
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*radius+1, 2*radius+1))
        _, labels = cv2.connectedComponents(cv2.dilate(occupied, kernel))
        groups = {}
        for p in patches:
            x, y = p["ring"][0]
            groups.setdefault(labels[y, x], []).append(p)
        grids = [g for g in groups.values() if len({p["color"] for p in g if p["color"]}) >= 2]
        main = max(grids, key=lambda g: sum(p["area"] for p in g), default=[])
        if detached is not None and main:
            cluster = {id(p) for p in main}
            detached.extend(p for p in patches if id(p) not in cluster)
        return main
    if len(found) < 5:
        return []
    # Select a contiguous sticker grid inside the crop. This also rejects isolated
    # logos, bright background patches and colored objects far from the cube.
    points = np.stack([p["xy"] for p in found])
    typical = np.median([np.sqrt(p["area"]) for p in found])
    near = np.linalg.norm(points[:,None]-points[None,:],axis=2) <= 2.8*typical
    remaining = set(range(len(found)))
    groups = []
    while remaining:
        member = remaining.pop()
        group, frontier = {member}, [member]
        while frontier:
            linked = remaining.intersection(np.flatnonzero(near[frontier.pop()]))
            remaining.difference_update(linked)
            group.update(linked)
            frontier.extend(linked)
        groups.append(sorted(group))
    largest = max(groups,key=len)
    return [found[j] for j in largest] if len(largest)>=5 else []


def associate(previous, current, a, b, *, after_occlusion=False):
    if not previous or not current:
        return
    # A uniform sticker centre can follow a nearby finger. Check the movement
    # around the corners as well, using only points that survive a reverse match.
    samples = []
    for item in previous:
        rect = cv2.minAreaRect(item["ring"].astype(np.float32))
        corners = cv2.boxPoints(rect)
        samples.append(np.vstack([item["xy"], .80*corners+.20*item["xy"]]))
    pts = np.float32(samples).reshape(-1, 1, 2)
    lk = dict(winSize=(15, 15), maxLevel=2)
    q, ok, _ = cv2.calcOpticalFlowPyrLK(a, b, pts, None, **lk)
    back, visible, _ = cv2.calcOpticalFlowPyrLK(b, a, q, None, **lk)
    valid = (ok & visible).ravel().astype(bool) & (np.linalg.norm(back-pts,axis=2).ravel()<1.5)
    shifts = (q-pts).reshape(-1,5,2)
    min_support = 3 if after_occlusion else 2
    min_area, max_area, max_distance = (.52, 1.9, .32) if after_occlusion else (.37, 2.7, .57)
    options = []
    shifts_by_id = {}
    for i, old in enumerate(previous):
        good = valid.reshape(-1,5)[i]
        if good.sum() < min_support:
            continue
        size = max(4.,np.sqrt(old["area"]))
        shift = np.median(shifts[i,good],axis=0)
        inliers = np.linalg.norm(shifts[i]-shift,axis=1) <= max(1.5,.22*size)
        if (good & inliers).sum() < min_support:
            continue
        estimated = old["xy"] + shift
        shifts_by_id[i] = shift
        for j, new in enumerate(current):
            if old["color"] != new["color"] or "id" in new:
                continue
            if after_occlusion and old["color"] == 4 and abs(old["warm_hue"]-new["warm_hue"]) > 7:
                continue
            ratio = new["area"]/old["area"]
            distance = np.linalg.norm(estimated-new["xy"])/size
            if min_area < ratio < max_area and distance < max_distance:
                options.append((distance+.16*abs(np.log(ratio)), i, j))
    used = set()
    for cost, i, j in sorted(options):
        if i in used or "id" in current[j]:
            continue
        if after_occlusion and any(
            (other_i == i or other_j == j) and (other_i, other_j) != (i, j) and other_cost <= cost + .13
            for other_cost, other_i, other_j in options
        ):
            continue
        target = current[j]
        target["id"] = previous[i]["id"]
        if not after_occlusion:
            flowed = previous[i].get("center", previous[i]["xy"]) + shifts_by_id[i]
            center = .65*flowed + .35*target["xy"]
            if (np.linalg.norm(center-target["xy"]) < .35*np.sqrt(target["area"])
                    and cv2.pointPolygonTest(target["ring"], tuple(center), False) > 0):
                target["center"] = center
        used.add(i)


def match_visible_patches(previous, current, gray, next_gray):
    """Recover unique adjacent-frame color matches with the observed border still present."""
    def close(a, b):
        return (a["color"] == b["color"] and .52 < b["area"]/a["area"] < 1.9
                and np.linalg.norm(a["xy"]-b["xy"]) < .82*np.sqrt(min(a["area"], b["area"])))
    linked = {p.get("id") for p in current}
    for old in previous:
        if old["id"] in linked or old["area"] < 49:
            continue
        options = [p for p in current if close(old, p)]
        if len(options) != 1 or "id" in options[0]:
            continue
        new = options[0]
        if (old.get("detached") and new.get("detached")) or sum(close(p, new) for p in previous) != 1:
            continue
        width = round(1.4*np.sqrt(old["area"])) | 1
        a = cv2.getRectSubPix(gray, (width, width), tuple(old["xy"]))
        b = cv2.getRectSubPix(next_gray, (width, width), tuple(new["xy"]))
        if min(a.std(), b.std()) < 8 or cv2.absdiff(a, b).mean() > 27:
            continue
        if cv2.matchTemplate(b, a, cv2.TM_CCOEFF_NORMED)[0, 0] >= .5:
            new["id"] = old["id"]


def read_sticker_rgb(directory, frame):
    with Image.open(directory/f"{frame:03}.png") as im:
        size = (240, max(1, round(im.height*240/im.width)))
        return np.asarray(im.convert("RGB").resize(size, Image.Resampling.BOX)), im.size


def track_clip(rows, directory, max_gap, duplicate_intervals=None, *, intact=False, hand_crop=False):
    # Independent per clip. Points and outlines are returned in the input PNG coordinate system.
    frames, sizes = [], []
    previous, gray, serial = [], None, 0
    missing, older_gray, previous_rgb = [], None, None
    for i, row in enumerate(rows):
        rgb, (w, h) = read_sticker_rgb(directory, row["frame"])
        detached = []
        curr = components(rgb, intact=intact, hand_crop=hand_crop, detached=detached)
        current_gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        contiguous = (i and (w,h) == sizes[-1] and row["frame"] == rows[i-1]["frame"]+1
                      and 0 < row["ptsMs"]-rows[i-1]["ptsMs"] <= max_gap)
        if i and duplicate_intervals is not None:
            repeat = False
            if contiguous:
                difference = cv2.absdiff(previous_rgb, rgb)
                repeat = difference.mean() < .65 and np.mean(difference.max(axis=2) > 6) < .025
            duplicate_intervals.append(repeat)
        if contiguous:
            associate(previous, curr, gray, current_gray)
            if hand_crop:
                # An occluder can split a visible sticker away from the main
                # grid. Extend an anchored patch by one verified exposure only.
                for p in detached:
                    p["detached"] = True
                match_visible_patches(previous, curr+detached, gray, current_gray)
                curr.extend(p for p in detached if "id" in p)
            associate(missing, curr, older_gray, current_gray, after_occlusion=True)
        linked = {p["id"] for p in curr if "id" in p}
        missing = [p for p in previous if p["id"] not in linked] if contiguous else []
        older_gray = gray
        for p in curr:
            if "id" not in p:
                p["id"] = str(serial)
                serial += 1
        scale = np.array([w/rgb.shape[1],h/rgb.shape[0]])
        frames.append({p["id"]: dict(xy=p.get("center",p["xy"])*scale, ring=p["ring"]*scale,
                                     size=np.sqrt(p["area"]*scale.prod())) for p in curr})
        sizes.append((w,h))
        previous, gray, previous_rgb = curr, current_gray, rgb
    return frames


def stationary_tracks(frames, pitch):
    """Track identities stationary over a substantial portion of this short RGB clip."""
    observations = {}
    for frame in frames:
        for key, sticker in frame.items():
            observations.setdefault(key, []).append(sticker["xy"])
    return {key for key, points in observations.items()
            if len(points) >= max(6, len(frames)/2)
            and np.linalg.norm(np.ptp(points, axis=0)) <= .14*pitch}


def measure(rows, directory, max_gap, duplicate_intervals=None, *, hand_crop=False, keep_tracks=False):
    frames = track_clip(rows, directory, max_gap, duplicate_intervals, hand_crop=hand_crop)
    widths = [p["size"] for frame in frames for p in frame.values()]
    pitch = max(1., 1.35*np.median(widths)) if widths else 1.
    spans = []
    for frame in frames:
        if len(frame) < 5:
            continue
        # Each sticker contributes four bounds; a long noisy contour must not
        # inflate the cube scale or outweigh smaller edge-on stickers.
        low = np.stack([p["ring"].min(0) for p in frame.values()])
        high = np.stack([p["ring"].max(0) for p in frame.values()])
        extent = np.percentile(high,94,axis=0)-np.percentile(low,6,axis=0)
        spans.append(extent.max()/3)
    # Landmark and surface models normalize by projected cube span / 3.
    # Keep component scale for matching, which depends on local sticker appearance.
    projected_pitch = float(np.median(spans)) if spans else pitch
    moving, still, resting = {}, {}, {}
    intervals = []
    fixed = stationary_tracks(frames, pitch)
    for a, b in zip(frames, frames[1:]):
        ids = sorted(a.keys() & b.keys())
        if len(ids) < 4:
            intervals.append({})
            continue
        src = np.stack([a[k]["xy"] for k in ids])
        dst = np.stack([b[k]["xy"] for k in ids])
        delta = dst-src
        lower = src[:,1] >= np.percentile(src[:,1], 50)
        # From high camera elevations the rotating face can occupy most of the
        # lower image. Prefer a spatially distributed reference that stayed still
        # across the clip, with at least two supports in the lower half.
        anchors = np.array([key in fixed for key in ids])
        fixed_reference = (np.count_nonzero(lower & anchors) >= 2 and anchors.sum() >= 3
                           and cv2.contourArea(cv2.convexHull(src[anchors].astype(np.float32))) >= .5*pitch**2)
        base = delta[anchors if fixed_reference else lower]
        distances = np.linalg.norm(base[:, None]-base[None, :],axis=2)
        cluster = distances <= .09*pitch
        anchor = cluster.sum(1).argmax()
        votes = cluster[anchor].sum()
        shift = np.median(base[cluster[anchor]],axis=0)
        residual = np.linalg.norm(delta-shift,axis=1)
        # An upright cube can roll or change apparent size. Require a third
        # independently tracked support sticker to verify the similarity transform.
        if not fixed_reference and len(base)>=3 and votes<len(base):
            matrix,inliers = cv2.estimateAffinePartial2D(src[lower],dst[lower],method=cv2.RANSAC,
                                ransacReprojThreshold=.09*pitch,maxIters=100)
            if matrix is not None:
                count = int(inliers.sum())
                if count>=max(3,votes+1) and .72 < np.linalg.norm(matrix[0,:2]) < 1.35:
                    residual = np.linalg.norm(dst-src@matrix[:,:2].T-matrix[:,2],axis=1)
                    votes = count
        if votes < max(2,.4*len(base)):
            intervals.append({})
            continue
        speeds = residual/pitch
        pairs = dict(zip(ids,map(float,speeds)))
        intervals.append(pairs)
        active = np.count_nonzero(speeds>=.095) >= 2
        for k, speed, bottom in zip(ids,speeds,lower):
            resting[k] = resting.get(k,0)+int(speed <= .075 and bottom and active)
            moving[k] = moving.get(k,0)+int(speed >= .095)
            still[k] = still.get(k,0)+int(speed <= .075 and bottom)
    upper = {k for k,v in moving.items() if v >= 2 and v>=.5*resting[k]}
    for pair in intervals:
        fast = {k for k,v in pair.items() if v>=.16}
        if len(fast)>=2:
            upper.update(k for k in fast if moving[k] > .45*resting[k])
    body = {k for k,v in still.items() if v>=2 and k not in upper}
    geometry = []
    for f in frames:
        geometry.append(dict(pitch=projected_pitch, upper={k:p["xy"].tolist() for k,p in f.items() if k in upper},
                             body={k:p["xy"].tolist() for k,p in f.items() if k in body},
                             upperContours={k:[p["ring"].tolist()] for k,p in f.items() if k in upper}))
        if keep_tracks:
            geometry[-1]["observedStickerCenters"] = {k: p["xy"].tolist() for k, p in f.items()}
    speeds = []
    for pairs in intervals:
        values = [v for k,v in pairs.items() if k in upper]
        speeds.append(float(np.median(values)) if len(values)>=2 and len(body & pairs.keys())>=2 else None)
    return geometry, speeds


def starts_moving(earlier, first, following):
    return (None not in (earlier, first, following) and earlier <= .045
            and first >= .026 and following >= .085 and first+following >= .15)


def find_onset(rows, speeds, first_frame, max_gap):
    # A clip starting in motion gives a lower bound only. Duplicate still frames are allowed.
    for i in range(1,len(speeds)-1):
        if rows[i+1]["frame"] < first_frame:
            continue
        earlier, first, following = speeds[i-1:i+2]
        if following is None and i+2 < len(speeds):
            last = rows[i+3]
            # At most one interval without a speed estimate. Never bridge a cut or a time gap.
            if (last["frame"] == rows[i]["frame"]+3
                    and 0 < last["ptsMs"]-rows[i+2]["ptsMs"] <= max_gap
                    and 0 < rows[i+2]["ptsMs"]-rows[i+1]["ptsMs"] <= max_gap):
                following = speeds[i+2]
        if starts_moving(earlier, first, following):
            return [rows[i]["frame"],rows[i+1]["frame"]]
    return None


def camera_onset(rows, speeds, first_frame, max_gap, repeats):
    # Some videos encode every camera image twice. A repeated presentation
    # cannot establish rest between two moving exposures. Preserve source PTS.
    duplicated = np.flatnonzero(repeats)
    if len(duplicated) < 2 or not np.all(np.diff(duplicated) == 2) or len(duplicated) < .4*len(speeds):
        return find_onset(rows, speeds, first_frame, max_gap)
    distinct = [i for i, repeat in enumerate(repeats) if not repeat]
    for j in range(1, len(distinct) - 1):
        last = j + 1
        if speeds[distinct[last]] is None and last + 1 < len(distinct):
            last += 1
        neighbors = distinct[j-1:last+1]
        pre, start, end = neighbors[0], neighbors[1], neighbors[-1]
        if any(rows[k+1]["frame"] != rows[k]["frame"]+1 or
               not 0 < rows[k+1]["ptsMs"]-rows[k]["ptsMs"] <= max_gap for k in range(pre,end+1)):
            continue
        if any(rows[b+1]["ptsMs"]-rows[a+1]["ptsMs"] > max_gap
               for a,b in zip(neighbors, neighbors[1:])):
            continue
        if rows[start+1]["frame"] >= first_frame and starts_moving(speeds[pre],speeds[start],speeds[end]):
            return [rows[start]["frame"],rows[start+1]["frame"]]
    return None


def corner_onset(rows, directory, first_frame, max_gap, repeats):
    from layer_flow import layer_speed
    speeds, starts = [], [0]
    previous, previous_size = read_sticker_rgb(directory, rows[0]["frame"])
    for i, row in enumerate(rows[1:], 1):
        rgb, size = read_sticker_rgb(directory, row["frame"])
        contiguous = (size == previous_size and row["frame"] == rows[i-1]["frame"]+1
                      and 0 < row["ptsMs"]-rows[i-1]["ptsMs"] <= max_gap)
        if not contiguous:
            starts.append(i)
        speeds.append(layer_speed(previous, rgb) if contiguous else None)
        previous, previous_size = rgb, size
    # A missing measurement may be bridged inside a shot, never across a cut.
    for start, end in zip(starts, [*starts[1:], len(rows)]):
        onset = camera_onset(rows[start:end], speeds[start:end-1], first_frame, max_gap, repeats[start:end-1])
        if onset is not None:
            return onset, speeds
    return None, speeds


def estimate_window(window, directory, replace_geometry=False):
    rows = [*window["preFrames"], *window["frames"]]
    repeats = []
    crop = window.get("handCrop")
    closeup = (replace_geometry and crop is not None
               and list(crop["xywh"][2:]) != list(crop["sourceSize"]))
    geom, speeds = measure(rows, directory, window["maxGapMs"], repeats, keep_tracks=closeup)
    track_source = "sticker-grid"
    if closeup and all(v is None for v in speeds):
        # The broad grid provides no measurable interval. Only a deliberately
        # prepared hand crop has the spatial prior for local color matching.
        local, local_speeds = measure(rows, directory, window["maxGapMs"], hand_crop=True, keep_tracks=True)
        if any(v is not None for v in local_speeds):
            geom, speeds = local, local_speeds
            track_source = "hand-crop-color-patches"
        else:
            # Preserve observable patch identity even when there is no body
            # reference to distinguish a turning layer from the moving cube.
            for g, patches in zip(geom, local, strict=True):
                g["localStickerCenters"] = patches["observedStickerCenters"]
    onset = camera_onset(rows, speeds, window["frames"][0]["frame"], window["maxGapMs"], repeats)
    if replace_geometry:
        for row,g in zip(rows,geom,strict=True):
            row.update(g)
    window["turnOnset"] = dict(source="rgb-sticker-motion", frames=onset, speeds=speeds)
    if closeup:
        window["turnOnset"]["trackSource"] = track_source
    if (onset is None or closeup) and replace_geometry and window.get("boundary") == "coarse":
        corner_frames, corner_speeds = corner_onset(rows, directory, window["frames"][0]["frame"],
                                                    window["maxGapMs"], repeats)
        window["turnOnset"]["cornerSpeeds"] = corner_speeds
        if onset is None and corner_frames is not None:
            onset = corner_frames
            window["turnOnset"].update(source="rgb-layer-corner-motion", frames=onset)
        elif onset is not None and corner_speeds and all(v is not None and v <= .045 for v in corner_speeds):
            # Resampling a shaking image can move thresholded sticker centroids.
            # Veto only with a supported quiet relative motion across the entire clip.
            window["turnOnset"].update(rigidCropCandidate=onset, frames=None)
            onset = None
    # In a continuous double turn the second stroke can start while the layer is
    # already moving. A supplied split can time the handoff, but RGB cannot date it.
    n = len(window["preFrames"])
    if (onset is None and not replace_geometry and window.get("boundary") in ("manual", "synthetic")
            and window["stroke"] == 2 and n >= 2 and len(speeds) > n
            and speeds[n-1] is not None and speeds[n-1] >= .08
            and any(v is not None and v >= .08 for v in (speeds[n-2], speeds[n]))):
        onset = [rows[n-1]["frame"],rows[n]["frame"]]
        window["turnOnset"].update(source="provided-handoff-with-rgb-motion", frames=onset)
    return onset


def supplied_onset(window):
    rows = [*window["preFrames"], *window["frames"]]
    speeds = []
    for a,b in zip(rows,rows[1:]):
        upper = a["upper"].keys() & b["upper"].keys()
        body = a["body"].keys() & b["body"].keys()
        if (len(body)<2 or len(upper)<2 or b["frame"] != a["frame"]+1
                or not 0 < b["ptsMs"]-a["ptsMs"] <= window["maxGapMs"]):
            speeds.append(None)
            continue
        shift = np.median([np.subtract(b["body"][k],a["body"][k]) for k in body],axis=0)
        pitch = (a["pitch"]+b["pitch"])/2
        speeds.append(float(np.median([np.linalg.norm(np.subtract(b["upper"][k],a["upper"][k])-shift)
                                       for k in upper])/pitch))
    onset = find_onset(rows,speeds,window["frames"][0]["frame"],window["maxGapMs"])
    window["turnOnset"] = dict(source="supplied-sticker-motion",frames=onset,speeds=speeds)


def reference_intervals(windows, annotations):
    """Validate reviewed frame intervals before the paired RGB diagnostic."""
    selected = {w["id"]: w for w in windows}
    if len(selected) != len(windows) or not isinstance(annotations, list):
        raise ValueError("Expected distinct windows and a list of reviewed intervals")
    references = {}
    for row in annotations:
        if not isinstance(row, dict) or row.keys() != {"id", "frames"}:
            raise ValueError("Reviewed timing accepts only id and frames")
        key, pair = row["id"], row["frames"]
        if not isinstance(key, str) or key not in selected or key in references:
            raise ValueError(f"Unknown or repeated reviewed window: {key}")
        w = selected[key]
        if (w.get("boundary") != "coarse" or not isinstance(pair, list) or len(pair) != 2
                or any(type(v) is not int for v in pair) or pair[0] >= pair[1]):
            raise ValueError(f"Invalid reviewed interval for {key}")
        rows = [r for r in [*w["preFrames"], *w["frames"]] if pair[0] <= r["frame"] <= pair[1]]
        if (len(rows) != pair[1]-pair[0]+1 or rows[0]["frame"] != pair[0]
                or pair[1] < w["frames"][0]["frame"]
                or any(b["frame"] != a["frame"]+1 or not 0 < b["ptsMs"]-a["ptsMs"] <= w["maxGapMs"]
                       for a, b in zip(rows, rows[1:]))):
            raise ValueError(f"Reviewed interval crosses missing frames or a time gap in {key}")
        references[key] = pair
    if references.keys() != selected.keys():
        raise ValueError("Missing reviewed interval for a selected window")
    return references


def split_at_onset(window):
    onset = window["turnOnset"]["frames"]
    if onset is not None:
        rows = [*window["preFrames"],*window["frames"]]
        window["preFrames"] = [row for row in rows if row["frame"] < onset[0]]
        window["frames"] = [row for row in rows if row["frame"] >= onset[0]]


def overlaps_onset(decision, onset):
    if not decision["candidate"] or onset is None:
        return False
    start,end = decision["alternatives"][0]["frames"]
    return start <= onset[1]+1 and end >= onset[0]
