"""Causal, offline U-layer stroke attribution using RGB observations and supplied cube geometry."""
import numpy as np

from synthetic_fingers import DIGITS, SIZE, fingers, image

ALL_DIGITS = [f"{side}{number}" for side in ("L", "R") for number in range(1, 6)]


def curl_change(old, new):
    # Tip may be hidden. Compare the same visible triangle on both frames.
    for indices in ((0, 1, 3), (0, 1, 2), (1, 2, 3)):
        a, b = [[joints[k] for k in indices] for joints in (old, new)]
        if any(p is None for p in a + b):
            continue
        def extension(points):
            x, y, z = np.asarray(points)
            arc = np.linalg.norm(x-y) + np.linalg.norm(y-z)
            return np.linalg.norm(x-z) / arc if arc >= 3 else None
        before, after = extension(a), extension(b)
        if before is not None and after is not None:
            return float(before - after)
    return None


def contact_gap(row, sticker, point, cv):
    rings = row.get("upperContours", {}).get(sticker, [])
    if rings:
        gaps = [-cv.pointPolygonTest(np.asarray(r, np.float32), tuple(map(float, point)), True) for r in rings]
        return max(0., min(gaps)) / row["pitch"]
    # Without a visible outline, use a tighter, center-only correspondence.
    return np.linalg.norm(np.subtract(point, row["upper"][sticker])) / row["pitch"]


def visible_tip_contacts(row, pose, skin, cv):
    """Record plausible contacts with supplied visible sticker outlines in this frame."""
    contours = {name: [np.asarray(ring, np.float32) for ring in rings if len(ring) >= 3]
                for name, rings in row.get("upperContours", {}).items() if name in row["upper"]}
    contacts = {d: [] for d in DIGITS}
    for digit in DIGITS:
        tip = pose[digit][3]
        if tip is None:
            continue
        point = np.asarray(tip)
        if not np.all((point >= 0) & (point < skin.shape[1::-1])):
            continue
        xy = tuple(map(float, point))
        if cv.getRectSubPix(skin, (1, 1), xy).item() < .20:
            continue
        for name, rings in contours.items():
            if not rings:
                continue
            signed = max(cv.pointPolygonTest(ring, xy, True) for ring in rings) / row["pitch"]
            # Contact can be just outside the visible edge, or within its rasterization error.
            # Deep inside a frontmost sticker a nearby projected tip cannot prove contact.
            if -.35 <= signed <= .06:
                contacts[digit].append(name)
    return contacts


def refine_tracked_tips(previous, current, candidates, fields, registration, skin):
    from tip_references import tracked_tip

    old_image, old_size = previous["image"]
    rgb, size = current["image"]
    for digit, proposals in candidates.items():
        old = previous["pose"][digit][3]
        if old is None or previous["row"]["tipSupport"][digit] != "references":
            continue
        projected = registration.transfer(np.asarray(old)*SIZE/old_size, old_image, rgb, *fields)
        point = current["pose"][digit][3]
        if projected is None or (point is not None and np.linalg.norm(np.asarray(point)*SIZE/size - projected) <= 2.5):
            continue
        refined = tracked_tip(proposals, projected, SIZE)
        if refined is None:
            continue
        xy = refined*size/SIZE
        if registration.cv.getRectSubPix(skin, (1, 1), tuple(map(float, xy))).item() < .20:
            continue
        current["pose"][digit][3] = xy.round(3).tolist()
        current["row"]["tipSupport"][digit] = "reference-and-flow"
        current["row"]["handVisibility"][digit][3] = "visible"


def linked_joints(previous, current, fields, registration):
    ref, ref_size = previous["image"]
    rgb, size = current["image"]
    links = {}
    for digit in ALL_DIGITS:
        match = []
        for j, (p, q) in enumerate(zip(previous["pose"][digit], current["pose"][digit], strict=True)):
            warped = None if p is None or q is None else registration.transfer(
                np.asarray(p)*SIZE/ref_size, ref, rgb, *fields)
            if warped is None:
                match.append(False)
                continue
            distance = np.linalg.norm(warped - np.asarray(q)*SIZE/size)
            rivals = [joints[j] for other, joints in current["pose"].items()
                      if other != digit and joints[j] is not None and
                      (other[0] == digit[0] or (j == 3 and current.get("verifyContacts", False)))]
            distinct = all(np.linalg.norm(warped - np.asarray(r)*SIZE/size) > distance + 0.75 for r in rivals)
            match.append(distance <= 2.5 and distinct)
        links[digit] = match
    return links


def pair_votes(previous, current, links, anchors, last_tip, max_gap, registration):
    a, b = previous["row"], current["row"]
    common = a["body"].keys() & b["body"].keys()
    if len(common) < 2:
        return []
    body = np.median([np.subtract(b["body"][k], a["body"][k]) for k in common], axis=0)
    pitch = (a["pitch"] + b["pitch"])/2
    curls = {}
    for digit, matched in links.items():
        # Curl must be measured on the same tracked anatomical joints.
        first, last = previous["pose"][digit], current["pose"][digit]
        curls[digit] = curl_change([p if ok else None for p, ok in zip(first, matched)],
                                   [p if ok else None for p, ok in zip(last, matched)])
    votes = []
    for d in DIGITS:
        start = previous["pose"][d]
        end = current["pose"][d]
        if d not in anchors or d not in last_tip:
            continue
        contact_row, contact_tip = last_tip[d]
        if b["ptsMs"] - contact_row["ptsMs"] > 2*max_gap:
            continue
        direct = links[d][3]
        # For an inferred release, require tracked distal/proximal evidence and a
        # measured change in curl on at least one same-hand finger.
        joint = 3 if direct else next((j for j in (2, 1) if links[d][j]), None)
        peer = {k: v for k, v in curls.items() if k[0] == d[0] and k != d and v is not None}
        if not direct and (end[3] is not None or joint is None or curls[d] is None or not peer):
            continue
        motion = np.subtract(end[joint], start[joint]) - body
        for sticker in sorted(contact_row["upper"].keys() & a["upper"].keys() & b["upper"].keys()):
            if current.get("verifyContacts", False):
                if sticker not in contact_row["tipContactStickers"][d]:
                    continue
                if direct and sticker not in b["tipContactStickers"][d]:
                    continue
            layer = np.subtract(b["upper"][sticker], a["upper"][sticker]) - body
            travel = np.linalg.norm(layer)
            if travel < 0.08*pitch:
                continue
            along = float(np.dot(motion, layer) / travel**2)
            mismatch = float(np.linalg.norm(motion - layer) / pitch)
            gap = contact_gap(contact_row, sticker, contact_tip, registration.cv)
            if direct:
                gap = max(gap, contact_gap(b, sticker, end[3], registration.cv))
            if along < 0.5 or mismatch > 0.40 or gap > 0.35:
                continue
            if direct and current.get("verifyContacts", False) and "reference-and-flow" in (
                    a["tipSupport"][d], b["tipSupport"][d]):
                # Ambiguous appearance needs a closer sticker match and appreciable motion.
                if gap + mismatch > .25 or np.linalg.norm(motion) < .12*pitch:
                    continue
            own = curls[d]
            # Positive contrast includes a releasing peer while the active finger extends.
            contrast = max([abs(own-v) for v in peer.values()], default=0.) if own is not None else 0.
            if not direct and contrast < 0.04:
                continue
            votes.append(dict(finger=d, sticker=sticker, frames=[a["frame"], b["frame"]],
                              anchor=anchors[d], contactFrame=contact_row["frame"], evidence="visible-pair" if direct else "inferred-release",
                              cost=float(gap + mismatch), curl=own, otherCurls=peer, contrast=contrast))
    return votes


def decision(votes, fused):
    best = {}
    for vote in votes:
        if not fused and vote["evidence"] != "visible-pair":
            continue
        cost = vote["cost"]
        if fused:
            cost += 0.12 * (vote["evidence"] == "inferred-release") - min(0.12, vote["contrast"])
        d = vote["finger"]
        if d not in best or cost < best[d]["rankCost"]:
            best[d] = dict(vote, rankCost=cost)
    ranked = sorted(best.values(), key=lambda v: v["rankCost"])
    ambiguous = len(ranked) > 1 and ranked[1]["rankCost"] - ranked[0]["rankCost"] <= 0.10
    winner = ranked[0] if ranked and not ambiguous else None
    return dict(candidate=winner["finger"] if winner else None,
                evidence=winner["evidence"] if winner else "ambiguous" if ambiguous else "unknown",
                alternatives=ranked)


def analyze_window(window, directory, model, registration, *, crop_observations=False):
    window.pop("padTrackAudit", None)
    window.pop("knuckleTrackAudit", None)
    window.pop("dorsalSurfaceAudit", None)
    window.pop("padLoadAudit", None)
    window.pop("obliquePadAudit", None)
    lead = window.get("preFrames")
    if not isinstance(lead, list) or not window["frames"]:
        raise ValueError("flow-prestroke needs preFrames (possibly empty) and a nonempty stroke")
    verify_contacts = crop_observations and getattr(model, "tip_references", None) is not None
    previous = None
    last_tip = {}
    anchors, stroke_anchors = {}, {}
    direct_votes, lead_votes = [], []
    onset = window["frames"][0]["frame"]
    for row in [*lead, *window["frames"]]:
        f = row["frame"]
        if previous and (f <= previous["row"]["frame"] or row["ptsMs"] <= previous["row"]["ptsMs"]):
            raise ValueError("Expected strictly ordered context and stroke frames")
        path = directory / f"{f:03}.png"
        candidates = {}
        if crop_observations:
            options = {"tip_candidates": candidates} if verify_contacts else {}
            points, states, boxes = model.observe(path, check_duplicate=True, **options)
            row["handVisibility"] = {d: states[i*4:(i+1)*4] for i, d in enumerate(ALL_DIGITS)}
            row["handBoxes"] = dict(zip(("L", "R"), boxes, strict=True))
        else:
            points = model.predict(path, check_duplicate=True, registration=registration, full_hand=True)
        pose = {d: points[i*4:(i+1)*4] for i, d in enumerate(ALL_DIGITS)}
        row["handPose"] = pose
        current = dict(row=row, pose=pose, image=image(path), verifyContacts=verify_contacts)
        fields = None
        if previous and row["ptsMs"] - previous["row"]["ptsMs"] <= window["maxGapMs"]:
            fields = registration.fields(previous["image"][0], current["image"][0])
        if verify_contacts:
            from joint_crops import load_rgb
            from tip_references import tip_features
            skin = tip_features(load_rgb(path))[:, :, 0]
            row["tipSupport"] = {d: "references" if pose[d][3] is not None else "unknown" for d in DIGITS}
            if fields is not None:
                refine_tracked_tips(previous, current, candidates, fields, registration, skin)
            row["tipContactStickers"] = visible_tip_contacts(row, pose, skin, registration.cv)
        row["rgbLandmarks"] = [pose[digit][i] for digit in DIGITS for i in (0, 3)]
        row["fingers"] = fingers(row["rgbLandmarks"])
        if fields is not None:
            links = linked_joints(previous, current, fields, registration)
            if f >= onset:
                votes = pair_votes(previous, current, links, anchors, last_tip, window["maxGapMs"], registration)
                # In continuous half turns the boundary interval can still be the
                # previous finger's release. It seeds identity, never a second-stroke vote.
                if window["stroke"] == 2:
                    votes = [v for v in votes if v["contactFrame"] >= onset and v["frames"][0] >= onset]
                lead_votes.extend(votes)
                if previous["row"]["frame"] >= onset:
                    direct_votes.extend(dict(v, anchor=stroke_anchors[v["finger"]])
                                        for v in votes if v["finger"] in stroke_anchors)
            anchors = {d: a for d, a in anchors.items() if any(links[d])}
            last_tip = {d: v for d, v in last_tip.items() if d in anchors}
            stroke_anchors = {d: a for d, a in stroke_anchors.items() if any(links[d])}
        else:
            anchors, stroke_anchors, last_tip = {}, {}, {}
        for d in DIGITS:
            if pose[d][3] is not None and any(p is not None for p in pose[d][:3]):
                anchors.setdefault(d, f)
                if f >= onset:
                    stroke_anchors.setdefault(d, f)
            if d in anchors and pose[d][3] is not None:
                last_tip[d] = row, pose[d][3]
        previous = current
    window["fingerSource"] = "synthetic-rgb-prestroke-v1"
    window["strokeEvidence"] = {"strokeOnly": decision(direct_votes, False),
                                "withLead": decision(lead_votes, False),
                                "withLeadAndCurl": decision(lead_votes, True)}
    if verify_contacts:
        apply_contact_context(window, directory, registration)
        surfaces = getattr(model, "surface_references", None)
        if surfaces is not None:
            apply_surface_evidence(window, directory, registration, surfaces, getattr(model, "extra_surface_references", None))
            dorsal = getattr(model, "dorsal_surface_references", None)
            if dorsal is not None:
                review_dorsal_surfaces(window, directory, registration, dorsal)
            pad = getattr(model, "pad_surface_references", None)
            if pad is not None:
                review_pad_load(window, directory, registration, pad)
                oblique = getattr(model, "oblique_surface_references", None)
                if oblique is not None:
                    review_pad_load(window, directory, registration, oblique, oblique=True)
                    if "_reviewFits" in window:
                        from review_layer import review_driving_finger
                        review_driving_finger(window, directory, registration, oblique, window["_reviewFits"])
                        paired = getattr(model, "paired_surface_references", None)
                        if paired is not None:
                            from review_layer import review_with_paired_references
                            review_with_paired_references(window,directory,registration,paired,window["_reviewFits"])
                        knuckles = getattr(model, "knuckle_references", None)
                        if knuckles is not None:
                            knuckles.review(window, directory, registration)
                            pad_tracks = getattr(model, "pad_track_references", None)
                            if pad_tracks is not None:
                                from joint_contact_gap import review_joint_gap
                                pad_tracks.review_pad(window, directory, registration)
                                review_joint_gap(window, directory)


def review_pad_load(window, directory, registration, bank, *, oblique=False):
    from finger_surfaces import pad_push_decision

    old = window["strokeEvidence"]["withLeadAndCurl"]
    if (old["candidate"] is not None or old["evidence"] != "unknown" or window.get("boundary") != "coarse"
            or window.get("cubeGeometrySource") != "rgb-sticker-tracks" or not window["turnOnset"]["frames"]):
        return
    audit_key = "obliquePadAudit" if oblique else "padLoadAudit"
    decision, window[audit_key] = pad_push_decision(window, directory, bank, registration, verify_trajectory=oblique)
    if decision is not None:
        if oblique:
            if any(d != decision["candidate"] for d in window.get("padLoadAudit", {}).get("seatedDigits", [])):
                return
            decision["alternatives"][0]["surfaceCalibration"] = "oblique-pad"
        window["strokeEvidence"]["withLeadAndCurl"] = decision


def review_dorsal_surfaces(window, directory, registration, bank):
    from finger_surfaces import surface_decision
    from sticker_onset import overlaps_onset

    old = window["strokeEvidence"]["withLeadAndCurl"]
    onset = window.get("turnOnset", {}).get("frames")
    if (window.get("boundary") != "coarse" or window.get("cubeGeometrySource") != "rgb-sticker-tracks"
            or not onset or old["candidate"] is not None or old["evidence"] != "unknown"):
        return
    trial = surface_decision(window, directory, bank, registration)
    audit = window["dorsalSurfaceAudit"] = trial.pop("audit")
    if not overlaps_onset(trial, onset) or trial["evidence"] not in ("onset-surface-contact", "registered-finger-surface"):
        return
    digit = trial["candidate"]
    chain = trial["alternatives"][0]
    if any(d != digit and f <= chain["frames"][1]
           for d, f in window.get("fingerSurfaceAudit", {}).get("firstMatchedFrame", {}).items()):
        return
    # A directly identified onset patch must be on the same tissue as the measured
    # sticker-following chain. A finger simply visible elsewhere is insufficient.
    for pair in audit.get("onsetPairs", []):
        patch = pair["directPatches"].get(digit)
        if not patch:
            continue
        for interval in chain["intervals"]:
            if interval["frames"] != pair["frames"]:
                continue
            pixels = set(map(tuple, patch["start"]))
            if len(pixels.intersection(map(tuple, interval["start"]))) >= 5:
                chain.update(surfaceCalibration="dorsal", stickerRole="co-moving-reference", contactSticker=None)
                window["strokeEvidence"]["withLeadAndCurl"] = trial
                return


def apply_contact_context(window, directory, registration):
    """Resolve only an empty fused vote. Keep a primary ambiguity or winner intact."""
    from contact_context import context_decision

    primary = window["strokeEvidence"]["withLeadAndCurl"]
    window["strokeAttributionMethod"] = "prestroke-pad-context-v1"
    window.pop("contactContextAudit", None)
    if primary["candidate"] is not None or primary["evidence"] != "unknown":
        return
    supplement = context_decision(window, directory, registration)
    window["contactContextAudit"] = supplement.pop("audit")
    window["strokeEvidence"]["withLeadAndCurl"] = supplement


def compare_surface_passes(primary, trial, onset, single_anchor):
    from sticker_onset import overlaps_onset

    if not overlaps_onset(trial, onset):
        return primary
    chain = trial["alternatives"][0]
    if single_anchor:
        if (trial["candidate"][0] == primary["candidate"][0]
                or trial["evidence"] != "registered-finger-surface"):
            return primary
        # The primary pass saw one measured interval and inferred its neighbor.
        # A competing hand needs a measured lead at least as early, connected
        # to its sustained motion. Otherwise retain both as an unresolved conflict.
        competitor = primary["alternatives"][0]
        witness = chain.get("measuredOnset")
        other_starts = [frame for digit, frame in trial["audit"]["firstMatchedFrame"].items()
                        if digit != trial["candidate"]]
        if witness is None or witness["frames"][0] > min([competitor["anchorInterval"][0], *other_starts]):
            trial.update(candidate=None, evidence="ambiguous")
        trial["alternatives"].append(competitor)
    elif any(finger != trial["candidate"] and frame < chain["frames"][1]
             for finger, frame in primary["audit"]["firstMatchedFrame"].items()):
        return primary
    chain.update(surfaceCalibration="supplemental", stickerRole="co-moving-reference", contactSticker=None)
    trial["audit"]["primaryMatchedPairs"] = primary["audit"]["matchedPairs"]
    return trial


def review_pad_conflict(window, directory, registration, model, extra, existing, onset):
    from finger_surfaces import shared_pad_interval, surface_decision
    from sticker_onset import overlaps_onset

    alternatives = existing["alternatives"]
    observed = [v for v in alternatives if v["evidence"] == "tracked-pad-contact"]
    if len(observed) != 1:
        return
    pad = observed[0]
    rivals = [v for v in alternatives if v is not pad]
    if (not rivals or not pad.get("padSamples") or pad["frames"][0] > onset[1]+1 or pad["frames"][1] < onset[0]
            or any(v["evidence"] != "inferred-pad-motion" for v in rivals)):
        return

    passes = []
    for references in (model, extra):
        vote = surface_decision(window, directory, references, registration)
        if (vote["candidate"] != pad["finger"] or vote["evidence"] != "registered-finger-surface"
                or not overlaps_onset(vote, onset)):
            return
        passes.append(vote)
    primary, supplemental = (result["alternatives"][0] for result in passes)
    trial = passes[1]
    lead = supplemental.get("measuredOnset")
    if lead is None:
        return
    first = lead["frames"][0]
    if (any(v["frames"][0] < first for v in rivals)
            or any(f != pad["finger"] and t < first for result in passes
                   for f, t in result["audit"]["firstMatchedFrame"].items())):
        return
    interval = shared_pad_interval(primary, supplemental, pad)
    if interval:
        interval.update(padFrames=pad["frames"], sticker=pad["sticker"])
        supplemental.update(padAgreement=interval, surfaceCalibration="supplemental",
                            stickerRole="co-moving-reference", contactSticker=None)
        window["fingerSurfaceAudit"] = trial.pop("audit")
        trial["evidence"] = "corroborated-pad-surface"
        trial["alternatives"].extend(alternatives)
        window["strokeEvidence"]["withLeadAndCurl"] = trial


def review_inferred_pad_identity(window, directory, registration, extra, primary, existing):
    """Check whether an occluded tip borrowed motion from a different visible finger."""
    from finger_surfaces import shared_pad_interval, surface_decision

    if (existing["evidence"] != "inferred-pad-motion" or len(existing["alternatives"]) != 1
            or primary["evidence"] != "registered-finger-surface"):
        return None
    pad = existing["alternatives"][0]
    if (not pad.get("padSamples") or pad["frames"][1] != pad["frames"][0]+1
            or not set(pad.get("missingTipFrames", ())).intersection(pad["frames"])):
        return None
    digit = primary["candidate"]
    onset = window["turnOnset"]["frames"]
    def starts_before_pad(result):
        if result["candidate"] != digit or result["evidence"] != "registered-finger-surface":
            return False
        chain = result["alternatives"][0]
        start = chain["frames"][0]
        matches = result["audit"]["firstMatchedFrame"]
        return (chain["sticker"] == pad["sticker"] and onset[0] <= start <= onset[1]
                and start < pad["frames"][0] and chain["frames"][1] >= pad["frames"][1]
                and all(f == digit or t >= start for f, t in matches.items())
                and matches.get(pad["finger"], float("inf")) > pad["frames"][1]
                and all(c["frames"][0] > pad["frames"][1] for c in result["alternatives"][1:]))
    if not starts_before_pad(primary):
        return None
    trial = surface_decision(window, directory, extra, registration)
    if not starts_before_pad(trial):
        return None
    chain = trial["alternatives"][0]
    agreement = shared_pad_interval(primary["alternatives"][0], chain, pad)
    if not agreement or 3*agreement["matchedPadSamples"] < 2*pad["nearSamples"]:
        return None
    agreement.update(inferredFinger=pad["finger"], padFrames=pad["frames"], padSamples=pad["nearSamples"])
    chain.update(padIdentityReview=agreement, surfaceCalibration="supplemental",
                 stickerRole="co-moving-reference", contactSticker=None)
    trial["evidence"] = "registered-pad-identity"
    trial["alternatives"].append(pad)
    trial["audit"]["primaryMatchedPairs"] = primary["audit"]["matchedPairs"]
    return trial


def apply_surface_evidence(window, directory, registration, model, extra=None):
    from finger_surfaces import surface_decision

    window["strokeAttributionMethod"] = "prestroke-finger-surfaces-v1"
    window.pop("fingerSurfaceAudit", None)
    existing = window["strokeEvidence"]["withLeadAndCurl"]
    coarse = window.get("boundary") == "coarse"
    supplemental = extra is not None and coarse and window.get("cubeGeometrySource") == "rgb-sticker-tracks"
    if coarse:
        from sticker_onset import overlaps_onset
        onset = window["turnOnset"]["frames"]
        if onset is not None and existing["evidence"] == "ambiguous" and supplemental:
            review_pad_conflict(window, directory, registration, model, extra, existing, onset)
            return
        if onset is None or existing["evidence"] == "ambiguous":
            window["strokeEvidence"]["withLeadAndCurl"] = dict(candidate=None,
                evidence="ambiguous" if existing["evidence"] == "ambiguous" else "unknown",
                alternatives=existing["alternatives"])
            return
    elif existing["candidate"] is not None or existing["evidence"] != "unknown":
        return
    if "turnOnset" not in window:
        from sticker_onset import estimate_window
        estimate_window(window, directory)
    decision = surface_decision(window, directory, model, registration)
    if supplemental and decision["evidence"] != "ambiguous":
        accepted = overlaps_onset(decision, onset)
        single_anchor = (accepted and decision["evidence"] == "tracked-onset-surface"
                         and decision["audit"]["matchedPairs"] == 1)
        if single_anchor or not accepted:
            trial = surface_decision(window, directory, extra, registration)
            decision = compare_surface_passes(decision, trial, onset, single_anchor)
            if (existing["evidence"] == decision["evidence"] == trial["evidence"] == "unknown"
                    and not decision["audit"]["matchedPairs"]):
                from finger_surfaces import recover_fragment_contact
                item = recover_fragment_contact(window, directory, extra, registration)
                if item:
                    decision.update(candidate=item["finger"], evidence=item["evidence"], alternatives=[item])
    if coarse and decision["candidate"]:
        if not overlaps_onset(decision, onset):
            decision.update(candidate=None, evidence="unknown")
        elif overlaps_onset(existing, onset) and existing["candidate"] != decision["candidate"]:
            reviewed = (review_inferred_pad_identity(window, directory, registration, extra, decision, existing)
                        if supplemental and not decision["alternatives"][0].get("surfaceCalibration") else None)
            if reviewed:
                decision = reviewed
            else:
                decision.update(candidate=None, evidence="ambiguous",
                                alternatives=decision["alternatives"] + existing["alternatives"][:1])
    window["fingerSurfaceAudit"] = decision.pop("audit")
    window["strokeEvidence"]["withLeadAndCurl"] = decision
