import type { Face, Plan } from './space-shanghai-block';
import { frame, offset, radial, tau, tilt, type Deck } from './space-shanghai-jin-mao-deck-kit';

// The tourist office records the postal service on the observation floor.
// Its red open letters, pillar box and hanging tags appear together in
// visitors' photographs. These are metal profiles rather than font outlines.
function letters(k: Deck, f: Face) {
  const { box, relief, m } = k;
  box(m.shadow,f,[0,.093,.014],[6.292,.116,.657]);
  box(m.vermilion,f,[0,.161,0],[6.223,.101,.581]);
  const panel = (outline: Plan, holes: Plan[] = []) => {
    const lean = (points:Plan):Plan => points.map(([x,y]) => [x+.178*(y-.907),y+.207]);
    relief(m.vermilion,f,lean(outline),.333,holes.map(lean));
  };
  panel([[-2.937,0],[-2.937,1.916],[-2.53,1.916],[-2.53,.364],[-1.638,.364],[-1.638,0]]);
  const oval = (width: number, height: number): Plan =>
    Array.from({length:36},(_,i)=>[-.779 + width*Math.cos(i*tau/36),.955+height*Math.sin(i*tau/36)]);
  panel(oval(.774,.955),[oval(.396,.594)]);
  panel([[.036,1.916],[.469,1.916],[.875,.493],[1.266,1.916],[1.697,1.916],
    [1.064,0],[.648,0]]);
  panel([[1.775,0],[1.775,1.916],[2.954,1.916],[2.954,1.576],[2.141,1.576],
    [2.141,1.147],[2.859,1.147],[2.859,.795],[2.141,.795],[2.141,.355],[2.986,.355],[2.986,0]]);
}

function wishes(k: Deck, f: Face) {
  const { m, cylinder, rod, box }=k;
  cylinder(m.shadow,f,[0,.125,0],.468,.473,.177);
  cylinder(m.copper,f,[0,.362,0],.413,.548,.417);
  cylinder(m.chestnut,f,[0,.572,0],.489,.493,.044);
  cylinder(m.chestnut,f,[0,1.351,0],.088,.031,1.556,10);
  for(let j=0;j<13;j++) {
    const a=2.39996*j, c=Math.cos(a), s=Math.sin(a);
    const h=1.133+j*.077, r=.533+.309*Math.sin(a*4+.757)**2;
    const b=f(.402*c,h+.378,.359*s), d=f(r*c,h+.442,.912*r*s);
    rod(m.chestnut,f(0,h,0),b,.058,6);
    rod(m.chestnut,b,d,.041,5);
    for(const side of [-1,1]) {
      const x=r*c+.193*s*side, z=.912*r*s-.145*c*side, top=h+.707+.044*side;
      rod(m.chestnut,d,f(x,top,z),.034,5);
      for(const t of [0,1]) {
        const u=x-t*.111*s*side, v=z+t*.083*c*side;
        const y=t?top-(top-h-.442)*.575:top;
        const drop=.123+.077*Math.sin(4*a+t)**2;
        rod(m.copper,f(u,y,v),f(u,y-drop,v),.01);
        const [xx,,zz]=f(u,0,v);
        const tag=frame(xx,zz,.477*Math.sin(a*3.52+t));
        box(m.vermilion,tag,[0,y-drop-.097,0],[.092,.212,.009]);
        box(m.copper,tag,[0,y-drop-.039,.006],[.052,.013,.005]);
        rod(m.vermilion,tag(0,y-drop-.199),tag(.012*side,y-drop-.278),.012);
      }
    }
  }
}

function letterBox(k: Deck, f: Face) {
  const { m, cylinder, box, rod }=k;
  const band=(mat:typeof m.slate,h:number,r1:number,r2:number,d:number) =>
    cylinder(mat,f,[0,h,0],r1,r2,d,24);
  band(m.belt,.113,.341,.336,.158);
  band(m.vermilion,.202,.34,.269,.11);
  band(m.vermilion,.798,.263,.263,1.116);
  band(m.copper,.327,.273,.273,.023);
  band(m.copper,1.062,.269,.269,.018);
  band(m.vermilion,1.398,.289,.344,.09);
  band(m.vermilion,1.462,.349,.349,.064);
  band(m.vermilion,1.548,.333,.085,.117);
  band(m.copper,1.623,.083,.068,.053);
  for(const x of [-1,1]) {
    rod(m.copper,f(x*.153,.369,.215),f(x*.153,.971,.215),.018);
    rod(m.shadow,f(.142*x,.772,.277),f(.142*x,.664,.277),.013);
    rod(m.cream,f(.142*x,.77,.28),f(0,.674,.28),.017);
    rod(m.cream,f(.142*x,.665,.28),f(0,.665,.28),.014);
  }
  box(m.vermilion,f,[0,.696,.234],[.327,.556,.082]);
  box(m.cream,f,[0,.766,.278],[.294,.015,.013]);
  k.label(f,'POST',[0,.529,.288],.222,.056,m.cream);
  box(m.belt,f,[0,1.222,.243],[.352,.084,.066]);
  box(m.copper,f,[0,1.177,.262],[.388,.018,.081]);
  box(m.vermilion,f,[0,1.292,.252],[.426,.076,.186]);
  box(m.cream,f,[0,1.286,.349],[.324,.023,.014]);
}

// Postcards have individually cut trays, a recessed writing counter,
// two rubber stamps and an ink pad. No reproduction of printed designs.
function counter(k: Deck, f: Face) {
  const { m, box, cylinder, pad, rod } = k;
  const shape:Plan=[[-2.594,.027],[2.594,.027],[2.594,1.119],
    [2.551,1.362],[2.384,1.493],[2.027,1.568],[-2.027,1.568],[-2.384,1.493],
    [-2.551,1.362],[-2.594,1.119]];
  box(m.marble,f,[0,1.469,0],[5.372,2.864,.346]);
  box(m.basalt,f,[0,.153,-.177],[5.37,.236,.077]);
  box(m.chestnut,f,[0,1.986,.226],[4.887,1.674,.173]);
  box(m.vermilion,f,[0,2.581,.339],[4.807,.415,.105]);
  k.label(f,'POST',[0,2.569,.412],1.247,.23,m.white);
  for(const x of [-2.484,2.484]) {
    box(m.chestnut,f,[x,1.486,.386],[.152,2.863,1.036]);
    box(m.copper,f,[x,1.934,.926],[.048,1.687,.045]);
  }
  box(m.chestnut,f,[0,2.912,.574],[5.292,.166,1.633]);
  box(m.copper,f,[0,2.904,1.387],[5.289,.046,.021]);
  for(const x of [-1.89,0,1.89]) k.spot(f,x,1.095,2.829,.071);
  pad(m.basalt,f,shape,.167,.132);
  pad(m.chestnut,f,shape.map(([x,z])=>[x*.984,z*.977]),.932,.771);
  pad(m.copper,f,shape,.93,.051);
  pad(m.marble,f,shape.map(([x,z])=>[x*1.022,z*1.049]),1.016,.077);
  for(let j=-9;j<=9;j++)box(m.vermilion,f,[j*.213,.519,1.532],[.188,.649,.029]);
  for(const y of [1.236,1.623,2.01]){
    box(m.slate,f,[0,y,.532],[4.563,.052,.441]);
    box(m.amber,f,[0,y-.028,.677],[4.386,.016,.055]);
    box(m.pane,f,[0,y+.081,.751],[4.527,.157,.02]);
    for(let j=-7;j<=7;j++){
      const x=.285*j;
      box(m.cream,f,[x,y+.153,.585],[.188,.259,.073]);
      box((j+7)%3===1?m.blue:m.vermilion,f,[x,y+.189,.624],[.16,.145,.009]);
      box(m.cream,f,[x-.017,y+.17,.632],[.012,.093,.008]);
      box(m.copper,f,[x+.041,y+.145,.631],[.062,.05,.009]);
    }
  }
  for(const x of [1.44,1.673]){
    cylinder(m.belt,f,[x,1.04,1.129],.071,.072,.049,12);
    cylinder(m.copper,f,[x,1.083,1.129],.063,.028,.052,10);
    cylinder(m.chestnut,f,[x,1.151,1.129],.031,.045,.094,10);
    cylinder(m.chestnut,f,[x,1.213,1.129],.049,.055,.035,10);
  }
  box(m.slate,f,[1.053,1.041,1.141],[.413,.051,.286]);
  box(m.vermilion,f,[1.053,1.071,1.141],[.353,.014,.234]);
  for(const x of [-1.44,-.441]) {
    box(m.cream,f,[x,1.022,1.272],[.318,.011,.196]);
    box(m.vermilion,f,[x+.113,1.032,1.225],[.049,.009,.063]);
    rod(m.shadow,f(x+.191,1.032,1.158),f(x+.248,1.032,1.331),.021,6);
  }
}

export function postalService(k: Deck) {
  const direction = tilt + tau/4;
  const [x,,z]=radial(direction,21.192)(0,0);
  const stage=frame(x,z,direction+Math.PI/2);
  letters(k,stage);
  wishes(k,offset(stage,-4.429,-.081));
  letterBox(k,offset(stage,4.083,.741));
  counter(k,radial(tilt+tau/8,12.447));
}
