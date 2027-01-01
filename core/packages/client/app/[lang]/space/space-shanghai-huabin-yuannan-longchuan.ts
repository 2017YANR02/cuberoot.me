import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { palette, shelters } from './space-shanghai-huabin-longchuan-street';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { schoolCore, schoolWindow } from './space-shanghai-huabin-school-window';
import type { Span } from './space-shanghai-huabin-yuannan-lane-plan';
import {
  boundaryWall, frontTrees, longCourt, longRows, railOffset, railParts, shopAxis, shopCourt,
  shopCuts, shopDepth, shopHeight, stop, type LongRow,
} from './space-shanghai-huabin-yuannan-longchuan-plan';
import {
  condenser, courtyardPlanting, firstDistrict, guard, rainHood, type FirstDistrict,
} from './space-shanghai-huabin-yuannan-one';
import { firstPitch, type FirstGround } from './space-shanghai-huabin-yuannan-one-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { offsetPoint } from './space-shanghai-plan-path';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The short western row between Baise Road and the kindergarten.
// Viewed from the bus stop, the one narrow column of windows and two
// steps of corner glazing are visible together. Keep the actual corners.
function roof({site,m,f,face,local}:FirstDistrict,row:LongRow) {
  const {plan,eave,peak,back}=row;
  const chain=[plan[plan.length-1],...plan,plan[0]];
  const edge=plan.map((_,i)=>offsetPoint(chain,i+1,-.369));
  const base=eave+.118;
  site.g.extrude({points:edge.map(local)},eave-.154,.272,m.cream.material);
  const p=edge.map(([u,v])=>f(u,base,v)),line=face(back);
  const east=line(-3.774,peak,-5.807),west=line(3.571,peak,-5.807);
  function tri(a:Vec3,b:Vec3,c:Vec3) {
    m.tiles.triangle(a,c,b,a[0],a[2],c[0],c[2],b[0],b[2]);
  }
  const hips=[east,west,west,west,west,east,east,east];
  for(let i=0;i<p.length;i++){
    const j=(i+1)%p.length;
    tri(p[i],p[j],hips[i]);
    if(hips[j]!==hips[i])tri(p[j],hips[j],hips[i]);
    m.plum.strut(p[i],hips[i],.103);
  }
  m.steel.chain(p,.086,4,true);
  m.plum.strut(west,east,.153);
  // West-facing vent under a short gable, set into the hip.
  if(row.party==='west')return;
  const v=shift(face(row.west),-.781,-1.238);
  box(v,m.cream,0,base+.615,-.807,1.446,1.358,1.834);
  sheet(m.steel,v,base+.841,base+1.232,-.515,.515,.124);
  for(const u of [-.529,0,.529])sheet(m.cream,v,base+.816,base+1.246,u-.039,u+.039,.181);
  const top=base+1.258;
  m.cream.triangle(v(-.73,top,.123),v(.73,top,.123),v(0,top+.384,.123));
  for(const side of [-1,1]){
    const u=side*.897;
    m.plum.quad(v(u,top,.267),v(u,top,-1.825),v(0,top+.412,-1.825),v(0,top+.412,.267));
    m.cream.strut(v(u,top,.284),v(0,top+.412,.284),.071);
  }
}

type Opening=[x:number,width:number,style:'stair'|'bay'|'end'|'room'|'slot'];
function windows(row:LongRow,edge:Span):Opening[] {
  if(row.party==='east'&&edge===row.east||row.party==='west'&&edge===row.west)return [];
  if(edge===row.west)return [[-1.167,1.056,'end']];
  if(edge===row.east)return [[-2.53,1.413,'room'],[1.628,1.067,'slot']];
  if(edge===row.back)return [
    [-7.116,1.921,'room'],[-4.475,1.291,'slot'],[-2.598,1.219,'slot'],[0,1.517,'stair'],
    [2.697,1.248,'slot'],[4.771,1.306,'slot'],[7.016,1.921,'room'],
  ];
  if(edge===row.front){
    const bays:Opening[]=[
      [-4.249,3.179,'bay'],[-1.439,1.853,'room'],[1.417,1.963,'room'],[4.261,3.131,'bay'],
    ];
    const scale=Math.min(1,edge.width/12.038);
    return scale===1?bays:bays.map<Opening>(([x,w,t])=>[x*scale,w*scale,t]);
  }
  return [[0,edge.width-.371,'bay']];
}

function wall(scene:FirstDistrict,row:LongRow,edge:Span,plaster:Members) {
  const {face,m}=scene;
  const f=face(edge),w=edge.width*.5;
  const start=row.stores?1:0;
  const base=row.stores?row.foot-.113:-.341;
  const back=edge===row.back;
  let offset=-w;
  for(const [j,[x,width,style]] of windows(row,edge).entries()){
    const l=x-width*.5,r=x+width*.5;
    if(l<=offset||r>=w)throw new Error('Window out of bounds on '+row.id);
    sheet(plaster,f,base,row.eave,offset,l,0);
    const stair=style==='stair',bay=style==='bay',slot=style==='slot';
    let bottom=base;
    for(let n=start;n<6;n++){
      const y=row.foot+(n-start)*firstPitch;
      const seed=row.i*13+j*17+n*7;
      const door=stair&&!n;
      const lo=door?.109:y+(bay?.692:stair&&n!==start?-.353:slot?1.192:.862);
      const hi=door?2.431:y+(bay?2.673:stair&&n!==start?1.043:2.45);
      sheet(plaster,f,bottom,lo,l,r,0);
      const glass=stair?m.landing:seed%5<2?m.pale:m.windows;
      schoolWindow(f,m.cream,glass,l,r,lo,hi,bay?3:slot?1:2,1,seed%4);
      if(!door)sheet(m.cream,f,lo-.081,lo,l-.069,r+.069,.065);
      if(n===1&&(style==='end'||bay&&edge!==row.front)||n===0&&!stair&&seed%3===1)
        guard(m,f,l-.012,r+.012,lo,hi);
      if(bay&&n===5||style==='end'&&(n===3&&row.i===0||row.party==='east'&&(n===2||n===4)))
        rainHood(m,f,l-.057,r+.057,hi+.124,seed);
      if((bay&&seed%4===1||style==='room'&&seed%4===2
        ||style==='end'&&(row.i===1||row.party==='east')&&(n===2||n===4))&&n>start)
        condenser(m,f,x-.043,y+.299);
      if(bay&&edge===row.front&&n>1&&seed%3!==0) {
        for(const end of [l+.263,r-.263]){
          m.steel.strut(f(end,hi,.057),f(end,hi,1.266),.037);
          m.steel.strut(f(end,hi-.374,.083),f(end,hi,.792),.038);
        }
        for(const d of [.472,.848,1.249])m.aluminium.strut(f(l,hi,d),f(r,hi,d),.027);
      }
      bottom=hi;
    }
    sheet(plaster,f,bottom,row.eave,l,r,0);
    offset=r;
  }
  sheet(plaster,f,base,row.eave,offset,w,0);
  if(edge===row.west||edge===row.east) {
    for(let n=0;n<6-start;n++){
      const y=row.foot+firstPitch*n;
      sheet(m.stone,f,y-.019,y+.029,-w,w,.067);
    }
    const x=edge===row.west?w-.302:-w+.327;
    m.cream.strut(f(x,base,.106),f(x,row.eave,.106),.109,6);
    for(let n=0;n<6-start;n++)
      box(f,m.aluminium,x,row.foot+n*firstPitch+.614,.104,.136,.067,.163);
  }
  if(back||edge===row.front)for(const u of [-w+.397,w-.414]){
    const x=back?u:u*.52;
    m.cream.strut(f(x,base,.114),f(x,row.eave,.114),.098,5);
  }
  if(!row.stores)sheet(m.stone,f,-.046,.378,-w,w,.046);
}

function serviceFloor({m,face}:FirstDistrict,row:LongRow,plaster:Members) {
  // Leave the entrance and service windows on the yard side of the
  // commercial plinth. West-facing edges meet the continuous shop roof.
  for(const edge of row.edges){
    const f=face(edge),w=edge.width*.5;
    const back=edge===row.back;
    const openings=back?[-4.643,-2.723,0,2.786,4.964]:edge===row.east?[-2.984,-.917,2.243]
      :edge===row.front?[-2.853,.903,3.086]:[];
    const top=shopHeight-.113;
    let left=-w;
    for(const [i,u] of openings.entries()){
      const door=back&&u===0;
      const half=door?.75:.712,l=u-half,r=u+half;
      const b=door?.108:1.429,t=door?2.458:2.779;
      sheet(plaster,f,-.417,top,left,l,0);
      sheet(plaster,f,-.417,b,l,r,0);
      sheet(plaster,f,t,top,l,r,0);
      schoolWindow(f,m.cream,door?m.landing:m.windows,l,r,b,t,2,1,i);
      if(!door){
        sheet(m.stone,f,b-.116,b,l-.065,r+.065,.087);
        if(i%2===0)guard(m,f,l-.029,r+.029,b,t);
      }
      left=r;
    }
    sheet(plaster,f,-.417,top,left,w,0);
    if(back)for(const side of [-1,1])sheet(m.stone,f,-.039,.534,Math.min(side*w,side*.879),Math.max(side*w,side*.879),.021);
    else sheet(m.stone,f,-.039,.534,-w,w,.021);
    if(edge===row.east||back||edge===row.front){
      const u=back?w-.581:w-.296;
      m.cream.strut(f(u,.156,.124),f(u,3.795,.124),.109,5);
      sheet(m.cream,f,3.354,3.477,-w,w,.071);
      if(edge===row.east)condenser(m,f,-.68,1.011);
    }
  }
}

function entrance({m,face}:FirstDistrict,row:LongRow) {
  const f=face(row.back);
  box(f,m.stone,0,2.704,.813,2.589,.244,1.608);
  box(f,m.cream,0,2.846,.816,2.663,.084,1.673);
  for(const s of [-1,1]) {
    box(f,m.stone,s*.864,1.358,.082,.238,2.527,.219);
    m.steel.strut(f(s*.851,2.046,.196),f(s*.851,2.593,1.338),.076);
    box(f,m.aluminium,s*.081,1.323,.199,.031,.536,.082);
  }
}

function sidewalk({site,m,face,trees}:FirstDistrict,font:Font) {
  const trim=palette(site,longCourt.anchor);
  shelters(site,trim,font,[stop]);
  for(const batch of trim.batches)batch.flush();
  const yellow=new Members(site.g,site.finish('Ochre street wall',0xe2be83,.039,.86,.012));
  for(const [j,{edge,inset}] of boundaryWall.entries()){
    const f=face(edge),w=edge.width;
    box(f,yellow,0,.969,inset,w+.033,2.424,.211);
    box(f,m.stone,0,.173,inset,w,.413,.263);
    box(f,m.cream,0,2.21,inset,w+.062,.116,.31);
    const n=Math.max(1,Math.round(w/4.716));
    for(let i=0;i<n;i++){
      const u=(i/n-.5)*w;
      box(f,m.rose,u,1.075,inset,.368,2.351,.339);
      box(f,m.stone,u,2.29,inset,.39,.091,.398);
      if(w<4||i%3===2)continue;
      const [x,,z]=f(u+w/n*.588,.02,inset-1.829);
      trees.plants.bush(x,.147,z,1.139,.815+.149*Math.sin(i+j),false);
    }
  }
  yellow.flush();
}

function shopSidewalk({f,m,face,trees,site}:FirstDistrict) {
  const edge=face(shopAxis),out=railOffset;
  for(const {a,b} of railParts) {
    const n=Math.round((b-a)/2.496),step=(b-a)/n;
    for(let k=0;k<=n;k++) {
      const x=a+step*k-shopAxis.width/2;
      box(edge,m.steel,x,.611,out,.076,1.033,.091);
      box(edge,m.aluminium,x,1.134,out,.105,.057,.112);
      if(k===n)break;
      for(const y of [.328,.546,.764,.982]){
        const p=edge(x+step*.5,y-.11,out);
        m.aluminium.strut(edge(x,y,out),p,.033);
        m.aluminium.strut(p,edge(x+step,y,out),.033);
      }
    }
  }
  const bed=new Members(site.g,site.finish('Tree pit',0x6a5943,.027,.844,.023));
  for(const [i,[u,v]] of frontTrees.entries()) {
    const p=shift(f,u,v,shopAxis.angle);
    box(p,bed,0,.087,0,1.309,.138,1.062);
    for(const s of [-1,1]){
      box(p,m.stone,0,.159,s*.571,1.453,.067,.071);
      box(p,m.stone,s*.69,.159,0,.071,.067,1.081);
    }
    trees.tree(p(0,.117,0),7.789+.437*i,3.018+.287*i,7);
  }
  bed.flush();
}

function stores({site,face,m}:FirstDistrict,font:Font) {
  const {g,finish}=site;
  const width=shopAxis.width;
  const f=face(shopAxis);
  const glass=new Members(g,curtain(finish('Street glazing',0x617078,.311,.211,.003),'entrance'));
  const board=new Members(g,finish('Cafe enamel',0x17859e,.087,.58,.036));
  box(f,m.stone,0,1.797,-shopDepth/2-.398,width,3.721,shopDepth-.796);
  box(f,m.granite,0,.073,-.529,width,.154,1.054);
  box(f,m.cream,0,shopHeight-.107,-shopDepth*.5,width,.214,shopDepth);
  box(f,m.iron,0,2.589,-.249,width,.133,1.173);
  box(f,m.stone,0,shopHeight+.143,-shopDepth+.13,width,.287,.201);
  const rear=shift(f,0,-shopDepth,Math.PI);
  for(const [x,w] of [[-23.531,3.218],[-4.732,3.652],[.347,3.378],[5.339,2.124]]){
    const p=shift(rear,x,0);
    box(p,m.granite,0,1.453,.021,w+.24,2.659,.207);
    sheet(m.grey,p,.189,2.643,-w/2,w/2,.154);
    for(let i=0;i<16;i++){
      const y=.281+.145*i;
      sheet(m.steel,p,y,y+.021,-w/2,w/2,.179);
    }
    box(p,m.cream,0,2.871,.241,w+.384,.132,.68);
  }
  // Three legible boards on the 2020 panorama. Closed shutters and
  // signs without a clear reading keep the pale band of the building.
  function letter(edge:Face,title:string,span:number,depth:number,paint:Members) {
    printSign(g,edge,font,title,[0,3.216,depth],span,.496,paint.material);
  }
  for(let i=0;i+1<shopCuts.length;i++) {
    const unit=shopCuts[i+1]-shopCuts[i],half=unit*.5;
    const offset=shopCuts[i]+half-width*.5;
    const t=shift(f,offset,0);
    const outer=i<2||i===6?.394:.291;
    const left=-half+.136,right=-left;
    box(t,m.cream,0,3.233,outer-.631,unit-.008,1.262,1.262);
    box(t,m.plum,0,3.902,outer-.491,unit-.007,.134,1.155);
    box(t,m.beige,-half+.101,1.363,-.385,.21,2.487,.773);
    box(t,m.beige,half-.101,1.363,-.385,.21,2.487,.773);
    if(i===2||i===3||i===5) {
      sheet(m.grey,t,.147,2.579,left,right,-.126);
      for(let n=0;n<19;n++) {
        const h=.224+.126*n;
        sheet(m.stone,t,h,h+.024,left,right,-.101);
      }
    } else {
      const step=(right-left)/4;
      for(let j=0;j<4;j++) {
        const a=left+j*step,b=a+step,door=j===1||j===2;
        sheet(glass,t,door?.151:.386,2.524,a,b,-.227,j,0,j+1,1);
        box(t,m.iron,a,1.364,-.172,.071,2.444,.187);
        if(door) {
          box(t,m.aluminium,j===1?b-.164:a+.164,1.196,-.112,.039,.547,.107);
          sheet(m.info,t,1.479,1.551,a+.053,b-.053,-.121);
        }else box(t,m.granite,(a+b)/2,.248,-.373,step,.289,.602);
      }
      box(t,m.iron,0,2.182,-.129,right-left,.055,.151);
      if(i===0) {
        for(let j=0;j<27;j++){
          const pos=(j+.5)/27;
          const x=left+(right-left)*pos;
          sheet(m.aluminium,t,.173,2.525,x-.026,x+.026,-.074);
        }
        for(const h of [.372,1.288,2.361])sheet(m.steel,t,h,h+.062,left,right,-.033);
      }
    }
    if(i===0)letter(t,signs.yuannanSeafood,3.527,outer+.047,m.signRed);
    if(i===6||i===8){
      const plaque=Math.min(unit-.463,3.816);
      box(t,i===6?board:m.lime,0,3.219,outer+.071,plaque,.968,.095);
      letter(t,i===6?signs.yuannanCafe:signs.yuannanProperty,plaque-.979,outer+.18,i===6?m.cream:m.signRed);
    }
  }
  glass.flush();
  board.flush();
}

export function longHomes(scene:FirstDistrict,rows:LongRow[]) {
  const {site}=scene;
  const plaster=new Members(site.g,site.finish('Dusty pink plaster',0xe4c5bd,.046,.803,.021));
  for(const row of rows) {
    const points=row.plan.map(scene.local);
    if(row.stores)serviceFloor(scene,row,plaster);
    site.g.extrude({points:schoolCore(points)},-.423,row.eave+.331,plaster.material);
    for(const edge of row.edges)wall(scene,row,edge,plaster);
    entrance(scene,row);
    roof(scene,row);
  }
  plaster.flush();
}

function apartments(plot:FirstGround):ShanghaiSite {
  return {
    key:plot.key,ways:[],requires:[1365674786,1365674795],
    build(lots,material,font) {
      const site=block(plot.key,plot.anchor,lots,material);
      const trees=neighboringTrees(material,font,'Yuannan No. 1 on Longchuan Road');
      const scene=firstDistrict(site,plot,trees);
      longHomes(scene,longRows.filter(row=>row.key===plot.key));
      if(plot===shopCourt){
        stores(scene,font);
        shopSidewalk(scene);
      }else sidewalk(scene,font);
      courtyardPlanting(scene,plot);
      return scene.finish();
    },
  };
}
export const firstLongchuanSites=[apartments(longCourt),apartments(shopCourt)];
