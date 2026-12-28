import { localFace, planPoint, type Plan } from './space-shanghai-block';
import { trace } from './space-shanghai-magnolia-mall-plan';

// The principal pool and crescent-shaped shallow lounge follow the rooftop
// photograph in Hongkou Yearbook 2024, PDF p. 64. World X east / Z south.
const edge = localFace(-590.5, 368, -.492);
const basin = (points: Plan) => trace(points.map(([x,z])=>planPoint(edge,x,z)),3);
export const wetPools: Plan[] = [
  basin([
    [-6.03,-8.2],[-5.46,-11.66],[-3.13,-14.44],[.1,-15.612],[3.72,-15.885],
    [6.38,-14.65],[9.91,-12.136],[13.23,-11.773],[23.12,-12.346],[26.44,-11.459],
    [28.47,-9.136],[28.16,-6.603],[26.44,-4.632],[23.14,-3.962],[12.22,-3.712],
    [5.515,-3.04],[-1.262,-3.243],[-4.617,-5.132],
  ]),
  basin([
    [-42.419,-13.675],[-40.327,-13.792],[-37.704,-12.604],[-33.813,-11.281],
    [-28.331,-10.726],[-23.462,-10.889],[-21.281,-10.083],[-20.72,-7.488],
    [-21.057,-4.557],[-22.381,-3.353],[-26.443,-3.365],[-32.922,-4.596],
    [-37.9,-6.696],[-41.466,-9.485],[-42.775,-11.836],
  ]),
];
