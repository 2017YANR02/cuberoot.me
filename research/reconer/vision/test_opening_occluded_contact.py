import unittest
from unittest.mock import patch

import cv2
import numpy as np

from opening_occluded_contact import (accelerating_layer, corroborated_pad, proximal_contact, release_contact,
                                      review_occluded_contact, tracked_joints)


class OccludedContactTest(unittest.TestCase):
    def setUp(self):
        self.frames = [np.zeros((100,100,3),np.uint8) for _ in range(6)]
        def joints(x,y):
            return [(x,y),(x+.05,y),(x+.1,y),(x+.15,y)]
        self.views = []
        for i in range(6):
            active = dict(R2=joints(.55,.45),vote='R2')
            if i==5:
                active['R3'] = joints(.55,.55)
            support = dict(L2=joints(.1,.5))
            self.views.append(dict(rightUpright=active.copy(),rightInverted=active.copy(),
                                   leftUpright=support.copy(),leftInverted=support.copy()))

    def evaluate(self,tracked=None):
        def ballots(first,last,pose,following,**kwargs):
            return {pose['vote']:np.array([1.,0.])} if 'vote' in pose else {}
        if tracked is None:
            tracked = lambda *args:np.ones((2,3),bool)
        with patch('opening_occluded_contact.rim_drivers',side_effect=ballots), \
             patch('opening_occluded_contact.tracked_joints',side_effect=tracked):
            return release_contact(self.frames,self.views)

    def test_late_separation_can_confirm_an_earlier_contact(self):
        self.assertEqual(self.evaluate(),('R2',5))
        self.views[-1]['rightInverted'].pop('R3')
        self.assertIsNone(self.evaluate())

    def test_competing_contact_or_changed_digit_blocks_attribution(self):
        self.views[1]['leftUpright']['vote'] = 'L2'
        self.assertIsNone(self.evaluate())
        self.views[1]['leftUpright'].pop('vote')
        self.views[2]['rightInverted']['vote'] = 'R3'
        self.assertIsNone(self.evaluate())

    def test_track_must_survive_both_directions_to_release(self):
        good,bad = np.ones((2,3),bool),np.zeros((2,3),bool)
        self.assertIsNone(self.evaluate(iter([good]*9+[bad])))

    def test_missing_proximal_or_overlapping_support_cannot_confirm_a_track(self):
        active = self.views[3]['rightUpright']
        tip_chain = active.pop('R2')
        self.assertIsNone(self.evaluate())
        active['R2'] = tip_chain
        for key in ('leftUpright','leftInverted'):
            self.views[0][key]['L2'] = tip_chain
        self.assertIsNone(self.evaluate())

    def test_optical_flow_checks_target_joint_positions(self):
        rng = np.random.default_rng(105)
        gray = rng.integers(0,255,(96,96),np.uint8)
        nxt = cv2.warpAffine(gray,np.float32([[1,0,2],[0,1,1]]),(96,96))
        seeds = np.array([[[25,25],[37,36],[47,45]],[[50,25],[60,36],[68,45]]])
        targets = seeds+[2,1]
        self.assertTrue(tracked_joints(gray,nxt,seeds,targets,1.).all())
        targets[0,1] += 6
        self.assertFalse(tracked_joints(gray,nxt,seeds,targets,1.)[0,1])

    def test_body_rotation_and_missing_interval_cannot_confirm_layer(self):
        onset = (1.3,.1,.04)
        later = (2.1,.1,.07)
        prep = (.3,.1,.02)
        self.assertTrue(accelerating_layer([prep,onset,later],1))
        for alternative in (None,(2.1,1.,.07),(-2.1,.1,.07),(1.1,.1,.07)):
            self.assertFalse(accelerating_layer([prep,onset,alternative],1))
        self.assertFalse(accelerating_layer([prep,onset],1))

    def test_proximal_identity_requires_separate_tracked_neighbor_and_quiet_support(self):
        votes = {key:[{} for _ in range(3)] for key in self.views[0]}
        for key in ('rightUpright','rightInverted'):
            votes[key] = [{'R2':np.array([1.,0.])} for _ in range(3)]
            for view in self.views[:3]:
                view[key]['R3'] = [None,(.6,.53),None,None]
        def observed(first,last,seeds,*unused):
            return np.ones(seeds.shape[:-1],bool)
        def result():
            return proximal_contact(self.frames,self.views,votes)
        with patch('opening_occluded_contact.tracked_joints',side_effect=observed):
            self.assertEqual(result(),'R2')
            votes['leftInverted'][0] = {'L2':np.array([0.,1.])}
            self.assertEqual(result(),'R2')
            votes['leftInverted'][1] = votes['leftInverted'][0]
            self.assertIsNone(result())
            votes['leftInverted'][1] = {}
            self.views[1]['rightInverted']['R3'][1] = (.6,.45)
            self.assertIsNone(result())
            self.views[1]['rightInverted']['R3'][1] = (.6,.53)
        def no_neighbor(first,last,seeds,*unused):
            return np.full(seeds.shape[:-1],seeds.shape[1]>1)
        with patch('opening_occluded_contact.tracked_joints',side_effect=no_neighbor):
            self.assertIsNone(result())

    def test_conflicting_crop_labels_must_refer_to_the_same_tracked_pad(self):
        from pathlib import Path
        paths = [Path(f'{n}.png') for n in range(4)]
        direction = np.array([1.,0.])
        finger = self.views[0]['rightUpright']['R2']
        pair = {'R2':finger,'R3':[(x,y+.1) for x,y in finger]}
        full = {f.stem:dict(original=pair,reflected=pair) for f in paths}
        crops = [dict(upright=pair,inverted={'L2':finger}) for _ in range(2)]
        votes = dict(upright=[{},dict(R2=direction),{}],inverted=[{},dict(L2=direction),{}])
        with patch('opening_occluded_contact.native_proposals',return_value=full), \
             patch('opening_occluded_contact.rim_drivers',return_value={'R2':direction}), \
             patch('opening_occluded_contact.tracked_joints',return_value=np.ones((2,3),bool)):
            self.assertEqual(corroborated_pad(paths,self.frames[:4],crops,votes),'R2')
            crops[1]['inverted'] = {'L2':[(x-.3,y) for x,y in finger]}
            self.assertIsNone(corroborated_pad(paths,self.frames[:4],crops,votes))

    def test_existing_attribution_and_absent_turn_are_preserved(self):
        for result in (dict(onset=[11,12],driver='L3'),dict(onset=None,driver=None)):
            self.assertIs(review_occluded_contact({},result),result)
