"""The earliest event, missing contact, and independent validation matter for openings."""
import unittest
from unittest.mock import patch

import numpy as np

from opening_stroke import OpeningModel, decision, event, finger_scores, fit
from opening_templates import pad_comotion


class OpeningTest(unittest.TestCase):
    def test_adjacent_digit_retiming_needs_persistent_layer_and_both_views(self):
        model = OpeningModel.__new__(OpeningModel)
        model.support_bank = model.bilateral_bank = {}
        result = dict(driver='R2', onset=[21, 22])
        obs = dict(numbers=np.arange(20, 25), launch_speeds=[0, .01, .04, .07],
                   body_trace=[(0, 0, x) for x in [.009, .005, .045, .065]])
        middle = np.array([0., 0., .1, .25])
        index = np.array([0., 0., .25, .1])
        def review(observation, views, hands):
            with patch('opening_stroke.registered_role_scores', side_effect=views), \
                 patch('opening_stroke.bilateral_evidence', return_value=(hands, None)):
                return model._review_preparation_digit(observation, result, 1)
        hands = [0., 0., .8, .8]
        corrected = review(obs, [middle]*4, hands)
        self.assertEqual((corrected['onset'], corrected['driver']), ([22, 23], 'R3'))
        self.assertIs(review(obs, [middle, middle, middle, index], hands), result)
        self.assertIs(review(obs, [middle]*4, [.1, .1, .8, .8]), result)
        self.assertIs(review(dict(obs, launch_speeds=[0., .01]), [], hands), result)
        self.assertIs(review(dict(obs, body_trace=[(0, 0, .05)]*4), [], hands), result)

    def test_interrupted_layer_fit_needs_a_supported_increasing_burst(self):
        from opening_precontact import interrupted_layer_start
        quiet = (0.,0.,.01,.01)
        fits = [quiet,quiet,(.5,.04,.02,.02),(.8,.08,.03,.02)]
        trace = fits+[None,None,None,None]
        paths = list(range(9))
        with patch('opening_precontact.load_rgb',side_effect=lambda i:i):
            for travel,expected in [([.02,.05,.07,.13,.2],4), ([.02,.05,None,.13,.2],None),
                                    ([.02,.05,.07,.05,.2],None), ([.04,.05,.07,.13,.2],None)]:
                with patch('opening_precontact.upper_travel',side_effect=travel):
                    self.assertEqual(interrupted_layer_start(trace,paths,8),expected)
            with patch('opening_precontact.upper_travel') as motion:
                self.assertIsNone(interrupted_layer_start(trace,paths,4))
                self.assertIsNone(interrupted_layer_start([quiet]*4+trace[4:],paths,8))
                motion.assert_not_called()

    def test_earliest_acceleration_can_precede_an_unresolved_classifier_pick(self):
        model = OpeningModel.__new__(OpeningModel)
        obs = dict(numbers=np.arange(40,50),body_trace=[None]*9)
        late = dict(onset=[47,48],driver=None)
        with patch('opening_stroke.accelerating_layer',return_value=4), \
             patch('opening_stroke.review_window_context',side_effect=lambda obs,r,prefix:r):
            reviewed = model._review_layer_evidence(obs,late)
            self.assertEqual(reviewed['onset'],[44,45])
            self.assertIsNone(reviewed['driver'])
            self.assertEqual(reviewed['bodyReview']['previousOnset'],late['onset'])
            self.assertEqual(model._review_layer_evidence(dict(obs,measured=[47,48]),late),late)
            rejected = dict(onset=None,driver=None,bodyReview={'evidence':'common-motion'})
            self.assertEqual(model._review_layer_evidence(obs,rejected),rejected)

    def test_relative_acceleration_requires_uninterrupted_signed_departure(self):
        from opening_sticker_body import accelerating_layer
        still = [(0.,0.,.006,.01)]*5
        run = [(.45,0.,.02,.022),(.3,0.,.014,.014),(.8,0.,.035,.03),(1.4,.05,.045,.04)]
        self.assertEqual(accelerating_layer(still+run),5)
        reverse = [(-a,-b,c,d) for a,b,c,d in run]
        self.assertEqual(accelerating_layer(still+reverse),5)
        for failed in (run[:2]+[None]+run[3:], [run[0],reverse[1],*run[2:]],
                       [(a,a,c,d) for a,b,c,d in run]):
            self.assertIsNone(accelerating_layer(still+failed))

    def test_common_orbit_requires_two_sided_motion_and_body_fit_at_the_candidate(self):
        from opening_sticker_body import shared_orbit
        angles = [-.8,-.65,-.4,-.2,0,.2,.4,.65,.8]
        rows = [(1.3*a,a,.02,.04) for a in angles]
        self.assertTrue(shared_orbit(rows,7))
        self.assertFalse(shared_orbit(rows[:7]+[None]+rows[8:],7))
        self.assertFalse(shared_orbit(rows[:5]+[(3.,.2,.12,.04)]+rows[6:],4))
        self.assertFalse(shared_orbit([(abs(a),abs(b),c,d) for a,b,c,d in rows],4))

    def test_reversing_orbit_vetoes_a_named_finger_only_without_hand_support(self):
        model = OpeningModel.__new__(OpeningModel)
        trace = [(1.2*b,b,.02,.04) for b in np.linspace(-1.,1.,9)]
        obs = dict(numbers=np.arange(10,20),body_trace=trace)
        evidence = dict(hand=[0.,0.],finger={'R2':0.})
        result = dict(onset=[13,14],driver='R2',bilateralReview=evidence)
        reviewed = model._review_layer_evidence(obs,result)
        self.assertIsNone(reviewed['onset'])
        self.assertIsNone(reviewed['driver'])
        self.assertEqual(reviewed['bodyReview']['previousDriver'],'R2')
        evidence['finger']['R2'] = .1
        self.assertIs(model._review_layer_evidence(obs,result),result)

    def test_short_departure_needs_body_relative_motion_at_both_time_scales(self):
        from opening_precontact import short_layer_departure
        rest = [(0.,0.,.006,.01)]*4
        run = [(.5,.2,.016,.02),(.4,.25,.023,.03),(1.2,.2,.045,.05)]
        spans = [(0.,0.,.01,0.),(.3,.2,.03,.02),(.7,.3,.05,.03),(1.4,.3,.08,.04)]
        paths = list(range(9))
        with patch('opening_precontact.load_rgb',side_effect=lambda f:f):
            for relative,expected in [(spans,4),(spans[:2]+[None,spans[-1]],None),
                                      (spans[:2]+[spans[0],spans[-1]],None)]:
                with patch('opening_precontact.sticker_body_motion',side_effect=relative):
                    self.assertEqual(short_layer_departure(rest+run+[None],paths),expected)
            with patch('opening_precontact.sticker_body_motion') as fit_span:
                common = [(a,a,r,t) for a,_,r,t in run]
                self.assertIsNone(short_layer_departure(rest+common+[None],paths))
                fit_span.assert_not_called()

    def test_unanchored_neighbor_needs_release_and_distinct_registered_roles(self):
        model = OpeningModel.__new__(OpeningModel)
        model.support_bank = {}
        model.policy = {'support_review':{'threshold':.04}}
        original = dict(driver='R2',onset=[8,9])
        frame = np.zeros((16,24,3),np.uint8)
        obs = dict(numbers=np.arange(20),rgb_paths=list(range(20)))
        with patch('opening_stroke.load_rgb',return_value=frame):
            for speeds,advantage,landed,expected in (
                ([.01,.015,.05,.08],.12,True,'R3'),([.01,.015,.05,.05],.12,True,'R2'),
                ([.01,.015,.05,.08],.02,True,'R2'),([.01,.015,.05,.08],.12,False,'R2')):
                scores = np.array([0.,0.,.1,.1+advantage])
                with patch('opening_stroke.upper_travel',side_effect=speeds), \
                     patch('opening_stroke.registered_role_scores',return_value=scores), \
                     patch.object(model,'_neighbor_at_rim',return_value=landed):
                    result = model._review_launch_contact(obs,original,8)
                self.assertEqual(result['driver'],expected)
                self.assertEqual(result['onset'],[9,10] if expected=='R3' else [8,9])

    def test_opposite_hand_requires_separate_digit_and_contact_evidence(self):
        model = OpeningModel.__new__(OpeningModel)
        model.support_bank = {}
        model.policy = {'support_review':{'threshold':.04}}
        original = dict(onset=[4,5],driver='L3')
        obs = dict(registration=[None]*13,rgb_paths=list(range(13)),numbers=np.arange(13))
        for candidate in ('R2','R3'):
            index = 2 if candidate=='R2' else 3
            strong = np.zeros(4)
            strong[index] = .1
            for votes,prep,contact,expected in (
                ({candidate:.02},strong,True,candidate),
                ({'R2':.02,'R3':.02},strong,True,'L3'),
                ({candidate:.02},np.zeros(4),True,'L3'),
                ({candidate:.02},strong,False,'L3')):
                with patch('opening_stroke.load_rgb',return_value=None), \
                     patch('opening_stroke.upper_travel',side_effect=[.005,.08,.12]), \
                     patch('opening_stroke.registered_role_scores',side_effect=[prep,strong,strong]*2), \
                     patch.object(model,'_pad_follows_onset',return_value=contact):
                    result = model._review_opposite_fingers(obs,original,4,votes)
                self.assertEqual((result['driver'],result['onset']),(expected,[4,5]))

    def test_reflected_role_requires_one_consistent_physical_side(self):
        model = OpeningModel.__new__(OpeningModel)
        model.policy = {'support_review':{'threshold':.04}}
        model.atlas,model.support_bank = {},{}
        frame = np.zeros((16,24,3),np.uint8)
        obs = dict(numbers=np.arange(12),registration=[None]*12,rgb_paths=[None]*12,
                   corner_layer=[([0],)]*11)
        original = dict(driver='L3',onset=[3,4])
        scores = np.array([0.,0.,0.,.1])
        with patch('opening_stroke.load_rgb',return_value=frame), \
             patch('opening_stroke.estimate_joints',return_value=(np.zeros((4,3,2)),None)), \
             patch('opening_stroke.support_scores',return_value=scores):
            for votes,expected in (((None,3),'R3'),((3,1),'L3'),((None,None),'L3')):
                with patch('opening_stroke.contacting_side',side_effect=votes):
                    checked = model._review_contact_side(obs,original,3,[0.,0.])
                self.assertEqual((checked['driver'],checked['onset']),(expected,[3,4]))
        with patch('opening_stroke.support_scores',side_effect=[scores,scores,scores,np.zeros(4)]):
            self.assertIs(model._review_contact_side(obs,original,3,[0.,0.]),original)

    def test_opposed_pad_requires_early_role_advantage_and_separate_release(self):
        model = OpeningModel.__new__(OpeningModel)
        model.policy = {'support_review':{'threshold':.04}}
        model.support_bank = model.pair_bank = {}
        obs = dict(numbers=np.arange(10,20),motion=np.zeros(9))
        base = dict(onset=[13,14],driver='L3')
        scores = np.array([0.,.01,0.,.12])
        for neighboring_contact,expected in ((False,'R3'),(True,'L3')):
            def contact(obs,start,digit,bank):
                return digit==3 or (neighboring_contact and start==5 and digit==2)
            with patch('opening_stroke.support_scores',return_value=scores), \
                 patch('opening_stroke.pad_tracks_layer',side_effect=contact):
                result = model._review_opposed_pad(obs,base,3)
                self.assertEqual(result['driver'],expected)
                self.assertEqual(result['onset'],base['onset'])

    def test_opposite_hand_needs_the_same_supported_digit_at_both_alignments(self):
        model = OpeningModel.__new__(OpeningModel)
        model.policy = {'bilateral_review':{'finger_cut':.04}}
        obs = dict(numbers=np.arange(10,20),corner_start=[12,13],measured=None,body_trace=[None]*9)
        base = dict(driver='R2',onset=[15,16],bilateralReview=dict(hand=[.8,0],finger={}))
        def vote(digit,confidence):
            return dict(driver=digit,bilateralReview=dict(finger={digit:confidence}))
        for second, expected in [(vote('L3',.2),'L3'),(vote('L2',.2),'R2'),(vote('L3',.01),'R2')]:
            with patch.object(model,'_review_finger',side_effect=[vote('L3',.2),second]):
                result = model._review_layer_evidence(obs,base)
                self.assertEqual(result['driver'],expected)
                self.assertEqual(result['onset'],[12,13] if expected=='L3' else [15,16])

    def test_release_with_weak_finger_votes_requires_an_observed_earlier_launch(self):
        from pathlib import Path
        model = OpeningModel.__new__(OpeningModel)
        quiet = (0.,0.,0.,0.)
        base = dict(onset=[18,19],driver='R2',pairReview=dict(votes={'R2':.4}))
        obs = dict(numbers=np.arange(10,20),body_trace=[quiet]*7+[(-5.,.2,.16,.2),quiet],
                   rgb_paths=[Path(f'{n}.png') for n in range(10,20)])
        weak = dict(pairReview=dict(votes={'R2':.16}),bilateralReview=dict(hand=[0.,0.]))
        with patch('opening_stroke.load_rgb'), patch.object(model,'_review_finger',return_value=weak):
            for travel,expected in [(None,base),(.03,base),(.10,None)]:
                with patch('opening_stroke.upper_travel',return_value=travel):
                    reviewed = model._review_unconfirmed_release(obs,base,{14},8)
                    if expected is None:
                        self.assertEqual((reviewed['onset'],reviewed['driver']),([14,15],None))
                    else:
                        self.assertEqual(reviewed,expected)

    def test_loaded_pad_needs_prelaunch_direction_both_views_and_a_separate_other_hand(self):
        from pathlib import Path
        from opening_precontact import loaded_rim_contact
        paths = [Path(f'{i:03}.png') for i in range(4)]
        frames = [np.zeros((100,100,3),dtype=np.uint8)]*4
        active = {'R2':[[.9,.5],[.8,.5],[.7,.5],[.6,.5]]}
        brace = {'L2':[[.1,.5],[.2,.5],[.3,.5],[.4,.5]]}
        poses = {p.stem:dict(rightUpright=active,rightInverted=active,leftUpright=brace) for p in paths}
        vote = {'R2':np.array([1.,0.])}
        clean = [{}]*6+[{}, {}, vote]+[vote]*3
        def decide(ballots):
            with patch('opening_precontact.rim_drivers',side_effect=ballots):
                return loaded_rim_contact(frames,paths,poses)
        self.assertEqual(decide(clean),'R2')
        for i,change in [(2,{'L2':np.array([1.,0.])}), (8,{}), (10,{}),
                         (10,{'R2':np.array([-1.,0.])})]:
            disturbed = clean.copy()
            disturbed[i] = change
            self.assertIsNone(decide(disturbed))
        poses[paths[0].stem]['leftUpright'] = {}
        self.assertIsNone(decide(clean))

    def test_context_tail_requires_prior_motion_and_final_rest(self):
        from opening_precontact import continued_tail
        before = [.052,.058,.071,.083]
        tail = [.044,.114,.112,.059,.029,.027,.026,.023,.015,.012,.010,.006]
        self.assertTrue(continued_tail(before,tail))
        for prior,window in [(before[:3],tail), (before[:-1]+[.01],tail),
                             (before,[.01]+tail), (before,tail+[.10]), (before,tail+[None])]:
            self.assertFalse(continued_tail(prior,window))

    def test_gap_in_prefix_never_bridges_to_older_exposures(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        model = OpeningModel.__new__(OpeningModel)
        model.atlas = {}
        result = dict(onset=[11,12],driver=None)
        with TemporaryDirectory() as directory:
            folder = Path(directory)
            for frame in (1,2,3,4,7,8,9):
                (folder/f'{frame:03}.png').touch()
            with patch('opening_stroke.observe',return_value={'body_trace':[1]}), \
                 patch.object(model,'predict',return_value=result) as predict:
                self.assertEqual(model.predict_window(folder,10,15,fps=50),result)
                observed = predict.call_args.args[0]
                self.assertEqual([p.stem for p in observed['prefix_paths']], ['007','008','009'])

    def test_scoring_window_rejects_missing_boundary_or_interior_exposure(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from opening_stroke import observe
        with TemporaryDirectory() as directory:
            folder = Path(directory)
            for frame in (1,2,4,5,6):
                (folder/f'{frame:03}.png').touch()
            for bounds in ((0,2),(4,7),(5,4),(1,5)):
                with self.assertRaises(ValueError):
                    observe(folder,{},window=bounds)

    def test_clipped_decay_requires_rest_through_the_entire_observable_window(self):
        from opening_precontact import decaying_tail
        tail = [.12,.06,.03,.027,.024,.019,.016,.01]
        self.assertTrue(decaying_tail(tail))
        for seq in (tail[:6], [.03,.06]+tail, tail+[.12], tail+[None], tail+[np.nan]):
            self.assertFalse(decaying_tail(seq))

    def test_split_views_must_agree_on_digit_direction_and_separate_hands(self):
        from pathlib import Path
        from opening_precontact import cropped_contact
        paths = [Path(f'{i}.png') for i in range(4)]
        frames = [np.zeros((100,100,3),dtype=np.uint8)]*4
        left = {'L2':[[.1,.5],[.2,.5],[.3,.5],[.4,.5]]}
        right = {'R2':[[.9,.4],[.8,.4],[.7,.4],[.6,.4]]}
        views = dict(leftUpright=left,leftInverted=left,rightUpright=right,rightInverted=right)
        poses = {p.stem:views for p in paths}
        vote = {'R2':np.array([1.,0.])}
        for final, expected in [(vote,'R2'), ({},None), ({'R3':np.array([1.,0.])},None),
                                ({'R2':np.array([-1.,0.])},None)]:
            votes = [{}]*4+[vote]*3+[final]+[{}]*4
            with patch('opening_precontact.rim_drivers',side_effect=votes):
                self.assertEqual(cropped_contact(frames,paths,poses,'L2'),expected)
        with patch('opening_precontact.rim_drivers',side_effect=[{}]*4+[vote]*4+[{'L2':np.array([1.,0.])}]):
            self.assertIsNone(cropped_contact(frames,paths,poses,'L2'))

    def test_support_may_drop_out_after_the_two_separate_prelaunch_observations(self):
        from pathlib import Path
        from opening_precontact import cropped_contact
        paths = [Path(f'{i}.png') for i in range(4)]
        frames = [np.zeros((100,100,3),dtype=np.uint8)]*4
        left = {'L2':[[.1,.5],[.2,.5],[.3,.5],[.4,.5]]}
        right = {'R2':[[.9,.4],[.8,.4],[.7,.4],[.6,.4]]}
        vote = {'R2':np.array([1.,0.])}
        for missing, expected in [(1,None),(2,'R2')]:
            poses = {p.stem:dict(leftUpright={} if i==missing else left,
                                  rightUpright=right,rightInverted=right) for i,p in enumerate(paths)}
            with patch('opening_precontact.rim_drivers',side_effect=[{}]*4+[vote]*4+[{}]*4):
                self.assertEqual(cropped_contact(frames,paths,poses,'L2'),expected)

    def test_cross_hand_override_needs_selective_flexion_and_consistent_contact(self):
        from pathlib import Path
        from opening_precontact import flexing_rim_driver
        paths = [Path(f'{i}.png') for i in range(9)]
        frames = [np.zeros((80,120,3),dtype=np.uint8)]*len(paths)
        poses = {p.stem:{'original':{}} for p in paths}
        vote = {'L2':np.array([1.,0.])}
        for last, bends, wanted in [
                (vote,[6,11,17,3,5,2],'L2'),
                (vote,[6,11,17,3,8,12],None),
                (vote,[6,11,None,3,5,2],None),
                ({'L2':np.array([-1.,0.])},[6,11,17,3,5,2],None)]:
            with patch('opening_precontact.rim_drivers',side_effect=[vote,vote,last]), \
                 patch('opening_precontact.distal_bend',side_effect=bends):
                self.assertEqual(flexing_rim_driver(frames,paths,poses,'R2'),wanted)
        poses['4'] = {'original':{'R2':[[.2,.3]]*4}}
        with patch('opening_precontact.rim_drivers') as track:
            self.assertIsNone(flexing_rim_driver(frames,paths,poses,'R2'))
            track.assert_not_called()

    def test_weak_loaded_contact_needs_exclusive_pad_and_progressive_layer_motion(self):
        from pathlib import Path
        from opening_precontact import trace_loaded_contact
        paths = [Path(f'{i}.png') for i in range(10)]
        obs = dict(numbers=np.arange(10),body_trace=[(1.,0.,.02,.02)]*9)
        result = dict(driver='L2',onset=[6,7],
                      precontactReview=dict(confirmedInterval=[7,8],precontactFrames=[3,4]))
        lead = (.1,0.,.01,.04)
        start = (.8,0.,.023,.05)
        progression = (1.1,0.,.035,.06)
        for tail, votes, expected in [(progression,{'L2':(True,)},[4,5]),
                                      (progression,{'L2':(True,),'R2':(True,)},[6,7]),
                                      ((.75,0.,.035,.06),{'L2':(True,)},[6,7])]:
            with patch('opening_precontact.load_rgb'), \
                 patch('opening_precontact.sticker_body_motion',side_effect=[lead,start,tail]), \
                 patch('opening_precontact.native_proposals',return_value={'4':{}}), \
                 patch('opening_precontact.contact_interval',return_value=votes):
                self.assertEqual(trace_loaded_contact(obs,result,paths)['onset'],expected)

    def test_common_rotation_must_continue_on_both_sides_of_onset(self):
        from opening_precontact import coherent_body_rotation
        paths = list(range(12))
        trace = [(1.2, 1., .02, .05)]*11
        rigid = (3.4, 3.1, .025, .13)
        with patch('opening_precontact.load_rgb', side_effect=lambda path: path):
            for span, expected in [(rigid,True), ((6.,3.,.09,.15),False),
                                   ((-3.,-3.,.02,.15),False), (None,False)]:
                with patch('opening_precontact.sticker_body_motion',side_effect=[rigid,span,rigid]):
                    self.assertEqual(coherent_body_rotation(trace,4,paths),expected)

    def test_rigid_candidate_cannot_veto_a_later_hidden_or_independent_turn(self):
        from opening_precontact import coherent_body_rotation
        for tail in (None,(3.,.5,.12,.16)):
            trace = [(1.2,1.,.02,.05)]*11+[tail]
            self.assertFalse(coherent_body_rotation(trace,4,list(range(13))))

    def test_reciprocal_contact_rejects_supporting_or_conflicting_fingers(self):
        from pathlib import Path
        from opening_precontact import confirm_at_rim
        files = [Path(f'{i}.png') for i in range(8)]
        result = dict(onset=[4,5],driver=None)
        obs = dict(numbers=np.arange(8),body_trace=[None]*7)
        direction = np.array([1.,0.])
        travel = np.array([[.08,0.],[-.06,0.]])
        forward = {'L2':direction}
        for reverse, expected in [({'L2':-direction},'L2'), (forward,None), ({},None),
                                  ({'R2':-direction},None), ({'L2':-direction,'R2':direction},None)]:
            with patch('opening_precontact.load_rgb'), \
                 patch('opening_precontact.regional_travel',side_effect=[travel*0,travel,travel]), \
                 patch('opening_precontact.native_proposals',return_value={'4':{}}), \
                 patch('opening_precontact.rim_drivers',side_effect=[forward,forward,reverse,forward]):
                reviewed = confirm_at_rim(obs,result,files)
                self.assertEqual(reviewed['driver'],expected)
                self.assertEqual(reviewed['onset'],result['onset'])

    def test_recovering_a_missed_turn_requires_one_continuous_rim_driver(self):
        from pathlib import Path
        from opening_precontact import precontact_review
        paths = [Path(f'{i}.png') for i in range(13)]
        trace = [(0.,0.,.012,.02)]*12
        obs = dict(numbers=np.arange(13),body_trace=trace)
        missing = dict(driver=None,onset=None)
        quiet = (.1,0.,.01,.02)
        onset = (.9,0.,.04,.03)
        displacement = np.array([1.,0.])
        votes = {'L2':displacement}
        for last,expected in [(votes,'L2'),({},None),({'R2':displacement},None),({'L2':-displacement},None)]:
            with patch('opening_precontact.load_rgb'), \
                 patch('opening_precontact.sticker_body_motion',side_effect=[quiet,onset]), \
                 patch('opening_precontact.regional_travel',return_value=np.array([[.08,.02],[.04,.06]])), \
                 patch('opening_precontact.native_proposals',return_value={'4':{}}), \
                 patch('opening_precontact.rim_drivers',side_effect=[votes,votes,last]):
                result = precontact_review(obs,missing,paths)
                self.assertEqual(result['driver'],expected)
                self.assertEqual(result['onset'],[4,5] if expected else None)
        vetoed = dict(missing,bodyReview={'evidence':'common-motion'})
        self.assertIs(precontact_review(obs,vetoed,paths),vetoed)

    def test_relative_launch_needs_rest_and_sustained_layer_travel(self):
        from opening_view_transfer import sustained_relative_start
        launch = [.005, .008, .023, .04, .09, .19, .21]
        self.assertEqual(sustained_relative_start(launch), 2)
        self.assertIsNone(sustained_relative_start([.12, .08] + launch))
        self.assertIsNone(sustained_relative_start([.005, .008, None, .04, .09, .19, .21]))

    def test_slow_release_requires_visible_motion_between_departure_and_confirmation(self):
        from opening_precontact import slow_release
        quiet = [(0., 0., .004, .004)]*5
        load = [(.19, 0., .009, .01), (.32, .02, .018, .01), (1.5, .1, .05, .03)]
        self.assertEqual(slow_release(quiet+load,7), (5,7))
        self.assertIsNone(slow_release(quiet+[load[0], None, load[2]],7))
        self.assertIsNone(slow_release(quiet+[(u,u,e,t) for u,b,e,t in load],7))

    def test_precontact_requires_a_turn_and_images_to_replace_a_decided_finger(self):
        from opening_precontact import precontact_review
        with patch('opening_precontact.native_proposals') as pose:
            for result in (dict(onset=None,driver=None),dict(onset=[8,9],driver='L3')):
                self.assertIs(precontact_review({},result,[]),result)
            pose.assert_not_called()

    def test_early_pad_wins_only_with_uncontested_tracks_through_first_motion(self):
        from pathlib import Path
        from opening_precontact import precontact_review
        quiet = (0.,0.,.005,.01)
        trace = [quiet]*5+[(0.,0.,v,.02) for v in (.013,.015,.025,.035,.04,.05,.06)]
        numbers = np.arange(len(trace)+1)
        obs = dict(numbers=numbers,body_trace=trace)
        files = [Path(f'{n}.png') for n in numbers]
        late = dict(onset=[10,11],driver='L3')
        held = {'L2':(False,)}
        pushing = {'L2':(True,)}
        view = {d:[[.1,y],[.2,y],[.3,y],[.4,y]] for d,y in [('L2',.2),('L3',.5)]}
        for tracks,visible,expected in [
            ([held]*3+[pushing]*3,view,([5,6],'L2')),
            ([held]*3+[pushing]*3,{'L2':view['L2']},([10,11],'L3')),
            ([held]*3+[held,pushing,pushing],view,([10,11],'L3')),
            ([held]*3+[pushing,pushing,dict(pushing,L3=(True,))],view,([10,11],'L3')),
        ]:
            poses = {f.stem:{'original':visible} for f in files}
            with patch('opening_precontact.load_rgb',return_value=np.zeros((160,240,3))), \
                 patch('opening_precontact.native_proposals',return_value=poses), \
                 patch('opening_precontact.contact_interval',side_effect=tracks):
                result = precontact_review(obs,late,files)
                self.assertEqual((result['onset'],result['driver']),expected)

        opposing = dict(onset=[10,11],driver='R2',bilateralReview={'finger':{'R2':0.}})
        poses = {f.stem:{'original':view} for f in files}
        for extra,expected in [([pushing,pushing], 'L2'),([held,pushing], 'R2')]:
            spans = [held]*3+[pushing]*3+extra+[held]*5
            with patch('opening_precontact.load_rgb',return_value=np.zeros((160,240,3))), \
                 patch('opening_precontact.native_proposals',return_value=poses), \
                 patch('opening_precontact.contact_interval',side_effect=spans):
                self.assertEqual(precontact_review(obs,opposing,files)['driver'],expected)

    def test_independent_regions_reject_opposing_or_missing_sticker_motion(self):
        from opening_precontact import sustained_regional_travel
        quiet = np.zeros((2,2))
        travel = np.array([[.05,.02],[.04,.018]])
        for last,expected in [(travel,True),(-travel,False),(travel*np.array([[1],[-1]]),False),(None,False)]:
            with patch('opening_precontact.regional_travel',side_effect=[quiet,travel,last]):
                self.assertEqual(sustained_regional_travel(list(range(8)),3),expected)

    def test_sticker_timing_survives_missing_hand_proposals(self):
        from opening_precontact import precontact_review
        from pathlib import Path
        quiet = (0., 0., .005, .01)
        onset = (.6, 0., .027, .03)
        moving = (1.2, 0., .05, .06)
        trace = [quiet]*5 + [onset, (.2, 0., .01, .02), moving, moving] + [quiet]*5
        obs = dict(numbers=np.arange(len(trace)+1), body_trace=trace)
        paths = [Path(f'{n}.png') for n in obs['numbers']]
        original = dict(onset=[7,8],driver=None)
        with patch('opening_precontact.native_proposals',return_value={}), patch('opening_precontact.load_rgb'), \
             patch('opening_precontact.sticker_body_motion',side_effect=[quiet,onset,moving,quiet,onset,quiet]):
            revised = precontact_review(obs,original,paths)
            self.assertEqual((revised['onset'],revised['driver']),([5,6],None))
            self.assertIs(precontact_review(obs,original,paths),original)

    def test_truncated_rigid_motion_requires_a_visible_body_on_both_sides(self):
        from opening_precontact import common_motion_at_end
        step = (.2, 0., .016, .04)
        lead = (.1, 0., .03, .10)
        whole = (.15, 0., .05, .15)
        with patch('opening_precontact.load_rgb'), patch('opening_precontact.sticker_body_motion',
                side_effect=[lead,step,whole,lead,None,whole,lead,step,(2., 0., .07, .15)]):
            trace = [step]*8
            paths = list(range(len(trace)+1))
            self.assertTrue(common_motion_at_end(paths,trace,6))
            self.assertFalse(common_motion_at_end(paths,trace,6))
            self.assertFalse(common_motion_at_end(paths,trace,6))

    def test_common_motion_veto_requires_visible_body_and_layer_through_release(self):
        from opening_sticker_body import follows_body
        rigid = [(1.2, 1., .018, .09)]*12
        self.assertTrue(follows_body(rigid, 3))
        rigid[6] = None
        self.assertFalse(follows_body(rigid, 3))
        rigid[6] = (3., .05, .12, .09)
        self.assertFalse(follows_body(rigid, 3))

    def test_adjacent_sticker_release_rejects_common_rotation_and_direction_reversal(self):
        from opening_sticker_body import differential_start
        quiet = [(.03, .02, .007, .002)]*6
        turn = [(.55, .12, .022, .01), (1.2, .15, .045, .05), (2., .14, .08, .07)]
        self.assertEqual(differential_start(quiet + turn), 6)
        self.assertIsNone(differential_start(quiet + [(a, a, c, d) for a, _, c, d in turn]))
        self.assertIsNone(differential_start(quiet + [turn[0], (-1.2, .15, .045, .05), turn[2]]))

    def test_sparse_corner_tracks_cannot_declare_a_turn_without_a_finger(self):
        model = OpeningModel.__new__(OpeningModel)
        model.placement_bank = model.bilateral_bank = {}
        speeds = [.01, .01, .01, .07, .04, None, None, .055, None, .09]
        obs = dict(numbers=np.arange(10, 21), launch_speeds=speeds)
        original = dict(onset=None, driver=None)
        with patch('opening_stroke.placed_driver', return_value=None):
            self.assertEqual(model._review_placement(obs, original), original)
        with patch('opening_stroke.placed_driver', return_value='L3'):
            accepted = model._review_placement(obs, original)
            self.assertEqual((accepted['onset'], accepted['driver']), ([13, 14], 'L3'))

    def test_first_turn_precedes_stronger_second_turn(self):
        self.assertEqual(event(np.array([.1,.8,.2,.99]),.7),1)
        self.assertIsNone(event(np.array([.2,.3]),.7))

    def test_familiar_grip_without_close_moving_skin_abstains(self):
        hands = np.zeros((6,4,11))
        with patch('opening_stroke.role_features'), patch('opening_stroke.probability',return_value=np.array([.99,.2,.4,.1])):
            self.assertIsNone(decision(finger_scores(None,{'hands':hands},1),.5,.05))
            hands[:,0,4:6] = [1.,.2]
            self.assertEqual(decision(finger_scores(None,{'hands':hands},1),.5,.05),'L2')
            self.assertIsNone(decision(np.array([.91,.90,.1,.2]),.5,.05))

    def test_camera_overlap_rejected_before_reading_render(self):
        with self.assertRaisesRegex(ValueError, 'held out'):
            fit([{'group':'training'}],[{'group':'validation'}],{'group':['validation']},None)

    def test_verifier_holds_out_camera_across_different_grips(self):
        from pathlib import Path
        from opening_stroke import refine
        train = [{'group':'camera A','pairGroup':'grip 1','directory':'training'}]
        val = [{'group':'camera A','pairGroup':'grip 2','directory':'validation'}]
        with patch('opening_stroke.OpeningModel') as load:
            load.return_value.atlas = {'contact_images':[], 'group':[]}
            load.return_value.pair_bank = None
            with self.assertRaisesRegex(ValueError,'Hold out validation cameras'):
                refine(Path('base'),train,val,Path('output'))

    def test_pad_must_move_with_the_nearby_layer(self):
        # Identical random texture at each shifted exposure keeps the point trackable.
        base = np.random.default_rng(11).integers(0,255,(64,96),dtype=np.uint8)
        sites = np.float32([[40,30]])
        layer = [(sites+[i,0],np.float32([[1,0]]),np.zeros(2),10.) for i in range(5)]
        obs = dict(registration=[np.roll(base,i,axis=1) for i in range(6)],
                   local_layer=layer, skin_maps=np.ones((6,64,96)))
        self.assertEqual(pad_comotion(obs,0,sites)[0],1.)
        obs['registration'] = [base]*6
        self.assertEqual(pad_comotion(obs,0,sites)[0],0.)

    def test_sticker_refines_only_an_existing_nearby_event(self):
        model = OpeningModel.__new__(OpeningModel)
        model.locator = model.finger = None
        model.policy = dict(onset=.7,lag=0,finger=.7,margin=.1,refine_sticker=True)
        obs = dict(numbers=np.arange(1,9),motion=np.zeros((7,9)),measured=[4,5])
        with patch('opening_stroke.finger_scores',return_value=np.zeros(4)):
            with patch('opening_stroke.probability',return_value=np.array([0,0,1,0,0,0,0])):
                self.assertEqual(model.predict(obs)['onset'],[4,5])
                obs['measured'] = [7,8]
                self.assertEqual(model.predict(obs)['onset'],[3,4])
                obs['measured'] = [4,5]
                self.assertEqual(model.predict(obs,reference=[3,4])['onset'],[3,4])
                model.policy.pop('refine_sticker')
                self.assertEqual(model.predict(obs)['onset'],[3,4])
            with patch('opening_stroke.probability',return_value=np.zeros(7)):
                self.assertIsNone(model.predict(obs)['onset'])

    def test_pair_review_needs_margin_and_contact_before_changing_a_digit(self):
        from opening_pair_review import verify
        former = np.array([.56,.21,.03,.05])
        votes = np.array([.13,.89,.03,.04])
        visible = np.ones(4,bool)
        self.assertEqual(verify('L2',former,votes,visible,.65,.20),'L3')
        visible[1] = False
        former[1] = 0.
        self.assertEqual(verify('L2',former,votes,visible,.65,.20),'L2')
        self.assertIsNone(verify(None,former,votes,visible,.65,.20))
        visible[1] = True
        self.assertIsNone(verify('L2',np.array([.70,.05,0.,0.]),np.array([.15,.70,0.,0.]),visible,.65,.20))
        self.assertIsNone(verify(None,former,np.array([.75,.12,0.,0.]),np.array([.5,0.,0.,0.]),.65,.20))
        self.assertEqual(verify('R2',former,votes,visible,.65,.20),'R2')
        self.assertIsNone(verify(None,former,np.array([.73,.74,0.,0.]),visible,.65,.20))

    def test_pair_review_requires_support_on_consecutive_alignments(self):
        from opening_stroke import paired_votes
        obs = {'motion':np.zeros((8,1))}
        surfaces = np.array([[1.,0.,0.,0.],[0.,0.,0.,0.],[1.,0.,0.,0.],[1.,0.,0.,0.]])
        votes = np.array([[.92,0.,0.,0.],[.91,0.,0.,0.],[.85,0.,0.,0.],[.12,0.,0.,0.]])
        with patch('opening_stroke.pair_features',side_effect=[s[:,None] for s in surfaces]), \
             patch('opening_stroke.probability',side_effect=votes):
            result, support = paired_votes(obs,2,None,None,np.zeros(4))
        self.assertAlmostEqual(result[0],.12)
        self.assertEqual(support[0],1.)

    def test_late_alignment_compares_only_visible_distal_motion(self):
        from opening_pair_review import distal_trajectory
        from unittest.mock import Mock
        refs = np.full((2, 5, 16, 16), 80., np.float32)
        mask = np.zeros_like(refs, dtype=np.uint8)
        mask[:, :, 8:11, 4:8] = 255
        refs[0, 2:, 8:11, 4:8] += 40
        refs[1, 2:, 3:6] += 80
        query = refs[0].astype(np.uint8)
        query[2:, 3:6] += 80
        flow = Mock()
        y, x = np.indices(query.shape[1:], dtype=np.float32)
        grid = np.dstack((x, y))
        flow.calc.return_value = np.zeros_like(grid)
        losses = distal_trajectory(query, refs, mask, grid, flow)
        self.assertEqual(flow.calc.call_count, 1)
        self.assertEqual(losses[0].sum(), 0)
        self.assertGreater(losses[1].sum(), 0)
        np.testing.assert_array_equal(distal_trajectory(query, refs, mask * 0, grid, flow), 0)

    def test_recover_an_abstention_only_with_two_consistent_finger_votes(self):
        from opening_pair_review import verify
        base = np.array([.60, .05, .06, .02])
        new = np.array([.16, .55, .06, .02])
        old = np.array([.10, .66, .03, .02])
        def result(previous, contact):
            return verify(None, base, new, contact, .8, .4, distal_motion=True, previous_votes=previous)
        self.assertEqual(result(old, np.ones(4)), 'L3')
        self.assertIsNone(result(old, np.zeros(4)))
        self.assertIsNone(result(old[[1, 0, 2, 3]], np.ones(4)))
        self.assertIsNone(result(None, np.ones(4)))

    def test_sticker_velocity_reverses_at_opposite_edges_of_the_layer(self):
        from opening_surface_flow import layer_velocity_map, reversed_layers
        xy = np.float32([[10,10],[20,10],[30,10],[10,20],[20,20],[30,20],[10,30],[20,30]])
        shift = np.array([1.,-.6])
        rotation = np.float32([[0.,-.12],[.12,0.]])
        velocity = (xy-[20,20]) @ rotation.T
        layer = (xy,velocity,shift,10.)
        transform,_ = layer_velocity_map(layer)
        np.testing.assert_allclose(xy @ transform[:,:2].T + transform[:,2],velocity,atol=1e-5)
        reversed_layer = reversed_layers([layer])[0]
        np.testing.assert_allclose(reversed_layer[0]+reversed_layer[1]+reversed_layer[2],xy)
        self.assertIsNone(layer_velocity_map((xy,np.tile([1.,0.],(len(xy),1)),shift,10.)))

    def test_corner_tracks_separate_layer_rotation_from_camera_translation(self):
        import cv2
        from opening_surface_flow import sticker_corner_motion, sticker_corner_rotation
        image = np.zeros((100,120,3),np.uint8)
        tiles = np.zeros_like(image)
        body = {'a':[25,68],'b':[80,68],'c':[45,86]}
        centers = dict(body)
        for x,y in body.values():
            cv2.rectangle(image,(x-5,y-5),(x+5,y+5),(20,180,90),-1)
        for y in (20,34,48):
            for x in (34,50,66,82):
                centers[str((x,y))] = [x,y]
                cv2.rectangle(tiles,(x-5,y-5),(x+5,y+5),(190,45,20),-1)
        rgb = image | tiles
        geometry = dict(pitch=15.,body=body,observedStickerCenters=centers)
        rotation = cv2.getRotationMatrix2D((58,34),7.,1.)
        moving = image | cv2.warpAffine(tiles,rotation,(120,100))
        tracks,speed = sticker_corner_motion(rgb,moving,geometry,geometry,[1.,1.])
        self.assertGreaterEqual(len(tracks[0]),5)
        self.assertGreater(speed,.05)
        _,_,spin = sticker_corner_rotation(rgb,moving,geometry,geometry,[1.,1.])
        opposite = cv2.getRotationMatrix2D((58,34),-7.,1.)
        backward = image | cv2.warpAffine(tiles,opposite,(120,100))
        _,_,reverse = sticker_corner_rotation(rgb,backward,geometry,geometry,[1.,1.])
        self.assertEqual(abs(spin),1)
        self.assertEqual(spin,-reverse)
        shifted = cv2.warpAffine(rgb,np.float32([[1,0,2],[0,1,1]]),(120,100))
        next_geometry = dict(geometry,body={k:[x+2,y+1] for k,(x,y) in body.items()})
        tracks,speed = sticker_corner_motion(rgb,shifted,geometry,next_geometry,[1.,1.])
        self.assertEqual(len(tracks[0]),0)

    def test_conflicting_hands_need_motion_at_the_same_candidate(self):
        from opening_surface_flow import resolve_opposite_hand
        digits = ('L2','L3','R2','R3')
        votes = np.array([[.02,.8,.14,.03],[.04,.86,.08,.02],[.06,.9,.12,.05]])
        skin = np.ones_like(votes)
        def resolve():
            return resolve_opposite_hand('R2',digits,(votes,skin),.8,.4)
        self.assertEqual(resolve(),'L3')
        skin[1,1] = 0
        self.assertIsNone(resolve())
        votes[0,1] = .3
        self.assertEqual(resolve(),'R2')

    def test_corner_onset_needs_local_timing_support(self):
        model = OpeningModel.__new__(OpeningModel)
        model.policy = dict(onset=.5,lag=0,finger=.5,margin=.1,surface_flow=True)
        model.locator = model.finger = None
        obs = dict(numbers=np.arange(1,11),motion=np.zeros((9,9)),corner_start=[4,5])
        with patch('opening_stroke.finger_scores',return_value=np.zeros(4)):
            with patch('opening_stroke.probability',return_value=np.array([0,0,0,0,.3,0,0,0,0])):
                self.assertEqual(model.predict(obs)['onset'],[4,5])
                self.assertEqual(model.predict(obs,reference=[2,3])['onset'],[2,3])
            with patch('opening_stroke.probability',return_value=np.array([.3,0,0,0,0,0,0,0,0])):
                self.assertIsNone(model.predict(obs)['onset'])

    def test_opposite_hand_needs_distal_review_and_repeated_contact(self):
        from opening_pair_review import verify
        base = np.array([.12, .2, .61, .03])
        votes = np.array([.95, .03, .05, .01])
        surface = np.ones(4)
        self.assertEqual(verify('R2', base, votes, surface, .7, .3), 'R2')
        self.assertEqual(verify('R2', base, votes, surface, .7, .3, distal_motion=True), 'L2')
        surface[0] = .5
        self.assertEqual(verify('R2', base, votes, surface, .7, .3, distal_motion=True), 'R2')

    def test_pad_proposals_stay_on_visible_distal_skin(self):
        from opening_pair_review import surface_sites
        mask = np.zeros((64,96),bool)
        mask[24:30,40:46] = True
        points = np.array(surface_sites(mask,np.array([41,26])))
        self.assertTrue(mask[points[:,1],points[:,0]].all())
        self.assertTrue((np.array(surface_sites(mask,np.array([2,2]))) == -20).all())

    def test_local_sticker_motion_requires_a_rigid_reference_and_two_moving_neighbors(self):
        from opening_pair_review import neighboring_motion
        positions = [[2,2],[14,2],[2,14],[24,14],[31,14]]
        a = {str(i):np.array(p,float) for i,p in enumerate(positions)}
        b = {k:p+[2.,1.] if int(k)>=3 else p for k,p in a.items()}
        pts,v,_,_ = neighboring_motion(a,b,[1.,1.],10)
        self.assertEqual(len(pts),2)
        np.testing.assert_allclose(v,[[2.,1.],[2.,1.]])
        b['4'] = a['4']
        self.assertEqual(len(neighboring_motion(a,b,[1.,1.],10)[0]),0)
        self.assertEqual(len(neighboring_motion(a,{k:p+[2.,1.] for k,p in a.items()},[1.,1.],10)[0]),0)

    def test_backtrack_requires_rest_same_spin_and_unbroken_motion(self):
        from opening_launch import earlier_rotation
        xy = np.float32([[10,10],[20,10],[30,10],[10,20],[20,20],[30,20],[10,30],[20,30]])
        velocity = (xy-[20,20]) @ np.float32([[0.,.1],[-.1,0.]])
        turn = (xy,velocity,np.zeros(2),10.)
        empty = (xy[:0],velocity[:0],np.zeros(2),10.)
        obs = dict(fps=30,launch_speeds=[0.,0.,.03,.08,.1,.1,.1],
                   corner_layer=[empty,empty,turn,turn,empty,empty,empty])
        self.assertEqual(earlier_rotation(obs,6),2)
        obs['launch_speeds'][4] = None
        self.assertIsNone(earlier_rotation(obs,6))
        obs['launch_speeds'][4] = .1
        obs['corner_layer'][3] = (xy,-velocity,np.zeros(2),10.)
        self.assertIsNone(earlier_rotation(obs,6))

    def test_static_skin_cannot_confirm_occluded_trajectory(self):
        from opening_launch import trajectory_scores
        rng = np.random.default_rng(12)
        images = rng.integers(0,256,(2,4,5,64,96),dtype=np.uint8)
        bank = dict(images=images, distal_masks=np.full_like(images,255), cameras=np.array(['a','b']))
        frames = [images[0,0,0]]*8
        np.testing.assert_array_equal(trajectory_scores(frames,1,bank),np.zeros(4))
        np.testing.assert_array_equal(trajectory_scores(frames,6,bank),np.zeros(4))

    def test_occluded_vote_needs_adjacent_alignment_and_no_stronger_rival(self):
        from opening_stroke import launch_agreement
        frames = [None]*12
        votes = np.array([[0,0,.1,0], [0,0,.2,0], [0,0,0,.3]])
        def compare(_, start, bank):
            return votes[start-2]
        with patch('opening_stroke.trajectory_scores',side_effect=compare):
            np.testing.assert_array_equal(launch_agreement(frames,3,None,None),0)
            votes[2,3] = .03
            self.assertAlmostEqual(launch_agreement(frames,3,None,None)[2],.1)
            votes[0,2] = 0
            np.testing.assert_array_equal(launch_agreement(frames,3,None,None),0)

    def test_support_comparison_removes_body_translation(self):
        from opening_support import fixed_cube_frames
        image = np.zeros((64,96),np.uint8)
        image[20:27,30:40] = 165
        layer = (np.zeros((5,2)),np.zeros((5,2)),np.array([1.,0.]),10.)
        frames = [np.roll(image,i,axis=1) for i in range(7)]
        obs = dict(registration=frames,corner_layer=[layer]*6,local_layer=[layer]*6)
        aligned,_ = fixed_cube_frames(obs,0)
        np.testing.assert_array_equal(aligned,np.stack([image]*4))
        self.assertIsNone(fixed_cube_frames(obs,1))

    def test_support_identity_needs_consecutive_evidence_and_a_verified_turn(self):
        from opening_support import supported_candidate
        obs = dict(numbers=np.arange(12),corner_start=[3,4])
        nomination = np.array([.05,.2,.1,.6])
        votes = [np.array([0.,0.,0.,v]) for v in (.1,.3,.2)]
        with patch('opening_support.support_scores',side_effect=votes):
            self.assertEqual(supported_candidate(obs,3,None,nomination),('R3',.2))
        votes[1] *= 0.
        with patch('opening_support.support_scores',side_effect=votes):
            self.assertEqual(supported_candidate(obs,3,None,nomination),('R3',0.))
        obs['corner_start'] = [7,8]
        self.assertEqual(supported_candidate(obs,3,None,nomination),(None,0.))

    def test_support_comparison_needs_motion_on_both_fingers(self):
        from opening_support import paired_motion_advantage
        rng = np.random.default_rng(31)
        roles = rng.normal(120,30,(2,4,16,16)).astype(np.float32)
        masks = np.zeros((2,4,16,16),np.float32)
        masks[0,:,:8] = 1
        masks[1,:,8:] = 1
        for i in range(2):
            advantage = paired_motion_advantage(roles,roles[i],masks)
            self.assertGreater(advantage[i],.4)
            self.assertLessEqual(advantage[1-i],0.)
        frozen = np.repeat(roles[0,:1],4,axis=0)
        np.testing.assert_array_equal(paired_motion_advantage(roles,frozen,masks),0.)
        masks[1] *= 0
        self.assertEqual(paired_motion_advantage(roles,roles[0],masks)[0],0.)

    def test_layer_direction_review_rejects_reversals(self):
        from opening_support import layer_spin
        self.assertEqual(layer_spin(dict(sticker_spins=[0,1,0,1]),0),1)
        self.assertEqual(layer_spin(dict(sticker_spins=[-1,0,-1]),0),-1)
        self.assertEqual(layer_spin(dict(sticker_spins=[1,-1]),0),0)
        self.assertEqual(layer_spin(dict(sticker_spins=[1]),0),0)

    def test_contact_onset_respects_prior_turn_and_explicit_interval(self):
        from opening_launch import contact_launch_candidate
        obs = dict(numbers=np.arange(5, 12), corner_start=[8, 9],
                   launch_speeds=[.01, .01, .01, .07, None, .09], sticker_spins=[0, 0, 0, 1, 1, -1])
        self.assertEqual(contact_launch_candidate(obs, None), 3)
        self.assertIsNone(contact_launch_candidate(dict(obs, measured=[7, 8]), [7, 8]))
        self.assertIsNone(contact_launch_candidate(dict(obs, sticker_spins=[0, 1, 0, 1, 1, 0]), [6, 7]))
        model = OpeningModel.__new__(OpeningModel)
        model.policy = dict(bilateral_review=dict(finger_cut=.04))
        with patch.object(model, '_review_finger', return_value={'onset': [9, 10]}) as review:
            self.assertEqual(model.predict(obs, reference=[9, 10]), {'onset': [9, 10]})
            review.assert_called_once_with(obs, [9, 10])

    def test_alternate_onset_requires_contact_on_the_proposed_finger(self):
        model = OpeningModel.__new__(OpeningModel)
        model.policy = dict(bilateral_review=dict(finger_cut=.04))
        model.pair_bank = {}
        old = dict(onset=None, driver=None)
        candidate = dict(onset=[2, 3], driver='L3', bilateralReview=dict(finger=dict(L2=0., L3=.18, R2=0., R3=0.)))
        # The neighboring finger touches the moving sticker but L3 has no contact witness.
        features = np.ones((4, 8))
        features[1, -3] = 0.
        with patch('opening_stroke.contact_launch_candidate', return_value=1), \
                patch.object(model, '_review_finger', side_effect=[old, candidate]), \
                patch('opening_stroke.pair_features', return_value=features):
            self.assertEqual(model.predict(dict(corner_start=[2, 3])), old)

    def test_neighbor_onset_needs_the_same_moving_stickers_after_contact(self):
        from opening_launch import continuing_neighbors
        centers = np.array([[0., 0.], [10., 0.], [0., 8.]])
        velocity = np.array([[.5, 0.], [.6, 0.], [0., 0.]])
        shift = np.array([1., -.5])
        first = (centers, velocity, shift, 10.)
        next_centers = centers + velocity + shift
        self.assertTrue(continuing_neighbors(first, (next_centers, velocity, shift, 10.)))
        self.assertFalse(continuing_neighbors(first, (next_centers, -velocity, shift, 10.)))
        self.assertFalse(continuing_neighbors(first, (next_centers[:1], velocity[:1], shift, 10.)))
        self.assertFalse(continuing_neighbors(first, (next_centers + 3., velocity, shift, 10.)))

    def test_backdating_requires_contact_and_an_unbroken_moving_episode(self):
        from opening_launch import first_loaded_interval
        layer = (np.empty((0, 2)), np.empty((0, 2)), np.zeros(2), 10.)
        obs = dict(numbers=np.arange(1, 8), fps=30, motion=np.zeros((6, 9)),
                   hands=np.zeros((6, 4, 11)), local_layer=[layer]*6, corner_start=[3, 4],
                   launch_speeds=[.003, .004, .05, None, .04, .06], sticker_spins=[0, 0, 1, 1, 1, 1])
        with patch('opening_launch.pad_tracks_layer', return_value=True):
            self.assertEqual(first_loaded_interval(obs, 5, 0, {}), (2, 'pad-and-layer'))
            for change in [dict(sticker_spins=[0, 0, 1, 0, 1, 1]),
                           dict(sticker_spins=[0, 0, 1, -1, 1, 1]),
                           dict(launch_speeds=[.003, None, .05, None, .04, .06])]:
                self.assertIsNone(first_loaded_interval(dict(obs, **change), 5, 0, {}))
        with patch('opening_launch.pad_tracks_layer', return_value=False):
            self.assertIsNone(first_loaded_interval(obs, 5, 0, {}))

    def test_release_refinement_needs_measured_rest_and_sustained_layer_travel(self):
        from opening_launch import layer_moves_one_interval_later
        motion = np.zeros((3, 9))
        motion[:, 3] = [.004, .09, .12]
        motion[:, 4] = [3, 3, 2]
        obs = dict(motion=motion, launch_speeds=[.004, .06, .10], sticker_spins=[0, -1, -1])
        self.assertTrue(layer_moves_one_interval_later(obs, 0))
        self.assertTrue(layer_moves_one_interval_later(dict(obs, sticker_spins=[0, 0, -1]), 0))
        for change in [
            dict(launch_speeds=[None, .06, .10]),      # missing evidence is not rest
            dict(sticker_spins=[-1, -1, -1]),          # layer already turning
            dict(sticker_spins=[0, 0, 0]),             # only translational motion
            dict(launch_speeds=[.004, None, .10], sticker_spins=[0, 0, -1]),
            dict(motion=motion[:2]),                   # clip ends before corroboration
        ]:
            with self.subTest(change=change):
                self.assertFalse(layer_moves_one_interval_later(dict(obs, **change), 0))
        motion[0, 4] = 0
        self.assertFalse(layer_moves_one_interval_later(obs, 0))
        motion[0, 4] = 3
        motion[2, 3] = .001
        self.assertFalse(layer_moves_one_interval_later(obs, 0))

    def test_corner_onset_needs_rest_and_two_motion_estimates(self):
        from opening_launch import confirmed_corner_launch
        obs = dict(launch_speeds=[.01, .1, None, .19, .10], sticker_spins=[0, -1, 0, -1, -1])
        self.assertTrue(confirmed_corner_launch(obs, 1))
        for speeds, spins in [
            ([.10, .1, None, .19, .10], obs['sticker_spins']),  # starts moving before the candidate
            ([.01, .1, None, .02, .01], obs['sticker_spins']),  # only a momentary jolt
            (obs['launch_speeds'], [0, -1, 1, -1, -1]),        # reversal in the gap
            (obs['launch_speeds'], [0, -1, 0, 0, -1]),         # insufficient rotation
        ]:
            with self.subTest(speeds=speeds, spins=spins):
                self.assertFalse(confirmed_corner_launch(dict(launch_speeds=speeds, sticker_spins=spins), 1))

    def test_bilateral_veto_does_not_assign_a_digit_without_finger_evidence(self):
        from opening_bilateral import adjudicate
        left = np.array([.8,.8,0.,0.])
        weak = np.array([.04,.05,0.,0.])
        self.assertIsNone(adjudicate('R3',left,weak,.5,.10))
        self.assertEqual(adjudicate('L2',left,weak,.5,.10),'L2')
        self.assertEqual(adjudicate('R3',left,weak,.90,.10),'R3')
        strong = np.array([.01,.23,0.,0.])
        self.assertEqual(adjudicate('R3',left,strong,.5,.10),'L3')
        self.assertEqual(adjudicate('L2',left,strong,.5,.10),'L3')
        self.assertEqual(adjudicate('R3',left,strong,.90,.10),'L3')
        self.assertEqual(adjudicate('R3',left*.2,strong,.90,.10),'R3')

    def test_view_coverage_needs_two_distinct_reference_cameras(self):
        from opening_bilateral import view_distance
        cameras = np.stack([np.full((4, 4, 16, 24), value, np.uint8) for value in (0, 30, 90)])
        query = cameras[0, 0]
        self.assertEqual(view_distance(query, cameras), 30.)
        self.assertEqual(view_distance(query, cameras, exclude=0), 90.)
        self.assertEqual(view_distance(cameras[2, 0], cameras), 60.)

    def test_unmatched_view_produces_no_review_evidence(self):
        from opening_bilateral import bilateral_evidence
        obs = dict(numbers=np.arange(9), motion=np.ones(8), measured=[1, 2],
                   registration=np.full((9, 64, 96), 180, np.uint8))
        bank = dict(layouts=np.zeros((3, 4, 4, 16, 24), np.uint8), view_cut=20.)
        hands, digits = bilateral_evidence(obs, 1, bank)
        np.testing.assert_array_equal(hands, 0.)
        np.testing.assert_array_equal(digits, 0.)

    def test_static_or_overlapping_hands_give_no_side_witness(self):
        from opening_bilateral import compare_role
        rng = np.random.default_rng(47)
        ref = rng.uniform(30,200,(4,16,16)).astype(np.float32)
        hands = np.zeros((4,2,16,16),np.float32)
        hands[:,0,:,:8] = 1
        hands[:,1,:,8:] = 1
        query = ref.copy()
        query[:,:,8:] = ref[0,:,8:]
        score = compare_role(query,ref,hands,hands,0)
        self.assertGreater(score[0],.9)
        self.assertGreater(score[1],.9)
        frozen = np.repeat(ref[:1],4,axis=0)
        np.testing.assert_array_equal(compare_role(frozen,ref,hands,hands,0),0.)
        hands[:,1] = hands[:,0]
        self.assertEqual(compare_role(query,ref,hands,hands,0)[0],0.)
