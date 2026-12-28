import { rivers, coasts } from './space-shanghai-ocean-aquarium-shallows';
import type { Plan } from './space-shanghai-block';
import { billabong, ocean, entry, upper, third } from './space-shanghai-ocean-aquarium-layout';
import { edge, sheet, type Kit } from './space-shanghai-ocean-aquarium-kit';
import { guards, escalator } from './space-shanghai-ocean-aquarium-flights';
import { arrivals } from './space-shanghai-ocean-aquarium-lobby';

function topFloor(q:Kit) {
  const {m}=q;
  const ring:Plan=[[18.42,18.81],[11.67,19.985],[2.45,10.5],[-4.33,8.91],[-7.49,5.64],[-4.23,-.212],
    [-1.01,-3.61],[-1.01,-14.87],[-6.61,-14.87],[-13.92,-12.7],[-13.92,5.99],[-14.98,9.69],
    [-24.52,9.69],[-25.43,-3.51],[-25.43,-20.57],[-22.52,-24.05],[2.28,-24.05],
    [4.22,-20.86],[4.22,-2.62],[8.37,2.28],[14.55,10.63],[18.42,14.62]];
  sheet(m.slate,ring,third,[entry.slot(third).points,billabong.slot(third,.655).points]);
  sheet(m.navy,ring,11.61,[],false);
  edge(m.deep,ring,third,11.61,true);
  guards(q,entry,third);
  guards(q,billabong,third,.655);
}
function middleFloor(q:Kit) {
  const {m}=q;
  const ring:Plan=[[-23.77,-18.32],[-17.95,-20.63],[-8.73,-20.63],[-8.73,-24.91],[20.68,-24.91],
    [22.03,-15.73],[22.03,20.84],[13.76,29.56],[5.92,29.56],[-2.61,22.42],[-15.16,20.38],
    [-18.32,15.22],[-18.32,6.96],[-23.77,6.96]];
  sheet(m.slate,ring,upper,[entry.slot(upper).points,ocean.slot(upper).points]);
  sheet(m.belt,ring,8.277,[entry.slot(8.277).points,billabong.slot(8.277,.655).points],false);
  edge(m.navy,ring,upper,8.277,true);
  guards(q,entry,upper);
  guards(q,ocean,upper);
}
export function galleries(q:Kit) {
  arrivals(q);
  escalator(q,entry,'entry');
  topFloor(q);
  escalator(q,billabong,'glass');
  middleFloor(q);
  rivers(q);
  coasts(q);
}
