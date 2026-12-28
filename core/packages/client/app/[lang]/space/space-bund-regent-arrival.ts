import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import {
  front, length, onFace, panel, planPoint, wall, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { arrival, cubic, drum, move, offset, pool, type Paint } from './space-bund-regent-kit';
import type { Vec3 } from './space-state';

const entry=(u:number,d:number)=>planPoint(arrival,u,d);
const curve=(a:Point,b:Point,c:Point,d:Point) => cubic(entry(...a),entry(...b),entry(...c),entry(...d));

// Fluted bronze edge of the porte-cochere. The two re-entrant curves are
// continuous with the narrow eyebrow that runs the length of the base.
export function canopy(g: CityGeometry, m: Paint, ring: Plan, from: number, to: number) {
  const lip=offset(ring,.765).slice(0,to+1),rear=offset(ring,-.424).slice(0,to+1).reverse();
  const nose=[
    ...curve([5.43,.765],[4.87,.765],[4.56,1.12],[4.56,1.65]),
    ...curve([4.56,4.57],[4.56,5.27],[4.13,5.73],[3.42,5.73]),
    ...curve([-3.42,5.73],[-4.13,5.73],[-4.56,5.27],[-4.56,4.57]),
    ...curve([-4.56,1.65],[-4.56,1.12],[-4.87,.765],[-5.43,.765]),
  ];
  const edge=[...lip.slice(0,from+1),...nose,...lip.slice(from+1)];
  const skylight=[entry(4.37,.21),...nose.slice(9,-9),entry(-4.37,.21)];
  g.extrude({points:offset(skylight,-.128)},4.461,.018,m.glow);
  const outline=[...edge,...rear];
  g.extrude({points:outline},4.053,.374,m.reveal);
  const rim=offset(outline,.029);
  wall(g,rim,4.032,4.091,m.brass);
  wall(g,rim,4.369,4.467,m.gold);
  wall(g,rim,4.092,4.12,m.warm);
  g.extrude({points:offset(outline,-.016)},4.415,.051,m.roof);
  g.extrude({points:offset(outline,-.024)},4.027,.032,m.soffit);
  for(let i=1;i<edge.length;i++) {
    const a=edge[i-1],b=edge[i],span=length(a,b),f=front(a,b);
    const centre=i>from&&i<from+nose.length+2;
    const n=Math.max(1,Math.round(span/(centre?.108:.214)));
    for(let j=0;j<n;j++) {
      const u=span*((j+.5)/n-.5);
      panel(g,f,[span/n*.56,.283,.032],[u,4.242,.011],centre?m.gold:m.brass);
    }
  }
  for(let i=-3;i<=3;i++) {
    const x=i*1.102;
    for(const z of [.8,2.6,4.4]) pool(m,arrival(x,3.786,z),.33);
    panel(g,arrival,[.112,.037,5.344],[x,4.013,2.525],m.frame);
    panel(g,arrival,[.057,.01,5.167],[x,3.989,2.578],m.led);
    panel(g,arrival,[.053,.044,5.289],[x,4.477,2.531],m.brass);
  }
  for(const z of [.62,2.146,3.672,5.198]) {
    panel(g,arrival,[8.34,.012,.014],[0,4.021,z],m.frame);
  }
  for(const x of [-3.97,3.97]) {
    for(const z of [1.15,2.7,4.25]) {
      drum(g,arrival(x,4.01,z),.095,.044,m.frame);
      drum(g,arrival(x,3.985,z),.069,.012,m.light);
    }
  }
}

// The woven screen has eight alternating runs. Each tile projects from
// the background and has a return, a narrow frame and a recessed lens.
function screen(g: CityGeometry,m: Paint) {
  panel(g,arrival,[8.46,5.76,.206],[0,7.315,-.087],m.vent);
  const w=6.979,h=5.107,y=4.493,dx=w/8,dy=h/7;
  panel(g,arrival,[w+.132,h+.057,.149],[0,y+h/2,.053],m.brass);
  for(let j=0;j<8;j++) {
    const x=dx*(j-3.5);
    panel(g,arrival,[dx-.012,h,.078],[x,y+h/2,.147],m.warm);
    for(let i=0;i<7+j%2;i++) {
      const bottom=Math.max(0,i-.5*(j%2)),top=Math.min(7,i+1-.5*(j%2));
      const thick=(top-bottom)*dy-.031;
      const centre=y+(top+bottom)*dy/2;
      const face=front(entry(x+dx*.442,.344),entry(x-dx*.442,.428));
      panel(g,face,[dx*.889,thick,.219],[0,centre,-.108],m.frame);
      panel(g,face,[dx*.861,thick-.019,.194],[0,centre,-.087],m.gold);
      panel(g,face,[dx*.806,thick-.061,.041],[0,centre,.019],m.panel);
      panel(g,face,[.024,thick-.042,.034],[-dx*.401,centre,.025],m.light);
    }
  }
  for(const x of [-3.568,3.568]) {
    panel(g,arrival,[.103,h+.117,.347],[x,y+h/2,.183],m.brass);
    panel(g,arrival,[.034,h+.066,.388],[x,y+h/2,.201],m.gold);
  }
  panel(g,arrival,[w+.212,.088,.351],[0,y+h+.034,.188],m.frame);
}

function fillet(g: CityGeometry,f: Face, at: Vec3, w: number,h:number,r:number,depth:number,mat:THREE.Material) {
  const shape=new THREE.Shape();
  const x=w/2,y=h/2;
  shape.moveTo(-x+r,y);
  shape.lineTo(x-r,y);
  shape.quadraticCurveTo(x,y,x,y-r);
  shape.lineTo(x,-y+r);
  shape.quadraticCurveTo(x,-y,x-r,-y);
  shape.lineTo(-x+r,-y);
  shape.quadraticCurveTo(-x,-y,-x,-y+r);
  shape.lineTo(-x,y-r);
  shape.quadraticCurveTo(-x,y,-x+r,y);
  const geometry=new THREE.ExtrudeGeometry(shape,{bevelEnabled:false,depth,curveSegments:5});
  onFace(g,f,geometry.translate(at[0],at[1],at[2]-depth/2),mat);
}

function lattice(g: CityGeometry,f: Face, y: number,w: number,h: number,m: Paint) {
  fillet(g,f,[0,y,0],w+.074,h+.074,.145,.097,m.brass);
  fillet(g,f,[0,y,.047],w,h,.12,.043,m.panel);
  for(let j=-2;j<=2;j++) panel(g,f,[w,.022,.04],[0,y+j*h/6,.074],m.black);
  panel(g,f,[.022,h,.04],[0,y,.075],m.black);
}

// Two suspension arms, opal envelope, blackened corner rails, a smaller
// cylindrical lamp and pierced bronze caps. The light sits clear of the wall.
function sconce(g: CityGeometry,f: Face,m: Paint) {
  const y=2.714;
  pool(m,f(0,y,.578),1.986);
  panel(g,f,[.168,1.324,.094],[0,y,.072],m.frame);
  for(const dy of [-.573,.573]) {
    panel(g,f,[.093,.057,.554],[0,y+dy,.334],m.brass);
    panel(g,f,[.231,.13,.026],[0,y+dy,.122],m.gold);
    drum(g,f(0,y+dy,.578),.244,.051,m.frame,.244,16);
  }
  drum(g,f(0,y,.578),.228,1.128,m.light,.228,20);
  for(const side of [-1,1]) {
    fillet(g,f,[0,y,.578+side*.285],.673,1.018,.102,.032,m.black);
    fillet(g,f,[0,y,.578+side*.305],.623,.967,.094,.017,m.panel);
    const flank=front(planPoint(f,side*.321,.578+side*.269),planPoint(f,side*.321,.578-side*.269));
    panel(g,flank,[.54,.851,.021],[0,y,0],m.panel);
    for(const x of [-.226,.226]) {
      panel(g,f,[.016,1.018,.02],[x,y,.578+side*.323],m.frame);
    }
    panel(g,f,[.021,.884,.027],[side*.328,y,.58],m.brass);
    panel(g,f,[.457,.037,.568],[0,y+side*.502,.578],m.frame);
  }
}

function doors(g: CityGeometry,m: Paint) {
  const f=move(arrival,0,-1.91);
  panel(g,arrival,[8.5,.108,2.32],[0,4.016,-.88],m.soffit);
  for(const hand of [-1,1]) {
    panel(g,arrival,[.539,3.903,2.23],[4.025*hand,2.112,-.97],m.stone);
    panel(g,arrival,[.064,3.91,2.18],[3.753*hand,2.113,-1.064],m.brass);
    panel(g,f,[1.656,3.89,.208],[3.077*hand,2.112,-.097],m.black);
    lattice(g,move(f,2.974*hand,.037),1.812,1.042,2.978,m);
    drum(g,f(hand*2.164,1.981,.004),.117,3.61,m.frame,.117,16);
    wall(g,[planPoint(f,2.077*hand),planPoint(f,1.041*hand)],.214,3.638,m.clear,undefined,false);
    for(const y of [.221,3.642]) panel(g,f,[1.112,.087,.088],[1.558*hand,y,.005],m.frame);
    for(const x of [1.036,2.082]) {
      panel(g,f,[.075,3.47,.071],[hand*x,1.927,0],m.black);
      panel(g,f,[.03,3.44,.023],[hand*x,1.927,.042],m.gold);
    }
    for(const side of [-1,1]) {
      drum(g,f(1.111*hand,1.797,.127*side),.033,3.061,m.brass,.033,12);
      drum(g,f(1.111*hand,1.137,.126*side),.047,.821,m.nickel,.047,12);
      for(const y of [.461,1.461,3.14]) {
        panel(g,f,[.058,.063,.142],[1.111*hand,y,side*.069],m.brass);
      }
    }
    sconce(g,move(arrival,hand*4.049,.106),m);
    // Low glass hurricane lamps inside the threshold.
    const t=move(f,hand*1.734,-.825);
    pool(m,t(0,.476,0),.57);
    panel(g,t,[.326,.065,.326],[0,.227,0],m.frame);
    drum(g,t(0,.437,0),.112,.386,m.light);
    for(const u of [-.15,.15]) for(const z of [-.15,.15]) {
      panel(g,t,[.016,.715,.016],[u,.574,z],m.brass);
    }
    panel(g,t,[.322,.03,.322],[0,.943,0],m.gold);
  }
  panel(g,f,[4.394,.326,.264],[0,3.827,0],m.black);
  panel(g,f,[4.254,.031,.085],[0,3.69,.146],m.gold);
  panel(g,f,[4.839,.057,.51],[0,.17,.033],m.nickel);
  for(const z of [-.152,-.049,.049,.152]) panel(g,f,[4.53,.016,.018],[0,.198,z],m.black);
}


// A splayed vestibule turns the path from the diagonal road to the flower
// table in the lobby. The last six metres at Z -4 are a real opening.
function vestibule(g: CityGeometry,m: Paint) {
  const points: Plan=[
    entry(3.92,-1.916),entry(-3.92,-1.916),[17.32,-15.52],[15.01,-9.37],
    [11,-4],[5,-4],[5,-9.05],[6.48,-12.19],
  ];
  const inset=offset(points,-.294),coffer=offset(points,-.639);
  g.extrude({points},.144,.036,m.marble);
  g.extrude({points},4.415,.102,m.soffit);
  g.extrude({points,holes:[inset]},4.238,.192,m.wood);
  g.extrude({points:inset,holes:[coffer]},4.385,.031,m.light);
  g.extrude({points:coffer},4.361,.062,m.rear);
  panel(g,arrival,[8.215,.375,.253],[0,4.095,-1.982],m.wood);
  for(let i=1;i<points.length;i++) {
    if(i===4) continue;
    const p=points[i],q=points[(i+1)%points.length],face=front(q,p),w=length(p,q);
    // The west branch shares this frame with the entrance to the wellness centre.
    if(i!==5) {
      panel(g,face,[w+.073,4.156,.14],[0,2.247,-.069],m.wood);
      panel(g,face,[w,.157,.139],[0,.259,.026],m.black);
      panel(g,face,[w,.039,.103],[0,.346,.057],m.gold);
    }
    const count=Math.ceil(w/1.266);
    for(let j=0;j<count;j++) {
      const u=w*((j+.5)/count-.5);
      if(i!==5 || j===0 || j===count-1) panel(g,face,[w/count-.023,3.795,.105],[u,2.257,-.016],m.rear);
      pool(m,face(u,4.032,.624),.722);
      drum(g,face(u,4.232,.167),.059,.022,m.light,.059,10);
    }
    if(i===2) {
      panel(g,face,[3.07,4.062,.206],[0,2.212,.147],m.black);
      for(const x of [-.661,.661]) lattice(g,move(face,x,.262),2.109,1.241,3.36,m);
    } else if(i===6||i===3) {
      // Repeated brass and lacquer strokes on a blue silk wall hanging.
      panel(g,face,[w*.775,2.058,.178],[0,2.116,.116],m.gold);
      panel(g,face,[w*.761,1.986,.051],[0,2.116,.196],m.blue);
      for(let j=-12;j<=12;j++) {
        const x=j*w*.027,y=2.088+.215*Math.sin(.426*j);
        const h=.226+.91*Math.pow(Math.cos(j*.187),2);
        panel(g,face,[.018,h,.017],[x,y,.229],j%3?m.gold:m.light);
      }
      panel(g,face,[w*.64,.114,.41],[0,.872,.284],m.marble);
      for(const sign of [-1,1]) {
        panel(g,face,[.043,.715,.39],[sign*w*.276,.491,.267],m.brass);
        drum(g,face(sign*w*.236,1.064,.269),.059,.259,m.enamel,.136,14);
        drum(g,face(sign*w*.236,1.242,.269),.136,.103,m.gold,.044,14);
      }
    }
  }
  const rug: Plan=[entry(1.95,-2.14),entry(-1.95,-2.14),[14.87,-14.89],[11.42,-7.46],[7.39,-8.56],[8.91,-14.44]];
  g.extrude({points:rug},.177,.013,m.chair);
  g.extrude({points:offset(rug,-.069)},.189,.007,m.gold);
  g.extrude({points:offset(rug,-.091)},.195,.004,m.slate);
  for(const x of [7.1,8.9]) {
    for(const z of [-5.3,-7.1]) drum(g,[x,4.34,z],.077,.051,m.light,.077,16);
  }
}

function bellDesk(g: CityGeometry,m: Paint) {
  const f=move(arrival,-3.054,-.49);
  panel(g,f,[1.087,.985,.524],[0,.687,0],m.black);
  panel(g,f,[1.146,.061,.583],[0,1.201,0],m.marble);
  panel(g,f,[1.092,.026,.535],[0,.253,0],m.gold);
  for(let j=0;j<14;j++) panel(g,f,[.018,.832,.026],[(j-6.5)*.071,.715,.275],m.brass);
  panel(g,f,[.852,.302,.043],[0,.839,.302],m.frame);
  panel(g,f,[.156,.074,.123],[.311,1.251,.035],m.gold);
  drum(g,f(.311,1.316,.035),.06,.079,m.brass,.023,14);
  panel(g,f,[.27,.023,.199],[-.147,1.235,.06],m.cushion);
}

export function entrance(g: CityGeometry,m: Paint) {
  screen(g,m);
  doors(g,m);
  vestibule(g,m);
  bellDesk(g,m);
}
