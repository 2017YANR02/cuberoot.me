"""Search parameters and retry order shared by both execution hosts."""
# Trial, beam width, optical flow weight, minimum gain, end refinement.
# Width also controls the number of poses kept for the same sticker state.
# A wider beam can crowd out a different move during a fast two-move sequence.
# Keep the original passes intact. On failure, retry calibrated colours with
# the standard search budget, starting from the measured frames again.
STANDARD_WIDTH = 26
READERS = (
    ("standard", STANDARD_WIDTH, .18, 1.7, False),
    ("camera", 32, .18, 1.7, False),
    ("timing", 24, .29, 1.6, True),
    ("camera-compact", STANDARD_WIDTH, .18, 1.7, False),
)


def reader_plan(job,cache,fps,first,last,order=None):
    readers = (*READERS, ("reopen", 32, .18, 1.7, False), ("deferred", 32, .18, 1.7, False),
               ("switches", 32, .18, 1.7, False), ("rotation", 32, .18, 1.7, False))
    if order == 5:
        # Retry the original colours at the camera pass's width. Reopening
        # also changes the reverse seed, which can discard a good finish.
        wide = ("standard-wide", 32, *readers[0][2:])
        # Run these only when an earlier measured pass has proposed a
        # short missing turn and needs independent visual corroboration.
        check = (("edge", 28, .18, 1.7, False), ("motion", 32, .34, 2.1, False))
        readers = (*readers[:2], wide, *check, *readers[2:])
    if order in (6, 7):
        # Seven's grouped pass also handles ambiguous layer widths. Give
        # it the original measurements before the time budget is spent on
        # a full standard pass and a second capture of a long recording.
        paired = ("paired", *readers[0][1:])
        grouped = ("grouped", STANDARD_WIDTH, .28, 1.6, False)
        primary = (grouped, readers[0], paired) if order == 7 else (readers[0], paired, grouped)
        readers = (*primary, *readers[1:])
    for name, width, flow, gain, refine in readers:
        trial = job/name
        calibrated = name in ("camera", "camera-compact")
        prior = None
        gap = None
        if order == 5:
            if name in ("standard", "standard-wide", "timing"):
                gap = "inspect"
            elif name in ("edge", "motion"):
                gap = "confirm"
        commands = []
        for direction in ("forward", "reverse"):
            reverse = direction == "reverse"
            args = [job, cache, trial/direction, direction, round(3.5*fps),
                    first if reverse else last, width, fps, "-", flow, gain, first, last]
            if name in ("reopen", "deferred", "paired", "grouped"):
                args.extend([0, 0, "recover" if name == "reopen" else name])
            if name in ("switches", "rotation"):
                # Only this job's failed search may seed a second look.
                prior = "deferred" if name == "switches" else "switches"
                args.extend([0, 0, name, job/prior/direction])
            if gap == "confirm":
                args.append(.43)
            if refine:
                args.append(.4)
                if reverse:
                    args.append(max(2, round(fps*.12)))
            commands.append(list(map(str, args)))
        yield dict(name=name,width=width,calibrated=calibrated,commands=commands,prior=prior,gap=gap,
                   stabilize=order in (6, 7) and name != "standard" and not (order == 7 and name == "grouped"))
