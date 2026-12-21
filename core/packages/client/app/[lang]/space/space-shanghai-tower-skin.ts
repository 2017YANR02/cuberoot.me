import { front, length, type Plan } from './space-shanghai-block';
import { belts, flashing, h, inset, section, up } from './space-shanghai-tower-layout';
import type { TowerKit } from './space-shanghai-tower-kit';
import type { Members } from './space-shanghai-tower-members';

// The frame runs between pressure plates. From one story to the next both
// jambs jump sideways, while each rectangular pane remains upright.
function pressureCaps(m: Members, glass: Plan, lo: number, hi: number, entry: boolean) {
  const outer=inset(glass,-.038), rear=inset(glass,.076);
  for (let i=0; i<144; i++) {
    if (entry && entrance(i)) continue;
    const f = front(glass[(i+143)%144],glass[(i+1)%144]);
    const mid = f(0,lo);
    const offset = f(.038,lo);
    const dx = offset[0]-mid[0], dz = offset[2]-mid[2];
    const [a,b]=outer[i], [x,z]=rear[i];
    const face: Plan = [[a+dx,b+dz],[a-dx,b-dz],[x-dx,z-dz],[x+dx,z+dz]];
    for (let j=0; j<4; j++) {
      const p=face[j], q=face[(j+1)%4];
      m.quad(up(p,lo),up(p,hi),up(q,hi),up(q,lo));
    }
  }
}

// Door lights and buried tracks are built with the entrance assemblies.
const entrance = (i: number) => i>=136 || (i>=82 && i<87) || (i>=93 && i<97);

function slot(k: TowerKit, glass: Plan, lo: number, hi: number) {
  const back=inset(glass,.196), fins=inset(glass,.026), edge=inset(glass,-.034);
  for (let i=0; i<144; i++) {
    const j=(i+1)%144;
    k.soffit.quad(up(back[i],lo),up(back[i],hi),up(back[j],hi),up(back[j],lo));
    for (let l=0; l<7; l++) {
      const y=lo+l*(hi-lo)/6;
      k.blades.quad(up(fins[i],y-.026), up(edge[i],y+.026), up(edge[j],y+.026), up(fins[j],y-.026));
      k.truss.quad(up(edge[i],y+.026),up(back[i],y+.071),up(back[j],y+.071),up(edge[j],y+.026));
    }
  }
}

function joint(k: TowerKit, lower: Plan, upper: Plan, height: number) {
  const { front, back } = flashing(height,lower,upper);
  const top=height+(height===0 ? .071 : .112), low=Math.max(0,height-.112);
  for (let i=0; i<front.length; i++) {
    const j=(i+1)%front.length, a=front[i], b=front[j], c=back[i], d=back[j];
    k.alloy.quad(up(a,low),up(a,top),up(b,top),up(b,low));
    k.steel.quad(up(c,low),up(d,low),up(d,top),up(c,top));
    k.soffit.quad(up(a,top),up(c,top),up(d,top),up(b,top));
    if (height>0) k.blades.quad(up(a,low),up(b,low),up(d,low),up(c,low));
  }
}

export function outerWall(k: TowerKit) {
  let previous=section(0);
  for (let floor=1; floor<118; floor++) {
    const glass=section((h[floor]+h[floor+1])*.5);
    const low=h[floor]+(floor===1 ? .071 : .112);
    const high=h[floor+1]-.112;
    joint(k,previous,glass,h[floor]);
    const belt=belts.find(q=>q.first===floor || q.first+1===floor);
    const vent=belt?.slots[floor-belt.first];
    if (vent) slot(k,glass,vent[0],vent[1]);
    pressureCaps(k.alloy,glass,low,high,floor===1);
    glass.forEach((a,i)=>{
      const b=glass[(i+1)%144];
      if (floor===1 && entrance(i)) return;
      const piece=(y:number,z:number)=>{
        const v=(y-low)/(high-low), t=(z-low)/(high-low);
        k.skin.quad(up(a,y),up(a,z),up(b,z),up(b,y),i,floor+.001+.998*v,i+1,floor+.001+.998*t);
      };
      if (vent) { piece(low,vent[0]); piece(vent[1],high); }
      else piece(low,high);
      if ((i===0 || i===136 || i===140) && floor!==1) {
        const f=front(a,b), u=.5*length(a,b)-.058;
        k.accent.strut(f(u,low,.082),f(u,high,.082),.125);
      }
    });
    previous=glass;
  }
  joint(k,previous,section(h[118]),h[118]);
}
