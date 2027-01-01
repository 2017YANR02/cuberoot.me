import { block, localFace, planPoint, type Face, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { schoolCore as insetCore, schoolWindow as opening } from './space-shanghai-huabin-school-window';
import type { Span } from './space-shanghai-huabin-yuannan-lane-plan';
import {
  firstBase, firstCourt, firstNorth, firstPitch, flats, gardenCourt, gardenRows, lower, porches,
  projectionDepth, projections, secondWest, secondWestRows, southCourt, southernRows, upper, westCourt, westRows,
  type FirstGround, type FirstRow,
} from './space-shanghai-huabin-yuannan-one-plan';
import { primaryAngle, primaryAt } from './space-shanghai-huabin-yuannan-primary-plan';
import { yuannanPalette } from './space-shanghai-huabin-yuannan-towers';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { offsetPoint } from './space-shanghai-plan-path';
import { sheet } from './space-shanghai-residential';
import { leaf } from './space-xuhui-botany';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export function firstDistrict(site:ReturnType<typeof block>,plot:FirstGround,trees:ReturnType<typeof neighboringTrees>) {
  const {anchor}=plot;
  const [x,z]=primaryAt([0,0]);
  const f=localFace(x-anchor[0],z-anchor[1],primaryAngle);
  const local=([u,v]:Point)=>planPoint(f,u,v);
  const face=({mid,angle}:Span)=>shift(f,...mid,angle);
  const city=civicFinishes(site.finish);
  const m=yuannanPalette(site);
  for(const {plan,top,finish} of plot.patches) {
    const surface=finish==='turquoise-court'
      ?site.finish('Turquoise play surfacing',0x529e90,.034,.779,.013)
      :city(finish);
    site.g.extrude({points:plan.map(local)},-.435,top+.435,surface);
  }
  function finish(){
    for(const batch of Object.values(m))batch.flush();
    const group=site.group(),parts=trees.finish();
    if(parts.length)group.add(...parts);
    return group;
  }
  return {site,f,m,face,local,trees,finish};
}
export type FirstDistrict=ReturnType<typeof firstDistrict>;

function foldedRoof({site,m,f,local}:FirstDistrict,{points,south,east,west,inner,eave,rise}:FirstRow) {
  const chain=[points[points.length-1],...points,points[0]];
  const edge=points.map((_,i)=>offsetPoint(chain,i+1,-.419));
  const y=eave+.112,peak=eave+rise;
  site.g.extrude({points:edge.map(local)},eave-.187,.299,m.cream.material);
  const p=edge.map(([u,v])=>f(u,y,v));
  const ridge=shift(f,...south.mid,south.angle);
  const l=ridge(5.593-south.width/2,peak,-west.width*.52);
  const r=ridge(south.width/2-4.958,peak,inner?-east.width*.5:-west.width*.51);
  const tri=(a:Vec3,b:Vec3,c:Vec3)=>m.tiles.triangle(a,c,b,a[0],a[2],c[0],c[2],b[0],b[2]);
  const side=(a:Vec3,b:Vec3,c:Vec3,d:Vec3)=>{tri(a,b,c);tri(a,c,d);};
  if(inner){
    const valley=ridge(inner.width+1.08-south.width/2,peak,-west.width*.533);
    side(p[0],p[1],valley,l);
    tri(p[1],p[2],valley);
    side(p[2],p[3],r,valley);
    tri(p[3],p[4],r);
    tri(p[4],p[5],valley);
    tri(p[5],l,valley);
    tri(valley,r,p[4]);
    tri(p[5],p[0],l);
    m.plum.chain([l,valley,r],.148);
    m.plum.chain([p[1],valley,p[2]],.095);
  }else{
    side(p[0],p[1],r,l);
    tri(p[1],p[2],r);
    tri(p[2],p[3],r);
    side(p[3],p[4],l,r);
    tri(p[4],p[0],l);
    m.plum.strut(l,r,.148);
    m.plum.strut(p[2],r,.142);
  }
  m.plum.chain([p[p.length-1],l,p[0]],.139);
  m.plum.chain([p[p.length-2],r,p[inner?3:1]],.139);
  m.steel.chain(p,.114,4,true);
}
function roof(scene:FirstDistrict,row:FirstRow) {
  if(row.turn)return foldedRoof(scene,row);
  const {m,f}=scene,{north,south,east,west,eave,rise,count}=row;
  const axis=shift(f,(north.mid[0]+south.mid[0])/2,(north.mid[1]+south.mid[1])/2,south.angle);
  const half=(north.width+south.width)/4+.44,d=(east.width+west.width)/4+.366;
  const y=eave+.116,peak=eave+rise,ridge=half-d*.61;
  box(axis,m.cream,0,eave-.074,0,half*2,.38,d*2);
  for(const sign of [-1,1]){
    const u=sign*half,v=sign*d,r=sign*ridge;
    m.tiles.quad(axis(-u,y,v),axis(u,y,v),axis(r,peak),axis(-r,peak),0,0,2*half,d);
    m.tiles.triangle(axis(u,y,v),axis(u,y,-v),axis(r,peak),0,0,2*d,0,d,d);
    for(const s of [-1,1])m.plum.strut(axis(u,y,s*v),axis(r,peak),.138);
    box(axis,m.steel,0,eave-.07,v,half*2,.107,.163);
  }
  m.plum.strut(axis(-ridge,peak),axis(ridge,peak),.154);
  const vents=Math.ceil(count/2);
  for(let i=0;i<vents;i++) {
    const u=half*2*((i+.5)/vents-.5);
    const cap=shift(axis,u,-d*.541,Math.PI);
    box(cap,m.beige,0,y+1.203,0,1.26,1.29,1.562);
    sheet(m.steel,cap,y+1.282,y+1.639,-.357,.357,.81);
    box(cap,m.cream,0,y+1.893,0,1.419,.119,1.728);
  }
}
type Paint=FirstDistrict['m'];
export function condenser(m:Paint,f:Face,x:number,y:number) {
  box(f,m.cream,x,y,.239,.857,.553,.444);
  sheet(m.steel,f,y-.19,y+.19,x-.304,x+.304,.491);
  for(const t of [-.099,0,.099])
    sheet(m.aluminium,f,y+t-.012,y+t+.012,x-.298,x+.301,.524);
}
export function guard(m:Paint,f:Face,l:number,r:number,lo:number,hi:number) {
  const n=Math.round((r-l)/.207);
  for(let i=0;i<=n;i++) {
    const x=l+(r-l)*i/n;
    sheet(m.iron,f,lo,hi,x-.017,x+.017,.178);
  }
  for(const y of [lo+.025,lo+.506,hi-.046])
    sheet(m.steel,f,y-.036,y+.036,l-.022,r+.022,.201);
  m.steel.quad(f(l,hi,.224),f(r,hi,.224),f(r,hi),f(l,hi));
}

export function rainHood(m:Paint,f:Face,l:number,r:number,y:number,seed:number){
  const front=.821,back=.041;
  const canopy=seed%2?m.steel:m.beige;
  canopy.quad(f(l,y,front),f(r,y,front),f(r,y+.164,back),f(l,y+.164,back));
  canopy.quad(f(l,y+.163,back),f(r,y+.163,back),f(r,y,front),f(l,y,front));
  sheet(m.aluminium,f,y-.079,y+.015,l,r,front);
  for(const x of [l+.106,r-.106])
    m.steel.strut(f(x,y+.373,back),f(x,y,front),.031);
}

type Bay={x:number;width:number;style:'room'|'stair'|'narrow'|'bay'|'wide'|'gable'};
function bayLine(row:FirstRow,side:Span):Bay[] {
  // The west ends above Longchuan Road's single-storey shops have
  // a plain gable, with the balcony cut-outs on the long elevations.
  if(row.shopEnd&&side===row.west)return [];
  if(side===row.east||side===row.west||side===row.turn)
    return [{x:side===row.east?-1.284:1.284,width:1.1,style:'gable'}];
  const bays:Bay[]=[];
  if(side===row.south)for(const b of projections(row))
    bays.push({x:b.x,width:b.width,style:'bay'});
  for(const {x,width} of flats(row,side)){
    if(side===row.south) {
      for(const s of [-1,1])bays.push({x:x+s*width*.155,width:width*.172,style:'room'});
    } else {
      for(const s of [-1,1]){
        bays.push({x:x+s*width*.368,width:width*.201,style:'wide'});
        bays.push({x:x+s*width*.166,width:width*.088,style:'narrow'});
      }
    }
    if((side===row.south)===row.retail)bays.push({x,width:1.276,style:'stair'});
  }
  return bays.sort((a,b)=>a.x-b.x);
}

function projected(f:Face,{x,width}:Bay,eave:number,tone:Members,wrap:boolean) {
  const l=x-width/2,r=x+width/2,h=projectionDepth;
  const sides=[shift(f,l,h*.5,Math.PI/2),shift(f,r,h*.5,-Math.PI/2)];
  for(const side of sides){
    if(!wrap)sheet(tone,side,-.365,eave,-h*.5,h*.5,0);
    else {
      // Keep a continuous inner lining when the distant mesh drops
      // narrow side panes. Stop short of the recessed front glazing.
      sheet(tone,side,-.365,eave,-.249,.249,-.224);
      sheet(tone,side,-.365,eave,-h*.5,-.283,0);
      sheet(tone,side,-.365,eave,.283,h*.5,0);
    }
  }
  tone.quad(f(l,eave,h),f(r,eave,h),f(r,eave),f(l,eave));
  return {pane:shift(f,0,h),returns:wrap?sides:[]};
}

// The lower sashes sit behind a projecting sill. The iron guards and
// shallow hoods break up the glazed bays in the two village lanes.
function groundWindow(m:Paint,pane:Face,b:Bay,lo:number,hi:number,seed:number) {
  const {x,width:w,style}=b;
  const l=x-w*.5,r=x+w*.5;
  const bay=style==='bay',end=style==='gable';
  const deep=bay?.311:.246;
  const rim=bay?m.stone:m.cream;
  rim.quad(pane(l-.081,lo,deep),pane(r+.081,lo,deep),pane(r+.081,lo),pane(l-.081,lo));
  sheet(rim,pane,lo-.086,lo,l-.081,r+.081,deep);
  for(const side of [-1,1]){
    const u=x+side*(w*.5+.081);
    const a=side<0?0:deep,b=deep-a;
    rim.quad(pane(u,lo-.086,a),pane(u,lo-.086,b),pane(u,lo,b),pane(u,lo,a));
  }
  if(end||bay&&seed%3!==2||style==='wide'&&seed%3===2||style==='room'&&seed%4===0){
    guard(m,pane,l-.008,r+.008,lo,hi);
  }else {
    const panes=bay?4:style==='wide'?3:style==='narrow'?1:2;
    for(let j=1;j<panes;j++){
      const u=l+.093+(w-.186)*j/panes;
      sheet(m.aluminium,pane,lo+.073,hi-.044,u-.026,u+.026,-.057);
    }
    sheet(m.aluminium,pane,hi-.484,hi-.433,l+.051,r-.051,-.032);
  }
}

function elevation(scene:FirstDistrict,row:FirstRow,edge:Span,index:number) {
  const {m,face}=scene;
  const f=face(edge),width=edge.width,top=row.eave;
  const street=edge===row.north&&row.retail;
  const blind=row.shopEnd&&edge===row.west;
  const wall=blind?m.cream:index===0||index===2?m.peach:m.beige;
  const base=street?row.foot:-.41;
  if(street)sheet(m.stone,f,-.41,base,-width/2,width/2,0);
  let left=-width/2;
  const bays=bayLine(row,edge);
  for(const [i,b] of bays.entries()){
    const {x,width:w,style}=b;
    const l=x-w/2,r=x+w/2;
    if(l<left||r>width/2)throw new Error('Overlapping Yuannan front windows, way '+row.id);
    const stair=style==='stair',bay=style==='bay',gable=style==='gable';
    const outer=bay?(index%2===1?m.lime:m.rose):wall;
    const {pane,returns}=bay?projected(f,b,top,outer,!!row.inner||row.shopEnd&&i<3):{pane:f,returns:[]};
    sheet(wall,f,base,top,left,l,0);
    let floor=base;
    const behindShop=row.shopEnd&&(edge===row.south&&x+width*.5<4.3||edge===row.north&&width*.5-x<4.3);
    for(let storey=street||behindShop?1:0;storey<6;storey++){
      const door=stair&&storey===0;
      const wide=style==='wide',narrow=style==='narrow';
      const y=storey===0?firstBase:row.foot+(storey-1)*firstPitch;
      const lo=door?.078:y+(stair?-.623:bay?.703:wide?1.196:.851);
      const hi=door?2.519:y+(stair?.763:bay?2.669:2.445);
      const seed=(row.id%107)+storey*13+i*27;
      sheet(outer,pane,floor,lo,l,r,0);
      const glass=stair?m.landing:seed%7<2?m.pale:m.windows;
      opening(pane,m.cream,glass,l,r,lo,hi,bay?4:wide?3:stair||narrow?1:2,1,i*4);
      if(!storey&&!door)groundWindow(m,pane,b,lo,hi,seed);
      if(bay){
        // The short returns of the enclosed balconies in the second village
        // use the same glass and sill heights as the front.
        for(const side of returns){
          sheet(outer,side,floor,lo+.102,-.283,.283,0);
          sheet(glass,side,lo+.102,hi-.102,-.283,.283,0,i,0,i+1,1);
          sheet(outer,side,hi-.102,hi,-.283,.283,0);
          if(!storey)sheet(m.aluminium,side,hi-.473,hi-.432,-.31,.31,.034);
        }
        if(storey)sheet(m.cream,pane,lo-.117,lo-.013,l,r,.034);
        const cap=storey===5||seed%5===1;
        if(cap){
          m.cream.quad(pane(l,hi+.137,.213),pane(r,hi+.137,.213),pane(r,hi+.137),pane(l,hi+.137));
          sheet(m.cream,pane,hi+.044,hi+.137,l,r,.213);
        }
        if(storey===1&&seed%3===0)guard(m,pane,l+.045,r-.045,lo,hi);
        if(storey<5&&(seed%7===3||!storey&&seed%3===1))
          rainHood(m,pane,l-.135,r+.135,hi+.12,seed);
      }else if(!door){
        if(storey)sheet(m.cream,pane,lo-.087,lo,l-.063,r+.063,.086);
        if((wide||narrow)&&(storey===1||storey===2&&seed%3===1))
          guard(m,pane,l-.018,r+.018,lo,hi);
        if((!stair&&!gable&&seed%5===1)||(gable&&seed%3===1))
          condenser(m,pane,x,y+.413);
        if(style==='room'&&storey<5&&seed%4===2||gable&&!storey)
          rainHood(m,pane,l-.097,r+.097,hi+.117,seed);
      }
      floor=hi;
    }
    for(const side of returns)sheet(outer,side,floor,top,-.283,.283,0);
    sheet(outer,pane,floor,top,l,r,0);
    left=r;
  }
  sheet(wall,f,base,top,left,width/2,0);
  if(edge===row.north||edge===row.south||edge===row.inner){
    if(!street){
      let start=-width/2;
      for(const b of bays){
        if(b.style!=='stair'&&b.style!=='bay')continue;
        const end=b.x-b.width*.5;
        sheet(m.stone,f,-.026,.465,start,end,.024);
        start=b.x+b.width*.5;
      }
      sheet(m.stone,f,-.026,.465,start,width/2,.024);
    }
    for(const {x,width:w,i} of flats(row,edge)){
      if(i===0)continue;
      const u=x-w*.5;
      m.cream.strut(f(u,street?row.foot:.119,.138),f(u,top,.138),.081,6);
    }
  }else{
    for(let n=0;n<5;n++){
      const y=row.foot+n*firstPitch;
      if(blind)sheet(m.stone,f,y-.019,y+.023,-width/2,width/2,.034);
      else sheet(m.cream,f,y-.128,y+.084,-width/2,width/2,.059);
    }
    for(const x of [-width/2+.326,width/2-.357]) {
      m.cream.strut(f(x,.287,.129),f(x,top,.129),.112,6);
      for(let n=0;n<6;n++)box(f,m.steel,x,firstBase+.719+n*firstPitch,.12,.147,.062,.155);
    }
    sheet(m.stone,f,-.042,.783,-width/2,width/2,.035);
  }
}

function entrances({m,face}:FirstDistrict,row:FirstRow) {
  for(const {edge,x} of porches(row)){
    const f=shift(face(edge),x,0);
    box(f,m.stone,0,2.736,.814,2.238,.206,1.692);
    box(f,m.cream,0,2.805,.843,2.316,.101,1.775);
    for(const s of [-1,1]){
      box(f,m.stone,s*.821,1.321,.073,.246,2.617,.187);
      m.steel.strut(f(s*.789,2.162,.113),f(s*.789,2.632,1.196),.084);
      box(f,m.aluminium,s*.073,1.28,.007,.033,.513,.076);
    }
    sheet(m.info,f,1.581,1.836,.693,1.115,.206);
    sheet(m.cream,f,1.702,1.737,.753,1.045,.232);
  }
}

function soilLevel(plot:FirstGround){
  return plot.patches.find(p=>p.finish==='park-grass')!.top;
}
function homes(scene:FirstDistrict,plot:FirstGround,rows:FirstRow[]) {
  const {site,m}=scene;
  const soil=soilLevel(plot);
  rows.forEach((row,i)=>{
    const points=insetCore(site.outline(row.id));
    site.g.extrude({points},-.49,row.eave+.41,m.peach.material);
    for(const edge of [row.east,row.west,row.south,row.north])elevation(scene,row,edge,i);
    if(row.turn)elevation(scene,row,row.turn,i);
    if(row.inner)elevation(scene,row,row.inner,i);
    entrances(scene,row);
    roof(scene,row);
    const garden=scene.face(row.south);
    for(const {x,width,i:j} of flats(row,row.south)){
      for(const s of [-1,1]){
        if(row.shopEnd&&j===0&&s<0)continue;
        const span=x+s*width*.294;
        const [x0,,z0]=garden(span,soil,1.704);
        const factor=Math.sin(j*4.53+s*1.252+i*3.2);
        scene.trees.plants.bush(x0,soil,z0,.843+.151*factor,.76+.241*factor,false);
        for(const side of [-1,1]){
          const [a,,b]=garden(span+side*.953,soil,1.833+side*factor*.316);
          scene.trees.plants.tuft(factor>.641&&side===s?leaf.spiraea:leaf.privet,
            a,soil,b,1.203,.539+side*.157*factor,4);
        }
        const w=width*.289;
        box(garden,m.stone,span,soil+.043,2.574,w,.157,.137);
      }
    }
  });
  courtyardPlanting(scene,plot);
}

export function courtyardPlanting(scene:FirstDistrict,plot:FirstGround) {
  const {local,trees}=scene;
  const soil=soilLevel(plot);
  for(const [i,p] of plot.plants.entries()) {
    const [x,z]=local(p);
    const phase=x*.371-z*.693;
    const t=Math.sin(phase),s=Math.cos(phase*1.403);
    const h=5.937+1.167*t+.813*s;
    const fork=plot===secondWest?i%3===1||i===0||i===6:i%6===1;
    if(fork)trees.plants.tree(t>.55?'plane':s>.58&&t>-.4?'lime':'camphor',
      x,soil,z,h+.677+.815*t,2.131+.316*s+.465*t);
    else trees.tree([x,soil,z],h,h*(.351+.073*s),5);
    if(t>.36){
      trees.plants.layeredBed(x,soil,z,.963,.577+s*.111,t>.87);
    }else{
      trees.plants.bush(x+.296*s,soil,z-.28*t,.916+.229*s,.491+.214*s,t<-.784);
      trees.plants.tuft(leaf.privet,x-.525*s,soil,z+.151,.942,.471+.127*t);
    }
  }
}

function apartments(plot:FirstGround,rows:FirstRow[]):ShanghaiSite {
  return {
    key:plot.key,ways:rows.map(r=>r.id),
    build(lots,material,font){
      const site=block(plot.key,plot.anchor,lots,material);
      const canopy=neighboringTrees(material,font,'Yuannan No. 1 courtyards');
      const scene=firstDistrict(site,plot,canopy);
      homes(scene,plot,rows);
      return scene.finish();
    },
  };
}
export { apartments as firstApartments };

export const yuannanOneSites:ShanghaiSite[]=[
  apartments(upper,firstNorth),apartments(lower,firstCourt),apartments(westCourt,westRows),
  apartments(gardenCourt,gardenRows),apartments(southCourt,southernRows),
  apartments(secondWest,secondWestRows),
];
