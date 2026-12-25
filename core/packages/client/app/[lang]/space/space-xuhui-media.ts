import { arcade } from './space-xuhui-media-arcade';
import { norbuland } from './space-xuhui-media-nobu';
import { plot } from './space-xuhui-plot';
import { tencent } from './space-xuhui-media-tencent';

export const mediaSites=[{
  key:'westBundMediaTencent',ways:[863990737],
  build:plot('Tencent Shanghai Headquarters',[-317,428],tencent),
},{
  key:'westBundMediaNobu',ways:[863990738],
  build:plot('Norbuland Centre',[-185.45,432.5],norbuland),
},{
  key:'westBundMediaArcade',ways:[1160634221,1160634222,1160634223],
  build:plot('Norbuland Garden Galleries',[-203,476],arcade),
}];
