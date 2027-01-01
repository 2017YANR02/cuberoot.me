import { DoubleSide } from 'three';
import { front, length, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { industryAngle, industryEdge, industryOrigin } from './space-shanghai-banks31-jiangnan-industry-plan';
import { yard } from './space-shanghai-banks31-jiangnan-kit';

export function worksite(name:string,lots:Lot,material:MaterialFactory) {
  const k=yard(name,industryOrigin,lots,material);
  const {paint,box}=k;
  const {build}=k.axes(industryEdge,[industryEdge[0]+Math.cos(industryAngle),industryEdge[1]+Math.sin(industryAngle)]);
  const flange=paint('Steel flanges',0x838b8c,.44,.518,.139,'aluminium');
  const beam=paint('Steel webs',0x555c5e,.455,.573,.091);
  const silver=paint('Roof cassettes',0xbabfbc,.316,.596,.121,'aluminium');
  const concrete=paint('Concrete decks',0x969793,.049,.795,.078,'promenade');
  const shade=paint('Shear walls',0x595959,.093,.871,.037,'cladding');
  const red=paint('Temporary props',0xa53e30,.36,.523,.119);
  const yellow=paint('Guard rails',0xd89f33,.252,.513,.161);
  const black=paint('Caution stripe',0x302e30,.08,.701,.063);
  for(const m of [yellow,black,silver]) m.material.side=DoubleSide;

  // December 30, 2026. Loose glazing was not installed across the
  // openings. Keep the web, upper flange and yellow kick board separate.
  // https://www.chinanews.com/cj/2026/12-31/10757868.shtml
  function edge(a:Point,b:Point,y:number,interval=2.433) {
    const f=front(a,b),w=length(a,b);
    box(beam,0,y-.589,-.354,w,.731,.543,f);
    box(flange,0,y-.938,-.361,w+.011,.142,.756,f);
    box(flange,0,y-.276,-.353,w+.025,.128,.732,f);
    box(yellow,0,y+.153,-.138,w,.234,.092,f);
    box(yellow,0,y+1.197,-.138,w,.091,.094,f);
    const n=Math.ceil(w/interval);
    for (let j=0;j<n;j++) {
      const a=w*(j/n-.5),b=a+w/n;
      yellow.quad(f(a,y-.048,-.075),f(a+.111,y-.048,-.075),
        f(a+.111,y+1.212,-.075),f(a,y+1.212,-.075));
      for(const u of [a+.27,(a+b)/2+.27]) {
        black.quad(f(u,y+.047,-.079),f(u+.365,y+.047,-.079),
          f(u+.632,y+.254,-.079),f(u+.267,y+.254,-.079));
      }
    }
  }
  return {...k,build,concrete,flange,silver,beam,red,yellow,black,shade,edge};
}
export type Worksite=ReturnType<typeof worksite>;
