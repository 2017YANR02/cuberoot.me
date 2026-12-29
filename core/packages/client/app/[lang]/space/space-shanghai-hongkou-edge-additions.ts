import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { amberEdge } from './space-shanghai-hongkou-edge-amber';
import { courtEdge } from './space-shanghai-hongkou-edge-court';
import { eastEdge } from './space-shanghai-hongkou-edge-east';
import { oceanEdge } from './space-shanghai-hongkou-edge-ocean';
import { pujiangEdge } from './space-shanghai-hongkou-edge-pujiang';
import { rafflesEdge } from './space-shanghai-hongkou-edge-raffles';
import { ruifengEdge } from './space-shanghai-hongkou-edge-ruifeng';
import { sevenEdge } from './space-shanghai-hongkou-edge-seven';
import { sinopecEdge } from './space-shanghai-hongkou-edge-sinopec';
import { sixEdge } from './space-shanghai-hongkou-edge-six';

export const hongkouEdgeAdditions: ShanghaiSite[] = [
  courtEdge, amberEdge, rafflesEdge, pujiangEdge, sixEdge,
  sevenEdge, oceanEdge, sinopecEdge, ruifengEdge, eastEdge,
];
