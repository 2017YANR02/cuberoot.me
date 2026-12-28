import * as THREE from 'three';
import { front, length, offsetPoint, ribbon, wall, type Face, type Plan, type Point } from './space-shanghai-block';
import { basement, ends, opening, sequence, type Ampire, type Mat } from './space-bund-ampire-kit';

// Each wing has its own terrace on the third-floor roof. The bow follows
// the restoration plan's octagonal openings with curved brickwork between
// the flat window reveals. In particular it is not a pair of full cylinders.
function parapet(k: Ampire, line: Plan, south: boolean) {
  const { g, m } = k;
  const course = (lo: number, hi: number, outset: number, mat: Mat, back = -.033, run = line) => {
    const p = run.map((_,i)=>offsetPoint(run,i,outset));
    const q = run.map((_,i)=>offsetPoint(run,i,back));
    const lift = (points: Plan, h:number) => points.map(([x,z]): [number,number,number]=>[x,h,z]);
    ribbon(g,lift(p,hi),lift(p,lo),mat);
    ribbon(g,lift(q,hi),lift(p,hi),mat);
    ribbon(g,lift(p,lo),lift(q,lo),mat);
    if (back < -.16) ribbon(g,lift(q,lo),lift(q,hi),mat);
    if (outset<0) {
      const last=p.length-1;
      for (const cap of [[q[0],p[0]],[p[last],q[last]]])
        ribbon(g,lift(cap,hi),lift(cap,lo),mat);
    }
  };
  // Break the sill course at the side entrance. Its arch springs from
  // the slightly lower lane-side window heads.
  const bow = south ? line.slice(1) : line.slice(0,-1);
  course(1.319,1.397,.068,m.stone,-.033,bow);
  course(3.823,4.217,.042,m.grey,-.033,bow);
  course(4.412,4.544,.069,m.russet);
  course(4.559,4.66,.133,m.clay);
  course(4.666,4.734,.182,m.grey);
  course(5.644,5.736,.071,m.stone);
  course(7.81,8.168,.054,m.grey);
  course(8.156,8.249,.098,m.fired);
  course(8.262,8.825,.031,m.stone);
  course(8.829,8.937,.11,m.grey);
  course(8.95,9.075,.174,m.fired);
  course(13.147,13.226,.112,m.grey);
  course(13.23,14.211,.057,m.stone,-.249);
  course(14.218,14.308,.114,m.grey,-.283);
  // The copper-capped planter turns continuously behind the north railing.
  if (!south) {
    const bed=line.slice(1,-2);
    course(13.406,14.135,-.284,m.dark,-.538,bed);
    course(14.105,14.149,-.256,m.copper,-.566,bed);
  }

  const edge = line.map((_,i)=>offsetPoint(line,i,-.146));
  let along = 0;
  edge.slice(1).forEach((b,i)=>{
    const a=edge[i], w=length(a,b);
    const from = (p:Point, y:number):[number,number,number]=>[p[0],y,p[1]];
    const planted = !south && i>0 && i<edge.length-3;
    if (planted) {
      const potA=offsetPoint(line,i,-.411), potB=offsetPoint(line,i+1,-.411);
      const tray=front(potB,potA);
      const width=length(potA,potB);
      const n=Math.max(1,Math.round(w/.217));
      for (const j of sequence(n)) {
        const t=(j+.5)/n;
        const r=.206+.116*(.5+.5*Math.sin(i*31+j*13));
        g.add(new THREE.IcosahedronGeometry(r,0).scale(.89,1.207,.88).rotateY(1.367*j+.913*i),
          (i+3*j)%7<2?m.sprout:m.leaf,
          tray((t-.5)*width,14.267+.101*Math.sin(i*4+j*2),.07*Math.sin(i*3-j*8)));
      }
    }
    g.beam(from(a,14.949), from(b,14.949), .05,m.dark);
    g.beam(from(a,14.422), from(b,14.422), .024,m.dark);
    // The balusters continue at one pitch through the changes of curvature.
    for (let j=Math.ceil(along/.181); j*.181<along+w; j++) {
      const t=(j*.181-along)/w;
      const p:Point=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      g.beam(from(p,14.289), from(p,14.945), j%6===0?.041:.024,m.dark);
    }
    along+=w;
  });
}

function turretBay(k: Ampire, f: Face, w: number, index: number, side: number) {
  const { awning, box, g, m, relief, sash, wall: elevation } = k;
  const shop = opening(0,1.383,1.32,2.447,0,.351);
  const first = opening(0,5.705,1.175,2.114,0,.342);
  const second = opening(0,10.135,1.123,2.129,0,.333);
  const openings=[shop,first,second];
  if (index===0) openings.push(basement(0));
  elevation(f,[[-w/2,-.107],[w/2,-.107],[w/2,13.38],[-w/2,13.38]],openings);
  if (index!==0) box(f,0,2.623,-.366,1.361,2.553,.045,index<2?m.shop:m.blue);
  for (const s of ends) box(f,s*.619,2.601,-.275,.079,2.479,.08,m.timber);
  if (index<2) awning(f,0,1.52,3.773,index===0?.79:.637);
  if (index===0) k.blindArch(f);
  sash(f,first,index===0 && side>0 ? null : (index+side)%3===0?m.warm:m.blue);
  sash(f,second,index===2?m.warm:m.amber);
  for (const y of [5.662,10.099]) {
    box(f,0,y,-.097,w-.05,.094,.52,m.grey);
    box(f,0,y+.041,.035,w-.027,.043,.272,m.stone);
    // Small lozenge relief surmounted by two ribs under each jamb.
    for (const s of ends) {
      g.beam(f(0,y-.209,.042),f(s*.351,y-.481,.042),.077,m.clay);
      g.add(new THREE.SphereGeometry(.058,7,5),m.fired,f(s*.122,y-.534,.053));
    }
    relief(f,[[0,y-.233],[.086,y-.35],[0,y-.461],[-.086,y-.35]],.011,.067,m.fired);
  }
  for (const i of sequence(18)) {
    const p=i-9;
    relief(f,[[p*.065,12.253],[p*.065+.061,12.253],[p*.083+.076,12.968],[p*.083,12.968]],.001,.032,
      i%5===0?m.fired:m.clay);
  }
  relief(f,[[-.078,12.196],[.078,12.196],[.158,13.173],[-.158,13.173]],.032,.071,m.clay);
}

export function ampireTerrace(k: Ampire, side: number) {
  const { g, m, wall: elevation, sash, box, pipe, lamp, arch } = k;
  const north=side>0, radius=3.241;
  const point=(a:number): Point => [side*(15.179+radius*Math.sin(a)),-3.18+radius*Math.cos(a)];
  const line:Plan=[[side*11.731,-.26],point(-.399)];
  const join=(p:Point, bay?:number)=>{
    const a=line[line.length-1];
    const run: Plan=north?[p,a]:[a,p];
    if (bay===undefined) wall(g,run,-.107,13.38,m.brick,undefined,false);
    else turretBay(k,front(run[0],run[1]),length(a,p),bay,side);
    line.push(p);
  };
  // Complete the small flat return behind the taller pier.
  wall(g,north?[line[1],line[0]]:line,-.107,13.38,m.brick,undefined,false);
  const angle=.243;
  for (const i of sequence(4)) {
    const t=i*Math.PI/4+.016;
    const a=i===0?-.399:t-Math.PI/4+angle;
    for (const j of [1,2,3,4]) join(point(a+(t-angle-a)*j/4));
    join(point(t+angle),i);
  }
  join([side*16.829,-6.174]);
  const turn:Point=[side*18.408,-7.123];
  join(turn);
  const rear:Point=[north?18.42:-16.8,-18.45];
  const f=north?front(rear,turn):front(turn,rear), w=length(rear,turn);
  const windows = [1.94,5.686,9.332].map(u=>side*(u-w/2));
  const holes=windows.flatMap((u,i)=>[
    opening(u,i===1?.34:1.393,1.269,i===1?3.396:2.365,.105),
    opening(u,5.733,1.19,2.077),opening(u,10.195,1.206,2.125,.088),
  ]);
  const door = windows[1];
  elevation(f,[[-w/2,-.107],[w/2,-.107],[w/2,13.38],[-w/2,13.38]],holes,m.brick,[
    [door-1.056,2.809,door-2.608,door-.649,1.32],[door+1.056,2.809,door+.649,door+2.608,1.32],
  ]);
  holes.forEach((o,i)=>{
    sash(f,o,i%4===0?m.amber:m.blue);
    box(f,o.x,o.sill-.033,-.099,o.w+.18,.081,.446,m.stone);
    if (o.rise) arch(f,o,.011,.199,.008,.034,m.clay,14);
  });
  for (const s of ends) {
    const a=s*w/2, b=windows[1]+s*.641;
    box(f,(a+b)/2,1.362,.0165,Math.abs(a-b),.077,.103,m.stone);
  }
  for (const s of ends) {
    lamp(f,door+s*1.056,2.809,.017);
    const u=door+s*.103;
    for (const h of [1.399,1.687])
      g.beam(f(u,h,-.258),f(u,h,-.125),.023,m.brass,.023,true);
    g.beam(f(u,1.387,-.13),f(u,1.699,-.13),.03,m.brass,.03,true);
  }
  box(f,door,.471,-.192,1.21,.164,.063,m.timber);
  pipe(f,w/2-1.172,.198,13.147,.164);
  box(f,windows[1],.057,.327,1.816,.204,.751,m.step);
  box(f,windows[1],.248,.138,1.703,.175,.424,m.step);
  const back:Point=[side*11.831,-18.45];
  // Continue to the rear corner. The back elevation closes each wing.
  line.push(rear);
  parapet(k,north?line:line.slice().reverse(),!north);
  const deck: Plan=[...line,back];
  if (!north) deck.reverse();
  const loop=[deck[deck.length-1],...deck,deck[0]];
  g.extrude({points:deck.map((_,i)=>offsetPoint(loop,i+1,-.056))},13.297,.109,m.paving);
  // Recessed channel along the skew parapet, clear of the attic threshold.
  const drain = w-1.37;
  box(f,0,13.403,-.513,drain,.021,.116,m.grey);
  box(f,0,13.409,-.513,drain-.043,.028,.035,m.dark);
  for (const s of ends) {
    const u=s*(drain/2-.124);
    box(f,u,13.422,-.514,.232,.019,.211,m.dark);
    for (const i of sequence(5)) box(f,u+(i-2)*.039,13.435,-.514,.013,.012,.193,m.grey);
  }
}
