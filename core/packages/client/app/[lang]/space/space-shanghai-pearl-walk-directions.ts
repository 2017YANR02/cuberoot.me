import type { Material } from 'three';
import { panel, type Face, type Point } from './space-shanghai-block';
import { member } from './space-shanghai-walkway';
import { deck, rad, radialFront, type Promenade } from './space-shanghai-pearl-walk-kit';
import ring from './space-shanghai-ring-plan.json';

// Use the existing angular openings as destination bearings. The two
// mall stairs share a portal. The station branch leads onto floatingCourt.
const destinations = {
  pearl: ['东方明珠','Oriental Pearl TV Tower',8],
  station: ['陆家嘴站','Lujiazui Station',10],
  mall: ['正大广场','Super Brand Mall',4],
  ifc: ['国金中心','Shanghai IFC',1],
} as const;
type Destination = keyof typeof destinations;
const centreOf = (exit: number) => (ring.thresholds[exit][0]+ring.thresholds[exit][1])*.5;

export function stroke(site: Promenade, f: Face, m: Material, a: Point, b: Point, depth: number, width: number) {
  const span = Math.hypot(b[0]-a[0],b[1]-a[1]);
  const x = width*(b[1]-a[1])/(2*span), y=width*(a[0]-b[0])/(2*span);
  site.skin.quad(m,f(a[0]+x,a[1]+y,depth),f(b[0]+x,b[1]+y,depth),
    f(b[0]-x,b[1]-y,depth),f(a[0]-x,a[1]-y,depth));
}

// The blades are parallel to the local tangent. A visitor looking from
// the deck to the inner rail sees decreasing azimuth on the right.
function sign(site: Promenade, angle: number, names: Destination[]) {
  const {g,skin,font,steel,dark,silver,navy,print} = site;
  const f=radialFront(angle,55.417,true);
  const post=(a: number,b: number,w: number,m: Material) =>
    member(g,m,f(0,deck+a),f(0,deck+b),w,w,true);
  post(-.002,.066,.34,dark);
  post(.04,.183,.228,silver);
  post(.16,2.115,.157,dark);
  post(2.092,3.111,.135,steel);
  post(3.091,3.148,.168,dark);
  const count = new Map<number,number>();
  for (const name of names) {
    const [zh,en,gap] = destinations[name];
    const turn=(centreOf(gap)-angle+540)%360-180;
    const side=turn>0 ? -1 : 1;
    const i=count.get(side) ?? 0;
    count.set(side,i+1);
    const y=deck+2.91-i*.322;
    const w=1.465;
    panel(g,f,[w,.299,.047],[side*(.094+w*.5),y,0],navy);
    panel(g,f,[.132,.24,.061],[side*.1,y,0],navy);
    for(const offset of [-.097,.097]) {
      panel(g,f,[.036,.024,.052],[side*.128,y+offset,.012],steel);
    }
    const label = side*.705;
    skin.print(print,f,font,zh,[label,y+.046,.026],.592,.119);
    skin.print(print,f,font,en,[label,y-.068,.026],Math.min(1.03,en.length*.047),.058);
    const tip: Point = [side*1.475,y];
    stroke(site,f,print,[side*1.261,y],tip,.026,.022);
    for(const d of [-1,1]) stroke(site,f,print,[side*1.391,y+d*.083],tip,.027,.023);
  }
}

// The multi-level diagram uses the same radial exits as the walkway,
// not a photograph. Red markers identify the observer's actual station.
function guide(site: Promenade, angle: number) {
  const {g,skin,font,dark,blue,navy,red,green,print,silver} = site;
  const face = radialFront(angle,62.588,false);
  const f: Face = (u,y,d=0) => face(u,deck+y,d);
  panel(g,f,[.832,1.928,.119],[0,1.068,0],silver);
  panel(g,f,[.871,.207,.272],[0,.098,0],dark);
  panel(g,f,[.841,.098,.184],[0,1.992,0],navy);
  skin.rectangle(print,f,0,1.093,.776,1.652,.065);
  skin.rectangle(blue,f,0,1.808,.777,.224,.068);
  skin.print(print,f,font,'明珠环',[-.209,1.826,.071],.244,.088);
  skin.print(print,f,font,'PEARL RING',[.115,1.81,.071],.325,.055);
  const cx=-.057;
  for (const [level,cy] of [[2,1.346],[1,.658]]) {
    const circle=(a: number,r: number): Point => [cx+r*Math.cos(a*rad),cy-r*Math.sin(a*rad)];
    const at=(a: number,r: number,d: number) => f(...circle(a,r),d);
    skin.print(dark,f,font,level+'F',[-.28,cy+.243,.071],.073,.057);
    for (let i=0;i<40;i++) {
      const a=i*9, b=a+9, r=level===2 ? .168 : .107;
      skin.quad(level===2 ? navy : silver,at(a,r,.069),at(b,r,.069),at(b,r+.039,.069),at(a,r+.039,.069));
      if (level===1) skin.triangle(green,f(cx,cy,.069),at(b,.079,.069),at(a,.079,.069));
    }
    const arms = level===2 ? [1,4,7,8,10].map(centreOf) : [17,89,153,219,295];
    for (const a of arms) {
      stroke(site,f,level===2 ? navy : silver,circle(a,level===2 ? .194 : .133),circle(a,.273),.07,.027);
      if (level===2) skin.rectangle(blue,f,...circle(a,.269),.059,.039,.071);
    }
    if (level===2) {
      const pt = circle(angle,.191);
      stroke(site,f,red,pt,[.214,1.564],.073,.011);
      for (let i=0;i<16;i++) {
        const p=(k: number) => f(.214+.042*Math.cos(k*Math.PI/8),1.564+.042*Math.sin(k*Math.PI/8),.074);
        skin.triangle(red,f(.214,1.564,.074),p(i),p(i+1));
      }
      skin.print(print,f,font,'YOU',[.214,1.564,.076],.056,.023);
    }
  }
  const cols=[navy,blue,green];
  const items=['Walkway','Exit','Garden'];
  for (let i=0;i<3;i++) {
    const x=-.331+.251*i;
    skin.rectangle(cols[i],f,x,.329,.035,.035,.072);
    skin.print(dark,f,font,items[i],[x+.108,.329,.072],items[i].length*.018,.028);
  }
}

export function wayfinding(site: Promenade) {
  sign(site,338.4,['pearl','ifc','mall']);
  sign(site,228.2,['station','mall']);
  sign(site,175.4,['pearl','mall','station']);
  sign(site,111.5,['ifc','pearl','station']);
  sign(site,68.4,['mall','station','pearl']);
  for (const angle of [238.37,333.15]) guide(site,angle);
}
