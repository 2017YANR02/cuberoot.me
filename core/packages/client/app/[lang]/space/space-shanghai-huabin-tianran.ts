import { CylinderGeometry } from 'three';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, front, localFace, planPoint, sides, type Face, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import {
  streetShops, streetSign, streetTower, tennisCourt, tianranGardens, tianranGrid, tianranRows, tianranFloorCount, type TianranRow,
  baiseHeights, baisePaving, baiseWays, hotelGrid, hotelGroves, hotelPiers, hotelPorch, hotelWalls, hotelWay,
} from './space-shanghai-huabin-tianran-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Site=ReturnType<typeof block>;
function finishes({g,finish}:Site) {
  const mat=(key:string,c:number,metal=.06,rough=.66,night=.032)=>new Members(g,finish(key,c,metal,rough,night));
  const glass=(key:string,c:number,style:'apartment'|'entrance')=>
    new Members(g,curtain(finish(key,c,.34,.26,.001),style));
  return {
    sand:mat('Sand render',0xdbc8ae),paver:mat('Stone flags',0xb1aa99),terracotta:mat('Copper tiles',0xa45742),
    charcoal:mat('Graphite panels',0x4c454d,.24,.49),pine:mat('Pine green stone',0x425449),
    lawn:mat('Tennis surround',0x657056),red:mat('Muted red court',0x9a5b46),
    net:mat('Tennis mesh',0x3f4944,.27,.56),
    seal:mat('Recessed joints',0x28282a,.11,.62),
    rail:mat('Smoke glass rail',0x617176,.46,.31),fascia:mat('Painted steel',0x6a7975,.22,.51),
    wall:mat('Blue grey render',0xa5afb6), chalk:mat('Pale stone',0xeee8dc),
    roof:mat('Slate roof',0x73777b), brick:mat('Red brown brick',0x8c5851),
    grey:mat('Zinc flashings',0x838687,.34,.44), bronze:mat('Dark bronze',0x5c4943,.3,.45),
    gold:mat('Ochre enamel',0xe0ac42,.23,.48,.52),
    lamp:mat('Amber downlights',0xffc56b,.13,.45,1.07),
    windows:glass('Room glazing',0x4a6068,'apartment'),lobby:glass('Entrance',0x55737b,'entrance'),
  };
}
type Trim=ReturnType<typeof finishes>;
function paving(site:Site,city:ReturnType<typeof civicFinishes>,[u,v]:Point,key:string) {
  for(const {points,top,finish} of baisePaving[key]) {
    const local=points.map(([x,z]):Point=>[x-u,z-v]);
    site.g.extrude({points:local},-.37,top+.37,city(finish));
  }
}

function hotelRooms(m:Trim,face:Face,width:number,side:number) {
  const columns=Math.max(1,Math.round(width/3.87)),pitch=width/columns;
  const r=Math.min(1.14,pitch*.303);
  for(let i=0;i<columns;i++) {
    const x=pitch*(i+.5-columns/2),k=i*2+side*23;
    for(let floor=0;floor<5;floor++) {
      const y=5.48+floor*3.32;
      sheet(m.chalk,face,y-.11,y+1.72,x-r-.12,x+r+.12,.109);
      sheet(m.windows,face,y,y+1.61,x-r,x+r,.215,k,floor,k+2,floor+1);
    }
  }
  if (width>3.85) {
    sheet(m.lobby,face,.28,4.04,-width/2+.52,width/2-.52,.139,0,0,columns*2,1);
    for(let i=1;i<columns;i++)box(face,m.chalk,pitch*i-width/2,2.1,.19,.28,4.2,.46);
  }
}

function porteCochere(site:Site,m:Trim,f:Face) {
  box(f,m.chalk,0,5.14,10.5,15.2,.72,21.5);
  box(f,m.roof,0,5.55,10.5,15.54,.14,21.84);
  for(const [x,z] of hotelPiers) {
    site.g.add(new CylinderGeometry(.36,.36,4.85,12),m.chalk.material,f(x,2.38,z));
    site.g.add(new CylinderGeometry(.46,.46,.31,12),m.grey.material,f(x,.22,z));
  }
  for(let i=0;i<4;i++)for(let j=0;j<5;j++) {
    const x=(i-1.5)*3.1,z=2.8+4.03*j;
    box(f,m.bronze,x,4.71,z,2.77,.17,2.87);
    box(f,m.lamp,x,4.59,z,2.28,.09,2.39);
  }
  box(f,m.bronze,0,2.34,.29,9.17,4.65,.46);
  sheet(m.lobby,f,.23,4.39,-4.35,4.35,.64,0,0,7,1);
  for(const s of [-1,1]) {
    box(f,m.bronze,s*2.03,2.32,1.28,.23,4.62,1.53);
    box(f,m.chalk,s*2.03,2.32,2.11,.32,4.62,.16);
  }
  box(f,m.grey,0,4.46,1.27,4.46,.37,2.18);
}
function hotelRooftop(m:Trim,f:Face) {

  box(f,m.grey,-11.2,23.3,-14,14.6,2.32,11.5);
  box(f,m.chalk,-11.2,24.54,-14,15.2,.21,12.3);
  for(let i=0;i<7;i++) {
    const x=5.4+i*4.6;
    box(f,m.grey,x,22.9,15.1,3.51,1.47,5.2);
    box(f,m.roof,x,23.69,15.1,2.56,.16,3.86);
  }
  for(const s of [-1,1]) {
    box(f,m.grey,-17+s*11,22.67,15,5,1.27,14.2);
    for(let i=0;i<5;i++)box(f,m.roof,-17+s*11,23.39,9.4+2.8*i,4.5,.24,1.67);
  }
}
const hotel:ShanghaiSite={
  key:'huabinBaiseHotel',ways:baiseWays.huabinBaiseHotel,
  build(lots,material,font) {
    const site=block('Baise hotel',hotelGrid.origin,lots,material),m=finishes(site),city=civicFinishes(site.finish);
    const frame=localFace(0,0,hotelGrid.angle),xy=([x,z]:Point)=>planPoint(frame,x,z);
    const top=baiseHeights[hotelWay],points=hotelWalls.map(xy);
    site.g.extrude({points},-.45,top+.45,m.wall.material);
    site.g.extrude({points},top-.11,.22,m.roof.material);
    sides(points,(a,b,i,w)=>{
      const f=front(a,b);
      if(w>3)hotelRooms(m,f,w,i);
      box(f,m.chalk,0,22.39,0,w+.21,.55,.32);
      box(f,m.chalk,0,21.93,.17,w+.26,.36,.52);
      box(f,m.brick,0,21.34,.1,w,.84,.27);
      box(f,m.chalk,0,20.84,.19,w+.19,.23,.54);
      if(w>3)box(f,m.chalk,w*.5,11.48,.18,.54,22.95,.75);
    });
    hotelRooftop(m,frame);
    const [x,z]=xy([14.65,.35]);
    porteCochere(site,m,localFace(x,z,hotelPorch.angle));
    const name=signs.baiseHotel;
    box(frame,m.gold,22.2,24.65,26.2,24.4,3.97,.39);
    for(let i=0;i<6;i++)box(frame,m.grey,10.69+i*4.61,23.92,25.89,.23,4.68,.26);
    printSign(site.g,frame,font,name,[22.2,24.58,26.56],21.88,2.04,m.brick.material);
    paving(site,city,hotelGrid.origin,'huabinBaiseHotel');
    const planting=neighboringTrees(material,font,'Baise plane trees');
    for (const [v,first,last] of [[-12,36,43],[-9.6,33,44],[-7.2,33,44],[-4.8,36,44]]) {
      for(let u=first;u<=last;u+=1.52) {
        const [a,b]=xy([u,v]);
        planting.plants.bush(a,.131,b,1.06,.71);
      }
    }
    hotelGroves.forEach((p,i)=>{
      const [x,z]=xy(p);
      planting.tree([x,.04,z],8.31+i*5%11*.32,3.38+i*3%7*.22,5);
      if(i%3!==1)planting.plants.bush(x,.07,z,2.14,1.18);
    });
    for(const part of Object.values(m))part.flush();
    return site.group().add(...planting.finish());
  },
};
type Residence=keyof typeof tianranGardens;
type BlockBuilder=(site:Site,m:Trim,frame:Face,id:number)=>void;

// Facing the gardens, copper vertical frames separate pairs of recessed
// balconies. The two bent wings of 1267862833 share the north lift roof.
function balcony(m:Trim,f:Face,w:number,floors:number,index:number) {
  const step=w/6;
  for(const side of [-1,1]) {
    const mid=side*step*1.06,r=step*.721;
    const h=floors*3.08;
    box(f,m.brick,mid-side*r,h*.5,.34,.33,h,.91);
    box(f,m.brick,mid+side*r,h*.5,.34,.39,h,.91);
    for(let j=0;j<floors;j++) {
      const y=.21+j*3.08,k=index*13+(side+1)*5;
      const reach=j===0?.33:1.12;
      sheet(m.windows,f,y+.23,y+2.9,mid-r+.09,mid+r-.09,.173,k,j,k+4,j+1);
      box(f,m.chalk,mid,y+.18,reach*.5,2*r,.26,reach);
      if(j>0) {
        box(f,m.grey,mid,y+1.18,reach,2*r,.119,.122);
        sheet(m.rail,f,y+.28,y+1.1,mid-r+.02,mid+r-.02,reach-.051);
        for(const s of [-1,1]) {
          box(f,m.grey,mid+s*r*.42,y+.734,reach,.069,.92,.098);
          box(f,m.grey,mid+s*r,y+1.18,.56,.086,.12,1.14);
        }
      }
      const outer=side*step*2.38;
      sheet(m.chalk,f,y+.62,y+2.75,outer-.456*step,outer+.456*step,.126);
      sheet(m.windows,f,y+.77,y+2.61,outer-.42*step,outer+.42*step,.254,k+7,j,k+10,j+1);
      box(f,m.chalk,outer,y+.571,.18,step*.91,.167,.48);
      if((j+index+side)%3===0)box(f,m.grey,outer-side*step*.28,y+.329,.275,.97,.402,.317);
    }
    box(f,m.chalk,mid,h+.13,.51,r*2.12,.26,1.72);
    box(f,m.brick,side*(w/2-.21),h*.5,.15,.43,h,.41);
  }
  box(f,m.chalk,0,2.98,.82,step*1.49,.31,2.14);
  sheet(m.lobby,f,.13,2.83,-.33*step,.33*step,.252,0,0,2,1);
}
function penthouse(m:Trim,f:Face,w:number,top:number) {
  const n=Math.max(1,Math.round(w/26));
  for(let i=0;i<n;i++) {
    const x=w*((i+.5)/n-.5),half=w/n*.425;
    box(f,m.charcoal,x,top+1.43,-5.4,1.03,4.27,1.12);
    box(f,m.brick,x,top+1.49,-8.1,6.8,3.01,4.27);
    box(f,m.charcoal,x,top+3.59,-5.67,7.74,.23,5.97);
    for(let j=0;j<5;j++)box(f,m.wall,x+(j-2)*1.47,top+3.72,-5.67,1.24,.092,5.62);
    for(const s of [-1,1]) {
      box(f,m.roof,x+s*half*.74,top+.67,-5.3,half*.48,1.44,6);
      box(f,m.terracotta,x+s*half*.62,top+1.58,-7.2,half*.67,.22,8.64);
      box(f,m.charcoal,x+s*half*.519,top+1.51,-1.32,half*.768,.38,.41);
      for(let j=0;j<7;j++) {
        box(f,m.charcoal,x+s*half*(.213+.111*j),top+1.48,-2.49,.22,.23,2.43);
      }
      for(const d of [-1,1]) {
        box(f,m.charcoal,x+s*half*.62+d*half*.29,top+.71,-1.34,.32,1.6,.39);
      }
    }
    for(let j=0;j<4;j++) {
      box(f,m.grey,x-2.2+j*1.47,top+.43,-10.3,.89,.93,2.06);
    }
  }
}
function apartment(site:Site,m:Trim,_frame:Face,id:number) {
  const points=site.outline(id),top=baiseHeights[id],floors=tianranFloorCount[id];
  site.g.extrude({points},-.4,top+.42,m.sand.material);
  site.g.extrude({points},top-.09,.24,m.roof.material);
  sides(points,(a,b,i,w)=>{
    const f=front(a,b);
    const south=f(0,0,1)[2]-f(0,0)[2]>.52 && w>20.5;
    const n=Math.max(1,Math.round(w/4.1));
    if(south) {
      const count=Math.max(1,Math.round(w/26));
      for(let k=0;k<count;k++)
        balcony(m,shift(f,w*((k+.5)/count-.5),0),w/count,floors,i+k*13);
      penthouse(m,f,w,top);
      box(f,m.paver,0,.061,.93,w+.18,.09,1.98);
    } else {
      box(f,m.brick,0,top/2,.057,w-.02,top-.04,.153);
      for(let j=0;j<n;j++) {
        const u=((j+.5)/n-.5)*w,r=.322*w/n;
        const k=id%131+i*29+j*3;
        if(j%2===0)box(f,m.sand,u,top/2,.149,r*2.37,top-.27,.21);
        for(let floor=0;floor<floors;floor++) {
          const y=.31+floor*3.08;
          sheet(m.windows,f,y+.77,y+2.54,u-r,u+r,.39,k,floor,k+3,floor+1);
          sheet(m.chalk,f,y+.63,y+.78,u-r-.06,u+r+.06,.417);
        }
      }
      box(f,m.chalk,0,top-.46,.22,w,.28,.63);
    }
    box(f,m.brick,0,top+.26,.12,w+.21,.54,.47);
    box(f,m.chalk,0,top+.533,.12,w+.32,.136,.55);
  });
}
function terraceHouse(m:Trim,frame:Face,row:TianranRow) {
  const {x,z,width,depth,count}=row;
  const f=shift(frame,x,z);
  box(f,m.sand,0,5.12,0,width,10.87,depth);
  box(f,m.roof,0,10.63,0,width+.024,.19,depth+.024);
  const step=width/count;
  for(let i=0;i<count;i++) {
    const c=(i+.5-count/2)*step,s=i%2?1:-1;
    const topWidth=step*(i%2?.55:.615);
    box(f,m.sand,c+s*step*.116,11.79,-1.7,topWidth,2.39,depth*.58);
    box(f,m.grey,c+s*step*.116,13.06,-1.7,topWidth+.26,.2,depth*.58+.25);
    box(f,m.chalk,c-s*step*.27,11.23,-4.06,step*.163,1.21,3);
    box(f,m.grey,c-s*step*.27,11.92,-4.06,step*.18,.23,3.15);
    sheet(m.windows,f,11.07,12.72,c-topWidth*.23,c+topWidth*.23,depth*.29-1.55,i*4,3,i*4+3,4);
    for(const sign of [-1,1]) {
      box(f,m.chalk,c,10.91,sign*(depth*.5-.04),step,.47,.19);
      box(f,m.rail,c,13.21,-1.7+sign*depth*.29,topWidth*.76,.32,.12);
    }
    box(f,m.chalk,c-step*.5+.08,11.15,0,.18,1.024,depth);
    const bays=3;
    for(const sign of [-1,1]) {
      const face=shift(f,c,sign*depth/2,sign===1?0:Math.PI);
      box(face,m.chalk,-step*.5,5.42,.133,.38,10.63,.39);
      const balcony=sign===1?s*step*.28:-s*step*.28;
      for(let j=0;j<bays;j++) {
        const u=(j-1)*step*.28,r=step*(j===1?.126:.107),k=3*j+i*13+row.way%241;
        for(let fl=0;fl<3;fl++) {
          const y=.18+fl*3.45,entrance=fl===0 && u===0;
          sheet(entrance?m.lobby:m.windows,face,y+(entrance?.07:.65),y+2.91,u-r,u+r,.163,k,fl,k+3,fl+1);
          if(!entrance)sheet(m.chalk,face,y+.507,y+.643,u-r-.13,u+r+.13,.2);
        }
      }
      for(const y of [3.64,7.09,10.47]) {
        box(face,m.chalk,balcony,y,.516,step*.35,.198,1.19);
        sheet(m.rail,face,y+.087,y+.92,balcony-.17*step,balcony+.17*step,1.03);
        box(face,m.grey,balcony,y+.92,1.02,step*.347,.102,.125);
      }
      box(face,m.chalk,0,3,.594,step*.28,.24,1.35);
      for(const d of [-1,1]) {
        box(face,m.grey,d*step*.12,1.49,.229,.134,2.89,.24);
        box(face,m.grey,d*.16,1.3,.223,.063,.516,.119);
      }
      box(face,m.chalk,0,10.59,.228,step,.197,.58);
      box(face,m.paver,0,.07,1.03,step*.32,.113,2.2);
    }
  }
  for(const s of [-1,1]) {
    const face=shift(f,s*width/2,0,-s*Math.PI/2);
    for(let i=0;i<3;i++) {
      const x=(i-1)*depth*.26;
      for(let fl=0;fl<3;fl++) {
        const y=.54+fl*3.45;
        sheet(m.windows,face,y+.55,y+2.34,x-1.22,x+1.22,.17,i*3,fl,i*3+2,fl+1);
      }
    }
    box(face,m.chalk,0,10.48,.164,depth+.26,.28,.53);
  }
}
const terraceBlocks:BlockBuilder=(_site,m,frame,id)=>{
  for(const row of tianranRows)if(row.way===id)terraceHouse(m,frame,row);
};

function streetFront(site:Site,m:Trim,frame:Face,id:number) {
  const points=streetShops.map(p=>planPoint(frame,...p)),top=baiseHeights[id];
  site.g.extrude({points},-.38,top+.38,m.charcoal.material);
  sides(points,(a,b,i,w)=>{
    const f=front(a,b),n=Math.round(w/5.89),pitch=w/n;
    const south=f(0,0,1)[2]>f(0,0)[2]+.87;
    for(let j=0;j<n;j++) {
      const x=(j+.5-n/2)*pitch,r=pitch*.42;
      const k=7*i+j*4;
      sheet(m.lobby,f,.28,3.43,x-r,x+r,.18,k,0,k+4,1);
      if(south) {
        const band=[m.bronze,m.pine,m.pine,m.charcoal,m.roof][(j*7+i)%5];
        box(f,band,x,3.89,.28,pitch-.06,.83,.64);
        box(f,m.grey,x,2.86,.22,pitch-.42,.082,.231);
        box(f,m.bronze,x,.27,.26,pitch-.49,.24,.39);
        box(f,m.chalk,x,.148,.412,pitch*.438,.15,.728);
        box(f,m.grey,x,3.39,.546,pitch-.38,.082,.36);
        box(f,m.lamp,x,3.332,.579,pitch*.525,.048,.139);
        if(j%4===2)box(f,m.fascia,x,3.23,.89,pitch-.17,.17,1.66);
        for(const s of [-1,1]) {
          box(f,m.grey,x+s*.826,1.76,.216,.09,3.22,.186);
          box(f,m.pine,x+s*pitch*.46,2.07,.32,.36,4.04,.74);
          box(f,m.grey,x+s*.107,1.41,.241,.062,.65,.123);
          box(f,m.charcoal,x+s*pitch*.46,.52,.34,.39,.92,.8);
        }
      }
      for(let l=0;l<2;l++) {
        const y=4.38+l*3.8;
        const pane=r*.755;
        sheet(m.windows,f,y+.56,y+3.43,x-pane,x+pane,.14,k,1+l,k+4,2+l);
        box(f,m.bronze,x,y+.51,.21,pane*2+.16,.12,.32);
        box(f,m.charcoal,x,y+3.58,.21,pitch,.19,.43);
        for(let bar=-2;bar<=2;bar++)
          box(f,m.seal,x+bar*pane/3,y+1.97,.222,.049,2.96,.108);
        // The street-facing aluminium panels have a deep horizontal reveal
        // midway up each return. The glazing terminates at the black gasket.
        if(south || w<18) {
          for(const s of [-1,1]) {
            box(f,m.seal,x+s*pane,y+1.97,.156,.066,2.96,.341);
            const middle=x+s*(pane+pitch*.5)/2;
            box(f,m.seal,middle,y+1.95,.017,pitch*.5-pane,.039,.081);
          }
          box(f,m.seal,x,y+3.437,.163,2*pane,.071,.327);
        }
      }
    }
    box(f,m.charcoal,0,12.49,.12,w+.29,.47,.66);
    if(south) {
      box(f,m.charcoal,0,4.51,.41,w+.45,.32,1.17);
      box(f,m.charcoal,0,11.87,.26,w+.07,.224,.56);
      box(f,m.bronze,0,.14,.16,w,.233,.48);
    }
  });
  site.g.extrude({points},top-.1,.21,m.roof.material);
  const t=streetTower;
  const f=shift(frame,t.x,t.z);
  box(f,m.brick,0,t.top*.5,0,t.width,t.top,t.depth);
  box(f,m.roof,0,t.top+.04,0,t.width+.17,.27,t.depth+.17);
  for(const s of [-1,1]) {
    const main=shift(f,0,s*t.depth*.5,s===1?0:Math.PI);
    for(let i=0;i<2;i++) {
      const mid=shift(main,(i-.5)*t.width*.5,0);
      balcony(m,mid,t.width*.5,11,50+i*4);
      box(mid,m.sand,0,t.top*.5,.05,t.width*.478,t.top,.095);
    }
    const end=shift(f,s*t.width/2,0,-s*Math.PI/2);
    for(let j=0;j<11;j++) {
      const y=j*3.08;
      sheet(m.windows,end,y+.9,y+2.66,-4.8,4.8,.199,0,j,8,j+1);
      box(end,m.chalk,0,y+2.82,.25,11,.174,.62);
    }
    box(end,m.chalk,0,t.top+.225,.12,t.depth+.32,.354,.61);
  }
  box(f,m.brick,0,t.top+1.54,0,6.31,3.23,8.21);
  box(f,m.chalk,0,t.top+3.23,0,6.53,.28,8.47);
  for(let i=0;i<6;i++) {
    box(f,m.grey,7.6,t.top+.53,-5.8+i*2.3,7.44,1.13,1.74);
    box(frame,m.grey,-51.7+i*10.3,13.23,58.7,5.34,1.33,4.3);
    for(let j=0;j<4;j++)box(frame,m.roof,-53.6+i*10.3+j*1.28,13.96,58.7,.64,.181,3.58);
  }
}

function tennis(m:Trim,f:Face) {
  const {width:w,depth:d}=tennisCourt;
  box(f,m.lawn,0,-.045,0,w,.218,d);
  box(f,m.red,0,.062,0,15.28,.036,30.84);
  for(const s of [-1,1]) {
    for(const x of [4.115,5.485])box(f,m.chalk,s*x,.091,0,.081,.023,23.77);
    box(f,m.chalk,0,.091,s*11.885,11.01,.023,.081);
    box(f,m.chalk,0,.091,s*6.4,8.28,.023,.081);
    box(f,m.chalk,0,.091,s*11.735,.08,.023,.27);
    box(f,m.net,s*6.38,.606,0,.126,1.18,.126);
  }
  box(f,m.chalk,0,.091,0,.071,.023,12.84);
  box(f,m.chalk,0,1.094,0,12.71,.082,.108);
  for(let j=1;j<=8;j++)box(f,m.net,0,.243+j*.093,0,12.71,.024,.034);
  for(let j=-42;j<=42;j++)box(f,m.net,j*.15,.64,0,.028,.881,.034);
  const fence=(face:Face,length:number)=>{
    const cells=Math.round(length/2.8);
    for(let i=0;i<=cells;i++)box(face,m.net,length*(i/cells-.5),1.78,0,.124,3.58,.124);
    for(let j=0;j<16;j++)box(face,m.net,0,.18+.218*j,0,length,j%5===0?.049:.024,.036);
    for(let i=0;i<cells;i++)for(let j=1;j<8;j++)
      box(face,m.net,((i+j/8)/cells-.5)*length,1.819,0,.025,3.39,.028);
  };
  fence(shift(f,0,-d/2+.055),w);
  for(const s of [-1,1]) {
    fence(shift(f,s*(w/2-.055),0,Math.PI/2),d);
    fence(shift(f,(w/4+.5)*s,d/2-.055),w/2-1);
  }
}

function tianran(key:Residence,centre:Point,build:BlockBuilder):ShanghaiSite {
  return {key,ways:baiseWays[key],build(lots,material,font) {
    const anchor=tianranGrid.at(centre);
    const site=block(key,anchor,lots,material),m=finishes(site),city=civicFinishes(site.finish);
    const frame=localFace(tianranGrid.origin[0]-anchor[0],tianranGrid.origin[1]-anchor[1],tianranGrid.angle);
    const xy=(p:Point)=>planPoint(frame,...p);
    for(const id of baiseWays[key])build(site,m,frame,id);
    if(key==='huabinTianranCourt')tennis(m,shift(frame,...tennisCourt.centre));
    if(key==='huabinTianranStreet') {
      const [x,z]=streetSign;
      box(frame,m.bronze,x,.964,z,3.66,1.91,.48);
      printSign(site.g,frame,font,signs.baiseResidence,[x,1.07,z+.29],3.11,.93,m.gold.material);
    }
    const {trees}=tianranGardens[key],planting=neighboringTrees(material,font,key+' trees');
    paving(site,city,anchor,key);
    trees.forEach((p,i)=>{
      const [x,z]=xy(p);
      planting.tree([x,.044,z],6.63+i*11%13*.29,2.82+i*9%7*.193,5);
      if(i%3===2)planting.plants.bush(x,.07,z,1.73,.79);
    });
    for(const part of Object.values(m))part.flush();
    return site.group().add(...planting.finish());
  }};
}
export const baiseSites:ShanghaiSite[]=[
  hotel,
  tianran('huabinTianranWest',[-182,37],apartment),
  tianran('huabinTianranNorth',[-87,-45],apartment),
  tianran('huabinTianranCourt',[-13,-34],terraceBlocks),
  tianran('huabinTianranStreet',[-8,56],streetFront),
];
