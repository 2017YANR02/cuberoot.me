"""Pack a completed gen-slot-mcc run for local review and CSV handoff."""
import json
import re
import statistics
import sys
import time
from itertools import groupby
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

base = Path(__file__).resolve().parents[4] / '.local-data/lsll-slot-htm'
run = base / sys.argv[1]
assert run.parent.resolve() == base.resolve()
for name in ('ILS', 'LLS'):
    start = time.monotonic()
    folder = run / name
    folder.mkdir(exist_ok=True)
    counts = {}
    with (run / f'{name}.csv').open() as source, (run / f'{name}-top50.csv').open('w') as top, \
            ZipFile(run / f'{name}.zip', 'w', ZIP_DEFLATED, compresslevel=3) as archive:
        header = next(source)
        top.write(header)
        for code, lines in groupby(source, lambda line: line.split(',', 2)[1]):
            assert re.fullmatch('[a-z0-9]{1,3}', code) and code not in counts
            rows = list(lines)
            counts[code] = len(rows)
            top.writelines(rows[:50])
            family = rows[0].split(',')[0]
            archive.writestr(f'{name}/{family}/{code}.csv', header + ''.join(rows))
            payload = []
            last = (0, 0)
            for rank, line in enumerate(rows, 1):
                _, _, _, pos, score, htm, auf, body, alg, _, _ = line.rstrip().split(',')
                key = (float(score), int(htm))
                assert int(pos) == rank and key >= last and len(body.split()) == key[1]
                assert alg == (auf + ' ' + body).strip()
                last = key
                payload.append([key[0], key[1], alg])
            (folder / f'{code}.json').write_text(json.dumps(payload, separators=(',', ':')))
    stats = json.loads((run / f'{name}.json').read_text())
    assert len(counts) == stats['cases'] == 302 and sum(counts.values()) == stats['total']
    print(name, min(counts.values()), statistics.median(counts.values()), max(counts.values()), time.monotonic()-start, flush=True)
index = base / 'review.txt'
index.with_suffix('.part').write_text(run.name)
index.with_suffix('.part').replace(index)
