import {
  bayEnd, bayStart, brickBaysKey, brickCars, brickCarsKey, brickDrive as y, brickLot,
  carLampStations, fenceSide, lotEast, lotWest, parkingRows, pitch, spaces,
} from './space-shanghai-banks31-nanmatou-brick-bays-plan';
import { atBrick, brickAxis } from './space-shanghai-banks31-nanmatou-brick-plan';
import { parkedCars } from './space-shanghai-banks31-nanmatou-cars';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { cycleShop } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

type Frame=ReturnType<typeof stations>;

function pavement({box}:Frame) {
  for(const [i,v] of parkingRows.entries()) {
    for(let j=0;j<=spaces;j++)
      box('chalk',bayStart+j*pitch,v,y+.012,.094,5.115,.023);
    if(i===1)continue;
    const sign=i===2?1:-1;
    box('chalk',(bayStart+bayEnd)/2,v+sign*2.542,y+.014,bayEnd-bayStart+.094,.093,.026);
    for(let j=0;j<spaces;j++) {
      const u=bayStart+(j+.5)*pitch;
      const d=v+sign*1.926;
      for(const side of [-1,1]) {
        box('ink',u+side*.668,d,y+.038,.625,.151,.082);
        box('ochre',u+side*.668,d,y+.084,.264,.129,.018);
      }
    }
  }
  // The concrete apron on the building side is 74 mm above the lot.
  // Drainage inlets sit below that lip, outside the two drive aisles.
  for(let i=0;i<6;i++) {
    const u=5.616+8.972*i;
    box('ink',u,19.976,y+.014,.781,.169,.027);
    for(let j=-6;j<=6;j++)box('zinc',u+j*.053,19.976,y+.029,.022,.161,.016);
  }
}

function screen({box}:Frame) {
  const count=21,step=(lotEast-lotWest)/count;
  box('precast',(lotWest+lotEast)/2,fenceSide,y+.063,lotEast-lotWest,.188,.207);
  for(let i=0;i<=count;i++) {
    const u=lotWest+step*i;
    box('zinc',u,fenceSide,y+1.428,.084,.092,2.856);
    box('ink',u,fenceSide,y+.26,.143,.156,.235);
    if(i===count)break;
    for(const h of [.235,1.365,2.783])
      box('zinc',u+step*.5,fenceSide,y+h,step,.063,.057);
    for(let j=1;j<12;j++)
      box('liner',u+step*j/12,fenceSide,y+1.52,.027,.036,2.575);
  }
}

function courtLamps({box}:Frame) {
  for(const u of carLampStations) {
    const v=20.081;
    box('liner',u,v,y+.236,.221,.221,.511);
    box('zinc',u,v,y+2.063,.095,.095,3.971);
    box('liner',u,v+.291,y+4.027,.118,.691,.083);
    box('zinc',u,v+.711,y+4.018,.31,.591,.113);
    box('ink',u,v+.718,y+3.971,.291,.552,.041);
    box('honey',u,v+.718,y+3.947,.236,.493,.026);
  }
}

export const brickBays:ShanghaiSite={
  key:brickBaysKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...atBrick(28,33),'Nanpu north parking lanes').palette();
    p.surface('parking','asphalt',0x45474c,.021,.946,.02);
    p.paint('ochre',0xf2b126,.081,.761,.051);
    const f=stations(p,brickAxis);
    f.slab('parking',brickLot,y);
    pavement(f);
    screen(f);
    courtLamps(f);
    return p.finish();
  },
};

export const brickParked:ShanghaiSite={
  key:brickCarsKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...atBrick(28,33),'Nanpu north parked cars').palette();
    p.surface('yellow-car','enamel',0xeab016,.187,.299,.013);
    parkedCars(p,brickAxis,y,brickCars,true);
    return p.finish();
  },
};
