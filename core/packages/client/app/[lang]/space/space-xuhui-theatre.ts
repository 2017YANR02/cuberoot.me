import { type Plot, plot } from './space-xuhui-plot';
import { centre, cladding, glazing, perimeter } from './space-xuhui-theatre-shell';
import { windows } from './space-xuhui-theatre-glazing';
import { playhousePlaza } from './space-xuhui-theatre-plaza';
import { riverPier } from './space-xuhui-theatre-pier';
import { gateFour, gateTwo } from './space-xuhui-theatre-gate';
import { dreamSquare } from './space-xuhui-theatre-square';
import { dreamWharf } from './space-xuhui-theatre-wharf';
import { dockStage } from './space-xuhui-theatre-dock';
import { roof } from './space-xuhui-theatre-roof';

function playhouse(p:Plot){
  p.surface('gfrc','gate',0xeeeae3,.08,.635,.029);
  p.surface('warm-gfrc','gate',0xe6e1d8,.08,.651,.024);
  p.paint('joint',0xb2a695,.06,.73,.023);
  p.paint('return',0xd3cdbf,.09,.647,.119);
  p.surface('clay','gate',0xa87046,.037,.73,.291);
  p.paint('linen',0x675947,.09,.703,.615);
  p.paint('led',0x0a163d,.04,.761,.914);
  p.paint('indigo',0x3357bb,.08,.458,1.153);
  p.paint('seafoam',0x53c7e7,.08,.44,1.622);
  p.paint('skyline',0xefebdf,.12,.315,1.93);
  p.paint('coral',0xe64a3a,.08,.472,1.87);
  p.paint('gold-title',0xd4a767,.46,.297,2.79);
  p.surface('tile','concrete',0x929ba0,.11,.625,.014);
  const wings=perimeter();
  for(const s of wings){
    cladding(p,s);
    for(const opening of glazing[s.face])windows(p,s,opening);
  }
  roof(p,wings);
}

const theatre=[863990759];

export const theatreSites=[{
  key:'westBundTheatre',ways:theatre,
  build:plot('West Bund Grand Theatre',centre,playhouse),
},{
  key:'westBundPlayhousePlaza',ways:[],requires:theatre,
  greens:['way/870546903'],replanted:['way/870546903'],
  build:plot('West Bund Theatre Square',[207,171],playhousePlaza),
},{
  key:'westBundPier',ways:[],requires:theatre,
  build:plot('West Bund River Piers',[275,145],riverPier),
},{
  key:'westBundGate2',ways:[863990745,863990746,863990747],
  build:plot('Gate M Building 2',[213,335],gateTwo),
},{
  key:'westBundGate4',ways:[863990756,863990754],
  build:plot('Gate M Building 4',[209,399],gateFour),
},{
  key:'westBundDreamSquare',ways:[],requires:[863990745,863990756],
  build:plot('Gate M Dream Square',[216,323],dreamSquare),
},{
  key:'westBundDreamPier',ways:[],requires:[863990745,863990756],
  build:plot('Gate M Wave Wharf',[282,308],dreamWharf),
},{
  key:'westBundDockStage',ways:[],requires:[863990756],
  build:plot('Gate M Shipyard',[270,446],dockStage),
}];

