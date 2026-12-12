"""Local sticker motion measured at the upper layer and at the visible cube body."""
import cv2
import numpy as np

from layer_flow import sticker_region


def sticker_tracks(rgb, next_rgb):
    seed = sticker_region(rgb)
    if seed is None:
        return None
    mask, pitch = seed
    y, x = np.nonzero(mask)
    hue, sat, val = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).transpose(2, 0, 1)
    chroma = (val > 38) & (((hue > 34) & (hue < 145) & (sat > 85)) | (sat > 155))
    yy, xx = np.ogrid[:mask.shape[0], :mask.shape[1]]
    around = (np.abs(yy - np.median(y)) < 3.3*pitch) & (np.abs(xx - np.median(x)) < 3.3*pitch)
    colored = np.uint8(around & chroma)
    count, components, stats, _ = cv2.connectedComponentsWithStats(
        cv2.dilate(colored, np.ones((5,5), np.uint8)))
    if count <= 1:
        return None
    seeds = components[(mask != 0) & (colored != 0)]
    if not len(seeds):
        return None
    group = np.bincount(seeds, minlength=count)[1:].argmax()+1
    x, y, w, h, area = stats[group]
    if area < 40 or min(w,h) < pitch:
        return None
    joint_mask = np.zeros_like(mask)
    joint_mask[y:y+h,x:x+w] = 1
    neutral = (sat < 60) & (val > 110)
    region = np.uint8(((components==group) & (colored!=0)) | ((joint_mask!=0) & neutral))
    gray = cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY)
    following = cv2.cvtColor(next_rgb,cv2.COLOR_RGB2GRAY)
    corners = cv2.goodFeaturesToTrack(gray, 160, .006, max(2,round(pitch*.16)),
                                      mask=cv2.dilate(region,np.ones((3,3),np.uint8)))
    if corners is None or len(corners)<12:
        return None
    lk = dict(winSize=(9,9),maxLevel=2)
    forward,valid,_ = cv2.calcOpticalFlowPyrLK(gray,following,corners,None,**lk)
    back,seen,_ = cv2.calcOpticalFlowPyrLK(following,gray,forward,None,**lk)
    keep = ((valid & seen).ravel()!=0) & (np.linalg.norm(back-corners,axis=2).ravel()<.65)
    src,dst = corners[keep,0], forward[keep,0]
    if len(src)<12:
        return None
    return src, dst, pitch


def surface_fit(src,dst,pitch):
    if len(src)<4:
        return None
    matrix,inliers=cv2.estimateAffinePartial2D(src,dst,method=cv2.RANSAC,
                                               ransacReprojThreshold=max(.55,pitch*.045))
    if matrix is None:
        return None
    supported=src[inliers.ravel()!=0]
    if len(supported)<max(4,len(src)*.6) or cv2.contourArea(cv2.convexHull(supported))<.30*pitch**2:
        return None
    return matrix


def sticker_body_motion(rgb, next_rgb):
    tracks = sticker_tracks(rgb,next_rgb)
    if tracks is None:
        return None
    src,dst,pitch = tracks
    top,bottom=np.percentile(src[:,1],[55,68])
    upper=src[:,1]<=top
    lower=src[:,1]>=bottom
    body=surface_fit(src[lower],dst[lower],pitch)
    layer=surface_fit(src[upper],dst[upper],pitch)
    if body is None or layer is None:
        return None
    before=src[upper]
    residual=dst[upper]-(before@body[:,:2].T+body[:,2])
    fitted_error=np.linalg.norm(dst[upper]-(before@layer[:,:2].T+layer[:,2]),axis=1)
    good=fitted_error<max(.55,.045*pitch)
    # Relative displacements must extend over neighboring sticker patches.
    if np.ptp(before[good],axis=0).max()<pitch:
        return None
    def degrees(m):
        return float(np.degrees(np.arctan2(m[1,0],m[0,0])))
    return (degrees(layer), degrees(body), float(np.median(np.linalg.norm(residual[good],axis=1))/pitch),
            float(np.median(np.linalg.norm(dst-src,axis=1))/pitch))


def follows_body(trace, start):
    """Veto a candidate only when both surfaces remain observable through the stroke."""
    window = trace[max(0,start-1):start+9]
    if len(window)<7 or any(row is None for row in window):
        return False
    upper, body, residual, _ = np.asarray(window).T
    return bool(np.max(residual)<.045 and np.max(np.abs(upper-body))<1.
                and np.max(np.abs(upper))<3. and np.sum(np.abs(upper-body))<3.5)


def differential_start(trace):
    """Locate a small departure from recent jitter, confirmed by neighboring exposures."""
    for i in range(4,len(trace)-2):
        pre = trace[max(0,i-6):i]
        if any(row is None for row in pre):
            continue
        history = np.asarray(pre)
        noise = np.median(history[:,2])
        if noise>.018 or np.max(np.abs(history[:,0]-history[:,1]))>.75:
            continue
        run = trace[i:i+3]
        if any(row is None for row in run):
            continue
        upper,body,residual,_ = np.asarray(run).T
        difference = upper-body
        if residual[0]<max(.018,2*noise) or min(residual)<.018:
            continue
        if abs(difference[0])<.2 or min(np.sign(difference[0])*difference)<=0:
            continue
        if abs(difference.sum())>=1.8 and max(residual)>=.04 and max(abs(difference))>=.9:
            return i
    return None


def shared_orbit(trace, start):
    """Check whether upper and body rotation reverse together across a camera orbit."""
    if len(trace)<8 or trace[start] is None:
        return False
    fits = [row for row in trace if row is not None]
    if len(fits)<.9*len(trace):
        return False
    upper, body, travel, _ = np.asarray(fits).T
    # The two visible surfaces can rotate by different apparent angles under
    # perspective. A change of direction constrains the common-motion fit.
    if body.min()>-.25 or body.max()<.25 or travel.max()>.09:
        return False
    slope = float(body@upper/(body@body))
    return (.5<slope<2 and np.max(np.abs(upper-slope*body))<.85
            and np.linalg.norm(upper-slope*body)<.40*np.linalg.norm(upper))


def accelerating_layer(trace):
    """Identify a quiet-to-moving transition sustained over four fitted intervals."""
    for i in range(4,len(trace)-3):
        run = trace[i:i+4]
        prior = trace[i-4:i]
        if any(row is None for row in prior+run):
            continue
        upper, body, residual, _ = np.asarray(run).T
        delta = upper-body
        sign = np.sign(delta[-1])
        if (min(sign*delta)<.18 or min(residual)<.012 or residual[0]<.018
                or abs(delta[0])<.32 or sign*delta[-1]<1. or residual[-1]<.032
                or abs(upper[-1])<2*abs(body[-1]) or np.sum(sign*delta)<2):
            continue
        history = np.asarray(prior)
        if (max(abs(history[:,0]-history[:,1]))<.8 and np.median(history[:,2])<.03
                and sign*(history[-1,0]-history[-1,1])<.5*sign*delta[0]):
            return i
    return None
