import { arcade } from './space-xuhui-media-arcade';
import { norbuland } from './space-xuhui-media-nobu';
import { plot } from './space-xuhui-plot';
import { tencent } from './space-xuhui-media-tencent';
import { mediaCinema } from './space-shanghai-media-port-cinema';
import { mediaPortOffices } from './space-shanghai-media-port-wings';
import { mediaGarden } from './space-shanghai-media-port-garden';
import { mediaProduction } from './space-shanghai-media-port-tower';
import { mediaStudios } from './space-shanghai-media-port-studios';
import { factory } from './space-shanghai-gate-m-factory';
import { gateNorth } from './space-shanghai-gate-m-north';
import { gateSilo } from './space-shanghai-gate-m-silo';
import { gateHotel, gateQuay } from './space-shanghai-gate-m-hotel';
import { gateSite,quayside,courtPlanting,pavementCafe } from './space-shanghai-gate-m-promenade';
import { quayTerrace } from './space-shanghai-gate-m-terrace';
import { quayLots } from './space-shanghai-gate-m-plan';

export const mediaSites=[{
  key:'westBundMediaTencent',ways:[863990737],
  build:plot('Tencent Shanghai Headquarters',[-317,428],tencent),
},{
  key:'westBundMediaNobu',ways:[863990738],
  build:plot('Norbuland Centre',[-185.45,432.5],norbuland),
},{
  key:'westBundMediaArcade',ways:[1160634221,1160634222,1160634223],
  build:plot('Norbuland Garden Galleries',[-203,476],arcade),
},mediaCinema,...mediaPortOffices,mediaGarden,mediaProduction,mediaStudios,
  factory,gateHotel,gateQuay,quayside,courtPlanting,pavementCafe,gateNorth,gateSilo,
  gateSite('westBundWharfTerrace','Gate M stepped esplanade',quayLots,quayTerrace)];
