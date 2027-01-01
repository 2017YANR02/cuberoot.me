import { block, localFace, type Face, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import {
  canopyHi, canopyLo, porchBase, residentialFronts, type FrontSection,
} from './space-shanghai-huabin-yuannan-front-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf } from './space-xuhui-botany';

type Local=(point:Point)=>Point;
function finishes({g,finish}:ReturnType<typeof block>) {
  const coat = (name:string,color:number,metal=.062,rough=.74) =>
    new Members(g,finish(name,color,metal,rough,.04));
  const pane = (name:string,color:number) =>
    new Members(g,curtain(finish(name,color,.29,.268,.001),'apartment'));
  return {
    peach:coat('Peach stucco',0xe0b5a9), pale:coat('Balcony soffits',0xe9d2c2),
    pink:coat('Salmon trim',0xcc8e85), base:coat('Lower render',0xbc988d),
    russet:coat('Inset balcony render',0xba6e5e),
    concrete:coat('Cast sills',0xbbb0a0), stone:coat('Entrance trim',0x8a7a71),
    iron:coat('Window guards',0x5f625f,.35,.58), grey:coat('Steel cages',0x80857f,.31,.49),
    pipe:coat('Drainpipes',0xe5d4bc), white:coat('Aluminium',0xe2e2d8,.22,.48),
    dark:coat('Shadow',0x414943,.16,.51), green:coat('Green awnings',0x547a67,.131,.57),
    blue:coat('Blue sheeting',0x608b93,.23,.539), greenBed:coat('Low hedge',0x426036),
    amber:coat('Ochre kerb',0xcea75d),
    glass:pane('Tall windows',0x596f76), clear:pane('Balcony glazing',0x75868a),
    landing:pane('Staircase glazing',0x435861),
  };
}
type Paint = ReturnType<typeof finishes>;
type Unit = FrontSection['units'][number];

function condenser(m:Paint,f:Face,x:number,y:number,seed:number) {
  const u=seed%2?.89:.793;
  box(f,m.white,x,y,.241,u,.552,.408);
  const z=.478, centre=x-u*.151;
  const rim=(j:number)=>f(centre+.211*Math.cos(j*Math.PI/4),y+.211*Math.sin(j*Math.PI/4),z);
  for(let k=0;k<8;k++)m.grey.triangle(rim(k),rim(k+1),f(centre,y,z));
  for(let k=-2;k<=2;k++)
    sheet(m.white,f,y+k*.076-.011,y+k*.076+.011,centre-.181,centre+.181,z+.013);
  for(let k=0;k<3;k++)
    sheet(m.dark,f,y-.128+k*.109,y-.086+k*.109,x+u*.167,x+u*.409,z+.009);
}

function grille(m:Paint,f:Face,x:number,lo:number,hi:number,r:number,seed:number) {
  const d=seed%2?.369:.318;
  const frame=seed%3===0?m.grey:m.iron;
  const rods=Math.max(5,Math.round(r*7.7));
  for(let k=0;k<=rods;k++) {
    const t=x+(2*k/rods-1)*r;
    sheet(frame,f,lo,hi,t-.017,t+.017,d);
  }
  for(const y of [lo,hi-.031,(lo+hi)*.5]) {
    sheet(frame,f,y,y+.042,x-r-.033,x+r+.033,d+.014);
    for(const s of [-1,1]) {
      const side=shift(f,x+s*r,d*.5,-s*Math.PI/2);
      sheet(frame,side,y,y+.042,-d*.5,d*.5,.021);
    }
  }
}

// The pale aluminium sash sits behind a separate cage on the lower storeys.
// Wide stair landings have a short, dark window instead of a full-height sash.
function sash(m:Paint,f:Face,x:number,lo:number,r:number,h:number,seed:number,guarded=false) {
  const sill=lo-.092, top=lo+h, colour=seed%3===1?m.white:m.iron;
  sheet(m.stone,f,sill,top+.074,x-r-.069,x+r+.069,.041);
  const glass=seed%4===1?m.clear:m.glass;
  sheet(glass,f,lo,top,x-r,x+r,.087,seed,2,seed+(r>.64?2:1),3);
  sheet(m.concrete,f,sill-.019,sill+.069,x-r-.111,x+r+.111,.144);
  if(r>.625)sheet(colour,f,lo,top,x-.026,x+.026,.122);
  if(seed%4===0)sheet(colour,f,top-.333,top-.293,x-r,x+r,.117);
  if(guarded)grille(m,f,x,lo-.086,top+.061,r+.074,seed);
}

function stair(m:Paint,f:Face,section:FrontSection,{x,seed,canopy,recess}:Unit) {
  const {row,step,courtyard}=section;
  const face=shift(f,-x,0);
  sheet(m.stone,face,.113,2.531,-1.089,1.089,.039);
  sheet(m.landing,face,.147,2.319,-.881,.881,.139,seed,0,seed+2,1);
  for(let i=-6;i<=6;i++) {
    if(!i)continue;
    sheet(m.iron,face,.151,2.318,i*.132-.015,i*.132+.015,.171);
  }
  for(const h of [.31,1.182,1.852])sheet(m.iron,face,h,h+.044,-.881,.881,.176);
  box(face,m.iron,0,1.236,.142,.069,2.184,.061);
  for(const s of [-1,1]) {
    box(face,m.concrete,s*.981,1.272,.08,.166,2.31,.19);
    box(face,m.white,s*.091,1.06,.212,.039,.41,.053);
  }
  // Upper and lower limits come from the clearance polygon in the plan.
  box(face,m.concrete,0,(canopyLo+canopyHi)/2,canopy.depth/2,
    canopy.width,canopyHi-canopyLo,canopy.depth);
  box(face,m.stone,0,canopyHi-.033,canopy.depth,.051+canopy.width,.082,.074);
  if(courtyard&&(!recess||recess.width>3.2)) {
    // The entrance columns run up past the short landing windows. The
    // projecting return and cap cast a shadow without covering the sills.
    const colour=row.roof==='clay'?m.peach:m.pale;
    for(const s of [-1,1]){
      box(face,colour,1.344*s,(row.eave+canopyHi)/2,.102,.141,row.eave-canopyHi,.283);
      m.pipe.strut(face(1.518*s,canopyHi,.136),face(1.518*s,row.eave,.136),.112,5);
    }
    box(face,m.pale,0,row.eave-.027,.213,3.021,.253,.502);
    box(face,m.iron,0,canopyLo-.044,.492,.577,.073,.283);
    box(face,m.white,0,canopyLo-.089,.492,.46,.047,.207);
    sheet(m.stone,face,.123,.243,-1.082,1.082,.204);
  }
  if(seed%2===0) {
    box(face,m.green,1.227,1.798,.157,.37,.584,.299);
    sheet(m.grey,face,1.716,1.929,1.167,1.354,.321);
  }
  for(let n=1;n<row.floors;n++) {
    const y=.51+n*step+1.041;
    sheet(m.iron,face,y-.076,y+1.083,-1.26,1.26,.105);
    sheet(m.landing,face,y,y+1.019,-1.184,1.184,.148,seed+n,3,seed+n+3,4);
    for(const d of [-.39,.39])sheet(m.iron,face,y,y+1.019,d-.026,d+.026,.187);
    sheet(m.concrete,face,y-.115,y-.007,-1.283,1.283,.21);
  }
}

type Plants = ReturnType<typeof neighboringTrees>['plants'];
function lowHedge(m:Paint,f:Face,x:number,w:number,plants:Plants) {
  box(f,m.dark,x,.111,.521,w,.159,.129);
  box(f,m.greenBed,x,.286,.341,w-.091,.398,.362);
  const n=Math.ceil(w/1.138);
  for(let i=0;i<n;i++) {
    const left=x-w/2+i*w/n;
    if(i%2===0)sheet(m.amber,f,.055,.187,left,left+w/n,.602);
    const [a,,b]=f(left+.5*w/n,0,.361);
    plants.tuft(leaf.privet,a,.284,b,1.194,.353,2);
  }
}

function awning(m:Paint,f:Face,x:number,y:number,r:number) {
  const edge=(side:number,i:number)=>f(x+side*(r+.121),y-.232*(1-Math.cos(i*Math.PI/6)),.071+.445*Math.sin(i*Math.PI/6));
  for(let k=0;k<3;k++)
    m.green.quad(edge(-1,k),edge(-1,k+1),edge(1,k+1),edge(1,k));
  for(const s of [-1,1])
    m.iron.strut(f(x+s*r,y-.466,.064),f(x+s*r,y-.193,.459),.032);
}

// Roof notches, door centres, plan setbacks and window returns all use
// the same bays. Keep the two deep, narrow stair passages unobstructed.
function recessedWalls(local:Local,m:Paint,section:FrontSection) {
  const {row,units,step}=section;
  const {north,south}=row.profile!;
  const base=localFace(...local(row.sections[0]),row.angle);
  function windows(f:Face,width:number,seed:number,landing=false) {
    if(width<1.471)return;
    const count=Math.max(1,Math.round(width/(landing?4.7:2.796)));
    const pitch=width/count,r=Math.min(landing?.469:.763,pitch*.286);
    sheet(m.base,f,.039,.624,-width/2,width/2,.036);
    sheet(m.pale,f,row.eave-.171,row.eave,-width/2,width/2,.062);
    for(let i=0;i<count;i++) {
      const x=pitch*(i+.5)-width/2;
      for(let level=0;level<row.floors;level++) {
        const n=(seed+7*i+level*13)%183,y=.51+level*step;
        sash(m,f,x,y+(landing?.982:.793),r,landing?1.354:1.594,n,level===0||n%7===2);
        if(!landing&&level>0&&n%5===1)condenser(m,f,x+.13,y+.361,n);
        if(!landing&&level>1&&n%6===3)awning(m,f,x,y+2.495,r);
      }
    }
    m.pipe.strut(f(-width/2+.233,.138,.127),f(-width/2+.233,row.eave,.127),.126,5);
  }
  for(const [j,b] of north.entries()) {
    const f=shift(base,b.mid,b.v,Math.PI);
    if(b.door){
      const cell=units.find(u=>u.recess===b)!;
      stair(m,f,section,{...cell,x:0});
      const w=(b.width-2.952)/2;
      if(w>1.49)for(const s of [-1,1])
        windows(shift(f,s*(1.476+w/2),0),w,cell.seed+s);
    }else windows(f,b.width,row.record+j*37);
  }
  for(const b of south)if(b.v!==row.depth/2)
    windows(shift(base,b.mid,b.v),b.width,row.record+12);
  for(const side of [-1,1]) {
    const bands=side<0?north:south;
    for(let j=1;j<bands.length;j++) {
      const a=bands[j-1].v,b=bands[j].v;
      windows(shift(base,bands[j].start,(a+b)/2,side*Math.sign(b-a)*Math.PI/2),
        Math.abs(b-a),row.record+j*9,true);
    }
    const a=north[side<0?0:north.length-1].v,b=south[side<0?0:south.length-1].v;
    windows(shift(base,side*row.length/2,(a+b)/2,-side*Math.PI/2),b-a,row.record+side,true);
  }
}

function serviceWall(local:Local,m:Paint,section:FrontSection,plants:Plants) {
  const {north,bay,step,row,width,units}=section;
  const f=localFace(...local(north),row.angle+Math.PI);
  sheet(m.base,f,.047,.684,-width/2,width/2,.034);
  sheet(m.stone,f,row.eave-.183,row.eave-.043,-width/2,width/2,.123);
  if(section.courtyard) {
    box(f,m.concrete,0,.065,.102,width,.098,.255);
    // A second, slimmer utility run above the bundled lower cables.
    const run=Array.from({length:units.length*4+1},(_,i)=>{
      const t=i%4/4;
      return f(-width/2+i*bay/4,6.866-.79*t*(1-t),.536);
    });
    m.iron.chain(run,.031);
    for(let i=0;i<run.length;i+=2)
      m.iron.strut(run[i],f(-width/2+i*bay/4,6.922,.102),.038);
  }
  m.iron.strut(f(-width/2,row.eave+.066,.24),f(width/2,row.eave+.066,.24),.123);
  for(const cell of units) {
    const {seed,x}=cell;
    stair(m,f,section,cell);
    const count=bay>15?3:2;
    const pitch=(bay/2-1.463)/count;
    for(const s of [-1,1]) {
      if(row.record!==646110||section.section!==2) {
        const hedgeWidth=bay/2-2.314;
        lowHedge(m,f,-x+s*(hedgeWidth*.5+2.103),hedgeWidth,plants);
      }
      const pipeX=-x+s*(bay/2-.256);
      m.pipe.strut(f(pipeX,.059,.127),f(pipeX,row.eave,.127),.139,5);
      m.pipe.strut(f(pipeX,row.eave,.127),f(pipeX,row.eave+.065,.238),.139,5);
      const brace=-x+s*(bay/2-1.483);
      box(f,m.iron,brace,3.331,.253,.078,.073,.502);
      m.iron.strut(f(brace,3.492,.457),f(brace,3.801,.076),.043);
      if((seed+s)%3===0) {
        const ring=Array.from({length:9},(_,i)=>f(brace+.277*Math.cos(i*Math.PI/4),3.246+.273*Math.sin(i*Math.PI/4),.47));
        m.dark.chain(ring,.047);
      }
      for(let i=0;i<count;i++) {
        const u=-x+s*(1.407+(i+.5)*pitch);
        const r=Math.min(i===0?.497:.831,pitch*.367);
        for(let n=0;n<row.floors;n++) {
          const t=.51+n*step, h=i===0?1.43:1.643;
          const serial=seed+(s<0?7:29)+n*11+i*3;
          sash(m,f,u,t+.748,r,h,serial,n<2?serial%3!==2:serial%7===1);
          if(n>0&&serial%6===1)condenser(m,f,u+s*(r-.421),t+.344,serial);
          if(n>0&&serial%6===4)awning(m,f,u,t+.903+h,r);
        }
      }
    }
  }
  for(const dy of [0,.083,.127]) {
    const line=Array.from({length:units.length*6+1},(_,i)=>{
      const t=(i%3)/3, y=3.388+dy-.337*t*(1-t);
      return f(-width/2+i*bay/6,y,.468);
    });
    m.dark.chain(line,.043);
  }
  for(const {x,depth,width} of section.hoods) {
    const a=f(x-width/2,3.355,depth),b=f(x+width/2,3.355,depth);
    m.grey.quad(a,b,f(x+width/2,4.221,.047),f(x-width/2,4.221,.047));
    m.stone.strut(a,b,.089);
    for(let j=-4;j<=4;j++) {
      const p=x+j*.522;
      m.white.strut(f(p,3.369,depth),f(p,4.227,.038),.031);
    }
  }
}

function balcony(m:Paint,f:Face,section:FrontSection,b:Unit['balconies'][number],seed:number) {
  const {row,step}=section;
  const {width,depth}=b;
  const bay=shift(f,b.x,0);
  const half=width*.5, height=row.eave-.147;
  box(bay,seed%2?m.pale:m.peach,0,height/2,depth/2,width,height,depth);
  const stripe=section.courtyard&&(row.sections.length>1||row.roof==='clay');
  for(let n=0;n<row.floors;n++) {
    const bottom=.51+n*step;
    const lo=bottom+.784,hi=bottom+step-.311;
    const glass=(seed+n)%4===2?m.glass:m.clear;
    const frame=(seed+n)%3===0?m.iron:m.white;
    sheet(glass,bay,lo,hi,-half+.101,half-.101,depth+.052,seed,n,seed+4,n+1);
    sheet(m.stone,bay,lo-.127,lo-.022,-half,half,depth+.086);
    if(stripe) {
      const band=row.roof==='clay'?m.pale:seed%3===0?m.russet:m.pink;
      sheet(band,bay,bottom-.087,lo-.126,-half,half,depth+.033);
      sheet(m.concrete,bay,bottom-.131,bottom-.066,-half,half,depth+.114);
    }
    for(const s of [-1,1]) {
      const cheek=shift(bay,half*s,depth/2,-s*Math.PI/2);
      sheet(glass,cheek,lo,hi,-depth*.347,depth*.347,.052,seed+4,n,seed+5,n+1);
      if(stripe)sheet(row.roof==='clay'?m.pale:m.pink,cheek,bottom-.087,lo-.126,
        -depth*.5,depth*.5,.023);
    }
    for(let j=-1;j<=1;j++) {
      const x=(half-.086)*j/2;
      sheet(frame,bay,lo,hi,x-.029,x+.029,depth+.098);
    }
    if ((n+seed)%3===1)
      sheet(frame,bay,hi-.413,hi-.372,-half+.087,half-.087,depth+.121);
    if(n===0||(seed+n)%9===1)
      grille(m,shift(bay,0,depth),0,lo-.105,hi+.073,half-.056,seed+n);
    if (n>0&&(n*7+seed)%5===1) {
      box(bay,(seed+n)%2?m.green:m.blue,0,hi+.127,depth+.314,width+.175,.092,.637);
      box(bay,m.green,0,hi+.037,depth+.627,width+.175,.167,.058);
    } else if (n>0&&(n+seed)%3===1) {
      for(const s of [-1,1])
        m.iron.strut(bay(s*half*.79,hi-.217,depth),bay(s*half*.79,hi+.199,depth+1.089),.047);
      m.iron.strut(bay(-half*.94,hi+.199,depth+1.089),bay(half*.94,hi+.199,depth+1.089),.046);
    }
  }
  box(bay,m.pale,0,row.eave-.099,depth*.536,width+.167,.233,depth+.188);
}

function livingWall(local:Local,m:Paint,section:FrontSection,plants:Plants) {
  const {south,bay,step,row,width,units}=section;
  const f=localFace(...local(south),row.angle);
  const w=bay*.248;
  sheet(m.base,f,.052,.708,-width/2,width/2,.029);
  m.white.strut(f(-width/2,row.eave+.066,.241),f(width/2,row.eave+.066,.241),.123);
  for(const {x,seed,balconies} of units) {
    const g=shift(f,x,.064);
    sheet(m.pink,g,.682,row.eave,-w*.473,w*.473,.008);
    for(let n=0;n<row.floors;n++) {
      const y=.51+n*step;
      sash(m,g,0,y+.791,Math.min(.993,w*.343),1.634,seed+3*n,n===0||(n+seed)%5===1);
      if(n>0&&(seed+n)%4!==1)condenser(m,g,n%2?.516:-.516,y+.341,seed);
      if(bay>14) {
        const edge=bay*.5-(balconies[1].x-x)-balconies[1].width/2;
        for(const side of [-1,1]) {
          sash(m,f,x+side*(bay-edge)*.5,y+.882,edge*.36,1.455,seed+side+7*n,n===0);
        }
      }
    }
    for(const s of [-1,1]) {
      const u=x+s*(w*.479);
      m.pipe.strut(f(u,.123,.121),f(u,row.eave-.05,.121),.136,5);
    }
    balconies.forEach((b,i)=>{
      balcony(m,f,section,b,seed+i*3);
      const width=b.width+.731;
      box(f,m.concrete,b.x,.072,b.depth+.812,width,.141,.162);
      for(let k=0;k<5;k++) {
        const [p,,q]=f(b.x+(k-2)*width*.19,0,b.depth+.477);
        const h=.781+.076*((seed+7*k)%5);
        plants.bush(p,.05,q,.608,h,(k+seed)%4===1);
      }
    });
  }
}

function ends(local:Local,m:Paint,{row,section,step,width,courtyard}:FrontSection) {
  const middle=localFace(...local(row.sections[section]),row.angle);
  for(const side of [-1,1]) {
    if((side<0&&section>0)||(side>0&&section<row.sections.length-1))continue;
    const f=shift(middle,side*width/2,0,-side*Math.PI/2);
    sheet(m.base,f,.057,.718,-row.depth/2,row.depth/2,.038);
    if(courtyard) {
      box(f,m.concrete,0,.083,.108,row.depth,.121,.266);
      box(f,m.pale,0,row.eave-.17,.188,row.depth+.314,.19,.436);
    }
    for(let n=0;n<row.floors;n++) {
      const y=.51+n*step;
      const seed=(row.record+section*7+n*19)%181;
      sash(m,f,-side*1.884,y+1.123,.419,1.179,seed,n<3);
      if(n>0&&seed%3===1)condenser(m,f,-side*2.032,y+.663,seed);
      if(n>0&&seed%4===1)box(f,m.green,-side*1.884,y+2.386,.231,1.15,.081,.437);
      if(courtyard&&n>0)sheet(m.base,f,y-.511,y-.468,-row.depth/2,row.depth/2,.031);
    }
    m.pipe.chain([f(side*3.794,.167,.097),f(side*3.794,3.25,.097),
      f(side*3.355,3.616,.097),f(side*3.355,row.eave,.097)],.132);
  }
}

export const yuannanFrontSites:ShanghaiSite[]=residentialFronts.map(({key,requires,anchor,sections,walks,paths})=>({
  key,ways:[],requires,
  build(lots,material,font) {
    const local:Local=([x,z])=>[x-anchor[0],z-anchor[1]];
    const site=block(key,anchor,lots,material);
    const garden=neighboringTrees(material,font,'Yuannan front gardens');
    const m=finishes(site);
    for(const section of sections) {
      if(section.row.profile)recessedWalls(local,m,section);
      else {
        serviceWall(local,m,section,garden.plants);
        ends(local,m,section);
      }
      livingWall(local,m,section,garden.plants);
    }
    for(const batch of Object.values(m))batch.flush();
    const flags=civicFinishes(site.finish)('fine-grey-pavers');
    for (const path of walks)
      site.g.extrude({points:path.map(local)},-.255,.255+porchBase,flags);
    for (const {points,top} of paths)
      site.g.extrude({points:points.map(local)},-.26,.26+top,flags);
    return site.group().add(...garden.finish());
  },
}));
