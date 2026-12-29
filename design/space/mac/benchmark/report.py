"""Check comparable shots before aggregating. Preserve outliers and raw samples."""
import json
from pathlib import Path
from statistics import median
import sys

root = Path(sys.argv[1])
prefix = sys.argv[2]
report = {
    "route": "northBund",
    "units": "milliseconds except fps and peakRSSGiB",
    "memory": "Sampled RSS of the host and its descendants. The WebKit estimate also includes newly observed WebKit helpers. Shared pages may overlap.",
}
lens = None
for name, mode in (("chromium", "c"), ("webKit", "w")):
    rows = []
    for n in range(1, 4):
        sample = root / f"{prefix}-{mode}{n}"
        data = json.loads((sample / "measure.json").read_text())
        s = data["summary"]
        lens = lens or data["lens"]
        trace = data["trace"]
        # The first observation can still describe the stationary frame.
        # Every following frame must use the medium motion resolution.
        if (s["end"]["size"] != [1440, 900, 2] or data["lens"] != lens
                or len(trace) < 2 or trace[-1][0] - trace[0][0] < 11.8
                or trace[0][0] < 0 or trace[-1][0] > 12
                or round(trace[0][2], 3) not in (1.5, 1.102)
                or any(round(frame[2], 3) != 1.102 for frame in trace[1:])):
            raise ValueError(f"{sample} has a different camera, resolution or duration")
        if s["guard"] or s["err"] or data["errors"]:
            raise ValueError(f"{sample} failed. Check the errors in measure.json.")
        samples = (sample / "process-rss.txt").read_text().split("end\n")
        rss = [sum(int(row.split()[2]) for row in group.splitlines() if row)
               for group in samples if group.strip()]
        if not rss:
            raise ValueError(f"{sample} has no process RSS samples")
        rows.append({**{k: s[k] for k in ("ready", "fps", "p50", "p95", "p99", "max")},
                     "peakRSSGiB": max(rss) / 1024**2})
    typical = {k: round(median(v[k] for v in rows), 3) for k in rows[0]}
    report[name] = {"samples": rows, "median": typical, "gpu": s["gpu"],
                    "slowestLaunch": max(v["ready"] for v in rows),
                    "slowestFrame": max(v["max"] for v in rows)}
    print(name, typical, "slowest launch", report[name]["slowestLaunch"])
report["lens"] = lens
(root / f"{prefix}-comparison.json").write_text(json.dumps(report, indent=2) + "\n")
