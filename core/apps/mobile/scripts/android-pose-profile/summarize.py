"""Summarize one device's complete, sequential CubeOps captures as CSV."""

import argparse
import csv
import re
import sys
from collections import Counter

EVENT = re.compile(r"CubeOps\s*:\s+(\d+) (frame|cpu|gpu) (.*)")
END = re.compile(r"CubeReview\s*:\s+Inference model=pose calls=(\d+)")
HOST_US = ("wall", "fence", "queue", "upHost", "downHost", "downPost")
GPU_TRANSFERS = {-3: "submission span", -2: "download", -1: "upload"}


def summarize(writer, run, frames, layers, calls):
    samples = [f for f in frames.values() if f["sample"]]
    if len(frames) != calls or not samples or any(f["invalid"] for f in frames.values()):
        raise ValueError(f"round {run} has missing frames, missing samples or invalid timestamps")
    expected = {i for i, (op, _) in enumerate(layers) if op != "Input"}
    for frame in samples:
        present = (set(frame["gpu"]) - GPU_TRANSFERS.keys()) | frame["cpu"].keys()
        if present != expected or not GPU_TRANSFERS.keys() <= frame["gpu"].keys():
            raise ValueError(f"round {run} is missing operator or transfer timestamps")
    expected_cpu = samples[0]["cpu"].keys()
    if any(f["cpu"].keys() != expected_cpu for f in frames.values()):
        raise ValueError(f"round {run} has incomplete CPU operator records")

    def write(device, op, index, layer, microseconds):
        writer.writerow([run, calls, len(samples), device, op, index, layer, f"{microseconds / 1e6:.6f}"])

    for name in HOST_US:
        write("host", name, "", "", sum(f[name] for f in frames.values()))
    for device, subset in (("cpu", frames.values()), ("gpu", samples)):
        totals = Counter()
        for frame in subset:
            totals.update(frame[device])
        for key, duration in totals.most_common():
            op, name = (GPU_TRANSFERS[key], "") if key < 0 else layers[key]
            write(device, op, key, name, duration * calls / len(subset))


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("log", type=argparse.FileType("r"), help="logcat from a single review process")
    args.add_argument("param", type=argparse.FileType("r"), help="pose.param from the matching APK")
    files = args.parse_args()
    _, counts, *lines = files.param.read().splitlines()
    layers = [line.split()[:2] for line in lines if line.strip()]
    if len(layers) != int(counts.split()[0]):
        raise ValueError("incomplete ncnn param file")
    writer = csv.writer(sys.stdout)
    writer.writerow(["round", "calls", "gpu_samples", "device", "operation", "layer_index", "layer", "seconds"])
    frames = {}
    run = 0
    for line in files.log:
        match = EVENT.search(line)
        if match:
            index, kind, data = match.groups()
            if kind == "frame":
                if index in frames:
                    raise ValueError(f"duplicate frame {index} before inference summary")
                frames[index] = {key: float(value) for key, value in
                                 (field.split("=") for field in data.split())}
                frames[index].update(cpu={}, gpu={})
            else:
                values = frames[index][kind]
                for entry in data.strip().rstrip(",").split(","):
                    key, value = entry.split(":")
                    if int(key) in values:
                        raise ValueError(f"duplicate {kind} operator {key} on frame {index}")
                    values[int(key)] = float(value)
        match = END.search(line)
        if match:
            run += 1
            summarize(writer, run, frames, layers, int(match[1]))
            frames.clear()
    if not run or frames:
        raise ValueError("capture ends without a complete pose inference summary")


if __name__ == "__main__":
    main()
