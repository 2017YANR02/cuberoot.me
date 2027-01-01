import { between, localFace, offsetPoint } from './space-shanghai-block';
import {
  bayDrive, bayIsland, bayPaving, bayRows, bayShade, clearOfBays, courtBay, slotLevel, turnLevel,
} from './space-shanghai-huabin-garden-bays-plan';
import { parkingBays } from './space-shanghai-huabin-garden-layout';
import { drives, lane, lawn } from './space-shanghai-huabin-garden-paths';
import { leaf, type Plants } from './space-xuhui-botany';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

// Curved parking aisle around the planting inside the gate. The shoulder
// meets each set of white dividers, including the short row to the west.
export function gardenBays(p:Plot,plants:Plants) {
  for(const {key,points,level} of bayPaving) p.slab(key,points,lawn-.039,level);
  parkingBays(p,bayRows,slotLevel);
  for(const [a,b] of bayRows) {
    const angle=heading(a,b);
    p.strip('mark',[offset(...a,angle,0,2.493),offset(...b,angle,0,2.493)],slotLevel+.007,.073);
  }

  // The south drive has a small white arrow pointing back to the gate.
  const [a,b]=drives[2].slice(1,3);
  const f=localFace(...between(a,b,.352),heading(b,a));
  const y=lane+.006;
  p.quad('mark',f(-1.54,y,-.072),f(-1.54,y,.072),f(.433,y,.072),f(.433,y,-.072));
  p.tri('mark',f(.433,y,-.302),f(.433,y,.302),f(1.55,y));

  p.surface('cover','verge',0x637948,.004,.94,.011);
  p.slab('skirt',bayIsland(),lawn-.046,turnLevel-.071);
  p.slab('stone',bayIsland(),turnLevel-.071,turnLevel);
  p.slab('cover',bayIsland(.224),turnLevel,turnLevel+.018);
  for(const [i,[x,z]] of bayIsland(.96).entries()) {
    plants.tuft(leaf.blade,x,turnLevel+.018,z,1.11,.283+.112*p.random());
    if(i%3===0) plants.bush(x,turnLevel+.018,z,.573,.446+.141*p.random(),i%7===0);
  }
  for(const [i,{pt:[x,z],h,r}] of bayShade.entries()) {
    plants.tree(i%3===0?'plane':'camphor',x,lawn,z,h,r);
    for(let j=0;j<5;j++) {
      const [a,b]=offset(x,z,j*1.252+i,1.12+p.random()*.283,0);
      if(!clearOfBays([a,b],.912)) continue;
      plants.tuft(j%3===0?leaf.silver:leaf.privet,a,lawn,b,1.61,.573+.317*p.random());
    }
  }
  for(let i=4;i<bayDrive.length-3;i++) {
    const [x,z]=offsetPoint(bayDrive,i,4.47);
    if(i%4) plants.bush(x,lawn,z,.716,.651+.241*p.random(),i%5===0);
    plants.tuft(leaf.blade,x,lawn,z,1.79,.456);
  }
  for(let i=0;i<5;i++) {
    const [x,z]=courtBay(6.12+.233*i,6.566-.462*i);
    plants.bush(x,lawn,z,.626,.527+.17*p.random(),i===3);
  }
}
