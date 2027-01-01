"""Additional reading of failed four-layer footage in a guarded local job.

One input is the recording and the verified scramble. Reuse of tracking is
limited to the current invocation. Never inspect the rejected action list.
"""
import bisect
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import time

import cv2 as cv
import numpy as np

NX = Path(__file__).resolve().parents[1]
CLIENT = NX.parents[2]
sys.path.insert(0, str(NX))
import track
from pickup import cadence, read_hold, track_hold

cv.setNumThreads(1)
cv.ocl.setUseOpenCL(False)


def recover(movie, job, log, request, *, tracking=None, fast_reader=None):
    if (set(request) - {'start','end','order','seconds','scramble','exclusions'} or
            request['order'] != 4 or not request['scramble'].strip() or
            not 0 <= request['start'] < request['end']):
        raise ValueError('Expected a four-layer scramble and video interval')
    started = time.monotonic()
    job.mkdir(mode=0o700)
    cache = job/'cache'
    report = dict(status='running', stages={}, trials=[], reuseTracking=tracking is not None)
    def elapsed():
        return round(time.monotonic()-started,4)
    def mark(stage):
        report['stages'][stage] = elapsed()
        track.save(log/'recognition.json', report)
        print(stage, elapsed(), flush=True)
    def complete(status, reason):
        report.update(status=status, reason=reason, total=elapsed())
        track.save(log/'recognition.json', report)
        return status == 'matched'
    mark('source')
    data,times = track.source_info(movie, request.get('exclusions'))
    start = bisect.bisect_left(times, request['start'])
    end = bisect.bisect_left(times, request['end']+.0000005)
    if not 2 <= end-start <= 24000:
        raise ValueError('Invalid number of frames')
    report.update(first=start,last=end-1,frames=end-start,fps=data['fps'])
    mark('track')
    if tracking is None:
        original = track.locate(movie,data,times,start,end,job,3)
    else:
        original = read_hold.read(tracking/'boxes.json')
    if (original['source']!=data or original['first']!=start or original['lastExclusive']!=end
            or not np.array_equal(original['time'],times[start:end])):
        raise ValueError('Wrong source or frame interval')
    inputs = {k:request[k] for k in ('order','scramble')}
    track.save(job/'input.json', inputs)
    node = ['node','--import','tsx']
    def measure(folder,frames):
        subprocess.run([*node,NX/'measure.mts',folder,frames,job/'input.json'],cwd=CLIENT,check=True)
    mark('opening')
    if tracking is None:
        track.crop(movie,data,original,job,cache)
        measure(job,cache)
        initial = job/'shape.txt'
    else:
        if read_hold.read(tracking/'input.json') != inputs:
            raise ValueError('Wrong scramble')
        initial = tracking/'shape.txt'
    initial_bytes = initial.read_bytes()
    faces = np.array(initial_bytes.splitlines()[1].split(),int).reshape(6,4,4)
    record = track_hold.from_video(movie,original,faces,job)
    if not record:
        return complete('skipped','no-stationary-grid')
    report['opening']=record['hold']
    track.save(job/'boxes.json',record)
    mark('crop')
    track.crop(movie,data,record,job,cache)
    mark('grid')
    measure(job,cache)
    if initial_bytes != (job/'shape.txt').read_bytes():
        raise ValueError('Inconsistent scramble geometry')
    mark('cadence')
    compact = job/'observations'
    series = read_hold.compress(job,cache,compact,record)
    for f in ('boxes.json','input.json','window.json','crop.json','shape.txt','cadence.json'):
        if (job/f).is_file():
            shutil.copyfile(job/f,log/f)
    if series is None:
        return complete('skipped','no-repeated-exposures')
    report.update(distinct=len(series['kept']), effectiveFps=series['effectiveFps'])
    if fast_reader is not None:
        report['reader']=hashlib.sha256(fast_reader.read_bytes()).hexdigest()
    plan = cadence.plan(job, compact, record, series)
    label = plan['name']
    mark(label)
    trial = job/label
    before = elapsed()
    solved = read_hold.directions(job, cache, record, compact, series, plan, fast_reader)
    check = read_hold.read(trial/'joined.json')
    entry = dict(name=label, join=check['join'], mean=check['mean'], flow=plan['flow'],
                 gate=plan['gate'], width=plan['width'], seconds=round(elapsed()-before, 4))
    report['trials'].append(entry)
    shutil.copytree(trial,log/label)
    if not solved:
        return complete('failed','no-consistent-path')
    seconds = request.get('seconds')
    if seconds and check['last']-check['first'] < seconds*data['fps']*.8:
        return complete('failed','too-short')
    mark('verify')
    subprocess.run([*node,NX/'replay.mts',job,label,'render',str(round(elapsed()*1000))],
                   check=True,cwd=CLIENT)
    r = read_hold.read(trial/'replay.json')
    if (r['status']!='matched' or r['scramble']!=inputs['scramble'] or not r['moves']
            or not r['steps'] or r['frames']!=end-start or r['frameTimes']!=record['time']
            or any(r.get(k) for k in ('savedReview','referenceOnly','referenceSource','segment'))):
        raise ValueError('Incomplete or incompatible replay')
    r['elapsedMs'] = round(elapsed()*1000)
    report.update(steps=r['steps'],method='pickup-'+label)
    track.save(log/'replay.json',r)
    return complete('matched','solved')


if __name__ == '__main__':
    movie, job, log, spec = map(Path,sys.argv[1:5])
    opt = [None if p == '-' else Path(p) for p in sys.argv[5:]]
    recover(movie,job,log,json.loads(spec.read_bytes()),tracking=opt[0] if opt else None,
            fast_reader=opt[1] if len(opt)>1 else None)

