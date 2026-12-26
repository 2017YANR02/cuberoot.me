import { luminaPodium } from './space-xuhui-lumina-podium';
import { plot } from './space-xuhui-plot';
import { luminaTower, officeCentre } from './space-xuhui-lumina-tower';

export const luminaSites=[{
  key:'westBundLumina', ways:[863990736],
  build:plot('Lumina Shanghai',officeCentre,luminaTower),
},{
  key:'westBundLuminaPodium', ways:[863990735],
  build:plot('Lumina Shanghai mall',[-193,334],luminaPodium),
}];
