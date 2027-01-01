import { curveYards } from './space-shanghai-huabin-yuannan-curve-plan';
import { firstApartments } from './space-shanghai-huabin-yuannan-one';

export const curveSites=curveYards.map(({plot,rows})=>firstApartments(plot,rows));
