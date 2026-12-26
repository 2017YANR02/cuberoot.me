import { plot } from './space-xuhui-plot';
import { stations, twins } from './space-xuhui-twins-layout';
import { glassPalette, towerWall } from './space-xuhui-twins-wall';
import { forecourt } from './space-xuhui-twins-court';
import { aiPlaza } from './space-xuhui-twins-plaza';
import { hotel } from './space-xuhui-twins-hotel';
import { gardenRamp } from './space-xuhui-twins-ramp';
import { wing } from './space-xuhui-twins-podium';
import { skirt, towerLobby } from './space-xuhui-twins-skirt';

const towers=twins.map(t=>({
  key:t.key,ways:t.ways,
  build:plot(t.west?'AI Tower W':'AI Tower X',t.center,p=>{
    const ring=stations(t);
    glassPalette(p);
    towerWall(p,t,ring);
    towerLobby(p,t,ring);
    skirt(p,t,ring);
    wing(p,t,ring);
    forecourt(p,t);
    if(t.west)hotel(p,ring);
    else gardenRamp(p,ring);
  }),
}));

export const twinsSites=[...towers,{
  key:'westBundAIPlaza',ways:[1159159174],
  build:plot('AI Plaza',[-313,49],aiPlaza),
}];
