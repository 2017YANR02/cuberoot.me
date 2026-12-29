import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { banyanFinish } from './space-shanghai-north-finish-banyan';
import { cruiseFinish } from './space-shanghai-north-finish-cruise';
import { hyattFinish } from './space-shanghai-north-finish-hyatt';
import { jiayuFinish } from './space-shanghai-north-finish-jiayu';
import { magnoliaFinish } from './space-shanghai-north-finish-magnolia';
import { regentFinish } from './space-shanghai-north-finish-regent';
import { sevenFinish } from './space-shanghai-north-finish-seven';
import { shippingFinish } from './space-shanghai-north-finish-shipping';
import { sixFinish } from './space-shanghai-north-finish-six';
import { wFinish } from './space-shanghai-north-finish-w';

export const northFinishAdditions: ShanghaiSite[] = [
  regentFinish, hyattFinish, cruiseFinish, wFinish, magnoliaFinish,
  shippingFinish, jiayuFinish, sixFinish, sevenFinish, banyanFinish,
];
