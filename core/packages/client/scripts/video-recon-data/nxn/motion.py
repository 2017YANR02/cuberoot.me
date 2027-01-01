"""Calculate forward and backward flow of the moving crop, locally.
The packed field is in input-pixel units with 1/8 pixel precision.
"""
import argparse
from pathlib import Path
import numpy as np
import time


def grayscale(frame):
    import cv2 as cv
    return cv.cvtColor(cv.resize(frame, (160, 160), interpolation=cv.INTER_AREA), cv.COLOR_BGR2GRAY)


def _opencv_js(cv):
    # Pyodide's older remap rounds coordinates to 1/32 pixel, including
    # inside DIS. Use the same OpenCV release for both operations.
    from contextlib import contextmanager
    from pyodide.ffi import to_js

    @contextmanager
    def matrix(source=None):
        mat = cv.Mat.new()
        try:
            if source is not None:
                kind = cv.CV_8UC1 if source.dtype == np.uint8 else cv.CV_32FC2
                mat.create(*source.shape[:2], kind)
                mat.data.set(to_js(source.ravel().view(np.uint8)))
            yield mat
        finally:
            mat.delete()

    dis = cv.DISOpticalFlow.new(cv.DISOpticalFlow_PRESET_MEDIUM)

    def calc(a, b):
        # An existing output is an initial estimate. Always start empty.
        with matrix(a) as first, matrix(b) as second, matrix() as out:
            dis.calc(first, second, out)
            return np.frombuffer(out.data.to_py(), np.float32).reshape(*a.shape, 2)

    def remap(src, dest):
        with matrix(src) as image, matrix(dest) as coords, matrix() as empty, matrix() as out:
            cv.remap(image, out, coords, empty, cv.INTER_LINEAR)
            return np.frombuffer(out.data.to_py(), src.dtype).reshape(*dest.shape[:2], *src.shape[2:])

    return dis, calc, remap


def flow_estimator(module=None):
    if module is None:
        import cv2 as cv
        dis = cv.DISOpticalFlow_create(cv.DISOPTICAL_FLOW_PRESET_MEDIUM)

        def calc(a, b):
            return dis.calc(a, b, None)

        def remap(src, dest):
            return cv.remap(src, dest, None, cv.INTER_LINEAR)
    else:
        dis, calc, remap = _opencv_js(module)
    dis.setFinestScale(0)
    dis.setPatchSize(8)
    dis.setPatchStride(4)
    dis.setVariationalRefinementIterations(1)
    dis.setGradientDescentIterations(10)
    y,x=np.mgrid[1:160:4,1:160:4].astype(np.float32)
    src=np.dstack([x,y])
    def measure(prev, curr):
        f=calc(prev,curr)
        b=calc(curr,prev)
        chunk=[]
        for field,inv,p,q in [(f,b,prev,curr),(b,f,curr,prev)]:
            flow=field[1::4,1::4]
            dest=flow+src
            back=remap(inv,dest)
            err=np.square(back+flow).sum(axis=2)
            photo=remap(q,dest)
            delta=np.abs(p[1::4,1::4].astype(float)-photo)
            w=1/((1+err*.28)*(1+(delta/36)**2))
            chunk.append(np.dstack([np.clip(np.rint(flow*16),-32767,32767),np.rint(w*255)]))
        return np.asarray(chunk,dtype='<i2')

    return grayscale, measure


class Motion:
    def __init__(self, module):
        _, self.measure = flow_estimator(module)

    def batch(self, gray):
        frames = np.frombuffer(gray.to_py(), np.uint8).reshape(-1, 160, 160)
        return np.stack([self.measure(a, b) for a, b in zip(frames, frames[1:])])


def extract(root,start,end,path):
    import cv2 as cv
    cv.setNumThreads(1)
    cv.ocl.setUseOpenCL(False)
    recording=root/'pixels.bgr'
    stride=320*320*3
    total=recording.stat().st_size//stride
    movie=recording.open('rb')
    movie.seek(stride*start)
    def take():
        return np.frombuffer(movie.read(stride),np.uint8).reshape(320,320,3)
    view, measure = flow_estimator()
    t=time.monotonic()
    end=min(end,total-1)
    if start<0 or start>=end:raise ValueError("Invalid frame interval")
    prev=view(take())
    tmp=path.with_suffix('.part')
    with tmp.open('wb') as stream:
        np.array([start,end,40,4],dtype='<i4').tofile(stream)
        for i in range(start+1,end+1):
            curr=view(take())
            measure(prev,curr).tofile(stream)
            prev=curr
            if (i-start)%1000==0:print(i,round(time.monotonic()-t,3),flush=True)
    movie.close()
    tmp.replace(path)
    print(path.name,start,end,"elapsed",round(time.monotonic()-t,3),flush=True)
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('cache',type=Path)
    p.add_argument('--first',type=int,default=0)
    p.add_argument('--last',type=int,default=10**8)
    opts=p.parse_args()
    extract(opts.cache,opts.first,opts.last,opts.cache/'motion.bin')

