import { DoubleSide } from 'three';
import { between, block, length, type Point } from './space-shanghai-block';
import { lakeCrossing, northPark, northWaters, parkPaths, shellPoint, shells, type Shell } from './space-shanghai-botanic-north-plan';
import { galleryCamphor } from './space-shanghai-botanic-gallery-plan';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';
import { segmentDistance } from './space-xuhui-survey';
import type { Vec3 } from './space-state';

const centre:Point=[657,362];
const at=([u,v]:Point,y:number):Vec3=>[u-centre[0],y+.65,v-centre[1]];

function coldHouses({g,finish}:ReturnType<typeof block>) {
  // One glazing batch keeps the near and back faces in the same sort
  // order. Separate tinted strips were causing a checkerboard reflection.
  const glass=new Members(g,architecturalGlass(finish('Bent glass',0x7ca49d,.084,.254,.01)));
  const ribs=new Members(g,finish('White arch',0xc5c9be,.41,.43,.012));
  const fins=new Members(g,finish('Transoms',0x879992,.44,.46));
  const stone=new Members(g,finish('Base',0x696e6c,.02,.87));
  for (const m of [glass,stone]) m.material.side=DoubleSide;

  // A tilted half ellipsoid per hall. Use an even pitch in angle along
  // the long axis so the ends close without a fan of thin sliver quads.
  function shell(h:Shell, bays:number) {
    const count=22;
    // A 21% eccentricity puts the crest on the wider end. Normalise at
    // the highest rib so varying the panel pitch preserves the roof level.
    const rise=(a:number)=>Math.sin(a)*(1-.21*Math.cos(a));
    const crest=Math.max(...Array.from({length:bays+1},(_,k)=>rise(Math.PI*k/bays)));
    const skin=(i:number,j:number,offset=0) => {
      const a=Math.PI*i/bays, b=Math.PI*j/count;
      const run=Math.cos(a), arch=Math.sin(a);
      const plan=shellPoint(h,(h.radius+offset)*run,(h.half+offset)*arch*Math.cos(b));
      return at(plan,.36+rise(a)*Math.sin(b)*(h.height-1.114+offset)/crest);
    };
    const foot=(i:number,j:number):Vec3 => {
      const [x,,z]=skin(i,j);
      return [x,-.24,z];
    };
    for(let i=0;i<bays;i++) {
      for(let j=0;j<count;j++) {
        const a=skin(i,j),b=skin(i+1,j),c=skin(i+1,j+1),d=skin(i,j+1);
        if (!i) glass.triangle(a,b,c);
        else if(i+1===bays) glass.triangle(a,b,d);
        else glass.quad(a,b,c,d);
        if(i) ribs.strut(skin(i,j,.026),skin(i,j+1,.026),i%3===0?.164:.079);
        if(j) fins.strut(skin(i,j,.012),skin(i+1,j,.012),j===9?.159:.068);
      }
      for(const j of [0,count]){
        stone.quad(foot(i,j),foot(i+1,j),skin(i+1,j),skin(i,j));
        ribs.strut(skin(i,j),skin(i+1,j),.14);
      }
    }
  }
  shell(shells[0],19);
  shell(shells[1],26);
  for(const m of [glass,ribs,fins,stone]) m.flush();
}

function lakeside({g,finish}:ReturnType<typeof block>) {
  const paving=new Members(g,finish('Fine aggregate',0xb2a592,.025,.94));
  const wall=new Members(g,finish('Lake revetment',0x5d5b52,.02,.91));
  const rail=new Members(g,finish('Anodised uprights',0x655342,.31,.52));
  const cap=new Members(g,finish('Stone coping',0x978e7e,.03,.9));
  wall.material.side=DoubleSide;
  const lerp=([x,y,z]:Vec3,[u,v,w]:Vec3,t:number):Vec3=>[x+(u-x)*t,y+(v-y)*t,z+(w-z)*t];
  for (const walk of parkPaths) {
    const {strip}=walk;
    for (let i=1;i<strip.length;i++) {
      const a=strip[i-1],b=strip[i];
      paving.quad(at(a.left,a.y),at(a.right,a.y),at(b.right,b.y),at(b.left,b.y));
      for (const side of ['left','right'] as const) {
        const p=at(a[side],a.y), q=at(b[side],b.y);
        wall.quad(p,q,at(b[side],-.84),at(a[side],-.84));
        // Flush the edging where the south bridge ramp meets the bank.
        const gap = walk===parkPaths[0] && side==='right';
        const cut=3.4 / length(a.centre,b.centre);
        const entry=gap && a.centre[0]===793.5 ? lerp(p,q,cut) : p;
        const exit=gap && b.centre[0]===793.5 ? lerp(q,p,cut) : q;
        if (walk===parkPaths[0] && i===1 && side==='left') {
          // The nursery walk enters through the north kerb.
          cap.strut(entry,lerp(entry,exit,(446.5-a.left[0])/(b.left[0]-a.left[0])),.081);
          cap.strut(lerp(entry,exit,(451.5-a.left[0])/(b.left[0]-a.left[0])),exit,.081);
        } else if (walk!==lakeCrossing || i!==1 || side!=='right') {
          cap.strut(entry,exit,.081);
        }
        if(walk!==lakeCrossing || i<2 || i===strip.length-1) continue;
        const top=at(a[side],a.y+1.07), end=at(b[side],b.y+1.07);
        rail.strut(top,end,.099);
        for(const s of [.26,.47,.68]) rail.strut(lerp(p,top,s),lerp(q,end,s),.023);
        const bays=Math.ceil(Math.hypot(q[0]-p[0],q[2]-p[2])/1.8);
        for(let j=0;j<bays;j++) rail.strut(lerp(p,q,j/bays),lerp(top,end,j/bays),.072);
        if(i===strip.length-2) rail.strut(q,end,.072);
      }
    }
  }
  for (const bank of northWaters) {
    const {points}=bank;
    const [ox,oz]=northPark([0,0]);
    for(let i=1;i<points.length;i++){
      const a:Point=[points[i-1][0]-ox,points[i-1][1]-oz], b:Point=[points[i][0]-ox,points[i][1]-oz];
      // Interrupt coping at all three landings and the canal continuation.
      if (a[0]>=1054 && b[0]>=1054 && a[1]>=612 && b[1]>=612) continue;
      const channel=bank.id==='botanicZhangjiatang';
      // The western boundary is a shared reach of the same channel.
      if (channel && i===points.length-1) continue;
      const [left,right]=channel?[790,800]:[778,788];
      const start=a[0]<b[0]?a:b, end=start===a?b:a;
      const edge=(u:Point,v:Point)=>{
        if (length(u,v)<.04) return;
        wall.quad(at(u,-.83),at(v,-.83),at(v,-.421),at(u,-.421));
        cap.strut(at(u,-.421),at(v,-.421),.16);
      };
      if (start[0]>=right || end[0]<=left) edge(a,b);
      else {
        if (start[0]<left) edge(start,between(start,end,(left-start[0])/(end[0]-start[0])));
        if (end[0]>right) edge(between(start,end,(right-start[0])/(end[0]-start[0])),end);
      }
    }
  }
  for(const m of [paving,wall,rail,cap])m.flush();
}

function openVerge(p:Point) {
  if (p[0]>775 && p[0]<801 && p[1]>328 && p[1]<550) return false;
  for (const track of parkPaths) {
    for (let i=1;i<track.points.length;i++) {
      if (segmentDistance(p[0],p[1],track.points[i-1],track.points[i]) < track.width/2+1.34) return false;
    }
  }
  return true;
}

// The April aerial shows planting along the margins and an open water
// centre. Keep the footway visible across the pond in both directions.
const waterside:ShanghaiSite={
  key:'huabinBotanicReeds', ways:[], requires:[163798693],
  build(_lots,material,font) {
    const [x,z]=northPark(centre);
    const plot=new Plot(material,font,x,z,'Botanical garden north shore');
    plot.surface('bark-ridge','bark',0x5b4d3c,0,.93,.002);
    const plants=new Plants(plot);
    for (const bank of northWaters) {
      const {points}=bank;
      const spacing=bank.id==='botanicZhangjiatang'?3.8:1.86;
      for(let i=1;i<points.length;i++) {
        if (bank.id==='botanicZhangjiatang' && i===points.length-1) continue;
        const a=points[i-1], b=points[i], run=length(a,b);
        for (let j=.5;j<run;j+=spacing) {
          const [u,v]=between(a,b,j/run);
          if (!openVerge([u+6270,v-10910])) continue;
          const band=.54+.28*Math.sin(u*.104+v*.05)+.25*Math.cos(v*.192);
          if (plot.random()>.27+band) continue;
          const over=1.28+plot.random()*1.49;
          // Banks have clockwise winding in local east/south coordinates.
          const dx=over*(b[1]-a[1])/run,dz=-over*(b[0]-a[0])/run;
          plants.tuft(plot.random()<.34?leaf.panicle:leaf.blade,u+dx*.28,-.651,v+dz*.28,2.32,.57+band*.84,4);
          if (plot.random()>.28) plants.tuft(band>.86?leaf.spiraea:leaf.privet,
            u+dx,-.72,v+dz,3.46,.71+plot.random()*.96,5);
          if (plot.random()<.37) plants.tuft(plot.random()<.37?leaf.gold:leaf.purple,
            u+dx*.68,-.67,v+dz*.68,2.2,.52+plot.random()*.47,5);
        }
      }
    }
    for (const h of shells) {
      for(let i=0;i<122;i++) {
        const a=plot.random()*2*Math.PI,r=Math.sqrt(plot.random())*.91;
        const [u,v]=northPark(shellPoint(h,Math.cos(a)*r*h.radius,Math.sin(a)*r*h.half));
        const rise=Math.sqrt(1-r*r)*h.height;
        const height=(.135+plot.random()*.422)*rise;
        plants.tuft(i%3?leaf.privet:leaf.spiraea,u,-.737,v,2.83+height*.58,height,5);
      }
    }
    const [tx,tz]=northPark(galleryCamphor);
    plants.tree('camphor',tx,-.71,tz,16.7,5.76,false,true);
    plants.flush();
    return plot.finish();
  },
};

export const northGardenSites:ShanghaiSite[] = [waterside,{
  key:'huabinBotanicLake',ways:[],requires:[163798693],
  build(lots,material) {
    const park=block('North garden lake',northPark(centre),lots,material);
    lakeside(park);
    return park.group();
  },
},{
  key:'huabinBotanicShells',ways:[],requires:[163798693],
  build(lots,material) {
    const park=block('Mountain greenhouses',northPark(centre),lots,material);
    coldHouses(park);
    return park.group();
  },
}];
