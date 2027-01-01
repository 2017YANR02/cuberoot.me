import { DoubleSide, ShapeUtils, Vector2 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { between, block, front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { longchuanAnnex } from './space-shanghai-huabin-longchuan-annex';
import { longchuanCampus } from './space-shanghai-huabin-longchuan-campus';
import { longchuanCornerSite } from './space-shanghai-huabin-longchuan-corner-block';
import { longchuanDepot } from './space-shanghai-huabin-longchuan-depot';
import { longchuanFans } from './space-shanghai-huabin-longchuan-fans';
import { longchuanField } from './space-shanghai-huabin-longchuan-field';
import { longchuanFitness } from './space-shanghai-huabin-longchuan-fitness';
import { longchuanGrey } from './space-shanghai-huabin-longchuan-grey';
import { longchuanGreyCourt } from './space-shanghai-huabin-longchuan-grey-court';
import { longchuanHousing } from './space-shanghai-huabin-longchuan-housing';
import { luochengWestSites } from './space-shanghai-huabin-longchuan-luocheng';
import { luochengArcade } from './space-shanghai-huabin-longchuan-luocheng-arcade';
import { luochengCorner } from './space-shanghai-huabin-longchuan-luocheng-corner';
import { luochengHomeSites } from './space-shanghai-huabin-longchuan-luocheng-homes';
import { luochengLanding } from './space-shanghai-huabin-longchuan-luocheng-plan';
import { luochengWestActive } from './space-shanghai-huabin-longchuan-luocheng-road';
import { passageSite } from './space-shanghai-huabin-longchuan-passage';
import {
  bank, longchuanCrossings, longchuanRoadY, longchuanStreets, luochengTurns,
  type LongchuanReach, type LongchuanSection,
} from './space-shanghai-huabin-longchuan-plan';
import { longchuanRails } from './space-shanghai-huabin-longchuan-rails';
import { longchuanRows } from './space-shanghai-huabin-longchuan-rows';
import { longchuanAsphalt, longchuanSpan } from './space-shanghai-huabin-longchuan-span';
import { bridgeBanks, type Bank } from './space-shanghai-huabin-longchuan-span-plan';
import { longchuanWestLaneSites } from './space-shanghai-huabin-longchuan-west-lane';
import { longchuanFoot } from './space-shanghai-huabin-longchuan-foot';
import { longchuanNorthSites } from './space-shanghai-huabin-longchuan-north';
import { longchuanNorthHall } from './space-shanghai-huabin-longchuan-north-hall';
import { longchuanUpper } from './space-shanghai-huabin-longchuan-upper';
import { longchuanZhenTao } from './space-shanghai-huabin-longchuan-zhentao';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const road=longchuanRoadY;
export function palette({g,finish}: ReturnType<typeof block>,[x,z]:Point) {
  const city=civicFinishes(finish);
  const at=([u,v]:Point,y:number):Vec3=>[u-x,y+.65,v-z];
  const asphalt=new Members(g,longchuanAsphalt(finish));
  const paving=new Members(g,city('pale-pavers'));
  const flush=new Members(g,city('light-concrete'));
  const stone=new Members(g,city('grey-granite'));
  const white=new Members(g,finish('Worn paint',0xdddccf,.048,.914,.023));
  const yellow=new Members(g,finish('Ochre stripe',0xe0af38,.049,.813,.042));
  const iron=new Members(g,finish('Painted barrier',0x29353d,.208,.529,.024));
  const silver=new Members(g,finish('Verge rail',0xb3bab9,.205,.508,.017));
  const pale=new Members(g,finish('Garden stone',0xdcd2b5,.022,.93,.018));
  const green=new Members(g,finish('Garden pickets',0x2b423b,.219,.492,.024));
  iron.material.side=silver.material.side=green.material.side=DoubleSide;
  const batches=[asphalt,paving,flush,stone,white,yellow,iron,silver,pale,green];
  return {at,asphalt,paving,flush,stone,white,yellow,iron,silver,pale,green,batches};
}
type Trim=ReturnType<typeof palette>;

function quad(m:Members,side:Bank,a:Vec3,b:Vec3,c:Vec3,d:Vec3) {
  if(side===1)m.quad(a,b,c,d);
  else m.quad(a,d,c,b);
}
export function line({at}:Trim,batch:Members,a:Point,b:Point,dy:number,width:number){
  const k=width*.5/length(a,b),dx=(b[1]-a[1])*k,dz=-(b[0]-a[0])*k;
  const p=([x,z]:Point,s:number)=>at([x+s*dx,z+s*dz],road+dy);
  batch.quad(p(a,-1),p(b,-1),p(b,1),p(a,1));
}
type Rim=Pick<LongchuanSection['right'],'curb'|'edge'|'y'>;
export function streetPavement(m:Trim,dir:Bank,a:Rim,b:Rim){
  const {at}=m;
  quad(m.paving,dir,at(a.curb,a.y),at(b.curb,b.y),at(b.edge,b.y),at(a.edge,a.y));
  quad(m.stone,dir,at(a.curb,a.y),at(a.curb,road-.046),at(b.curb,road-.046),at(b.curb,b.y));
  quad(m.stone,dir,at(a.edge,a.y),at(b.edge,b.y),at(b.edge,-1.02),at(a.edge,-1.02));
  const stripe=length(a.curb,a.edge),other=length(b.curb,b.edge);
  const p=between(a.curb,a.edge,.208/stripe),q=between(b.curb,b.edge,.208/other);
  quad(m.flush,dir,at(a.curb,a.y+.005),at(b.curb,b.y+.005),at(q,b.y+.005),at(p,a.y+.005));
}

// Preserve the base carriageways, including their elevations. The low
// layer is visible only at the cycle lanes, the median and tight joins.
function section(m:Trim,pair:LongchuanReach['pairs'][number],openWest:boolean){
  const {start:a,end:b,junction,crossing}=pair,{at}=m,base=road-.011;
  if(junction)return;
  m.asphalt.quad(at(a.left.curb,base),at(b.left.curb,base),at(b.right.curb,base),at(a.right.curb,base));
  for(const dir of bridgeBanks){
    if(openWest&&dir===-1)continue;
    const first=bank(a,dir),last=bank(b,dir);
    streetPavement(m,dir,first,last);
    if(!crossing)line(m,m.white,first.lane,last.lane,.015,.098);
  }
  if(crossing||openWest)return;
  for(const sign of bridgeBanks){
    const p:Point=[a.centre[0]+sign*.156,a.centre[1]],q:Point=[b.centre[0]+sign*.156,b.centre[1]];
    line(m,m.yellow,p,q,.014,.112);
  }
}

function corners(m:Trim,turns:NonNullable<LongchuanReach['turns']>) {
  const {at}=m;
  function cap(points:Plan,y:number,batch:Members){
    const outline=points.map(([x,z])=>new Vector2(x,z));
    for(const [a,b,c] of ShapeUtils.triangulateShape(outline,[]))
      batch.triangle(at(points[a],y),at(points[c],y),at(points[b],y));
  }
  for(const p of turns.base)cap(p,road-.011,m.asphalt);
  for(const {points,curb,edge,y} of turns.corners) {
    cap(points,y,m.paving);
    for(const path of [curb,edge])for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],down=path===curb?road-.046:-1.02;
      const c=between(a,b,.5),inward=path===curb?edge:curb;
      const inside=inward.reduce((p,q)=>length(p,c)<length(q,c)?p:q);
      const sign=(b[1]-a[1])*(inside[0]-a[0])-(b[0]-a[0])*(inside[1]-a[1]);
      quad(m.stone,sign>0?1:-1,at(a,y),at(a,down),at(b,down),at(b,y));
      if(path===curb)line(m,m.flush,a,b,y-road+.005,.162);
    }
  }
  turns.crossings.forEach(([a,b,width],i)=>{
    const span=length(a,b),n=Math.round(span/.96);
    const dx=(b[1]-a[1])*width/(2*span),dz=-(b[0]-a[0])*width/(2*span);
    for(let j=0;j<n;j++){
      const [x,z]=between(a,b,(j+.5)/n);
      if(i>=4&&Math.hypot(x+6205.9,z-12147.7)<2.55)continue;
      line(m,m.white,[x-dx,z-dz],[x+dx,z+dz],.026,.485);
    }
  });
}
function markings(m:Trim,reach:LongchuanReach,west:boolean) {
  let station=0;
  for(const {start:a,end:b,crossing,junction}of reach.pairs) {
    const len=length(a.centre,b.centre),first=station;
    station+=len;
    if(crossing||junction||west&&a.z<luochengLanding)continue;
    for(let u=Math.floor(first/8.32)*8.32;u<station;u+=8.32){
      const t0=Math.max(0,(u-first)/len),t1=Math.min(1,(u+4.15-first)/len);
      if((t1-t0)*len<.069)continue;
      for(const dir of bridgeBanks){
        const l=bank(a,dir).axis,r=bank(b,dir).axis;
        line(m,m.white,between(l,r,t0),between(l,r,t1),.019,.118);
      }
    }
  }
  for(const z of longchuanCrossings) {
    const hits=reach.pairs.filter(p=>p.crossing&&Math.abs((p.start.z+p.end.z)/2-z)<2.01);
    if(!hits.length)continue;
    const a=hits[0].start,b=hits[hits.length-1].end;
    const paint=(p:LongchuanSection,t:number)=>m.at(between(p.left.curb,p.right.curb,t),road+.026);
    for(let i=0;i<21;i++) {
      const l=(i+.231)/21,r=(i+.771)/21;
      m.white.quad(paint(a,l),paint(b,l),paint(b,r),paint(a,r));
    }
  }
}
export function plant(m:Trim,plot:Plot,trees:LongchuanReach['trees']){
  const plants=new Plants(plot);
  plot.surface('bark','bark',0x584d3e,.024,.918,.005);
  for(const {p,y,h,r,turn,evergreen} of trees){
    const [x,b,z]=m.at(p,y),tile=evergreen?leaf.camphor:leaf.plane;
    plot.taper('bark',[x,-.382,z],[x,b+h*.571,z],.335,.153,5);
    for(const dir of bridgeBanks){
      const a=turn+dir*1.37;
      plot.taper('bark',[x,b+h*.287,z],[x+Math.cos(a)*r*.562,b+h*.538,z+Math.sin(a)*r*.562],
        .196,.061,3);
    }
    for(let j=0;j<4;j++){
      const a=turn+j*Math.PI/2;
      plants.spray(tile,'tree',x-.29*r*Math.sin(a),b+h*.326,z+.29*r*Math.cos(a),
        r*1.87,h*.624,a,.157*r,.066);
    }
    for(let j=0;j<4;j++){
      const a=turn+.317+j*Math.PI/2;
      plants.spray(tile,'tree',x+r*.69*Math.sin(a),b+h*.756,z-r*.69*Math.cos(a),
        r*1.622,h*.194,a,r*1.31,.06,[0,1,0]);
    }
  }
  plants.flush();
}

// A low bronze-coloured canopy and three inset cases at the back of
// the footway. Only the public place name is reproduced on the fascia.
export function shelters({g,finish}:ReturnType<typeof block>,m:Trim,font:Font,stops:LongchuanReach['stops'],text='龙川北路百色路'){
  const trim=new Members(g,finish('Bronze shelter',0x494239,.311,.473,.056));
  const red=new Members(g,finish('Route marker',0xab4542,.134,.61,.619));
  const glass=new Members(g,finish('Information panel',0x84a6ac,.134,.352,.347));
  const diffuser=new Members(g,finish('Station nameplate',0xf3e7ca,.041,.581,.862));
  const paper=new Members(g,finish('Backlit posters',0xdedfd3,.035,.57,.404));
  const lamp=new Members(g,finish('Shelter strip lights',0xffebc9,.118,.428,2.06));
  for(const {a,b,w} of stops){
    const axis=front(a,b);
    const narrow=w<3.16;
    const f:Face=(u,h,d=0)=>{
      const [x,y,z]=axis(u,h,d);
      return m.at([x,z],road+.12+y);
    };
    box(f,trim,0,2.676,.774,w*2+.37,.133,2.139);
    box(f,m.pale,0,2.569,.704,w*2+.1,.081,1.987);
    box(f,trim,0,2.397,1.658,w*2+.184,.373,.152);
    sheet(diffuser,f,2.226,2.552,-1.552,1.552,1.739);
    if(text)printSign(g,f,font,text,[0,2.389,1.748],Math.min(2.82,.283*text.length),.232,trim.material);
    for(const side of bridgeBanks){
      const x=side*(w-.179);
      box(f,trim,x,1.325,0,.149,2.689,.187);
      trim.strut(f(x,1.949,.014),f(x,2.606,1.55),.114);
      box(f,trim,x,2.823,1.547,.054,.204,.054);
      const point=(j:number,r:number)=>f(x+r*Math.cos(j*Math.PI/8),2.986+r*Math.sin(j*Math.PI/8),1.577);
      for(let j=0;j<16;j++)red.quad(point(j,.137),point(j,.185),point(j+1,.185),point(j+1,.137));
      sheet(red,f,2.961,3.011,x-.18,x+.18,1.583);
      if(!narrow||side===1){
        const seat=narrow?0:side*w*.347;
        box(f,trim,seat,.475,.242,1.793,.088,.492);
        for(const offset of [-.582,.582])box(f,m.silver,seat+offset,.213,.209,.104,.451,.279);
      }
    }
    for(let i=-1;i<=(narrow?0:1);i++){
      const x=narrow?(i+.5)*w*1.181:i*w*.64,r=w*(narrow?.274:.211);
      box(f,trim,x,2.496,.912,2*r+.083,.072,.214);
      box(f,lamp,x,2.452,.912,2*r,.037,.148);
      box(f,trim,x,1.279,-.034,r*2+.126,2.114,.202);
      for(const side of bridgeBanks)
        trim.strut(f(x+side*r,.002,-.045),f(x+side*r,2.58,-.045),.093);
      sheet(i===0?paper:glass,f,.294,2.247,x-r,x+r,.074);
      sheet(i===0?m.iron:m.green,f,1.998,2.241,x-r,x+r,.082);
      if(i===0){
        for(let j=0;j<6;j++){
          const y=1.816-j*.207;
          sheet(j===0?red:m.green,f,y-.025,y+.071,x-r*.873,x-r*.481,.086);
          sheet(m.stone,f,y+.011,y+.056,x-r*.389,x+r*(j%3===1?.674:.873),.086);
          sheet(m.silver,f,y-.038,y-.016,x-r*.389,x+r*.673,.086);
        }
      }else{
        // Original garden motifs in the poster cases, without advertising
        // or timetables that would date the reconstruction.
        sheet(paper,f,.413,1.892,x-r*.846,x+r*.846,.082);
        const pt=(a:number,h:number,d=.094)=>f(x+r*a,h,d);
        const disk=(ink:Members,u:number,h:number,radius:number,d:number)=>{
          const v=(j:number)=>pt(u+radius*Math.cos(j*Math.PI/6),h+radius*Math.sin(j*Math.PI/6),d);
          for(let j=1;j<11;j++)ink.triangle(v(0),v(j),v(j+1));
        };
        if(i<0){
          disk(m.yellow,.365,1.523,.175,.098);
          for(let j=0;j<9;j++){
            const a=(j-4.5)*.137,b=a+.137;
            const roof=(v:number)=>1.006+.45*Math.cos(v*2.33);
            glass.quad(pt(a,.745),pt(b,.745),pt(b,roof(b)),pt(a,roof(a)));
            sheet(m.green,f,.733,roof(a),x+r*a-.012,x+r*a+.012,.106);
          }
          sheet(m.green,f,.702,.776,x-r*.69,x+r*.69,.12);
        }else{
          for(const [j,u] of [-.384,.313,-.019].entries()){
            const ht=1.262+.134*j;
            sheet(trim,f,.816,ht,x+r*u-.015,x+r*u+.015,.105);
            disk(j===1?m.green:glass,u,ht,.287,.109+j*.006);
          }
          sheet(glass,f,.613,.864,x-r*.69,x+r*.69,.127);
          for(let j=0;j<3;j++)sheet(m.white,f,.685+j*.056,.698+j*.056,
            x-r*(.452-j*.141),x+r*(.16+j*.143),.137);
        }
      }
    }
  }
  for(const batch of [trim,red,glass,diffuser,paper,lamp])batch.flush();
}

function site(reach:LongchuanReach,index:number):ShanghaiSite {
  const {key,origin,pairs}=reach;
  return {
    key,ways:[],requires:[163798693],
    build(lots,material,font,roads){
      const s=block('Longchuan North Road '+(index+1),origin,lots,material),m=palette(s,origin);
      const west=index===0&&luochengWestActive(roads);
      for(const pair of pairs)section(m,pair,west&&pair.start.z<luochengLanding);
      const turns=west?luochengTurns:reach.turns;
      if(turns)corners(m,turns);
      if(reach.parkPad){
        const [a,b]=reach.parkPad,{at}=m;
        m.paving.quad(at(a.curb,a.y),at(a.edge,a.y),at(b.edge,b.y),at(b.curb,b.y));
        for(const side of ['curb','edge'] as const){
          quad(m.stone,side==='curb'?-1:1,at(a[side],a.y),at(a[side],-1.02),at(b[side],-1.02),at(b[side],b.y));
        }
      }
      longchuanRails(m,reach.rails);
      if(reach.stops.length)shelters(s,m,font,reach.stops);
      markings(m,reach,west);
      const start=index===0?-Infinity:pairs[0].start.z;
      const end=longchuanStreets[index+1]?.pairs[0].start.z??Infinity;
      for(const [a,b,c]of longchuanFans(roads)){
        if(a[1]>=start&&a[1]<end)m.asphalt.triangle(m.at(a,road-.006),m.at(b,road-.006),m.at(c,road-.006));
      }
      for(const batch of m.batches)batch.flush();
      const planting=new Plot(material,font,0,0,key+' trees');
      plant(m,planting,reach.trees);
      const parts=planting.finish().children;
      if(parts.length)s.g.group.add(...parts);
      return s.group();
    },
  };
}
export const huabinLongchuanSites:ShanghaiSite[]=[
  longchuanSpan,...longchuanStreets.map(site),...longchuanRows,longchuanGrey,longchuanHousing,
  ...longchuanCampus,longchuanAnnex,longchuanCornerSite,passageSite(palette),longchuanGreyCourt,longchuanField,
  longchuanFitness,longchuanZhenTao,longchuanDepot,...longchuanWestLaneSites,longchuanFoot,...longchuanNorthSites,
  longchuanNorthHall,longchuanUpper,...luochengWestSites({line,palette,streetPavement,plant}),...luochengHomeSites,
  luochengArcade,luochengCorner,
];
