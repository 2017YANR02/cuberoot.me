import { domeCourt } from './space-xuhui-dome-court';
import { domeTower, towerCentre } from './space-xuhui-dome-tower';
import { plot } from './space-xuhui-plot';
import { domeGantry } from './space-xuhui-dome-gantry';
import { domeBays } from './space-xuhui-dome-bays';
import { centre, domeShell } from './space-xuhui-dome-shell';

const domeWay=321093879;
export const domeSites=[{
  key:'westBundDome', ways:[domeWay],
  build:plot('West Bund Dome',centre,p=>{
    domeShell(p);
    domeBays(p);
    domeGantry(p);
  }),
},{
  key:'westBundDomePlaza', ways:[], requires:[domeWay],
  build:plot('Dome apron', [79,186], domeCourt),
},{
  key:'westBundDomeTower', ways:[863990762],
  build:plot('West Bund corner', towerCentre, domeTower),
}];
