"""Try a static-face anchor with or without compressed broadcast cadence."""
from concurrent.futures import ThreadPoolExecutor
import json
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
import motion
import track
from camera_colors import color
from pickup import cadence, track_hold
from recognize import reader

HERE = Path(__file__).resolve().parents[1]
CLIENT = HERE.parents[2]


def read(p):
    return json.loads(p.read_bytes())


def compress(job, cache, work, record):
    boxes = record['boxes']
    frames = len(boxes)
    px = np.memmap(cache/'pixels.bgr', np.uint8, 'r', shape=(frames, 320, 320, 3))
    series = cadence.exposures(px, record)
    if series is None:
        return
    work.mkdir()
    kept = series["kept"]
    with (work/'pixels.bgr').open('xb') as f:
        for k in kept:
            f.write(px[k].tobytes())
    seeds = track_hold.anchor_seed((job/'seeds.txt').read_text(), record)
    (work/'seeds.txt').write_text(cadence.compact_seeds(seeds, boxes, kept))
    shutil.copyfile(job/'shape.txt', work/'shape.txt')
    motion.extract(work, 0, len(kept)-1, work/'motion.bin')
    track.save(job/'cadence.json', series)
    return series


def directions(job, cache, record, compact, series, plan, binary=None):
    trial = job/plan["name"]
    boxes, kept = record["boxes"], series["kept"]
    trial.mkdir()
    win = read(job/'window.json')
    if win["first"] != 0 or win["last"] != len(boxes)-1:
        raise ValueError("Cadence recovery requires an untrimmed recording")
    track.save(trial/'window.json', win)
    lut, model = color(read(job/'crop.json'), cache)
    lut.tofile(compact/'ink.bin')
    track.save(trial/'model.json', model)
    source = reader(True) if binary is None else binary

    def direction(args):
        _, _, output, d = args[:4]
        dst = trial/('unique-'+d)
        with (trial/(d+'.log')).open('x') as log:
            subprocess.run([source, compact, compact, dst, *args[3:]], stdout=log, stderr=log, check=True)
        path = cadence.expand(dst.with_suffix('.path').read_text(), boxes, kept, d == 'reverse')
        Path(output+'.path').write_text(path)
        # The audit tool expects anchor indices on the source clock.
        with (trial/(d+'.anchors')).open('x') as out:
            for line in dst.with_suffix('.anchors').read_text().splitlines():
                a = line.split()
                a[0] = str(kept[int(a[0])])
                out.write(' '.join(a)+'\n')

    with ThreadPoolExecutor(max_workers=2) as pool:
        list(pool.map(direction, plan['commands']))
    node = ['node', '--import', 'tsx']
    subprocess.run([*node, HERE/'stitch.mts', job, trial.name], cwd=CLIENT, check=True)
    j = read(trial/'joined.json')
    if j['scramble'] != read(job/'input.json')['scramble'] or j['frames'] != len(boxes):
        raise ValueError('Unexpected source')
    if not j['join']['differences'] and j.get('replay') == 'solved' and j['uniform']:
        return True
    subprocess.run([sys.executable, '-B', HERE/'audit.py', job, cache, trial.name,
                    j['scramble']], cwd=CLIENT, check=True)
    return False
