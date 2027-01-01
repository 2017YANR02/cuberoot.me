"""Independent known-scramble recognition. Inputs are the recording and its range.

Try the original reader before any recovery method. Reuse only observations
created in this invocation. Never consume an earlier solution or a move count.
"""
from functools import cache as memoize
import json
import os
from pathlib import Path
import subprocess as sp
import sys
import time

from camera_colors import background, color
from gap_fusion import GapReview
from reader_plan import reader_plan, READERS, STANDARD_WIDTH

HERE = Path(__file__).resolve().parent
CLIENT = HERE.parents[2]


def read(path):
    return json.loads(path.read_bytes())


def save(path, value):
    temp = path.with_suffix(".part")
    temp.write_text(json.dumps(value, ensure_ascii=False, allow_nan=False))
    temp.replace(path)


def reader(camera, destination=None):
    args = ["node", HERE.parent/"build-native.mjs", "nxn-camera" if camera else "nxn-reader"]
    if destination is not None:
        args.append(destination.resolve())
    return Path(sp.check_output(args, cwd=CLIENT, text=True).rstrip("\r\n"))


def recognize(movie, job, log, request):
    started = time.monotonic()
    order, scramble = request["order"], request["scramble"]
    assert 4 <= order <= 7 and scramble.strip()
    assert set(request) <= {"order", "scramble", "start", "end", "seconds", "crop", "exclusions"}
    region_args = []
    def region(flag, rect):
        if not isinstance(rect, list) or len(rect) != 4 or not all(type(v) is int and v >= 0 for v in rect):
            raise ValueError("Invalid video region")
        region_args.extend([flag, *map(str, rect)])
    if "crop" in request:
        region("--crop", request["crop"])
    for rect in request.get("exclusions", []):
        region("--exclude", rect)
    job.mkdir()
    cache = job/"cache"
    data = {"order": order, "scramble": scramble}
    save(job/"input.json", data)
    record = dict(order=order, seconds=request.get("seconds"), stages={}, trials=[], status="running")
    progress = job/"progress.json"
    report = log/"recognition.json"

    def elapsed():
        return round(time.monotonic()-started, 4)

    def stage(name, phase, fraction, frames=0, scan=None):
        record.update(stage=name, elapsed=elapsed(), frames=frames)
        save(report, record)
        save(progress, dict(phase=phase, fraction=fraction, frames=frames, scan=scan))
        print(name, record["elapsed"], flush=True)

    def run(name, cmd):
        at = time.monotonic()
        try:
            sp.run(cmd, check=True, cwd=CLIENT)
        finally:
            record["stages"][name] = round(time.monotonic()-at, 4)
            save(report, record)

    def script(name):
        return [sys.executable, "-B", HERE/(name+".py")]

    def node(name):
        return ["node", "--import", "tsx", HERE/(name+".mts")]

    @memoize
    def executable(camera):
        return reader(camera, job/"bin")

    tracking_start, measurement_start = .05, .4
    stage("track", "tracking", tracking_start)
    # The UI range includes the final selected frame. The decoder uses an
    # exclusive bound and source timestamps are rounded to microseconds.
    stop = request["end"] + .0000005
    track_args = [*script("track"), movie, job, cache, "--threads", "3",
                  "--start", str(request["start"]), "--end", str(stop), *region_args]
    run("track", [*track_args, "--progress-range", str(tracking_start), str(measurement_start)])
    crop = read(job/"crop.json")
    frames, fps = crop["frames"], crop["fps"]
    tracking = read(job/"boxes.json")
    assert frames == len(tracking["time"])
    stage("measure", "tracking", measurement_start, frames)
    duration = [str(request["seconds"])] if request.get("seconds") else []
    run("measure", [*node("measure"), job, cache, job/"input.json", *duration])
    stage("motion", "tracking", .49, frames)
    run("motion", [*script("motion"), cache])
    window = read(job/"window.json")
    first, last = window["first"], window["last"]
    assert 0 <= first < last < frames
    record.update(fps=fps, range=[crop["first"], crop["last"]], prepare=elapsed())
    original = (job/"ink.bin").read_bytes()
    # Reopening after a face-on turn is a fallback. The existing candidates
    # always get the first opportunity, including a caller's additional passes.
    gaps = GapReview(job) if order == 5 else None
    readers = list(reader_plan(job,cache,fps,first,last,order))
    for pos in range(len(readers)):
        if readers[pos]["stabilize"] and "stableBoxes" in tracking:
            # Only the camera path changes. Never import a frontier or
            # turn from a different capture when refining these observations.
            tracking["boxes"] = tracking.pop("stableBoxes")
            save(job/"boxes.json", tracking)
            stage("stabilize", "tracking", .6 + .36 * pos / len(readers), frames)
            run("stabilize", track_args)
            run("stabilize-measure", [*node("measure"), job, cache, job/"input.json", *duration])
            run("stabilize-motion", [*script("motion"), cache])
            original = (job/"ink.bin").read_bytes()
            window = read(job/"window.json")
            readers = list(reader_plan(job,cache,fps,window["first"],window["last"],order))
        if pos and readers[pos-1]["name"] == "camera" and order == 4 and "crop" not in request:
            from pickup import cadence
            if cadence.candidate(read(job/"motion.json")["change"], fps):
                stage("pickup", "searching", .6 + .36 * pos / len(readers), frames)
                pickup = log/"pickup"
                pickup.mkdir()
                save(job/"request.json", request)
                try:
                    run("pickup", [*script("pickup/recover"), movie, job/"pickup", pickup,
                                   job/"request.json", job, executable(True)])
                    if read(pickup/"recognition.json")["status"] == "matched":
                        result = read(pickup/"replay.json")
                        record.update(status="matched", method="pickup-alternate",
                                      steps=result["steps"], total=elapsed())
                        result.update(localNxN="camera", elapsedMs=round(elapsed()*1000))
                        save(report, record)
                        save(log/"replay.json", result)
                        save(job/"result.json", result)
                        return
                except sp.CalledProcessError as err:
                    record["pickupError"] = err.returncode
        plan = readers[pos]
        if plan["gap"] == "confirm" and not gaps.needs_confirmation():
            continue
        name, width = plan["name"], plan["width"]
        trial = job/name
        trial.mkdir()
        save(trial/"window.json", window)
        calibrated = plan["calibrated"]
        step = {"method": name, "width": width, "started": elapsed()}
        record["trials"].append(step)
        part = .36 / len(readers)
        fraction = .6 + part * pos
        stage(name, "searching", fraction, frames)
        # A build failure affects every pass and is not a failed visual search.
        exe = executable(calibrated)
        try:
            if name == "grouped":
                try:
                    background(crop, cache, read(job/"boxes.json")["boxes"]).tofile(job/"backdrop.bin")
                except (ValueError, OSError, MemoryError) as err:
                    step["error"] = str(err)
                    continue
            if calibrated:
                table, profile = color(crop, cache)
                table.tofile(job/"ink.bin")
                step["colors"] = profile
            else:
                (job/"ink.bin").write_bytes(original)
            commands = [[str(exe), *cmd] for cmd in plan["commands"]]
            # Do not change ink.bin until both readers have finished.
            stage(name+"-parallel", "searching", fraction, frames, [name, "parallel"])
            run(name+"-parallel", [*node("stitch"), job, name, "--parallel", json.dumps(commands)])
            step["parallel"] = read(trial/"parallel.json")
            joined = read(trial/"joined.json")
            assert joined["scramble"] == scramble and joined["order"] == order and joined["frames"] == frames
            if plan["gap"] and joined["join"]["differences"]:
                try:
                    if gaps.inspect(name):
                        for side in ("forward", "reverse"):
                            run(name+"-pixels-"+side, [exe, job, cache, trial/side, "photometry", str(frames)])
                        if gaps.offer():
                            step["beforeGap"] = joined["join"]
                            name, trial = "gap", job/"gap"
                            run("gap-stitch", [*node("stitch"), job, name])
                            joined = read(trial/"joined.json")
                            assert joined["scramble"] == scramble and joined["order"] == order and joined["frames"] == frames
                except (ValueError, AssertionError, KeyError, OSError, sp.CalledProcessError) as err:
                    step["gapError"] = type(err).__name__
                    if name == "gap":
                        continue
            step["join"] = joined["join"]
            step["alternatives"] = joined.get("alternatives")
            if not (joined.get("replay") == "solved" and joined["uniform"] and not joined["join"]["differences"]):
                run(name+"-audit", [*script("audit"), job, cache, name, scramble])
                step["diagnostic"] = read(trial/"verification.json")
                continue
            if request.get("seconds") and joined["last"]-joined["first"] < .8*request["seconds"]*fps:
                step["error"] = "incomplete"
                continue
            stage("verify", "verifying", .98, frames)
            run(name+"-replay", [*node("replay"), job, name, "render", str(round(elapsed()*1000))])
            result = read(trial/"replay.json")
            assert result["status"] == "matched" and result["scramble"] == scramble
            assert result["frames"] == frames and result["moves"] and result["steps"] > 0
            assert not any(result.get(k) for k in ("referenceSource", "referenceOnly", "segment", "savedReview"))
            record.update(status="matched", method=name, steps=result["steps"], total=elapsed())
            result.update(localNxN="camera" if calibrated else name, elapsedMs=round(elapsed()*1000))
            save(log/"replay.json", result)
            save(job/"result.json", result)
            return
        except sp.CalledProcessError as err:
            step["error"] = dict(stage=record["stage"], exit=err.returncode)
        finally:
            step["seconds"] = round(elapsed()-step["started"], 4)
            save(report, record)
    record.update(status="failed", total=elapsed())
    save(report, record)
    save(job/"result.json", {"status": "failed", "frames": frames, "issue": "inconsistent"})


if __name__ == "__main__":
    os.umask(0o077)
    movie, job, log, config = map(Path, sys.argv[1:5])
    try:
        recognize(movie, job, log, read(config))
    except Exception as ex:
        report = log/"recognition.json"
        if report.is_file():
            record = read(report)
            record.update(status="failed", error=type(ex).__name__)
            save(report, record)
        raise

