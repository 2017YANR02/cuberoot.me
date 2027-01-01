"""Estimate sticker colour likelihoods from the moving crop, without solving hints."""
import cv2 as cv
import numpy as np


def measure_crops(crop, cache, measure):
    f=crop['frames'];s=crop['side']
    assert s==320 and (cache/'pixels.bgr').stat().st_size==f*s*s*3
    with (cache/'pixels.bgr').open('rb')as src:
        def read(k):
            src.seek(int(k)*s*s*3)
            return np.frombuffer(src.read(s*s*3),np.uint8).reshape(s,s,3)
        return measure(f, s, read)


def color(crop, cache):
    return measure_crops(crop, cache, calibrate)


def background(crop, cache, boxes):
    if len(boxes) != crop["frames"]:
        raise ValueError("Missing camera bounds")
    try:
        return measure_crops(crop, cache, lambda _, __, read: background_field(boxes, read))
    except cv.error as err:
        raise ValueError("Cannot estimate camera background") from err


def calibrate(f,s,read):
    sample=np.linspace(0,f-1,min(120,f)).astype(int)
    hsv=[]
    for k in sample:
        p=read(int(k))[s//4:3*s//4:5,s//4:3*s//4:5]
        hsv.append(cv.cvtColor(p,cv.COLOR_BGR2HSV).reshape(-1,3))
    h,a,v=np.vstack(hsv).astype(float).T
    solid=(a>=165)&(v>=100)
    x=h[solid]
    x=np.where(x>140,x-180,x)
    centers=np.array([0.,15.,30.,60.,110.])
    prior=centers.copy()
    for _ in range(7):
        col=np.argmin(abs(x[:,None]-centers),axis=1)
        for j in range(5):
            chosen=x[(col==j)&(abs(x-prior[j])<10+8*(j>=3))]
            if len(chosen)>20:centers[j]=.20*prior[j]+.80*np.median(chosen)
    words=np.arange(32**3)
    rgb=np.stack([(words>>i)&31 for i in (0,5,10)],axis=1).astype(np.uint8)*8+4
    h,s,v=cv.cvtColor(rgb.reshape(1,-1,3),cv.COLOR_RGB2HSV).reshape(-1,3).astype(float).T
    dist=abs(h[:,None]-centers)
    dist=np.minimum(dist,180-dist)
    rank=np.argsort(dist,axis=1)
    index=rank[:,0]
    code=np.array([1,4,3,2,5])[index]
    d=dist[words,index]
    margin=dist[words,rank[:,1]]-d
    def ramp(q,lo,high):return np.clip((q-lo)/(high-lo),0,1)
    hue=ramp(margin,0,5)*(1-ramp(d,np.array([6,7,6,12,13])[index],np.array([14,11,13,25,27])[index]))
    sat=ramp(s,np.array([105,116,62,56,68])[index],np.array([171,181,107,108,120])[index])
    value=ramp(v,50,125)
    raw=hue*sat*value
    # Saturation-aware neutral reference. Desaturated warm reflections can
    # retain a yellow tint even when substantially clipped to white.
    neutral=ramp(v,150,240)*(1-ramp(s,26,64))
    neutral*=np.where((v<235)&(rgb[:,0].astype(int)>rgb[:,2].astype(int)+10),.35,1.)
    neutral*=.78
    code=np.where(neutral>raw,0,code)
    weight=np.rint(255*np.maximum(neutral,raw)).astype(int)
    codes=np.where(weight>=16,(weight<<8)|code,15).astype(np.uint16)
    return codes,dict(sampleCount=len(sample),peaks=centers.tolist(),order=['R','O','Y','G','B'])


def background_field(boxes, read):
    """Estimate stationary colours in camera coordinates, independent of the scramble."""
    boxes = np.asarray(boxes, dtype=np.int32)
    n = len(boxes)
    if boxes.shape != (n, 3) or n < 2 or np.any(boxes < 0) or np.any(boxes[:, 2] < 1):
        raise ValueError("Invalid camera bounds")
    low = boxes[:, :2].min(0)
    span = (boxes[:, :2] + boxes[:, 2, None]).max(0) - low
    scale = min(160 / np.median(boxes[:, 2]), 480 / max(span))
    w, h = np.ceil(span * scale).astype(int) + 3
    anchors = np.column_stack((boxes[:, :2] - low, boxes[:, 2])) * scale
    samples = np.unique(np.rint(np.linspace(0, n - 1, 81)).astype(int))
    # Store just the sampled crops. Reproject one strip at a time to avoid
    # materialising 81 full background planes in the web interpreter.
    crops = []
    for i in samples:
        x, y, k = np.rint(anchors[i]).astype(int)
        k = max(k, 1)
        crops.append((x, y, cv.resize(read(int(i)), (k, k), interpolation=cv.INTER_AREA)))
    field = np.empty((h, w, 4), np.uint8)
    for top in range(0, h, 12):
        strip = field[top:top+12]
        # 400 sorts after every channel and cannot be a matching pixel.
        rgb = np.full((len(crops), len(strip), w, 3), 400, np.int16)
        for j, (x, y, image) in enumerate(crops):
            a, b = max(top, y), min(top + len(strip), y + len(image))
            if a < b:
                rgb[j, a-top:b-top, x:x+len(image)] = image[a-y:b-y]
        seen = rgb[..., 0] < 400
        count = seen.sum(0)
        ref = np.take_along_axis(np.sort(rgb, axis=0), count[None, :, :, None] // 2, axis=0)[0]
        stable = (np.abs(rgb - ref).max(3) <= 18) & seen
        ratio = stable.sum(0) / np.maximum(1, count)
        strip[..., :3] = ref.clip(0, 255)
        strip[..., 3] = 255 * np.clip((ratio-.52)/.34, 0, 1) * np.clip((count-6)/9, 0, 1)
    header = np.array([18011, n, w, h], dtype='<i4')
    return np.concatenate((header.view(np.uint8), anchors.astype('<f4').view(np.uint8).ravel(), field.ravel()))
