import { Plants } from './space-xuhui-botany';
import { plot } from './space-xuhui-plot';
import { mallFinishes } from './space-xuhui-dome-mall-common';
import { threeArcade } from './space-xuhui-dome-mall-three';
import { mallCafe, mallDeck } from './space-xuhui-dome-mall-terrace';
import { mallThreshold } from './space-xuhui-dome-mall-threshold';
import { oneRoof } from './space-xuhui-dome-mall-canopy';
import { oneCourt } from './space-xuhui-dome-mall-court';
import { mallOne } from './space-xuhui-dome-mall-one';
import { mallEast } from './space-xuhui-dome-mall-east';
import { posterPalette } from './space-xuhui-dome-mall-screen';
import { mallGround } from './space-xuhui-dome-mall-ground';
import { mallRise } from './space-xuhui-dome-mall-rise';
import { threeRoof } from './space-xuhui-dome-mall-roof';
import { threeVeil } from './space-xuhui-dome-mall-scales';

export const gateMSites=[{
  key:'westBundGate1',ways:[863990744],
  build:plot('Gate M 1',[124,330],p=>{
    mallFinishes(p);
    p.paint('copper',0xa86244,.535,.416,.114);
    posterPalette(p);
    mallEast(p);
    mallOne(p);
    const plants=new Plants(p);
    mallThreshold(p,plants);
    oneRoof(p,plants);
    oneCourt(p,plants);
    plants.flush();
  }),
},{
  key:'westBundGate3',ways:[863990757],
  build:plot('Gate M 3',[137,396],p=>{
    mallFinishes(p);
    threeVeil(p);
    threeArcade(p);
    const plants=new Plants(p);
    threeRoof(p,plants);
    mallDeck(p,plants);
    plants.flush();
  }),
},{
  key:'westBundGatePlaza',ways:[],requires:[863990744,863990757],
  build:plot('Gate M terraces',[128,367],p=>{
    mallFinishes(p);
    mallRise(p);
    const plants=new Plants(p);
    mallCafe(p,plants);
    mallGround(p,plants);
    plants.flush();
  }),
}];
