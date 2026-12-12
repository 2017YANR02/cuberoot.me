import unittest
import numpy as np

from opening_pad_follow import physical_digit, supported_contact, review_pad_follow


class TrackedPadTests(unittest.TestCase):
    def test_cropped_hand_label_can_flip_while_the_finger_stays_identifiable(self):
        index = np.array([[.05,.3],[.15,.3],[.25,.3],[.35,.3]])
        middle = index + [0,.15]
        full = {'L2':index, 'L3':middle, 'R2':index+[.5,0]}
        size = np.array([200,200])
        self.assertEqual(physical_digit({'R2':index},'R2',full,size), 'L2')
        self.assertIsNone(physical_digit({'R3':index},'R3',full,size))
        self.assertIsNone(physical_digit({'R2':index},'R2',dict(full,L3=index),size))

    def test_duplicate_views_and_competing_temporal_contacts(self):
        direction = np.array([1.,0.])
        one = [(3, view, direction, .4) for view in ('original','leftUpright')]
        self.assertIsNone(supported_contact({'L2':one}))
        active = one + [(4,'leftUpright',direction,.35)]
        self.assertEqual(supported_contact({'L2':active}), 'L2')
        self.assertIsNone(supported_contact({'L2':active,'R2':active}))

    def test_no_event_or_independently_supported_call_keeps_existing_result(self):
        for result in (dict(driver=None,onset=None),
                       dict(driver='R2',onset=[4,5],bilateralReview=dict(initial='R2',hand=[0,.8]))):
            self.assertIs(review_pad_follow({}, result), result)


if __name__ == '__main__':
    unittest.main()
