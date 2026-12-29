import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { auroraEdge } from './space-shanghai-pudong-edge-aurora';
import { citiEdge } from './space-shanghai-pudong-edge-citi';
import { foxconnEdge } from './space-shanghai-pudong-edge-foxconn';
import { ifcEdge } from './space-shanghai-pudong-edge-ifc';
import { mandarinEdge } from './space-shanghai-pudong-edge-mandarin';
import { mifaEdge } from './space-shanghai-pudong-edge-mifa';
import { museumEdge } from './space-shanghai-pudong-edge-museum';
import { pearlEdge } from './space-shanghai-pudong-edge-pearl';
import { regentEdge } from './space-shanghai-pudong-edge-regent';
import { shangrilaEdge } from './space-shanghai-pudong-edge-shangrila';

export const pudongEdgeAdditions: ShanghaiSite[] = [
  mifaEdge, foxconnEdge, mandarinEdge, ifcEdge, pearlEdge,
  museumEdge, shangrilaEdge, auroraEdge, citiEdge, regentEdge,
];
