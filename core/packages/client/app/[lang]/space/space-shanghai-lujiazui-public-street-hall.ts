import { between, length, localFace, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { railing } from './space-shanghai-walkway';
import { angle, at, B1, B2, court, span, type AvenueKit } from './space-shanghai-lujiazui-public-street-kit';
import { daylightDoor, stair, suspended } from './space-shanghai-lujiazui-public-street-fixtures';

// Edge order runs clockwise on the street map. Three portions of the
// enclosure are clipped at the stone retaining walls and the east passage.
const perimeter:Plan=[
  [-5.778,-17.337],[-5.71,-18.55],[-5.26,-19.96],[-4.36,-21.32],[-2.93,-22.63],
  [-1.13,-23.67],[1.32,-24.42],[4.07,-24.78],[7.29,-24.55],[10.3,-23.7],
  [13.31,-22.31],[16,-20.5],[16,-14.5],[18.04,-11.29],[19.62,-8.03],[20.27,-4.5],
  [20.17,-1.1],[19.25,1.83],[17.8,4.21],[15.8,6.02],[13.709,7.37],[8.438,7.37],
  [5.45,7.14],[2.39,6.40],[-.37,4.99],[-2.53,3.12],[-4.27,.87],[-5.778,-1.1],
  [-5.778,-7.172],[-5.778,-11.778],
];
const wing:Plan=[[-21.494,-1.1],[-21.494,-7.172],[-19.882,-7.172],[-15.593,-7.172]];
const points=(plan:Plan)=>plan.map(([u,v])=>court(u,v));
export const eastPort:Plan=[court(16,-20.5),court(16,-14.5)];

// Small reliefs stand in for the photo exhibition about Pudong.
// The photographs remain outside the scene and its material resources.
function exhibit(k:AvenueKit,f:Face,y:number,w:number,variation:number) {
  const {g,m}=k;
  panel(g,f,[w,1.33,.087],[0,y+1.64,.071],m.bronze);
  panel(g,f,[w-.081,1.237,.022],[0,y+1.64,.119],m.blue[variation%2]);
  panel(g,f,[w-.08,.313,.01],[0,y+1.179,.137],m.blue[3]);
  const s=(w-.19)/15;
  for(let i=0;i<15;i++) {
    const h=.102+.232*Math.sin(i*2.14+variation)**2;
    panel(g,f,[s*.924,h,.015],[(i-7)*s,y+1.337+h/2,.139],m.blue[4]);
  }
  const ox=(variation%2?1:-1)*w*.22;
  const bands:Point[]=[[ox,.566],[ox+.091,.65],[ox+.214,.47]];
  for(const [x,h] of bands) panel(g,f,[.076,h,.008],[x,y+1.339+h/2,.157],m.nacre);
  k.beam(m.nacre,f(-ox,y+1.336,.158),f(-ox,y+2.131,.158),.027);
  for(const [height,r] of [[1.62,.075],[1.91,.06],[2.056,.021]])
    panel(g,f,[r*1.67,r*1.65,.009],[-ox,y+height,.18],m.lamp);
  panel(g,f,[w*.28,.039,.009],[w*.269,y+1.17,.147],m.nacre);
}

function envelope(k:AvenueKit,upper:boolean) {
  const {m,edge,line,slab,skin}=k;
  const y=upper?B1:B2, h=upper?4.66:5.71;
  const ring=points(perimeter), annexe=points(wing);
  const wallRing=upper?[...ring.slice(0,28),...annexe,...ring.slice(28)]:ring;
  const hole=points([[-1.55,-10],[4.75,-10],[6.79,-8.41],[7.92,-6.02],[8.04,-3.38],
    [7.18,-.53],[5.28,1.94],[3.17,3.37],[.63,3.83],[-1.55,3.31]]);
  slab(m.pearl,wallRing,y,.318,upper?[hole]:[]);
  if (upper) {
    skin(m.plaster,wallRing,y+h,true);
    railing(k.g,m.mirror,hole.slice(1).concat([hole[0]]).map(p=>at(p,y)),1.131,1.294,m.glass);
  } else {
    skin(m.plaster,ring,y+h,true,[hole]);
    // Close the deep cove at the cut-out, leaving the atrium open.
    for(let i=0;i<hole.length;i++) {
      const a=hole[i],b=hole[(i+1)%hole.length];
      edge(m.tile,a,b,y+h,B1-.298,.108);
      line(m.lamp,a,b,y+h-.025,.127,.045);
    }
  }
  for(let i=0;i<wallRing.length;i++) {
    const a=wallRing[i],b=wallRing[(i+1)%wallRing.length],w=length(a,b);
    const landing=upper&&i===30, east=upper&&i===11;
    const behind=(!upper&&(i===20||i===29))||landing||(upper&&(i===20||i===33));
    if (east) continue;
    // Retaining walls are the courtyard's own finish on these stretches.
    const reuse=(!upper&&i===29)||i===20||landing||(upper&&[29,31,32,33].includes(i));
    if(reuse) {
      if(!behind||upper&&!landing) edge(m.tile,a,b,y,y+h,.073,.058);
      else edge(m.tile,a,b,y+(landing?3.398:3.657),y+h,.073,.058);
    } else {
      edge(m.tile,a,b,y,y+h,.166,-.082);
      edge(m.graphite,a,b,y,y+.133,.055,.016);
      const bays=Math.max(1,Math.round(w/1.36));
      for(let j=0;j<bays;j++) {
        const p=between(a,b,(j+.5)/bays);
        k.beam(m.nickel,at(p,y+.134),at(p,y+h-.17),.015);
      }
      if(!upper&&[7,9,13,15,17,23,25].includes(i)) exhibit(k,span(a,b),y,w-.5,i);
    }
    if(!reuse||!behind) line(m.nickel,a,b,y+h-.163,.182,.043);
  }
  // Recessed white ribbons follow the clipped ellipse and pick out
  // the escalator opening and both upper landings independently.
  const center=court(6,-8);
  for(const scale of upper?[.976,.828,.526]:[.969,.89]) {
    const path=ring.map(p=>between(center,p,scale));
    for(let i=0;i<path.length;i++) {
      const a=path[i],b=path[(i+1)%path.length];
      line(m.nickel,a,b,y+h-.064,.245,.097);
      line(m.lamp,a,b,y+h-.12,.162,.024);
    }
  }
  if (upper) {
    for(const u of [-19.66,-15.37,-11.08,-6.79]) line(m.lamp,court(u,-6.41),court(u,-1.96),y+h-.039,.162,.066);
  }
}

export function sunkenHall(k:AvenueKit) {
  const {m,line}=k;
  envelope(k,false);
  envelope(k,true);
  const ports: [Point,Point][]=[
    [[-24.056,-17.459],[-24.734,-22.705]],
    [[-7.828,-16.47],[-7.116,-10.956]],
    [[9.297,6.105],[14.524,5.43]],
    [[17.395,25.435],[12,26.132]],
  ];
  for (const [a,b] of ports) daylightDoor(k,a,b,B2,3.65);
  daylightDoor(k,[-16.383,-5.115],[-20.637,-4.566],B1,3.39,true);
  // Pair of escalators to B1 and the flanking fixed stair.
  for(const [u,width,moving] of [[-.617,1.436,true],[.967,1.436,true],[3.192,2.706,false]] as const) {
    stair(k,localFace(...court(u,2.2),Math.PI-angle),B2,B1,40,12.2,width,moving);
  }
  suspended(k,localFace(...court(1.22,4.339),-angle),B2+3.03,B2+5.71,'金茂大厦','Jin Mao Tower','B1');
  suspended(k,localFace(...court(10.982,4.5),Math.PI-angle),B2+3.14,B2+5.71,'上海中心','Shanghai Tower','B2');
  // Brushed drum jackets at the open gallery, separated from the guards.
  for(const [u,v] of [[11.32,-7.31],[2.86,-16.26]]) {
    const p=court(u,v);
    k.beam(m.tile,at(p,B2),at(p,B1+4.66),.829,.829,true);
    for (const y of [B2,B1]) {
      k.beam(m.nickel,at(p,y),at(p,y+.172),.887,.887,true);
      k.beam(m.lamp,at(p,y+.172),at(p,y+.201),.865,.865,true);
    }
  }
  // Inlaid floor borders frame the west wing without bridging the landing.
  for(const v of [-6.916,-1.358]) line(m.slate,court(-21.236,v),court(-5.781,v),B1+.002,.115,.005);
}

