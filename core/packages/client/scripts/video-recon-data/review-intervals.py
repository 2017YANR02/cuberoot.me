"""Convert old [first, lastExclusive) ranges before freezing a player retry."""
import argparse
from bisect import bisect_left
import json
from pathlib import Path
import sys


def player_end(row, bounds, times):
    """Only convert a proven extra final frame. Never shorten an inclusive selection."""
    first, stop = bounds["first"], bounds["lastExclusive"]
    if not 0 <= first < stop <= len(times) or bounds.get("frames", stop - first) != stop - first:
        raise ValueError("Inconsistent source frame range")
    # Match the decoder's timestamp precision, including variable-rate recordings.
    if bisect_left(times, row["start"]) != first:
        raise ValueError("Different first frame")
    end = row["end"]
    count_end = bisect_left(times, end + 0.0000005)
    if count_end == stop:
        return end
    if count_end != stop + 1 or abs(times[stop] - end) > 0.0000005:
        raise ValueError("Different last frame")
    last = float(times[stop - 1])
    if last <= row["start"] or bisect_left(times, last + 0.0000005) != stop:
        raise ValueError("Ambiguous final timestamp")
    return last


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("frame_ranges", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    sys.path.insert(0, str(Path(__file__).resolve().parent / "nxn"))
    from track import source_info

    rows = json.loads(args.manifest.read_text())
    ranges = json.loads(args.frame_ranges.read_text())
    by_id = {v["id"]: v for v in ranges}
    if len(by_id) != len(ranges):
        raise ValueError("Duplicate source ranges")
    for row in rows:
        v = by_id.get(row["id"])
        if not v or v.get("first") is None or v.get("lastExclusive") is None:
            continue
        movie = Path(row["file"])
        stat = movie.stat()
        if (v["file"] != row["file"] or stat.st_size != row["media"]["size"]
                or stat.st_mtime_ns != int(row["media"]["mtimeNs"])):
            raise ValueError(f"{row['id']}: source changed")
        _, times = source_info(movie)
        try:
            end = player_end(row, v, times)
        except ValueError as e:
            raise ValueError(f"{row['id']}: {e}") from e
        if end != row["end"]:
            print(row["id"], row["end"], "->", end)
            row["end"] = end
    with args.output.open("x") as fp:
        json.dump(rows, fp, ensure_ascii=False, indent=2)
        fp.write("\n")


if __name__ == "__main__":
    main()
