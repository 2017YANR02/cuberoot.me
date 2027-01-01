import { block, front, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { yuannanFrontSites } from './space-shanghai-huabin-yuannan-front';
import { detailedYuannanRows } from './space-shanghai-huabin-yuannan-front-plan';
import { estateFinishes, pingfuApartments, serviceElevation, shangzhongApartments } from './space-shanghai-huabin-yuannan-homes';
import {
  baiseBays, baiseRecess, baiseWalkups, lowRows, serviceRows, yuannanBlocks, yuannanSurfaces, yuannanWays,
  type YuannanBlock, type YuannanRow,
} from './space-shanghai-huabin-yuannan-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

function palette({g,finish}:ReturnType<typeof block>) {
  const painted=(name:string,color:number)=>new Members(g,finish(name,color,.05,.8,.04));
  const tiles=(name:string,color:number)=>new Members(g,exteriorFinish(finish(name,color,.05,.83,.03),'tile'));
  return {
    ivory:painted('Lime render',0xe8ddc6), cream:painted('Warm plaster',0xd6bf9f),
    pink:painted('Pink render',0xdebcb1),
    stucco:new Members(g,exteriorFinish(finish('Roughcast walls',0xe4d5ad,.03,.86,.032),'dash')),
    buff:painted('Balcony walls',0xe4e0d4), trim:painted('Painted edges',0xedece7),
    brick:painted('Stairwell walls',0xb6846c), iron:painted('Balcony frames',0x697478),
    window:new Members(g,curtain(finish('Windows',0x5b7279,.26,.263,.001),'apartment')),
    red:tiles('Weathered brick tiles',0x894539), clay:tiles('Clay tiles',0x914938),
    charcoal:tiles('Grey tiles',0x524e48), flat:painted('Flat roofs',0xb3aca1),
    metal:painted('Sheet metal',0x547899),
  };
}
type Palette=ReturnType<typeof palette>;

function steppedRoof(m:Palette,row:YuannanRow,f:Face,profile:NonNullable<YuannanRow['profile']>) {
  const e=row.eave+.17,h=row.eave+row.rise,tiles=m[row.roof];
  const ridge=Math.max(0,...profile.north.map(s=>s.v+1.626));
  for(const side of [-1,1]) {
    const bands=side<0?profile.north:profile.south;
    for(const [i,{start,end,v}] of bands.entries()) {
      const a=side<0?end:start,b=side<0?start:end;
      tiles.quad(f(a,e,v),f(b,e,v),f(b,h,ridge),f(a,h,ridge),0,0,end-start,Math.abs(v-ridge));
      m.trim.strut(f(start,e-.081,v),f(end,e-.081,v),.186);
      if(i) {
        const prev=bands[i-1].v;
        m.trim.triangle(f(start,e,side>0?prev:v),f(start,e,side>0?v:prev),f(start,h,ridge));
        m.trim.strut(f(start,e-.081,prev),f(start,e-.081,v),.186);
      }
    }
    const north=profile.north,south=profile.south;
    const x=side*row.length/2;
    const p=north[side<0?0:north.length-1].v,q=south[side<0?0:south.length-1].v;
    m.trim.triangle(f(x,e,side<0?p:q),f(x,e,side<0?q:p),f(x,h,ridge));
    m.trim.strut(f(x,e-.081,p),f(x,e-.081,q),.186);
  }
  tiles.strut(f(-row.length/2,h,ridge),f(row.length/2,h,ridge),.174);
}

function roof(m:Palette,row:YuannanRow,f:Face) {
  const {length,depth,eave,rise,roof}=row;
  if(row.profile)return steppedRoof(m,row,f,row.profile);
  const u=length/2+.11,v=depth/2+.21;
  const material=m[roof];
  if (roof==='flat') {
    box(f,material,0,eave+.13,0,u*2,.27,v*2);
    for(const side of [-1,1]) {
      box(f,m.trim,0,eave+.43,side*(v-.09),u*2,.42,.19);
      box(f,m.trim,side*(u-.09),eave+.43,0,.19,.42,v*2-.38);
    }
    box(f,m.buff,-u*.39,eave+.42,-v*.41,Math.min(4.9,u*.55),.44,Math.min(v*.83,2.3));
    return;
  }
  const y=eave+.17, top=eave+rise, ridge=Math.max(.9,u-v*.63);
  box(f,m.trim,0,eave+.06,0,u*2,.22,v*2);
  for(const s of [-1,1]) {
    material.quad(f(-s*u,y,s*v),f(s*u,y,s*v),f(s*ridge,top),f(-s*ridge,top),0,0,2*u,v);
    material.triangle(f(s*u,y,s*v),f(s*u,y,-s*v),f(s*ridge,top),0,0,2*v,0,v,v);
  }
  material.strut(f(-ridge,top),f(ridge,top),.19);
  // Pale dormers and stair vents on the longer roofs along Shangzhong.
  const n=Math.floor(length/14);
  for (let i=0;i<n;i++) {
    const x=(i-(n-1)/2)*12.6;
    box(f,m.buff,x,y+rise*.49,-v*.52,1.02,rise*.67,1.12);
    box(f,m.flat,x,y+rise*.84,-v*.52,1.24,.15,1.38);
  }
}

function elevation(m:Palette,row:YuannanRow,side:Face,width:number,south:boolean) {
  const {floors,eave}=row;
  // Offset whole apartment cells per staircase, leaving the mullion pitch
  // intact without synchronising the night lights across all four blocks.
  const [east,,southward]=side(0,0);
  const first=Math.abs(Math.round(east*11+southward*29)+row.record)%217;
  const step=(eave-.51)/floors;
  const units=Math.max(1,Math.round(width/14.9)),bay=width/units;
  for (let i=0;i<units;i++) {
    const x=(i+.5)*bay-width/2;
    const half=Math.min(2.66,bay*.176);
    const door=south?m.buff:m.brick;
    const column=first+i*9, level=(column*7+row.record)%31;
    const out=south?.77:.3;
    box(side,door,x,eave*.5,out/2,2*half,eave,out);
    for (let n=0;n<floors;n++) {
      const bottom=.22+n*step;
      const span=half*.89;
      if (!south && n===0) {
        sheet(m.window,side,.14,2.38,x-span,x+span,out+.045,column,level,column+2,level+1);
        box(side,m.trim,x,2.57,out+.42,2*half+.35,.18,1.1);
        box(side,m.iron,x,1.24,out+.075,.09,2.24,.085);
        box(side,m.flat,x,.075,out+.78,2*half+.32,.15,1.67);
      } else {
        sheet(m.window,side,bottom+.8,bottom+step-.3,x-span,x+span,out+.045,column,level+n,column+3,level+n+1);
        if (south) {
          m.trim.strut(side(x-half,bottom+.71,out+.05),side(x+half,bottom+.71,out+.05),.21,4,.19);
          m.iron.strut(side(x,bottom+.8,out+.066),side(x,bottom+step-.3,out+.066),.05);
        }
      }
      for (const s of [-1,1]) {
        const centre=x+s*(half/2+bay*.25),w=(bay/2-half)*.34, pane=column+(s<0?-2:3);
        sheet(m.window,side,bottom+.98,bottom+step-.39,centre-w,centre+w,.055,pane,level+n,pane+2,level+n+1);
        sheet(m.trim,side,bottom+.877,bottom+.981,centre-w-.08,centre+w+.08,.068);
        if (n>0 && (column+s+n*3)%8===0 && w>1.04)
          box(side,m.buff,centre+s*(w-.49),bottom+.55,.23,.82,.58,.43);
      }
    }
  }
}

// Street-facing yellow render and metal guards on the short west blocks.
// A projecting strip along each sill supplies the depth at pavement level.
function guardedWindow(m:Palette,f:Face,x:number,y:number,r:number,seed:number) {
  sheet(m.trim,f,y-.028,y+1.714,x-r-.061,x+r+.061,.051);
  sheet(m.window,f,y+.048,y+1.641,x-r,x+r,.11,seed,1,seed+2,2);
  sheet(m.trim,f,y+.053,y+1.646,x-.03,x+.03,.165);
  box(f,m.flat,x,y-.055,.192,r*2+.181,.112,.471);
  if(seed%5===0) {
    box(f,m.iron,x,y+1.727,.253,r*2+.25,.087,.53);
    for(let i=-4;i<=4;i++)
      sheet(m.iron,f,y,y+1.725,x+i*r/4-.02,x+i*r/4+.02,.464);
    for(const dy of [.62,1.24])sheet(m.iron,f,y+dy,y+dy+.036,x-r,x+r,.471);
  } else if(seed%7===2) {
    box(f,m.buff,x,y-.432,.27,.89,.61,.42);
    for(let i=0;i<5;i++)sheet(m.iron,f,y-.631+.088*i,y-.602+.088*i,x-.351,x+.35,.495);
  }
}
function southernBlock(site:ReturnType<typeof block>,m:Palette,points:Plan,frame:Face) {
  const {eave,floors}=baiseWalkups;
  site.g.extrude({points},eave-.08,.37,m.iron.material);
  sides(points,(a,b,i,w)=>{
    const side=front(a,b);
    box(side,m.iron,0,eave+.061,.078,w,.317,.28);
    if(w<3)return;
    // Resolve the corners from the plan itself. A narrow north face is
    // a stairwell only where the outline steps back into the courtyard.
    const [x,,z]=side(0,0),[ox,,oz]=frame(0,0);
    const v=(oz-z)*Math.cos(baiseWalkups.angle)+(x-ox)*Math.sin(baiseWalkups.angle);
    const stair=Math.abs(v-baiseRecess)<.01;
    const end=Math.abs(v)<5;
    const bays=stair?1:end?1:Math.max(2,Math.round(w/3.29));
    if(stair) {
      box(side,m.iron,0,1.31,.083,1.64,2.53,.211);
      box(side,m.flat,0,2.67,.471,2.36,.163,1.17);
      box(side,m.flat,0,.079,.49,2.27,.161,1.27);
    }
    for(let storey=0;storey<floors;storey++) {
      if(stair && !storey)continue;
      const y=.35+storey*2.91;
      for(let j=0;j<bays;j++) {
        const u=w*((j+.5)/bays-.5),seed=i*17+storey*3+11*j;
        if(end && storey>0) {
          box(side,m.stucco,0,y+1.3,.431,3.14,2.893,.901);
          sheet(m.window,side,y+.88,y+2.55,-1.423,1.423,.927,seed,1,seed+3,2);
          for(const s of [-1,1]) {
            sheet(m.iron,side,y+.883,y+2.547,s*.51-.038,s*.51+.038,.976);
            if(w>7.25)guardedWindow(m,side,s*w*.365,y+.88,.509,seed+s);
          }
          box(side,m.flat,0,y+.831,.59,3.205,.114,.989);
          if(storey===1)box(side,m.iron,0,y-.135,.463,3.25,.17,1.03);
        } else guardedWindow(m,side,u,y+(stair?.03:.843),stair?.71:Math.min(.86,w/bays*.268),seed);
      }
    }
    if(!end) {
      box(side,m.iron,-w*.5+.168,eave*.5,.146,.094,eave,.107);
      for(let j=1;j<floors;j++)
        sheet(m.flat,side,.31+2.91*j,.348+2.91*j,-w*.5,w*.5,.032);
    }
  });
  for(const u of baiseBays) {
    const tank=shift(frame,u,-3.49);
    box(tank,m.flat,0,eave+1.27,0,4.42,2.071,3.684);
    box(tank,m.iron,0,eave+2.396,0,4.69,.228,3.921);
    for(const s of [-1,1])box(tank,m.iron,s*3.17,eave+.59,-2.56,1.23,.717,1.27);
  }
}

function district(area:YuannanBlock):ShanghaiSite {
  const {anchor,key,requires,rows,trees}=area;
  return {
    key,requires,ways:yuannanWays(area),
    build(lots,material,font) {
      const site=block(key,anchor,lots,material);
      const city=civicFinishes(site.finish),m=palette(site);
      const roadside=key==='huabinYuannanSouth'||key==='huabinYuannanNorth'?estateFinishes(site):null;
      const apron=new Members(site.g,city('fine-grey-pavers'));
      const local=(p:Plan):Plan=>p.map(([x,z])=>[x-anchor[0],z-anchor[1]]);
      for(const {points,bottom,top,finish} of yuannanSurfaces(area))
        site.g.extrude({points:local(points)},bottom,top-bottom,city(finish));
      for (const row of rows) {
        const {eave,angle,way}=row;
        const points=way?site.outline(way):local(row.points);
        const detailed=detailedYuannanRows.has(row);
        const service=(serviceRows.includes(row)||lowRows.includes(row))&&roadside;
        const wall=service?(row.record===645844||row.roof==='metal'||lowRows.includes(row)?service.cement:service.terracotta):
          (way||row.record===459334)&&roadside?roadside.blush:detailed?m.pink:
          key==='huabinBaise'?m.stucco:row.record%3===0?m.cream:m.ivory;
        site.g.extrude({points},-.47,eave+.47,wall.material);
        if(row===baiseWalkups) {
          const [[x,z]]=local(row.sections);
          southernBlock(site,m,points,localFace(x,z,angle));
          continue;
        }
        for (const [x,z] of local(row.sections))
          roof(m,row,localFace(x,z,angle));
        // Keep the facade layer separate from the original solid and roof.
        if(detailed)continue;
        if(service) {
          serviceElevation(service,row,points);
          continue;
        }
        if(row.record===459334&&roadside) {
          pingfuApartments(roadside,row,points);
          continue;
        }
        if(way&&roadside) {
          const [[x,z]]=local(row.sections);
          shangzhongApartments(roadside,row,points,localFace(x,z,angle));
          continue;
        }
        sides(points,(a,b,_,w)=>{
          if (w<4.4) return;
          const side=front(a,b);
          const axis=((a[0]-b[0])*Math.cos(angle)+(a[1]-b[1])*Math.sin(angle))/w;
          if (Math.abs(axis)>.71) {
            elevation(m,row,side,w,axis>0);
            if (axis<0) box(side,apron,0,-.035,1.1,w-.14,.212,2.4);
          }
          else {
            for (let n=0;n<row.floors;n++) {
              const y=.51+n*(eave-.51)/row.floors;
              const col=row.record%177;
              if(key==='huabinBaise') {
                for(const s of [-1,1])guardedWindow(m,side,s*w*.185,y+.65,1.16,col+3*n+s);
              } else sheet(m.window,side,y+.95,y+2.19,-.57,.57,.052,col,n,col+2,n+1);
            }
            m.iron.strut(side(w*.37,.19,.056),side(w*.37,eave,.056),.108);
          }
        });
      }
      apron.flush();
      for (const member of Object.values(m)) member.flush();
      if(roadside)for(const member of Object.values(roadside))member.flush();
      const plants=neighboringTrees(material,font,key+' gardens');
      local(trees).forEach(([x,z],i)=>{
        if(area.smallTrees?.includes(trees[i])) {
          plants.tree([x,.03,z],4.74+(i*7%9)*.162,2.19+(i%5)*.109,5);
          plants.plants.bush(x,.045,z,1.37,1.19);
          return;
        }
        plants.tree([x,.03,z],7.8+(i*7%13)*.26,3.46+(i*11%7)*.15,5);
        if(i%3===0)plants.plants.bush(x,.045,z,2.06,.75);
      });
      return site.group().add(...plants.finish());
    },
  };
}
export const huabinYuannanSites=[...yuannanBlocks.map(district),...yuannanFrontSites];
