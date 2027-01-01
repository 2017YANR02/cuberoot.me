import { between, length, localFace, offsetPoint, type Plan } from './space-shanghai-block';
import { gateShoulders } from './space-shanghai-huabin-garden-elbows';
import {
  aprons, baySurface, border, courtParking, driveEnds, drives, endLevel, gateLevel, land, lane, lawn, outerTurns,
  parking, type ParkingRow, pavedWalks, walkBorders, walkLevel, walkWidth, width,
} from './space-shanghai-huabin-garden-paths';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

// Survey axes in metres. The river walk is already drawn and indexed by
// ShanghaiTerrain. Follow its bends on the estate side without repaving it.
export { riverWalk } from './space-shanghai-huabin-garden-shore-plan';

export function roadsAndPaths(p: Plot) {
  p.slab('grass', land, -1.02, lawn);
  for (const {key,points} of gateShoulders) p.tri(key,...points);
  for (const {points,level} of aprons) p.slab('flags',points,level-.164,level);
  for (const {road,curb} of outerTurns) {
    p.slab('asphalt',road,lawn-.02,lane-.003);
    p.slab('curb',curb,lawn-.053,lane-.018);
  }
  for(const plan of driveEnds) p.slab('curb',plan,lawn-.048,endLevel);
  drives.forEach((path, i) => {
    const w = width(i);
    p.slab('curb',border(path,w+.54),lawn-.053,lane-.018);
    surface(p,'asphalt',path,w,lane,i===0 ? gateLevel : lane);
    if (i < 3 || i > 4) return;
    for (let j = 1; j < path.length; j++) {
      const a = path[j-1], b = path[j], d = length(a,b);
      for (let k = 3.6; k < d - 1.5; k += 5.4) {
        const [x,z] = between(a,b,k/d);
        p.box('ochre', x, lane + .009, z, 2.1, .012, .12, heading(a,b));
      }
    }
  });
  pavedWalks.forEach((path, i) => {
    for (const plan of walkBorders(path,walkWidth(i)+.32)) p.slab('curb',plan,lawn-.048,lane-.012);
    surface(p,i < 5 || i===9 ? 'flags' : 'brick',path,walkWidth(i),walkLevel(i));
  });
}

function surface(p: Plot, key: string, path: Plan, span: number, y: number, start=y) {
  const at = (i: number, side: number): [number, number, number] => {
    const [x,z]=offsetPoint(path,i,side*span/2);
    return [x,i ? y : start,z];
  };
  for (let i=1;i<path.length;i++) p.quad(key,at(i-1,-1),at(i-1,1),at(i,1),at(i,-1));
}

// On the 2018 aerial the exposed bays beside the west wing have a pale
// grid with green infill. Span the row with continuous strips so the
// open cells and worn tyre paths sit below the white painted lines.
function openPaving(p:Plot,[a,b,count]:ParkingRow,level:number) {
  const at=localFace(...a,heading(a,b)), span=length(a,b);
  const band=(u:number,v:number,w:number,d:number,y:number,key='parking')=>{
    p.quad(key,at(u,y,v),at(u,y,v+d),at(u+w,y,v+d),at(u+w,y,v));
  };
  const columns=7*count,du=span/columns,dv=5.1/14;
  for(let i=0;i<=columns;i++) {
    const left=Math.max(-.057,du*(i-.32)),right=Math.min(span+.057,du*(i+.32));
    band(left,-2.55,right-left,5.1,level+.002);
    // Wheel tracks lie either side of each bay centre. Break the dark
    // runs independently of the seeded vegetation in the surrounding beds.
    if(i%7!==1 && i%7!==5) continue;
    const skip=(i*11+count)%5,run=6+(i*7+count)%4;
    band(du*(i+.3),-2.55+skip*dv,du*.4,dv*run,level+.0012,'earth');
  }
  for(let j=0;j<=14;j++) {
    const start=Math.max(-2.55,(j-7)*dv-.097),last=Math.min(2.55,(j-7)*dv+.097);
    band(-.057,start,span+.114,last-start,level+.0034);
  }
}

export function parkingBays(p: Plot, bays=parking, base=lane-.009) {
  for (const row of bays) {
    const [a,b,count]=row;
    const {points,level,approach,faces,sides,rear}=baySurface(row,base);
    const angle = heading(a,b);
    const open=row===parking[0] || row===parking[1] || row===courtParking[1];
    const bed=open?(row===courtParking[1]?'island':'grass'):'parking';
    p.slab(bed,points,lawn-.057,level);
    if(open) openPaving(p,row,level);
    p.slab('asphalt',approach,lawn-.046,lane-.014);
    for(const face of [...faces,...sides]) p.tri('asphalt',...face);
    if(rear) p.slab('curb',rear,lawn-.032,level+.006);
    for (let i = 0; i <= count; i++) {
      const [x,z] = between(a,b,i/count);
      p.box('mark', x, level+.005, z, .083, .012, 4.98, angle);
      if (i === count) continue;
      const [u,v] = offset(x,z,angle,.36,2.44);
      p.box('mark', u, level+.004, v, .72, .01, .085, angle);
      const [s,t] = offset(x,z,angle,.36,-2.44);
      p.box('mark', s, level+.004, t, .72, .01, .085, angle);
    }
  }
}
