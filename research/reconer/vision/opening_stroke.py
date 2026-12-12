"""Offline U-layer opening detection and index/middle attribution on complete RGB clips.

The atlas contains projected anatomy from training renders only. Prediction reads
numbered PNGs and the saved model; it neither opens rig labels nor takes a move.
All frame indices returned to callers refer to the original numbered exposures.
"""
import argparse
import json
import shutil
import tempfile
from pathlib import Path

import cv2
import numpy as np

from opening_view_transfer import local_release, placed_driver, sparse_relative_start, sustained_relative_start
from opening_first_slip import review_first_slip
from opening_local_contact import review_competing_indices, review_index_patch, review_local_contact, review_pad_departure
from opening_sticker_seam import review_sticker_seam
from opening_native_slip import native_frames, review_native_slip
from opening_pickup import review_pickup
from opening_pad_launch import review_pad_launch
from opening_face_grid import review_face_grid
from opening_row_contact import review_late_face, review_missing_row
from opening_sticker_exchange import review_sticker_exchange
from opening_early_contact import review_early_contact
from opening_sticker_proposal import review_missing_turn
from opening_pad_follow import review_pad_follow
from opening_occluded_contact import cross_hand_contact, tracked_joints, review_occluded_contact
from opening_precontact import interrupted_layer_start, precontact_review, review_window_context, short_layer_departure, upper_travel
from opening_sticker_body import accelerating_layer, differential_start, follows_body, shared_orbit, sticker_body_motion
from layer_flow import layer_speed
from opening_bilateral import MIN_HAND_SUPPORT, adjudicate, bilateral_bank, bilateral_evidence
from opening_support import contacting_side, registered_role_scores, support_bank, support_scores, supported_candidate
from opening_launch import (confirmed_corner_launch, contact_launch_candidate, earlier_rotation,
                            first_loaded_interval, pad_tracks_layer, layer_moves_one_interval_later, trajectory_scores)
from opening_pair_review import build_pairs, neighboring_motion, pair_features, verify
from joint_crops import load_rgb
from opening_surface_flow import resolve_opposite_hand, sticker_corner_rotation
from sticker_onset import measure, camera_onset
from tip_references import tip_features
from opening_templates import (contact_templates, fit_templates, hand_image, registered_features,
                               registration_image, template_votes)

DIGITS = ('L2', 'L3', 'R2', 'R3')
JOINTS = ((6, 7, 8), (10, 11, 12))


def layout(rgb):
    surface = tip_features(rgb)
    # Emphasize the hand silhouette over the scramble and background.
    small = cv2.resize(surface, (24, 16), interpolation=cv2.INTER_AREA)
    return (small * [1., 1., .25]).astype(np.float32).ravel()


def fit_atlas(records):
    descriptors, landmarks, drivers, groups = [], [], [], []
    for rec in records:
        directory = Path(rec['directory'])
        for row in json.loads((directory/'labels.json').read_text())[::3]:
            rgb = load_rgb(directory/f"{row['frame']:03}.png")
            xy = [[row['hands'][side][j][:2] for j in joints]
                  for side in ('L', 'R') for joints in JOINTS]
            descriptors.append(layout(rgb))
            landmarks.append(np.asarray(xy) / [rgb.shape[1], rgb.shape[0]])
            drivers.append(DIGITS.index(rec['driver']) if rec.get('driver') in DIGITS else -1)
            groups.append(rec['group'])
    return dict(layout=np.asarray(descriptors), joints=np.asarray(landmarks, np.float32),
                driver=np.asarray(drivers), group=np.asarray(groups), **fit_templates(records,DIGITS),
                **contact_templates(records,DIGITS))


def estimate_joints(rgb, atlas, excluded):
    d = np.mean(np.square(atlas['layout'] - layout(rgb)), axis=1)
    if excluded is not None:
        d[atlas['group'] == excluded] = np.inf
    nearest = np.argsort(d)[:5]
    if not np.isfinite(d[nearest]).all():
        raise ValueError('The anatomy atlas needs independent reference images')
    weights = 1 / np.maximum(d[nearest], .00001)**2
    joints = np.average(atlas['joints'][nearest], weights=weights, axis=0)
    reference = []
    for digit in range(4):
        # Difference to the closest competing grip template. Used alongside
        # motion/contact features, with tuning only on held-out validation cameras.
        values = d[atlas['driver'] == digit]
        rivals = d[(atlas['driver'] >= 0) & (atlas['driver'] != digit)]
        reference.append(np.log((rivals.min()+.00001)/(values.min()+.00001)))
    return joints * [rgb.shape[1], rgb.shape[0]], reference


def matched_motion(a, b):
    shared = sorted(a['body'].keys() & b['body'].keys())
    shift = np.zeros(2)
    if shared:
        shift = np.median([np.subtract(b['body'][k], a['body'][k]) for k in shared], axis=0)
    keys = sorted(a['upper'].keys() & b['upper'].keys())
    xy = np.array([a['upper'][k] for k in keys]).reshape(-1, 2)
    motion = np.array([np.subtract(b['upper'][k], a['upper'][k]) for k in keys]).reshape(-1, 2)
    return xy, motion-shift, shift


def observe(directory, atlas, excluded=None, fps=30, *, surface_flow=None, window=None):
    if surface_flow is None:
        surface_flow = atlas.get('surface_flow',False)
    files = sorted(directory.glob('[0-9]*.png'), key=lambda p: int(p.stem))
    if window is not None:
        first, last = window
        files = [path for path in files if first <= int(path.stem) <= last]
        if not files or int(files[0].stem) != first or int(files[-1].stem) != last:
            raise ValueError('Window endpoints must be present and in capture order')
    if not np.isfinite(fps) or fps <= 0 or len(files) < 3:
        raise ValueError('Need a positive capture rate and at least three numbered exposures')
    numbers = [int(p.stem) for p in files]
    if any(b != a+1 for a, b in zip(numbers, numbers[1:])):
        raise ValueError('Missing exposure inside opening clip')
    rows = [dict(frame=n, ptsMs=(n-numbers[0])*1000/fps) for n in numbers]
    repeats = []
    geometry, speeds = measure(rows, directory, 1.1*1000/fps, repeats, keep_tracks=True)
    measured = camera_onset(rows,speeds,numbers[0],1.1*1000/fps,repeats)
    registration, skin_maps, local_layer, neighbor_layer = [], [], [], []
    corner_layer, corner_speeds, sticker_spins, launch_speeds = [], [], [], []
    body_trace = []
    timing, hands, appearances = [], [], []
    old_gray = None
    for i, path in enumerate(files):
        rgb = load_rgb(path)
        appearances.append(hand_image(rgb))
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        skin = tip_features(rgb)[:, :, 0]
        if "contact_images" in atlas:
            registration.append(registration_image(rgb))
            skin_maps.append(cv2.resize(skin,(96,64),interpolation=cv2.INTER_AREA))
        joints, reference = estimate_joints(rgb, atlas, excluded)
        if old_gray is not None:
            if atlas.get('sticker_body_review'):
                body_trace.append(sticker_body_motion(old_rgb, rgb))
            pitch = max(1, geometry[i-1]['pitch'])
            centers, vectors, shift = matched_motion(geometry[i-1], geometry[i])
            scale = [96/gray.shape[1],64/gray.shape[0]]
            if atlas.get('launch_review'):
                launch_speeds.append(layer_speed(old_rgb, rgb))
            if surface_flow:
                tracked_layer, corner_speed, spin = sticker_corner_rotation(old_rgb, rgb, geometry[i-1], geometry[i], scale)
                corner_layer.append(tracked_layer)
                corner_speeds.append(corner_speed)
                sticker_spins.append(spin)
            neighbor_layer.append(neighboring_motion(geometry[i-1]['observedStickerCenters'],
                                                  geometry[i]['observedStickerCenters'],scale,pitch*np.mean(scale)))
            local_layer.append((centers*scale,vectors*scale,shift*scale,pitch*np.mean(scale)))
            speed = np.linalg.norm(vectors, axis=1)/pitch
            quantiles = np.percentile(speed, [25, 50, 75, 90]) if len(speed) else np.zeros(4)
            timing.append([*quantiles, len(speed), len(geometry[i]['body']),
                           speeds[i-1] or 0., np.sum(speed > .06), np.linalg.norm(shift)/pitch])
            tracked, status, _ = cv2.calcOpticalFlowPyrLK(
                old_gray, gray, old_joints.reshape(-1,1,2).astype(np.float32), None)
            tracked = tracked.reshape(4,3,2)
            status = status.reshape(4,3).astype(bool)
            digit_rows = []
            for d in range(4):
                root, distal, tip = old_joints[d]
                pad = .75*tip + .25*distal
                # Only keep flow actually supported on the hand surface.
                pixel = np.rint(old_joints[d]).astype(int)
                x, y = pixel.T
                inside = (x>=0)&(x<gray.shape[1])&(y>=0)&(y<gray.shape[0])
                visible = np.zeros(3)
                visible[inside] = old_skin[y[inside], x[inside]]
                valid = status[d] & (visible > .22)
                nearby = np.linalg.norm(centers-pad, axis=1)/pitch
                flow = (tracked[d]-old_joints[d]-shift)/pitch
                curl = (np.linalg.norm(tip-root)-np.linalg.norm(joints[d,2]-joints[d,0]))/pitch
                nearest = int(nearby.argmin()) if len(nearby) else None
                vector = vectors[nearest]/pitch if nearest is not None else np.zeros(2)
                motion = np.median(flow[valid],axis=0) if valid.any() else np.zeros(2)
                digit_rows.append([nearby.min() if len(nearby) else 5., *visible, valid.mean(),
                                   np.linalg.norm(motion), np.linalg.norm(motion-vector),
                                   np.dot(motion,vector), curl, old_ref[d], reference[d]])
            hands.append(digit_rows)
        old_rgb = rgb
        old_gray, old_skin, old_joints, old_ref = gray, skin, joints, reference
    corner_start = camera_onset(rows,corner_speeds,numbers[0],1.1*1000/fps,repeats) if surface_flow else None
    return dict(rgb_paths=files, fps=fps, body_trace=body_trace, sticker_spins=sticker_spins, launch_speeds=launch_speeds, corner_layer=corner_layer, corner_start=corner_start, numbers=np.array(numbers), motion=np.asarray(timing), hands=np.asarray(hands), appearances=appearances, atlas=atlas, excluded=excluded,
                registration=registration, skin_maps=skin_maps, local_layer=local_layer, neighbor_layer=neighbor_layer, measured=measured, registered={})


def temporal_motion(obs):
    m = obs['motion']
    offsets = np.arange(-1, 3)
    return m[np.clip(np.arange(len(m))[:,None]+offsets, 0, len(m)-1)].reshape(len(m), -1)


def role_features(obs, start):
    h = obs['hands']
    pre = h[max(0,start-3):start+1].mean(axis=0)
    post = h[start:start+5].mean(axis=0)
    rival = [1,0,3,2]
    appearance = template_votes(obs['appearances'],start,obs['atlas'],obs['excluded'])
    features = np.column_stack((pre, post, post-pre, post-post[rival], appearance, appearance-appearance[rival]))
    if 'contact_images' in obs['atlas']:
        if start not in obs['registered']:
            obs['registered'][start] = registered_features(obs,start)
        evidence = obs['registered'][start]
        features = np.column_stack((features,evidence,evidence-evidence[rival]))
    return features


def forest(x, y):
    cv2.setRNGSeed(1904)
    model = cv2.ml.RTrees_create()
    model.setMaxDepth(7)
    model.setMinSampleCount(3)
    model.setTermCriteria((cv2.TERM_CRITERIA_MAX_ITER, 96, 0))
    if set(y) != {0, 1}:
        raise ValueError('Need both positive and negative examples')
    model.setPriors(np.array([.5,.5],np.float32))
    model.train(np.asarray(x,np.float32),cv2.ml.ROW_SAMPLE,np.asarray(y,np.int32))
    return model


def probability(model, x):
    votes = model.getVotes(np.asarray(x,np.float32), 0)
    pos = np.flatnonzero(votes[0]==1).item()
    return votes[1:,pos] / votes[1:].sum(axis=1)


def event(scores, threshold):
    hits = np.flatnonzero(scores >= threshold)
    return int(hits[0]) if len(hits) else None


def decision(scores, threshold, margin):
    rank = np.argsort(-scores)
    return DIGITS[rank[0]] if scores[rank[0]] >= threshold and scores[rank[0]]-scores[rank[1]] >= margin else None


def finger_scores(model, obs, start):
    scores = probability(model,role_features(obs,start))
    # A familiar pose can identify a digit while it is resting on the cube.
    # Require a nearby moving layer and observed finger surface during launch.
    contact = obs['hands'][start:start+5]
    supported = (contact[:,:,0] < 1.8) & (contact[:,:,4] > 0) & (contact[:,:,5] > .008)
    local = obs.get('registered',{}).get(start)
    verified = supported.any(axis=0)
    if local is not None:
        verified |= local[:,-1] >= .25
    return np.where(verified, scores, 0.)


def fit(train, val, atlas, destination):
    train_groups = {r['group'] for r in train}
    val_groups = {r['group'] for r in val}
    if not train or not val or (train_groups | set(atlas['group'])) & val_groups:
        raise ValueError('Validation recording groups must be held out from training and the atlas')
    for rec in [*train,*val]:
        if rec['driver'] not in (None, *DIGITS) or bool(rec['driver']) != any(rec['moving']):
            raise ValueError('Expected a supported turn or an explicitly labelled no-turn clip')
    obs_train = [observe(Path(r['directory']),atlas,r['group'],surface_flow=False) for r in train]
    x, y, roles, targets = [], [], [], []
    for rec, obs in zip(train,obs_train):
        if len(rec['moving']) != len(obs['motion']):
            raise ValueError('Expected one motion label per exposure pair')
        if not rec.get('roleOnly'):
            x.extend(temporal_motion(obs))
            y.extend(rec['moving'])
        if rec['driver']:
            idx = rec['moving'].index(True)
            for start in range(max(0,idx-1), min(len(obs['hands']),idx+2)):
                roles.extend(role_features(obs,start))
                targets.extend(int(d==rec['driver']) for d in DIGITS)
    locator, finger = forest(x,y), forest(roles,targets)
    samples = []
    for rec in val:
        obs = observe(Path(rec['directory']), atlas,surface_flow=False)
        scores = probability(locator,temporal_motion(obs))
        samples.append((rec,obs,scores))
    # Prefer avoiding false starts, then minimize the distance to the annotated interval.
    def timing_loss(pair):
        threshold, lag = pair
        loss = 0
        for rec,obs,scores in samples:
            idx = event(scores,threshold)
            if rec['driver'] is None:
                loss += 12*(idx is not None)
            else:
                loss += 10 if idx is None else min(10,abs(max(0,idx-lag)-rec['moving'].index(True)))
        return loss
    time_cut, lag = min(((t,k) for t in np.arange(.35,.91,.025) for k in (0,1,2)), key=timing_loss)
    validation = [(finger_scores(finger,obs,rec['moving'].index(True)),rec['driver'])
                  for rec,obs,_ in samples if rec['driver']]
    def risk(pair):
        preds = [(decision(s,*pair),d) for s,d in validation]
        return sum(4 if p and p!=d else int(p is None) for p,d in preds)
    cuts = [(t,m) for t in (.50,.60,.70,.80,.90) for m in (.05,.12,.20,.30)]
    role_cut, margin = min(cuts,key=risk)
    destination.mkdir(parents=True,exist_ok=False)
    locator.save(str(destination/'onset.yml'))
    finger.save(str(destination/'finger.yml'))
    np.savez_compressed(destination/'atlas.npz',**atlas)
    (destination/'policy.json').write_text(json.dumps(dict(onset=time_cut, lag=lag, finger=role_cut, margin=margin, refine_sticker=True)))


class OpeningModel:
    def __init__(self, directory):
        with np.load(directory/'atlas.npz', allow_pickle=False) as data:
            self.atlas = dict(data)
        self.locator = cv2.ml.RTrees_load(str(directory/'onset.yml'))
        self.finger = cv2.ml.RTrees_load(str(directory/'finger.yml'))
        self.policy = json.loads((directory/'policy.json').read_text())
        if self.policy.get('surface_flow'):
            self.atlas['surface_flow'] = True
        if 'launch_review' in self.policy:
            self.atlas['launch_review'] = True
            with np.load(directory/'launch_bank.npz', allow_pickle=False) as data:
                self.launch_bank = dict(data)
        if 'support_review' in self.policy:
            with np.load(directory/'support_bank.npz', allow_pickle=False) as data:
                self.support_bank = dict(data)
        if 'bilateral_review' in self.policy:
            with np.load(directory/'bilateral_bank.npz',allow_pickle=False) as data:
                self.bilateral_bank = dict(data)
        self.placement_bank = None
        if self.policy.get('placement_review'):
            self.atlas['sticker_body_review'] = True
            with np.load(directory/'placement_bank.npz', allow_pickle=False) as data:
                self.placement_bank = dict(data)
        self.pair_bank = None
        if 'previous_pair_review' in self.policy:
            with np.load(directory/'previous_bank.npz',allow_pickle=False) as data:
                self.previous_bank = dict(data)
            self.previous_forest = cv2.ml.RTrees_load(str(directory/'previous_forest.yml'))
        if 'pair_review' in self.policy:
            with np.load(directory/'pair_bank.npz',allow_pickle=False) as data:
                self.pair_bank = dict(data)
            self.pair_forest = cv2.ml.RTrees_load(str(directory/'pair_forest.yml'))

    def predict_window(self, directory, first, last, *, fps, source_video=None, source_roi=None):
        """Score numbered exposures with up to eight preceding frames for context.

        source_roi is the (x, y, width, height) pixel crop of source_video
        that was area-downsampled to produce the input RGB exposures.
        """
        if source_roi is not None and source_video is None:
            raise ValueError('source_roi requires source_video')
        obs = observe(directory, self.atlas, fps=fps, window=(first, last))
        preceding = {}
        for path in directory.glob('[0-9]*.png'):
            number = int(path.stem)
            if first - 8 <= number < first:
                if number in preceding:
                    raise ValueError('Duplicate context exposure')
                preceding[number] = path
        prefix = []
        for number in range(first-1, first-9, -1):
            if number not in preceding:
                break
            prefix.append(preceding[number])
        obs['prefix_paths'] = prefix[::-1]
        result = self.predict(obs)
        if source_video is not None and obs.get('body_trace'):
            result = review_native_slip(obs, result, source_video, source_roi)
            result = review_local_contact(obs, result, source_video, source_roi)
            result = review_sticker_seam(obs, result, source_video, source_roi)
            if (result.get('stickerSeamReview', {}).get('evidence') == 'rotating-face-and-held-side'
                    and result['driver'] is None):
                result['driver'] = self._review_finger(obs, result['onset'])['driver']
            result = review_competing_indices(obs, result, source_video, source_roi)
            result = review_index_patch(obs, result, source_video, source_roi)
            candidate = self._review_registered_digit(obs, result)
            if candidate is not result:
                start = int(np.searchsorted(obs['numbers'], result['onset'][0]))
                context = obs['rgb_paths'][start-1:start+8]
                if native_frames(source_video, source_roi, context):
                    result = candidate
            result = review_pad_departure(obs, result, source_video, source_roi)
            result = review_pickup(obs, result, source_video, source_roi)
            if result['onset'] is None:
                result = review_sticker_exchange(obs, result, source_video, source_roi)
            result = review_pad_launch(obs, result, source_video, source_roi)
            if result['onset'] is None:
                return review_missing_row(obs, result, source_video, source_roi)
            result = self._review_disputed_launch(obs, result, source_video, source_roi)
            result = self._review_classifier_lag(obs, result, source_video, source_roi)
            result = self._review_distal_identity(obs, result)
            classifier_start = event(probability(self.locator, temporal_motion(obs)), self.policy['onset'])
            result = review_face_grid(obs, result, source_video, source_roi, classifier_start, self.policy.get('lag'))
            return review_late_face(obs, result, source_video, source_roi)
        return result

    def predict(self, obs, reference=None):
        original = self._review_finger(obs, reference)
        if reference is not None or 'bilateral_review' not in self.policy:
            return original
        result = self._review_corner_interval(obs, original)
        if result['onset'] is not None:
            start = int(np.searchsorted(obs['numbers'], result['onset'][0]))
            if layer_moves_one_interval_later(obs, start):
                # The finger was scored across loading and release. Keep the actual
                # scoring interval in the trace when refining the timing of that turn.
                result['fingerEvidenceOnset'] = result['onset']
                result['onset'] = obs['numbers'][start + 1:start + 3].tolist()
                result['timingRefinement'] = 'stationary-before-layer-motion'
            elif result['driver'] is not None:
                earlier = first_loaded_interval(obs, start, DIGITS.index(result['driver']), self.pair_bank)
                if earlier is not None:
                    first, evidence = earlier
                    result['fingerEvidenceOnset'] = result['onset']
                    result['onset'] = obs['numbers'][first:first + 2].tolist()
                    result['timingRefinement'] = evidence
        if self.policy.get('placement_review'):
            result = self._review_placement(obs, result)
            result = self._review_sticker_body(obs, result)
            result = precontact_review(obs, result, obs.get('rgb_paths'))
            if obs.get('body_trace') and obs.get('rgb_paths') and result['onset'] and not result['driver']:
                result = review_window_context(obs, result, obs.get('prefix_paths', []))
            if obs.get('body_trace'):
                result = self._review_layer_evidence(obs, result)
                result = review_occluded_contact(obs, result)
                result = review_pad_follow(obs, result)
                result = review_first_slip(obs, result)
                result = review_missing_turn(obs, result)
                result = review_early_contact(obs, result)
        return result

    def _review_layer_evidence(self, obs, result):
        trace = obs['body_trace']
        numbers = obs['numbers']
        interval, driver = result['onset'], result['driver']
        start = len(trace) if interval is None else int(np.searchsorted(numbers,interval[0]))
        if driver is None:
            if interval is not None and shared_orbit(trace,start):
                return dict(onset=None,driver=None,bodyReview=dict(previousOnset=interval,
                            evidence='upper-and-body-reverse-together'))
            if result.get('bodyReview') or (interval is not None and
                    (obs.get('measured') is not None or obs.get('corner_start') is not None)):
                return result
            if (interval is not None and obs.get('rgb_paths') and
                    result.get('bilateralReview',{}).get('hand')==[0.,0.]):
                contact = self._review_launch_contact(obs,result,start)
                if contact is not result:
                    return contact
            first = accelerating_layer(trace)
            evidence = 'accelerating-relative-rotation'
            if first is None and obs.get('rgb_paths'):
                first = interrupted_layer_start(trace,obs['rgb_paths'],start)
                evidence = 'accelerating-upper-stickers'
            if first is None and interval is None and obs.get('rgb_paths'):
                first = short_layer_departure(trace,obs['rgb_paths'])
                evidence = 'relative-motion-before-track-loss'
            if first is None or first>=start:
                return result
            onset = numbers[first:first+2].tolist()
            recovered = dict(onset=onset,driver=None,bodyReview=dict(evidence=evidence))
            if interval is not None:
                recovered['bodyReview']['previousOnset'] = interval
            return review_window_context(obs, recovered, obs.get('prefix_paths', []))

        evidence = result.get('bilateralReview',{})
        hands = evidence.get('hand',[])
        if len(hands)!=2 or evidence.get('finger',{}).get(driver,0)>0:
            return result
        side = DIGITS.index(driver)//2
        anchors = {int(t[0]) for t in (obs.get('corner_start'),obs.get('measured')) if t}
        opposed = hands[1-side]>=MIN_HAND_SUPPORT and hands[side]==0
        # A corner refinement may already have advanced the initial classifier
        # interval. Compare roles across that same preparation/launch boundary.
        prepared = result.get('initialOnset')
        corner_refined = (start>0 and anchors=={interval[0]} and obs.get('corner_start')==interval
                          and prepared==numbers[start-1:start+1].tolist())
        if (not anchors or corner_refined) and obs.get('rgb_paths') and not hands[side]:
            reviewed = self._review_launch_contact(obs,result,start-int(corner_refined))
            if reviewed is not result:
                return reviewed
        if (obs.get('rgb_paths') and 'support_review' in self.policy and interval[0] in anchors
                and (obs.get('measured') is None or obs.get('corner_start') is None)
                and (max(hands)==0 or opposed) and not shared_orbit(trace,start)):
            checked = self._review_contact_side(obs,result,start,hands)
            if checked is not result:
                return checked
            if opposed and obs.get('measured')==interval:
                checked = self._review_opposite_fingers(obs,result,start,evidence['finger'])
                if checked is not result:
                    return checked
        if max(hands)==0:
            if shared_orbit(trace,start):
                return dict(onset=None,driver=None,bodyReview=dict(previousOnset=interval,
                            previousDriver=driver,evidence='upper-and-body-reverse-together'))
            return self._review_unconfirmed_release(obs, result, anchors, start)
        if opposed:
            if obs.get('measured')==interval and obs.get('corner_start')==interval:
                return self._review_opposed_pad(obs,result,start)
            earlier = [f for f in anchors if 0<interval[0]-f<=5]
            if len(earlier)!=1:
                return result
            anchor = earlier[0]
        else:
            paired = result.get('pairReview',{}).get('votes',{})
            rival = DIGITS[2*side + (1-DIGITS.index(driver)%2)]
            if (interval[0] not in anchors or hands[side]<MIN_HAND_SUPPORT or
                    paired.get(rival,0)<.5 or paired.get(rival,0)-paired.get(driver,0)<.25):
                return result
            anchor = interval[0]
        idx = int(np.searchsorted(numbers,anchor))
        if idx<2:
            return result
        # With a disputed same-hand label, both preparations must identify
        # the rival. With an opposed hand, also confirm it at the sticker onset.
        indices = (idx-1,idx) if opposed else (idx-2,idx-1)
        candidates = []
        for i in indices:
            check = self._review_finger(obs,numbers[i:i+2].tolist())
            digit = check['driver']
            if not digit or digit==driver or ((digit[0]!=driver[0]) != opposed):
                return result
            confirmed = check.get('bilateralReview',{}).get('finger',{}).get(digit,0)
            if confirmed < self.policy['bilateral_review']['finger_cut']:
                return result
            candidates.append(digit)
        if candidates[0]!=candidates[1]:
            return result
        return dict(result,onset=numbers[idx:idx+2].tolist(),driver=candidates[0],
                    approachReview=dict(previousOnset=interval,previousDriver=driver,
                                        evidenceFrames=[int(numbers[i]) for i in indices]))

    def _review_launch_contact(self, obs, result, start):
        """Verify a disputed first finger across the classifier’s preparation and release."""
        paths = obs['rgb_paths']
        if start<2 or start+6>=len(paths):
            return result
        sample = paths[start-1:start+7]
        frames = [load_rgb(path) for path in sample]
        travel = [upper_travel(a,b) for a,b in zip(frames[:4],frames[1:5])]
        if any(x is None or not np.isfinite(x) for x in travel):
            return result
        quiet,initial,release,following = travel
        if quiet>.02 or release<.035 or following<1.2*release:
            return result
        if initial>.02 and release>1.4*initial and obs.get('corner_start') is None:
            contact = cross_hand_contact(sample,frames,result['driver'])
            if contact is not None:
                digit,early,late = contact
                return dict(result,driver=digit,trackedReleaseReview=dict(
                    previousDriver=result['driver'],contactFrames=[int(sample[i].stem) for i in (early,late)]))
            return result
        if initial>.02 or not result['driver'] or 'support_review' not in self.policy or start+7>=len(paths):
            return result
        # Body-relative motion first persists one interval after the classifier.
        # RGB role templates compare the distal surfaces of both neighboring digits.
        old = DIGITS.index(result['driver'])
        rival = old ^ 1
        threshold = self.policy['support_review']['threshold']
        onset = obs['numbers'][start+1:start+3].tolist()
        for i,inverted,reflected in ((start,True,False),(start+1,True,False),
                                     (start+1,False,True),
                                     (start+1,False,False),(start+2,False,False)):
            scores = registered_role_scores(obs,i,self.support_bank,inverted=inverted,reflected=reflected)
            margin = scores[rival]-np.delete(scores,rival).max()
            if i==start and obs.get('corner_start')==onset:
                # Before a confirmed corner departure the pads may still
                # overlap. Require a unique nomination and verify its full
                # margin on all release comparisons below.
                if scores[rival]<threshold or margin<=0:
                    return result
            elif margin<threshold:
                return result
        if not self._neighbor_at_rim(frames[:3],obs,old,rival):
            return result
        return dict(result,driver=DIGITS[rival],onset=onset,
                    adjacentPadReview=dict(previousDriver=result['driver'],previousOnset=result['onset']))

    def _neighbor_at_rim(self, frames, obs, first, second):
        gray = [cv2.cvtColor(frame,cv2.COLOR_RGB2GRAY) for frame in frames]
        poses = [estimate_joints(frame,self.atlas,obs.get('excluded'))[0][[first,second]] for frame in frames]
        scale = np.median(np.linalg.norm(np.diff(poses[-1],axis=1),axis=2))
        if scale<1 or np.linalg.norm(poses[-1][0,1]-poses[-1][1,1])<.5*scale:
            return False
        for i,(a,b) in enumerate(zip(poses,poses[1:])):
            good = tracked_joints(gray[i],gray[i+1],a,b,.5*scale)
            good &= tracked_joints(gray[i+1],gray[i],b,a,.5*scale)
            if good.sum(axis=1).min()<2:
                return False
        # The landed pad must border saturated sticker material. Skin alone can
        # move just as strongly when both fingers follow a hand repositioning.
        hue,sat,val = cv2.cvtColor(frames[-1],cv2.COLOR_RGB2HSV).transpose(2,0,1)
        color = (val>38)&(sat>85)&(((hue>34)&(hue<145)) | (sat>155))
        pad = .75*poses[-1][1,2]+.25*poses[-1][1,1]
        sticker = cv2.erode(np.uint8(color & (tip_features(frames[-1])[:,:,0]<.22)),
                            np.ones((3,3),np.uint8))
        y,x = np.nonzero(sticker)
        return np.count_nonzero(np.hypot(x-pad[0],y-pad[1])<scale)>=4

    def _review_opposite_fingers(self, obs, result, start, finger_scores):
        """Use the opposed hand's distal motion to distinguish its two possible drivers."""
        if start<1 or start+7>=len(obs['registration']):
            return result
        previous = DIGITS.index(result['driver'])
        side = 1 - previous//2
        candidates = [i for i in (2*side,2*side+1) if finger_scores.get(DIGITS[i],0)>0]
        if len(candidates)!=1:
            return result
        digit, = candidates
        frames = [load_rgb(f) for f in obs['rgb_paths'][start-1:start+3]]
        travel = [upper_travel(a,b) for a,b in zip(frames,frames[1:])]
        if any(t is None or not np.isfinite(t) for t in travel):
            return result
        quiet,launch,following = travel
        if quiet>.02 or launch<.035 or following<launch:
            return result
        # Compare the two digits of the physically supported hand. The other
        # hand is checked separately at the contact site in the original image.
        threshold = self.policy['support_review']['threshold']
        margins = []
        for reflected in (False,True):
            scores = [registered_role_scores(obs,i,self.support_bank,reflected=reflected)
                      for i in (start-1,start,start+1)]
            margins.append([row[digit]-row[digit^1] for row in scores])
        if (max(row[0] for row in margins)<threshold or
                max(min(row[1:]) for row in margins)<threshold or
                min(min(row) for row in margins)<=-threshold):
            return result
        if not self._pad_follows_onset(obs,start,previous,digit,frames[:3]):
            return result
        return dict(result,driver=DIGITS[digit],oppositeFingerReview=dict(
                    previousDriver=result['driver'],evidenceFrames=obs['numbers'][start-1:start+3].tolist()))

    def _review_contact_side(self, obs, result, start, hands):
        """Check a disputed hand against reflected role templates and local skin/sticker flow."""
        if start<1 or start+6>=len(obs['registration']):
            return result
        previous = DIGITS.index(result['driver'])
        digit = previous ^ 2
        threshold = self.policy['support_review']['threshold']
        def sustained(reflected):
            for i in (start-1,start):
                scores = support_scores(obs,i,self.support_bank,reflected=reflected)
                if scores[digit]-np.delete(scores,digit).max()<threshold:
                    return False
            return True
        if not sustained(True) or (hands[digit//2]<MIN_HAND_SUPPORT and not sustained(False)):
            return result
        frames = [load_rgb(f) for f in obs['rgb_paths'][start-1:start+2]]
        if not self._pad_follows_onset(obs,start,previous,digit,frames):
            return result
        return dict(result,driver=DIGITS[digit],contactSideReview=dict(
            previousDriver=result['driver'],evidenceFrames=obs['numbers'][start-1:start+2].tolist()))

    def _pad_follows_onset(self, obs, start, previous, digit, frames):
        size = np.array(frames[0].shape[1::-1])
        layer = obs['corner_layer'][start]
        if not len(layer[0]):
            layer = obs['local_layer'][start]
        witnesses = set()
        for inverted in (False,True):
            poses = []
            for frame in frames:
                image = frame[::-1,::-1].copy() if inverted else frame
                joints,_ = estimate_joints(image,self.atlas,obs.get('excluded'))
                poses.append(size-1-joints if inverted else joints)
            contact = contacting_side(frames,np.asarray(poses),layer,(previous,digit))
            if contact is not None:
                witnesses.add(contact)
        return witnesses=={digit}

    def _review_opposed_pad(self, obs, result, start):
        """Recheck a disputed side at an onset independently located by both sticker detectors."""
        if start<1 or start+2>=len(obs['motion']):
            return result
        previous = DIGITS.index(result['driver'])
        scores = np.array([support_scores(obs,i,self.support_bank) for i in (start-1,start)])
        digit = int(scores[0].argmax())
        if digit//2==previous//2:
            return result
        lead = scores[:,digit]-np.delete(scores,digit,axis=1).max(axis=1)
        if min(lead)<self.policy['support_review']['threshold']:
            return result
        # Both neighboring fingers may touch at launch. Confirm that the
        # candidate stays on the layer after the neighboring pad ceases to follow.
        if not all(pad_tracks_layer(obs,i,digit,self.pair_bank) for i in (start,start+2)):
            return result
        if (pad_tracks_layer(obs,start,previous,self.pair_bank)
                or pad_tracks_layer(obs,start+2,digit^1,self.pair_bank)):
            return result
        return dict(result,driver=DIGITS[digit],opposedPadReview=dict(
                    previousDriver=result['driver'],evidenceFrames=obs['numbers'][start-1:start+4].tolist()))

    def _review_unconfirmed_release(self, obs, result, anchors, start):
        # A finger seen well into the turn may only be receiving the layer.
        # Check that the independent earlier boundary is a physical launch.
        paired = result.get('pairReview',{}).get('votes',{})
        if len(anchors)!=1 or not paired or max(paired.values())>=.5:
            return result
        first = int(np.searchsorted(obs['numbers'],next(iter(anchors))))
        if first<3 or not 3<=start-first<=6:
            return result
        trace = obs['body_trace']
        if any(row is None or row[2]>.02 for row in trace[first-3:first]):
            return result
        follow = [row for row in trace[first+1:start+1] if row is not None]
        if not any(abs(a-b)>2 and r>.08 and abs(b)<.5*abs(a) for a,b,r,_ in follow):
            return result
        paths = obs['rgb_paths']
        travel = upper_travel(load_rgb(paths[first]),load_rgb(paths[first+1]))
        if travel is None or travel<.08:
            return result
        onset = obs['numbers'][first:first+2].tolist()
        check = self._review_finger(obs,onset)
        votes = check.get('pairReview',{}).get('votes',{})
        hands = check.get('bilateralReview',{}).get('hand')
        if not votes or max(votes.values())>=.25 or hands!=[0.,0.]:
            return result
        return dict(onset=onset,driver=None,approachReview=dict(previousOnset=result['onset'],
                    previousDriver=result['driver'],evidence='layer-moved-before-unconfirmed-contact'))

    def _review_sticker_body(self, obs, result):
        trace = obs.get('body_trace')
        if not trace:
            return result
        previous = result['onset']
        if previous is not None:
            start = int(np.searchsorted(obs['numbers'], previous[0]))
            if not follows_body(trace, start):
                return result
        start = differential_start(trace)
        if start is None and previous is None:
            return result
        evidence_index = start if start is not None else int(np.searchsorted(obs['numbers'], previous[0]))
        upper, body, residual, travel = trace[evidence_index]
        review = dict(previousOnset=previous, previousDriver=result['driver'],
                      upperDegrees=upper, bodyDegrees=body, relativeStickerPitches=residual,
                      imageTravelPitches=travel)
        if start is None:
            return dict(onset=None, driver=None, bodyReview=dict(review, evidence='common-motion'))
        interval = obs['numbers'][start:start+2].tolist()
        candidate = self._review_finger(obs, interval)
        placed = placed_driver(obs, start, self.placement_bank, self.bilateral_bank)
        if placed is not None:
            candidate['driver'] = placed
        candidate['bodyReview'] = dict(review, evidence='relative-sticker-motion')
        return candidate

    def _review_placement(self, obs, result):
        interval = result['onset']
        measured = obs.get('measured')
        candidate = interval
        needs_finger = False
        if interval is None:
            first = sustained_relative_start(obs['launch_speeds'])
            if first is None:
                first = sparse_relative_start(obs['launch_speeds'])
                if first is None:
                    return result
                needs_finger = True
            candidate = obs['numbers'][first:first+2].tolist()
        elif measured and measured == obs.get('corner_start') and 1 < interval[0]-measured[0] <= 3:
            candidate = measured
        elif not measured and not obs.get('corner_start') and not result.get('timingRefinement'):
            release = local_release(obs, int(np.searchsorted(obs['numbers'], interval[0])))
            if release is not None:
                candidate = obs['numbers'][release:release+2].tolist()

        start = int(np.searchsorted(obs['numbers'], candidate[0]))
        digit = placed_driver(obs, start, self.placement_bank, self.bilateral_bank)
        if digit is None and (interval is not None or needs_finger):
            return result
        if digit == result['driver'] and interval == candidate:
            return result
        return dict(result, onset=candidate, driver=digit, placementReview=dict(
            previousDriver=result['driver'], previousOnset=interval,
            timing='body-relative-motion' if interval is None else
                   'relative-sticker-release' if interval != candidate else 'original'))

    def _review_corner_interval(self, obs, original):
        start = contact_launch_candidate(obs, original['onset'])
        if start is None:
            return original

        candidate = self._review_finger(obs, obs['corner_start'])
        digit = candidate['driver']
        if digit is None:
            return original
        # A pose can look plausible on either side of the transition. Require
        # more finger-specific motion than at the competing time or other digits.
        scores = candidate['bilateralReview']['finger']
        competing = max(score for d, score in scores.items() if d != digit)
        previous = original.get('bilateralReview', {}).get('finger', {})
        if scores[digit] - max(competing, max(previous.values(), default=0.)) < self.policy['bilateral_review']['finger_cut']:
            return original
        # Same-window pad motion needs support from two reference camera
        # placements. A neighbor's contact or a vote at another onset is insufficient.
        contact = pair_features(obs, start, self.pair_bank)[DIGITS.index(digit), -3]
        if contact < .75:
            return original
        candidate.update(initialOnset=original['onset'], onsetSource='corner-pad-contact',
                         onsetReview=dict(initialDriver=original['driver'], padSupport=float(contact)))
        return candidate

    def _review_distal_identity(self, obs, result):
        """Verify the active hand and distal movement at physical layer departure."""
        if (
            not result.get("driver")
            or not result.get("onset")
            or result.keys() - {"onset", "driver", "votes", "previousReview", "pairReview", "bilateralReview"}
            or "support_review" not in self.policy
            or "bilateral_review" not in self.policy
        ):
            return result
        index = int(np.searchsorted(obs["numbers"], result["onset"][0]))
        trace = obs["body_trace"]
        paired = result.get("pairReview", {}).get("votes", {})
        previous = result.get("previousReview", {}).get("votes", {})
        measured = obs.get("measured") == result["onset"]
        # A bilateral vote may follow the hand that braces the cube after
        # contact. Compare the distal tracks before and at measured departure.
        initial = result.get("pairReview", {}).get("initial")
        if (measured and initial in DIGITS and initial[0] != result["driver"][0]
                and result.get("pairReview", {}).get("status") == "base-confident"
                and result.get("bilateralReview", {}).get("initial") == initial
                and result.get("votes", {}).get(initial, 0) >= 0.85 and index > 0
                and index + 7 < len(obs["numbers"])):
            digit = DIGITS.index(initial)
            for frame, reflected in ((index - 1, False), (index - 1, True), (index, True)):
                roles = registered_role_scores(obs, frame, self.support_bank, reflected=reflected)
                if roles[digit] - np.delete(roles, digit).max() < 0.08:
                    break
            else:
                return dict(result, driver=initial, distalReview=dict(
                    previousDriver=result["driver"], evidence="precontact-distal-track-on-measured-layer"))
        if measured:
            starts = [index]
        else:
            starts = []
            for i in range(max(2, index - 3), min(len(trace) - 2, index + 2)):
                phase = trace[i - 2 : i + 2]
                if (
                    all(row is not None for row in phase)
                    and max(max(row[2:]) for row in phase[:2]) < 0.028
                    and phase[2][2] >= 0.032
                    and phase[3][2] > 1.25 * phase[2][2]
                    and phase[2][3] > 0.08
                ):
                    starts.append(i)
        if len(starts) != 1:
            return result
        start = starts[0]
        if start < 1 or start + 7 >= len(obs["numbers"]):
            return result
        anchor = start - 1 if measured else start
        hand, _ = bilateral_evidence(obs, anchor, self.bilateral_bank)
        following, _ = bilateral_evidence(obs, anchor + 1, self.bilateral_bank)
        side = int(np.argmax(hand[::2]))
        if (
            min(hand[2 * side], following[2 * side]) < 0.62
            or max(hand[2 * (1 - side)], following[2 * (1 - side)]) != 0
        ):
            return result
        roles = registered_role_scores(obs, anchor, self.support_bank)
        digit = int(np.argmax(roles))
        rival = DIGITS[digit]
        if (
            digit // 2 != side
            or rival == result["driver"]
            or roles[digit] - np.delete(roles, digit).max() < 0.11
        ):
            return result
        opposite = rival[0] != result["driver"][0]
        if measured:
            if opposite:
                mirror = registered_role_scores(obs, start, self.support_bank, reflected=True)
                if (
                    mirror[digit] - np.delete(mirror, digit).max() < 0.012
                    or not paired
                    or max(paired, key=paired.get)[0] != rival[0]
                ):
                    return result
            elif (
                not previous
                or max(previous, key=previous.get) != rival
                or previous[rival] - previous[result["driver"]] < 0.10
            ):
                return result
        else:
            mirror_frame = start + 1 if opposite else start
            mirror = registered_role_scores(obs, mirror_frame, self.support_bank, reflected=True)
            if mirror[digit] - np.delete(mirror, digit).max() < 0.04:
                return result
            if opposite:
                if paired.get(rival, 0) - paired.get(result["driver"], 0) < 0.30:
                    return result
            else:
                prep = registered_role_scores(obs, start - 1, self.support_bank)
                if prep[digit] - np.delete(prep, digit).max() < 0.10:
                    return result
        return dict(
            result,
            onset=obs["numbers"][start : start + 2].tolist(),
            driver=rival,
            distalReview=dict(
                previousOnset=result["onset"],
                previousDriver=result["driver"],
                evidence="registered-distal-motion-on-active-hand",
            ),
        )

    def _review_classifier_lag(self, obs, result, source, roi):
        """Undo a one-frame classifier offset when both scales see a quiet interval."""
        if result.keys() - {'onset', 'driver', 'votes', 'previousReview', 'pairReview', 'bilateralReview'}:
            return result
        if self.policy.get('lag') != 1 or obs.get('measured') or not result.get('onset'):
            return result
        index = int(np.searchsorted(obs['numbers'], result['onset'][0]))
        trace = obs['body_trace'][index-1:index+3]
        if len(trace) != 4 or any(row is None or max(row[2:]) > .023 for row in trace[:2]):
            return result
        votes = probability(self.locator, temporal_motion(obs))
        if event(votes, self.policy['onset']) != index+1:
            return result
        frames = native_frames(source, roi, obs['rgb_paths'][index-1:index+4])
        if len(frames) != 5:
            return result
        actual = [sticker_body_motion(a[:, :, ::-1].copy(), b[:, :, ::-1].copy())
                  for a, b in zip(frames, frames[1:])]
        if any(row is None or max(row[2:]) > .023 for row in actual[:2]):
            return result
        departure = [max((r[2] for r in pair if r is not None), default=0.)
                     for pair in zip(trace[2:], actual[2:])]
        if departure[0] < .04 or departure[1] < .055:
            return result
        corrected = dict(result, onset=obs['numbers'][index+1:index+3].tolist(),
                         fingerEvidenceOnset=result['onset'], timingRefinement='quiet-before-classifier-departure')
        votes = result.get('pairReview', {}).get('votes', {})
        hand = result.get('bilateralReview', {}).get('hand')
        if votes and result['driver'] and hand == [0., 0.]:
            rival = max(votes, key=votes.get)
            if rival[0] != result['driver'][0] and votes[rival]-votes[result['driver']] > .15:
                digit = DIGITS.index(rival)
                for frame in (index-1, index):
                    for reflected in (False, True):
                        roles = registered_role_scores(obs, frame, self.support_bank, reflected=reflected)
                        if roles[digit]-np.delete(roles, digit).max() < .075:
                            return corrected
                corrected.update(driver=rival, registeredDigitReview=dict(previousDriver=result['driver'],
                                 evidence='paired-vote-and-preparation-in-both-views'))
        return corrected

    def _review_disputed_launch(self, obs, result, source, roi):
        votes = result.get('pairReview', {}).get('votes', {})
        driver = result['driver']
        if (not driver or not votes or 'support_review' not in self.policy or
                result.keys() - {'onset', 'driver', 'votes', 'previousReview', 'pairReview', 'bilateralReview'}):
            return result
        rival = max(votes, key=votes.get)
        if rival[0] == driver[0] or votes[rival] < .65 or votes[rival]-votes[driver] < .45:
            return result
        start = int(np.searchsorted(obs['numbers'], result['onset'][0]))
        if start < 1 or start+3 >= len(obs['numbers']):
            return result
        quiet = obs['body_trace'][start]
        if quiet is None or max(quiet[2:]) > .025:
            return result
        digit = DIGITS.index(rival)
        for i in (start-1, start):
            for reflected in (False, True):
                scores = registered_role_scores(obs, i, self.support_bank, reflected=reflected)
                if scores[digit]-np.delete(scores, digit).max() < .08:
                    return result
        hit = review_sticker_exchange(obs, result, source, roi, disputed_frame=result['onset'][1])
        if hit is result:
            return result
        hit['driver'] = rival
        hit['stickerExchange'].update(previousDriver=driver, previousOnset=result['onset'],
                                      fingerEvidence='paired-votes-and-registered-prestroke-motion')
        return hit

    def _review_preparation_digit(self, obs, result, start):
        """Verify a launch one interval after an unsupported adjacent-digit prediction."""
        trace = obs.get('body_trace', ())[start-1:start+3]
        speeds = obs.get('launch_speeds', ())[start:start+3]
        if len(trace) != 4 or len(speeds) != 3 or any(row is None for row in trace) or any(s is None for s in speeds):
            return result
        residual = [row[2] for row in trace]
        if max(residual[:2]) > .015 or speeds[0] > .02 or min(speeds[1:]) < .03:
            return result
        if residual[2] < .035 or residual[3] <= residual[2]:
            return result
        adjacent = DIGITS.index(result['driver']) ^ 1
        for frame, margin in ((start, .08), (start+2, .05)):
            for reflected in (False, True):
                scores = registered_role_scores(obs, frame, self.support_bank, reflected=reflected)
                if scores[adjacent]-np.delete(scores, adjacent).max() < margin:
                    return result
        hand, _ = bilateral_evidence(obs, start+1, self.bilateral_bank)
        if hand[adjacent] < .75 or hand[adjacent ^ 2] != 0:
            return result
        return dict(result, onset=obs['numbers'][start+1:start+3].tolist(), driver=DIGITS[adjacent],
                    registeredDigitReview=dict(previousDriver=result['driver'], previousOnset=result['onset'],
                                               evidence='registered-digit-across-layer-departure'))

    def _review_registered_digit(self, obs, result):
        """Resolve competing digit votes at an already detected turn."""
        if not result.get('onset') or result.keys() - {
                'onset', 'driver', 'votes', 'previousReview', 'pairReview', 'bilateralReview'}:
            return result
        pair = result.get('pairReview', {})
        bilateral = result.get('bilateralReview', {})
        if 'hand' not in bilateral or 'support_review' not in self.policy:
            return result
        index = int(np.searchsorted(obs['numbers'], result['onset'][0]))
        if index < 1 or index+7 >= len(obs['numbers']):
            return result
        driver = result['driver']
        initial = bilateral['initial']
        hands = bilateral['hand']
        anchors = obs.get('measured') == obs.get('corner_start') == result['onset']
        if (initial and driver and initial[0] != driver[0] and anchors and pair.get('status') == 'base-confident'
                and 'previous_pair_review' in self.policy):
            # An opposite-hand template can register the bracing hand. Verify
            # the original role across preparation and launch with two forests.
            digit = DIGITS.index(initial)
            for start in (index-1, index, index+1):
                scores = finger_scores(self.finger, obs, start)
                previous, _ = paired_votes(obs, start, self.previous_bank, self.previous_forest, scores)
                if min(scores[digit], previous[digit]) < .80:
                    return result
            return dict(result, driver=initial, registeredDigitReview=dict(
                previousDriver=driver, evidence='sustained-paired-identity'))
        if (driver and pair.get('status') == 'base-confident' and not any(hands)
                and not any(bilateral['finger'].values()) and not obs.get('measured') and not obs.get('corner_start')):
            corrected = self._review_preparation_digit(obs, result, index)
            if corrected is not result:
                return corrected
        votes = pair.get('votes', {})
        if driver and votes and max(hands) >= .75 and min(hands) == 0 and not any(bilateral['finger'].values()):
            hand = int(np.argmax(hands))
            rival = max(votes, key=votes.get)
            if DIGITS.index(driver)//2 != hand and DIGITS.index(rival)//2 == hand and anchors:
                # Confirm the rival's contact identity before the classifier's launch peak.
                if votes[rival] >= .65 and votes[rival]-votes[driver] >= .45:
                    before = self._review_finger(obs, obs['numbers'][index-1:index+1])
                    prior = before.get('pairReview', {}).get('votes', {})
                    if prior.get(rival, 0) >= .65 and pair.get('surfaceSupport', {}).get(rival, 0) >= .75:
                        return dict(result, driver=rival, registeredDigitReview=dict(
                            previousDriver=driver, evidence='paired-contact-on-active-hand'))
            if DIGITS.index(driver)//2 == hand and max(votes.values()) < .40:
                adjacent = DIGITS.index(driver)^1
                for frame in (index-1, index):
                    for reflected in (False, True):
                        scores = registered_role_scores(obs, frame, self.support_bank, reflected=reflected)
                        if scores[adjacent]-np.delete(scores, adjacent).max() < .08:
                            return result
                return dict(result, driver=DIGITS[adjacent], registeredDigitReview=dict(
                    previousDriver=driver, evidence='active-hand-and-prestroke-digit-motion'))
        motion = pair.get('supportMotion', {})
        if driver is None and anchors and motion.get('candidate'):
            rival = motion['candidate']
            digit = DIGITS.index(rival)
            previous = result.get('previousReview', {}).get('votes', {})
            if (hands[digit//2] < .7 or hands[1-digit//2] > 0 or motion['advantage'] <= 0
                    or max(previous, key=previous.get, default=None) != rival):
                return result
        elif driver and not any(hands) and pair.get('surfaceSupport') and not any(bilateral['finger'].values()):
            digit = DIGITS.index(driver)^1
            if max(pair['surfaceSupport'][DIGITS[j]] for j in (digit, digit^1)) >= .25:
                return result
        else:
            return result
        # Compare the adjacent digits on the same hand. Both camera orientations
        # must see a sustained advantage for the rival around the selected onset.
        for reflected in (False, True):
            scores = [registered_role_scores(obs, start, self.support_bank, reflected=reflected)
                      for start in (index-1, index)]
            margins = [row[digit]-row[digit^1] for row in scores]
            if min(margins) <= 0 or max(margins) < .07 or (driver and min(margins) < .05):
                return result
        return dict(result, driver=DIGITS[digit], registeredDigitReview=dict(
            previousDriver=driver, evidence='adjacent-digit-motion'))

    def _review_finger(self, obs, reference):
        result = self._with_support(obs,reference)
        if 'bilateral_review' in self.policy and result['onset'] is not None:
            start = int(np.searchsorted(obs['numbers'],result['onset'][0]))
            hands,digits = bilateral_evidence(obs,start,self.bilateral_bank)
            initial = result['driver']
            result['driver'] = adjudicate(initial,hands,digits,**self.policy['bilateral_review'])
            result['bilateralReview'] = dict(initial=initial, hand=hands[::2].tolist(),
                                              finger=dict(zip(DIGITS,digits.tolist())))
        return result

    def _with_support(self, obs, reference):
        result = self._predict(obs,reference)
        review = result.get('pairReview',{})
        if ('support_review' not in self.policy or result['driver'] is not None
                or 'votes' not in review or 'disputed' in review):
            return result
        start = int(np.searchsorted(obs['numbers'],result['onset'][0]))
        votes = np.array([review['votes'][digit] for digit in DIGITS])
        digit,strength = supported_candidate(obs,start,self.support_bank,votes)
        review['supportMotion'] = dict(candidate=digit, advantage=strength)
        if digit and strength >= self.policy['support_review']['threshold']:
            result['driver'] = digit
        return result

    def _predict(self, obs, reference=None):
        numbers = obs['numbers']
        recovered_launch = False
        if reference is None:
            timing_votes = probability(self.locator,temporal_motion(obs))
            start = event(timing_votes, self.policy['onset'])
            if start is not None:
                start = max(0,start-self.policy['lag'])
                measured = obs.get('measured')
                if self.policy.get('refine_sticker') and measured and abs(measured[0]-numbers[start]) <= 1:
                    start = int(np.searchsorted(numbers,measured[0]))
            elif self.policy.get('surface_flow') and obs.get('corner_start') is not None:
                candidate = int(np.searchsorted(numbers,obs['corner_start'][0]))
                nearby = timing_votes[max(0,candidate-1):candidate+4]
                if np.max(nearby) >= .5*self.policy['onset']:
                    start = candidate
                elif 'launch_review' in self.policy and confirmed_corner_launch(obs, candidate):
                    start = candidate
                    recovered_launch = True
        else:
            pairs = list(zip(numbers.tolist(),numbers[1:].tolist()))
            start = pairs.index(tuple(reference))
        if start is None:
            return dict(onset=None, driver=None)
        scores = finger_scores(self.finger,obs,start)
        driver = decision(scores,self.policy['finger'],self.policy['margin'])
        result = dict(onset=numbers[start:start+2].tolist(),driver=driver,votes=dict(zip(DIGITS,scores.tolist())))
        if recovered_launch:
            result['onsetSource'] = 'sustained-sticker-rotation'
        if self.policy.get('pair_review'):
            if driver is not None and scores[DIGITS.index(driver)] >= .80:
                result['pairReview'] = dict(initial=driver,status='base-confident')
                return result
            previous_votes = None
            if 'previous_pair_review' in self.policy:
                previous_votes, previous_surface = paired_votes(obs,start,self.previous_bank,self.previous_forest,scores)
                driver = verify(driver,scores,previous_votes,previous_surface,**self.policy['previous_pair_review'])
                result['previousReview'] = dict(driver=driver,votes=dict(zip(DIGITS,previous_votes.tolist())))
            paired, surface = paired_votes(obs,start,self.pair_bank,self.pair_forest,scores)
            result['driver'] = verify(driver,scores,paired,surface,previous_votes=previous_votes,**self.policy['pair_review'])
            result['pairReview'] = dict(votes=dict(zip(DIGITS,paired.tolist())),
                                        surfaceSupport=dict(zip(DIGITS,surface.tolist())), initial=driver)
            arbitration = obs.get('surface_ballots',{}).get(start)
            if self.policy.get('surface_flow') and arbitration is not None:
                cuts = self.policy['pair_review']
                def confirm_trajectory(candidate):
                    scores = launch_agreement(obs['registration'], start, self.pair_bank, self.launch_bank)
                    evidence = float(scores[candidate])
                    result['pairReview']['visibleTrajectory'] = evidence
                    return evidence >= self.policy['launch_review']['threshold']

                chosen = resolve_opposite_hand(
                    result['driver'], DIGITS, arbitration, cuts['threshold'], cuts['margin'],
                    occluded_review=confirm_trajectory if 'launch_review' in self.policy else None)
                if chosen != result['driver']:
                    result['pairReview']['disputed'] = result['driver']
                    result['driver'] = chosen
                    return result
        # Only revisit an unresolved automatic boundary. A caller-supplied
        # interval is fixed, and a resolved finger keeps its original timing.
        alternate = obs.get('corner_start')
        if (reference is None and self.policy.get('surface_flow') and result['driver'] is None
                and alternate is not None and 0 < abs(alternate[0]-numbers[start]) <= 1):
            checked = self._predict(obs, reference=alternate)
            digit = checked['driver']
            review = checked.get('pairReview', {})
            if digit and review.get('surfaceSupport', {}).get(digit, 0.) >= .75:
                checked['initialOnset'] = result['onset']
                return checked
        if reference is None and 'launch_review' in self.policy and result['driver'] is None:
            earlier = earlier_rotation(obs, start)
            if earlier is not None:
                checked = self._predict(obs, reference=numbers[earlier:earlier+2])
                digit = checked['driver']
                support = checked.get('pairReview', {}).get('surfaceSupport', {})
                if digit and support.get(digit, 0.) >= .75:
                    checked['initialOnset'] = result['onset']
                    return checked
        return result


def launch_agreement(frames, start, base_bank, launch_bank):
    # A lone alignment may accidentally match a supporting finger. Require
    # both reference sets to confirm the same digit at adjacent alignments.
    aligned = [np.minimum(trajectory_scores(frames, i, base_bank),
                          trajectory_scores(frames, i, launch_bank))
               for i in range(max(0,start-1), min(len(frames)-1,start+2))]
    if len(aligned)<2:
        return np.zeros(4)
    repeated = np.minimum(aligned[:-1],aligned[1:]).max(axis=0)
    peak = np.max(aligned,axis=0)
    # A neighboring alignment can reveal a different finger much more clearly.
    # Such a contradiction invalidates two weak matches within the same turn.
    rival = np.array([np.delete(peak,digit).max() for digit in range(len(DIGITS))])
    return np.where(repeated > rival, repeated, 0.)



def paired_votes(obs, start, bank, verifier, base_scores):
    # An exposure on either side can restore a temporarily occluded finger.
    # Require the same supported digit to receive votes on neighboring alignments.
    stops = range(max(0,start-1),min(len(obs['motion']),start+3))
    scores, supports, witnessed = [], [], []
    for i in stops:
        values = pair_features(obs,i,bank)
        scores.append(probability(verifier,values))
        supports.append(values[:,-1])
        if bank is not None and 'contact_sites' in bank:
            # The last three columns are independent-camera support at the
            # active/adjacent finger, followed by pooled contact support.
            witnessed.append(values[:,-3])
    scores, supports = np.asarray(scores), np.asarray(supports)
    observed = obs.get('corner_start')
    if witnessed and observed is not None and abs(observed[0]-obs['numbers'][start])<=1:
        obs.setdefault('surface_ballots',{})[start] = scores,np.asarray(witnessed)
    supported = (base_scores[None,:]>0) | (supports>=.25)
    masked = np.where(supported,scores,0.)
    if len(masked)<2:
        return np.zeros(4),supports[0]
    return np.minimum(masked[:-1],masked[1:]).max(axis=0), supports.max(axis=0)


def refine(base_path, train, val, destination, *, distal_motion=False, surface_flow=False):
    """Fit the optional paired-surface verifier; retain the base onset and decision weights."""
    distal_motion = distal_motion or surface_flow
    base = OpeningModel(base_path)
    if ('contact_images' not in base.atlas or (base.pair_bank is not None and not distal_motion)
            or 'previous_pair_review' in base.policy):
        raise ValueError('Expected a base opening model with skin and sticker observations')
    groups = {r.get('pairGroup',r['group']) for r in train}
    validation_groups = {r.get('pairGroup',r['group']) for r in val}
    train_paths = {Path(r['directory']).resolve() for r in train}
    training_cameras = {r['group'] for r in train} | set(base.atlas['group'])
    if base.pair_bank is not None:
        training_cameras.update(base.pair_bank['cameras'])
        groups.update(base.pair_bank['groups'])
    if (groups.intersection(validation_groups) or training_cameras.intersection(r['group'] for r in val) or
            any(Path(r['directory']).resolve() in train_paths for r in val)):
        raise ValueError('Hold out validation cameras from paired references')
    bank = build_pairs(train, distal_motion=distal_motion, surface_flow=surface_flow)
    x,y = [],[]
    for rec in train:
        if rec.get('driver') not in DIGITS:
            continue
        group = rec['group']
        obs = observe(Path(rec['directory']),base.atlas, fps=rec.get('fps',30), surface_flow=surface_flow)
        if len(rec['moving']) != len(obs['motion']):
            raise ValueError('Need one movement label per interval')
        idx = rec['moving'].index(True)
        for start in range(max(0,idx-1),min(len(obs['motion']),idx+2)):
            x.extend(pair_features(obs,start,bank,exclude=group))
            y.extend(int(d==rec['driver']) for d in DIGITS)
    verifier = forest(x,y)
    validation = []
    for rec in val:
        obs = observe(Path(rec['directory']),base.atlas,fps=rec.get('fps',30), surface_flow=surface_flow)
        result = base.predict(obs)
        if result['onset'] is None:
            continue
        start = obs['numbers'].tolist().index(result['onset'][0])
        scores = np.array([result['votes'][d] for d in DIGITS])
        paired, surface = paired_votes(obs,start,bank,verifier,scores)
        previous = result.get('pairReview',{}).get('votes')
        previous_votes = None if previous is None else np.array([previous[d] for d in DIGITS])
        validation.append((result['driver'],scores,paired,surface,previous_votes,obs.get('surface_ballots',{}).get(start),rec.get('driver')))
    if not validation:
        raise ValueError('Need detected events to calibrate the surface verifier')
    def cost(cuts):
        predictions = []
        for base_driver, scores, paired, surface, previous, ballots, truth in validation:
            driver = verify(base_driver,scores,paired,surface,*cuts,distal_motion=distal_motion,previous_votes=previous)
            driver = resolve_opposite_hand(driver,DIGITS,ballots,*cuts)
            predictions.append((driver,truth))
        return sum(4 if p is not None and p!=d else int(p is None and d is not None) for p,d in predictions)
    cuts=[(t,m) for t in (.90,.80,.70,.65) for m in (.40,.30,.18)]
    t,m = min(cuts,key=cost)
    if destination.exists():
        raise FileExistsError(destination)
    destination.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as working:
        ready = Path(working)/'model'
        ready.mkdir()
        for name in ('atlas.npz','onset.yml','finger.yml'):
            shutil.copyfile(base_path/name,ready/name)
        verifier.save(str(ready/'pair_forest.yml'))
        np.savez_compressed(ready/'pair_bank.npz',**bank)
        policy = dict(base.policy,pair_review=dict(threshold=t,margin=m))
        if base.pair_bank is not None:
            shutil.copyfile(base_path/'pair_bank.npz', ready/'previous_bank.npz')
            shutil.copyfile(base_path/'pair_forest.yml', ready/'previous_forest.yml')
            policy['previous_pair_review'] = base.policy['pair_review']
        if surface_flow:
            policy['surface_flow'] = True
        if distal_motion:
            policy['pair_review']['distal_motion'] = True
        (ready/'policy.json').write_text(json.dumps(policy))
        ready.rename(destination)


def fit_launch(base_path, train, val, destination):
    """Extend a frozen surface model using matched, held-apart training cameras."""
    base = OpeningModel(base_path)
    if not base.policy.get('surface_flow') or 'launch_review' in base.policy:
        raise ValueError('Expected a surface-flow model without launch review')
    training_cameras = set(base.atlas['group']) | set(base.pair_bank['cameras']) | {r['group'] for r in train}
    train_paths = {Path(r['directory']).resolve() for r in train}
    if any(r['group'] in training_cameras or Path(r['directory']).resolve() in train_paths for r in val):
        raise ValueError('Launch calibration requires independent cameras and clips')
    bank = build_pairs(train, distal_motion=True)
    bank = {key: bank[key] for key in ('images', 'distal_masks', 'cameras')}
    wrong = []
    observed_digits = set()
    for rec in val:
        files = sorted(Path(rec['directory']).glob('[0-9]*.png'), key=lambda f: int(f.stem))
        moving = np.asarray(rec['moving'], dtype=bool)
        if len(moving) != len(files)-1 or bool(moving.any()) != (rec['driver'] in DIGITS):
            raise ValueError('Launch calibration needs aligned motion and driver labels')
        frames = [registration_image(load_rgb(f)) for f in files]
        # Score only windows that could be presented to the second-stage review.
        if moving.any():
            onset = int(np.flatnonzero(moving)[0])
            starts = range(max(0,onset-1), min(len(moving),onset+2))
            observed_digits.add(rec['driver'])
        else:
            starts = range(len(moving)-4)
        for start in starts:
            scores = launch_agreement(frames, start, base.pair_bank, bank)
            wrong.extend(score for digit,score in zip(DIGITS,scores) if digit!=rec['driver'])
    if observed_digits != set(DIGITS):
        raise ValueError('Launch calibration must include all four opening fingers')
    threshold = max(.035, max(wrong)+.02)
    destination.parent.mkdir(parents=True, exist_ok=True)
    if destination.exists():
        raise FileExistsError(destination)
    with tempfile.TemporaryDirectory(dir=destination.parent) as working:
        ready = Path(working)/'model'
        shutil.copytree(base_path,ready)
        np.savez_compressed(ready/'launch_bank.npz',**bank)
        policy = dict(base.policy, launch_review=dict(threshold=threshold))
        (ready/'policy.json').write_text(json.dumps(policy))
        ready.rename(destination)


def fit_support(base_path, train, val, destination):
    """Calibrate paired finger motion on cameras held apart from both reference banks."""
    base = OpeningModel(base_path)
    if 'launch_review' not in base.policy or 'support_review' in base.policy:
        raise ValueError('Expected an opening model with launch review')
    if destination.exists():
        raise FileExistsError(destination)
    used = set(base.atlas['group']) | set(base.pair_bank['cameras']) | set(base.launch_bank['cameras'])
    used.update(r['group'] for r in train)
    paths = {Path(r['directory']).resolve() for r in train}
    if any(r['group'] in used or Path(r['directory']).resolve() in paths for r in val):
        raise ValueError('Support calibration needs independent cameras and clips')
    bank = support_bank(train,base.atlas,observe)
    incorrect = [0.]
    tested = set()
    for r in val:
        obs = observe(Path(r['directory']),base.atlas,fps=r.get('fps',30))
        moving = np.asarray(r['moving'],dtype=bool)
        if len(moving)!=len(obs['motion']) or bool(moving.any())!=(r['driver'] in DIGITS):
            raise ValueError('Unaligned support calibration labels')
        automatic = base.predict(obs)['onset']
        starts = set()
        if automatic:
            starts.add(int(np.searchsorted(obs['numbers'],automatic[0])))
        if moving.any():
            start = int(np.flatnonzero(moving)[0])
            starts.update(range(max(0,start-1),min(len(moving),start+2)))
            tested.add(r['driver'])
        for start in starts:
            base_scores = finger_scores(base.finger,obs,start)
            votes,_ = paired_votes(obs,start,base.pair_bank,base.pair_forest,base_scores)
            digit,strength = supported_candidate(obs,start,bank,votes)
            if digit != r['driver']:
                incorrect.append(strength)
    if tested!=set(DIGITS):
        raise ValueError('Support calibration needs all four opening digits')
    threshold = max(.04,max(incorrect)+.02)
    destination.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as working:
        ready = Path(working)/'model'
        shutil.copytree(base_path,ready)
        np.savez_compressed(ready/'support_bank.npz',**bank)
        (ready/'policy.json').write_text(json.dumps(dict(base.policy,support_review=dict(threshold=threshold))))
        ready.rename(destination)


def fit_bilateral(base_path, train, val, destination):
    """Calibrate the motion veto and finger correction on separate camera groups."""
    base = OpeningModel(base_path)
    if 'support_review' not in base.policy or 'bilateral_review' in base.policy:
        raise ValueError('Expected an opening model with support review')
    if destination.exists():
        raise FileExistsError(destination)
    cameras = set(base.atlas['group']) | set(base.pair_bank['cameras']) | set(base.launch_bank['cameras'])
    cameras.update(base.support_bank['cameras'])
    cameras.update(r['group'] for r in train)
    paths = {Path(r['directory']).resolve() for r in train}
    if any(r['group'] in cameras or Path(r['directory']).resolve() in paths for r in val):
        raise ValueError('Bilateral calibration needs independent cameras and clips')
    bank = bilateral_bank(train)
    measurements = []
    covered = set()
    for r in val:
        obs = observe(Path(r['directory']),base.atlas,fps=r.get('fps',30))
        moving = np.asarray(r['moving'],dtype=bool)
        truth = r['driver']
        if len(moving)!=len(obs['motion']) or bool(moving.any())!=(truth in DIGITS):
            raise ValueError('Misaligned bilateral calibration labels')
        predicted = base.predict(obs)
        intervals = [predicted['onset']] if predicted['onset'] else []
        if moving.any():
            covered.add(truth)
            i = int(np.flatnonzero(moving)[0])
            interval = obs['numbers'][i:i+2].tolist()
            if interval not in intervals:
                intervals.append(interval)
        for interval in intervals:
            start = int(np.searchsorted(obs['numbers'],interval[0]))
            hands,digits = bilateral_evidence(obs,start,bank)
            measurements.append((hands,digits,truth))
    if covered!=set(DIGITS):
        raise ValueError('Calibration must include all four opening fingers')
    hand_cut = max([MIN_HAND_SUPPORT]+[float(hands[d])+.03 for hands,_,truth in measurements
                          for d in (0,2) if truth is None or DIGITS[d][0]!=truth[0]])
    wrong = []
    for hands,digits,truth in measurements:
        rank = np.argsort(-digits)
        best = rank[0]
        if hands[best]>=MIN_HAND_SUPPORT and DIGITS[best]!=truth:
            wrong.append(float(digits[best]-digits[rank[1]]))
    policy = dict(base.policy,bilateral_review=dict(hand_cut=hand_cut,
                                                   finger_cut=max(.04,max(wrong,default=0.)+.015)))
    destination.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        ready = Path(tmp)/'model'
        shutil.copytree(base_path,ready)
        np.savez_compressed(ready/'bilateral_bank.npz',**bank)
        (ready/'policy.json').write_text(json.dumps(policy))
        ready.rename(destination)


def fit_placement(base_path, train, destination):
    """Extend a bilateral model with four matched finger trajectories per new camera."""
    policy = json.loads((base_path/'policy.json').read_text())
    if 'bilateral_review' not in policy:
        raise ValueError('Placement review requires bilateral reference cameras')
    if destination.exists():
        raise FileExistsError(destination)
    bank = bilateral_bank(train)
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        ready = Path(tmp)/'model'
        shutil.copytree(base_path, ready)
        np.savez_compressed(ready/'placement_bank.npz', **bank)
        (ready/'policy.json').write_text(json.dumps(dict(policy, placement_review=True)))
        ready.rename(destination)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='action',required=True)
    train_cli = sub.add_parser('fit')
    for field in ('train','val','anchors','output'):
        train_cli.add_argument('--'+field,type=Path,required=True)
    refine_cli = sub.add_parser('refine')
    for field in ('base','train','val','output'):
        refine_cli.add_argument('--'+field,type=Path,required=True)
    refine_cli.add_argument('--distal-motion', action='store_true', help='Compare visible fingertip motion in a late-frame alignment')
    refine_cli.add_argument('--surface-flow', action='store_true', help='Verify distal contact against sticker corner tracks')
    launch_cli = sub.add_parser('fit-launch', help='Fit a visible-motion review for occluded openings')
    for field in ('base','train','val','output'):
        launch_cli.add_argument('--'+field,type=Path,required=True)
    support_cli = sub.add_parser('fit-support', help='Fit adjacent driver and support finger motion')
    for field in ('base','train','val','output'):
        support_cli.add_argument('--'+field,type=Path,required=True)
    bilateral_cli = sub.add_parser('fit-bilateral', help='Review previously decided hands and fingers')
    for field in ('base','train','val','output'):
        bilateral_cli.add_argument('--'+field,type=Path,required=True)
    placement_cli = sub.add_parser('fit-placement', help='Add matched training cameras for joint hand-motion review')
    for field in ('base','train','output'):
        placement_cli.add_argument('--'+field,type=Path,required=True)
    predict_cli = sub.add_parser('predict')
    predict_cli.add_argument('--model',type=Path,required=True)
    predict_cli.add_argument('--rgb',type=Path,required=True)
    predict_cli.add_argument('--fps',type=float,required=True)
    predict_cli.add_argument('--source-video', type=Path, help='Original video with matching zero-based exposure numbers')
    predict_cli.add_argument('--source-roi', type=int, nargs=4, metavar=('X', 'Y', 'W', 'H'),
                             help='Native crop used to produce the scoring RGB (default: full frame)')
    scope = predict_cli.add_mutually_exclusive_group()
    scope.add_argument('--reference',nargs=2,type=int)
    scope.add_argument('--window', nargs=2, type=int, metavar=('FIRST', 'LAST'),
                       help='Inclusive scoring window in numbered RGB exposures')
    args = parser.parse_args()
    cv2.setNumThreads(1)
    if args.action=='fit':
        records = [json.loads(f.read_text()) for f in (args.train,args.val,args.anchors)]
        fit(*records[:2],fit_atlas(records[2]),args.output)
    elif args.action=='fit-placement':
        fit_placement(args.base, json.loads(args.train.read_text()), args.output)
    elif args.action=='fit-bilateral':
        fit_bilateral(args.base,json.loads(args.train.read_text()),json.loads(args.val.read_text()),args.output)
    elif args.action=='fit-support':
        fit_support(args.base,json.loads(args.train.read_text()),json.loads(args.val.read_text()),args.output)
    elif args.action=='fit-launch':
        fit_launch(args.base,json.loads(args.train.read_text()),json.loads(args.val.read_text()),args.output)
    elif args.action=='refine':
        refine(args.base,json.loads(args.train.read_text()),json.loads(args.val.read_text()),args.output,distal_motion=args.distal_motion,surface_flow=args.surface_flow)
    else:
        if (args.source_roi and not args.source_video) or (args.source_video and not args.window):
            parser.error('--source-roi requires --source-video and --source-video requires --window')
        model = OpeningModel(args.model)
        if args.window:
            result = model.predict_window(args.rgb, *args.window, fps=args.fps, source_video=args.source_video, source_roi=args.source_roi)
        else:
            result = model.predict(observe(args.rgb, model.atlas, fps=args.fps), args.reference)
        print(json.dumps(result))
